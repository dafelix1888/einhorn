// Detektiv-Schatzsuche „Die Spur der Keksdiebe“, Teil 1 (UNICORN-333): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/detektiv/: Texte aus docs/detektiv/drehbuch-skizze.md, Platzhalter-Bilder, Computerstimme, noch nicht öffentlich.
// Geprüft: nicht freigeschaltet; gesprochene Sätze wörtlich aus der Skizze und in „echt“ und „digital“ gleich; das Gerät heißt „Lupe“;
// je Station „echt“ (Grundfassung, Block „kauf“ leer) und „digital“; Planer, Party, Startklar, Druck, Generalprobe und Tour
// (draußen echt und digital, drinnen echt; drinnen digital nur am Text) bis „zu Hause“. Muster: tests/dino.test.cjs und tests/ritter.test.cjs.
// In tests/abenteuer-regeln.test.cjs (ABENTEUER) kommt das Thema erst mit dem Freischalten (UNICORN-336).
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
require('vm').runInNewContext(lies('app/party.js'), box);   // party.js ohne Browser laden
const Party=box.Party;

// 1. Inhalte
const tour=JSON.parse(lies('app/themen/detektiv/tour.json')), alles=JSON.stringify(tour);
const eintrag=JSON.parse(lies('app/themen/index.json')).themen.find(t=>t.id==='detektiv');
ok(eintrag && eintrag.status==='bald' && !eintrag.tour, 'Detektiv ist nicht freigeschaltet: Themenliste „bald“, ohne Tour-Link');
ok(eintrag.alter==='4 bis 8 Jahre' && tour.alter===eintrag.alter && eintrag.altersgruppen.join(',')==='3-6,6-10', 'Alter 4 bis 8, in beiden Altersgruppen (Strategist, UNICORN-325)');
ok(eintrag.titel===tour.titel && eintrag.untertitel===tour.untertitel && eintrag.kurz==='Aus der Keksdose fehlt alles. Mit Lupe, Fingerabdruck und Geheimcode lösen die Spürnasen den Fall.', 'Themenliste: neuer Teaser-Text, Wort für Wort wie abgenommen');
ok(!/im Schlaf|selbst|Schlafanzug/.test(JSON.stringify([eintrag, tour.kurz, tour.texte.einladung, tour.texte.einladungDruck, tour.texte.einladungChat])), 'Themenliste und Einladung verraten die Auflösung nicht');
ok(tour.id==='detektiv' && tour.stationen.length===7 && tour.stationenAnzahl===7 && tour.speicher==='sj.detektiv', 'tour.json: 7 Stationen, eigener Speicher');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,plain,plain,plain,plain,finale', 'Teil 1: Station 7 finale, sonst ein Knopf (Merken, Wahl und Kamera: UNICORN-335)');
ok(tour.spiel.geraet==='Lupe' && tour.spiel.geraetDer==='Die Lupe' && /Lupe/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Lupe“');
ok(!tour.stimmen.pakete && !tour.stimmen.datei, 'Keine Aufnahmen: Computerstimme');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))) && fs.existsSync(path.join(R,'app',eintrag.heldBild)), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/detektiv/bilder.js'), pics=tour.stationen.flatMap(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]);
ok(pics.length===10 && new Set(pics).size===10 && pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/detektiv/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
ok(!/Schnitzeljagd|\bJagd\b|\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Zauberbuch|Knochenfeld|Dodo|Einkaufsliste|Bastelliste|Tablet oder Handy|\bHandy\b/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen');
ok(!/\b(dem|den|das|ein|einem|einen|mein|meinem|meinen|ihn|ihm) Lupe\b/.test(alles), '„Lupe“ ist weiblich: kein falscher Artikel im Text');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');
ok(/nie gespannt/.test(tour.vorbereitung.noetig.find(x=>/Wollfaden/.test(x.x)).wofuer) && /Allergien/.test(tour.utensilien.find(u=>u.name==='Eingepackte Kekse').hinweis), 'Sicherheit: Faden flach am Boden, Hinweis auf Allergien');

// 1b. Gesprochene Sätze: wörtlich aus der Skizze, ohne Ziffern
{
  const sprich=s=>[s.seek, s.say, s.say2].concat((s.steps||[]).map(x=>x.say));
  const gesprochen=tour.stationen.flatMap(sprich).concat(Object.values(tour.texte)).filter(Boolean).join(' ');
  ok(!/\d/.test(gesprochen), 'Keine Ziffer in den gesprochenen Sätzen');
  const skizze=lies('docs/detektiv/drehbuch-skizze.md').split('## Die 7 Stationen')[1].split('## Material je Variante')[0];
  const reden=[...skizze.matchAll(/\*\*(?:Unterwegs|Kommissarin[^*]*|Schnuffel|Heimweg|Zu Hause|Foto):\*\*\s*„([^“]*)“/g)].map(m=>m[1]).concat([...skizze.matchAll(/„((?:Samtpfote mag|Glitzi sammelt|Schleich wäre)[^“]*)“/g)].map(m=>m[1]));
  const saetze=reden.flatMap(r=>r.split(/(?<=[.!?])\s+/)), fehlt=saetze.filter(x=>!gesprochen.includes(x));
  ok(reden.length>=25 && !fehlt.length, 'Alle '+saetze.length+' Sätze der Skizze kommen wörtlich vor'+(fehlt.length?' · fehlt: '+fehlt.join(' | '):''));
  for(const ort of ['a','c']) ok(tour.stationen.every((s,i)=>JSON.stringify(sprich(Party.fassung({thema:'detektiv',material:'digital'}, tour, i, ort)))===JSON.stringify(sprich(Party.fassung({thema:'detektiv',material:'kauf'}, tour, i, ort)))), 'Gesprochene Sätze in „echt“ und „digital“ gleich ('+ort+')');
}

// 1c. Zwei Fassungen je Station, draußen und drinnen
{
  const m=tour.material, w=m.woerter, D=m.digital, K=m.kauf, uIds=new Set(tour.utensilien.map(u=>u.id));
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'detektiv', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); return JSON.stringify(e); }).join('\n');
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i'), liegt=/\bliegt Keks|kommt in die Dose/;
  ok(m.an===true && D && K && m.gemischt && tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: digital, kauf und gemischt, an jeder Station');
  for(const ort of ['a','c']){
    const d=text('digital', ort), k=text('kauf', ort), dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(nichtKauf);
    ok(!dm, 'digital ('+ort+'): kein Utensil, kein Basteln, kein Keks zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'echt ('+ort+'): kein Basteln, nichts Gedrucktes'+(km?' · gefunden: '+km[0]:''));
    ok([1,2,3,4,5,6].every(n=>new RegExp('Keks '+n+' (fliegt )?in die Dose in der Lupe').test(d)) && D.spiel.bunt.teile===7, 'digital ('+ort+'): Keks 1 bis 6 fliegen in die Dose in der Lupe, am Schluss sind es sieben');
    ok([1,2,3,4,5,6].every(n=>new RegExp('liegt Keks '+n).test(k)) && /Keks 7/.test(tour.spiel.ende), 'echt ('+ort+'): an jeder Station gibt es einen Keks für die Dose');
    ok(k===text('', ort), 'echt ('+ort+'): „kauf“ ist die Grundfassung');
  }
  ok(!/Baum oder Zaun|Ecke|Laub/.test(text('kauf','c').replace(/"wo":"[^"]*"/g,'')), 'echt drinnen: kein Baum, kein Laub in den Aufgaben');
  ok(!ding.test(JSON.stringify([D.spiel,D.info,D.haus,D.liste,D.packen,D.gaben,D.braucht]).replace(/Wasser, Becher, Decke|"Decke"/g,'')) && !D.utensilien.length, 'digital: feste Texte, Stichpunkte und Listen ohne Utensil');
  ok(Object.keys(tour.info).every(k=>D.info[k] && D.info[k].a) && Object.keys(D.info).length===Object.keys(tour.info).length, 'digital: Schritte für Erwachsene zu jedem Schritt der Tour');
  ok(/ohne loszulaufen/.test(Party.fassung({thema:'detektiv',material:'digital'}, tour, 5, 'a').task), 'Station 6 digital: in der Nähe suchen und zeigen, ohne loszulaufen');
  ok(tour.vorbereitung.basteln.length===0 && !tour.druckvorlagen && tour.utensilien.length===5 && tour.utensilien.every(u=>u.suche && u.geschaetzt && u.preis>0 && !u.asin), 'Material: 5 Dinge mit Suchwort und geschätztem Preis, nichts zum Basteln oder Drucken');
  ok(!tour.utensilien.some(u=>/dose/i.test(u.name)) && tour.vorbereitung.noetig.some(x=>/^Keksdose/.test(x.x) && x.haus), 'Die Keksdose kommt von zu Hause, kein Kauf-Artikel');
  ok(K.utensilien.every(id=>uIds.has(id) && K.dinge.some(d=>(d.u||[]).includes(id))) && m.gemischt.stationen.map(g=>g.s).join('')==='1234567', 'echt: jeder Artikel wird gebraucht; gemischt: alle 7 Stationen');
  for(const o of ['a','c']){
    const l=tour.vorbereitung.liste[o], zeilen=l.vorher.concat(l.mit, ...l.stationen.map(x=>x.d)), kenn=tour.vorbereitung.noetig.filter(x=>!x.nur||x.nur.includes(o)).map(x=>x.x);
    ok(l.stationen.every((s,i)=>s.s===i+1 && s.d.some(e=>e.ding==='7 Spiel-Kekse' && e.x.startsWith('Keks '+(i+1)+' '))) && kenn.every(x=>zeilen.some(e=>e.ding===x)) && new Set(zeilen.map(e=>e.x)).size===zeilen.length, 'Packliste ('+o+'): je Station ihr Keks, jedes nötige Ding kommt vor, keine Zeile doppelt');
  }
}

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function neu(){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(p.url().split('/').pop()+': '+e.message));
    p.on('response', r=>{ if(r.status()===404 && /\/app\//.test(r.url())) pf.push('404 '+r.url()); });
    return p;
  }
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  const PLAN={format:1,thema:'detektiv',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:PUNKTE};
  const FREMD=/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Zauberbuch|Knochenfeld|Dodo|\b(dem|den|das|Der|ihn) Lupe\b/;

  // 2. Planer, Party, Startklar und Druck
  const p=await neu(), sicht=()=>p.evaluate(()=>document.body.innerText);
  await p.goto(B+'planer.html?thema=detektiv'); await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  let t=await sicht(); ok(/Krümel|Keksdiebe/.test(t) && !FREMD.test(t), 'Planer zeigt die Detektiv-Schatzsuche, nichts aus anderen Themen');
  await p.evaluate(pl=>localStorage.setItem('sj.plan.detektiv', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=detektiv'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.detektiv')||'null'));
  t=await sicht(); ok(party && party.thema==='detektiv' && party.kind.name==='Mia' && !FREMD.test(t), 'Party gespeichert, Übersicht ohne Text aus anderen Themen');
  await p.goto(B+'bereit.html?thema=detektiv'); await p.waitForTimeout(1500);
  t=await sicht(); ok(!/lässt sich nicht laden/.test(t) && !FREMD.test(t), 'Startklar lädt das Thema');
  await p.goto(B+'druck.html?thema=detektiv'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  t=await p.evaluate(()=>document.getElementById('vorschau').innerText); ok(/Krümel/.test(t) && /Spürnasen/.test(t) && !FREMD.test(t), 'Druck: Einladung und Urkunde mit der Kommissarin');
  await p.context().close();

  // 3. Generalprobe und Tour bis „zu Hause“, echt und digital
  async function tour_(variante, probe, material){
    const q=await neu();
    await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v,mat])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.detektiv', JSON.stringify(pl));
      if(mat) localStorage.setItem('sj.party.detektiv', JSON.stringify({thema:'detektiv', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat})); }, [PLAN, variante, material]);
    await q.goto(B+'spiel.html?thema=detektiv'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const s0=await q.evaluate(()=>({titel:document.title, fig:(document.querySelector('#funkel3d .figur-bild')||{}).src||'', knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText}));
    const stationen=new Set(), leer=[], texte=[]; let phase='', zuHause=false;
    for(let g=0; g<120; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) leer.push(s.i+'.'+s.st); }
      if(s.ph==='end' && material==='digital' && /Heimweg starten/.test(await q.textContent('#btn-main'))) await q.waitForFunction(()=>/Ausweis/.test(document.getElementById('scene-title').textContent), null, {timeout:6000}).catch(()=>{});   // der Ausweis kommt kurz nach dem letzten Tipp
      texte.push(await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' \n '); }));
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const da=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await da('#btn-pop')) await q.click('#btn-pop');
      else if(s.ph==='seek') await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); });
      else if(await da('#btn-main')) await q.click('#btn-main');
      else break;
      await q.waitForTimeout(300);
    }
    await q.context().close();
    return {s0, stationen:[...stationen].sort(), phase, zuHause, leer, text:texte.join('\n')};
  }
  // Alle drei Touren laufen gleichzeitig, jede in ihrem eigenen Fenster: spart Testzeit (ADR-30)
  const TOUREN=[['a',true,'','Generalprobe draußen, echt'],['c',false,'','Tour drinnen, echt'],['a',false,'digital','Tour draußen, digital']], gespielt=await Promise.all(TOUREN.map(([v,probe,mat])=>tour_(v, probe, mat)));
  for(const [k,[,,mat,name]] of TOUREN.entries()){
    const v=TOUREN[k][0], r=gespielt[k], fremd=r.text.match(FREMD);
    ok(r.s0.titel==='Krümels Lupe' && /kruemel\.svg$/.test(r.s0.fig), name+': Lupe mit Namen und Figur der Kommissarin');
    ok(r.s0.knopf==='Lupe aufwecken' && r.s0.text.includes('Die Lupe schläft'), name+': „Lupe aufwecken“ und „Die Lupe schläft“ ('+r.s0.knopf+')');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(!r.leer.length, name+': jede Station zeigt ein Bild'+(r.leer.length?' (fehlt: '+r.leer.join(', ')+')':''));
    ok(!fremd, name+': nichts aus anderen Themen, kein falscher Artikel vor „Lupe“'+(fremd?' ('+fremd[0]+')':''));
    if(mat==='digital'){
      ok(/Keks 2 fliegt in die Dose in der Lupe/.test(r.text) && !/Kreide|Kissen|Sticker|Wollfaden|Spiel-Keks/.test(r.text.replace(/Draußen[^\n]*|Drinnen[^\n]*/g,'')), name+': Aufgaben ohne Utensil, die Kekse fliegen in die Dose in der Lupe');
      ok(/Füllt die Keksdose!/.test(r.text) && /Euer Detektiv-Ausweis!/.test(r.text), name+': am Schluss die Dose füllen, dann der Detektiv-Ausweis');
    } else ok(/liegt Keks 2/.test(r.text) && (v==='c' ? /Im Flur liegen Kissen/ : /Kreide-Punkte/).test(r.text) && /blauer Wollfaden/.test(r.text), name+': Aufgaben mit den echten Dingen');
  }
  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
