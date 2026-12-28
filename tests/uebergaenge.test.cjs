// Schritt-Übergänge (UNICORN-178): Zurück-Taste im Planer, Rückweg beim Aufbauen, Grundfarbe ab dem ersten Bild.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PLAN={format:1, thema:'einhorn', stationen:[{lat:53.55,lng:9.99},{lat:53.551,lng:9.991},{lat:53.552,lng:9.992}], strecke:900, adresse:'Musterweg 1', start:{lat:53.55,lng:9.99}};
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:false, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};

// 1) Grundfarbe je Aussehen (Frühling, Dunkelmodus; UNICORN-491) steht vor allen Skripten und Stilen außer basis.css (kein heller Blitz beim Seitenwechsel)
for(const f of ['planer','bereit','druck','vorausgeher']){
  const s=fs.readFileSync(path.join(__dirname,'..','app',f+'.html'),'utf8');
  const tc=(s.match(/<meta name="theme-color" content="([^"]+)"/)||[])[1];
  const bg=(s.match(/@media screen\{html\{background:([^}]+)\}html\[data-modus="dunkel"\]\{background:([^}]+)\}\}/)||[]).slice(1).join(' / ');
  ok(tc==='#BDE5F8' && bg==='var(--bg,#F6F2FE) / var(--bg,#0F0B17)' && s.indexOf('modus.js')<s.indexOf('basis.css'), f+'.html: Grundfarbe ab dem ersten Bild in beiden Aussehen, Leiste wie die Kopfzeile ('+tc+' · '+bg+')');
}

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function neu(daten, opt){
    const c=await b.newContext(Object.assign({viewport:{width:390,height:844}}, opt||{}));
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(p.url()+': '+e.message)); return p;
  }
  const sicht=p=>p.evaluate(()=>({eingabe:!document.getElementById('eingabe').hidden, karte:!document.getElementById('ergebnis').hidden, pfad:location.pathname}));
  const warte=(p, was)=>p.waitForFunction(w=>!document.getElementById(w).hidden, was, {timeout:4000}).catch(()=>{});

  // 2) Planer mit fertiger Route: Karte → „Ändern“ → Eingabe; Zurück-Taste → Karte; „Zurück“ oben verlässt den Planer in einem Schritt
  let p=await neu({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY});
  await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#seite');
  await Promise.all([p.waitForURL(/planer\.html/), p.evaluate(()=>{ location.href='planer.html?thema=einhorn'; })]);
  await warte(p,'ergebnis');
  ok((await sicht(p)).karte, 'Planer mit Route öffnet die Karte');
  await p.click('#start-pille'); await warte(p,'eingabe');
  ok((await sicht(p)).eingabe, 'Start-Pille → Eingabe');
  await p.evaluate(()=>history.back()); await warte(p,'ergebnis');
  let s=await sicht(p);
  ok(s.karte && /planer\.html$/.test(s.pfad), 'Zurück-Taste auf der Eingabe → Karte, Planer bleibt offen');
  await p.click('#start-pille'); await warte(p,'eingabe');
  await p.click('#zurueck-eingabe'); await warte(p,'ergebnis');
  ok((await sicht(p)).karte, '„Zurück“ auf der Eingabe → Karte');
  const tiefe=await p.evaluate(()=>history.length);
  await Promise.all([p.waitForURL(/party\.html/, {timeout:5000}).catch(()=>{}), p.click('#zurueck-karte')]);
  ok(/party\.html/.test(p.url()), '„Zurück“ auf der Karte verlässt den Planer zur Party (Verlauf '+tiefe+')');

  // 3) Ohne Verlauf: „Zurück“ führt zum festen Ziel, nicht ins Leere
  p=await neu({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY});
  await p.goto(B+'planer.html?thema=einhorn'); await warte(p,'ergebnis');
  await p.click('#start-pille'); await warte(p,'eingabe');
  await p.evaluate(()=>history.back()); await warte(p,'ergebnis');
  await Promise.all([p.waitForURL(/party\.html/, {timeout:5000}).catch(()=>{}), p.click('#zurueck-karte')]);
  ok(/party\.html/.test(p.url()), 'Planer ohne Vorgeschichte: „Zurück“ → Party');

  // 4) Selbst aufbauen: Rückweg oben zur Party; fremder Vorausgeher ohne Party bekommt keinen
  p=await neu({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY});
  await p.goto(B+'vorausgeher.html?thema=einhorn&modus=selbst'); await p.waitForSelector('#seite .kopf', {timeout:8000}).catch(()=>{});
  const oben=await p.evaluate(()=>{ const a=document.querySelector('#seite > .oben a[data-zurueck]'), k=document.querySelector('#seite .kopf'); if(!a) return null; const r=a.getBoundingClientRect();
    return {text:a.textContent, hoehe:r.height, vorKopf:!!(k && (a.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING)), breit:document.documentElement.scrollWidth}; });
  ok(oben && /Zurück/.test(oben.text) && oben.vorKopf, 'Aufbau-Liste: „← Zurück“ oben');
  ok(oben && oben.hoehe>=44, 'Rückweg mindestens 44 px hoch ('+(oben&&oben.hoehe)+')');
  ok(oben && oben.breit<=390, 'kein seitliches Scrollen bei 390 px');
  await Promise.all([p.waitForURL(/party\.html/, {timeout:5000}).catch(()=>{}), p.click('#seite > .oben a[data-zurueck]')]);
  ok(/party\.html/.test(p.url()), 'Rückweg führt zur Party');
  p=await neu({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY});
  await p.goto(B+'vorausgeher.html?thema=einhorn'); await p.waitForSelector('#seite .kopf', {timeout:8000}).catch(()=>{});
  ok(await p.locator('#seite > .oben a[data-zurueck]').count()===0, 'Vorausgeher-Link: kein Rückweg in die Party');

  // 5) Weniger Bewegung: der Wechsel Karte → Eingabe dauert höchstens 120 ms
  p=await neu({'sj.plan.einhorn':PLAN}, {reducedMotion:'reduce'});
  await p.goto(B+'planer.html?thema=einhorn'); await warte(p,'ergebnis');
  await p.click('#start-pille'); await warte(p,'eingabe');
  const dauer=await p.evaluate(()=>Math.max(0, ...document.getAnimations().map(a=>{ const t=a.effect && a.effect.getComputedTiming(); return t ? t.duration : 0; })));
  ok(dauer<=120, 'Weniger Bewegung: höchstens 120 ms ('+dauer+')');

  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
