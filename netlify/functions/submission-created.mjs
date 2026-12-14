/* ===========================================================================
   Netlify Function: submission-created
   Emails LIM form submissions through Resend (same setup as Phil's Collision
   and Unified Wire).

   Netlify runs a function with this exact name each time a form submission
   passes its spam filter. Netlify Forms still stores every submission. Since
   Nov 3 2026 Netlify's own email notifications can only go to Netlify team
   members, so staff who aren't on the team get their copy from here instead.

   Required env var (Netlify -> Site configuration -> Environment variables):
     RESEND_API_KEY - sending-only key for websiteformrequests.com; mark secret
   Optional env var:
     MAILCHIMP_API_KEY - LIM Mailchimp key (ends in -us6); mark secret. With it,
       newsletter sign-ups (email-signup) go straight into the "LIM Email List"
       audience that Meyer Partners mails. Without it, or if Mailchimp refuses,
       the sign-up is emailed to Roberta instead, so none is ever lost.

   Only the forms in RECIPIENTS are sent from here. Every other form keeps its
   existing Netlify email notification (listed in SKIP) so nothing goes twice.
   Gary already receives every form through Netlify's all-forms notification,
   so he isn't repeated below.
   =========================================================================== */

import { createHash } from 'node:crypto';

const FROM ='Lutheran Indian Ministries Website <forms@websiteformrequests.com>';
const SITE = 'lutheranindianministries.org';

const GARY = 'gary.ricke@orbisdesign.com';
const ROBERTA = 'rrichardson@lutheranindianministries.org';

const RECIPIENTS = {
  // /healing-groups "Get more information" form (Gary, 16 Nov 2026: Roberta too)
  'healing-group-inquiry': [ROBERTA],
  // Newsletter sign-ups are emailed only when Mailchimp can't take them, or
  // when the person also asks for printed mail (Mailchimp has no address field)
  'email-signup': [ROBERTA],
};

// Mailchimp: LIM Email List (Gary, 14 Dec 2026)
const MC_LIST = '45027b19d4';
const MC_INTEREST = /^monthly stories/i;   // "I would like to receive:" choice
const MC_TAG = 'Website sign-up';

// A form missing from both lists still gets delivered, never dropped
const FALLBACK = [ROBERTA];

// Forms that already have their own Netlify email notification to Roberta
const SKIP = new Set([
  'healing-group-registration',
  'registration-cancellation',
  'bible-in-a-year-registration',
  'tree-of-life-alert',
  'video-release',
  'flyer-print-order',
]);

const SUBJECT_LABEL = {
  'healing-group-inquiry': 'Healing group question',
  'email-signup': 'Newsletter sign-up',
};

// A submission whose first name (or name) starts with this goes only to Gary,
// so the whole path can be tested on the live site without emailing Roberta.
const TEST_MARKER = 'ORBIS-TEST';

const HIDDEN = new Set(['ip', 'user_agent', 'referrer', 'bot-field', 'form-name']);

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const isFile = (v) => v && typeof v === 'object' && typeof v.url === 'string';
const isEmail = (v) => typeof v === 'string' && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(v.trim());
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function titleCase(name) {
  return String(name).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// The submission as ordered rows, in the form's own field order
function rowsFrom(payload) {
  const data = payload.data || {};
  const ordered = (payload.ordered_human_fields || []).map((f) => f.name);
  const names = [...new Set([...ordered, ...Object.keys(data)])].filter((n) => !HIDDEN.has(n));
  const titles = Object.fromEntries((payload.ordered_human_fields || []).map((f) => [f.name, f.title]));

  return names
    .map((name) => {
      const value = data[name];
      const label = String(titles[name] || titleCase(name)).replace(/\s+/g, ' ').trim();
      if (isFile(value)) return { label, file: value };
      if (value == null || value === '') return null;
      return { label, value: Array.isArray(value) ? value.join(', ') : String(value) };
    })
    .filter(Boolean);
}

function buildEmail(payload, rows, note = '') {
  const form = payload.form_name || 'form';
  const data = payload.data || {};
  const who = String(data.name || [data.first_name, data.last_name].filter(Boolean).join(' ') || data.email || 'Website visitor').replace(/\s+/g, ' ').trim();
  const subject = `${SUBJECT_LABEL[form] || `New ${titleCase(form)} submission`}: ${who}`.slice(0, 200);

  const files = rows.filter((r) => r.file);
  const replyNote = isEmail(data.email)
    ? 'Reply to this email to answer them directly.'
    : 'No email given, so call them back at the number above.';
  const fileNote = (r) => `${r.file.filename || 'File'} (attached, and in Netlify Forms)`;

  const htmlRows = rows.map((r) => `
    <tr>
      <td valign="top" style="padding:10px 16px 10px 0;border-top:1px solid #dce3ed;color:#4a5568;font-size:14px;width:130px">${esc(r.label)}</td>
      <td valign="top" style="padding:10px 0;border-top:1px solid #dce3ed;color:#1a2535;font-size:15px;white-space:pre-wrap">${esc(r.file ? fileNote(r) : r.value)}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="font-size:20px;font-weight:bold;color:#282924;padding-bottom:16px">${esc(subject)}</td></tr>${note ? `
    <tr><td style="font-size:15px;color:#1a2535;padding-bottom:16px;line-height:1.5">${esc(note)}</td></tr>` : ''}
    <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${htmlRows}</table></td></tr>
    <tr><td style="padding-top:20px;border-top:1px solid #dce3ed;color:#4a5568;font-size:13px">
      Sent from the ${esc(titleCase(form))} form on ${SITE}. ${replyNote}
    </td></tr>
  </table>
</body></html>`;

  const text = [
    subject,
    '',
    ...(note ? [note, ''] : []),
    ...rows.map((r) => `${r.label}: ${r.file ? fileNote(r) : r.value}`),
    '',
    `Sent from the ${titleCase(form)} form on ${SITE}. ${replyNote}`,
  ].join('\n');

  const attachments = files.map((r) => ({ path: r.file.url, filename: r.file.filename || 'attachment' }));
  const replyTo = isEmail(data.email) ? data.email.trim() : undefined;

  return { subject, html, text, attachments, replyTo };
}

async function post(body, idempotencyKey, apiKey) {
  // Resend limits requests per second, so wait and retry when told to slow down
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const detail = await res.text();
    if (res.status === 429 && attempt < 4) { await sleep(1000 * attempt); continue; }
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 300)}`);
  }
}

// One email per recipient, so Resend logs each address's delivery separately
// and a bad address can't take the others down with it.
async function sendTo(to, email, payload, apiKey) {
  const body = {
    from: FROM,
    to: [to],
    subject: email.subject,
    html: email.html,
    text: email.text,
    ...(email.replyTo ? { reply_to: email.replyTo } : {}),
    tags: [{ name: 'form', value: String(payload.form_name || 'unknown').replace(/[^\w-]/g, '_') }],
  };
  const key = `${payload.id}-${to}`;

  if (!email.attachments.length) return post(body, key, apiKey);

  try {
    return await post({ ...body, attachments: email.attachments }, `${key}-a`, apiKey);
  } catch (err) {
    // Never lose the notification over a bad attachment: the file is still in Netlify
    console.error(`Attachment send failed for ${to}, retrying without it: ${err.message}`);
    return post(body, key, apiKey);
  }
}

// ---------------------------------------------------------------------------
// Mailchimp
// ---------------------------------------------------------------------------
async function mc(apiKey, path, method = 'GET', body) {
  const dc = apiKey.split('-').pop();
  const res = await fetch(`https://${dc}.api.mailchimp.com/3.0${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`lim:${apiKey}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Mailchimp ${res.status}: ${json.detail || json.title || 'error'}`);
  return json;
}

// The id of the "Monthly Stories & Updates" choice, looked up by name so a
// rename by Meyer Partners doesn't break sign-ups (skipped if not found)
async function monthlyInterestId(apiKey) {
  const { categories = [] } = await mc(apiKey, `/lists/${MC_LIST}/interest-categories?count=50`);
  for (const c of categories) {
    const { interests = [] } = await mc(apiKey, `/lists/${MC_LIST}/interest-categories/${c.id}/interests?count=100`);
    const hit = interests.find((i) => MC_INTEREST.test(i.name));
    if (hit) return hit.id;
  }
  return null;
}

// Adds (or updates) the person. status_if_new means someone who unsubscribed
// earlier is never re-subscribed against their wishes.
async function addToMailchimp(apiKey, data) {
  const email = String(data.email || '').trim();
  const hash = createHash('md5').update(email.toLowerCase()).digest('hex');
  const [first, ...rest] = String(data.name || '').trim().split(/\s+/).filter(Boolean);
  const merge = {};
  if (first) merge.FNAME = first;
  if (rest.length) merge.LNAME = rest.join(' ');

  const interest = await monthlyInterestId(apiKey).catch(() => null);
  const member = await mc(apiKey, `/lists/${MC_LIST}/members/${hash}`, 'PUT', {
    email_address: email,
    status_if_new: 'subscribed',
    ...(Object.keys(merge).length ? { merge_fields: merge } : {}),
    ...(interest ? { interests: { [interest]: true } } : {}),
  });
  await mc(apiKey, `/lists/${MC_LIST}/members/${hash}/tags`, 'POST', {
    tags: [{ name: MC_TAG, status: 'active' }],
  });
  return member.status;
}

// Whether to email anyone about a newsletter sign-up, and what to tell them
async function newsletterSignup(payload) {
  const data = payload.data || {};
  const key = process.env.MAILCHIMP_API_KEY;
  const wantsPrint = Boolean(String(data.address || '').trim());

  if (!isEmail(data.email)) {
    return { send: true, note: 'This sign-up has no valid email address, so it was not added to Mailchimp.' };
  }
  if (!key) {
    return { send: true, note: 'Please add this person to the LIM Email List in Mailchimp (Monthly Stories & Updates).' };
  }
  if (String(data.email).toLowerCase().startsWith(TEST_MARKER.toLowerCase())) {
    // Live test: check the Mailchimp key and list without adding anyone
    try {
      const list = await mc(key, `/lists/${MC_LIST}?fields=name,stats.member_count`);
      const interest = await monthlyInterestId(key);
      return { send: true, note: `TEST ONLY, nothing added. Mailchimp key works: "${list.name}", ${list.stats?.member_count} subscribed; Monthly Stories choice ${interest ? 'found' : 'NOT found'}.` };
    } catch (err) {
      return { send: true, note: `TEST: Mailchimp check FAILED (${err.message}).` };
    }
  }
  try {
    const status = await addToMailchimp(key, data);
    console.log(`email-signup #${payload.number}: Mailchimp ${status}`);
    if (status === 'unsubscribed' || status === 'cleaned') {
      return {
        send: wantsPrint,
        note: `This person unsubscribed from the LIM Email List earlier, so Mailchimp kept them unsubscribed.${wantsPrint ? ' They asked for printed updates at the address below.' : ''}`,
      };
    }
    if (!wantsPrint) return { send: false };
    return { send: true, note: 'Added to the LIM Email List in Mailchimp. They also asked for printed updates: please add the mailing address below to LIM’s mailing list.' };
  } catch (err) {
    console.error(`email-signup #${payload.number}: Mailchimp FAILED: ${err.message}`);
    return { send: true, note: `Mailchimp didn’t take this sign-up automatically (${err.message}). Please add this person to the LIM Email List by hand.` };
  }
}

export const handler = async (event) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('RESEND_API_KEY is not set: form notification NOT sent');
    return { statusCode: 500, body: 'Not configured' };
  }

  const { payload } = JSON.parse(event.body);
  if (SKIP.has(payload.form_name)) return { statusCode: 200, body: 'Skipped' };

  let note = '';
  if (payload.form_name === 'email-signup') {
    const result = await newsletterSignup(payload);
    if (!result.send) return { statusCode: 200, body: 'Added to Mailchimp' };
    note = result.note;
  }

  const rows = rowsFrom(payload);
  const email = buildEmail(payload, rows, note);

  const name = String(payload.data?.name || payload.data?.first_name || '');
  const testEmail = String(payload.data?.email || '').toLowerCase().startsWith(TEST_MARKER.toLowerCase());
  const recipients = name.startsWith(TEST_MARKER) || testEmail ? [GARY]
    : RECIPIENTS[payload.form_name] || FALLBACK;

  let failures = 0;
  for (const to of recipients) {
    try {
      const { id } = await sendTo(to, email, payload, apiKey);
      console.log(`${payload.form_name} #${payload.number}: accepted for ${to} (${id})`);
    } catch (err) {
      failures++;
      console.error(`${payload.form_name} #${payload.number}: FAILED for ${to}: ${err.message}`);
    }
    await sleep(600);
  }

  return { statusCode: failures ? 500 : 200, body: failures ? 'Some sends failed' : 'OK' };
};
