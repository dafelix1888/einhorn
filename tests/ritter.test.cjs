// Drachen-Schatzsuche „Der Drache ohne Feuer“, Teil 1 (UNICORN-279): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/ritter/: Texte aus docs/ritter/drehbuch-skizze.md (Fassung 2), gemalte Bilder, Aufnahmen, freigeschaltet mit UNICORN-286.
// Geprüft: freigeschaltet; feste Sätze von Dodo; Vorgaben von Strategist (Burg-Katze, kein Kitzeln, Kochtopf als Kessel,
// nur „Tablet“); je Station „echt“ (Grundfassung, Block „kauf“) und „digital“; das Gerät heißt „Zauberbuch“; Planer, Party,
// Startklar, Generalprobe und Tour (draußen echt und digital, drinnen echt; drinnen digital nur am Text) bis „zu Hause“.
// Muster: tests/dino.test.cjs.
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
const tour=JSON.parse(lies('app/themen/ritter/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
const eintrag=katalog.themen.find(t=>t.id==='ritter');
ok(eintrag && eintrag.status==='verfuegbar' && eintrag.tour==='themen/ritter/tour.json', 'Ritter ist freigeschaltet (UNICORN-286)');
ok(eintrag.alter==='4 bis 8 Jahre' && tour.alter==='4 bis 8 Jahre', 'Alter 4 bis 8 in Tour und Themenliste (Strategist, UNICORN-271)');
ok(tour.id==='ritter' && tour.stationen.length===7 && tour.stationenAnzahl===7 && tour.speicher==='sj.ritter', 'tour.json: 7 Stationen, eigener Speicher');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,wahl,plain,plain,plain,finale', 'Station 3 ist eine Wahl mit Merken (UNICORN-285), Station 7 finale, sonst plain');
ok(tour.spiel.geraet==='Zauberbuch' && tour.spiel.geraetDer==='Das Zauberbuch' && /Zauberbuch/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Zauberbuch“');
// UNICORN-286: Aufnahmen von Dodo, an drei Stellen spricht Rupert selbst. Ob sie zu den Texten passen, sagt der Generator (kostet nichts).
const paket=JSON.parse(lies('stimmen/pakete/ritter-basis.json')).clips, paketIndex=JSON.parse(lies('stimmen/pakete/ritter-index.json')).basis, rollen=JSON.parse(lies('stimmen/rollen-ritter.json'));
ok(tour.stimmen.pakete.basis==='../stimmen/pakete/ritter-basis.json' && tour.stimmen.pakete.index==='../stimmen/pakete/ritter-index.json' && !tour.stimmen.datei, 'Aufnahmen: Paket und Index stehen in tour.json');
ok(Object.keys(paket).length>=28 && Object.keys(paket).every(k=>paket[k].b64.length>10000 && paketIndex[k]===paket[k].h), 'Aufnahmen: jede hat Ton und steht mit ihrer Fassung im Index ('+Object.keys(paket).length+')');
ok(fs.readFileSync(path.join(__dirname,'../app/themen/ritter/hoerprobe.mp3')).equals(Buffer.from(paket['s0.a'].b64,'base64')), 'Hörprobe für die Landingpage (MAR-139) ist genau der erste Satz der Tour');
const offen=require('child_process').spawnSync('node', ['stimmen/erzeugen.mjs','--thema','ritter','--neu'], {cwd:R, encoding:'utf8'});
ok(offen.status===0 && /\n0 Sätze neu, 0 Zeichen\. Nicht mehr gebraucht: keine\./.test(offen.stdout), 'Aufnahmen passen zu den Texten, nichts neu zu erzeugen');
ok(['s0.b','s2.weg','s6.f2'].every(k=>rollen.teile[k].some(t=>t.rolle==='rupert' && /^Krah/.test(t.text))) && rollen.figuren.rupert.voice_id!==rollen.figuren.dodo.voice_id && !/Rupert sagt/.test(JSON.stringify(tour)), 'Rupert spricht seine drei Stellen selbst, Dodo sagt nicht mehr „Rupert sagt“');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/ritter/bilder.js');
const pics=[].concat(...tour.stationen.map(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]));
ok(pics.length===11 && pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
// UNICORN-286: gemalte Bilder statt der gezeichneten Platzhalter. Gezeichnet bleiben Zutaten und Blasen zum Tippen.
const FOTOS=JSON.parse(bilder.match(/FOTOS=(\[[^\]]*\])/)[1].replace(/'/g,'"')), fotoDatei=n=>path.join(R,'app/themen/ritter/bilder',n+'.webp');
ok(FOTOS.length===23 && FOTOS.every(n=>fs.existsSync(fotoDatei(n)) && fs.statSync(fotoDatei(n)).size<150000), 'Alle 23 gemalten Bilder liegen im Ordner, jedes unter 150 KB');
ok([...bilder.matchAll(/(?:foto|teil|frei)\('([a-z]+)'/g)].map(m=>m[1]).every(n=>FOTOS.includes(n)) && ['dodostaunt','dodostrahlt','dodolacht'].every(n=>bilder.includes("'"+n+"'") && FOTOS.includes(n)), 'Jedes gemalte Bild wird beim Öffnen vorgeladen (für unterwegs ohne Internet)');
ok([...pics, 'buchzu', 'sternkruemel', 'mondkruemel', 'sonnenkruemel', 'schatz'].filter(p=>!['rezept','kessel'].includes(p)).every(p=>new RegExp("\\b"+p+":form\\('[^']*', foto\\(").test(bilder)) && tour.spiel.endeBild==='schatz', 'Jedes Stationsbild und der Schatz am Schluss sind gemalt');
{ const kat=katalog.themen.find(x=>x.id==='ritter');
  ok(kat.cover==='themen/ritter/cover.webp' && kat.heldBild==='themen/ritter/figuren/dodo.webp' && [kat.cover,kat.heldBild].every(d=>fs.existsSync(path.join(R,'app',d))), 'Katalog: gemaltes Bild und gemalter Dodo, Dateien da');
  ok(!fs.readdirSync(path.join(R,'app/themen/ritter/figuren')).some(d=>/\.svg$/.test(d)), 'Figuren: keine gezeichneten Platzhalter mehr im Ordner'); }
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/ritter/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
// UNICORN-285: Station 7 „digital“ verspricht nicht jedem Kind einen Tipp (sechs Tipps, oft mehr Kinder); wer nicht tippt, hat trotzdem etwas zu tun
{ const d7=JSON.stringify(tour.stationen[6].digital);
  ok(/Reihum, immer im Kreis\. Wer nicht rührt, ruft: Blubb!/.test(d7) && !/Jeder Ritter einmal/.test(JSON.stringify(tour)), 'Station 7, Umrühren: reihum, wer nicht rührt, ruft „Blubb!“ (ein Satz für „echt“ und „digital“)');
  ok(/Wer keine Blase erwischt, pustet die nächste an\./.test(d7), 'Station 7 digital, Seifenblasen: Wer keine erwischt, pustet die nächste an'); }
ok(/^Hallo, tapfere Ritter! Ich bin’s, Dodo!/.test(tour.stationen[0].say), 'Begrüßung mit festem Satz');
const alles=JSON.stringify(tour);
ok((alles.match(/Achtung, Feuer! … Pfff\. Wieder nichts\./g)||[]).length>=2, 'Feuer-Satz „Achtung, Feuer! … Pfff. Wieder nichts.“ mehr als einmal');
ok(tour.stationen.filter(s=>/Flügel hoch, Schwanz gerade, weiter geht’s!/.test(s.seek||'')).length>=2, 'Satz zum Weitergehen „Flügel hoch, Schwanz gerade, weiter geht’s!“');
ok(/Wer zusammen lacht, dem wird warm\.$/.test(tour.texte.ende), 'Schlusssatz „Wer zusammen lacht, dem wird warm.“');
ok(/Krah\. Die letzte Seite fehlt\./.test(tour.stationen[6].steps[2].say) && /lachen\.$/.test(tour.stationen[6].steps[2].say), 'Wendung: Die letzte Seite fehlt, die siebte Zutat ist ein Lachen');
ok(!/Schnitzeljagd|\bJagd\b|(?<!Ritter-)\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|Knochenfeld|Einkaufsliste|Bastelliste/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen („Ritter-Runde“ ist der Name der Kinder, Skizze)');
ok(!/Tablet oder Handy|\bHandy\b/.test(alles), 'Nur „Tablet“, nie „Tablet oder Handy“ (Strategist, UNICORN-271)');
ok(!/\b(der|die|den|ihn|sie) Zauberbuch\b|\b(meine|meinen|einen|eine) Zauberbuch\b/.test(alles), '„Zauberbuch“ ist sächlich: kein falscher Artikel im Text');
ok(/Burg-Katze/.test(tour.stationen[5].title) && !/Rumpel|Riese\b|schnarch/.test(alles) && /schnurren/.test(tour.stationen[5].seek), 'Station 6: die schlafende Burg-Katze schnurrt, kein Riese (Strategist)');
ok(!/kitzel/i.test(JSON.stringify([tour.stationen, tour.info, tour.material.digital])) && /Grimassen/.test(tour.stationen[6].steps[3].say) && /Quatsch-Tanz/.test(tour.stationen[6].steps[3].say) && /Tiergeräusche/.test(tour.stationen[6].steps[3].say), 'Finale: Grimassen, Quatsch-Tanz, Tiergeräusche, kein Kitzeln (Strategist)');
ok(!tour.utensilien.some(u=>/Kessel|Kochtopf|Kochlöffel/.test(u.name)) && tour.vorbereitung.noetig.some(x=>x.x==='Kochtopf als Kessel' && x.haus), 'Der Kessel ist der Kochtopf von zu Hause, kein Kauf-Artikel (Strategist)');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');
const gesprochenAlle=tour.stationen.flatMap(s=>[s.seek, s.say, s.say2].concat((s.steps||[]).map(x=>x.say))).concat(Object.values(tour.texte)).filter(Boolean).join(' ');
ok(!/\d/.test(gesprochenAlle), 'Keine Ziffer in den gesprochenen Sätzen');

// 1b. Material in Teil 1: Dinge und Packen sind da, mit Links und Preisen; nichts zum Basteln oder Drucken
const vb=tour.vorbereitung, uIds=new Set(tour.utensilien.map(u=>u.id));
ok(tour.utensilien.length===5 && tour.utensilien.every(u=>u.id && u.name && u.menge && /^B0[A-Z0-9]{8}$/.test(u.asin) && u.link==='https://www.amazon.de/dp/'+u.asin && typeof u.preis==='number' && u.preis>0 && !u.geschaetzt && !u.suche) && new Set(tour.utensilien.map(u=>u.asin)).size===5,
  'Material: 5 Dinge mit festem, sauberem Link und Preis (von Felix gewählt, UNICORN-286)');
ok(/^\d{4}-\d{2}-\d{2}$/.test(tour.preisStand||''), 'Material: Datum der Preise ist eingetragen');
ok(/alle sechs Farben/.test(tour.utensilien.find(u=>u.id==='u2').hinweis) && tour.zutaten.every(z=>tour.vorbereitung.noetig.find(x=>(x.u||[]).includes('u2')).wofuer.includes(z.farbe)), 'Bunte Zutaten: beim Kaufen stehen alle sechs Farben');
ok([...vb.noetig, ...vb.extras].every(x=>(x.u||[]).every(id=>uIds.has(id))) && vb.noetig.every(x=>x.notfalls), 'Nötig: jedes „u“ zeigt auf Material, jedes Ding hat eine Notlösung');
ok(vb.basteln.length===0 && !tour.druckvorlagen, 'Keine Bastel-Fassung: nichts zu basteln, keine Druckvorlagen');

// 1c. Zwei Fassungen je Station: „echt“ (Grundfassung, „kauf“) und „digital“, draußen und drinnen
{
  const m=tour.material||{}, w=m.woerter||{};
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'ritter', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); return JSON.stringify(e); }).join('\n');
  ok(m.an===true && m.digital && m.kauf && m.gemischt, 'Varianten: digital, kauf und gemischt beschrieben, Schalter an (Entwurf wie Piraten)');
  ok(tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: jede Station hat „digital“ und „kauf“');
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const liegt=/\b(liegt|steckt) Zutat|Zutat \d (liegt|steckt)|ist Zutat \d versteckt|kommt sie in den Kessel|sie kommt in den Kessel/;
  for(const ort of ['a','c']){
    const d=text('digital', ort), k=text('kauf', ort), g=text('', ort);
    const dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(nichtKauf);
    ok(!dm, 'digital ('+ort+'): kein Utensil, kein Basteln, keine Zutat zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'echt ('+ort+'): kein Basteln, nichts Gedrucktes'+(km?' · gefunden: '+km[0]:''));
    ok([1,2,3,4,5,6].every(n=>new RegExp('Zutat '+n+' (fliegt )?in den Kessel im Zauberbuch').test(d)), 'digital ('+ort+'): Zutat 1 bis 6 fliegen in den Kessel im Zauberbuch');
    ok([1,2,3,4,5,6].every(n=>new RegExp('Zutat '+n).test(k)) && liegt.test(k), 'echt ('+ort+'): an den Stationen 1 bis 6 gibt es eine Zutat für den Kessel');
    ok(k===g, 'echt ('+ort+'): „kauf“ ist die Grundfassung, es gibt keine dritte Fassung');
  }
  ok(text('digital','a')!==text('digital','c'), 'digital: drinnen eigene Aufgabe am Burggraben');
  const fest=JSON.stringify([m.digital.spiel, m.digital.texte, m.digital.haus, m.digital.info]);
  ok(!ding.test(fest) && !basteln.test(fest) && m.digital.utensilien.length===0 && m.digital.basteln.length===0, 'digital: Material leer, feste Texte und Stichpunkte ohne Utensil');
  ok(Object.keys(m.digital.info).every(k=>tour.info[k]), 'digital: Stichpunkte haben dieselben Schlüssel wie „info“');
  ok(m.kauf.utensilien.every(id=>uIds.has(id)) && m.kauf.basteln.length===0 && m.kauf.utensilien.every(id=>!tour.utensilien.find(u=>u.id===id).zuHause), 'echt: jeder Artikel ist bekannt, nichts davon „von zu Hause“, kein Basteln');
  ok(m.gemischt.stationen.map(g=>g.s).join(',')==='1,2,3,4,5,6,7' && m.gemischt.stationen.every(g=>g.kauf.every(id=>m.kauf.utensilien.includes(id))), 'gemischt: je Station die Artikel aus „kauf“');
  // Gesprochene Sätze sind in beiden Fassungen gleich (eine Aufnahme je Satz, Skizze „Für den Bau später“)
  const gesprochen=s=>JSON.stringify([s.seek, s.say, s.say2, (s.steps||[]).map(x=>x.say)]);
  // Nur der letzte Satz ist anders: Den Schatz sagt Dodo nur an, wenn es einen echten gibt (UNICORN-455)
  const letzter=(mat)=>{ const s=Party.fassung({thema:'ritter', material:mat}, tour, 6, 'a').steps; return s[s.length-1].say; };
  ok(tour.stationen.every((s,i)=>i===6 || gesprochen(Party.fassung({thema:'ritter', material:'digital'}, tour, i, 'a'))===gesprochen(s)) && letzter('kauf')===letzter('digital')+' Im Licht liegt mein Schatz!', 'Dodo spricht in „echt“ und „digital“ dieselben Sätze, nur mit Schatz sagt er ihn am Ende an');
}

// 1e. Packliste je Station, Listen und Texte je Variante, Farben der Zutaten, Mischung (UNICORN-284, Muster Piraten UNICORN-277)
{
  const m=tour.material, D=m.digital, K=m.kauf, w=m.woerter, teile=['info','packen','liste','gaben','braucht'];
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const farben=['gelb','blau','lila','rot','grün','orange'];
  ok(tour.zutaten.length===6 && tour.zutaten.map(z=>z.farbe).join(',')===farben.join(',') && tour.zutaten.map(z=>z.n).join('')==='123456' && tour.zutaten[3].farbe==='rot', 'Zutaten: sechs Farben in fester Reihenfolge, Zutat 4 ist rot');
  ok(/f=\['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'\]/.test(bilder), 'Bild „Kessel“: Farben in der Reihenfolge der Zutaten');
  ok(tour.utensilien.find(u=>u.id==='u2').menge===1 && vb.noetig.find(x=>x.x==='6 bunte Zutaten').wofuer.includes(farben.join(', ')), 'Zutaten-Set: ein Set, „nötig“ nennt die sechs Farben in Reihenfolge');
  const infoText=k=>JSON.stringify(tour.info[k]);
  ok(['0.0','1.0','2.0','3.0','4.0','5.0'].every((k,i)=>Object.values(tour.info[k]).every(z=>JSON.stringify(z).includes('Zutat '+(i+1)+' ('+farben[i]+')'))), 'Texte für Erwachsene: Das Zauberbuch nennt an jeder Station die Farbe der Zutat');
  // Packliste der Grundfassung („echt“)
  for(const o of ['a','c']){
    const l=vb.liste[o], st=l.stationen, alle=l.vorher.concat(l.mit, ...st.map(x=>x.d));
    ok(st.map(x=>x.s).join('')==='1234567' && st[0].wer==='Gruppe' && st.slice(1).every(x=>x.wer==='Vorausgeher') && st.every(x=>x.ort && x.d.length), 'Packliste ('+o+'): 7 Stationen, Station 1 bei der Gruppe, sonst Vorausgeher');
    ok([0,1,2,3,4,5].every(i=>st[i].d.filter(e=>e.x.startsWith('Zutat '+(i+1)+' ('+farben[i]+')') && e.ding==='6 bunte Zutaten').length===1) && !st[6].d.some(e=>/Zutat/.test(e.x)), 'Packliste ('+o+'): an den Stationen 1 bis 6 je eine Zutat mit Farbe');
    const kenn=new Set(vb.noetig.filter(x=>!x.nur || x.nur.includes(o)).concat(vb.extras).map(x=>x.x)), lose=alle.filter(e=>!kenn.has(e.ding)).map(e=>e.x);
    ok(!lose.length, 'Packliste ('+o+'): jede Zeile gehört zu einem Ding aus „nötig“ oder „Extras“ dieser Spielart'+(lose.length?' · '+lose.join(', '):''));
    const fehlt=vb.noetig.filter(x=>!x.nur || x.nur.includes(o)).map(x=>x.x).filter(x=>!alle.some(e=>e.ding===x));
    ok(!fehlt.length, 'Packliste ('+o+'): jedes nötige Ding kommt vor'+(fehlt.length?' · fehlt: '+fehlt.join(', '):''));
    ok(new Set(alle.map(e=>e.x)).size===alle.length, 'Packliste ('+o+'): keine Zeile doppelt (Haken je Zeile)');
    ok(st[6].d.some(e=>e.ding==='Seifenblasen') && st[6].d.some(e=>e.ding==='Goldtaler aus Schokolade'), 'Packliste ('+o+'): Seifenblasen und Goldtaler an Station 7 (Strategist)');
  }
  ok(vb.liste.a.stationen[1].d[0].ding==='Straßenkreide' && vb.liste.c.stationen[1].d[0].ding==='Blaues Handtuch', 'Packliste: Graben draußen mit Kreide, drinnen mit dem blauen Handtuch');
  // Je Variante
  ok(teile.every(k=>D[k] && K[k]) && Array.isArray(K.dinge), 'Varianten: Schritte für Erwachsene, Packen, Packliste, Gaben und „braucht“ je Variante');
  const dt=JSON.stringify(teile.map(k=>D[k]).concat([D.haus, D.spiel])), df=dt.match(ding)||dt.match(basteln)||dt.match(/Seifenblasen|Kessel(?! im Zauberbuch)|Vorausgeher-Tasche|Zutat \d \(/);
  ok(!df, 'digital: Texte für Erwachsene und Listen ohne Utensil, ohne Basteln'+(df?' · gefunden: '+df[0]:''));
  const kt=JSON.stringify(teile.map(k=>K[k]).concat([K.dinge, K.haus, K.spiel, vb.liste, vb.gemeinsam, vb.variante, vb.noetig, vb.extras])), kf=kt.match(basteln)||kt.match(nichtKauf);
  ok(!kf, 'echt: Listen ohne Basteln, nichts Gedrucktes'+(kf?' · gefunden: '+kf[0]:''));
  ok(Object.keys(tour.info).every(k=>D.info[k] && D.info[k].a) && Object.keys(D.info).length===Object.keys(tour.info).length, 'digital: Schritte für Erwachsene zu jedem Schritt der Tour');
  ok(Object.keys(K.info).length===0, 'echt: keine eigenen Schritte, die Grundfassung ist schon „echt“');
  ok(K.dinge.every(d=>d.x && d.wofuer && !d.notfalls && ((d.u||[]).length ? d.u.every(id=>K.utensilien.includes(id)) : d.haus===true)) && K.utensilien.every(id=>K.dinge.some(d=>(d.u||[]).includes(id))),
    'echt: jedes Ding hat einen Artikel oder kommt von zu Hause, jeder Artikel wird gebraucht');
  ok(K.dinge.every(d=>{ const n=vb.noetig.find(x=>x.x===d.x); return n && n.wofuer===d.wofuer && JSON.stringify(n.nur||null)===JSON.stringify(d.nur||null); }), 'echt: „dinge“ sind die nötigen Dinge der Grundfassung, Wort für Wort');
  const namen=K.dinge.map(d=>d.x), ohne=l=>JSON.stringify(l, (k,v)=>(k==='ding' && !namen.includes(v)) || k==='s' ? undefined : v);   // „s“: Kennzeichen für „Gemischt“ (UNICORN-276)
  // „Packen“ so, wie die App es bei „Alles kaufen“ zeigt: Zeilen mit Station sind aufgelöst
  const packenApp=ort=>{ const t=JSON.parse(lies('app/themen/ritter/tour.json')), p={thema:'ritter',kinder:8,ort,ausdrucke:true,einkauf:{},erledigt:{},material:'kauf'}; Party.materialListen(p,t); return t.vorbereitung; };
  const pa=packenApp('draussen'), pc=packenApp('drinnen');
  ok(ohne(vb.liste)===ohne(K.liste) && JSON.stringify({gemeinsam:pa.gemeinsam, variante:{a:pa.variante.a, c:pc.variante.c}})===JSON.stringify({gemeinsam:vb.gemeinsam, variante:{a:vb.variante.a, c:vb.variante.c}}) && JSON.stringify(K.gaben)===JSON.stringify(tour.gaben), 'echt: Packliste, Packen und Gaben sind die der Grundfassung');
  ok(D.liste.a.stationen.length===0 && D.liste.c.stationen.length===0 && D.gaben.length===1 && /Urkunde/.test(D.gaben[0].was), 'digital: kein Aufbau, am Ende die Ritter-Urkunde');
  ok(['a','c'].every(o=>D.packen.gemeinsam.find(g=>/Pause/.test(g.t)).items.every(i=>i.split(', ').every(x=>D.liste[o].mit.some(e=>e.x.includes(x))))), 'digital: Was unter „Packen: Pause“ steht, steht auch in der Packliste unter „mit“');
  ok(/Wer mag/.test(D.haus[1].x) && /auch ohne Schatz gut/.test(D.haus[1].wofuer) && D.liste.a.mit.some(e=>e.ding===D.haus[1].x), 'digital: etwas Süßes von zu Hause ist nur ein Tipp');
  ok(['a','c'].every(o=>['Ritter-Sticker','sechs bunte Zutaten','Seifenblasen','Goldtaler','Kochtopf','Kochlöffel','Decke','Vorausgeher'].every(x=>K.braucht[o].includes(x))) && /Kreide/.test(K.braucht.a) && !/Kreide/.test(K.braucht.c) && /blaues Handtuch/.test(K.braucht.c),
    'echt: „braucht“ nennt alle Dinge und den Vorausgeher');
  ok(/Nur das Tablet/.test(D.braucht.a) && /keinen Vorausgeher/.test(D.braucht.a) && D.braucht.c==='Nur das Tablet', 'digital: „braucht“ nur das Tablet');
  // Nachbesserung Strategist (Abnahme UNICORN-279)
  const s2=Party.fassung({thema:'ritter', material:'digital'}, tour, 1, 'a').task;
  ok(/auf dem Gehweg oder der Wiese, nie über einen Bordstein oder die Straße/.test(s2) && JSON.stringify(D.info['1.0'].a).includes('nie über einen Bordstein oder die Straße'), 'Station 2 digital: nur auf Gehweg oder Wiese, nie über Bordstein oder Straße (Strategist)');
  // Nachbesserung Strategist (Abnahme UNICORN-284): Station 4 digital ohne Loslaufen; Fahrplan ohne Bastel-Aufgaben
  const s4=Party.fassung({thema:'ritter', material:'digital'}, tour, 3, 'a').task;
  ok(/irgendetwas Rotes in der Nähe und zeigen darauf, ohne loszulaufen/.test(s4) && D.info['3.0'].a.some(z=>z[1]==='Nur zeigen, nicht hinlaufen'), 'Station 4 digital: in der Nähe suchen und zeigen, ohne loszulaufen (Strategist)');
  for(const m of [undefined,'kauf','digital','gemischt']){ const pp=Object.assign({format:1,thema:'ritter',kind:{name:'emma',alter:5},datum:new Date(Date.now()+10*86400000).toISOString().slice(0,10),start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'drinnen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{});
    const b=Party.aufgaben(pp, JSON.parse(JSON.stringify(tour)), null).find(a=>a.id==='basteln');
    ok(/^Nichts zu basteln/.test(b.kurz) && /nichts zu basteln/.test(b.text) && !/Fuchsbau|Schatzkiste bekleben/.test(b.kurz+b.text) && b.teile.length===1, 'Fahrplan ('+(m||'ohne Material-Weg')+'): „Nichts zu basteln“, kein Text vom Einhorn (Strategist)'); }
  ok(D.info['5.0'].a.some(z=>z[1]==='Die Katze schläft im Zauberbuch'), 'Station 6 digital: „Die Katze schläft im Zauberbuch“ (Strategist)');
  ok(tour.utensilien.some(u=>u.name==='Seifenblasen') && K.dinge.some(d=>d.x==='Seifenblasen' && /Station 7/.test(d.wofuer)), 'Finale echt: Seifenblasen im Material (Strategist)');
  // Die Listen, wie die App sie zeigt
  const zeig=(p, o)=>{ const t=JSON.parse(lies('app/themen/ritter/tour.json')), q=Object.assign({thema:'ritter', kinder:8, ort:o==='c'?'drinnen':'draussen', vorausgeher:true, einkauf:{}}, p); const s=Party.packStand(q, t); return {gruppen:s.liste.gruppen, noetig:t.vorbereitung.noetig.map(x=>x.x), kauf:t.utensilien.map(u=>u.id), zeilen:s.liste.gruppen.flatMap(g=>g.items.map(i=>i.x))}; };
  const g0=zeig({}, 'a'), gk=zeig({material:'kauf'}, 'a'), gd=zeig({material:'digital'}, 'a');
  ok(g0.zeilen.includes('8 Ritter-Sticker') && g0.gruppen.filter(g=>g.art==='station').length===7 && JSON.stringify(g0.zeilen)===JSON.stringify(gk.zeilen), 'App: Packliste ohne Wahl und mit „Alles kaufen“ gleich, Kinderzahl eingesetzt');
  ok(gd.gruppen.every(g=>g.art!=='station') && gd.kauf.length===0 && gd.noetig.join('|')==='Tablet, startklar|'+D.haus[1].x, 'App: „Ganz digital“ ohne Stationen und ohne Kauf');
  // Mischung: Ohne eigene Wahl sind alle Stationen „Kaufen“ (kein Vorschlag des Themas gesetzt). Kochtopf und Kochlöffel gehen immer mit.
  const je=Party.materialJeVoll({thema:'ritter', material:'gemischt'}, tour);
  ok(Object.values(je).every(x=>x==='kauf') && m.gemischt.stationen.every(g=>g.vor===undefined), 'Mischung: ohne eigene Wahl alle Stationen „Kaufen“');
  ok(JSON.stringify(zeig({material:'gemischt', materialJe:je}, 'a').zeilen)===JSON.stringify(gk.zeilen), 'Mischung (alle kaufen): Packliste wie „Alles kaufen“');
  const nur7={0:'digital',1:'digital',2:'digital',3:'digital',4:'digital',5:'digital',6:'kauf'};
  const gv=zeig({material:'gemischt', materialJe:nur7}, 'a');
  ok(gv.kauf.join(',')==='u3,u4' && gv.gruppen.filter(g=>g.art==='station').map(g=>g.s).join('')==='7' && ['Kochtopf als Kessel','Kochlöffel','Seifenblasen','Goldtaler aus Schokolade','Decke oder Laub über dem Schatz'].every(x=>gv.noetig.includes(x)) && !gv.noetig.includes('6 bunte Zutaten') && !gv.noetig.includes('Straßenkreide'),
    'Mischung (nur Station 7 kaufen): nur Station 7 in der Packliste, Kochtopf und Kochlöffel gehen mit, kein Zutaten-Set');
  const gm=zeig({material:'gemischt', materialJe:{0:'digital',1:'kauf',2:'digital',3:'kauf',4:'digital',5:'digital',6:'digital'}}, 'a');
  ok(gm.kauf.join(',')==='u1,u2' && gm.gruppen.filter(g=>g.art==='station').map(g=>g.s).join('')==='24' && gm.zeilen.includes('Zutat 2 (blau) hinter den zweiten Strich') && gm.zeilen.includes('Zutat 4 (rot) verstecken') && !gm.zeilen.some(x=>/Zutat [1356]/.test(x)) && gm.noetig.includes('Kochtopf als Kessel') && !gm.noetig.includes('Seifenblasen') && !gm.noetig.includes('Decke oder Laub über dem Schatz'),
    'Mischung (Station 2 und 4 kaufen): Set einmal, in die Packliste kommen nur die Farben dieser Stationen');
  const wege=Party.materialWege({thema:'ritter', kinder:10, ort:'draussen', vorausgeher:true, einkauf:{}}, JSON.parse(lies('app/themen/ritter/tour.json')));
  ok(wege.find(x=>x.id==='kauf').preis==='ab 52 €' && wege.find(x=>x.id==='digital').preis==='0 €' && wege.find(x=>x.id==='gemischt').preis==='0 bis 52 €', 'Material-Weg: Preise der drei Karten aus den Preisen der Artikel ('+wege.map(x=>x.preis).join(' · ')+')');
  const wegeC=Party.materialWege({thema:'ritter', kinder:10, ort:'drinnen', vorausgeher:true, einkauf:{}}, JSON.parse(lies('app/themen/ritter/tour.json')));
  ok(wegeC.find(x=>x.id==='kauf').preis==='ab 48 €' && wegeC.find(x=>x.id==='gemischt').preis==='0 bis 48 €', 'Material-Weg drinnen: ohne Straßenkreide (UNICORN-269) ('+wegeC.map(x=>x.preis).join(' · ')+')');
}

// 1d. Wortliste in CLAUDE.md kennt das Zauberbuch
ok(/Tablet \(in der Geschichte: [^)]*Zauberbuch[,)]/.test(lies('CLAUDE.md')), 'Wortliste: Tablet, in der Geschichte auch Zauberbuch');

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
  const PLAN={format:1,thema:'ritter',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:PUNKTE};
  const FREMD=/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|Knochenfeld/;
  const FALSCH=/\b(der|die|den|Der|Die) Zauberbuch\b/;

  // 2. Planer
  let p=await neu();
  await p.goto(B+'planer.html?thema=ritter'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Dodo|Drache/.test(pt) && !FREMD.test(pt), 'Planer zeigt die Drachen-Schatzsuche, nichts aus anderen Themen');

  // 3. Party
  await p.evaluate(pl=>localStorage.setItem('sj.plan.ritter', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=ritter'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  await p.locator('[data-womit="tablet"]').click();   // „Auf Papier“ ist vorausgewählt (UNICORN-486), hier geht es um die Dinge fürs Tablet
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.ritter')||'null'));
  ok(party && party.thema==='ritter' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  const pat=await p.evaluate(()=>document.body.innerText);
  // Die Kopf-Karte der Party nimmt ihren Satz aus dem Thema (UNICORN-280).
  ok(!FREMD.test(pat) && !/\bB[oö]gen\b/.test(pat) && !FALSCH.test(pat) && pat.includes('Der Kessel ist noch leer!'), 'Party-Übersicht: eigener Satz zum Fortschritt, nichts aus anderen Themen, kein Regenbogen, „Zauberbuch“ mit richtigem Artikel');
  await p.goto(B+'party.html?thema=ritter#s-bestellen'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const mt=await p.evaluate(()=>document.body.innerText);
  ok(/Ritter-Sticker/.test(mt) && /Goldtaler/.test(mt), 'Party, Material besorgen: Ritter-Material');

  // 4. Startklar und Druck
  await p.goto(B+'bereit.html?thema=ritter'); await p.waitForTimeout(1500);
  const bt=await p.evaluate(()=>document.body.innerText);
  ok(!/lässt sich nicht laden/.test(bt) && !FREMD.test(bt) && !FALSCH.test(bt), 'Startklar lädt das Thema, „Zauberbuch“ mit richtigem Artikel');
  await p.goto(B+'druck.html?thema=ritter'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Dodo/.test(dt) && /Ritter-Runde/.test(dt) && !FREMD.test(dt), 'Druck: Einladung und Urkunde mit Dodo');
  await p.context().close();

  // 5. Generalprobe und Tour bis „zu Hause“, echt und digital
  async function tour_(variante, probe, material){
    const q=await neu();
    // Mithören (wie tests/dino.test.cjs): Was geht an die Computerstimme, wie oft spielt eine Aufnahme?
    await q.addInitScript(()=>{ window.PC=[]; window.TON=0;
      try{ SpeechSynthesis.prototype.speak=function(u){ if((u.text||'').trim()) window.PC.push(u.text); setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){}
      const spiel=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ window.TON++; return spiel.apply(this, arguments); }; });
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v,mat])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.ritter', JSON.stringify(pl));
      if(mat) localStorage.setItem('sj.party.ritter', JSON.stringify({thema:'ritter', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat})); }, [PLAN, variante, material||'']);
    await q.goto(B+'spiel.html?thema=ritter'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const imGeraet=()=>q.evaluate(sp=>new Promise(f=>{ const rq=indexedDB.open(sp,1); rq.onsuccess=()=>{ try{ const g=rq.result.transaction('clips').objectStore('clips').getAllKeys(); g.onsuccess=()=>{ rq.result.close(); f(g.result.length); }; }catch(e){ f(0); } }; rq.onerror=()=>f(0); }), tour.speicher);
    let geladen=0; for(let n=0; n<30 && geladen<Object.keys(paket).length; n++){ geladen=await imGeraet(); if(geladen<Object.keys(paket).length) await q.waitForTimeout(400); }
    const s0=await q.evaluate(()=>({titel:document.title, fig:document.querySelector('#funkel3d canvas.figur-bild') ? document.querySelector('script[data-funkel3d]').src : '', knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText}));
    const stationen=new Set(), worte=new Set(), bilderLeer=[], texte=[]; let phase='', zuHause=false;
    for(let g=0; g<170; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) bilderLeer.push(s.i+'.'+s.st); }
      const sicht=await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' \n '); });
      texte.push(sicht);
      (sicht.match(/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|\b(der|die|den) Zauberbuch\b/g)||[]).forEach(x=>worte.add(x));
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const sichtbar=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await sichtbar('#btn-pop')){ await q.click('#btn-pop'); }
      else if(s.ph==='seek'){ await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); }); }
      else if(await sichtbar('#btn-main')){ await q.click('#btn-main'); }
      else if(await sichtbar('#choices .choice:not(.falsch)')){ await q.locator('#choices .choice:not(.falsch)').first().click(); }   // Station 3: der Reihe nach antippen (UNICORN-285)
      else if(s.ph==='scene'){ await q.waitForTimeout(700); continue; }   // Rupert zeigt gerade die Zutat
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
    ok(r.s0.titel==='Dodos Zauberbuch' && /dodo\.js$/.test(r.s0.fig), name+': Zauberbuch mit Namen und Figur von Dodo');
    ok(r.s0.knopf==='Zauberbuch aufwecken' && r.s0.text.includes('Das Zauberbuch schläft'), name+': „Zauberbuch aufwecken“ und „Das Zauberbuch schläft“ ('+r.s0.knopf+')');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(r.geladen===Object.keys(paket).length && r.ton.an>=7 && !r.ton.pc.length, name+': alle Aufnahmen im Gerät, Dodo spricht nie mit der Computerstimme ('+r.geladen+' geladen, '+r.ton.an+' mal Ton'+(r.ton.pc.length?', Computer: '+r.ton.pc.slice(0,3).join(' | '):'')+')');
    ok(!r.bilderLeer.length, name+': jede Station zeigt ein Bild'+(r.bilderLeer.length?' (fehlt: '+r.bilderLeer.join(', ')+')':''));
    ok(!r.worte.length, name+': nichts aus anderen Themen, kein falscher Artikel vor „Zauberbuch“'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
    if(mat==='digital'){
      ok(/fliegt Zutat 2 in den Kessel im Zauberbuch/.test(r.text) && !/Kreide|Kochlöffel|Sticker|Handtuch|Goldtaler/.test(r.text.replace(/Draußen[^\n]*|Drinnen[^\n]*/g,'')), name+': Aufgaben ohne Utensil, die Zutaten fliegen in den Kessel im Zauberbuch');
      ok(/mit jedem Tipp platzt eine/.test(r.text) && /halten die Hände davor/.test(r.text), name+': am Ende Seifenblasen zum Tippen und Dodos Feuer im Zauberbuch');
    } else {
      ok(/\bliegt Zutat 2/.test(r.text) && (v==='c' ? /blaue Handtuch/.test(r.text) : /Kreide-Strichen/.test(r.text)) && /mit dem Kochlöffel/.test(r.text), name+': Aufgaben mit den echten Dingen');
    }
  }

  // 6. Texte für Erwachsene im Spiel („Einrichten“) nennen das Zauberbuch
  {
    const q=await neu();
    await q.goto(B+'spiel.html?thema=ritter'); await q.waitForFunction(()=>window.__BILDER, null, {timeout:8000}); await q.waitForTimeout(400);
    const t=await q.evaluate(()=>({kamera:document.querySelector('label[for=kamera-an]').textContent, nom:[...document.querySelectorAll('[data-t=geraetNom]')].map(e=>e.textContent)}));
    ok(t.nom.length>=4 && t.nom.every(x=>x==='das Zauberbuch'), 'Einrichten: überall „das Zauberbuch“ ('+[...new Set(t.nom)].join(', ')+')');
    ok(t.kamera.includes('das Zauberbuch zeigt nur'), 'Einrichten: Kamera-Zauber nennt das Zauberbuch');
    await q.context().close();
  }

  // 7. Schluss der Fassung „digital“ (UNICORN-274): Dodos Feuer im Gerät antippen, danach die Urkunde. Gleiche Bausteine wie bei Einhorn und Piraten.
  {
    const tour=JSON.parse(lies('app/themen/ritter/tour.json')), DS=tour.material.digital.spiel, U=DS.urkunde||{}, BU=DS.bunt||{};
    ok(BU.pic==='lagerfeuer' && BU.teile===5 && U.text && U.fuer.length<=17 && /Dodo/.test(U.text) && !(tour.spiel||{}).bunt && !(tour.spiel||{}).urkunde && !(tour.material.kauf.spiel||{}).urkunde && /Urkunde/.test(DS.endeTun) && /Zauberbuch/.test(DS.endeTun),
      'Schluss digital: Dodos Feuer mit 5 Tipps und Urkunde „'+(U.fuer||'')+'“, nur in „digital“');
    const q=await neu(); await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await q.goto(B+'recht.js');
    await q.evaluate(([pl, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.ritter', JSON.stringify(pl));
      localStorage.setItem('sj.party.ritter', JSON.stringify({thema:'ritter', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:'digital'}));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', idx:6, phase:'scene', step:4})); }, [PLAN, tour.speicher]);
    await q.goto(B+'spiel.html?thema=ritter'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(1200);
    const knopf=()=>q.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
    const titel=()=>q.evaluate(()=>document.getElementById('scene-title').textContent);
    const bild=()=>q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.lagerfeuer'); if(!s) return null; const m=document.getElementById('mirror').getBoundingClientRect(), R=m.width/2;
      const drin=[...s.querySelectorAll('.funke, .main')].every(e=>{ const r=e.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)<=R; });
      return {teile:s.querySelectorAll('.funke').length, fertig:s.classList.contains('gross'), name:s.getAttribute('aria-label'), drin}; });
    ok(await knopf()==='Das Feuer brennt!', 'Station 7 digital, letzter Schritt: Knopf „Das Feuer brennt!“ ('+await knopf()+')');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(600);
    let k=await bild();
    ok(await q.evaluate(()=>__zs.state().phase)==='end' && !!k && k.teile===0 && !k.fertig && k.drin && await titel()===BU.titel && await knopf()===BU.go, 'Danach: „'+BU.titel+'“, Knopf „'+BU.go+'“, noch nichts getippt '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250);
    k=await bild();
    ok(!!k && k.teile===1 && !k.fertig && /1 von 5/.test(k.name), 'Ein Tipp auf das Gerät: das Feuer wird größer, ein Funke fliegt auf');
    for(let i=0;i<4;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await bild();
    ok(!!k && k.teile===5 && k.fertig && k.drin && await knopf()==='Heimweg starten' && !(await q.evaluate(()=>__zs.spiegel().urkunde)), 'Nach fünf Tipps: fünf Funken, das Feuer ist groß, alles liegt im Gerät, Knopf „Heimweg starten“ '+JSON.stringify(k));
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
    ok(!!ab && ab.text.indexOf(U.fuer)>=0 && ab.text.indexOf(U.text)>=0 && /Dodo/.test(ab.text) && /Urkunde gemeinsam ansehen/.test(ab.alles) && !FREMD.test(ab.alles), 'Schluss-Seite: Urkunde mit Satz und Namen der Hauptfigur, „Urkunde gemeinsam ansehen“, kein Wort aus einem anderen Thema'+(ab ? '' : ' · keine Urkunde'));
    ok(!!ab && ab.links>=0 && ab.rechts<=ab.breit && !ab.quer && ab.schrift>=14 && !ab.ueber && ab.unten<=ab.hoch, 'Schluss-Seite passt bei 393 × 852 px auf einen Bildschirm, nichts überlappt, Schrift mindestens 14 px '+JSON.stringify(ab && {u:ab.unten, h:ab.hoch, s:ab.schrift, ue:ab.ueber}));
    await q.context().close();
    // „Alles kaufen“ bleibt beim echten Schatz: kein Bild zum Antippen, keine Urkunde im Gerät.
    const e=await neu(); await e.goto(B+'recht.js');
    await e.evaluate(([pl, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.ritter', JSON.stringify(pl));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', idx:6, phase:'end', step:0})); }, [PLAN, tour.speicher]);
    await e.goto(B+'spiel.html?thema=ritter'); await e.waitForSelector('#scene-say', {state:'attached'}); await e.waitForTimeout(2600);
    ok(await e.evaluate(()=>{ const s=__zs.spiegel(); return !s.bunt && !s.urkunde && !document.querySelector('#mirror-pic svg.lagerfeuer, #mirror-pic svg.urk-bild') && document.getElementById('btn-main').textContent==='Heimweg starten'; }), 'Ohne „digital“: Schluss wie bisher, kein Bild zum Antippen, keine Urkunde im Gerät');
    await e.context().close();
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  // 8. Station 3 „Ruperts Rezept“ als Wahl mit Merken (UNICORN-285, Muster: tests/piraten.test.cjs Abschnitt 6, tests/dino.test.cjs Abschnitt 8)
  {
    const s3=tour.stationen[2];
    ok(s3.kind==='wahl' && /nur ganz kurz\. Dann klappt er das Buch zu!/.test(s3.say) && s3.merken && s3.merken.sekunden===3 && !s3.merken.malen && s3.merken.decke==='buchzu' && s3.optionen.filter(o=>o.ja).map(o=>o.id).join()==='sternkruemel' && !s3.task,
      'Station 3: Satz aus der Skizze, 3 Sekunden merken, dann das zugeklappte Buch, richtig ist der Sternen-Krümel');
    ok(s3.digital.after && s3.digital.go==='Alle sind Sterne!' && /fliegt in den Kessel im Zauberbuch/.test(s3.digital.dann) && !/steckt/.test(s3.digital.dann+s3.digital.after) && /Gefunden!/.test(tour.varianten.c.st['2'].dann),
      'Station 3: „digital“ ohne Versteck (alle stehen wie ein Stern), drinnen steckt die Zutat an der Tür');
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(pl=>{ localStorage.clear(); localStorage.setItem('sj.plan.ritter', JSON.stringify(pl)); }, PLAN);
    await q.goto(B+'spiel.html?thema=ritter&probe=1'); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const lage=()=>q.evaluate(()=>{ const s=__zs.state(), mp=document.getElementById('mirror-pic'), ch=document.getElementById('choices'), sa=mp.querySelector('.spur-nebel svg');
      return {ph:s.phase, idx:s.idx, step:s.step, spur:s.spur||'', nebel:mp.classList.contains('nebel'), rezept:!!mp.querySelector(':scope > svg[aria-label^="Ruperts Rezeptbuch, aufgeschlagen"]'),
        zu:!!sa && sa.getAttribute('aria-label')==='Ruperts Rezeptbuch, zugeklappt' && +getComputedStyle(sa.parentNode).opacity>0.9 && +getComputedStyle(sa).opacity>0.9 && sa.getBoundingClientRect().width>=mp.getBoundingClientRect().width-2,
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
    ok(l.idx===2 && l.main==='Rezept zeigen' && l.nebel && l.zu && !l.wahl.length, 'Station 3: erst ist das Rezeptbuch zu, Knopf „Rezept zeigen“ '+JSON.stringify({m:l.main,n:l.nebel,z:l.zu}));
    await q.click('#btn-main'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && !l.nebel && l.rezept, 'Station 3: das offene Buch zeigt die Zutat');
    await q.waitForTimeout(3300); await q.waitForTimeout(1500); l=await lage();
    ok(l.spur==='wahl' && l.nebel && l.zu && l.wahl.join(',')==='mondkruemel,sternkruemel,sonnenkruemel' && l.nochmal==='Noch mal zeigen', 'Station 3: nach 3 Sekunden klappt das Buch zu, drei Krümel zum Antippen und „Noch mal zeigen“ '+JSON.stringify({s:l.spur,z:l.zu,w:l.wahl}));
    ok(l.namen==='Mond-Krümel|Sternen-Krümel|Sonnen-Krümel' && l.klein>=44 && !l.quer, 'Station 3: die drei Krümel mit Namen, jeder mindestens 44 px groß, nichts ragt über den Rand ('+Math.round(l.klein)+' px)');
    ok(!/Nebel|Spur|undefined/.test(l.text) && !FREMD.test(l.text) && !FALSCH.test(l.text), 'Station 3: kein Wort „Nebel“ oder „Spur“, nichts aus einem anderen Thema');
    await q.click('#choices .choice[data-id="sonnenkruemel"]'); await q.waitForTimeout(200); l=await lage();
    ok(l.step===0 && /unserer hatte Zacken/.test(l.say), 'Station 3: falscher Krümel, Dodo sagt etwas dazu');
    await q.click('#choices [data-spur-nochmal]'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && l.rezept && !l.nebel, 'Station 3: „Noch mal zeigen“ schlägt das Buch wieder auf');
    await q.waitForTimeout(3300); l=await lage();
    ok(l.spur==='wahl' && l.wahl.length===3, 'Station 3: danach wieder die Wahl');
    await q.click('#choices .choice[data-id="sternkruemel"]'); await q.waitForTimeout(300); l=await lage();
    ok(l.step===1 && l.main==='Gefunden!' && /Der mit den Zacken/.test(l.say) && /steckt Zutat 3 \(lila\)/.test(l.text), 'Station 3: richtig, weiter mit „Gefunden!“, Zutat 3 steckt am Baum oder Zaun');
    await q.click('#btn-main'); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>{ const s=__zs.state(); return s.idx===3 && s.phase==='seek'; }), 'Station 3: „Gefunden!“ führt weiter zu Station 4');
    await q.context().close();
  }

  // 9. Station 4 und 7 in „digital“ (UNICORN-285): Rotes fangen, Trank bunt tippen, Seifenblasen wegtippen
  {
    const d4=tour.stationen[3].digital, d7=tour.stationen[6].digital.steps;
    ok(tour.stationen[3].kind==='plain' && d4.fangen && d4.fangen.farbe==='rot' && d4.fangen.go==='Gefunden' && !tour.stationen[3].fangen && /ohne loszulaufen/.test(d4.task) && /das geht immer/.test(d4.task),
      'Station 4: Rotes fangen steht nur in „digital“, weiter ohne Loslaufen (Vorgabe Strategist), der Knopf geht immer');
    ok(d7[0].tippen && d7[0].tippen.pic==='trank' && d7[0].tippen.teile===6 && d7[0].tippen.teil===false && d7[1].tippen && d7[1].tippen.pic==='blasenweg' && d7[1].tippen.teil===false && tour.stationen[6].steps.every(x=>!x.tippen),
      'Station 7: Trank und Seifenblasen zum Tippen stehen nur in „digital“ und zählen nicht als siebte Zutat (das ist das Lachen)');
    const auf=async (mat, zustand, kamera)=>{ const q=await neu(kamera ? {permissions:['camera']} : {}); await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
      await q.goto(B+'recht.js');
      await q.evaluate(([pl, sp, mat, zu])=>{ localStorage.clear(); localStorage.setItem('sj.plan.ritter', JSON.stringify(pl));
        if(mat) localStorage.setItem('sj.party.ritter', JSON.stringify({thema:'ritter', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat}));
        localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zu))); }, [PLAN, tour.speicher, mat, zustand]);
      await q.goto(B+'spiel.html?thema=ritter'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(1000); return q; };
    const knopf=q=>q.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
    const bildName=q=>q.evaluate(()=>(document.querySelector('#mirror-pic > svg')||{getAttribute:()=>''}).getAttribute('aria-label'));
    for(const [mat, soll] of [['', /^Goldtaler/], ['kauf', /^Goldtaler/], ['gemischt', /Kessel|Zutaten/], ['digital', /^Dodos Feuer/]]){
      const e=await auf(mat, {idx:6, phase:'end'}), n=await bildName(e); ok(soll.test(n), 'Schluss „'+(mat||'ohne Material-Weg')+'“: Schatz nur, wenn es einen echten gibt ('+n+')'); await e.close(); }
    let q=await auf('digital', {idx:3, phase:'scene'});
    ok(await q.evaluate(()=>__zs.spiegel().fangen) && await knopf(q)==='Gefunden' && /Rotes/.test(await bildName(q)), 'Station 4 digital: Rotes fangen läuft, ohne Kamera steht das Bild da, Knopf „Gefunden“ von Anfang an ('+await bildName(q)+')');
    ok(/hält das Zauberbuch davor/.test(await q.evaluate(()=>document.body.innerText)), 'Station 4 digital: Aufgabe „Zauberbuch davorhalten“');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>{ const s=__zs.state(); return s.idx===4 && s.phase==='seek'; }), 'Station 4 digital: „Gefunden“ führt ohne Fang weiter zu Station 5');
    await q.context().close();
    q=await auf('', {idx:3, phase:'scene'});
    ok(!(await q.evaluate(()=>__zs.spiegel().fangen)) && await knopf(q)==='Gefunden', 'Station 4 echt: kein Fangen im Zauberbuch');
    await q.context().close();
    q=await auf('digital', {idx:6, phase:'scene', step:0});
    const bild=kl=>q.evaluate(kl=>{ const s=document.querySelector('#mirror-pic svg.'+kl); if(!s) return null; const m=document.getElementById('mirror').getBoundingClientRect(), R=m.width/2;
      const drin=[...s.querySelectorAll('.trank-ring, .blase, .main')].every(e=>{ const r=e.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)<=R; });
      return {ringe:s.querySelectorAll('.trank-ring').length, blasen:s.querySelectorAll('.blase').length, bunt:s.classList.contains('bunt'), leer:s.classList.contains('leer'), name:s.getAttribute('aria-label'), drin}; }, kl);
    let k=await bild('trank');
    ok(!!k && k.ringe===0 && !k.bunt && await knopf(q)==='Umrühren' && await q.evaluate(()=>__zs.spiegel().tippen), 'Station 7 digital: der Trank ist noch grau, Knopf „Umrühren“ '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250); k=await bild('trank');
    ok(!!k && k.ringe===1 && /1 von 6/.test(k.name), 'Ein Tipp auf das Zauberbuch: der Trank bekommt die erste Farbe');
    await q.reload(); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(700); k=await bild('trank');
    ok(!!k && k.ringe===1, 'Nach Neuladen ist die Farbe noch im Trank');
    for(let i=0;i<5;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await bild('trank');
    ok(!!k && k.ringe===6 && k.bunt && k.drin && await knopf(q)==='Fertig gerührt' && await q.evaluate(()=>!__zs.boegen().sieben), 'Nach sechs Tipps ist der Trank ganz bunt, Knopf „Fertig gerührt“, die siebte Zutat fehlt noch '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300); k=await bild('blasenweg');
    ok(!!k && k.blasen===6 && !k.leer && k.drin && await knopf(q)==='Blase fangen', 'Schritt „Dodo trinkt“: sechs Seifenblasen im Zauberbuch, Knopf „Blase fangen“ '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250); k=await bild('blasenweg');
    ok(!!k && k.blasen===5 && /noch 5 von 6/.test(k.name), 'Ein Tipp: eine Seifenblase platzt');
    for(let i=0;i<5;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await bild('blasenweg');
    ok(!!k && k.blasen===0 && k.leer && await knopf(q)==='Alle Blasen gefangen' && await q.evaluate(()=>!__zs.boegen().sieben), 'Nach sechs Tipps sind alle Blasen weg, Knopf „Alle Blasen gefangen“ '+JSON.stringify(k));
    const t=await q.evaluate(()=>document.body.innerText);
    ok(!/undefined/.test(t) && !FREMD.test(t) && !FALSCH.test(t), 'Station 7 digital: kein „undefined“, kein Wort aus einem anderen Thema');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>__zs.state().step)===2 && /letzte Seite/.test(await q.evaluate(()=>document.body.innerText)), 'Danach geht es weiter mit „Die letzte Seite“');
    await q.context().close();
    q=await auf('', {idx:6, phase:'scene', step:0});
    ok(!(await q.evaluate(()=>__zs.spiegel().tippen)) && await knopf(q)==='Fertig gerührt' && /Kessel/.test(await bildName(q)), 'Station 7 echt: kein Tippen, gerührt wird mit dem Kochlöffel');
    await q.context().close();
  }

  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
