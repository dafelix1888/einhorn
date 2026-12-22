// Prüft die Auswahl der Tests je Pull Request und die Verteilung auf Teile (UNICORN-224). Ohne Browser.
const { auswaehlen, verteilen, teileZahl, nurVersion, nennt, GRUNDCHECK } = require('./auswahl.cjs');
const fs=require('fs'), path=require('path');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const alle=fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.cjs')).sort();
const d=JSON.parse(fs.readFileSync(path.join(__dirname,'dauer.json'),'utf8'));

ok(nennt("goto(B+'wichtel.html')",'wichtel.html'), 'nennt: Seite im Text');
ok(!nennt("goto(B+'wichtel-kind.html')",'kind.html'), 'nennt: kind.html nicht in wichtel-kind.html');
ok(!nennt("require('./wichtel-konto.js')",'konto.js'), 'nennt: konto.js nicht in wichtel-konto.js');

const version="@@ -1,3 +1,3 @@\n // x\n-var CACHE='schnitzeljagd-v223';\n+var CACHE='schnitzeljagd-v224';\n var DATEIEN=[];";
ok(nurVersion(version), 'Service Worker: nur Versionsnummer erkannt');
ok(!nurVersion(version+"\n-var A=1;\n+var A=2;"), 'Service Worker: echte Änderung erkannt');

let a=auswaehlen([{filename:'STATUS.md'},{filename:'app/sw.js',patch:version}]);
ok(!a.alle && a.tests.length===GRUNDCHECK.length, 'Nur Status und Version: nur Grundcheck ('+a.tests.join(', ')+')');
a=auswaehlen([{filename:'app/wichtel-kind.html'},{filename:'app/sw.js',patch:version}]);
ok(!a.alle && a.tests.includes('wichtel-kind.test.cjs') && a.tests.length<alle.length/2, 'Eine Seite: ihre Tests ('+a.tests.length+')');
a=auswaehlen([{filename:'tests/kosten.test.cjs'}]);
ok(!a.alle && a.tests.includes('kosten.test.cjs'), 'Geänderter Test läuft selbst');
for(const [f2,grund] of [['.github/workflows/tests.yml','Workflow'],['tests/alle.cjs','Testrahmen'],['tests/package.json','Testrahmen (Pakete)']])
  ok(auswaehlen([{filename:f2}]).alle, 'Volle Reihe bei '+grund);
// UNICORN-260: geteilte Skripte und mehrere Seiten wählen nur die Tests der betroffenen Seiten.
const seitenTests=s=>alle.filter(t=>nennt(fs.readFileSync(path.join(__dirname,t),'utf8'),s));
a=auswaehlen([{filename:'app/party.html'},{filename:'app/planer.html'}]);
ok(!a.alle && [...seitenTests('party.html'),...seitenTests('planer.html')].every(t=>a.tests.includes(t)), 'Zwei Seiten: Tests beider Seiten, keine volle Reihe ('+a.tests.length+')');
a=auswaehlen([{filename:'app/x.js'}],{tests:['seiten.test.cjs','wichtel-laden.test.cjs','a.test.cjs','b.test.cjs','c.test.cjs'],
  quelle:t=>({'a.test.cjs':"goto('/app/eins.html')",'b.test.cjs':"goto('/app/zwei.html')",'c.test.cjs':"goto('/app/drei.html')"}[t]||''),
  seiten:['eins.html','zwei.html','drei.html','vier.html','fuenf.html'], seitenText:s=>s==='drei.html'?'':'<script src="x.js">'});
ok(!a.alle && a.tests.slice().sort().join()==='a.test.cjs,b.test.cjs,seiten.test.cjs,wichtel-laden.test.cjs', 'Geteiltes Skript: Tests der Seiten, die es laden ('+a.tests.join(', ')+')');
a=auswaehlen([{filename:'app/basis.css'}]);
ok(!a.alle || a.grund.includes('Testrahmen'), 'Stil in vielen Seiten: keine volle Reihe mehr ('+a.tests.length+' Tests)');
a=auswaehlen([{filename:'app/themen/wichtel/neu-unbekannt.json'}]);
ok(!a.alle && a.tests.length>=GRUNDCHECK.length, 'Unbekannte Datei: Grundcheck, volle Reihe erst nachts');
a=auswaehlen([{filename:'tests/auswahl.cjs'}]);
ok(!a.alle && a.tests.includes('auswahl.test.cjs'), 'Auswahl selbst geändert: ihr Test läuft');
ok(auswaehlen(null).alle && auswaehlen([]).alle, 'Volle Reihe, wenn die Liste fehlt');

ok(alle.every(t=>d[t]>0), 'Jeder Test hat eine gemessene Dauer in dauer.json');
const teile=verteilen(alle,4,d), sek=teile.map(x=>x.sek);
ok(teile.flatMap(x=>x.tests).sort().join()===alle.join(), 'Vier Teile enthalten jeden Test genau einmal');
// Grenze 9 statt 7 Minuten (PBIM-49): Der Job darf 20 Minuten laufen, ein fünfter Teil kostete je vollem Lauf einen Aufbau mehr.
// 10 statt 9 Minuten (UNICORN-285): Die Reihe stand bei 537 Sekunden je Teil, jeder neue Test hätte die Grenze gerissen. Weiter 4 Teile (Satz dazu in ADR-30).
// 11 statt 10 Minuten (UNICORN-350): Die Reihe stand bei genau 4 × 600 Sekunden, jeder neue Test riss die Grenze. Gleiche Minuten je Test,
// nur mehr Luft je Teil; der Job darf weiter 20 Minuten laufen (Satz dazu in ADR-30).
ok(Math.max(...sek)<=660, 'Kein Teil über 11 Minuten Tests ('+sek.join(', ')+' Sek.)');
ok(teileZahl(alle,d)===4 && teileZahl(GRUNDCHECK,d)===1, 'Volle Reihe 4 Teile, Grundcheck 1 Teil');

console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
