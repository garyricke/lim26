// Netlify Function: team-photos  (/api/team-photos)
// Photo drop for LIM pastors and staff (/photos). Originals are kept in Netlify Blobs.
//   Uploading needs the shared staff page password (compared as a SHA-256 hash).
//   Viewing and downloading needs SIGNUPS_PASSWORD, because the photos show real people.
// Photos arrive in ~3 MB pieces because a function request is capped at 6 MB.
// Env: SIGNUPS_PASSWORD, RESEND_API_KEY. Optional PHOTOS_NOTIFY (comma-separated).
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const UPLOAD_HASH = "53d81e6c17c82d10718106513d7a21defa05a0d73b2c89f59be66b40f8a05aac";
const NOTIFY = (process.env.PHOTOS_NOTIFY || "jpnyren@lutheranindianministries.org").split(",").map((s) => s.trim());
const CHUNK_MAX = 3.2 * 1024 * 1024, MAX_PARTS = 7, MAX_PHOTOS = 30;
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const ID = /^\d{13}-[a-f0-9]{12}$/;

const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const sha = (s) => createHash("sha256").update(String(s || "")).digest();
const canUpload = (pw) => timingSafeEqual(sha(pw), Buffer.from(UPLOAD_HASH, "hex")) || canView(pw);
const canView = (pw) => !!process.env.SIGNUPS_PASSWORD && timingSafeEqual(sha(pw), sha(process.env.SIGNUPS_PASSWORD));
const clean = (v, n = 300) => String(v || "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  const url = new URL(req.url), action = url.searchParams.get("action");
  const pw = req.headers.get("x-photos-key") || "";
  const store = getStore({ name: "team-photos", consistency: "strong" });
  try {
    if (action === "check") return canUpload(pw) ? json(200, { ok: true, view: canView(pw) }) : json(401, { error: "That password didn’t work." });

    if (action === "part") {
      if (!canUpload(pw)) return json(401, { error: "That password didn’t work." });
      const id = url.searchParams.get("id") || "", part = url.searchParams.get("part") || "";
      if (!ID.test(id) || !(part === "thumb" || (/^\d$/.test(part) && +part < MAX_PARTS))) return json(400, { error: "Bad upload." });
      if (await store.get(`meta/${id}`)) return json(409, { error: "Already saved." });
      const buf = await req.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > CHUNK_MAX) return json(413, { error: "That piece is too large." });
      await store.set(`data/${id}/${part}`, buf);
      return json(200, { ok: true });
    }

    if (action === "finish") {
      if (!canUpload(pw)) return json(401, { error: "That password didn’t work." });
      const b = await req.json();
      const who = clean(b.name, 100), where = clean(b.place, 160), when = clean(b.when, 60), story = clean(b.story, 2000), consent = clean(b.consent, 40);
      const photos = Array.isArray(b.photos) ? b.photos.slice(0, MAX_PHOTOS) : [];
      if (!who || !where || !["yes", "ask-first"].includes(consent) || !photos.length) return json(400, { error: "Please fill in your name, the place and the permission question." });
      const at = new Date().toISOString();
      for (const p of photos) {
        const parts = Number(p.parts);
        if (!ID.test(p.id) || !TYPES[p.type] || !Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS) return json(400, { error: "Bad photo details." });
        const { blobs } = await store.list({ prefix: `data/${p.id}/` });
        const have = new Set(blobs.map((x) => x.key.split("/").pop()));
        for (let i = 0; i < parts; i++) if (!have.has(String(i))) return json(409, { error: "A photo didn’t arrive in full. Please try again." });
      }
      await Promise.all(photos.map((p) => store.setJSON(`meta/${p.id}`, { id: p.id, file: clean(p.file, 120), type: p.type, parts: Number(p.parts), who, where, when, story, consent, at })));
      let notified = false;
      if (process.env.RESEND_API_KEY) {
        const test = who.startsWith("ORBIS-TEST");
        const n = photos.length, label = `${n} new photo${n > 1 ? "s" : ""}`;
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({
            from: "Lutheran Indian Ministries Website <forms@websiteformrequests.com>",
            to: test ? ["gary.ricke@orbisdesign.com"] : NOTIFY,
            subject: `${label} from ${who}: ${where}`,
            html: `<div style="font:16px/1.6 Arial,sans-serif;color:#282924;max-width:560px"><p><b>${esc(who)}</b> added ${label}.</p><p>Place: ${esc(where)}<br>When: ${esc(when || "not given")}<br>Permission: ${consent === "yes" ? "Everyone shown said yes" : "<b>Ask before using</b>"}</p>${story ? `<p>${esc(story)}</p>` : ""}<table cellpadding="0" cellspacing="0"><tr><td bgcolor="#282924" style="border-radius:6px"><a href="https://www.lutheranindianministries.org/photos#library" style="display:inline-block;padding:12px 20px;color:#ffffff;text-decoration:none;font-weight:bold">See the photos</a></td></tr></table></div>`,
          }),
        }).catch(() => null);
        notified = !!(r && r.ok);
        if (!notified) console.error("team-photos: notification failed", r && r.status);
      }
      return json(200, { ok: true, saved: photos.length, notified });
    }

    if (!canView(pw)) return json(401, { error: "That password didn’t work." });
    if (action === "list") {
      const { blobs } = await store.list({ prefix: "meta/" });
      const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 300);
      return json(200, { ok: true, total: blobs.length, items: (await Promise.all(keys.map((k) => store.get(k, { type: "json" })))).filter(Boolean) });
    }
    if (action === "get") {
      const id = url.searchParams.get("id") || "";
      if (!ID.test(id)) return json(400, { error: "Bad photo." });
      if (url.searchParams.get("thumb")) {
        const t = await store.get(`data/${id}/thumb`, { type: "arrayBuffer" });
        return t ? new Response(t, { headers: { "content-type": "image/jpeg", "cache-control": "private, no-store" } }) : json(404, { error: "Not found" });
      }
      const part = Number(url.searchParams.get("part") || 0);
      if (!Number.isInteger(part) || part < 0 || part >= MAX_PARTS) return json(400, { error: "Bad photo." });
      const d = await store.get(`data/${id}/${part}`, { type: "arrayBuffer" });
      return d ? new Response(d, { headers: { "content-type": "application/octet-stream", "cache-control": "private, no-store" } }) : json(404, { error: "Not found" });
    }
    return json(400, { error: "Unknown action" });
  } catch (e) {
    console.error("team-photos", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
