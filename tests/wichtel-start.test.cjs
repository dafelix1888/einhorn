// Start-Schalter Wichtel Bommi (UNICORN-146): Das Produkt der Saison steht als Kachel ganz vorn auf der Startseite.
// Es ist eine Einstellung („saison“ in app/themen/index.json), nicht fest verdrahtet: ohne Eintrag keine Kachel.
// Die Einhorn-Tour bleibt sichtbar. Wer schon eine Party plant, behält „Eure Party“ oben (gaeste.test). Texte aus MAR-74, 4.1.
// Seit 25.12.2026 trägt Wichtel „nurBegonnen“: keine Kachel in der Übersicht, solange er nicht begonnen ist. Die Kachel selbst
// bleibt geprüft (Katalog ohne „nurBegonnen“), damit sie zur nächsten Saison wieder geht.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const R=path.join(__dirname,'..'), B='http://localhost:8765';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const ix=JSON.parse(fs.readFileSync(path.join(R,'app','themen','index.json'),'utf8'));
const s=ix.saison||{};
ok(s.titel==='Wichtel Bommi' && s.zeile==='8 Wichtelgeschichten statt 24 Tage Stress' && s.knopf==='Ansehen' && s.klein==='Kostenlos · für 3 bis 8 Jahre', 'Texte der Kachel wie in MAR-74 („Kostenlos“ wie überall, UNICORN-204)');
ok(s.ziel==='/wichtel/' && fs.existsSync(path.join(R,'wichtel','index.html')), 'Ziel /wichtel/ gibt es');
ok(s.welt==='wichtel', 'Kachel trägt die Farben von Wichtel (data-welt, UNICORN-203)');
ok(s.bild && fs.existsSync(path.join(R,'app',s.bild)), 'Bild der Kachel gibt es');
ok(ix.themen.some(t=>t.id==='einhorn' && t.status==='verfuegbar'), 'Einhorn-Tour bleibt im Katalog');

(async()=>{
  const br=await chromium.launch();
  const mitKachel=(p, ohneSaison)=>p.route(/themen\/index\.json/, r=>{ const x=JSON.parse(JSON.stringify(ix)); x.themen.forEach(t=>{ delete t.nurBegonnen; }); if(ohneSaison) delete x.saison; r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(x)}); });
  const neu=async(vp, ohneSaison)=>{
    const p=await br.newPage({viewport:vp});
    await p.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
    await p.addInitScript(()=>{ const E=Date, T=new E('2026-12-20T09:00:00').getTime(); const D=function(...a){ return a.length? new E(...a) : new E(T); }; D.now=()=>T; D.UTC=E.UTC; D.parse=E.parse; D.prototype=E.prototype; window.Date=D; });   // Uhr in der Saison (UNICORN-345: Kachel endet am 27.12.2026)
    if(ohneSaison!=='echt') await mitKachel(p, ohneSaison);
    await p.goto(B+'/app/#/');
    await p.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
    return p;
  };
  // Handy (iPhone 13)
  const h=await neu({width:390,height:844});
  const lage=w=>{ const s=document.querySelector(w+' .start-neu'), k=s.querySelector('a.saison'), f=s.querySelector('.sn-wer'), e=s.querySelector('.kachel'); const u=x=>x.getBoundingClientRect(); return k && u(k).top>=u(f).bottom && u(k).bottom<=u(e).top && u(k).bottom<=innerHeight-(innerWidth<=820?65:0); };   // unter der Frage, vor den Kacheln, wie angemeldet (UNICORN-541)
  ok(await h.evaluate(lage, '.handy'), 'Handy: Saison-Kachel direkt unter „Wer feiert als Nächstes?“, ohne Scrollen ganz zu sehen');
  const k=h.locator('.handy a.saison');
  ok(await k.isVisible(), 'Handy: Kachel sichtbar');
  ok(await k.getAttribute('href')==='/wichtel/', 'Kachel führt zu /wichtel/');
  const txt=await k.innerText();
  ok(/Wichtel Bommi/.test(txt) && /8 Wichtelgeschichten statt 24 Tage Stress/.test(txt) && /Ansehen/.test(txt) && /Kostenlos · für 3 bis 8 Jahre/.test(txt), 'Handy: alle Texte da');
  ok(await h.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy: kein seitliches Scrollen');
  ok(await h.locator('.handy .kachel[data-welt="einhorn"]').isVisible(), 'Handy: Einhorn-Tour weiter sichtbar');
  await h.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-start-handy.png')}).catch(()=>{});
  await k.click();
  await h.waitForURL(/\/wichtel\/$/, {timeout:5000}).catch(()=>{});
  ok(/\/wichtel\/$/.test(h.url()), 'Tipp auf die Kachel öffnet die Wichtel-Landingpage');
  // Schmales Handy
  const s2=await neu({width:320,height:640});
  ok(await s2.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), '320 px: kein seitliches Scrollen');
  // Desktop
  const d=await neu({width:1280,height:900});
  ok(await d.locator('.desk a.saison').isVisible(), 'Desktop: Kachel sichtbar');
  ok(await d.evaluate(lage, '.desk'), 'Desktop: Saison-Kachel direkt unter der Frage, ohne Scrollen ganz zu sehen');
  ok(await d.locator('.desk .kacheln .kachel').first().isVisible(), 'Desktop: Abenteuer-Kacheln weiter da');
  ok(await d.locator('.desk a.saison').getAttribute('data-welt')==='wichtel', 'Desktop: Kachel mit data-welt="wichtel"');
  // Angemeldet (Regel A0, HPM-2): Kachel genauso da, ein Tipp bis /wichtel/
  const a=await br.newPage({viewport:{width:390,height:844}}); await mitKachel(a);
  await a.addInitScript(()=>{ const E=Date, T=new E('2026-12-20T09:00:00').getTime(); const D=function(...a){ return a.length? new E(...a) : new E(T); }; D.now=()=>T; D.UTC=E.UTC; D.parse=E.parse; D.prototype=E.prototype; window.Date=D; });
  await a.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await a.goto(B+'/app/#/');
  await a.evaluate(()=>localStorage.setItem('sj.konto', JSON.stringify({access_token:'x', refresh_token:'y', expires_at:Math.floor(Date.now()/1000)+3600, email:'eva@example.org', id:'u1'})));
  await a.reload(); await a.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
  const ka=a.locator('.handy a.saison');
  ok(await ka.isVisible(), 'Angemeldet: Kachel sichtbar');
  await ka.click(); await a.waitForURL(/\/wichtel\/$/, {timeout:5000}).catch(()=>{});
  ok(/\/wichtel\/$/.test(a.url()), 'Angemeldet: ein Tipp öffnet /wichtel/');
  // Wichtel begonnen (UNICORN-204): ein Tipp bis zur eigenen Wichtel-Seite statt in die Werbung
  const w=await br.newPage({viewport:{width:390,height:844}}); await mitKachel(w);
  await w.addInitScript(()=>{ const E=Date, T=new E('2026-12-20T09:00:00').getTime(); const D=function(...a){ return a.length? new E(...a) : new E(T); }; D.now=()=>T; D.UTC=E.UTC; D.parse=E.parse; D.prototype=E.prototype; window.Date=D; });
  await w.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await w.goto(B+'/app/#/');
  await w.evaluate(()=>localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-24', eigene:{}, vorbNr:null})));
  await w.reload(); await w.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
  const kw=w.locator('.handy .auch .klein-karte[data-welt="wichtel"] a.kk-kopf');   // begonnen: kleine Karte unter „Auch angefangen“ statt Saison-Kachel (UNICORN-347, UNICORN-430)
  ok(/^wichtel(-kind)?\.html/.test(await kw.getAttribute('href')||'') && await w.locator('.handy a.saison').count()===0, 'Wichtel begonnen: kleine Karte führt in den eigenen Wichtel');
  await kw.click(); await w.waitForURL(/\/app\/wichtel(-kind)?\.html/, {timeout:5000}).catch(()=>{});
  ok(/\/app\/wichtel(-kind)?\.html/.test(w.url()), 'Wichtel begonnen: ein Tipp öffnet den Wichtel an der Stelle aus der Stand-Zeile');
  await w.evaluate(()=>localStorage.setItem('sj.wichtel', JSON.stringify({schritt:0})));
  await w.goto(B+'/app/#/'); await w.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
  ok(await w.locator('.handy a.saison').getAttribute('href')==='/wichtel/', 'Nur angesehen (Schritt 0): Kachel wie bisher auf /wichtel/');
  // Ohne Saison-Eintrag: keine Kachel, Start wie bisher
  const o=await neu({width:390,height:844}, true);
  ok(await o.locator('a.saison').count()===0, 'Ohne „saison“ keine Kachel');
  ok(await o.locator('.handy .kachel[data-welt="einhorn"]').isVisible(), 'Ohne „saison“: Start wie bisher');
  // Echter Katalog: Wichtel nicht in der Übersicht, begonnen schon; /wichtel/ bleibt erreichbar
  ok(ix.themen.find(t=>t.id==='wichtel').nurBegonnen===true, 'Wichtel im Katalog mit „nurBegonnen“');
  for(const vp of [{width:390,height:844},{width:1280,height:900}]){
    const e=await neu(vp, 'echt');
    ok(await e.locator('#haupt a').count()>3 && !/wichtel|bommi/i.test(await e.locator('body').innerText()), vp.width+' px: Übersicht ohne Wichtel');
    await e.evaluate(()=>localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-24', eigene:{}, vorbNr:null})));
    await e.reload(); await e.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
    ok(await e.locator('#haupt a[href^="wichtel"]:visible').count()>0 && await e.locator('a.saison').count()===0, vp.width+' px: begonnener Wichtel steht weiter da');
    await e.close();
  }
  { const e=await br.newPage(); const a=await e.goto(B+'/wichtel/'); ok(a.status()===200 && await e.locator('a.cta').first().isVisible(), '/wichtel/ bleibt erreichbar'); }
  await br.close();
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
