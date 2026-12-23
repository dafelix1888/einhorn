// Tippflächen auf den Landingpages und Themenseiten /ideen/ mindestens 44 px (UNICORN-232, MAR-101; UNICORN-234, MAR-103; HPM-2 C4), Handy 390 px:
// Aufklapper „Fragen von Eltern“ auf beiden Seiten, Bild-Punkte unter dem Bilderband der Einhorn-Seite 44 × 44 px,
// kein seitliches Scrollen. Nur sichtbare Elemente (zugeklappte Antworten und versteckte Bilderbänder zählen nicht). Die Dateien kommen von Marketer und werden unverändert übernommen.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const ideen=require('fs').readdirSync(require('path').join(__dirname,'..','ideen')).filter(d=>d.endsWith('.html')).map(d=>'ideen/'+d);
  ok(ideen.length===12, 'Themenseiten in ideen/: '+ideen.length+' (erwartet 12, UNICORN-409)');
  for(const s of ['wichtel/index.html','piraten/index.html','dino/index.html','ritter/index.html','app/landing.html',...ideen]){
    const p=await c.newPage();
    await p.goto(B+'/'+s, {waitUntil:'load'}); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{ const da=e=>{ const q=e.getBoundingClientRect(); return q.width>0 && q.height>0; }; return {
      summary: [...document.querySelectorAll('summary')].filter(da).map(e=>Math.round(e.getBoundingClientRect().height)),
      punkte: [...document.querySelectorAll('.dots button')].filter(da).map(e=>{ const q=e.getBoundingClientRect(); return [Math.round(q.width),Math.round(q.height)]; }),
      breit: document.documentElement.scrollWidth,
    }; });
    // ideen/index.html hat (noch) keine Aufklapper, dort nur die Regel im Stil prüfen.
    if(s==='ideen/index.html') ok(/summary\{[^}]*min-height:44px/.test(require('fs').readFileSync(require('path').join(__dirname,'..',s),'utf8')), s+': Regel für Aufklapper mit 44 px im Stil');
    else ok(r.summary.length>0 && r.summary.every(h=>h>=44), s+': Aufklapper „Fragen von Eltern“ ≥ 44 px ('+r.summary.join(', ')+' px)');
    if(s==='app/landing.html') ok(r.punkte.length>0 && r.punkte.every(([w,h])=>w>=44 && h>=44), s+': Bild-Punkte 44 × 44 px ('+r.punkte.map(x=>x.join('×')).join(', ')+')');
    ok(r.breit<=390, s+': kein seitliches Scrollen ('+r.breit+' px)');
    await p.close();
  }
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
