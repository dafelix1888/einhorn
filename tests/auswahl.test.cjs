// Prüft die Auswahl der Tests je Pull Request und die Verteilung auf Teile (UNICORN-224). Ohne Browser.
const { auswaehlen, verteilen, teileZahl, nurVersion, nennt, touren, GRUNDCHECK } = require('./auswahl.cjs');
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
const tour=touren(alle);
const seitenTests=s=>alle.filter(t=>!tour.includes(t) && nennt(fs.readFileSync(path.join(__dirname,t),'utf8'),s));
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

// UNICORN-351: Touren je Thema laufen am Pull Request nur, wenn er ihr Thema berührt; nachts alle.
ok(['detektiv','dino','piraten','ritter'].every(t=>tour.includes(t+'.test.cjs')) && !tour.includes('wichtel-laden.test.cjs'), 'Touren je Thema erkannt ('+tour.join(', ')+')');
ok(touren(['a.test.cjs','zwerge.test.cjs','zwerge-extra.test.cjs'],['zwerge']).join()==='zwerge.test.cjs', 'Neues Thema mit Tour kommt von selbst dazu');
a=auswaehlen([{filename:'app/party.html'},{filename:'app/spiel.html'}]);
ok(!a.alle && tour.every(t=>!a.tests.includes(t)), 'Seiten geändert: keine Tour je Thema am Pull Request');
a=auswaehlen([{filename:'app/basis.css'}]);
ok(tour.every(t=>!a.tests.includes(t)), 'Geteilter Stil: keine Tour je Thema am Pull Request');
a=auswaehlen([{filename:'app/themen/piraten/tour.json'}]);
ok(!a.alle && a.tests.includes('piraten.test.cjs') && !a.tests.includes('dino.test.cjs'), 'Piraten-Datei: nur die Piraten-Tour ('+a.tests.length+' Tests)');
a=auswaehlen([{filename:'tests/ritter.test.cjs'}]);
ok(a.tests.includes('ritter.test.cjs') && !a.tests.includes('piraten.test.cjs'), 'Geänderte Tour läuft selbst');
a=auswaehlen([{filename:'app/themen/dinosaurier/x.json'}],{themen:['dino']});
ok(!a.tests.includes('dino.test.cjs'), 'Thema nur als ganzes Wort im Pfad');
ok(tour.every(t=>auswaehlen([{filename:'.github/workflows/tests.yml'}]).tests.includes(t)) && auswaehlen(null).tests.length===alle.length, 'Testrahmen, .github/ und nachts: alle Touren dabei');

// UNICORN-450 (PBIM-68, PBIM-72): Die Generalprobe besucht Seiten über ihre Hilfsdatei tests/generalprobe/wichtel.cjs
// und ruft Landingpages ohne Dateinamen auf (/einhorn/, /wichtel/). Diese Dateien wählen sie trotzdem.
for(const f2 of ['app/ueb-start.js','app/index.html','app/landing.html','index.html','einhorn/index.html','wichtel/index.html']){
  a=auswaehlen([{filename:f2}]);
  ok(!a.alle && a.tests.includes('wichtel-generalprobe.test.cjs'), 'Generalprobe in der Auswahl bei '+f2+' ('+a.tests.length+' Tests)');
}
a=auswaehlen([{filename:'STATUS.md'},{filename:'docs/stand/UNICORN-450.md'}]);
ok(!a.alle && a.tests.slice().sort().join()===GRUNDCHECK.filter(t=>alle.includes(t)).sort().join(), 'Nur Text (STATUS.md, docs/): nur Grundcheck');
a=auswaehlen([{filename:'einhorn/index.html'}],{tests:['seiten.test.cjs','a.test.cjs','b.test.cjs'],
  quelle:t=>({'a.test.cjs':"goto(B+'/einhorn/'+Q)",'b.test.cjs':"x.split('/'); goto(B+'/einhornfest/')"}[t]||'')});
ok(a.tests.includes('a.test.cjs') && !a.tests.includes('b.test.cjs'), 'Landingpage: nur Tests, die ihre Adresse /einhorn/ aufrufen ('+a.tests.join(', ')+')');

ok(alle.every(t=>d[t]>0), 'Jeder Test hat eine gemessene Dauer in dauer.json');
const teile=verteilen(alle,4,d), sek=teile.map(x=>x.sek);
ok(teile.flatMap(x=>x.tests).sort().join()===alle.join(), 'Vier Teile enthalten jeden Test genau einmal');
const tag=alle.filter(t=>!tour.includes(t)), tagSek=verteilen(tag,4,d).map(x=>x.sek);
// Grenze 9 statt 7 Minuten (PBIM-49): Der Job darf 20 Minuten laufen, ein fünfter Teil kostete je vollem Lauf einen Aufbau mehr.
// 10 statt 9 Minuten (UNICORN-285): Die Reihe stand bei 537 Sekunden je Teil, jeder neue Test hätte die Grenze gerissen. Weiter 4 Teile (Satz dazu in ADR-30).
// 11 statt 10 Minuten (UNICORN-350): Die Reihe stand bei genau 4 × 600 Sekunden, jeder neue Test riss die Grenze. Gleiche Minuten je Test,
// nur mehr Luft je Teil; der Job darf weiter 20 Minuten laufen (Satz dazu in ADR-30).
// Wieder 10 Minuten (UNICORN-351, ADR-30): Die Touren je Thema zählen nicht mehr mit, sie laufen nachts und bei Testrahmen
// oder .github/. Mit ihnen darf ein Teil bis 15 Minuten Tests brauchen, der Job darf 20 Minuten laufen.
// 610 statt 600 Sekunden (UNICORN-436): Die Reihe stand bei 598 Sekunden je Teil, der Test zum Tour-Kauf (17 Sek., schon gekürzt) riss
// die Grenze. Der Job darf weiter 20 Minuten laufen; kommt der nächste Test, Reihe kürzen statt die Grenze weiter anheben.
ok(Math.max(...tagSek)<=610, 'Ohne Touren je Thema kein Teil über 10 Minuten 10 Sekunden Tests ('+tagSek.join(', ')+' Sek.)');
ok(Math.max(...sek)<=900, 'Mit allen Touren kein Teil über 15 Minuten Tests ('+sek.join(', ')+' Sek.)');
ok(teileZahl(alle,d)===4 && teileZahl(GRUNDCHECK,d)===1, 'Volle Reihe 4 Teile, Grundcheck 1 Teil');


// UNICORN-574: Schnell-Test vor dem Push (schnell.cjs): Auswahl, Zeitgrenze und Urteil. Steht hier, weil die Testreihe
// je Teil bei 610 Sekunden voll ist und eine eigene Datei sie sprengt.
const { planen, geaendert, laufen }=require('./schnell.cjs');
let p=planen(['lang','kurz','mittel'],{lang:100,kurz:1,mittel:30},{sekunden:40,bahnen:1});
ok(p.dabei.join()==='kurz,mittel' && p.rest.join()==='lang', 'Kürzeste zuerst, was nicht passt, bleibt übrig');
p=planen(['lang','kurz'],{lang:100,kurz:1},{sekunden:100,bahnen:1,zuerst:['lang']});
ok(p.dabei.join()==='lang' && p.rest.join()==='kurz', 'Der selbst geänderte Test kommt vor allen anderen');
p=planen(['a','b','c'],{a:60,b:60,c:60},{sekunden:120,bahnen:2});
ok(p.dabei.length===3 && p.geschaetzt===120, 'Zwei Bahnen, drei Tests');
p=planen(['neu'],{},{sekunden:10,bahnen:1});
ok(p.rest.join()==='neu', 'Ohne gemessene Dauer zählt ein Test 15 Sekunden');
ok(planen([],{}).dabei.length===0, 'Nichts zu tun');

const git=(...a)=>({'diff --name-only':'app/a.js\ntests/x.test.cjs\n','ls-files --others':'app/neu.js\n','diff --merge-base':'-var CACHE=1;\n+var CACHE=2;'}[a.slice(0,2).join(' ')]||'');
ok(geaendert(git).map(d=>d.filename).join()==='app/a.js,tests/x.test.cjs,app/neu.js', 'Auch neue, noch nicht gesicherte Dateien zählen');
const ohneOrigin=[]; geaendert((...a)=>{ if(a[0]==='rev-parse') throw new Error('fehlt'); ohneOrigin.push(a.join(' ')); return ''; });
ok(ohneOrigin.some(a=>/--merge-base main$/.test(a)), 'Ohne origin/main gilt main');

(async()=>{
  const probe=(n,t)=>{ fs.writeFileSync(path.join(__dirname,n),t); return n; }, namen=[];
  const log=console.log;
  try{
    namen.push(probe('.probe-gruen.cjs','process.exit(0)'), probe('.probe-rot.cjs','console.log("Grund steht hier");process.exit(1)'),
      probe('.probe-haengt.cjs','setInterval(()=>{},1000)'),
      probe('.probe-last.cjs','const f=__filename+".da",fs=require("fs");if(fs.existsSync(f)){fs.unlinkSync(f);process.exit(0)}fs.writeFileSync(f,"");process.exit(1)'));
    console.log=()=>{};
    let r=await laufen(['.probe-gruen.cjs','.probe-rot.cjs','.probe-last.cjs'],{sekunden:20,bahnen:2});
    console.log=log;
    ok(r.rot.map(e=>e.t).join()==='.probe-rot.cjs' && r.rot[0].aus.includes('Grund steht hier'), 'Rot bleibt rot, mit Ausgabe');
    ok(r.gruen===2, 'Nur unter Last rot: allein grün zählt als grün');
    console.log=()=>{};
    r=await laufen(['.probe-haengt.cjs','.probe-gruen.cjs'],{sekunden:-14,bahnen:1});   // Zeit ist schon um
    console.log=log;
    ok(r.offen.length===2 && !r.rot.length, 'Zeit um: nicht gelaufen ist nicht rot');
  } finally{ console.log=log; namen.forEach(n=>{ for(const d of [n,n+'.da']) try{ fs.unlinkSync(path.join(__dirname,d)); }catch(e){} }); }

  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
