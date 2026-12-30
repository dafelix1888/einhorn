// Start der App ohne Party (UNICORN-541, löst UNICORN-128 ab): Wer ganz neu ist oder alles gelöscht hat, sieht dieselbe Ansicht wie Angemeldete:
// „Wer feiert als Nächstes?“, darunter die Kacheln. Dazu die Meldung nach „Alles von diesem Gerät löschen“: genau einmal, über der Leiste.
const { chromium } = require('playwright');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const B='http://localhost:8765/app/', HANDY={width:390,height:664}, RECHNER={width:1440,height:900}, WORT='Alles von diesem Gerät gelöscht.';
const KONTO={access_token:'x', refresh_token:'y', expires_at:Math.floor(Date.now()/1000)+3600, email:'eva@example.org', id:'u1'};
(async()=>{ const b=await chromium.launch(), pf=[];
  const seite=async(vp, daten, vorher)=>{ const c=await b.newContext({viewport:vp, serviceWorkers:'block'});
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort()); if(vorher) await vorher(c);
    const p=await c.newPage(); p.on('pageerror',e=>pf.push(e.message)); return p; };
  const start=async(p, hash)=>{ await p.goto(B+'index.html'+(hash||'#/')); await p.waitForSelector('#haupt .kachel, #haupt .zustand', {state:'attached'}); };
  const blick=p=>p.evaluate(()=>{ const wo=innerWidth<=640?'.handy':'.desk', s=document.querySelector(wo+' .start-neu'), sicht=e=>{ const r=e.getBoundingClientRect(); return r.height>0 && r.top<innerHeight-(innerWidth<=820?65:0); };
    return s && {art:s.dataset.start, frage:s.querySelector('.sn-wer h2').textContent, kacheln:[...s.querySelectorAll('.kachel')].map(k=>k.dataset.welt), links:[...s.querySelectorAll('.kachel')].map(k=>k.getAttribute('href')), vorn:[...s.querySelectorAll('.kachel .bild')].filter(sicht).length,
      hoch:[...s.querySelectorAll('.sn-wer button')].map(e=>Math.round(e.getBoundingClientRect().height)), alt:document.querySelectorAll('.buehne, .produkt, .neu, .kompakt').length, breit:document.documentElement.scrollWidth<=innerWidth}; });
  const toast=p=>p.evaluate(()=>{ const t=document.getElementById('entwurf-toast'), m=document.querySelector('.menue').getBoundingClientRect(); return t && !t.hidden ? {text:t.textContent, unten:Math.round(t.getBoundingClientRect().bottom), leiste:innerWidth<=820?Math.round(m.top):innerHeight, rolle:t.getAttribute('role')} : null; });

  // 1. Neu und abgemeldet sieht dasselbe wie angemeldet ohne Party
  const neu=async()=>{ for(const [name, vp] of [['Handy 390 × 664',HANDY],['Rechner',RECHNER]]){
    const p=await seite(vp); await start(p); const r=await blick(p);
    ok(r && r.art==='wer' && r.frage==='Wer feiert als Nächstes?' && r.alt===0, name+', ganz neu: „Wer feiert als Nächstes?“, nichts mehr von der alten Ansicht');
    ok(r && r.kacheln.slice(0,4).join()==='einhorn,piraten,dino,ritter' && r.links.every(l=>/^#\/abenteuer\//.test(l)) && !r.kacheln.includes('wichtel'), name+': die spielbaren Schatzsuchen zuerst, je eine Kachel ('+(r&&r.kacheln.join())+')');
    ok(r && r.vorn>=2 && r.breit && r.hoch.every(h=>h>=44), name+': erste Kacheln ohne Scrollen zu sehen, nichts ragt heraus, Knöpfe mindestens 44 px');
    const q=await seite(vp, {'sj.konto':KONTO}); await start(q); const a=await blick(q);
    ok(a && JSON.stringify([a.art,a.frage,a.kacheln])===JSON.stringify([r.art,r.frage,r.kacheln]), name+': angemeldet ohne Party genau dieselbe Ansicht'); await q.context().close();
    // Zwei Tipps bis zum Planer: Kachel, „Route planen“
    if(vp===HANDY){ await p.click('.handy .kachel[data-welt="dino"] h3'); await p.waitForSelector('.sb-schnell, .aktion a.voll'); ok((await p.locator('a:visible', {hasText:/^Route planen$/}).first().getAttribute('href'))==='planer.html?thema=dino&ziel=karten', 'Handy: nach einem Tipp auf die Kachel steht „Route planen“ da'); }
    await p.context().close(); } };

  // 2. „Start“ zeigt nie Suchergebnisse
  const suche=async()=>{ const p=await seite(RECHNER); await start(p); await p.fill('#suche','kringel'); await p.waitForFunction(()=>location.hash==='#/alle' && document.querySelectorAll('#alle-kacheln .kachel').length===1);
    await p.click('[data-m="start"]'); await p.waitForSelector('.desk .sn-wer'); const r=await blick(p); ok(r.kacheln.length>=4 && await p.inputValue('#suche')==='', 'Suchwort noch im Feld, dann „Start“: ganze Ansicht, Feld leer'); await p.context().close(); };

  // 3. Alles gelöscht: Meldung einmal, über der Leiste, nicht nach Neuladen
  const loeschen=async()=>{ for(const [name, vp] of [['Handy',HANDY],['Rechner',RECHNER]]){
    const p=await seite(vp, {'sj.merkliste':['dino']}); await p.goto(B+'einstellungen.html'); await p.click('#es-alles-weg'); await p.click('[data-es-jetzt]'); await p.waitForURL(/\/app\/(index\.html)?#\/$/);
    const da=await p.waitForSelector('#entwurf-toast:not([hidden])', {timeout:5000}).then(()=>true, ()=>false), t=da && await toast(p); await p.waitForSelector('#haupt .kachel', {state:'attached'});
    ok(t && t.text===WORT && t.rolle==='status' && t.unten<=t.leiste, name+': nach dem Löschen steht „'+WORT+'“ da, die Leiste bleibt frei ('+JSON.stringify(t)+')');
    ok((await blick(p)).art==='wer' && await p.evaluate(()=>Object.keys(sessionStorage).indexOf('sj.alles-weg')<0 && !localStorage.getItem('sj.merkliste')), name+': darunter der Start wie neu, nichts bleibt gemerkt');
    await p.reload(); await p.waitForSelector('#haupt .kachel', {state:'attached'}); await p.waitForTimeout(500); ok(!(await toast(p)), name+': neu geladen: keine Meldung mehr'); await p.context().close(); }
    const p=await seite(HANDY); await p.goto(B+'einstellungen.html'); await p.evaluate(()=>sessionStorage.setItem('sj.alles-weg', String(Date.now()-3600000))); await start(p); await p.waitForTimeout(500);
    ok(!(await toast(p)), 'Vermerk von vor einer Stunde: keine Meldung aus dem Nichts'); await p.context().close();
    const o=await seite(HANDY, {}, c=>c.route(/themen\/index\.json/, r=>r.abort())); await o.goto(B+'einstellungen.html'); await o.click('#es-alles-weg'); await o.click('[data-es-jetzt]'); await o.waitForSelector('#haupt .zustand');
    ok(await o.waitForSelector('#entwurf-toast:not([hidden])', {timeout:5000}).then(()=>true, ()=>false), 'Katalog lädt nicht: Die Meldung kommt trotzdem, darunter steht der Fehler mit Knopf'); await o.context().close(); };

  await Promise.all([neu(), suche(), loeschen()]);
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0); })();
