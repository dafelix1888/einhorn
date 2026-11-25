// Wichtel Bommi (UNICORN-197): „Vorbereiten“ als kurze Häkchen-Liste „Startklar für morgen?“.
// Kurze Zeile je Schritt (höchstens 6 Wörter), der ganze Satz hinter „Genauer“, Häkchen bleiben gemerkt.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const WK=require('../app/wichtel-kern.js');
const W=path.join(__dirname,'..','app','themen','wichtel');
const M=JSON.parse(fs.readFileSync(path.join(W,'material.json'),'utf8'));
const G=JSON.parse(fs.readFileSync(path.join(W,'geschichten.json'),'utf8'));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const woerter=s=>String(s).trim().split(/\s+/).filter(Boolean).length;

// ---------- Daten ----------
const wahl={ nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', sonntage:false, eigene:{} };
const plan=WK.plan(M,G,wahl,'2026-11-21');
for(const g of G.geschichten){
  ok(Array.isArray(g.kurz) && g.kurz.length===g.aufbau.length, 'Nr. '+g.nr+': kurze Zeile je Schritt');
  ok((g.kurz||[]).every(k=>woerter(k)>=2 && woerter(k)<=6), 'Nr. '+g.nr+': jede kurze Zeile hat höchstens 6 Wörter');
  const v=WK.vorbereitung(plan.zeilen.find(z=>z.nr===g.nr), g);
  ok(v.liste.length>=3 && v.liste.length<=4, 'Nr. '+g.nr+': 3 oder 4 Schritte');
  ok(v.liste.reduce((n,s)=>n+woerter(s.kurz),0)<=25, 'Nr. '+g.nr+': sichtbarer Text höchstens 25 Wörter ('+v.liste.reduce((n,s)=>n+woerter(s.kurz),0)+')');
  ok(v.liste.every((s,i)=>s.lang===v.aufbau[i]), 'Nr. '+g.nr+': ganzer Satz bleibt hinter „Genauer“');
  ok(v.aufbau.length===4, 'Nr. '+g.nr+': Mail-Text (aufbau) bleibt vollständig mit Bommel-Schritt');
}
{ // Bommel-Schritt nur, wenn kein Schritt den Bommel nennt
  const g={ nr:9, bommel:'rot', aufbau:['Tür hinstellen.','Mehl streuen.','Brief hinlegen.'], kurz:['Tür hin','Mehl streuen','Brief hin'] };
  const v=WK.vorbereitung({ nr:9, titel:'X', datum:'2026-12-01', bastelnBis:'2026-11-30', material:[] }, g);
  ok(v.liste.length===4 && v.liste[3].kurz==='Bommel dazulegen', 'Ohne Bommel in den Schritten: „Bommel dazulegen“ kommt dazu');
  const v1=WK.vorbereitung(plan.zeilen[0], G.geschichten[0]);
  ok(v1.liste.length===3 && !v1.liste.some(s=>s.kurz==='Bommel dazulegen'), 'Nr. 1: roter Bommel steht schon in Schritt 3, kein Extra-Schritt');
  ok(JSON.stringify(v1.liste.map(s=>s.kurz))===JSON.stringify(['Tür an die Wand, Karton davor','Mehl streuen, Hausschuh umkippen','Brief, Schnur und roten Bommel dazu']), 'Nr. 1: Muster-Zeilen aus dem Ticket');
}

// Nachbesserungen Strategist (19:17): keine echte Waschmittel-Zeile, Bommel immer als „den … Bommel“
const alleKurz=G.geschichten.flatMap(g=>g.kurz||[]);
ok(!alleKurz.some(k=>/Waschmittel/.test(k)), 'Kein „Waschmittel“ in den kurzen Zeilen (Sicherheit)');
ok(!alleKurz.some(k=>/\b\S+er Bommel\b/.test(k)), 'Bommel immer „den … Bommel“ (kein „weißer Bommel“)');
ok(G.geschichten.find(g=>g.nr===8).kurz.includes('Brief, weißen und goldenen Bommel dazu'), 'Nr. 8: zwei Bommel klar benannt');

// ---------- Seite ----------
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(()=>{ if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:3, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); } });
  const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(B+'/app/wichtel.html?vorbereiten=1'); await p.waitForSelector('#s-geschichte:not([hidden]) #vg-aufbau li');
  ok((await p.locator('#s-geschichte h3').first().innerText()).includes('Startklar für morgen?'), 'Überschrift „Startklar für morgen?“');
  ok(await p.locator('#vg-aufbau li').count()===3, '3 Häkchen');
  const sichtbar=await p.evaluate(()=>[...document.querySelectorAll('#vg-aufbau .zeile b')].map(e=>e.innerText).join(' '));
  ok(sichtbar.split(/\s+/).length<=25, 'Sichtbare Zeilen höchstens 25 Wörter ('+sichtbar.split(/\s+/).length+')');
  ok(!(await p.locator('#vg-aufbau details').first().getAttribute('open')!==null) && /Genauer/.test(await p.locator('#vg-aufbau summary').first().innerText()), 'Ganzer Satz eingeklappt hinter „Genauer“');
  const box=await p.locator('#vg-aufbau .haken').first().boundingBox();
  ok(box && box.width>=44 && box.height>=44, 'Häkchen mindestens 44 px groß');
  ok(await p.locator('#vg-startklar').isHidden(), 'Vor dem Abhaken: noch nicht „Fertig“');
  await p.locator('#vg-aufbau .haken').nth(0).click();
  await p.locator('#vg-aufbau .haken').nth(1).click();
  ok(await p.locator('#vg-aufbau .haken[aria-checked=true]').count()===2, 'Zwei Häkchen gesetzt');
  ok(await p.locator('#vg-startklar').isHidden(), 'Zwei von drei: noch nicht „Fertig“');
  await p.locator('#vg-aufbau .haken').nth(2).click();
  ok(await p.locator('#vg-startklar').isVisible() && (await p.locator('#vg-startklar').innerText()).includes('Fertig. Bommi kann kommen.'), 'Alle Häkchen: „Fertig. Bommi kann kommen.“');
  ok(await p.evaluate(()=>document.getElementById('vg-startklar').classList.contains('plopp')), 'Bommel ploppt');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy 390 px: nichts ragt seitlich heraus');
  await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-haken.png'), fullPage:true}).catch(()=>{});
  await p.reload(); await p.waitForSelector('#s-geschichte:not([hidden]) #vg-aufbau li');
  ok(await p.locator('#vg-aufbau .haken[aria-checked=true]').count()===3 && await p.locator('#vg-startklar').isVisible(), 'Nach dem Neuladen bleiben die Häkchen gesetzt');
  ok(!(await p.evaluate(()=>document.getElementById('vg-startklar').classList.contains('plopp'))), 'Nach dem Neuladen ploppt nichts');
  await p.locator('#vg-aufbau .haken').nth(1).click();
  ok(await p.locator('#vg-startklar').isHidden(), 'Häkchen weg: „Fertig“ verschwindet');
  await p.goto(B+'/app/wichtel.html?vorbereiten=2'); await p.waitForSelector('#s-geschichte:not([hidden]) #vg-aufbau li');
  ok(await p.locator('#vg-aufbau .haken[aria-checked=true]').count()===0, 'Geschichte 2 hat eigene Häkchen');
  ok(errs.length===0, 'Keine Fehler auf der Seite'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
