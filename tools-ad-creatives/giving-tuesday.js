// Giving Tuesday / matching-gift social images (Dec 2026). Donor is NOT named (Robert, Nov 16).
// Usage: node tools-ad-creatives/giving-tuesday.js
// Output: assets/ads-giving-tuesday/ (not committed: upload to Cloudinary lim2026/giving-tuesday-2026/).
const { chromium } = require('/Users/garyricke/Documents/lim2026/print-export/node_modules/playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), S = __dirname;
const OUT = ROOT + '/assets/ads-giving-tuesday'; fs.mkdirSync(OUT, { recursive: true });
const sizes = {
  'feed-4x5':  { w: 1080, h: 1350, s: 1,    h1: 112, amtgap: 44 },
  'square':    { w: 1080, h: 1080, s: 0.86, h1: 104, amtgap: 34 },
  'story-9x16':{ w: 1080, h: 1920, s: 1.06, h1: 120, amtgap: 60, pt: 230, pb: 260 }, // clear of Stories' top bar and reply box
};
(async () => {
  const b = await chromium.launch();
  const tpl = fs.readFileSync(S + '/giving-tuesday-tpl.html', 'utf8');
  for (const [name, z] of Object.entries(sizes)) {
    const html = tpl.replace('<html>', `<html style="--w:${z.w}px;--h:${z.h}px;--s:${z.s};--h1:${z.h1}px;--amtgap:${z.amtgap}px${z.pt?`;--pt:${z.pt}px;--pb:${z.pb}px`:''}">`);
    fs.writeFileSync(S + '/.tmp.html', html);
    const p = await b.newPage({ viewport: { width: z.w, height: z.h } });
    await p.goto('file://' + S + '/.tmp.html');
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    // fail loudly if anything spills past the canvas
    const over = await p.evaluate(() => document.body.scrollHeight > innerHeight + 1);
    if (over) throw new Error(name + ': content overflows the canvas');
    await p.screenshot({ path: `${OUT}/giving-tuesday-${name}.png` }); await p.close();
  }
  await b.close(); fs.unlinkSync(S + '/.tmp.html'); console.log('Wrote', OUT);
})();
