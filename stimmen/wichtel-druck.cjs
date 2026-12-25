// UNICORN-137: erzeugt app/themen/wichtel/druckvorlagen.pdf aus druckvorlagen.html.
// UNICORN-434: dazu karte/plan.svg und karte/brief.svg, die Hintergründe für Zeitplan und Brief aus wichtel.html.
// Aufruf: python3 -m http.server 8765 &  node stimmen/wichtel-druck.cjs
const { chromium } = require('playwright');
const path=require('path'), fs=require('fs');
const B=process.env.BASIS||'http://localhost:8765';
(async()=>{
  const b=await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {}), p=await b.newPage();
  await p.goto(B+'/app/themen/wichtel/druckvorlagen.html');
  await p.waitForSelector('body[data-fertig="1"]');
  await p.pdf({ path:path.join(__dirname,'..','app','themen','wichtel','druckvorlagen.pdf'), format:'A4', printBackground:true, preferCSSPageSize:true });
  const g=await p.evaluate(()=>window.Druckgrund), karte=path.join(__dirname,'..','app','themen','wichtel','karte');
  for(const n of ['plan','brief']) fs.writeFileSync(path.join(karte, n+'.svg'), g[n]+'\n');
  await b.close(); console.log('druckvorlagen.pdf, plan.svg und brief.svg erzeugt');
})();
