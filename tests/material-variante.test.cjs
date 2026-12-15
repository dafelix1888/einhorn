// Material-Variante als zweite Achse (UNICORN-272, Teil A von UNICORN-270): digital, kauf, gemischt je Station.
// Geprüft: ohne Angabe ist jede Station gleich wie bisher (alle Themen, alle Spielarten); der Schalter im Thema
// (tour.material.an) entscheidet; Reihenfolge Station, Spielart, Block, darin Spielart; Mischung je Station;
// Sätze der Variante bekommen einen eigenen Schlüssel und werden ohne Aufnahme nur gezeigt; Erzähler-Sätze mit
// „nenntUtensil“ fallen an digitalen Stationen weg.
// Test je Variante für jedes Thema (Abnahme Strategist, UNICORN-270 Nr. 3): kein Utensil-Wort in digitalen Stationen,
// keine Bastel-Anweisung in „digital“ und „kauf“. Die Wörter stehen im Thema (material.woerter). Ein Thema, das noch
// nicht öffentlich ist, meldet nur; ein öffentliches Thema scheitert.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));

// party.js ohne Browser laden
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const themen=fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json'))).filter(d=>Array.isArray(tourVon(d).stationen));
const katalog=JSON.parse(lies('app/themen/index.json')).themen;
const oeffentlich=id=>(katalog.find(t=>t.id===id)||{}).status==='verfuegbar';
ok(themen.includes('einhorn') && themen.includes('piraten'), 'Themen mit Tour gefunden: '+themen.join(', '));

// 1. Ohne Angabe gleich wie bisher (so hat das Spiel bis heute gemischt: Station, dann varianten.x.st)
const frueher=(tour,i,ort)=>{ const s=tour.stationen[i], o=((tour.varianten[ort]||{}).st||{})[i]; return o ? Object.assign({}, s, o) : s; };
for(const id of themen){
  const tour=tourVon(id); let gleich=true, gleichMit=true;
  for(const p of [null, {thema:id}, {thema:id, material:'unsinn'}])
    for(const ort of ['a','b','c']) tour.stationen.forEach((s,i)=>{ if(JSON.stringify(Party.fassung(p, tour, i, ort))!==JSON.stringify(frueher(tour,i,ort))) gleich=false; });
  ok(gleich, id+': ohne Angabe ist jede Station gleich wie bisher (a, b, c)');
  if(!Party.materialAn(tour)){
    for(const m of ['digital','kauf','gemischt','gekauft']) tour.stationen.forEach((s,i)=>{ if(JSON.stringify(Party.fassung({thema:id, material:m, materialJe:{1:'digital'}}, tour, i, 'a'))!==JSON.stringify(frueher(tour,i,'a'))) gleichMit=false; });
    ok(gleichMit && Party.material({material:'digital'}, tour)==='', id+': Schalter aus, eine Angabe in der Party ändert nichts');
  }
}
ok(Party.materialAn(tourVon('einhorn')) && Party.material({thema:'einhorn'}, tourVon('einhorn'))==='', 'Einhorn (öffentlich): Schalter ist an (UNICORN-311), ohne Wahl gilt die Fassung wie bisher');

// 2. Reihenfolge und Mischung an einer kleinen Tour
{
  const t={material:{an:true, digital:{texte:{ende:'Ende digital'}, spiel:{farbeGo:'Los'}}, kauf:{}}, texte:{start:'Start', ende:'Ende'}, spiel:{farbeGo:'Weiter'},
    varianten:{a:{}, c:{st:{1:{wo:'Flur', task:'Drinnen mit Band'}}}},
    stationen:[{say:'Hallo'}, {wo:'Am Baum', seek:'Sucht den Stock.', task:'Stock holen', say:'Fein', ohne:{seek:'Ohne Zettel', say:'Ohne Zettel fein'},
      digital:{seek:'Schaut in den Spiegel.', task:'Tippen', c:{task:'Drinnen tippen'}}, kauf:{task:'Gekauften Stock holen'}}, {say:'Drei', task:'Drei'}]};
  const d={material:'digital'}, f=(p,i,o,n)=>Party.fassung(p,t,i,o,n);
  ok(f(d,1,'a').seek==='Schaut in den Spiegel.' && f(d,1,'a').task==='Tippen' && f(d,1,'a').wo==='Am Baum', 'digital: Block überschreibt die Station');
  ok(f(d,1,'c').wo==='Flur' && f(d,1,'c').task==='Drinnen tippen', 'Reihenfolge: Station, Spielart, Block, darin die Spielart');
  ok(f(d,1,'b').task==='Tippen' && f(d,1,'a').material==='digital' && !('digital' in f(d,1,'a')) && !('kauf' in f(d,1,'a')), 'Fassung trägt die Variante, nicht die Blöcke');
  ok(f(d,1,'c').ohne.seek===undefined && f(d,1,'c').ohne.say==='Ohne Zettel fein', 'Satz der Variante geht vor „ohne Ausdrucke“');
  ok(f(d,1,'c',true).wo==='Am Baum' && f(d,1,'c',true).task==='Drinnen tippen', 'Für gesprochene Sätze: nur der Block, ohne Spielart');
  ok(f(d,2,'a')===t.stationen[2] && f(d,0,'a')===t.stationen[0], 'Station ohne Block bleibt unberührt');
  ok(f({material:'gekauft'},1,'a').task==='Gekauften Stock holen' && Party.material({material:'gekauft'}, t)==='kauf', '„gekauft“ heißt „kauf“');
  const g={material:'gemischt', materialJe:{1:'digital', 2:'echt'}};
  ok(Party.materialStation(g,t,1)==='digital' && Party.materialStation(g,t,2)==='kauf' && Party.materialStation(g,t,0)==='', 'gemischt: je Station „echt“ (kauf) oder „digital“, sonst wie bisher');
  ok(f({material:'gemischt', materialJe:{1:'echt'}},1,'a').task==='Gekauften Stock holen' && f({material:'gemischt', materialJe:{}},1,'a')===t.stationen[1], 'gemischt: Block je Station');
  const t2=JSON.parse(JSON.stringify(t)), anders=Party.materialFest(d, t2);
  ok(t2.texte.ende==='Ende digital' && t2.texte.start==='Start' && t2.spiel.farbeGo==='Los' && anders.ende===true && !anders.start, 'Feste Texte der Variante liegen über „texte“ und „spiel“');
  const t3=JSON.parse(JSON.stringify(t)); Party.materialFest(null, t3); Party.materialFest({material:'gemischt'}, t3);
  ok(t3.texte.ende==='Ende', 'Feste Texte: ohne Angabe und bei „gemischt“ unverändert');
  ok(JSON.stringify(Party.planKern({}, {thema:'x', material:'digital', materialJe:{1:'digital'}}).party).includes('"material":"digital"') && !JSON.stringify(Party.planKern({}, {thema:'x'}).party).includes('material'), 'Link zum Spiel nimmt die Variante mit, ohne Angabe bleibt er wie bisher');
}

// 3. Piraten: Engine liefert dasselbe wie die Hilfsfunktion aus dem Text-Test (tests/piraten.test.cjs, 1c)
{
  const tour=tourVon('piraten');
  const hilfe=(i, ort, mat)=>{ const s=tour.stationen[i], o=Object.assign({}, s, ((tour.varianten[ort]||{}).st||{})[i]||{}), b=s[mat]||{};
    Object.keys(b).forEach(k=>{ if(!/^[abc]$/.test(k)) o[k]=b[k]; }); Object.assign(o, b[ort]||{}); delete o.digital; delete o.kauf; delete o.ohne; return JSON.stringify(o, Object.keys(o).sort()); };
  let gleich=true;
  for(const mat of ['digital','kauf']) for(const ort of ['a','c']) tour.stationen.forEach((s,i)=>{
    const e=Object.assign({}, Party.fassung({thema:'piraten', material:mat}, tour, i, ort)); delete e.material; delete e.ohne; delete e.digital; delete e.kauf;
    if(JSON.stringify(e, Object.keys(e).sort())!==hilfe(i,ort,mat)){ gleich=false; console.log('  weicht ab: Station '+i+' '+mat+' '+ort); } });
  ok(Party.materialAn(tour) && gleich, 'Piraten: Schalter an, Engine und Text-Test mischen gleich (digital, kauf; draußen, drinnen)');
}

// 4. Test je Variante, für jedes Thema
const KEIN_TEXT=['planer','ort','optionen','pic','arc','kind','material'];
for(const id of themen){
  const tour=tourVon(id), streng=oeffentlich(id), melde=(c,t)=>{ if(c || streng) ok(c, t); else console.log('Hinweis (Entwurf) '+t); };
  if(!tour.material || !(tour.material.digital || tour.material.kauf)){ console.log('Hinweis '+id+': noch keine Varianten im Thema, nichts zu prüfen'); continue; }
  const w=tour.material.woerter||{}, re=l=>l && l.length ? new RegExp(l.join('|'), 'i') : null;
  const utensil=re(w.utensil), basteln=re(w.basteln), bastelnKauf=re(w.bastelnKauf)||basteln, nichtKauf=re(w.nichtKauf);   // bastelnKauf: eigene Liste für „kauf“, wenn Kinder dort malen oder kleben dürfen (UNICORN-275)
  melde(!!utensil && !!basteln, id+': Wortliste im Thema (material.woerter: utensil, basteln)');
  if(!utensil || !basteln) continue;
  const an=Object.assign({}, tour, {material:Object.assign({}, tour.material, {an:true})});
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:id, material:mat}, an, i, ort)); KEIN_TEXT.forEach(k=>delete e[k]); return s[mat] ? JSON.stringify(e) : ''; }).join('\n');
  for(const ort of Object.keys(tour.varianten).filter(o=>o!=='b')){
    const d=text('digital', ort), k=text('kauf', ort);
    const du=d.match(utensil), db=d.match(basteln), kb=k.match(bastelnKauf), kn=nichtKauf && k.match(nichtKauf);
    melde(!du, id+' digital ('+ort+'): kein Utensil-Wort'+(du?' · gefunden: '+du[0]:''));
    melde(!db, id+' digital ('+ort+'): keine Bastel-Anweisung'+(db?' · gefunden: '+db[0]:''));
    melde(!kb && !kn, id+' kauf ('+ort+'): keine Bastel-Anweisung, nichts Selbstgemachtes'+((kb||kn)?' · gefunden: '+(kb||kn)[0]:''));
  }
  const fest=JSON.stringify([(tour.material.digital||{}).spiel, (tour.material.digital||{}).texte, (tour.material.digital||{}).haus]);
  melde(!utensil.test(fest) && !basteln.test(fest), id+' digital: feste Texte ohne Utensil und ohne Basteln');
}

// 5. Im Spiel
(async()=>{
  const b=await chromium.launch(), pf=[];
  const tour=tourVon('piraten'), ein=tourVon('einhorn');
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  async function spiel(thema, party, zustand, opt){
    opt=opt||{};
    const c=await b.newContext({viewport:{width:393,height:852}, serviceWorkers:opt.ohnePaket?'block':'allow'});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.SPK=0;
      try{ SpeechSynthesis.prototype.speak=function(u){ window.SPK++; setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    // Thema ohne Stimmen-Paket nachstellen (Piraten haben seit UNICORN-266 eigene Aufnahmen)
    if(opt.ohnePaket) await c.route(/themen\/piraten\/tour\.json/, r=>{ const o=JSON.parse(JSON.stringify(tour)); delete o.stimmen.pakete; r.fulfill({contentType:'application/json', body:JSON.stringify(o)}); });
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(thema+': '+e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([thema, party, zustand, punkte, speicher, clip])=>{
      localStorage.clear();
      localStorage.setItem('sj.plan.'+thema, JSON.stringify({format:1,thema:thema,variante:zustand.variante||'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      if(party) localStorage.setItem('sj.party.'+thema, JSON.stringify(Object.assign({thema:thema, kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00'}, party)));
      localStorage.setItem(speicher+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zustand)));
      if(!clip) return null;
      return new Promise(fertig=>{ const rq=indexedDB.open(speicher,1); rq.onupgradeneeded=()=>rq.result.createObjectStore('clips');
        rq.onsuccess=()=>{ const tx=rq.result.transaction('clips','readwrite'); tx.objectStore('clips').put({type:'audio/mpeg', buf:new ArrayBuffer(8), h:'x'}, 'heim'); tx.oncomplete=()=>{ rq.result.close(); fertig(); }; }; });
    }, [thema, party, zustand, PUNKTE, thema==='piraten'?tour.speicher:ein.speicher, !!opt.clip]);
    await p.goto(B+'spiel.html?thema='+thema); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1200);
    if(!opt.echt) await p.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({w:w,k:k,t:t}); return true; }; });
    return p;
  }
  const sagen=async p=>{ await p.evaluate(()=>{ window.LOG&&(LOG.length=0); document.getElementById('btn-speak').click(); }); await p.waitForTimeout(500); return p.evaluate(()=>window.LOG||[]); };
  const zeigt=p=>p.evaluate(()=>document.getElementById('scene-say').textContent);
  const s1=tour.stationen[1];

  // 5a. Piraten ohne Angabe: wie bisher
  let p=await spiel('piraten', {}, {idx:1, phase:'seek'});
  let l=await sagen(p);
  ok(await zeigt(p)===s1.seek && l[0] && l[0].k==='s1.weg', 'Spiel ohne Angabe: Satz und Schlüssel wie bisher (s1.weg)');
  await p.context().close();

  // 5b. Piraten digital: Satz, Schlüssel, Aufgabe und Knopf der Variante
  p=await spiel('piraten', {material:'digital'}, {idx:1, phase:'seek'});
  l=await sagen(p);
  ok(await zeigt(p)===s1.digital.seek && s1.digital.seek!==s1.seek, 'Spiel digital: der Satz der Variante steht im Fernrohr');
  ok(l[0] && l[0].k==='s1.weg.digital' && l[0].t===s1.digital.seek, 'Spiel digital: eigener Schlüssel für den Satz (s1.weg.digital)');
  await p.context().close();
  p=await spiel('piraten', {material:'digital'}, {idx:1, phase:'scene'});
  ok((await p.evaluate(()=>document.body.innerText)).includes(s1.digital.task), 'Spiel digital: Aufgabe der Variante');
  l=await sagen(p);
  ok(l[0] && l[0].k==='s1.frage', 'Spiel digital: Satz ohne eigenen Text behält Schlüssel und Aufnahme (s1.frage)');
  await p.context().close();
  p=await spiel('piraten', {material:'digital'}, {idx:2, phase:'scene', step:1});
  ok((await p.textContent('#btn-main')||'').trim()===tour.stationen[2].digital.go, 'Spiel digital: Knopf der Variante');
  await p.context().close();
  p=await spiel('piraten', {material:'digital'}, {idx:6, phase:'end'});
  l=await sagen(p);
  ok(l[0] && l[0].k==='ende.a.digital' && l[0].t===tour.material.digital.texte.ende, 'Spiel digital: fester Text der Variante mit eigenem Schlüssel (ende.a.digital)');
  await p.context().close();

  // 5c. Mischung: Station 1 gekauft, Station 2 digital
  p=await spiel('piraten', {material:'gemischt', materialJe:{1:'echt', 2:'digital'}}, {idx:1, phase:'scene'});
  ok((await p.evaluate(()=>document.body.innerText)).includes(s1.kauf.task), 'Spiel gemischt: Station 1 in der gekauften Fassung');
  await p.context().close();
  p=await spiel('piraten', {material:'gemischt', materialJe:{1:'echt', 2:'digital'}}, {idx:2, phase:'scene', step:1});
  l=await sagen(p);
  ok(l[0] && l[0].k==='s2.antwort.digital' && l[0].t===tour.stationen[2].digital.after, 'Spiel gemischt: Station 2 digital');
  await p.context().close();

  // 5d. Drinnen: Block der Variante, darin die Spielart
  p=await spiel('piraten', {material:'kauf', ort:'drinnen'}, {idx:1, phase:'scene', variante:'c'});
  ok((await p.evaluate(()=>document.body.innerText)).includes(s1.kauf.c.task), 'Spiel kauf drinnen: Aufgabe aus dem Block für drinnen');
  await p.context().close();

  // 5e. Sprecher: Satz der Variante ohne Aufnahme wird nur gezeigt, sobald das Thema Aufnahmen hat
  p=await spiel('piraten', {material:'digital'}, {idx:1, phase:'seek'}, {echt:true, clip:true, ohnePaket:true});
  await p.evaluate(()=>document.getElementById('btn-speak').click()); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>window.SPK)===0 && await zeigt(p)===s1.digital.seek, 'Sprecher: Satz der Variante ohne Aufnahme wird gezeigt, nicht gesprochen');
  await p.context().close();
  p=await spiel('piraten', {material:'digital'}, {idx:1, phase:'seek'}, {echt:true, ohnePaket:true});
  await p.evaluate(()=>document.getElementById('btn-speak').click()); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>window.SPK)>=1, 'Sprecher: Thema ganz ohne Aufnahmen spricht weiter mit der Computerstimme');
  await p.context().close();
  // Piraten mit Paket (UNICORN-266): alle Aufnahmen kommen ins Gerät, Kringel spricht auch den Satz der Variante
  p=await spiel('piraten', {material:'digital'}, {idx:1, phase:'seek'}, {echt:true});
  const imGeraet=()=>p.evaluate(sp=>new Promise(f=>{ const rq=indexedDB.open(sp,1); rq.onsuccess=()=>{ const g=rq.result.transaction('clips').objectStore('clips').getAllKeys(); g.onsuccess=()=>{ rq.result.close(); f(g.result); }; }; rq.onerror=()=>f([]); }), tour.speicher);
  const soll=Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname,'..','stimmen/pakete/piraten-index.json'),'utf8')).basis);
  let da=[]; for(let n=0; n<30 && da.length<soll.length; n++){ da=await imGeraet(); if(da.length<soll.length) await p.waitForTimeout(500); }
  ok(soll.length>=42 && soll.every(k=>da.includes(k)), 'Piraten: alle '+soll.length+' Aufnahmen aus dem Paket im Gerät');
  await p.evaluate(()=>document.getElementById('btn-speak').click()); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>window.SPK)===0, 'Piraten: Aufnahme statt Computerstimme');
  await p.context().close();

  // 5f. Einhorn (öffentlich): Angabe in der Party ändert nichts
  p=await spiel('einhorn', {material:'digital', materialJe:{1:'digital'}}, {idx:1, phase:'seek'});
  l=await sagen(p);
  ok(await zeigt(p)===ein.stationen[1].seek && l[0] && l[0].k==='s1.weg', 'Einhorn: live unverändert, auch mit Angabe in der Party');
  await p.context().close();

  // 5g. Erzähler: Kennzeichen „nenntUtensil“ ist verdrahtet
  const sp=lies('app/spiel.html');
  ok(/matHier\(state\.idx\)==='digital' && \(EZ\.nenntUtensil\|\|\[\]\)\.indexOf\(state\.idx\+'\.'\+state\.step\)>=0\)\{[^\n]*\n[^\n]*erzDigital\([^\n]*\n\s*if\(d && clips\[d\.key\]\)\{ d\.fig=fd; return d; \}\n\s*return null;/.test(sp), 'Erzähler: Sätze mit „nenntUtensil“ fallen an digitalen Stationen weg (eigener Satz nur mit Aufnahme, UNICORN-270)');
  // Knopf nach dem Farbrätsel folgt bei „Gemischt“ der Fassung der Station (UNICORN-276)
  {
    const m=sp.match(/function farbeGoHier\(\)\{[^\n]*\}/);
    ok(!!m && /farbeGoHier\(\)/.test(sp.replace(m ? m[0] : '', '')), 'Spiel: Knopf nach dem Farbrätsel nimmt farbeGoHier()');
    const go=(ganz, hier)=>vm.runInNewContext((m ? m[0] : '')+'; farbeGoHier()', {MAT_GANZ:ganz, matHier:()=>hier, state:{idx:2}, SPIEL:{farbeGo:'Fetzen gefunden, weiter'}, TOUR:{material:{digital:{spiel:{farbeGo:'Weiter'}}, kauf:{}}}});
    ok(go('gemischt','digital')==='Weiter', 'Gemischt, Station digital: Knopf der digitalen Fassung');
    ok(go('gemischt','kauf')==='Fetzen gefunden, weiter' && go('gemischt','')==='Fetzen gefunden, weiter', 'Gemischt, Station gekauft: Knopf wie bisher');
    ok(go('digital','digital')==='Fetzen gefunden, weiter' && go('','')==='Fetzen gefunden, weiter', 'Ganz digital und ohne Material-Weg: Text kommt wie bisher aus „spiel“');
  }
  ok(pf.length===0, 'Keine Seitenfehler'+(pf.length?' · '+pf.join(' | '):''));
  await b.close();
  console.log(fehler ? '\n'+fehler+' Fehler' : '\nAlles grün');
  process.exit(fehler?1:0);
})();
