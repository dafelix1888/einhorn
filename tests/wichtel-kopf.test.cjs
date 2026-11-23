// Eltern-Seite wie die Schnitzeljagd (UNICORN-163, HPM-1): oben „Schatzweg“, Schrift ohne Serifen wie die Landingpage;
// nur die Briefe von Oma Mooswinkel und die Kinder-Ansicht bleiben Buchschrift; im Druck keine Kopfzeile.
// Seit UNICORN-176 ist es die gemeinsame Kopfzeile aus kopf.js: „Schatzweg“ führt zur Übersicht aller Abenteuer (nicht mehr zu /wichtel/).
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const s=fs.readFileSync(path.join(__dirname,'..','app/wichtel.html'),'utf8');
const georgia=s.split('\n').filter(z=>z.includes('Georgia'));
ok(georgia.length===1 && /^\s*\.brief, \.druck-brief \{/.test(georgia[0]), 'wichtel.html: Georgia nur im Brief-Stil');
ok(s.includes('<header class="sw-kopf" id="sw-kopf" data-abenteuer="wichtel" data-thema="wichtel">') && s.includes('<script src="kopf.js"></script>'), 'wichtel.html: gemeinsame Kopfzeile aus kopf.js in der Wichtel-Farbwelt');
ok(fs.readFileSync(path.join(__dirname,'..','app/wichtel-kind.html'),'utf8').includes('Georgia'), 'Kinder-Ansicht bleibt Buchschrift');
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:393,height:852}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage();
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
  const schrift=sel=>p.locator(sel).first().evaluate(e=>getComputedStyle(e).fontFamily);
  ok(!/Georgia/.test(await schrift('body')), 'Eltern-Seite: Schrift ohne Serifen');
  ok(/Georgia/.test(await schrift('.brief, .druck-brief')), 'Brief: Buchschrift');
  const marke=p.locator('#sw-kopf .sw-marke');
  ok(await marke.isVisible(), 'Einstieg: „Schatzweg“ oben sichtbar');
  await p.click('#los');
  ok(await marke.isVisible(), 'Auswahl: „Schatzweg“ oben sichtbar');
  await p.click('#s-auswahl [data-weiter]');
  ok(await marke.isVisible(), 'Material-Weg: „Schatzweg“ oben sichtbar');
  await p.emulateMedia({media:'print'});
  ok(!(await marke.isVisible()), 'Druck: keine Kopfzeile');
  await p.emulateMedia({media:'screen'});
  await marke.click(); await p.waitForURL(/\/app\/$/);
  ok(true, 'Tippen auf „Schatzweg“ führt zur Übersicht aller Abenteuer');
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
