// Trailer je Schatzsuche (UNICORN-357, HPM-2 A10): Text der Tafeln aus den Daten, für alle Schatzsuchen dieselben sechs (UNICORN-491).
// Zahlen und Namen der Wege kommen aus app/steckbrief.js, app/party.js (materialWege), tour.json und app/themen/index.json.
// daten4(thema): der Trailer im Katalog, Fassung 4 (UNICORN-507). Sätze, Schnitt und Ruf der Figur stehen in stimmen/trailer/fassung4/<thema>.json.
// daten3('einhorn','b'): die ruhige Fassung 3 mit Druckmappe, nirgends verlinkt (UNICORN-416), Drehbuch in stimmen/trailer/fassung3/einhorn.json.
// Aufruf: node stimmen/trailer-daten.cjs einhorn   (gibt die Tafeln als JSON aus, kostet nichts)
// tests/trailer.test.cjs vergleicht app/themen/<thema>/trailer-3a.json (beim Bau geschrieben) mit dieser Rechnung.
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const S=require(W('app/steckbrief.js'));

function party(){
  const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
  vm.runInNewContext(R('app/party.js'), box); return box.Party;
}
// Fassung 3 (UNICORN-415, HPM-16): Planung Schritt für Schritt, je Weg Zeit und Kosten, Partytag, in Fassung B die Druckmappe.
// Drehbuch in stimmen/trailer/fassung3/<thema>.json: Sätze, Aufnahme, Zeiten, Texte des Themas und welche Tafeln je Fassung („fassungen“).
// Zahlen nur aus den Daten: Zeit je Weg aus dem Steckbrief (Party.wegZahlen), Material als grobe Spanne wie im Steckbrief (HPM-2 A8, A10, F6),
// Schritte und Uhrzeiten des Partytags aus Party.aufgaben. Für Piraten, Dino und Ritter braucht es nur ein neues Drehbuch und eine Aufnahme.
const ART3={geschichte:'Geschichte', ziel:'Ziel', geraet:'So läuft es', ort:'Wo?', material:'Womit?', papier:'Ohne Tablet', vorher:'Vorher', partytag:'Am Partytag', druckmappe:'Druckmappe', start:'Start'};
const TAGE=[[-14,'2 Wochen vorher'], [-7,'1 Woche vorher'], [-1,'Am Tag davor'], [0,'Partytag']];
const grobEuro=x=>!x ? '0 €' : 'rund '+Math.ceil(x/10)*10+' €';
const minTxt=m=>(m[0]===m[1] ? m[0] : m[0]+' bis '+m[1])+' Min.';
function buch3(thema){ return J('stimmen/trailer/fassung3/'+thema+'.json'); }
function buch4(thema){ return J('stimmen/trailer/fassung4/'+thema+'.json'); }
function grund(thema){   // gemeinsamer Unterbau: Eintrag im Katalog, tour.json, Steckbrief
  const Party=party(), eintrag=J('app/themen/index.json').themen.find(t=>t.id===thema);
  if(!eintrag) throw new Error('Thema „'+thema+'“ fehlt in app/themen/index.json');
  const tour=J('app/themen/'+thema+'/tour.json'); return {Party, eintrag, tour, sb:S.schatzsuche(Party, tour, eintrag)};
}

// Fassung 4 (UNICORN-507, Felix 28.12.: „catchier, etwas schneller, mehr salesy“): dieselben sechs Tafeln, jede aus mehreren schnellen Bildern.
// „Mit Tablet“ und „Ohne Tablet“ heißen wie auf Startseite und Landingpages (UNICORN-506).
function daten4(thema){
  const {Party, eintrag, tour, sb}=grund(thema), buch=buch4(thema), T=buch.texte, a=sb.aufwand;
  if(!a.papier) throw new Error(thema+': Der Trailer zeigt „Auf Papier“, das gibt es hier noch nicht');
  const tafel={
    geschichte:{ruf:T.ruf, fehlt:T.fehlt, frage:T.frage, antwort:T.antwort},
    ziel:{frage:'Der Schatz?', kopf:'Das ist der Schatz', text:T.ziel, klein:T.weg, zahl:sb.dauer.stationen, einheit:'Stationen'},
    geraet:{marke:'Mit Tablet', kopf:'Das Tablet wird '+Party.zumGeraet(tour), worte:['erzählt','führt','ihr feiert mit!'], chips:[sb.zeilen.fuer.split(',')[0], 'etwa '+sb.dauer.minuten+' Minuten']},
    ort:{text:'Adresse eintippen …', ausruf:'Zack!', kopf:'Eure Straße wird zur Schatzkarte', chips:['etwa '+a.planenMin+' Min. planen']},
    papier:{marke:'Ohne Tablet', kopf:'Von Station zu Station', text:'Ihr lest vor!', worte:['Ausdrucken','Verstecken','Losgehen!'], frage:'Material?', chips:['Material 0 €', a.papier.vorbereiten[0]+' Min. vorbereiten', a.ablaufenMin+' Min. ablaufen und verstecken']},
    start:{preis:sb.kosten.app+' · ohne Konto ausprobieren', knopf:buch.hauptknopf, adresse:'schatzweg.de'},
  };
  const tafeln=buch.saetze.map((s, i)=>Object.assign({nr:i+1, art:s.id, name:ART3[s.id], sagt:s.text}, tafel[s.id]));
  return {thema, fassung:'a', titel:eintrag.titel, held:eintrag.held, stimme:buch.stimme, steckbrief:sb.zeilen, aufwand:a, kosten:sb.kosten, tafeln};
}

function daten3(thema, fassung){
  const {Party, eintrag, tour, sb}=grund(thema), buch=buch3(thema), T=buch.texte||{};
  const liste=(buch.fassungen||{})[fassung]; if(!liste) throw new Error('Fassung „'+fassung+'“ fehlt im Drehbuch');
  const a=sb.aufwand, k=sb.kosten, kinder=k.kinder;
  const satz=id=>{ const i=buch.saetze.findIndex(x=>x.id===id); if(i<0) throw new Error('Satz „'+id+'“ fehlt'); const x=buch.saetze[i], n=x.aufnahme; return {text:x.text, zeit:n ? n.zeit.concat(n.datei) : buch.zeiten[i]}; };   // „aufnahme“: Satz einzeln neu aufgenommen (UNICORN-415, 26.12.)
  const P=o=>({thema, ort:o, kinder, datum:'2027-06-12', uhrzeit:'15:00', erledigt:{}, einkauf:{}});
  // Zeit je Weg: der höhere Wert von drinnen und draußen, wie im Steckbrief; „Auf Papier“ mit derselben Rechnung (Party.wegZahlen)
  const papierTour=Object.assign({}, tour, {__papier:!!eintrag.papier});
  const zeit={}; ['drinnen','draussen'].forEach(o=>{ const z=Party.wegZahlen(P(o), papierTour); Object.keys(z).forEach(w=>{ const m=z[w].min; zeit[w]=zeit[w] ? [Math.max(zeit[w][0], m[0]), Math.max(zeit[w][1], m[1])] : m.slice(); }); });
  const wege=Party.materialWege(P('draussen'), tour).map(w=>({id:w.id, name:w.name, kurz:w.kurz, preis:grobEuro(k.material[w.id]), zeit:minTxt(zeit[w.id]),
    dazu:w.id==='selbst' ? 'Drucker und Bastelsachen von zu Hause' : ''}));
  wege.forEach(w=>{ if(w.id==='gemischt' && k.material.gemischt) w.preis='0 bis '+grobEuro(k.material.gemischt); });
  const preisWort=String(eintrag.preis||''), kosten=preisWort==='Kostenlos' ? 'Die Tour in der App: kostenlos.' : 'Die Tour in der App: vorerst kostenlos, später mit Preis.';
  // Zeitleiste aus den Schritten des Plans (Weg „Alles kaufen“, draußen: alle Schritte), Minuten wie im Plan
  const plan=Party.aufgaben(Object.assign(P('draussen'), {material:'kauf'}), tour, null), spalten=TAGE.map(([tag, name])=>({name, schritte:[]}));
  plan.forEach(s=>{ const i=TAGE.findIndex(x=>x[0]===s.tag); if(i<0) return;
    if(s.id!=='partytag'){ spalten[i].schritte.push(s.titel+(s.min ? ' · '+minTxt(s.min) : '')); return; }
    (s.teile||[]).forEach(x=>{ if(x.vortag && x.min) spalten[2].schritte.push(x.titel+' · '+minTxt(x.min)); });
    spalten[3].schritte.push('Stationen aufbauen'); });
  // Partytag: Minuten vor dem Tourstart aus den Teilschritten des Plans (draußen; drinnen liegt alles schon am Vortag bereit)
  const vorStart=(weg, vg, id)=>{ const p=Object.assign(P('draussen'), {material:weg, vorausgeher:vg}), t=Party.aufgaben(p, tour, null).find(s=>s.id==='partytag'), vs=Party.tourVersatz(p), x=(t.teile||[]).find(y=>y.id===id); return x ? vs-x.minuten : 0; };
  const tafel={
    geschichte:()=>({titel:buch.titel, text:T.geschichte}),
    ziel:()=>({kopf:'Das ist der Schatz', text:T.ziel, klein:T.weg, chips:[sb.dauer.stationen+' Stationen']}),   // der Schatz groß, der Weg dahin klein (UNICORN-496)
    geraet:()=>({text:'Das Tablet wird '+Party.zumGeraet(tour), chips:[sb.zeilen.fuer.split(',')[0], 'etwa '+sb.dauer.minuten+' Minuten'], klein:T.geraet}),
    ort:()=>({kopf:'Zuerst der Ort', karten:[{name:'Draußen', kurz:'Die App legt eine Route durch eure Straße.'}, {name:'Drinnen', kurz:'Ihr spielt in euren Räumen.'}],
      text:'So plant ihr', chips:['etwa '+a.planenMin+' Min. planen']}),
    material:()=>({kopf:'Dann das Material', gruppen:[{name:'Mit Tablet', wege}], text:'Nur Material, ohne Versand.', klein:kosten+' Für '+kinder+' Kinder.'}),
    papier:()=>eintrag.papier ? {kopf:'Ohne Tablet', gruppen:[{name:'Ohne Tablet', wege:[{id:'papier', name:'Auf Papier', kurz:T.papierGleich||'Alles ausdrucken, ohne Tablet spielen.', preis:'0 €', zeit:zeit.papier ? minTxt(zeit.papier) : '', dazu:'Drucker von zu Hause'}]}],
      text:'Blätter ausdrucken und selbst vorlesen', klein:T.papierOhne||''} : null,
    vorher:()=>({kopf:'Vorher', spalten, summe:'Vorbereiten insgesamt', text:'Kleine Schritte über zwei Wochen', jeWeg:wege.map(w=>({name:w.name, zeit:w.zeit})).concat(eintrag.papier && zeit.papier ? [{name:'Auf Papier', zeit:minTxt(zeit.papier)}] : []),
      klein:'Minuten für '+kinder+' Kinder. Basteln nur bei „Alles selbst machen“.'}),
    partytag:()=>({kopf:'Am Partytag', reihen:[
        {zahl:'0 Min.', was:'Ganz digital: nichts aufbauen'},
        {zahl:a.ablaufenMin+' Min.', was:'ablaufen und alles verstecken'},
        {zahl:vorStart('kauf', true, 'vorausgeher')+' Min.', was:'vor der Tour startet der Vorausgeher'}].filter(Boolean),
      text:'Aufbauen nur, wo etwas zum Anfassen ist', klein:'Drinnen legt ihr alles schon am Vortag bereit.'}),
    druckmappe:post=>({kopf:'Neu: die Druckmappe', wegkarte:true, text:'Alle Blätter fertig gesetzt, dazu Wegkarten von Station zu Station', klein:post ? 'Auch als Druckmappe per Post' : ''}),
    start:()=>({preis:k.app+' · ohne Konto ausprobieren', knopf:buch.hauptknopf, adresse:'schatzweg.de'}),
  };
  const tafeln=[];
  liste.forEach(e=>{ const ids=[].concat(e), art=ids[0], t=tafel[art](ids.includes('post')); if(!t) return;
    const s=ids.map(satz); tafeln.push(Object.assign({nr:tafeln.length+1, art, name:ART3[art], sagt:s.map(x=>x.text).join(' '), zeiten:s.map(x=>x.zeit)}, t)); });
  return {thema, fassung, titel:eintrag.titel, held:eintrag.held, figur:buch.figur, stimme:buch.stimme, bilder:buch.bilder, schmuck:tour.schmuck, steckbrief:sb.zeilen, aufwand:a, kosten:k, tafeln};
}

// Zeiten für Bühne und Ton: jede Phrase beginnt auf ihrem Schlag („anker“ = erste laute Silbe, sitzt 20 ms nach dem Schlag). Musik: 128 Schläge je Minute.
function zeiten4(thema){ return zeitenAus(buch4(thema), thema); }
function zeitenAus(B, thema){   // auch für die Erklärvideos (stimmen/erklaer-daten.cjs)
  const M=B.musik, s=60/128/M.schneller, r=(x,n)=>+x.toFixed(n);
  const phrasen=B.phrasen.map(x=>{ const ab=Math.max(0, x.von-0.012), start=x.schlag*s, ein=Math.max(0, start-(x.anker+x.von-ab)/x.tempo+0.02), z=q=>r(ein+(q-0.05-ab)/x.tempo, 3);   // Wortzeiten von ElevenLabs liegen rund 50 ms zu spät (am Spektrogramm gemessen)
    return {k:x.k, tafel:x.tafel, text:x.text, start:r(start,4), laenge:r(x.halbe*s/2,4), ein:r(ein,4), worte:x.worte.map(w=>[w[0], z(w[1]), z(w[2])])}; });
  return {thema, schlag:s, schluss:r(M.schlaege*s,4), gesamt:r(M.schlaege*s+M.nachklang,3), phrasen};
}

// Start-Trailer der ganzen Plattform (UNICORN-522, Felix 29.12.2026): alle vier Figuren rufen um Hilfe, die Eltern suchen aus. Drehbuch in stimmen/trailer/start/start.json,
// Rufe und „weg!“ mit Maßen aus den vier Trailern (fassung4). Zahlen, Titel, Alter und Preis-Wort kommen aus dem Katalog: Kommt eine Schatzsuche dazu, passt „Vier“ nicht mehr und der Test wird rot.
const START='start', WELTEN=['einhorn','piraten','dino','ritter'];
function buchStart(){ return J('stimmen/trailer/start/start.json'); }
function datenStart(){
  const buch=buchStart(), T=buch.texte, G=J('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten'), alter=G.flatMap(t=>t.alter.match(/\d+/g).map(Number)), planen=Math.max(...G.map(t=>grund(t.id).sb.aufwand.planenMin));
  const preis=G.every(t=>t.preis==='Kostenlos') ? 'Kostenlos' : 'Vorerst kostenlos';   // gilt „vorerst“ für eine, sagt es der Trailer (HPM-2 B1)
  const tafel={
    hilfe:{welten:WELTEN.map(id=>({id, ruf:buch4(id).texte.ruf, fehlt:buch4(id).texte.fehlt}))},
    frage:{worte:T.frage},
    auswahl:{kopf:[G.length+' Schatzsuchen', T.anlass], titel:G.map(t=>({id:t.id, titel:t.titel})), chips:[Math.min(...alter)+' bis '+Math.max(...alter)+' Jahre', T.wo]},
    ort:{text:'Adresse eintippen …', ausruf:'Zack!', kopf:'Eure Straße wird zur Schatzkarte', chips:['etwa '+planen+' Min. planen']},
    wege:{mit:{marke:'Mit Tablet', text:T.mit}, ohne:{marke:'Ohne Tablet', text:T.ohne}},
    start:{preis, konto:'ohne Konto ausprobieren', knopf:buch.hauptknopf, adresse:'schatzweg.de'},
    kerzen:{worte:T.kerzen, knopf:buch.hauptknopf, adresse:'schatzweg.de'},
  };
  return {thema:START, titel:buch.titel, planenMin:planen, anzahl:G.length, tafeln:buch.saetze.map((s,i)=>Object.assign({nr:i+1, art:s.id, sagt:s.text}, tafel[s.id]))};
}
function zeitenStart(){ const B=buchStart(), Z=zeitenAus(B, START), wer=Object.fromEntries(B.phrasen.map(p=>[p.k, p.wer])), p=B.phrasen.find(x=>x.k==='puste'); Z.phrasen.forEach(x=>{ x.wer=wer[x.k]; });
  Z.licht=+(Math.ceil((p.schlag+1)*2)/2*Z.schlag).toFixed(4); return Z; }   // die Kerze geht auf einem halben Schlag an, frühestens einen Schlag nach dem Pusten

module.exports={START, WELTEN, buchStart, datenStart, zeitenStart, daten4, buch4, zeiten4, zeitenAus, grund, daten3, buch3, ART3};
if(require.main===module) console.log(JSON.stringify(process.argv[2]===START ? datenStart() : process.argv[3]==='b' ? daten3(process.argv[2], 'b') : daten4(process.argv[2]||'einhorn'), null, 1));
