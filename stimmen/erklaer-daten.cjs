// Erklärvideos „So geht es jetzt weiter“ (UNICORN-516, Felix 29.12.2026): je Schatzsuche eins für den Schnellstart (Weg „schnell“) und eins für die
// ganze Party mit Tablet (Weg „party“). Drehbuch: stimmen/erklaer/<weg>/<thema>.json (Sätze, Aufnahme, Schnitt). Zahlen und Namen kommen aus den Daten:
// Blätter und Teile aus themen/<thema>/papier.json, Minuten aus dem Steckbrief, das Gerät aus Party.zumGeraet.
// Aufruf: node stimmen/erklaer-daten.cjs schnell/ritter   (gibt die Tafeln als JSON aus, kostet nichts)
'use strict';
const fs=require('fs'), path=require('path');
const W=p=>path.join(__dirname,'..',p), J=p=>JSON.parse(fs.readFileSync(W(p),'utf8'));
const {grund, zeitenAus}=require('./trailer-daten.cjs');
const WEGE=['schnell','party','digital'];   // digital = ganze Party ohne echtes Material, gleiche Aufnahme wie party
const teile=name=>{ const [weg,thema]=String(name).split('/'); if(!WEGE.includes(weg)||!/^[a-z0-9-]+$/.test(thema||'')) throw new Error('Name wie schnell/ritter, nicht „'+name+'“'); return {weg,thema}; };
const buch=name=>{ const {weg,thema}=teile(name); return J('stimmen/erklaer/'+weg+'/'+thema+'.json'); };
// Welches Teil an welcher Station liegt, aus themen/<thema>/papier.json: [[Station, Nummer], …], z. B. Ritter „Zutat 2“ an Station 2
function liegtWo(P){ const aus=[]; P.stationen.forEach((s,i)=>(s.bereit||[]).forEach(([was,wo])=>{ const t=was+' '+(typeof wo==='string' ? wo : wo.a||wo.wege||''), m=/^Bögen/.test(t) ? t.split(',')[0] : (t.match(/(?:Zutat|Fetzen|Farnblatt) (\d+)/)||[])[1]||''; (m.match(/\d+/g)||[]).forEach(n=>aus.push([i+1,+n])); })); return aus; }
// Stationen, die der Vorausgeher in der ganzen Party aufbaut, wie sie die App nennt („Stationen 2, 5, 6 und 7“ oder „2 bis 7“)
function bauen(Party, tour, thema){ const t=Party.aufbau({thema, ort:'draussen', material:'gemischt', vorausgeher:true, helfer:2}, tour).text, z=t.match(/\d+/g).map(Number); return / bis /.test(t) ? Array.from({length:z[1]-z[0]+1},(_,i)=>z[0]+i) : z; }
function daten(name){
  const {weg, thema}=teile(name), B=buch(name), {Party, tour, eintrag, sb}=grund(thema), P=J('app/themen/'+thema+'/papier.json'), a=sb.aufwand;
  const zum=Party.zumGeraet(tour), geraet=zum.replace(/^zu[mr] /,''), karte=(P.karte||{}).name||'Schatzkarte';
  return {name, weg, thema, titel:eintrag.titel, stimme:B.stimme, geraet, zum, karte, legt:weg==='schnell' ? liegtWo(P) : B.texte.legt||liegtWo(P), bauen:bauen(Party, tour, thema), texte:B.texte, minuten:{vorbereiten:a.papier ? a.papier.vorbereiten[0] : null, tour:sb.dauer.minuten, startklar:10}, saetze:B.saetze};
}
const zeiten=name=>zeitenAus(buch(name), name);
module.exports={WEGE, buch, daten, liegtWo, zeiten, teile};
if(require.main===module) console.log(JSON.stringify(daten(process.argv[2]||'schnell/ritter'), null, 1));
