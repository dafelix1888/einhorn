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
  return {thema, titel:eintrag.titel, held:eintrag.held, figur:buch.figur, stimme:buch.stimme, bilder:buch.bilder, schmuck:tour.schmuck, steckbrief:sb.zeilen, tafeln};
}

module.exports={daten, NAMEN};
if(require.main===module) console.log(JSON.stringify(daten(process.argv[2]||'einhorn'), null, 1));
