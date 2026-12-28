// Trailer je Schatzsuche (UNICORN-357, HPM-2 A10, Drehbuch HPM-16): Text der sechs Tafeln aus den Daten.
// Zahlen und Namen der Wege kommen aus app/steckbrief.js, app/party.js (materialWege), tour.json und app/themen/index.json.
// Nur die Sätze der Figur, die Überschriften und die Zeiten der Aufnahme stehen in stimmen/trailer/<thema>.json.
// Aufruf: node stimmen/trailer-daten.cjs einhorn   (gibt die Tafeln als JSON aus, kostet nichts)
// tests/trailer.test.cjs vergleicht app/themen/<thema>/trailer.json (beim Bau geschrieben) mit dieser Rechnung.
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const S=require(W('app/steckbrief.js'));

function party(){
  const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
  vm.runInNewContext(R('app/party.js'), box); return box.Party;
}
const NAMEN=['Geschichte','Ziel','So läuft es','Aufwand','Optionen','Start'];
const euro=(a,b)=>a===b ? a+' €' : a+' bis '+b+' €';

function daten(thema){
  const Party=party(), eintrag=J('app/themen/index.json').themen.find(t=>t.id===thema);
  if(!eintrag) throw new Error('Thema „'+thema+'“ fehlt in app/themen/index.json');
  const tour=J('app/themen/'+thema+'/tour.json'), buch=J('stimmen/trailer/'+thema+'.json');
  const sb=S.schatzsuche(Party, tour, eintrag), a=sb.aufwand, k=sb.kosten;
  // Wege fürs Material: Name und Kurztext aus Party.materialWege, Preis wie im Steckbrief (der höhere von drinnen und draußen)
  const wege=Party.materialWege({thema, ort:'draussen', kinder:k.kinder}, tour).map(w=>{
    const bis=k.material[w.id], preis=w.id==='gemischt' ? euro(0, bis) : bis+' €';
    return {id:w.id, name:w.name, kurz:w.kurz, preis};
  });
  const ohne=eintrag.papier ? [{id:'papier', name:'Auf Papier', kurz:'Alles ausdrucken, ohne Tablet spielen.', preis:''}] : [];
  const tafeln=[
    {titel:buch.titel, text:buch.tafeln[0]},
    {text:buch.tafeln[1], chips:[sb.dauer.stationen+' Stationen']},
    {text:'Das Tablet wird '+Party.zumGeraet(tour), chips:[sb.zeilen.fuer.split(',')[0], 'etwa '+sb.dauer.minuten+' Minuten'], klein:buch.tafeln[2]},
    {kopf:'Für euch Große', reihen:[
        {zahl:a.planenMin+' Min.', was:'planen'},
        {zahl:(a.vorbereiten[0]===a.vorbereiten[1] ? a.vorbereiten[0] : a.vorbereiten[0]+' bis '+a.vorbereiten[1])+' Min.', was:'vorbereiten'},
        {zahl:'bis '+a.aufbauenBis+' Min.', was:'am Partytag aufbauen'}],
      text:'Planen, vorbereiten, aufbauen', klein:'Bei „Ganz digital“ gibt es nichts aufzubauen.'},
    {kopf:'Ihr entscheidet', gruppen:[{name:'Mit Tablet', wege}].concat(ohne.length ? [{name:'Ohne Tablet', wege:ohne}] : []),
      text:(wege.length+ohne.length)+' Wege zur Wahl', klein:'Material für '+k.kinder+' Kinder, aus dem Steckbrief'},
    {preis:k.app+' · ohne Konto ausprobieren', knopf:buch.hauptknopf, adresse:'schatzweg.de'},
  ].map((t,i)=>Object.assign({nr:i+1, name:NAMEN[i], sagt:buch.saetze[i]}, t));
  return {thema, titel:eintrag.titel, held:eintrag.held, figur:buch.figur, stimme:buch.stimme, bilder:buch.bilder, schmuck:tour.schmuck, steckbrief:sb.zeilen, aufwand:a, tafeln};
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
function daten3(thema, fassung){
  const Party=party(), eintrag=J('app/themen/index.json').themen.find(t=>t.id===thema);
  if(!eintrag) throw new Error('Thema „'+thema+'“ fehlt in app/themen/index.json');
  const tour=J('app/themen/'+thema+'/tour.json'), buch=buch3(thema), T=buch.texte||{};
  const liste=(buch.fassungen||{})[fassung]; if(!liste) throw new Error('Fassung „'+fassung+'“ fehlt im Drehbuch');
  const sb=S.schatzsuche(Party, tour, eintrag), a=sb.aufwand, k=sb.kosten, kinder=k.kinder;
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
  const ausl=(tour.zeiten||{}).auslegen||{}, auslegen=[ausl.drinnen, ausl.draussen].filter(x=>x>0);
  // Kurze Fassung A (UNICORN-486): Route und Ausdrucken zeigen die Karten der eigenen Straße (Muster mit erfundener Gegend, wie auf der Landingpage)
  const kurz=fassung==='a' && !liste.includes('material') && buch.karten;
  const tafel={
    geschichte:()=>({titel:buch.titel, text:T.geschichte}),
    ziel:()=>({text:T.ziel, chips:[sb.dauer.stationen+' Stationen']}),
    geraet:()=>({text:'Das Tablet wird '+Party.zumGeraet(tour), chips:[sb.zeilen.fuer.split(',')[0], 'etwa '+sb.dauer.minuten+' Minuten'], klein:T.geraet}),
    ort:()=>kurz ? {kopf:'Eure Straße wird zur Schatzkarte', bild:kurz.karte, text:'Adresse eintippen, der Planer legt die Route', chips:['etwa '+a.planenMin+' Min. planen']} : ({kopf:'Zuerst der Ort', karten:[{name:'Draußen', kurz:'Die App legt eine Route durch eure Straße.'}, {name:'Drinnen', kurz:'Ihr spielt in euren Räumen.'}],
      text:'So plant ihr', chips:['etwa '+a.planenMin+' Min. planen']}),
    material:()=>({kopf:'Dann das Material', gruppen:[{name:'Mit Tablet', wege}], text:'Nur Material, ohne Versand.', klein:kosten+' Für '+kinder+' Kinder.'}),
    papier:()=>eintrag.papier && kurz ? {kopf:'Von Station zu Station', bild:kurz.wege, text:'Ausdrucken, vorlesen, losgehen', klein:'An jeder Station die nächste Wegkarte', chips:['Material 0 €'].concat(zeit.papier ? [minTxt(zeit.papier)+' vorbereiten'] : [])} : eintrag.papier ? {kopf:'Ohne Tablet', gruppen:[{name:'Ohne Tablet', wege:[{id:'papier', name:'Auf Papier', kurz:T.papierGleich||'Alles ausdrucken, ohne Tablet spielen.', preis:'0 €', zeit:zeit.papier ? minTxt(zeit.papier) : '', dazu:'Drucker von zu Hause'}]}],
      text:'Blätter ausdrucken und selbst vorlesen', klein:T.papierOhne||''} : null,
    vorher:()=>({kopf:'Vorher', spalten, summe:'Vorbereiten insgesamt', text:'Kleine Schritte über zwei Wochen', jeWeg:wege.map(w=>({name:w.name, zeit:w.zeit})).concat(eintrag.papier && zeit.papier ? [{name:'Auf Papier', zeit:minTxt(zeit.papier)}] : []),
      klein:'Minuten für '+kinder+' Kinder. Basteln nur bei „Alles selbst machen“.'}),
    partytag:()=>({kopf:'Am Partytag', reihen:[
        {zahl:'0 Min.', was:'Ganz digital: nichts aufbauen'},
        eintrag.papier && auslegen.length ? {zahl:minTxt([Math.min(...auslegen), Math.max(...auslegen)]), was:'Auf Papier: Blätter auslegen'} : null,
        {zahl:vorStart('kauf', true, 'vorausgeher')+' Min.', was:'vor der Tour startet der Vorausgeher und baut auf'},
        {zahl:vorStart('kauf', false, 'aufbau')+' Min.', was:'vor der Tour baut ihr ohne Vorausgeher auf'}].filter(Boolean),
      text:'Aufbauen nur, wo etwas zum Anfassen ist', klein:'Drinnen legt ihr alles schon am Vortag bereit.'}),
    druckmappe:post=>({kopf:'Neu: die Druckmappe', wegkarte:true, text:'Alle Blätter fertig gesetzt, dazu Wegkarten von Station zu Station', klein:post ? 'Auch als Druckmappe per Post' : ''}),
    start:()=>({preis:k.app+' · ohne Konto ausprobieren', knopf:buch.hauptknopf, adresse:'schatzweg.de'}),
  };
  const tafeln=[];
  liste.forEach(e=>{ const ids=[].concat(e), art=ids[0], t=tafel[art](ids.includes('post')); if(!t) return;
    const s=ids.map(satz); tafeln.push(Object.assign({nr:tafeln.length+1, art, name:ART3[art], sagt:s.map(x=>x.text).join(' '), zeiten:s.map(x=>x.zeit)}, t)); });
  return {thema, fassung, titel:eintrag.titel, held:eintrag.held, figur:buch.figur, stimme:buch.stimme, bilder:buch.bilder, schmuck:tour.schmuck, steckbrief:sb.zeilen, aufwand:a, kosten:k, tafeln};
}

module.exports={daten, daten3, buch3, NAMEN, ART3};
if(require.main===module){ const f=process.argv[3]; console.log(JSON.stringify(f ? daten3(process.argv[2]||'einhorn', f) : daten(process.argv[2]||'einhorn'), null, 1)); }
