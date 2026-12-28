// Restoring Hope online group ads, A/B picture test (Dec 14 2026 call): A = women talking at a table, B = scenery.
// Dec 28 2026 call: photos match the region (table photo is Lame Deer, so not on Alaska; mountain sunrise reads as Alaska, so not on Montana/AZ/NM),
// 'Online' and 'No cost to you' in the tag, 'Register at limhope.org' in the row.
// Usage: node tools-ad-creatives/restoring-hope-ab.js <outdir> [DATES]   → rh-<a|b>-<region>-4x5.jpg
const { chromium } = require('/Users/garyricke/Documents/lim2026/print-export/node_modules/playwright');
const fs=require('fs'), path=require('path'); const ROOT=path.resolve(__dirname,'..'), S=__dirname;
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const DATES=process.argv[3]||'Jan 20–22 &amp; 27–29';
const PICS={a:['people-lame-deer-women-event-setup.jpg','35% 60%'],b:['stock-mountains-sunrise.jpg','55% 40%']};
const REGION_PICS={'a-alaska':['remote-alaska-village.jpg','50% 40%'],'b-mountain':['stock-dessert.jpg','55% 60%']};
const REGIONS={alaska:['Alaska','12–3 PM Alaska time'],mountain:['Montana, Arizona &amp; New Mexico','2–5 PM Mountain time'],pacific:['Oregon &amp; Washington','1–4 PM Pacific time'],nebraska:['Nebraska','3–6 PM Central time']};
(async()=>{const b=await chromium.launch(); const tpl=fs.readFileSync(S+'/ad-tpl.html','utf8');
 await Promise.all(Object.entries(PICS).flatMap(([v])=>Object.entries(REGIONS).map(async([k,[place,time]])=>{
  const [pic,pos]=REGION_PICS[`${v}-${k}`]||PICS[v];
  const html=tpl.replace('<h1>Healing Group</h1>','<h1>Restoring Hope</h1>').replace('KICKER',place).replace('WHEN','Online Healing Group')
   .replace('ROW1',`<b>${DATES}</b> &middot; ${time}`).replace('Free &middot; No cost, ever','Online &middot; No cost to you').replace('ROW2','<b>Register at limhope.org</b> to get your Zoom link')
   .replace('PHOTO','file://'+ROOT+'/images-master/'+pic)
   .replace('<html>',`<html style="--h:1350px;--ph:760px;--pos:${pos};--freetop:640px;--pt:760px;--ft:1206px">`);
  const tmp=`${S}/.tmp-${v}-${k}.html`; fs.writeFileSync(tmp,html);
  const p=await b.newPage({viewport:{width:1080,height:1350}}); await p.goto('file://'+tmp); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({path:`${OUT}/rh-${v}-${k}-4x5.jpg`,type:'jpeg',quality:90}); await p.close(); fs.unlinkSync(tmp);
 }))); await b.close();})();
