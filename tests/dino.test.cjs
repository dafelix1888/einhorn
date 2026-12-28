// Dino-Schatzsuche „Das verlorene Dino-Ei“, Teil 1 (UNICORN-278): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/dino/: Texte aus docs/dino/drehbuch-skizze.md, gemalte Bilder, Aufnahmen (UNICORN-283), noch nicht öffentlich.
// Geprüft: nicht freigeschaltet; feste Sätze der Professorin; je Station „echt“ (Grundfassung, Block „kauf“) und „digital“;
// das Gerät heißt „Lupe“ (weiblich: Artikel und Fürwort stimmen); Planer, Party, Startklar, Generalprobe und Tour
// (draußen echt und digital, drinnen echt; drinnen digital nur am Text, sonst läuft der Test zu lang) bis „zu Hause“ ohne Seitenfehler und ohne Wörter aus anderen Themen.
// Muster: tests/piraten.test.cjs. In tests/abenteuer-regeln.test.cjs (ABENTEUER) kommt Dino erst mit dem Freischalten.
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
const tour=JSON.parse(lies('app/themen/dino/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
const eintrag=katalog.themen.find(t=>t.id==='dino');
ok(eintrag && eintrag.status==='verfuegbar' && eintrag.tour==='themen/dino/tour.json' && eintrag.hoerprobe==='themen/dino/hoerprobe.mp3' && eintrag.hoerprobeSek===15 && eintrag.preis==='Vorerst kostenlos', 'Dino ist freigeschaltet, mit Tour und Hörprobe (UNICORN-283)');
ok(eintrag.alter==='4 bis 8 Jahre' && tour.alter==='4 bis 8 Jahre', 'Alter 4 bis 8 in Tour und Themenliste (Strategist, UNICORN-271)');
ok(!/bevor es schlüpft/.test(eintrag.kurz) && /schlüpft/.test(eintrag.kurz), 'Themenliste: Das Schlüpfen ist das gute Ende');
ok(tour.id==='dino' && tour.stationen.length===7 && tour.stationenAnzahl===7 && tour.speicher==='sj.dino', 'tour.json: 7 Stationen, eigener Speicher');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,wahl,wahl,plain,plain,finale', 'Station 3 und 4 sind eine Wahl (UNICORN-282), Station 7 finale, sonst plain');
ok(tour.spiel.geraet==='Lupe' && tour.spiel.geraetDer==='Die Lupe' && /Lupe/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Lupe“');
// UNICORN-283: Aufnahmen der Professorin, an drei Stellen spricht Pieps mit. Ob sie zu den Texten passen, sagt der Generator selbst (kostet nichts).
const paket=JSON.parse(lies('stimmen/pakete/dino-basis.json')).clips, paketIndex=JSON.parse(lies('stimmen/pakete/dino-index.json')).basis;
ok(tour.stimmen.pakete.basis==='../stimmen/pakete/dino-basis.json' && tour.stimmen.pakete.index==='../stimmen/pakete/dino-index.json' && !tour.stimmen.datei, 'Aufnahmen: Paket und Index stehen in tour.json');
ok(fs.readFileSync(path.join(__dirname,'../app/themen/dino/hoerprobe.mp3')).equals(Buffer.from(paket['s0.a'].b64,'base64')), 'Hörprobe für die Landingpage (MAR-137) ist genau der erste Satz der Tour');
ok(Object.keys(paket).length>=31 && Object.keys(paket).every(k=>paket[k].b64.length>10000 && paketIndex[k]===paket[k].h), 'Aufnahmen: jede hat Ton und steht mit ihrer Fassung im Index ('+Object.keys(paket).length+')');
const offen=require('child_process').spawnSync('node', ['stimmen/erzeugen.mjs','--thema','dino','--neu'], {cwd:R, encoding:'utf8'});
ok(offen.status===0 && /\n0 Sätze neu, 0 Zeichen\. Nicht mehr gebraucht: keine\./.test(offen.stdout), 'Aufnahmen passen zu den Texten, nichts neu zu erzeugen');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/dino/bilder.js');
const pics=[].concat(...tour.stationen.map(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]));
const wahlPics=[].concat(...tour.stationen.map(s=>(s.optionen||[]).map(o=>o.id))), digiPics=[].concat(...tour.stationen.map(s=>[s.digital.pic, (s.digital.finden||{}).pic, ...(s.digital.steps||[]).map(x=>(x.tippen||{}).pic)])).filter(Boolean);
ok(pics.length===9 && [...pics, ...wahlPics, ...digiPics, 'sand'].every(p=>new RegExp('\\b'+p+':(form|function)\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js, auch die Bilder zum Antippen, der Sand und die Bilder der Fassung „digital“');
ok(wahlPics.join(',')==='zehen,winzig,riesig,flatter,rumms,fips,keiner' && digiPics.join(',')==='hecke,ei,nest', 'Bilder zum Antippen: drei Spuren, drei Verdächtige und „keiner“; „digital“: Hecke, Ei, Nest');
// UNICORN-283: gemalte Bilder statt der gezeichneten Platzhalter. Seit UNICORN-456 auch „keiner“ und der Hut fürs Team-Foto.
const FOTOS=JSON.parse(bilder.match(/FOTOS=(\[[^\]]*\])/)[1].replace(/'/g,'"')), fotoDatei=n=>path.join(R,'app/themen/dino/bilder',n+'.webp');
const gemalt=[...bilder.matchAll(/(?:foto|teil)\('([a-z]+)'/g)].map(m=>m[1]);
ok(FOTOS.length===17 && FOTOS.every(n=>fs.existsSync(fotoDatei(n)) && fs.statSync(fotoDatei(n)).size<150000), 'Alle 17 gemalten Bilder liegen im Ordner, jedes unter 150 KB');
ok(gemalt.every(n=>FOTOS.includes(n)) && ['farnblatt','dinoei'].every(n=>bilder.includes("ORT+'"+n+".webp") && FOTOS.includes(n)), 'Jedes gemalte Bild wird beim Öffnen vorgeladen (für unterwegs ohne Internet)');
ok([...pics, ...wahlPics, ...digiPics].filter(p=>!['keiner','nest','warm','spuren','verdaechtige'].includes(p)).every(p=>new RegExp("\\b"+p+":form\\('[^']*', foto\\(").test(bilder)), 'Jedes Stationsbild ist ein gemaltes Bild');
{ const kat=JSON.parse(lies('app/themen/index.json')).themen.find(x=>x.id==='dino');
  ok(kat.cover==='themen/dino/cover.webp' && kat.heldBild==='themen/dino/figuren/knochenfeld.webp' && [kat.cover,kat.heldBild].every(d=>fs.existsSync(path.join(R,'app',d))), 'Katalog: gemaltes Bild und gemalte Professorin, Dateien da');
  ok(!fs.readdirSync(path.join(R,'app/themen/dino/figuren')).some(d=>/\.svg$/.test(d)), 'Figuren: keine gezeichneten Platzhalter mehr im Ordner'); }
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/dino/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
// UNICORN-282: Station 7 „digital“ verspricht nicht jedem Kind einen Tipp (geht nur bei genau 7 Kindern auf), und Satz und Anleitung beim Wärmen meinen dieselbe Stelle
{ const d7=JSON.stringify(tour.stationen[6].digital);
  ok(/tippen reihum auf die Lupe/.test(d7) && !/Jedes Kind tippt einmal/.test(JSON.stringify(tour)), 'Station 7 digital: Die Kinder tippen reihum, kein „Jedes Kind tippt einmal“');
  ok(/ganz nah an das Ei!/.test(d7) && /ganz nah an das Ei in der Lupe/.test(d7) && !/über die Lupe/.test(JSON.stringify(tour)), 'Station 7 digital, Wärmen: Satz und Anleitung sagen beide „ganz nah an das Ei“'); }
ok(/^Hallo, Forscher-Team! Hier ist Professorin Knochenfeld!/.test(tour.stationen[0].say), 'Begrüßung mit festem Satz');
ok(/Donnerknochen, seht euch das an/.test(tour.stationen[0].say), 'Staun-Satz „Donnerknochen, seht euch das an“');
ok(tour.stationen.filter(s=>/Hut auf, Lupe hoch, weiter geht’s!/.test(s.seek||'')).length>=2, 'Satz zum Weitergehen „Hut auf, Lupe hoch, weiter geht’s!“');
ok(/Zusammen ist es am wärmsten\.$/.test(tour.texte.ende), 'Schlusssatz „Zusammen ist es am wärmsten.“');
ok(/Pieps! Ist das warm hier!/.test(tour.stationen[6].steps[2].say), 'Pieps sagt seinen einen Satz');
const alles=JSON.stringify(tour);
ok(!/Schnitzeljagd|\bJagd\b|\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Einkaufsliste|Bastelliste/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen');
ok(!/Tablet oder Handy|\bHandy\b/.test(alles), 'Nur „Tablet“, nie „Tablet oder Handy“ (Strategist, UNICORN-271)');
ok(!/\b(dem|den|das|ein|einem|einen|mein|meinem|meinen|ihn|ihm) Lupe\b/.test(alles) && !/Lupe[^.!?]{0,40}\b(er|ihn|ihm) (zeigt|führt|schläft)/.test(alles), '„Lupe“ ist weiblich: kein falscher Artikel im Text');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');

// 1b. Material in Teil 1: Dinge und Packen sind da, mit Links und Preisen; nichts zum Basteln oder Drucken
const vb=tour.vorbereitung, uIds=new Set(tour.utensilien.map(u=>u.id));
ok(tour.utensilien.length===5 && tour.utensilien.every(u=>u.id && u.name && u.menge && typeof u.preis==='number' && u.preis>0 && (u.id==='u3' ? !u.asin && !u.link && u.geschaetzt===true && !!u.suche : /^B0[A-Z0-9]{8}$/.test(u.asin) && u.link==='https://www.amazon.de/dp/'+u.asin && !u.geschaetzt && !u.suche)) && new Set(tour.utensilien.map(u=>u.asin)).size===5,
  'Material: 4 Dinge mit festem, sauberem Link und Preis, das Dino-Ei als Amazon-Suche (Entscheidung Felix, UNICORN-283)');
ok(/^\d{4}-\d{2}-\d{2}$/.test(tour.preisStand||''), 'Material: Datum der Preise ist eingetragen');
ok([...vb.noetig, ...vb.extras].every(x=>(x.u||[]).every(id=>uIds.has(id))) && vb.noetig.every(x=>x.notfalls), 'Nötig: jedes „u“ zeigt auf Material, jedes Ding hat eine Notlösung');
ok(vb.basteln.length===0 && !tour.druckvorlagen, 'Keine Bastel-Fassung: nichts zu basteln, keine Druckvorlagen');

// 1c. Zwei Fassungen je Station: „echt“ (Grundfassung, „kauf“) und „digital“, draußen und drinnen
{
  const m=tour.material||{}, w=m.woerter||{};
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'dino', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); return JSON.stringify(e); }).join('\n');
  ok(m.an===true && m.digital && m.kauf && m.gemischt, 'Varianten: digital, kauf und gemischt beschrieben, Schalter an (Entwurf wie Piraten)');
  ok(tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: jede Station hat „digital“ und „kauf“');
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const liegt=/(liegt|steckt) Farnblatt|Farnblatt \d (liegt|steckt)/;
  for(const ort of ['a','c']){
    const d=text('digital', ort), k=text('kauf', ort), g=text('', ort);
    const dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(nichtKauf);
    ok(!dm, 'digital ('+ort+'): kein Utensil, kein Basteln, kein Farnblatt zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'echt ('+ort+'): kein Basteln, nichts Gedrucktes'+(km?' · gefunden: '+km[0]:''));
    ok([1,2,3,4,5,6].every(n=>new RegExp('Farnblatt '+n+' kommt in die Lupe|Farnblatt '+n+' in die Lupe').test(d)), 'digital ('+ort+'): Farnblatt 1 bis 6 kommen in die Lupe');
    ok([1,2,3,4,5,6].every(n=>new RegExp('Farnblatt '+n).test(k)) && liegt.test(k), 'echt ('+ort+'): an den Stationen 1 bis 6 liegt ein Farnblatt');
    ok(k===g, 'echt ('+ort+'): „kauf“ ist die Grundfassung, es gibt keine dritte Fassung');
  }
  ok(text('digital','a')!==text('digital','c'), 'digital: drinnen eigene Aufgabe an der Lava');
  const fest=JSON.stringify([m.digital.spiel, m.digital.texte, m.digital.haus, m.digital.info]);
  ok(!ding.test(fest) && !basteln.test(fest) && m.digital.utensilien.length===0 && m.digital.basteln.length===0, 'digital: Material leer, feste Texte und Stichpunkte ohne Utensil');
  ok(Object.keys(m.digital.info).every(k=>tour.info[k]), 'digital: Stichpunkte haben dieselben Schlüssel wie „info“');
  ok(m.kauf.utensilien.every(id=>uIds.has(id)) && m.kauf.basteln.length===0 && m.kauf.utensilien.every(id=>!tour.utensilien.find(u=>u.id===id).zuHause), 'echt: jeder Artikel ist bekannt, nichts davon „von zu Hause“, kein Basteln');
  ok(m.gemischt.stationen.map(g=>g.s).join(',')==='1,2,3,4,5,6,7' && m.gemischt.stationen.every(g=>g.kauf.every(id=>m.kauf.utensilien.includes(id))), 'gemischt: je Station die Artikel aus „kauf“');
  // Gesprochene Sätze sind in beiden Fassungen gleich (eine Aufnahme je Satz, Skizze „Für den Bau später“)
  const gesprochen=s=>JSON.stringify([s.seek, s.say, s.say2, (s.steps||[]).map(x=>x.say)]);
  // Station 2: draußen mit Kreidespuren „Lauft in der Spur!“, ohne Spuren am Boden ein eigener Satz (UNICORN-455)
  ok(tour.stationen.every((s,i)=>i===1 || gesprochen(Party.fassung({thema:'dino', material:'digital'}, tour, i, 'a'))===gesprochen(s)), 'Die Professorin spricht in „echt“ und „digital“ dieselben Sätze, außer an Station 2');
  ok(/Spur/.test(tour.stationen[1].say) && !/Spur/.test(tour.stationen[1].digital.say), 'Station 2 digital: kein Satz über eine Spur, die nicht da ist');
}

// 1e. Packliste je Station, Listen und Texte je Variante, Mischung beim Nest (UNICORN-281, Muster Piraten UNICORN-277 und Drache UNICORN-284)
{
  const m=tour.material, D=m.digital, K=m.kauf, w=m.woerter, teile=['info','packen','liste','gaben','braucht'];
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const FARN='7 Farnblätter', EI='Großes Dino-Ei zum Aufklappen';
  // Packliste der Grundfassung („echt“)
  for(const o of ['a','c']){
    const l=vb.liste[o], st=l.stationen, alle=l.vorher.concat(l.mit, ...st.map(x=>x.d));
    ok(st.map(x=>x.s).join('')==='1234567' && st[0].wer==='Gruppe' && st.slice(1).every(x=>x.wer==='Vorausgeher') && st.every(x=>x.ort && x.d.length), 'Packliste ('+o+'): 7 Stationen, Station 1 bei der Gruppe, sonst Vorausgeher');
    ok(st.every((x,i)=>x.d.filter(e=>e.x.startsWith('Farnblatt '+(i+1)+' ') && e.ding===FARN).length===1), 'Packliste ('+o+'): an jeder Station ein Farnblatt, das siebte am letzten Ort');
    const kenn=new Set(vb.noetig.filter(x=>!x.nur || x.nur.includes(o)).concat(vb.extras).map(x=>x.x)), lose=alle.filter(e=>!kenn.has(e.ding)).map(e=>e.x);
    ok(!lose.length, 'Packliste ('+o+'): jede Zeile gehört zu einem Ding aus „nötig“ oder „Extras“ dieser Spielart'+(lose.length?' · '+lose.join(', '):''));
    const fehlt=vb.noetig.filter(x=>!x.nur || x.nur.includes(o)).map(x=>x.x).filter(x=>!alle.some(e=>e.ding===x));
    ok(!fehlt.length, 'Packliste ('+o+'): jedes nötige Ding kommt vor'+(fehlt.length?' · fehlt: '+fehlt.join(', '):''));
    ok(new Set(alle.map(e=>e.x)).size===alle.length && !alle.some(e=>e.ohne || e.s), 'Packliste ('+o+'): keine Zeile doppelt (Haken je Zeile), keine Zeile nur für die Mischung');
    ok(st[5].d.some(e=>e.ding===EI) && st[5].d.some(e=>e.ding==='{kinder} kleine Dinos'), 'Packliste ('+o+'): Ei mit den kleinen Dinos an Station 6');
  }
  ok(vb.liste.a.stationen[1].d[0].ding==='Straßenkreide' && vb.liste.c.stationen[1].d[0].ding==='Kissen als Spuren', 'Packliste: Spuren draußen aus Kreide, drinnen aus Kissen');
  ok(/Am letzten Ort liegt Farnblatt 7/.test(tour.stationen[6].steps[0].dann) && tour.info['6.0'].a[0][1]==='Farnblatt 7 am letzten Ort', 'Station 7: Farnblatt 7 liegt am letzten Ort (Aufgabe und Stichpunkte)');
  // Je Variante
  ok(teile.every(k=>D[k] && K[k]) && Array.isArray(K.dinge), 'Varianten: Schritte für Erwachsene, Packen, Packliste, Gaben und „braucht“ je Variante');
  const dt=JSON.stringify(teile.map(k=>D[k]).concat([D.haus, D.spiel])), df=dt.match(ding)||dt.match(basteln)||dt.match(/Vorausgeher-Tasche|Farnblatt \d (an|auf|neben|als)/);
  ok(!df, 'digital: Texte für Erwachsene und Listen ohne Utensil, ohne Basteln'+(df?' · gefunden: '+df[0]:''));
  const kt=JSON.stringify(teile.map(k=>K[k]).concat([K.dinge, K.haus, K.spiel, vb.liste, vb.gemeinsam, vb.variante, vb.noetig, vb.extras])), kf=kt.match(basteln)||kt.match(nichtKauf);
  ok(!kf, 'echt: Listen ohne Basteln, nichts Gedrucktes'+(kf?' · gefunden: '+kf[0]:''));
  ok(Object.keys(tour.info).every(k=>D.info[k] && D.info[k].a) && Object.keys(D.info).length===Object.keys(tour.info).length, 'digital: Schritte für Erwachsene zu jedem Schritt der Tour');
  ok(Object.keys(K.info).length===0, 'echt: keine eigenen Schritte, die Grundfassung ist schon „echt“');
  ok(K.dinge.every(d=>d.x && d.wofuer && !d.notfalls && ((d.u||[]).length ? d.u.every(id=>K.utensilien.includes(id)) : d.haus===true)) && K.utensilien.every(id=>K.dinge.some(d=>(d.u||[]).includes(id))),
    'echt: jedes Ding hat einen Artikel oder kommt von zu Hause, jeder Artikel wird gebraucht');
  ok(K.dinge.every(d=>{ const n=vb.noetig.find(x=>x.x===d.x); return n && n.wofuer===d.wofuer && JSON.stringify(n.nur||null)===JSON.stringify(d.nur||null); }), 'echt: „dinge“ sind die nötigen Dinge der Grundfassung, Wort für Wort');
  // „kauf.liste“ ist die Grundfassung, dazu nur Zeilen mit „ohne“ (stehen allein bei „Gemischt“) und „s“ statt „ding“ beim Vorausgeher
  ok(['a','c'].every(o=>JSON.stringify(K.liste[o].stationen.map(x=>({s:x.s, ort:x.ort, wer:x.wer, d:x.d.filter(e=>!e.ohne)})))===JSON.stringify(vb.liste[o].stationen) && K.liste[o].vorher.map(e=>e.x).join('|')===vb.liste[o].vorher.map(e=>e.x).join('|') && K.liste[o].mit.map(e=>e.x).join('|')===vb.liste[o].mit.map(e=>e.x).join('|')),
    'echt: Packliste ist die der Grundfassung, dazu nur Zeilen für die Mischung');
  ok(JSON.stringify(K.gaben)===JSON.stringify(tour.gaben) && ['a','c'].every(o=>K.packen.variante[o][0].items.filter(i=>!i.ohne).length===vb.variante[o][0].items.length) && JSON.stringify(K.packen.gemeinsam)===JSON.stringify(vb.gemeinsam), 'echt: Packen und Gaben sind die der Grundfassung');
  ok(D.liste.a.stationen.length===0 && D.liste.c.stationen.length===0 && D.gaben.length===1 && /Urkunde/.test(D.gaben[0].was), 'digital: kein Aufbau, am Ende die Forscher-Urkunde');
  ok(['a','c'].every(o=>D.packen.gemeinsam.find(g=>/Pause/.test(g.t)).items.every(i=>i.split(', ').every(x=>D.liste[o].mit.some(e=>e.x.includes(x))))), 'digital: Was unter „Packen: Pause“ steht, steht auch in der Packliste unter „mit“');
  ok(/Wer mag/.test(D.haus[1].x) && /auch ohne Schatz gut/.test(D.haus[1].wofuer) && D.liste.a.mit.some(e=>e.ding===D.haus[1].x), 'digital: etwas Süßes von zu Hause ist nur ein Tipp');
  ok(['a','c'].every(o=>['Forscher-Tattoos','sieben Farnblätter','großes Dino-Ei','kleine Dinos','Kissen oder Handtücher','Vorausgeher'].every(x=>K.braucht[o].includes(x))) && /Kreide/.test(K.braucht.a) && !/Kreide/.test(K.braucht.c),
    'echt: „braucht“ nennt alle Dinge und den Vorausgeher');
  ok(/Nur das Tablet/.test(D.braucht.a) && /keinen Vorausgeher/.test(D.braucht.a) && D.braucht.c==='Nur das Tablet', 'digital: „braucht“ nur das Tablet');
  // Nachbesserung Strategist (Abnahme UNICORN-278)
  const s5=Party.fassung({thema:'dino', material:'digital'}, tour, 4, 'a').task;
  ok(!/Gully/.test(alles) && /Pflastersteine, Fugen, Schatten auf dem Gehweg oder der Wiese/.test(s5) && /nur auf Gehweg oder Wiese/.test(JSON.stringify(D.info['4.0'].a)), 'Station 5 digital: kein Gullydeckel, nur Gehweg oder Wiese (Strategist)');
  ok(['w1','w6'].every(k=>D.info[k].a.some(z=>z[1]==='Alle setzen einen Hut aus Luft auf')) && D.info.w1.c.some(z=>z[1]==='Alle setzen einen Hut aus Luft auf'), '„Hut auf, Lupe hoch“: In „digital“ setzen alle einen Hut aus Luft auf (Strategist)');
  // Die Listen, wie die App sie zeigt
  const zeig=(p, o)=>{ const t=JSON.parse(lies('app/themen/dino/tour.json')), q=Object.assign({thema:'dino', kinder:8, ort:o==='c'?'drinnen':'draussen', vorausgeher:true, einkauf:{}}, p); const s=Party.packStand(q, t); return {gruppen:s.liste.gruppen, noetig:t.vorbereitung.noetig.map(x=>x.x), kauf:t.utensilien.map(u=>u.id), packen:JSON.stringify([t.vorbereitung.gemeinsam, t.vorbereitung.variante]), zeilen:s.liste.gruppen.flatMap(g=>g.items.map(i=>i.x))}; };
  const g0=zeig({}, 'a'), gk=zeig({material:'kauf'}, 'a'), gd=zeig({material:'digital'}, 'a');
  ok(g0.zeilen.includes('8 Forscher-Tattoos') && g0.zeilen.includes('8 kleine Dinos ins Ei legen') && g0.gruppen.filter(g=>g.art==='station').length===7 && JSON.stringify(g0.zeilen)===JSON.stringify(gk.zeilen), 'App: Packliste ohne Wahl und mit „Alles kaufen“ gleich, Kinderzahl eingesetzt');
  ok(!/ohne Kauf/.test(gk.packen) && !/Dinos darin \(Station 7\)/.test(gk.packen) && !gk.zeilen.some(x=>/ohne Kauf|das Ei ins Nest/.test(x)), 'App: „Alles kaufen“ zeigt keine Zeile für die Mischung');
  ok(gd.gruppen.every(g=>g.art!=='station') && gd.kauf.length===0 && gd.noetig.join('|')==='Tablet, startklar|'+D.haus[1].x, 'App: „Ganz digital“ ohne Stationen und ohne Kauf');
  // Nachbesserung Strategist (Abnahme UNICORN-281): Kreidespuren auf den Gehweg, nie „auf den Weg“. Fahrplan ohne Bastel-Aufgaben (UNICORN-284).
  ok(!/Spuren aus Kreide auf den Weg/.test(JSON.stringify(tour)) && JSON.stringify(tour).split('Spuren aus Kreide auf den Gehweg').length===3, 'Station 2 „Alles kaufen“: Kreidespuren auf den Gehweg (Strategist)');
  for(const m of [undefined,'kauf','digital','gemischt']){ const pp=Object.assign({format:1,thema:'dino',kind:{name:'emma',alter:5},datum:new Date(Date.now()+10*86400000).toISOString().slice(0,10),start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'drinnen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{});
    const b=Party.aufgaben(pp, JSON.parse(JSON.stringify(tour)), null).find(a=>a.id==='basteln');
    ok(/^Nichts zu basteln/.test(b.kurz) && /nichts zu basteln/.test(b.text) && !/Fuchsbau|Schatzkiste bekleben/.test(b.kurz+b.text) && b.teile.length===1, 'Fahrplan drinnen ('+(m||'ohne Material-Weg')+'): „Nichts zu basteln“, kein Text vom Einhorn (Strategist)');
    const da=Party.aufgaben(Object.assign({}, pp, {ort:'draussen'}), JSON.parse(JSON.stringify(tour)), null).map(a=>a.id); ok(da[0]==='karten' && !da.includes('basteln'), 'Fahrplan draußen ('+(m||'ohne Material-Weg')+'): zuerst „Karten“, kein leerer Schritt „Basteln“ (UNICORN-478)'); }
  for(const o of ['a','c']){ const z=zeig({material:'kauf'}, o); ok(z.gruppen.filter(g=>g.art==='station').length===7 && z.zeilen.includes(o==='c' ? 'Sieben Kissen als Spuren in den Flur legen' : 'Sieben große runde Spuren aus Kreide auf den Gehweg') && /Station 6|unter dem Tisch/.test(z.packen) && !/Station 7\)","Farnblätter|letzter Raum\)","Großes/.test(z.packen), 'App: „Alles kaufen“ ('+o+') mit 7 Stationen, Spuren aus '+(o==='c'?'Kissen':'Kreide')); }
  // Mischung: Ohne eigene Wahl sind alle Stationen „Kaufen“ (kein Vorschlag des Themas gesetzt)
  const je=Party.materialJeVoll({thema:'dino', material:'gemischt'}, tour);
  ok(Object.values(je).every(x=>x==='kauf') && m.gemischt.stationen.every(g=>g.vor===undefined && g.kauf.includes('u2')), 'Mischung: ohne eigene Wahl alle Stationen „Kaufen“, die Farnblätter gehören zu jeder Station');
  ok(JSON.stringify(zeig({material:'gemischt', materialJe:je}, 'a').zeilen)===JSON.stringify(gk.zeilen), 'Mischung (alle kaufen): Packliste wie „Alles kaufen“');
  const dig={0:'digital',1:'digital',2:'digital',3:'digital',4:'digital',5:'digital',6:'digital'};
  const g7=zeig({material:'gemischt', materialJe:Object.assign({}, dig, {6:'kauf'})}, 'a');
  ok(g7.kauf.join(',')==='u2,u3,u4' && g7.gruppen.filter(g=>g.art==='station').map(g=>g.s).join('')==='7' && ['Farnblatt 7 als Anfang des Nests hinlegen','Farnblätter der Stationen ohne Kauf dazulegen','Kleine Dinos ins Ei, das Ei ins Nest legen'].every(x=>g7.zeilen.includes(x)) && !g7.noetig.includes('Kissen oder Handtücher') && !g7.noetig.includes('Straßenkreide') && /Farnblätter der Stationen ohne Kauf, für das Nest/.test(g7.packen) && /Dinos darin \(Station 7\)/.test(g7.packen) && !/\(Station 6\)/.test(g7.packen) && /legt die Station 7/.test(g7.packen),
    'Mischung (nur Station 7 kaufen): Ei, kleine Dinos und alle sieben Farnblätter liegen am letzten Ort');
  const g67=zeig({material:'gemischt', materialJe:Object.assign({}, dig, {5:'kauf', 6:'kauf'})}, 'a');
  ok(g67.gruppen.filter(g=>g.art==='station').map(g=>g.s).join('')==='67' && g67.zeilen.includes('Großes Dino-Ei unter die Hecke legen') && !g67.zeilen.includes('Kleine Dinos ins Ei, das Ei ins Nest legen') && g67.zeilen.includes('Farnblätter der Stationen ohne Kauf dazulegen'),
    'Mischung (Station 6 und 7 kaufen): Das Ei liegt an Station 6, die übrigen Farnblätter schon im Nest');
  const g25=zeig({material:'gemischt', materialJe:Object.assign({}, dig, {1:'kauf', 4:'kauf'})}, 'a');
  ok(g25.kauf.join(',')==='u1,u2' && g25.gruppen.filter(g=>g.art==='station').map(g=>g.s).join('')==='25' && g25.zeilen.includes('Farnblatt 2 ans Ende der Spuren legen') && g25.zeilen.includes('Farnblatt 5 auf den letzten Stein legen') && !g25.zeilen.some(x=>/Farnblatt [13467]/.test(x)) && g25.noetig.includes('Kissen oder Handtücher') && !g25.noetig.includes('Großes Dino-Ei zum Aufklappen') && !/ohne Kauf/.test(g25.packen),
    'Mischung (Station 2 und 5 kaufen): Farnblätter einmal, in der Packliste nur die Blätter dieser Stationen, kein Ei');
  const gc=zeig({material:'gemischt', materialJe:Object.assign({}, dig, {1:'kauf'})}, 'c');
  ok(gc.noetig.includes('Kissen als Spuren') && !gc.noetig.includes('Kissen oder Handtücher') && gc.gruppen.filter(g=>g.art==='station').map(g=>g.ort).join('')==='Flur', 'Mischung drinnen (nur Station 2 kaufen): Kissen als Spuren im Flur, keine Steine für die Lava');
  const wege=Party.materialWege({thema:'dino', kinder:10, ort:'draussen', vorausgeher:true, einkauf:{}}, JSON.parse(lies('app/themen/dino/tour.json')));
  ok(wege.find(x=>x.id==='kauf').preis==='ab 53 €' && wege.find(x=>x.id==='digital').preis==='0 €' && wege.find(x=>x.id==='gemischt').preis==='0 bis 53 €', 'Material-Weg: Preise der drei Karten aus den Preisen der Artikel ('+wege.map(x=>x.preis).join(' · ')+')');
  const wegeC=Party.materialWege({thema:'dino', kinder:10, ort:'drinnen', vorausgeher:true, einkauf:{}}, JSON.parse(lies('app/themen/dino/tour.json')));
  ok(wegeC.find(x=>x.id==='kauf').preis==='ab 49 €' && wegeC.find(x=>x.id==='gemischt').preis==='0 bis 49 €', 'Material-Weg drinnen: ohne Straßenkreide (UNICORN-269) ('+wegeC.map(x=>x.preis).join(' · ')+')');
}

// 1d. Wortliste in CLAUDE.md kennt die Lupe
ok(/Tablet \(in der Geschichte: Spiegel, Fernrohr, Lupe[,)]/.test(lies('CLAUDE.md')), 'Wortliste: Tablet, in der Geschichte Spiegel, Fernrohr, Lupe');

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function neu(opt){
    const c=await b.newContext(Object.assign({viewport:{width:393,height:852}}, opt||{}));
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(p.url().split('/').pop()+': '+e.message));
    p.on('response', r=>{ if(r.status()===404 && /\/app\//.test(r.url())) pf.push('404 '+r.url()); });
    return p;
  }
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  const PLAN={format:1,thema:'dino',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:PUNKTE};
  const FREMD=/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel/;
  const FALSCH=/\b(dem|den|das|Der|der neue|ihn) Lupe\b|Lupe (schläft|wacht auf)[^.]*\b(er|ihn)\b/;

  // 2. Planer
  let p=await neu();
  await p.goto(B+'planer.html?thema=dino'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Knochenfeld|Dino-Ei/.test(pt) && !FREMD.test(pt), 'Planer zeigt die Dino-Schatzsuche, nichts aus anderen Themen');

  // 3. Party
  await p.evaluate(pl=>localStorage.setItem('sj.plan.dino', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=dino'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  await p.locator('[data-womit="tablet"]').click();   // „Auf Papier“ ist vorausgewählt (UNICORN-486), hier geht es um die Dinge fürs Tablet
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.dino')||'null'));
  ok(party && party.thema==='dino' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  const pat=await p.evaluate(()=>document.body.innerText);
  // Die Kopf-Karte der Party nimmt ihren Satz aus dem Thema (UNICORN-280).
  ok(!FREMD.test(pat) && !/\bB[oö]gen\b/.test(pat) && !FALSCH.test(pat) && pat.includes('Das Nest ist noch ganz dünn!'), 'Party-Übersicht: eigener Satz zum Fortschritt, nichts aus anderen Themen, kein Regenbogen, „Lupe“ mit richtigem Artikel');
  await p.goto(B+'party.html?thema=dino#s-bestellen'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const mt=await p.evaluate(()=>document.body.innerText);
  ok(/Forscher-Tattoos/.test(mt) && /Dino-Ei/.test(mt), 'Party, Material besorgen: Dino-Material');

  // 4. Startklar und Druck
  await p.goto(B+'bereit.html?thema=dino'); await p.waitForTimeout(1500);
  const bt=await p.evaluate(()=>document.body.innerText);
  ok(!/lässt sich nicht laden/.test(bt) && !FREMD.test(bt) && !FALSCH.test(bt), 'Startklar lädt das Thema, „Lupe“ mit richtigem Artikel');
  await p.goto(B+'druck.html?thema=dino'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Knochenfeld/.test(dt) && /Forscher-Team/.test(dt) && !FREMD.test(dt), 'Druck: Einladung und Urkunde mit der Professorin');
  await p.context().close();

  // 5. Generalprobe und Tour bis „zu Hause“, echt und digital
  async function tour_(variante, probe, material){
    const q=await neu();
    // Mithören (UNICORN-283): Was geht an die Computerstimme, wie oft spielt eine Aufnahme?
    await q.addInitScript(()=>{ window.PC=[]; window.TON=0;
      try{ SpeechSynthesis.prototype.speak=function(u){ if((u.text||'').trim()) window.PC.push(u.text); setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){}
      const spiel=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ window.TON++; return spiel.apply(this, arguments); }; });
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v,mat])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.dino', JSON.stringify(pl));
      if(mat) localStorage.setItem('sj.party.dino', JSON.stringify({thema:'dino', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat})); }, [PLAN, variante, material||'']);
    await q.goto(B+'spiel.html?thema=dino'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const imGeraet=()=>q.evaluate(sp=>new Promise(f=>{ const rq=indexedDB.open(sp,1); rq.onsuccess=()=>{ try{ const g=rq.result.transaction('clips').objectStore('clips').getAllKeys(); g.onsuccess=()=>{ rq.result.close(); f(g.result.length); }; }catch(e){ f(0); } }; rq.onerror=()=>f(0); }), tour.speicher);
    let geladen=0; for(let n=0; n<30 && geladen<Object.keys(paket).length; n++){ geladen=await imGeraet(); if(geladen<Object.keys(paket).length) await q.waitForTimeout(400); }
    const s0=await q.evaluate(()=>({titel:document.title, fig:document.querySelector('#funkel3d canvas.figur-bild') ? document.querySelector('script[data-funkel3d]').src : '', knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText}));
    const stationen=new Set(), worte=new Set(), bilderLeer=[], texte=[]; let phase='', zuHause=false;
    for(let g=0; g<170; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) bilderLeer.push(s.i+'.'+s.st); }
      const sicht=await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' \n '); });
      texte.push(sicht);
      (sicht.match(/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|\b(dem|den|das) Lupe\b/g)||[]).forEach(x=>worte.add(x));
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const sichtbar=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await sichtbar('#btn-pop')){ await q.click('#btn-pop'); }
      else if(s.ph==='seek'){ await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); }); }
      else if(await sichtbar('#btn-main')){ await q.click('#btn-main'); }
      else if(await sichtbar('#choices .choice:not(.falsch)')){ await q.locator('#choices .choice:not(.falsch)').first().click(); }   // Station 3 und 4: der Reihe nach antippen (UNICORN-282)
      else if(await q.evaluate(()=>__zs.state().spur==='zeigen')){ await q.waitForTimeout(500); }
      else break;
      await q.waitForTimeout(300);
    }
    const ton=await q.evaluate(()=>({pc:window.PC, an:window.TON}));
    await q.context().close();
    return {s0, ton, geladen, stationen:[...stationen].sort(), phase, zuHause, worte:[...worte], bilderLeer, text:texte.join('\n')};
  }
  // Alle drei Touren laufen gleichzeitig, jede in ihrem eigenen Fenster: spart Testzeit (ADR-30)
  const TOUREN=[['a',true,'','Generalprobe draußen, echt'],['c',false,'','Tour drinnen, echt'],['a',false,'digital','Tour draußen, digital']], gespielt=await Promise.all(TOUREN.map(([v,probe,mat])=>tour_(v, probe, mat)));
  for(const [k,[,,mat,name]] of TOUREN.entries()){
    const v=TOUREN[k][0], r=gespielt[k];
    ok(r.s0.titel==='Knochenfelds Lupe' && /knochenfeld\.js$/.test(r.s0.fig), name+': Lupe mit Namen und Figur der Professorin');
    ok(r.s0.knopf==='Lupe aufwecken' && r.s0.text.includes('Die Lupe schläft'), name+': „Lupe aufwecken“ und „Die Lupe schläft“ ('+r.s0.knopf+')');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(r.geladen===Object.keys(paket).length && r.ton.an>=7 && !r.ton.pc.length, name+': alle Aufnahmen im Gerät, die Professorin spricht nie mit der Computerstimme ('+r.geladen+' geladen, '+r.ton.an+' mal Ton'+(r.ton.pc.length?', Computer: '+r.ton.pc.slice(0,3).join(' | '):'')+')');
    ok(!r.bilderLeer.length, name+': jede Station zeigt ein Bild'+(r.bilderLeer.length?' (fehlt: '+r.bilderLeer.join(', ')+')':''));
    ok(!r.worte.length, name+': nichts aus anderen Themen, kein falscher Artikel vor „Lupe“'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
    if(mat==='digital'){
      ok(/kommt Farnblatt 2 in die Lupe/.test(r.text) && !/Kreide|Kissen|Sticker|Tattoo|Handt/.test(r.text.replace(/Draußen[^\n]*|Drinnen[^\n]*/g,'')), name+': Aufgaben ohne Utensil, die Farnblätter kommen in die Lupe');
      ok(/nah an das Ei in der Lupe/.test(r.text), name+': am Ende wärmen die Kinder das Ei in der Lupe');
    } else {
      ok(/liegt Farnblatt 2/.test(r.text) && (v==='c' ? /Kissen zu Kissen/.test(r.text) : /Spur zu Spur/.test(r.text)), name+': Aufgaben mit den echten Dingen');
    }
  }

  // 6. Das Gerät ist weiblich: Texte für Erwachsene im Spiel („Einrichten“) mit „die Lupe“
  {
    const q=await neu();
    await q.goto(B+'spiel.html?thema=dino'); await q.waitForFunction(()=>window.__BILDER, null, {timeout:8000}); await q.waitForTimeout(400);
    const t=await q.evaluate(()=>({alle:document.body.textContent, kamera:document.querySelector('label[for=kamera-an]').textContent, nom:[...document.querySelectorAll('[data-t=geraetNom]')].map(e=>e.textContent)}));
    ok(t.nom.length>=4 && t.nom.every(x=>x==='die Lupe'), 'Einrichten: überall „die Lupe“ ('+[...new Set(t.nom)].join(', ')+')');
    ok(t.kamera.includes('die Lupe zeigt nur'), 'Einrichten: Kamera-Zauber nennt die Lupe');
    await q.context().close();
  }

  // 7. Schluss der Fassung „digital“ (UNICORN-274): Pieps zuwinken im Gerät antippen, danach die Urkunde. Gleiche Bausteine wie bei Einhorn und Piraten.
  {
    const tour=JSON.parse(lies('app/themen/dino/tour.json')), DS=tour.material.digital.spiel, U=DS.urkunde||{}, BU=DS.bunt||{};
    ok(BU.pic==='winken' && BU.teile===5 && U.text && U.fuer.length<=17 && /Knochenfeld/.test(U.text) && !(tour.spiel||{}).bunt && !(tour.spiel||{}).urkunde && !(tour.material.kauf.spiel||{}).urkunde && /Urkunde/.test(DS.endeTun) && /Lupe/.test(DS.endeTun),
      'Schluss digital: Pieps zuwinken mit 5 Tipps und Urkunde „'+(U.fuer||'')+'“, nur in „digital“');
    const q=await neu(); await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await q.goto(B+'recht.js');
    await q.evaluate(([pl, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.dino', JSON.stringify(pl));
      localStorage.setItem('sj.party.dino', JSON.stringify({thema:'dino', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:'digital'}));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', idx:6, phase:'scene', step:2})); }, [PLAN, tour.speicher]);
    await q.goto(B+'spiel.html?thema=dino'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(1200);
    const knopf=()=>q.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
    const titel=()=>q.evaluate(()=>document.getElementById('scene-title').textContent);
    const bild=()=>q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.winken'); if(!s) return null; const m=document.getElementById('mirror').getBoundingClientRect(), R=m.width/2;
      const drin=[...s.querySelectorAll('.herz, .main')].every(e=>{ const r=e.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)<=R; });
      return {teile:s.querySelectorAll('.herz').length, fertig:s.classList.contains('warm'), name:s.getAttribute('aria-label'), drin}; });
    ok(await knopf()==='Pieps ist da!', 'Station 7 digital, letzter Schritt: Knopf „Pieps ist da!“ ('+await knopf()+')');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(600);
    let k=await bild();
    ok(await q.evaluate(()=>__zs.state().phase)==='end' && !!k && k.teile===0 && !k.fertig && k.drin && await titel()===BU.titel && await knopf()===BU.go, 'Danach: „'+BU.titel+'“, Knopf „'+BU.go+'“, noch nichts getippt '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250);
    k=await bild();
    ok(!!k && k.teile===1 && !k.fertig && /1 von 5/.test(k.name), 'Ein Tipp auf das Gerät: ein Herz kommt zu Pieps ins Nest');
    for(let i=0;i<4;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await bild();
    ok(!!k && k.teile===5 && k.fertig && k.drin && await knopf()==='Heimweg starten' && !(await q.evaluate(()=>__zs.spiegel().urkunde)), 'Nach fünf Tipps: fünf Herzen, das Nest leuchtet warm, alles liegt im Gerät, Knopf „Heimweg starten“ '+JSON.stringify(k));
    await q.waitForTimeout(2000);
    ok(await q.evaluate(u=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'); if(!__zs.spiegel().urkunde || !s) return false; const l=s.getAttribute('aria-label'); return l.indexOf(u.text)>=0 && l.indexOf(u.fuer)>=0 && [].map.call(s.querySelectorAll(':scope > g > text'), x=>x.textContent).join('|')==='Urkunde|'+u.fuer; }, U) && await titel()===U.titel,
      'Kurz danach kommt die Urkunde ins Gerät: „Urkunde“, „'+U.fuer+'“, „'+U.titel+'“');
    ok(await q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'), m=document.getElementById('mirror').getBoundingClientRect(), r=s.querySelector('rect').getBoundingClientRect(); return 13*s.getBoundingClientRect().width/200>=12 && r.left>=m.left && r.right<=m.right && r.top>=m.top && r.bottom<=m.bottom; }), 'Urkunde liegt ganz im Gerät, kleinste Schrift mindestens 12 px');
    const erw=await q.evaluate(()=>document.body.innerText);
    ok(!/undefined/.test(erw) && !FREMD.test(erw), 'Schluss digital: kein „undefined“, kein Wort aus einem anderen Thema'+((erw.match(FREMD)||[''])[0] ? ' · gefunden: '+erw.match(FREMD)[0] : ''));
    await q.reload(); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(900);
    ok(await q.evaluate(()=>__zs.spiegel().urkunde && !!document.querySelector('#mirror-pic svg.urk-bild')), 'Nach Neuladen steht die Urkunde sofort wieder da');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>__zs.state().phase)==='heim', '„Heimweg starten“ führt auf den Heimweg');
    await q.evaluate(()=>{ const state=__zs.state(); state.step=1; __zs.zeigen(); }); await q.waitForTimeout(700);
    const ab=await q.evaluate(()=>{ const a=document.getElementById('abschluss'), k=a.querySelector('.ab-urkunde'); if(a.hidden || !k) return null; const r=k.getBoundingClientRect(), z=[...a.querySelectorAll('.ab-urkunde,.ab-satz,.ab-mitmachen,.ab-leiste')].map(e=>e.getBoundingClientRect());
      return {text:k.innerText, alles:a.innerText, links:r.left, rechts:r.right, breit:innerWidth, quer:document.documentElement.scrollWidth>innerWidth, schrift:Math.min(...[...k.querySelectorAll('p')].map(x=>parseFloat(getComputedStyle(x).fontSize))), ueber:z.some((x,i)=>i>0 && x.top<z[i-1].bottom-1), unten:z[z.length-1].bottom, hoch:innerHeight}; });
    ok(!!ab && ab.text.indexOf(U.fuer)>=0 && ab.text.indexOf(U.text)>=0 && /Professorin Knochenfeld/.test(ab.text) && /Urkunde gemeinsam ansehen/.test(ab.alles) && !FREMD.test(ab.alles), 'Schluss-Seite: Urkunde mit Satz und Namen der Hauptfigur, „Urkunde gemeinsam ansehen“, kein Wort aus einem anderen Thema'+(ab ? '' : ' · keine Urkunde'));
    ok(!!ab && ab.links>=0 && ab.rechts<=ab.breit && !ab.quer && ab.schrift>=14 && !ab.ueber && ab.unten<=ab.hoch, 'Schluss-Seite passt bei 393 × 852 px auf einen Bildschirm, nichts überlappt, Schrift mindestens 14 px '+JSON.stringify(ab && {u:ab.unten, h:ab.hoch, s:ab.schrift, ue:ab.ueber}));
    await q.context().close();
    // „Alles kaufen“ bleibt beim echten Schatz: kein Bild zum Antippen, keine Urkunde im Gerät.
    const e=await neu(); await e.goto(B+'recht.js');
    await e.evaluate(([pl, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.dino', JSON.stringify(pl));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', idx:6, phase:'end', step:0})); }, [PLAN, tour.speicher]);
    await e.goto(B+'spiel.html?thema=dino'); await e.waitForSelector('#scene-say', {state:'attached'}); await e.waitForTimeout(2600);
    ok(await e.evaluate(()=>{ const s=__zs.spiegel(); return !s.bunt && !s.urkunde && !document.querySelector('#mirror-pic svg.winken, #mirror-pic svg.urk-bild') && document.getElementById('btn-main').textContent==='Heimweg starten'; }), 'Ohne „digital“: Schluss wie bisher, kein Bild zum Antippen, keine Urkunde im Gerät');
    await e.context().close();
  }

  // 8. Station 3 „Welche Spur?“ und Station 4 „Wer war das?“ als Wahl (UNICORN-282, Muster: tests/piraten.test.cjs Abschnitt 6)
  {
    const s3=tour.stationen[2], s4=tour.stationen[3];
    ok(/nur ganz kurz\. Dann fegt der Wind Sand darüber!/.test(s3.say) && s3.merken && s3.merken.sekunden===3 && !s3.merken.malen && s3.optionen.filter(o=>o.ja).map(o=>o.id).join()==='riesig', 'Station 3: Satz aus der Skizze, 3 Sekunden merken, richtig ist die runde, riesige Spur');
    ok(s4.alleZuerst && s4.optionen.length===4 && s4.optionen.slice(0,3).every(o=>o.nein && !o.ja) && s4.optionen[3].id==='keiner' && s4.optionen[3].ja && !s4.say2 && !s4.task, 'Station 4: drei Verdächtige mit je einem Satz, richtig ist „Keiner von denen“');
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(pl=>{ localStorage.clear(); localStorage.setItem('sj.plan.dino', JSON.stringify(pl)); }, PLAN);
    await q.goto(B+'spiel.html?thema=dino&probe=1'); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const lage=()=>q.evaluate(()=>{ const s=__zs.state(), mp=document.getElementById('mirror-pic'), ch=document.getElementById('choices'), sa=mp.querySelector('.spur-nebel svg');
      return {ph:s.phase, idx:s.idx, step:s.step, spur:s.spur||'', nebel:mp.classList.contains('nebel'), riesig:!!mp.querySelector(':scope > svg[aria-label="Runde, riesige Spur"]'),
        sand:!!sa && sa.getAttribute('aria-label')==='Sand' && +getComputedStyle(sa.parentNode).opacity>0.9 && +getComputedStyle(sa).opacity>0.9 && sa.getBoundingClientRect().width>=mp.getBoundingClientRect().width-2,
        main:getComputedStyle(document.getElementById('btn-main')).display!=='none' && !document.getElementById('btn-main').hidden ? document.getElementById('btn-main').innerText.trim() : '',
        wahl:ch.hidden ? [] : [...ch.querySelectorAll('.choice')].map(c=>c.getAttribute('data-id')), namen:ch.hidden ? '' : [...ch.querySelectorAll('.choice span')].map(c=>c.textContent).join('|'), nochmal:(ch.querySelector('[data-spur-nochmal]')||{}).innerText||'',
        klein:ch.hidden ? 0 : Math.min(...[...ch.querySelectorAll('.choice')].map(c=>Math.min(c.getBoundingClientRect().width, c.getBoundingClientRect().height))), quer:document.documentElement.scrollWidth>innerWidth,
        say:document.getElementById('scene-say').innerText, text:document.body.innerText}; });
    const bis=async i=>{ for(let g=0; g<40; g++){ const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase,i:s.idx}; }); if(s.ph==='scene' && s.i===i) break;
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      if(await q.locator('#btn-pop').first().isVisible().catch(()=>false)) await q.click('#btn-pop');
      else if(s.ph==='seek') await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); });
      else await q.click('#btn-main');
      await q.waitForTimeout(250); } };
    await bis(2);
    let l=await lage();
    ok(l.idx===2 && l.main==='Spur zeigen' && l.nebel && l.sand && !l.wahl.length, 'Station 3: erst liegt Sand über der Spur, Knopf „Spur zeigen“ '+JSON.stringify({m:l.main,n:l.nebel,s:l.sand}));
    await q.click('#btn-main'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && !l.nebel && l.riesig, 'Station 3: die runde, riesige Spur ist zu sehen');
    await q.waitForTimeout(3300); await q.waitForTimeout(1500); l=await lage();
    ok(l.spur==='wahl' && l.nebel && l.sand && l.wahl.join(',')==='zehen,winzig,riesig' && l.nochmal==='Noch mal zeigen', 'Station 3: nach 3 Sekunden fegt Sand darüber, drei Spuren zum Antippen und „Noch mal zeigen“');
    ok(l.namen==='Drei spitze Zehen|Winzig klein|Rund und riesig' && l.klein>=44 && !l.quer, 'Station 3: die drei Spuren mit Namen, jede mindestens 44 px groß, nichts ragt über den Rand ('+Math.round(l.klein)+' px)');
    ok(!/Nebel|undefined/.test(l.text) && !FREMD.test(l.text), 'Station 3: kein Wort „Nebel“, nichts aus einem anderen Thema');
    await q.click('#choices .choice[data-id="winzig"]'); await q.waitForTimeout(200); l=await lage();
    ok(l.step===0 && /winzige Spur/.test(l.say), 'Station 3: falsche Spur, die Professorin sagt etwas dazu');
    await q.click('#choices [data-spur-nochmal]'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && l.riesig, 'Station 3: „Noch mal zeigen“ zeigt die Spur wieder');
    await q.waitForTimeout(3300); l=await lage();
    ok(l.spur==='wahl' && l.wahl.length===3, 'Station 3: danach wieder die Wahl');
    await q.click('#choices .choice[data-id="riesig"]'); await q.waitForTimeout(300); l=await lage();
    ok(l.step===1 && l.main==='Gefunden!' && /rund und riesig/.test(l.say) && /steckt Farnblatt 3/.test(l.text), 'Station 3: richtig, weiter mit „Gefunden!“, Farnblatt 3 steckt am Baum oder Zaun');
    await bis(3);
    await q.waitForSelector('#choices .choice[data-id="keiner"]', {timeout:5000}).catch(()=>{});
    l=await lage();
    ok(l.idx===3 && l.wahl.join(',')==='flatter,rumms,fips,keiner' && !l.main && l.klein>=44 && !l.quer, 'Station 4: Flatter, Rumms, Fips und „Keiner von denen“ zum Antippen'+(l.wahl.length?'':' ('+JSON.stringify({ph:l.ph,i:l.idx,s:l.step,m:l.main,w:l.wahl})+')'));
    await q.click('#choices .choice[data-id="keiner"]'); await q.waitForTimeout(200); l=await lage();
    ok(l.step===0 && /erst alle drei/.test(l.say), 'Station 4: „Keiner“ geht erst, wenn alle drei angetippt sind');
    for(const [id,w] of [['flatter','Fische'],['rumms','zerbrochen'],['fips','zu klein']]){ await q.click('#choices .choice[data-id="'+id+'"]'); await q.waitForTimeout(200); l=await lage(); ok(new RegExp(w).test(l.say), 'Station 4: '+id+' – ein Satz, warum er es nicht war'); }
    await q.click('#choices .choice[data-id="keiner"]'); await q.waitForTimeout(300); l=await lage();
    ok(l.step===1 && l.main==='Geschafft!' && /liegt Farnblatt 4/.test(l.text), 'Station 4: danach gelöst, weiter mit „Geschafft!“');
    await q.context().close();
  }

  // 9. Station 6 und 7 in „digital“ (UNICORN-282): das Ei taucht in der Lupe auf, die Kinder tippen sieben Farnblätter ins Nest
  {
    const d6=tour.stationen[5].digital, d7=tour.stationen[6].digital.steps[0];
    ok(d6.finden && d6.finden.pic==='ei' && d6.pic==='hecke' && !tour.stationen[5].finden && d7.tippen && d7.tippen.pic==='nest' && d7.tippen.teile===7 && !tour.stationen[6].steps[0].tippen, 'Ei finden und Nest tippen stehen nur in „digital“');
    const auf=async (mat, zustand)=>{ const q=await neu(); await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
      await q.goto(B+'recht.js');
      await q.evaluate(([pl, sp, mat, zu])=>{ localStorage.clear(); localStorage.setItem('sj.plan.dino', JSON.stringify(pl));
        if(mat) localStorage.setItem('sj.party.dino', JSON.stringify({thema:'dino', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat}));
        localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zu))); }, [PLAN, tour.speicher, mat, zustand]);
      await q.goto(B+'spiel.html?thema=dino'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(1000); return q; };
    const knopf=q=>q.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
    const bildName=q=>q.evaluate(()=>(document.querySelector('#mirror-pic > svg')||{getAttribute:()=>''}).getAttribute('aria-label'));
    let q=await auf('digital', {idx:5, phase:'scene'});
    ok(await q.evaluate(()=>__zs.spiegel().finden) && /Hecke/.test(await bildName(q)) && await knopf(q)==='Ei gefunden!', 'Station 6 digital: erst die Hecke, der Knopf „Ei gefunden!“ ist von Anfang an da ('+await bildName(q)+')');
    ok(/seht ihr euch mit der Lupe um/.test(await q.evaluate(()=>document.body.innerText)), 'Station 6 digital: Aufgabe „mit der Lupe umsehen“');
    await q.waitForFunction(()=>/Dino-Ei/.test((document.querySelector('#mirror-pic > svg')||{getAttribute:()=>''}).getAttribute('aria-label')), null, {timeout:9000}).catch(()=>{});
    ok(/Dino-Ei/.test(await bildName(q)) && await q.evaluate(()=>__zs.state().fund)==='5.0', 'Station 6 digital: ohne Kamera taucht das Ei nach kurzer Zeit von selbst auf ('+await bildName(q)+')');
    await q.reload(); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(700);
    ok(/Dino-Ei/.test(await bildName(q)), 'Station 6 digital: nach Neuladen ist das Ei noch da');
    await q.context().close();
    q=await auf('', {idx:5, phase:'scene'});
    const satz6=()=>q.evaluate(()=>document.body.innerText);
    ok(!(await q.evaluate(()=>__zs.spiegel().finden)) && /Hecke/.test(await bildName(q)) && await knopf(q)==='Ei gefunden!' && !/Mama Langhals. Und neben/.test(await satz6()), 'Station 6 echt: kein Suchen in der Lupe, erst die Hecke und der Satz zum Suchen');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(500);
    ok(/Dino-Ei/.test(await bildName(q)) && await knopf(q)==='Wir bauen ein Nest!' && /neben ihr liegt mein Ei/.test(await satz6()), 'Station 6 echt: „Da liegt mein Ei“ kommt erst nach „Ei gefunden!“ (UNICORN-455)');
    await q.context().close();
    q=await auf('digital', {idx:6, phase:'scene', step:0});
    const nest=()=>q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.nest-bau'); if(!s) return null; const m=document.getElementById('mirror').getBoundingClientRect(), R=m.width/2;
      const drin=[...s.querySelectorAll('.farn, .main')].every(e=>{ const r=e.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)<=R; });
      return {blaetter:s.querySelectorAll('.farn').length, fertig:s.classList.contains('fertig'), name:s.getAttribute('aria-label'), drin}; });
    let k=await nest();
    ok(!!k && k.blaetter===0 && !k.fertig && await knopf(q)==='Farnblatt legen' && await q.evaluate(()=>__zs.spiegel().tippen), 'Station 7 digital: das Ei liegt noch ohne Nest in der Lupe, Knopf „Farnblatt legen“ '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250); k=await nest();
    ok(!!k && k.blaetter===1 && /1 von 7/.test(k.name) && await q.evaluate(()=>!__zs.boegen().sieben), 'Ein Tipp auf die Lupe: ein Farnblatt liegt im Nest, Farnblatt 7 zählt noch nicht');
    await q.reload(); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(700); k=await nest();
    ok(!!k && k.blaetter===1, 'Nach Neuladen liegt das Farnblatt noch im Nest');
    for(let i=0;i<6;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await nest();
    ok(!!k && k.blaetter===7 && k.fertig && k.drin && await knopf(q)==='Das Nest ist fertig' && await q.evaluate(()=>!!__zs.boegen().sieben), 'Nach sieben Tipps liegen alle Farnblätter um das Ei, alles liegt in der Lupe, Knopf „Das Nest ist fertig“ '+JSON.stringify(k));
    const t=await q.evaluate(()=>document.body.innerText);
    ok(!/undefined/.test(t) && !FREMD.test(t), 'Station 7 digital: kein „undefined“, kein Wort aus einem anderen Thema');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>__zs.state().step)===1 && await knopf(q)==='Das Ei ist warm', 'Danach geht es weiter zum Wärmen');
    await q.context().close();
    q=await auf('', {idx:6, phase:'scene', step:0});
    ok(!(await q.evaluate(()=>__zs.spiegel().tippen)) && await knopf(q)==='Das Nest ist fertig' && /sieben Farnblättern/.test(await bildName(q)), 'Station 7 echt: kein Tippen, die Kinder legen die echten Farnblätter');
    await q.context().close();
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
