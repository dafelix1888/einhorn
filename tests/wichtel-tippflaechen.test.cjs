// Tippflächen im Wichtel-Bereich mindestens 44 px (UNICORN-217, HPM-2 C4) und Eltern-Text vor Geschichte 2 ohne Buchschrift (C3).
// Gemessen am Handy (390 px): Datumsfelder im Zeitplan, „Oder selbst machen“, „Mehr“, „Genauer“, „Erwachsene“, „Video noch einmal“.
// Links mitten im Fließtext sind ausgenommen (zählen als Text, nicht als Knopf).
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const klein=()=>[...document.querySelectorAll('button, a, summary, input:not([type=checkbox]), select, .knopf')]
  .filter(e=>{ const q=e.getBoundingClientRect(); return q.width>0 && q.height>0 && !e.closest('[hidden]') && !(e.tagName==='A' && e.closest('p, .statt, small, dd')); })
  .map(e=>({t:(e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,24), h:Math.round(e.getBoundingClientRect().height)}))
  .filter(k=>k.h<44);
const melde=(name,r)=>ok(!r.length, name+': alle Tippflächen ≥ 44 px'+(r.length?' – '+r.slice(0,4).map(k=>'„'+k.t+'“ '+k.h+' px').join(', '):''));
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage();
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
  await p.click('#los'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]');
  await p.waitForSelector('#s-plan:not([hidden])');
  melde('Zeitplan', await p.evaluate(klein));
  const zeile=await p.locator('#plan-zeile').innerText();
  ok(zeile.split('\n').length===2 && /etwa \d+ €/.test(zeile) && !/ca\./.test(zeile), 'Zeitplan: zwei Zeilen, glatter Betrag („'+zeile.replace('\n',' / ')+'“)');
  await p.click('#material'); await p.waitForSelector('#s-material:not([hidden])');
  melde('Material besorgen', await p.evaluate(klein));
  ok(/etwa \d+ €/.test(await p.locator('#mat-weg-text').innerText()), 'Material: Summe als glatter Betrag');
  await p.click('#s-material [data-vorbereiten]'); await p.waitForTimeout(300);
  await p.locator('#s-vorb li button, #s-vorb [data-nr]').first().click(); await p.waitForTimeout(300);
  ok(await p.locator('#s-geschichte summary').count()>0, 'Geschichte (Eltern): „Genauer“ vorhanden');
  melde('Geschichte (Eltern)', await p.evaluate(klein));
  const k=await c.newPage();
  await k.goto(B+'/app/wichtel-kind.html?nr=1&ab=bilder'); await k.waitForSelector('#s-bilder:not([hidden])');
  await k.evaluate(()=>{ document.getElementById('video-nochmal').hidden=false; });
  melde('Kinder-Ansicht', await k.evaluate(klein));
  await k.goto(B+'/app/wichtel-kind.html?nr=2'); await k.waitForSelector('#s-schranke:not([hidden])');
  const s=await k.evaluate(()=>({ p:getComputedStyle(document.querySelector('#s-schranke p')).fontFamily, h:getComputedStyle(document.querySelector('#s-schranke h1')).fontFamily, body:getComputedStyle(document.body).fontFamily }));
  ok(!/Georgia|serif/.test(s.p.replace('sans-serif','')) && !/Georgia/.test(s.h), 'Vor Geschichte 2: Eltern-Text ohne Buchschrift ('+s.p.split(',')[0]+')');
  ok(/Georgia/.test(s.body), 'Kinder-Texte bleiben in der Buchschrift');
  melde('Vor Geschichte 2', await k.evaluate(klein));
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
