// Ideen-Seiten mit der Kopfzeile der App (UNICORN-225, MAR-95, HPM-2 Regel A0/A5): oben „Schatzweg“ und „Alle Abenteuer“,
// beides zur Übersicht /app/, Höhe 56 px, bei 320 px kein seitliches Scrollen. Dateien kommen unverändert von Marketer.
// Seit UNICORN-237 (MAR-104): eine Schrift, Fußzeile wie auf /wichtel/.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const seiten=fs.readdirSync(path.join(__dirname,'..','ideen')).filter(n=>n.endsWith('.html')).sort();
ok(seiten.length===12, seiten.length+' Ideen-Seiten (UNICORN-409)');
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:320,height:700}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  for(const s of seiten){
    const p=await c.newPage();
    await p.goto(B+'/ideen/'+s, {waitUntil:'load'});
    const r=await p.evaluate(()=>{
      const k=document.querySelector('header.kopfzeile'); if(!k) return null;
      const a=[...k.querySelectorAll('a')];
      return { hoch:Math.round(k.getBoundingClientRect().height), oben:Math.round(k.getBoundingClientRect().top),
        marke:a.some(x=>/Schatzweg/.test(x.textContent) && x.getAttribute('href')==='/'),
        alle:a.some(x=>/Alle Abenteuer/.test(x.textContent) && x.getAttribute('href')==='/app/#/alle'),
        klein:a.filter(x=>x.getBoundingClientRect().height<44).length, breit:document.documentElement.scrollWidth,
        // MAR-104 (UNICORN-237): eine Schrift, kein zweites „Schatzweg“ unter der Kopfzeile, Fußzeile „Schatzweg · Impressum · Datenschutz“ je 44 px
        schrift:[document.body, k.querySelector('a'), document.querySelector('button, .knopf, main a')].filter(Boolean).map(e=>getComputedStyle(e).fontFamily),
        zweite:[...document.querySelectorAll('.krumen a')].some(x=>/Schatzweg/.test(x.textContent)),
        fuss:[...document.querySelectorAll('footer.fuss a')].map(x=>({t:x.textContent.trim(), h:x.getBoundingClientRect().height})) };
    });
    ok(!!r, s+': Kopfzeile da');
    if(!r){ await p.close(); continue; }
    ok(r.oben===0 && r.hoch===56, s+': Kopfzeile oben, 56 px ('+r.hoch+')');
    ok(r.marke && r.alle, s+': „Schatzweg“ führt zur Startseite (UNICORN-495), „Alle Abenteuer“ zur Liste');
    ok(r.klein===0, s+': Links in der Kopfzeile mindestens 44 px hoch');
    ok(r.breit<=320, s+': 320 px ohne seitliches Scrollen ('+r.breit+')');
    ok(new Set(r.schrift).size===1 && /Avenir Next/.test(r.schrift[0]), s+': eine Schrift für Kopfzeile, Text und Knöpfe');
    ok(!r.zweite, s+': kein zweites „Schatzweg“ unter der Kopfzeile');
    ok(r.fuss.map(x=>x.t).join('|')==='Schatzweg|Impressum|Datenschutz', s+': Fußzeile Schatzweg, Impressum, Datenschutz');
    ok(r.fuss.every(x=>x.h>=44), s+': Links in der Fußzeile mindestens 44 px hoch');
    await p.close();
  }
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
