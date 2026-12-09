// Localized ad images for the online healing groups: one per community, local time printed on the photo.
// Usage: node tools-ad-creatives/online-local.js <outdir> "Bethel, Alaska|12–3 PM Alaska time" "Browning, Montana|2–5 PM Mountain time" ...
// Env WHEN overrides the dates line.
const { chromium } = require('/Users/garyricke/Documents/lim2026/print-export/node_modules/playwright');
const fs=require('fs'), path=require('path'); const ROOT=path.resolve(__dirname,'..'); const S=__dirname;
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const WHEN=process.env.WHEN||'Online &middot; Jan 20–22 &amp; 27–29';
const photo=ROOT+'/images-master/people-healing-embrace.jpg';
(async()=>{const b=await chromium.launch();
 for(const arg of process.argv.slice(3)){
  const [place,time]=arg.split('|');
  const html=fs.readFileSync(S+'/ad-tpl.html','utf8')
   .replace('KICKER',place).replace('WHEN',WHEN)
   .replace('ROW1',`<b>${time}</b> &middot; Wed&ndash;Fri, both weeks`)
   .replace('ROW2','<b>From home on Zoom</b> &middot; limhope.org')
   .replace('PHOTO','file://'+photo)
   .replace('<html>','<html style="--h:1350px;--ph:720px;--pos:50% 12%;--freetop:612px;--pt:730px;--ft:1206px">');
  fs.writeFileSync(S+'/.tmp.html',html);
  const p=await b.newPage({viewport:{width:1080,height:1350}});
  await p.goto('file://'+S+'/.tmp.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
  const slug=place.split(',')[0].toLowerCase().replace(/[^a-z]+/g,'-');
  const png=`${OUT}/online-${slug}-4x5.png`; await p.screenshot({path:png}); await p.close();
  require('child_process').execFileSync('sips',['-s','format','jpeg','-s','formatOptions','90',png,'--out',png.replace('.png','.jpg')]); fs.unlinkSync(png);
 }
 await b.close(); fs.unlinkSync(S+'/.tmp.html'); console.log('Wrote',OUT);})();
