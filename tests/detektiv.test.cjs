// Detektiv-Schatzsuche „Die Spur der Keksdiebe“, Teil 1 (UNICORN-333), Listen (UNICORN-334) und Aufgaben in der Lupe (UNICORN-335): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/detektiv/: Texte aus docs/detektiv/drehbuch-skizze.md, Platzhalter-Bilder, Stimmen seit UNICORN-398, noch nicht öffentlich.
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
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,wahl,wahl,plain,plain,finale', 'Station 3 und 4 sind eine Wahl, Station 7 finale, sonst ein Knopf');
ok(tour.spiel.geraet==='Lupe' && tour.spiel.geraetDer==='Die Lupe' && /Lupe/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Lupe“');
ok(tour.stimmen.pakete && /detektiv-basis/.test(tour.stimmen.pakete.basis), 'Aufnahmen mit Maria und Nikolaus (UNICORN-398)');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))) && fs.existsSync(path.join(R,'app',eintrag.heldBild)), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/detektiv/bilder.js'), pics=tour.stationen.flatMap(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]);
ok(pics.length===10 && new Set(pics).size===10 && pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
const wahlPics=tour.stationen.flatMap(s=>(s.optionen||[]).map(o=>o.id)), extraPics=['muetze','kruemelspur','beschlagen'];
ok(wahlPics.length===7 && wahlPics.concat(extraPics).every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)) && /\bschloss:function\(n, m\)/.test(bilder), 'Bilder zum Antippen, Mütze, Krümel, beschlagene Lupe und Schloss stehen in bilder.js');
{ // Figurenblatt (UNICORN-397): zwei Vorlagen, jedes Bild aus bilder.js steht in der Liste, die Spur zur Lösung ist beschrieben
  const blatt=lies('app/themen/detektiv/figurenblatt.md'), namen=[...bilder.matchAll(/^  (\w+):(?:form\(|function)/gm)].map(m=>m[1]);
  ok(['a','b'].every(n=>fs.existsSync(path.join(R,'app/themen/detektiv/bilder/vorlage-'+n+'.jpg'))) && /`vorlage-a`/.test(blatt) && /`vorlage-b`/.test(blatt), 'Figurenblatt: zwei Vorlage-Bilder sind da');
  const fehlt=namen.filter(n=>!blatt.includes('`'+n+'`'));
  ok(namen.length>=20 && !fehlt.length, 'Figurenblatt: jedes Bild aus bilder.js steht darin'+(fehlt.length?' (fehlt: '+fehlt.join(', ')+')':''));
  ok(/Krümel am Kragen/.test(blatt) && /Blauer Schlafanzug/.test(blatt) && /Katalog-Bild/.test(blatt), 'Figurenblatt: Krümel am Kragen und blauer Schlafanzug auf jedem Bild der Kommissarin, auch im Katalog-Bild');
}
// UNICORN-336: gemalte Abendlandschaft wie bei den anderen vier, Schloss an Station 5 („digital“) gemalt statt gezeichnet
ok(tour.landschaft && tour.landschaft.bild==='themen/detektiv/landschaft.webp' && /^\d+%$/.test(tour.landschaft.x||'') && fs.existsSync(path.join(R,'app',tour.landschaft.bild)), 'Gemalte Landschaft: Eintrag in tour.json, Datei ist da');
ok(['schloss-zu','schloss-auf'].every(n=>fs.existsSync(path.join(R,'app/themen/detektiv/bilder/'+n+'.webp')) && bilder.includes("'"+n+"'")) && !/schloss:function[^\n]*<path d="M74 122/.test(bilder), 'Schloss gemalt: zu und offen als Bild, keine gezeichnete Form mehr');
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/detektiv/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
ok(!/Schnitzeljagd|\bJagd\b|\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Zauberbuch|Knochenfeld|Dodo|Einkaufsliste|Bastelliste|Tablet oder Handy|\bHandy\b/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen');
ok(!/\b(dem|den|das|ein|einem|einen|mein|meinem|meinen|ihn|ihm) Lupe\b/.test(alles), '„Lupe“ ist weiblich: kein falscher Artikel im Text');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');
ok(/nie gespannt/.test(tour.vorbereitung.noetig.find(x=>/Wollfaden/.test(x.x)).wofuer) && /Allergien/.test(tour.utensilien.find(u=>u.name==='Eingepackte Kekse').hinweis), 'Sicherheit: Faden flach am Boden, Hinweis auf Allergien');

// 1b. Gesprochene Sätze: wörtlich aus der Skizze, ohne Ziffern
{
  const sprich=s=>[s.seek, s.say, s.say2, s.after, s.alleZuerst, (s.merken||{}).vergleich].concat((s.optionen||[]).map(o=>o.nein), (s.steps||[]).map(x=>x.say));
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
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'detektiv', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); if(e.merken){ e.merken=Object.assign({}, e.merken); delete e.merken.decke; } return JSON.stringify(e);  /* „decke“ ist hier ein Bildname */ }).join('\n');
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
  ok(tour.vorbereitung.basteln.length===0 && !tour.druckvorlagen && tour.utensilien.length===5 && tour.utensilien.filter(u=>u.id!=='u2').every(u=>u.suche && u.geschaetzt && u.preis>0 && !u.asin) && tour.utensilien.some(u=>u.id==='u2' && u.asin==='B09RSTN3PR' && !u.geschaetzt), 'Material: 4 Dinge mit Suchwort und geschätztem Preis, Kreide wie beim Einhorn, nichts zum Basteln oder Drucken');
  ok(!tour.utensilien.some(u=>/dose/i.test(u.name)) && tour.vorbereitung.noetig.some(x=>/^Keksdose/.test(x.x) && x.haus), 'Die Keksdose kommt von zu Hause, kein Kauf-Artikel');
  ok(K.utensilien.every(id=>uIds.has(id) && K.dinge.some(d=>(d.u||[]).includes(id))) && m.gemischt.stationen.map(g=>g.s).join('')==='1234567', 'echt: jeder Artikel wird gebraucht; gemischt: alle 7 Stationen');
  for(const o of ['a','c']){
    const l=tour.vorbereitung.liste[o], zeilen=l.vorher.concat(l.mit, ...l.stationen.map(x=>x.d)), kenn=tour.vorbereitung.noetig.filter(x=>!x.nur||x.nur.includes(o)).map(x=>x.x);
    ok(l.stationen.every((s,i)=>s.s===i+1 && s.d.some(e=>e.ding==='7 Spiel-Kekse' && e.x.startsWith('Keks '+(i+1)+' '))) && kenn.every(x=>zeilen.some(e=>e.ding===x)) && new Set(zeilen.map(e=>e.x)).size===zeilen.length, 'Packliste ('+o+'): je Station ihr Keks, jedes nötige Ding kommt vor, keine Zeile doppelt');
  }
}

// 1d. Listen und Texte je Variante, „Gemischt“ (UNICORN-334, Muster: tests/dino.test.cjs Abschnitt 1e)
{
  const m=tour.material, D=m.digital, K=m.kauf, vb=tour.vorbereitung, KEKS='7 Spiel-Kekse';
  ok(['a','c'].every(o=>{ const z=vb.liste[o].vorher; return z.some(e=>/Allergien fragen: Nuss, Milch, Ei, Weizen/.test(e.x)) && z.some(e=>/ohne Kleinteile, nicht zum Essen/.test(e.x)) && vb.liste[o].stationen[5].d.some(e=>/flach auf den Boden legen, nie spannen/.test(e.x)); }), 'Packliste: Hinweise auf Allergien, Kleinteile und den flachen Faden');
  ok(vb.liste.a.stationen[2].d[0].x==='Keks 3 unten an Baum oder Zaun legen' && /Unten am Baum oder Zaun liegt Keks 3/.test(tour.stationen[2].dann), 'Station 3: Der Spiel-Keks liegt unten am Baum oder Zaun');
  ok(!/(auf den|auf dem) Weg\b/.test(JSON.stringify([tour.stationen[1].task, vb, K])), 'Station 2: Kreide auf den Gehweg, nie „auf den Weg“');
  ok(/Allergien/.test(JSON.stringify(D.haus)), 'digital: auch beim Tipp „etwas Süßes“ der Hinweis auf Allergien');
  ok(K.dinge.every(d=>{ const n=vb.noetig.find(x=>x.x===d.x); return n && n.wofuer===d.wofuer && JSON.stringify(n.nur||null)===JSON.stringify(d.nur||null) && ((d.u||[]).length || d.haus===true); }), 'echt: „dinge“ sind die nötigen Dinge der Grundfassung, Wort für Wort');
  ok(['a','c'].every(o=>JSON.stringify(K.liste[o].stationen)===JSON.stringify(vb.liste[o].stationen) && ['vorher','mit'].every(k=>K.liste[o][k].map(e=>e.x).join('|')===vb.liste[o][k].map(e=>e.x).join('|'))), 'echt: Packliste ist die der Grundfassung');
  ok(JSON.stringify(K.gaben)===JSON.stringify(tour.gaben) && !D.liste.a.stationen.length && !D.liste.c.stationen.length && /Detektiv-Ausweis/.test(D.gaben[0].was), 'Gaben: echt wie die Grundfassung, digital nur der Detektiv-Ausweis');
  ok(['a','c'].every(o=>['Detektiv-Sticker','sieben Spiel-Kekse','blauer Wollfaden','eingepackte Kekse','Keksdose','Vorausgeher'].every(x=>K.braucht[o].includes(x))) && /Kreide/.test(K.braucht.a) && !/Kreide/.test(K.braucht.c) && /keinen Vorausgeher/.test(D.braucht.a), '„braucht“ nennt je Variante die richtigen Dinge');
  const zeig=(p, o)=>{ const t=JSON.parse(lies('app/themen/detektiv/tour.json')), s=Party.packStand(Object.assign({thema:'detektiv', kinder:8, ort:o==='c'?'drinnen':'draussen', vorausgeher:true, einkauf:{}}, p), t), g=s.liste.gruppen;
    return {st:g.filter(x=>x.art==='station').map(x=>x.s).join(''), noetig:t.vorbereitung.noetig.map(x=>x.x), kauf:t.utensilien.map(u=>u.id).join(','), packen:JSON.stringify([t.vorbereitung.gemeinsam, t.vorbereitung.variante[o]]), zeilen:g.flatMap(x=>x.items.map(i=>i.x))}; };
  const dig={0:'digital',1:'digital',2:'digital',3:'digital',4:'digital',5:'digital',6:'digital'}, misch=(nr, o)=>zeig({material:'gemischt', materialJe:Object.assign({}, dig, Object.fromEntries(nr.map(n=>[n-1,'kauf'])))}, o), kekse=r=>r.zeilen.filter(x=>/^Keks \d/.test(x)).map(x=>x[5]).join('');
  for(const o of ['a','c']){
    const g0=zeig({}, o), gk=zeig({material:'kauf'}, o), gd=zeig({material:'digital'}, o), g7=misch([7], o), g25=misch([2,5], o), g1=misch([1], o), ga=misch([1,2,3,4,5,6,7], o);
    ok(gk.st==='1234567' && kekse(gk)==='1234567' && gk.zeilen.includes('8 Detektiv-Sticker') && [g0,ga].every(x=>JSON.stringify(x.zeilen)===JSON.stringify(gk.zeilen)), 'App ('+o+'): ohne Wahl, „Alles kaufen“ und Mischung mit allem zeigen dieselbe Packliste');
    ok(gd.st==='' && gd.kauf==='' && !/Keks/.test(gd.zeilen.join()) && gd.noetig.join('|')==='Tablet, startklar|'+D.haus[1].x, 'App ('+o+'): „Ganz digital“ ohne Stationen, Kekse und Kauf');
    ok(g7.st==='7' && kekse(g7)==='7' && g7.kauf==='u1,u4' && g7.noetig.includes('Zwei Decken') && g7.noetig.includes(KEKS) && /Spiel-Keks 7 \(Station 7\)/.test(g7.packen) && g7.zeilen.some(x=>/Allergien/.test(x)), 'Mischung ('+o+', nur Station 7): nur Keks 7, eingepackte Kekse, Decke und der Hinweis auf Allergien');
    ok(g25.st==='25' && kekse(g25)==='25' && /Spiel-Kekse 2 und 5/.test(g25.packen) && /Keksdose/.test(g25.packen) && g25.noetig.includes('Zwei Decken') && !g25.noetig.includes('Eingepackte Kekse') && !g25.zeilen.some(x=>/Allergien|Wollfaden/.test(x)), 'Mischung ('+o+', Station 2 und 5): nur Keks 2 und 5 kommen in die Dose');
    ok(g1.st==='1' && kekse(g1)==='1' && !g1.noetig.includes('Zwei Decken') && !g1.zeilen.some(x=>/Vorausgeher/.test(x)), 'Mischung ('+o+', nur Station 1): keine Decken, kein Vorausgeher');
  }
  ok(m.gemischt.stationen.every(g=>g.kauf.includes('u1') && g.kauf.every(id=>K.utensilien.includes(id))), 'gemischt: Die Spiel-Kekse gehören zu jeder Station');
  const preise=ort=>Party.materialWege({thema:'detektiv', kinder:10, ort, vorausgeher:true, einkauf:{}}, JSON.parse(lies('app/themen/detektiv/tour.json'))).map(x=>x.id+' '+x.preis).join(' · ');
  ok(/kauf ab 33 €/.test(preise('draussen')) && /digital 0 €/.test(preise('draussen')) && /gemischt 0 bis 33 €/.test(preise('draussen')) && /kauf ab 29 €/.test(preise('drinnen')), 'Material-Weg: Preise der drei Karten, drinnen ohne Kreide ('+preise('draussen')+')');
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
      else if(await da('#choices .choice:not(.falsch)') && s.st===0) await q.locator('#choices .choice:not(.falsch)').first().click();   // Station 3 und 4: der Reihe nach antippen
      else if(await da('#btn-main')) await q.click('#btn-main');
      else if(await q.evaluate(()=>__zs.state().spur==='zeigen')) await q.waitForTimeout(600);   // der Abdruck ist kurz zu sehen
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
      ok(/Legt alle Kekse zurück!/.test(r.text) && /Euer Detektiv-Ausweis!/.test(r.text), name+': am Schluss die Dose füllen, dann der Detektiv-Ausweis');
    } else ok(/liegt Keks 2/.test(r.text) && (v==='c' ? /Im Flur liegen Kissen/ : /Kreide-Punkte/).test(r.text) && /blauer Wollfaden/.test(r.text), name+': Aufgaben mit den echten Dingen');
  }

  // 4. Aufgaben in der Lupe (UNICORN-335)
  {
    const st=tour.stationen, [s1,s2,s3,s4,s5,s6,s7]=st, d=i=>st[i].digital;
    ok(d(0).teamfoto && !s1.teamfoto && d(1).spuren.join()==='kruemelspur' && !s2.spuren && d(4).antippen.pic==='schloss' && !s5.antippen && d(5).fangen.farbe==='blau' && !s6.fangen, 'Team-Foto, Krümel auf dem Weg, Schloss und Blau finden stehen nur in „digital“');
    ok(s2.antippen.ton==='wuff' && /Ist der Ton aus, ruft ein Kind „Wuff!“/.test(s2.task) && /das geht immer/.test(d(5).task) && d(5).fangen.go===s6.go, 'Station 2 geht auch ohne Ton, Station 6 auch ohne Kamera');
    ok(s3.merken.sekunden===3 && s3.merken.decke==='beschlagen' && !s3.merken.malen && s3.optionen.filter(o=>o.ja).map(o=>o.id).join()==='schnecke' && !s3.task, 'Station 3: 3 Sekunden merken, dann beschlägt die Lupe, richtig ist die Schnecke');
    ok(s4.alleZuerst && s4.optionen.map(o=>o.id).join()==='samtpfote,glitzi,schleich,keiner' && s4.optionen.slice(0,3).every(o=>o.nein && !o.ja) && s4.optionen[3].ja && !s4.task && !s4.say2, 'Station 4: drei Verdächtige mit je einem Satz, richtig ist „Keiner von denen“');
    ok(s7.steps[1].tippen.pic==='dieb' && s7.steps[1].tippen.teile===1 && s7.steps[1].tippen.teil===false, 'Station 7: ein Tipp auf die Kommissarin');
    const auf=async (mat, zustand, kamera)=>{ const q=await neu();
      await q.addInitScript(k=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){}
        try{ if(!k) Object.defineProperty(navigator,'mediaDevices',{value:undefined,configurable:true}); }catch(e){} }, !!kamera);
      await q.goto(B+'recht.js');
      await q.evaluate(([pl, sp, mat, zu])=>{ localStorage.clear(); localStorage.setItem('sj.plan.detektiv', JSON.stringify(pl));
        if(mat) localStorage.setItem('sj.party.detektiv', JSON.stringify({thema:'detektiv', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat}));
        localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0, phase:'scene'}, zu))); }, [PLAN, tour.speicher, mat, zustand]);
      await q.goto(B+'spiel.html?thema=detektiv'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(900); return q; };
    const lage=q=>q.evaluate(()=>{ const s=__zs.state(), k=document.getElementById('btn-main'), ch=document.getElementById('choices'), c=ch.hidden ? [] : [...ch.querySelectorAll('.choice')], mp=document.getElementById('mirror-pic'), neb=mp.querySelector('.spur-nebel svg');
      return {idx:s.idx, step:s.step, spur:s.spur||'', main:k.hidden ? '' : k.textContent.trim(), say:document.getElementById('scene-say').textContent, text:document.body.innerText, wahl:c.map(x=>x.getAttribute('data-id')).join(), klein:c.length ? Math.min(...c.map(x=>Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height))) : 0,
        bild:(mp.querySelector(':scope > svg')||{getAttribute:()=>''}).getAttribute('aria-label')||'', decke:!!neb && mp.classList.contains('nebel') && neb.getAttribute('aria-label')==='Beschlagene Lupe', wuff:!!mp.querySelector('.wuff'), ant:__zs.spiegel().antippen, quer:document.documentElement.scrollWidth>innerWidth}; });
    const foto=async (q, n)=>{ if(process.env.BILDER) await q.screenshot({path:path.join(process.env.BILDER, n+'.png')}); };
    for(const mat of ['','digital']){
      const n=mat||'echt';
      let q=await auf(mat, {idx:2}), l=await lage(q);
      ok(l.main==='Abdruck zeigen' && l.decke && !l.wahl, 'Station 3 '+n+': erst ist die Lupe beschlagen, Knopf „Abdruck zeigen“');
      await q.click('#btn-main'); await q.waitForTimeout(300); l=await lage(q);
      ok(l.spur==='zeigen' && !l.decke && /Schnecken-Linie/.test(l.bild), 'Station 3 '+n+': der Abdruck ist zu sehen');
      await q.waitForFunction(()=>__zs.state().spur==='wahl', null, {timeout:6000}).catch(()=>{}); await q.waitForTimeout(1600); l=await lage(q); await foto(q, 's3-'+n);
      ok(l.decke && l.wahl==='welle,schnecke,herz' && l.klein>=44 && !l.quer && /beschlagen/.test(l.say), 'Station 3 '+n+': die Lupe beschlägt, dann Welle, Schnecke und Herz zum Antippen');
      await q.click('#choices [data-id="herz"]'); await q.waitForTimeout(200); l=await lage(q); ok(l.step===0 && /Ein Herz\?/.test(l.say), 'Station 3 '+n+': falsche Linie, die Kommissarin sagt etwas dazu');
      await q.click('#choices [data-spur-nochmal]'); await q.waitForTimeout(300); ok((await lage(q)).spur==='zeigen', 'Station 3 '+n+': „Noch mal zeigen“ zeigt den Abdruck wieder');
      await q.waitForFunction(()=>__zs.state().spur==='wahl', null, {timeout:6000}).catch(()=>{});
      await q.click('#choices [data-id="schnecke"]'); await q.waitForTimeout(300); l=await lage(q);
      ok(l.step===1 && /^Eine Schnecke!/.test(l.say) && (mat ? l.main==='Keks in die Dose!' && /Keks 3 fliegt/.test(l.text) : l.main==='Keks gefunden!' && /liegt Keks 3/.test(l.text)), 'Station 3 '+n+': richtig, weiter mit „'+l.main+'“');
      await q.context().close();
      q=await auf(mat, {idx:3}); l=await lage(q); await foto(q, 's4-'+n);
      ok(l.wahl==='samtpfote,glitzi,schleich,keiner' && !l.main && l.klein>=44 && !l.quer, 'Station 4 '+n+': drei Verdächtige und „Keiner von denen“ zum Antippen');
      await q.click('#choices [data-id="keiner"]'); await q.waitForTimeout(200); l=await lage(q); ok(l.step===0 && /erst alle drei/.test(l.say), 'Station 4 '+n+': „Keiner“ geht erst, wenn alle drei angetippt sind');
      for(const o of s4.optionen.slice(0,3)){ await q.click('#choices [data-id="'+o.id+'"]'); await q.waitForTimeout(150); l=await lage(q); ok(l.say===o.nein, 'Station 4 '+n+': '+o.nein); }
      await q.click('#choices [data-id="keiner"]'); await q.waitForTimeout(300); l=await lage(q);
      ok(l.step===1 && l.main==='Wir gehen wie Schleich!' && /Alle drei sind unschuldig/.test(l.say) && (mat ? /Keks 4 fliegt/ : /liegt Keks 4/).test(l.text), 'Station 4 '+n+': alle drei sind unschuldig, weiter mit „Wir gehen wie Schleich!“');
      await q.context().close();
      q=await auf(mat, {idx:1}); await q.click('#mirror'); await q.waitForTimeout(100); l=await lage(q); await foto(q, 's2-'+n);
      ok(l.wuff && l.main==='Alle sind geschlichen', 'Station 2 '+n+': Tipp auf Schnuffel, er bellt, der Knopf bleibt da');
      await q.waitForTimeout(1100); l=await lage(q); await q.click('#mirror'); await q.waitForTimeout(100); ok(!l.wuff && (await lage(q)).wuff && l.idx===1, 'Station 2 '+n+': danach ist er still und bellt beim nächsten Tipp wieder');
      await q.context().close();
      q=await auf(mat, {idx:6, step:1}); l=await lage(q); await foto(q, 's7-'+n); ok(l.main==='Du warst es!', 'Station 7 '+n+': erst auf die Kommissarin tippen');
      await q.click('#mirror'); await q.waitForTimeout(300); l=await lage(q); ok(l.step===1 && l.main==='Was sagt sie dazu?' && await q.evaluate(()=>!__zs.boegen().sieben), 'Station 7 '+n+': ein Tipp genügt, der siebte Keks kommt erst am Schluss');
      await q.click('#btn-main'); await q.waitForTimeout(300); l=await lage(q); ok(l.step===2 && /im Schlaf gelaufen/.test(l.say), 'Station 7 '+n+': dann kommt die Auflösung');
      await q.context().close();
    }
    let q=await auf('digital', {idx:4}), l=await lage(q); ok(/Schloss ist zu/.test(l.bild) && l.main==='Code geknackt!', 'Station 5 digital: das Schloss ist zu, der Knopf geht immer');
    for(let i=0;i<4;i++){ await q.click('#mirror'); await q.waitForTimeout(80); } l=await lage(q); await foto(q, 's5-digital'); ok(/Schloss ist offen/.test(l.bild) && l.ant===3 && l.idx===4, 'Station 5 digital: nach drei Tipps springt es auf, mehr Tipps schaden nicht');
    await q.click('#btn-main'); await q.waitForTimeout(300); ok((await lage(q)).idx===5, 'Station 5 digital: weiter zu Station 6'); await q.context().close();
    q=await auf('', {idx:4}); ok((await lage(q)).ant===-1, 'Station 5 echt: kein Schloss in der Lupe'); await q.context().close();
    q=await auf('digital', {idx:5}); l=await lage(q); ok(await q.evaluate(()=>__zs.spiegel().fangen) && l.main==='Beweis gefunden' && /blauer Faden/.test(l.bild), 'Station 6 digital ohne Kamera: Bild und Knopf „Beweis gefunden“ sind da');
    await q.click('#btn-main'); await q.waitForTimeout(300); ok((await lage(q)).idx===6, 'Station 6 digital ohne Kamera: es geht weiter'); await q.context().close();
    q=await auf('digital', {idx:1, phase:'seek'}); ok(await q.evaluate(()=>__zs.spiegel().spuren), 'Auf dem Weg zu Station 2 liegen in „digital“ Krümel in der Lupe'); await q.context().close();
  }
  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
