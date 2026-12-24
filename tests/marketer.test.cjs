const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:393,height:852}});
  await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());   // echtes Tracking aus, Stub bleibt
  await c.addInitScript(()=>{ window.__ev=[]; window.marketer={track:(n,p)=>window.__ev.push(n)}; });
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(B+'landing.html?v=b'); await p.waitForTimeout(300);
  ok(await p.locator('main').count()===1 && await p.locator('main[data-variant="a"]').isVisible(), 'Landing: nur noch Fassung a, auch mit ?v=b (MAR-145)');
  ok((await p.request.get(B+'themen/einhorn/hoerprobe.mp3')).ok() && (await p.request.get(B+'planer.html?thema=einhorn')).ok(), 'Hörprobe und Planer erreichbar');
  // UNICORN-411 (MAR-164): der Knopf an Funkel öffnet jetzt den Trailer; ein Tipp schließt das Fenster
  await p.locator('main:not([hidden]) .hoer').click(); await p.waitForFunction(()=>__ev.includes('trailer_started'),null,{timeout:5000}).catch(()=>{});
  ok((await p.evaluate(()=>__ev)).includes('trailer_started'), 'Landing meldet trailer_started');
  await p.locator('.trailer-fenster').click(); await p.waitForTimeout(200); ok(await p.locator('.trailer-fenster').isHidden(), 'Ein Tipp schließt den Trailer');
  await p.waitForTimeout(400); ok(await p.locator('main:not([hidden]) .funkel-buehne').count()===1, 'Funkel steht oben auf der Seite');
  await p.goto(B+'landing.html?v=a'); await p.waitForTimeout(400); await p.evaluate(()=>{ __ev=[]; }); await p.locator('main:not([hidden]) .funkel-buehne').click(); await p.waitForFunction(()=>__ev.includes('trailer_started'),null,{timeout:5000}).catch(()=>{});
  ok((await p.evaluate(()=>__ev)).includes('trailer_started'), 'Tipp auf Funkel startet den Trailer');
  await p.locator('.trailer-fenster').click(); await p.waitForTimeout(200);
  // Einhorn zeigt seit UNICORN-357 den Trailer (eigene Ereignisse trailer_*); die Hörprobe auf der Startseite prüft ein Thema ohne Trailer
  // UNICORN-403: Seit dem Ritter hat jedes verfügbare Thema mit Hörprobe einen Trailer. Der Test nimmt einem davon im Katalog den Trailer weg, damit die Hörprobe weiter geprüft wird.
  const kat=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','app/themen/index.json'),'utf8')), ohneT=kat.themen.find(t=>t.hoerprobe && t.status==='verfuegbar' && t.id!=='einhorn');
  ['trailer','trailerBild','trailerSek'].forEach(k=>delete ohneT[k]); const ohneId=ohneT.id;
  await p.route(/\/themen\/index\.json(\?.*)?$/, r=>r.fulfill({contentType:'application/json', body:JSON.stringify(kat)}));
  await p.evaluate(()=>{ __ev=[]; });
  await p.goto(B+'#/abenteuer/'+ohneId); await p.waitForTimeout(800);
  await p.locator('#probe:visible,[data-probe]:visible').first().click(); await p.waitForTimeout(500);
  ok((await p.evaluate(()=>__ev)).includes('hoerprobe_played'), 'Startseite meldet hoerprobe_played ('+ohneId+' ohne Trailer)');
  await p.unroute(/\/themen\/index\.json(\?.*)?$/);
  await p.evaluate(()=>{ localStorage.removeItem('sj.party.einhorn'); __ev=[]; Party.speichern({format:1,thema:'einhorn',kind:{name:'X',alter:5}}); Party.speichern(Party.lesen('einhorn')); });
  ok((await p.evaluate(()=>__ev)).filter(x=>x==='party_created').length===1, 'party_created genau einmal');
  const qc=await b.newContext(); await qc.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort()); const q=await qc.newPage(); const e2=[]; q.on('pageerror',e=>e2.push(e.message));
  await q.goto(B+'landing.html'); await q.locator('main:not([hidden]) .hoer').click(); await q.goto(B+'party.html?thema=einhorn');
  await q.evaluate(()=>Party.speichern({format:1,thema:'einhorn',kind:{name:'Y',alter:4}}));
  ok(e2.length===0, 'ohne Tracking-Skript keine Fehler');
  ok(errs.length===0, 'keine Seitenfehler '+errs.join());
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
