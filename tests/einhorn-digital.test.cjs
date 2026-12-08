// Einhorn-Tour, Fassung „digital“ (UNICORN-273, Teil B von UNICORN-270): nichts gekauft, nichts gebastelt.
// Geprüft: alle sieben Stationen haben den Block „digital“; kein Text der digitalen Fassung nennt ein Utensil oder
// eine Bastel-Anweisung (draußen, mit Extra, drinnen; auch Texte für Erwachsene, Stichpunkte und Erzähler-Entwurf);
// kein Satz für Kinder nennt eine Kiste (gutes Ende ohne Gegenstand, Abnahme Strategist Nr. 1); die Liste der neuen
// Aufnahmen bleibt klein; Erzähler-Sätze mit Utensil sind gekennzeichnet; der Schalter ist aus, live bleibt alles gleich.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tour=JSON.parse(lies('app/themen/einhorn/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const an=JSON.parse(JSON.stringify(tour)); an.material.an=true;
const P={thema:'einhorn', material:'digital'};

// 1. Form
const M=tour.material||{}, D=M.digital||{};
ok(M.an!==true && !Party.materialAn(tour), 'Schalter ist aus: live gilt die heutige Fassung');
ok(tour.stationen.length===7 && tour.stationen.every(s=>s.digital && typeof s.digital==='object'), 'Alle sieben Stationen haben den Block „digital“');
ok(Array.isArray(D.utensilien) && D.utensilien.length===0 && Array.isArray(D.basteln) && D.basteln.length===0, 'Digital: Material leer, Basteln leer');

// 2. Kein Utensil, keine Bastel-Anweisung (Wörter aus dem Ticket, fest im Test)
const UTENSIL=/Haarreif|Tattoo|Seil|Glücksstein|Zaubertafel|Sticker|Kreide|Karton|\bBand\b|Bänder|Schleife|Kiste|Schüssel|Handtuch|Kissen|Spurenkarte/i;
const BASTELN=/bastel|schneid|kleb|druck|anmalen|bemal|\bmal(t|en)\b/i;
const KEIN_TEXT=['planer','ort','optionen','pic','arc','kind','material'];
for(const ort of ['a','b','c']){
  const funde=[];
  tour.stationen.forEach((s,i)=>{ const e=Object.assign({}, Party.fassung(P, an, i, ort)); KEIN_TEXT.forEach(k=>delete e[k]);
    const t=JSON.stringify(e), u=t.match(UTENSIL)||t.match(BASTELN); if(u) funde.push('Station '+(i+1)+': '+u[0]); });
  ok(!funde.length, 'Stationen digital ('+ort+'): kein Utensil, keine Bastel-Anweisung'+(funde.length?' · '+funde.join(', '):''));
}
{
  const fest=JSON.stringify([D.haus, D.spiel, D.texte, D.info, Object.assign({}, D.erzaehler, {hinweis:''})]), u=fest.match(UTENSIL)||fest.match(BASTELN);
  ok(!u, 'Feste Texte, Stichpunkte und Erzähler-Entwurf digital: kein Utensil, keine Bastel-Anweisung'+(u?' · gefunden: '+u[0]:''));
}

// 3. Gesprochene Sätze: welche weichen von der heutigen Fassung ab? (Liste der neuen Aufnahmen, UNICORN-266)
const saetze=s=>{ const r={}; ['say','say2','seek','after'].forEach(k=>{ if(s[k]) r[k]=s[k]; });
  (s.steps||[]).forEach((x,n)=>{ r['f'+n]=x.say; }); const m=s.merken||{}; ['malen','vergleich'].forEach(k=>{ if(m[k]) r[k]=m[k]; }); return r; };
const neu=[];
tour.stationen.forEach((s,i)=>{ const alt=saetze(s), d=saetze(Party.fassung(P, an, i, 'a', true)); Object.keys(d).forEach(k=>{ if(d[k]!==alt[k]) neu.push('s'+i+'.'+k); }); });
Object.keys(D.texte||{}).forEach(k=>{ if(D.texte[k]!==tour.texte[k]) neu.push(k); });
ok(neu.join(' ')==='s0.say s2.say s3.after s4.after s4.vergleich s6.f0 s6.f1 s6.f2 ende2', 'Neue Aufnahmen für Funkel: genau neun Sätze · '+neu.join(' '));
{
  const kinder=[]; tour.stationen.forEach((s,i)=>{ const d=saetze(Party.fassung(P, an, i, 'c', true)); Object.keys(d).forEach(k=>kinder.push(d[k])); });
  const t2=JSON.parse(JSON.stringify(an)); Party.materialFest(P, t2); ['start','ende','ende2','heim','heim2'].forEach(k=>kinder.push(t2.texte[k]));
  kinder.push(JSON.stringify(D.erzaehler));
  const k=kinder.join('\n').match(/Kiste|Öffnet/i);
  ok(!k && /Fridolin sagt Danke/.test(t2.texte.ende2) && /Urkunde/.test(t2.texte.ende2), 'Gutes Ende ohne Gegenstand: keine Kiste, Fridolin bedankt sich, Urkunde im Spiegel'+(k?' · gefunden: '+k[0]:''));
  ok(tour.stationen[4].digital.merken && !tour.stationen[4].digital.merken.malen && !tour.stationen[4].digital.merken.drinnen, 'Station 5 digital: Spur merken und tippen, ohne Malen');
}

// 4. Erzähler: Was ein Utensil nennt, ist gekennzeichnet und hat einen Entwurf
{
  const E=tour.erzaehler, nu=E.nenntUtensil||[], offen=[], ohne=[];
  const pruef=(wo, key, text)=>{ if(UTENSIL.test(text) || /hinlegen|dazulegen|Klopft/.test(text)) { if(!nu.includes(key)) offen.push(wo+' '+key); } };
  Object.keys(E.kaka).forEach(i=>Object.keys(E.kaka[i]).forEach(s=>pruef('kaka', i+'.'+s, E.kaka[i][s].a)));
  Object.keys(E.kern).forEach(i=>Object.keys(E.kern[i]).forEach(s=>pruef('kern', i+'.'+s, E.kern[i][s].a)));
  Object.keys(E.also).forEach(k=>pruef('also', k, E.also[k].a));
  Object.keys(E.gag).forEach(f=>Object.keys(E.gag[f]).forEach(k=>pruef('gag '+f, k, E.gag[f][k])));
  ok(!offen.length, 'Erzähler: jeder Satz mit Utensil steht in „nenntUtensil“'+(offen.length?' · fehlt: '+offen.join(', '):''));
  nu.forEach(k=>{ if(!((D.erzaehler||{}).kaka||{})[k]) ohne.push(k); });
  ok(nu.length===7 && !ohne.length, 'Erzähler: zu jeder gekennzeichneten Stelle gibt es einen digitalen Entwurf'+(ohne.length?' · fehlt: '+ohne.join(', '):''));
}

// 5. Stichpunkte für Erwachsene: jede Stelle mit Utensil hat eine digitale Fassung
{
  const fehlt=[], form=[];
  Object.keys(tour.info).forEach(k=>{ const e=tour.info[k]; if(Object.keys(e).some(v=>UTENSIL.test(JSON.stringify(e[v])) || /hinlegen|\blegen\b/.test(JSON.stringify(e[v]))) && !(D.info||{})[k]) fehlt.push(k); });
  Object.keys(D.info||{}).forEach(k=>{ const e=D.info[k]; if(!tour.info[k] || !Array.isArray(e.a) || !e.a.every(z=>Array.isArray(z) && z.length===2)) form.push(k); });
  ok(!fehlt.length && !form.length, 'Stichpunkte: jede Stelle mit Utensil hat eine digitale Fassung'+(fehlt.length?' · fehlt: '+fehlt.join(', '):'')+(form.length?' · Form: '+form.join(', '):''));
}

// 6. Im Spiel (Schalter nur im Test eingeschaltet)
(async()=>{
  const b=await chromium.launch(), pf=[];
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  async function spiel(party, zustand, schalter){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    if(schalter) await c.route(/themen\/einhorn\/tour\.json/, r=>r.fulfill({contentType:'application/json', body:JSON.stringify(an)}));
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([party, zustand, punkte, speicher])=>{
      localStorage.clear();
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:zustand.variante||'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem('sj.party.einhorn', JSON.stringify(Object.assign({thema:'einhorn', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00'}, party)));
      localStorage.setItem(speicher+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zustand)));
    }, [party, zustand, PUNKTE, tour.speicher]);
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1200);
    return p;
  }
  const dig={material:'digital'};
  const sagen=async p=>{ await p.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({k:k,t:t}); return true; }; document.getElementById('btn-speak').click(); }); await p.waitForTimeout(500); return (await p.evaluate(()=>window.LOG))[0]||{}; };
  const info=async p=>{ await p.evaluate(()=>{ const k=document.getElementById('btn-info'); if(k.getAttribute('aria-expanded')!=='true') k.click(); }); await p.waitForTimeout(200); return p.evaluate(()=>document.getElementById('jetzt-info').textContent); };
  let p=await spiel(dig, {idx:2, phase:'scene'}, true);
  let a=await sagen(p), z=await info(p);
  ok(a.k==='s2.frage.digital' && a.t===tour.stationen[2].digital.say, 'Spiel digital: Station 3 mit eigenem Satz und eigenem Schlüssel (s2.frage.digital)');
  ok(/an den Händen/.test(z) && !UTENSIL.test(z), 'Spiel digital: Stichpunkte für Erwachsene ohne Utensil');
  ok(!UTENSIL.test(await p.evaluate(()=>document.body.innerText)), 'Spiel digital: Bildschirm an Station 3 nennt kein Utensil');
  await p.context().close();
  p=await spiel(dig, {idx:3, phase:'seek', variante:'c'}, true);
  a=await sagen(p); z=await info(p);
  ok(a.k==='s3.weg' && a.t===tour.stationen[3].seek, 'Spiel digital drinnen: gleicher Satz behält Schlüssel und Aufnahme (s3.weg)');
  ok(z.length>10 && !UTENSIL.test(z), 'Spiel digital drinnen: Stichpunkte ohne Utensil');
  await p.context().close();
  p=await spiel(dig, {idx:6, phase:'end'}, true);
  z=await info(p); const seite=await p.evaluate(()=>document.body.innerText);
  ok(/Urkunde/.test(z) && !/Kiste/.test(z) && !/Kiste|Sticker/.test(seite) && /Macht Fridolins Bau bunt!/.test(seite), 'Spiel digital: Schluss ohne Kiste und ohne Sticker, mit eigener Überschrift (erst den Bau bunt tippen, UNICORN-274)');
  await p.context().close();
  // Live: Schalter aus, alles wie bisher
  p=await spiel(dig, {idx:2, phase:'scene'}, false);
  a=await sagen(p); z=await info(p);
  ok(a.k==='s2.frage' && a.t===tour.stationen[2].say && /Seil/.test(z), 'Live (Schalter aus): Satz, Schlüssel und Stichpunkte wie bisher');
  await p.context().close();
  ok(/erzSatz\(fig, state\.idx, state\.step, matHier\(state\.idx\)==='digital' \? 'a' : state\.variante\)/.test(lies('app/spiel.html')), 'Erzähler: an digitalen Stationen die Sätze der Grundfassung, nicht die für drinnen');
  ok(pf.length===0, 'Keine Seitenfehler'+(pf.length?' · '+pf.join(' | '):''));
  await b.close();
  console.log(fehler ? '\n'+fehler+' Fehler' : '\nAlles grün');
  process.exit(fehler?1:0);
})();
