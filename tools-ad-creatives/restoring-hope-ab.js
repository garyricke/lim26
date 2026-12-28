// Restoring Hope online group ads, A/B picture test (Dec 14 2026 call): A = women talking at a table, B = scenery.
// Usage: node tools-ad-creatives/restoring-hope-ab.js <outdir> [DATES]   → rh-<a|b>-<region>-4x5.jpg
const { chromium } = require('/Users/garyricke/Documents/lim2026/print-export/node_modules/playwright');
const fs=require('fs'), path=require('path'); const ROOT=path.resolve(__dirname,'..'), S=__dirname;
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const DATES=process.argv[3]||'Jan 20–22 &amp; 27–29';
const PICS={a:['people-lame-deer-women-event-setup.jpg','35% 60%'],b:['stock-mountains-sunrise.jpg','55% 40%']};
const REGIONS={alaska:['Alaska','12–3 PM Alaska time'],mountain:['Montana, Arizona &amp; New Mexico','2–5 PM Mountain time'],pacific:['Oregon &amp; Washington','1–4 PM Pacific time'],nebraska:['Nebraska','3–6 PM Central time']};
(async()=>{const b=await chromium.launch(); const tpl=fs.readFileSync(S+'/ad-tpl.html','utf8');
 await Promise.all(Object.entries(PICS).flatMap(([v,[pic,pos]])=>Object.entries(REGIONS).map(async([k,[place,time]])=>{
  const html=tpl.replace('<h1>Healing Group</h1>','<h1>Restoring Hope</h1>').replace('KICKER',place).replace('WHEN','Online Healing Group')
   .replace('ROW1',`<b>${DATES}</b> &middot; ${time}`).replace('ROW2','<b>From home on Zoom</b> &middot; limhope.org')
   .replace('PHOTO','file://'+ROOT+'/images-master/'+pic)
   .replace('<html>',`<html style="--h:1350px;--ph:760px;--pos:${pos};--freetop:640px;--pt:760px;--ft:1206px">`);
  const tmp=`${S}/.tmp-${v}-${k}.html`; fs.writeFileSync(tmp,html);
  const p=await b.newPage({viewport:{width:1080,height:1350}}); await p.goto('file://'+tmp); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({path:`${OUT}/rh-${v}-${k}-4x5.jpg`,type:'jpeg',quality:90}); await p.close(); fs.unlinkSync(tmp);
 }))); await b.close();})();
