// Einhorn-Tour, Fassung „kauf“ (UNICORN-275, Teil D von UNICORN-270): alles bestellt, nichts gebastelt. Schalter an seit UNICORN-311.
// Geprüft: eine Party ohne Wahl bleibt gleich; in Komplett-Kauf gibt es keine Bastel-Anweisung und nichts Selbstgemachtes; jedes Ding
// hat einen Artikel oder ist „von zu Hause, ohne Basteln“; neue Artikel hat Felix gewählt (Link, Preis, 13.12.) und sie stehen
// in der Preis-Prüfliste; die gesprochenen Sätze bleiben, es braucht keine neue Aufnahme.
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tour=JSON.parse(lies('app/themen/einhorn/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const an=tour;
const P={thema:'einhorn', material:'kauf'};
const M=tour.material||{}, K=M.kauf||{}, W=M.woerter||{};
const re=l=>new RegExp(l.join('|'),'i');

// 1. Party ohne Wahl unverändert
ok(M.an===true && Party.materialAn(tour), 'Schalter ist an (UNICORN-311)');
ok(tour.stationen.every((s,i)=>['a','b','c'].every(o=>JSON.stringify(Party.fassung({thema:'einhorn'}, tour, i, o))===JSON.stringify(Object.assign({}, s, (((tour.varianten||{})[o]||{}).st||{})[i]||{})))), 'Ohne Wahl in der Party ändert „kauf“ keine Station');
ok(tour.utensilien.every(u=>/^u\d+$/.test(u.id)) && tour.utensilien.length===12, 'Material-Liste von heute unverändert: zwölf Artikel, keine neuen darin');
ok(JSON.stringify(tour.vorbereitung.basteln.map(b=>b.x)).includes('Stickerbogen'), 'Basteln von heute steht noch da (gilt weiter für die Fassung wie bisher)');

// 2. Form
const neu=K.neu||[], alle=id=>tour.utensilien.find(u=>u.id===id)||neu.find(u=>u.id===id);
ok(Array.isArray(K.basteln) && K.basteln.length===0, 'Komplett-Kauf: Basteln ist leer');
ok((K.utensilien||[]).length>=10 && K.utensilien.every(alle), 'Jeder Artikel der Fassung ist bekannt ('+(K.utensilien||[]).length+')');
ok(!K.utensilien.includes('u11') && !K.utensilien.includes('u7') && Object.keys(K.statt||{}).join()==='u7,u11' && Object.values(K.statt).flat().every(id=>K.utensilien.includes(id)),
  'Schuhkarton und grauer Karton (u11) und der Stickerbogen (u7) sind ersetzt');
ok(neu.length===4 && neu.every(u=>/^k\d$/.test(u.id) && u.name && u.wann && typeof u.preis==='number' && !u.geschaetzt && /^B0[A-Z0-9]{8}$/.test(u.asin) && u.link==='https://www.amazon.de/dp/'+u.asin && !/Link folgt/.test(u.hinweis||'')),
  'Neue Artikel von Felix gewählt: Artikelnummer, kurzer Link, echter Preis');
ok(neu.every(u=>K.utensilien.includes(u.id)), 'Alle neuen Artikel gehören zur Fassung');
const band=neu.find(u=>u.id==='k2');
ok(band && ['Blau','Pink','Grün','Rot','Weiß'].every(f=>band.hinweis.includes(f)) && /zusammen/.test(band.hinweis), 'Satinband: Hinweis nennt alle Farben von Station 4, Rot und Weiß zusammen (UNICORN-312)');

// 3. Jedes Ding hat einen Artikel oder kommt von zu Hause, ohne Basteln
const dinge=K.dinge||[];
ok(dinge.length>=12 && dinge.every(d=>d.x && d.wofuer && ((Array.isArray(d.u) && d.u.length && d.u.every(id=>K.utensilien.includes(id))) || d.haus===true)),
  'Jedes Ding hat einen Artikel oder ist „von zu Hause“ ('+dinge.length+' Dinge)');
ok(K.utensilien.every(id=>dinge.some(d=>(d.u||[]).includes(id))), 'Jeder Artikel wird für ein Ding gebraucht');
ok(dinge.filter(d=>d.haus).every(d=>/Tablet|Handtuch|Kissen|Schüssel/.test(d.x)), 'Von zu Hause nur Dinge ohne Basteln (Tablet, Handtuch, Kissen, Schüssel)');
ok(dinge.every(d=>!d.notfalls) && !/Tablet oder Handy/.test(JSON.stringify(K)), 'Kein „notfalls selbst machen“, nur „Tablet“ (Wortliste)');

// 4. Keine Bastel-Anweisung, nichts Selbstgemachtes
const BASTELN=re(W.bastelnKauf||W.basteln), NICHT=re(W.nichtKauf||['Karton']);
{
  const fest=JSON.stringify(Object.assign({}, K, {hinweis:'', kurz:'', basteln:undefined})), f=   // „Nichts basteln.“ in kurz ist gewollt
  fest.match(BASTELN)||fest.match(NICHT);
  ok(!f, 'Feste Texte, Dinge und Stichpunkte: keine Bastel-Anweisung, nichts Selbstgemachtes'+(f?' · gefunden: '+f[0]:''));
}
const KEIN_TEXT=['planer','ort','optionen','pic','arc','kind','material','digital'];
for(const ort of ['a','b','c']){
  const funde=[];
  tour.stationen.forEach((s,i)=>{ if(!s.kauf) return; const e=Object.assign({}, Party.fassung(P, an, i, ort)); KEIN_TEXT.forEach(k=>delete e[k]);
    const t=JSON.stringify(e), f=t.match(BASTELN)||t.match(NICHT); if(f) funde.push('Station '+(i+1)+': '+f[0]); });
  ok(!funde.length, 'Stationen mit eigener Fassung ('+ort+'): keine Bastel-Anweisung, nichts Selbstgemachtes'+(funde.length?' · '+funde.join(', '):''));
}
ok(/graue Box/.test(JSON.stringify(Party.fassung(P, an, 6, 'a').steps)) && /grauer Karton/.test(JSON.stringify(tour.stationen[6].steps)), 'Station 7: „graue Box“ statt „grauer Karton“');
{
  const c=Party.fassung(P, an, 4, 'c');
  ok(c.material==='kauf' && c.merken && !c.merken.drinnen && c.merken.malen && /im Flur/.test(c.frageNebel), 'Station 5 drinnen: Spur auf die Zaubertafel malen wie draußen, keine selbst gemalten Zettel');
}

// 5. Gesprochene Sätze bleiben: keine neue Aufnahme
{
  const saetze=s=>{ const r=[]; ['say','say2','seek','after'].forEach(k=>{ if(s[k]) r.push(s[k]); }); (s.steps||[]).forEach(x=>r.push(x.say));
    const m=s.merken||{}; ['malen','vergleich'].forEach(k=>{ if(m[k]) r.push(m[k]); }); return r; };
  const heute=new Set(tour.stationen.flatMap(saetze)), fremd=[];
  tour.stationen.forEach((s,i)=>['a','c'].forEach(o=>saetze(Party.fassung(P, an, i, o, true)).forEach(x=>{ if(!heute.has(x)) fremd.push((i+1)+o); })));
  ok(!fremd.length && !K.texte, 'Keine neuen Sätze für Funkel'+(fremd.length?' · '+fremd.join(', '):''));
}

// 6. Stichpunkte für Erwachsene: wo „kauf“ eigene hat, gibt es die genannten Spielarten in der Grundfassung
ok(Object.keys(K.info||{}).every(k=>tour.info[k] && Object.keys(K.info[k]).every(o=>/^[ac]$/.test(o) && Array.isArray(K.info[k][o]) && K.info[k][o].every(z=>z.length===2))), 'Eigene Stichpunkte passen zur Form der Tour');
ok(/material\[mv\]/.test(lies('app/spiel.html')), 'Das Spiel liest die Stichpunkte der Variante');

// 7. Mischung je Station: nur bekannte Artikel
ok(((M.gemischt||{}).stationen||[]).length===7 && M.gemischt.stationen.every((x,i)=>x.s===i+1 && x.kauf.every(id=>K.utensilien.includes(id))), 'Mischung: je Station die Artikel der gekauften Fassung');

// 8. Preis-Prüfliste und Summe
{
  const { daten, markdown }=require('./preis-pruefliste.cjs'), d=daten(), md=markdown(d);
  ok(neu.every(u=>md.includes(u.name)) && /Komplett-Kauf“ \(Entwurf/.test(md), 'Neue Artikel stehen in der Preis-Prüfliste, als Entwurf');
  const k=d.summen.einhornKauf;
  ok(k && k.ohnePreis===0 && k.summe>d.summen.einhorn.alles && k.summe<200, 'Summe Komplett-Kauf für 10 Kinder: '+(k&&k.summe)+' € (heute „Alles“: '+d.summen.einhorn.alles+' €)');
}

process.exit(fehler?1:0);
