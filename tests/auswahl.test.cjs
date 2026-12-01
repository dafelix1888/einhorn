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
for(const [f2,grund] of [['.github/workflows/tests.yml','Workflow'],['tests/alle.cjs','Testrahmen'],['app/basis.css','Stil in vielen Seiten'],['app/konto.js','Konto in vielen Seiten']])
  ok(auswaehlen([{filename:f2}]).alle, 'Volle Reihe bei '+grund);
ok(auswaehlen([{filename:'app/party.html'},{filename:'app/planer.html'}]).alle, 'Volle Reihe bei zwei Seiten');
ok(auswaehlen([{filename:'app/neu-'+'unbekannt.js'}]).alle, 'Volle Reihe, wenn kein Test die Datei kennt');
ok(auswaehlen(null).alle && auswaehlen([]).alle, 'Volle Reihe, wenn die Liste fehlt');

ok(alle.every(t=>d[t]>0), 'Jeder Test hat eine gemessene Dauer in dauer.json');
const teile=verteilen(alle,4,d), sek=teile.map(x=>x.sek);
ok(teile.flatMap(x=>x.tests).sort().join()===alle.join(), 'Vier Teile enthalten jeden Test genau einmal');
ok(Math.max(...sek)<=420, 'Kein Teil über 7 Minuten Tests ('+sek.join(', ')+' Sek.)');
ok(teileZahl(alle,d)===4 && teileZahl(GRUNDCHECK,d)===1, 'Volle Reihe 4 Teile, Grundcheck 1 Teil');

console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
