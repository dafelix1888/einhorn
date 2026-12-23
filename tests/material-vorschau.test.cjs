// Vorschau der Material-Wege (UNICORN-270): Mit „?vorschau=material“ gelten die drei Material-Wege auf diesem Gerät
// auch bei einem Thema, dessen Schalter noch aus ist (hier: Einhorn mit ausgeschaltetem Schalter; live ist er seit UNICORN-311 an), damit man sie vor dem Freischalten anhören und
// durchklicken kann. Ohne die Adresse bleibt alles wie bisher; „?vorschau=aus“ beendet die Vorschau.
// Teil 1 ohne Browser (party.js), Teil 2 mit Browser in Handy-Größe (Planer und Spiel).
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const SCHL='sj.vorschau.material';
const aus=()=>{ const t=tourVon('einhorn'); delete t.material.an; return t; };   // Thema mit drei Fassungen, Schalter noch aus
const KARTEN=tourVon('einhorn').material.selbst ? 4 : 3;   // „Alles selbst machen“ (UNICORN-359); ohne Katalog keine Karte „Auf Papier“
function laden(search, lager){
  const box={localStorage:{getItem:k=>(k in lager?lager[k]:null), setItem(k,v){ lager[k]=String(v); }, removeItem(k){ delete lager[k]; }}, location:{href:'http://x/app/planer.html'+search, search}, console, TextEncoder, btoa, atob};
  vm.runInNewContext(lies('app/party.js'), box); return box.Party;
}
const p=m=>({format:1, thema:'einhorn', kind:{name:'emma',alter:5}, kinder:8, helfer:2, vorausgeher:true, ort:'draussen', erledigt:{}, einkauf:{}, material:m});

// 1. Ohne Browser
{
  ok(tourVon('einhorn').material.an===true, 'Einhorn: Schalter in den Daten ist an (UNICORN-311)');
  const einhorn=aus();
  let lager={}, P=laden('', lager);
  ok(!P.materialAn(einhorn) && !P.materialVorschau() && P.materialWege(p('digital'), einhorn).length===0 && P.material(p('digital'), einhorn)==='', 'Ohne Vorschau: Einhorn wie bisher, keine Karten, eine Wahl in der Party zählt nicht');
  P=laden('?thema=einhorn&vorschau=material', lager);
  ok(lager[SCHL]==='1' && P.materialAn(einhorn) && P.materialWege(p(''), einhorn).map(x=>x.id).join(',')===(einhorn.material.selbst ? 'digital,selbst,gemischt,kauf' : 'digital,gemischt,kauf') && P.material(p('digital'), einhorn)==='digital', 'Mit „vorschau=material“: drei Karten beim Einhorn, die Wahl gilt');
  P=laden('?thema=einhorn', lager);
  ok(P.materialAn(einhorn), 'Die Vorschau bleibt auf dem Gerät, auch ohne die Adresse (Planer, Party, Spiel)');
  P=laden('?vorschau=aus', lager);
  ok(!(SCHL in lager) && !P.materialAn(einhorn) && P.material(p('digital'), einhorn)==='', '„vorschau=aus“ beendet sie: wieder wie bisher');
  P=laden('?vorschau=materialien', lager); ok(!(SCHL in lager), 'Nur genau „material“ schaltet ein');
  // Themen ohne die drei Fassungen und Themen mit „an: false“ bleiben aus; eingeschaltete Themen bleiben an
  lager={}; P=laden('?vorschau=material', lager);
  ok(!P.materialAn({material:{digital:{}}}) && !P.materialAn({}) && !P.materialAn({material:{an:false, digital:{}, kauf:{}, gemischt:{}}}), 'Vorschau greift nur, wo alle drei Fassungen in den Daten stehen und nicht „an: false“ steht');
  const an=fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json'))).filter(d=>(tourVon(d).material||{}).an===true);
  ok(an.length>0 && an.every(id=>laden('', {}).materialAn(tourVon(id)) && laden('?vorschau=aus', {}).materialAn(tourVon(id))), 'Eingeschaltete Themen ('+an.join(', ')+') bleiben an, mit und ohne Vorschau');
  // Nichts davon landet in der Party
  lager={}; P=laden('?vorschau=material', lager); const party=P.speichern(p('gemischt'));
  ok(!/vorschau/i.test(JSON.stringify(party)) && !/vorschau/i.test(lager['sj.party.einhorn']||''), 'Die Vorschau steht nicht in der Party (geht nicht ins Netz, nicht an Gäste)');
}

// 2. Mit Browser
(async()=>{
  const br=await chromium.launch();
  const seite=async()=>{ const c=await br.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); await c.route(/themen\/einhorn\/tour\.json/, r=>r.fulfill({contentType:'application/json', body:JSON.stringify(aus())})); const s=await c.newPage(); const f=[]; s.on('pageerror', e=>f.push(String(e))); return {c,s,f}; };
  const frage=s=>s.evaluate(async()=>{ const t=await (await fetch('themen/einhorn/tour.json')).json(); return {an:Party.materialAn(t), karten:Party.materialWege({thema:'einhorn', kinder:8, ort:'draussen', einkauf:{}}, t).length}; });
  let {c,s,f}=await seite();
  await s.goto(B+'planer.html?thema=einhorn'); await s.waitForFunction(()=>window.Party);
  let r=await frage(s); ok(!r.an && r.karten===0, 'Planer ohne Vorschau: Einhorn ohne Material-Wege (live wie bisher)');
  ok(await s.evaluate(()=>{ const m=document.getElementById('material'); return !m || !m.children.length; }), 'Planer ohne Vorschau: keine Karten „Material-Weg“ auf dem Bildschirm');
  await c.close();
  ({c,s,f}=await seite());
  await s.goto(B+'planer.html?thema=einhorn&vorschau=material'); await s.waitForFunction(()=>window.Party);
  r=await frage(s); ok(r.an && r.karten===KARTEN, 'Planer mit „vorschau=material“: '+KARTEN+' Material-Wege beim Einhorn');
  await s.goto(B+'party.html?thema=einhorn'); await s.waitForFunction(()=>window.Party);
  r=await frage(s); ok(r.an && r.karten===KARTEN, 'Party danach, ohne die Adresse: Vorschau gilt weiter');
  await s.goto(B+'planer.html?thema=einhorn&vorschau=aus'); await s.waitForFunction(()=>window.Party);
  r=await frage(s); ok(!r.an && r.karten===0, '„vorschau=aus“: wieder aus');
  ok(!f.length, 'Keine Fehler auf den Seiten'+(f.length?': '+f.join(' | '):''));
  await br.close();
  console.log(fehler?('\n'+fehler+' FEHLER'):'\nAlles grün'); process.exit(fehler?1:0);
})();
