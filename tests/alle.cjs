// Startet alle *.test.cjs nacheinander und meldet, welche fehlschlagen.
// Lokal: im Repo `python3 -m http.server 8765` starten, dann `node tests/alle.cjs`.
// In der Pipeline (UNICORN-224): TESTS="a.test.cjs,b.test.cjs" wählt Tests aus (leer = alle),
// TEIL="2/4" nimmt davon nur den zweiten von vier Teilen (Verteilung nach Dauer, siehe auswahl.cjs).
const { execFileSync } = require('child_process'), fs=require('fs'), path=require('path');
const { verteilen } = require('./auswahl.cjs');
let tests=fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.cjs')).sort();
if(process.env.TESTS){ const nur=process.env.TESTS.split(',').map(s=>s.trim()).filter(Boolean); tests=tests.filter(t=>nur.includes(t)); }
const teil=/^(\d+)\/(\d+)$/.exec(process.env.TEIL||'');
if(teil){ const [i,n]=[+teil[1],+teil[2]]; tests=verteilen(tests,n)[i-1].tests; console.log('Teil '+i+' von '+n+': '+tests.length+' Tests'); }
let rot=[];
for(const t of tests){
  console.log('\n=== '+t);
  const lang={'sprecher-ablauf.test.cjs':480000}[t]||240000;   // spielt die ganze Tour dreimal (UNICORN-126)
  try{ execFileSync(process.execPath, [path.join(__dirname,t)], {stdio:'inherit', timeout:lang}); }
  catch(e){ rot.push(t); }
}
console.log('\n'+(rot.length ? 'Fehlgeschlagen: '+rot.join(', ') : 'Alle '+tests.length+' Tests grün'));
process.exit(rot.length?1:0);
