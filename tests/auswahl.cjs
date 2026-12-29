// Welche Tests braucht ein Pull Request, und wie werden sie auf parallele Teile verteilt? (UNICORN-224, UNICORN-260, ADR-30)
//
// Nur testen, was betroffen ist (Sparhebel 7, geschärft mit UNICORN-260):
//   - Immer: der Grundcheck (alle Seiten laden ohne Skriptfehler, Wichtel-Seiten laden, dauer.json vollständig: PBIM-49,
//     Datenbank-Änderungen löschen nichts: UNICORN-414, neue docs/stand-Dateien nennen ihre Randfälle: UNICORN-510).
//   - Dazu jeder Test, der eine geänderte Datei beim Namen nennt, und jeder geänderte Test selbst.
//   - Ein geändertes Skript oder Stylesheet in app/ zählt auch für die Seiten, die es laden, und damit für deren
//     Tests. Andere Dateien in app/ (Daten) nur, wenn kein Test sie selbst nennt. Mehrere geänderte Seiten: die Tests aller dieser Seiten.
//   - Die volle Reihe läuft nur, wenn der Testrahmen (tests/alle.cjs, tests/package.json, Playwright-Einstellungen)
//     oder .github/ geändert ist, oder die Liste der Dateien fehlt. Sonst nachts einmal (tests.yml).
//   - Ein Test zählt mit dem Text seiner Hilfsdateien in tests/ (z. B. generalprobe/wichtel.cjs), und eine Seite index.html
//     auch über ihre Adresse ohne Dateinamen ('/einhorn/', '/app/#/', BASIS + '/'), UNICORN-450 (PBIM-68, PBIM-72).
//   - app/sw.js zählt nicht, wenn nur die Versionsnummer (CACHE) hochgezählt wurde.
//   - Touren je Thema (UNICORN-351, ADR-30): <thema>.test.cjs, wenn es app/themen/<thema>/ gibt (heute piraten, dino,
//     ritter, detektiv; neue Schatzsuchen kommen von selbst dazu). Am Pull Request nur, wenn er ihr Thema berührt
//     (eine Datei mit dem Thema im Pfad oder Namen, z. B. app/themen/piraten/…, oder der Test selbst), nicht schon,
//     weil sie eine geänderte Seite nennt. Nachts und bei Testrahmen oder .github/ laufen alle Touren mit.
// Sparhebel 6, aufteilen: die gewählten Tests nach gemessener Dauer (dauer.json) auf bis zu 4 Teile verteilen.
//
// Aufruf: node tests/auswahl.cjs <dateien.json>   (Liste wie von GET /pulls/{n}/files: [{filename, patch}])
//         node tests/auswahl.cjs --alle
// Ausgabe (JSON): {"tests": ["a.test.cjs", …], "alle": true|false, "teile": [1,2,…], "grund": "…"}
const fs=require('fs'), path=require('path');
const WURZEL=path.join(__dirname,'..');
const GRUNDCHECK=['seiten.test.cjs','wichtel-laden.test.cjs','auswahl.test.cjs','datenbank.test.cjs','randfaelle.test.cjs'];   // datenbank: Bremse vor dem Einspielen (UNICORN-414); randfaelle: jede Änderung nennt ihre Randfälle (UNICORN-510)
const VOLL=/^(\.github\/|tests\/alle\.cjs$|tests\/package(-lock)?\.json$|tests\/playwright\.config)/;
const OHNE_BELANG=/^(docs\/|claude\/|.*\.md$|tests\/preis-pruefliste\.cjs$)/;
const MAX_TEILE=4, ZIEL_SEK=300;   // Ziel ~5 Minuten Tests je Teil; die volle Reihe ohne Touren bis 10 Minuten je Teil (PBIM-49, UNICORN-285, UNICORN-351, ADR-30)

function alleTests(){ return fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.cjs')).sort(); }
function dauern(){ try{ return JSON.parse(fs.readFileSync(path.join(__dirname,'dauer.json'),'utf8')); }catch(e){ return {}; } }
const lies=(f)=>{ try{ return fs.readFileSync(f,'utf8'); }catch(e){ return ''; } };
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Nennt der Text den Dateinamen? „kind.html“ soll nicht in „wichtel-kind.html“ zählen.
const nennt=(text,name)=>new RegExp('(^|[^A-Za-z0-9_.-])'+esc(name)+'(?![A-Za-z0-9_-])').test(text);

// Text eines Tests mit seinen Hilfsdateien in tests/ (UNICORN-450): 'generalprobe/wichtel.cjs', './x.cjs', '../haenger.cjs'.
function quelleMitHilfen(t){
  const gesehen=new Set(), teile=[];
  (function lese(datei){
    const voll=path.resolve(datei);
    if(gesehen.has(voll) || !voll.startsWith(__dirname+path.sep) || gesehen.size>30) return;
    gesehen.add(voll); const text=lies(voll); teile.push(text);
    for(const m of text.matchAll(/['"`]((?:\.{1,2}\/)?[\w./-]+\.cjs)['"`]/g)){
      const n=m[1].replace(/^tests\//,'');
      lese(path.join(__dirname,n));
      if(n.startsWith('../')) lese(path.join(path.dirname(voll),n));
    }
  })(path.join(__dirname,t));
  return teile.join('\n');
}
// Nennt der Text die Seite? Bei index.html auch ihre Adresse: einhorn/index.html → '/einhorn/', index.html → BASIS + '/'.
function nenntSeite(text,datei){
  const name=path.basename(datei);
  if(nennt(text,name)) return true;
  if(name!=='index.html') return false;
  const ordner=path.dirname(datei).replace(/\\/g,'/');
  if(ordner==='.') return /(goto\(|\+\s*)['"`]\/['"`#?]/.test(text);
  // Liegen im Ordner weitere Seiten (app/), zählt nur der Aufruf der Adresse selbst ('/app/#/', '/app/?x', goto(S+'/app/')), nicht B='/app/' als Anfang anderer Seiten.
  const mehr=seitenIn(ordner)>1;
  return new RegExp('[\'"`]\\/'+esc(ordner)+'\\/'+(mehr?'([#?]|[\'"`]\\s*\\))':'[\'"`#?]')).test(text);
}
const seitenZahl={};
function seitenIn(ordner){ if(!(ordner in seitenZahl)){ try{ seitenZahl[ordner]=fs.readdirSync(path.join(WURZEL,ordner)).filter(n=>n.endsWith('.html')).length; }catch(e){ seitenZahl[ordner]=0; } } return seitenZahl[ordner]; }

// Nur die Versionsnummer im Service Worker geändert?
// Touren je Thema: <thema>.test.cjs zu einem Ordner app/themen/<thema>/ (UNICORN-351).
function themenOrdner(){ try{ return fs.readdirSync(path.join(WURZEL,'app','themen'),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name); }catch(e){ return []; } }
function touren(tests=alleTests(), themen=themenOrdner()){ return tests.filter(t=>themen.includes(t.replace(/\.test\.cjs$/,''))); }
// Berührt die Datei das Thema? Thema als eigenes Wort im Pfad: app/themen/piraten/x.json, app/piraten-karte.png, nicht „dinosaurier“.
const beruehrt=(datei,thema)=>new RegExp('(^|[/._-])'+esc(thema)+'([/._-]|$)').test(datei);

function nurVersion(patch){
  if(!patch) return false;
  const z=patch.split('\n').filter(l=>/^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  return z.length>0 && z.every(l=>/^[+-]\s*var CACHE\s*=/.test(l));
}

function auswaehlen(dateien, opt={}){
  const tests=opt.tests||alleTests(), quelle=opt.quelle||quelleMitHilfen;
  const seiten=opt.seiten||fs.readdirSync(path.join(WURZEL,'app')).filter(n=>n.endsWith('.html'));
  const seitenText=opt.seitenText||(s=>lies(path.join(WURZEL,'app',s)));
  const voll=grund=>({tests, alle:true, grund});
  const tour=new Set(touren(tests, opt.themen||themenOrdner())), thema=t=>t.replace(/\.test\.cjs$/,'');
  if(!Array.isArray(dateien)) return voll('keine Liste der geänderten Dateien');
  const geaendert=dateien.map(d=>typeof d==='string'?{filename:d}:d).filter(d=>d && d.filename);
  if(!geaendert.length) return voll('keine geänderten Dateien gefunden');
  const gewaehlt=new Set(GRUNDCHECK.filter(t=>tests.includes(t)));
  for(const d of geaendert){
    const f=d.filename, name=path.basename(f);
    if(VOLL.test(f)) return voll(f+' gehört zum Testrahmen');
    if(f==='app/sw.js' && nurVersion(d.patch)) continue;
    if(/^tests\/[^/]+\.test\.cjs$/.test(f)){ if(tests.includes(name)) gewaehlt.add(name); continue; }
    if(OHNE_BELANG.test(f)) continue;
    tour.forEach(t=>{ if(beruehrt(f,thema(t))) gewaehlt.add(t); });
    const direkt=tests.filter(t=>!tour.has(t) && nenntSeite(quelle(t),f));
    direkt.forEach(t=>gewaehlt.add(t));
    // Skript oder Stil in app/: die Seiten, die es laden, zählen mit (ohne Obergrenze).
    // Andere Dateien in app/ (Daten, Bilder): die Seiten nur, wenn kein Test die Datei selbst nennt.
    const ueberSeiten=/^app\/[^/]+\.(js|mjs|css)$/.test(f) || (/^app\//.test(f) && !/^app\/[^/]+\.html$/.test(f) && !direkt.length);
    if(ueberSeiten){
      const einbinden=seiten.filter(s=>nennt(seitenText(s),name));
      tests.filter(t=>!tour.has(t) && einbinden.some(n=>nenntSeite(quelle(t),'app/'+n))).forEach(t=>gewaehlt.add(t));
    }
  }
  return {tests:tests.filter(t=>gewaehlt.has(t)), alle:false, grund:'betroffene Tests'};
}

// Verteilt Tests nach Dauer auf n Teile (die längsten zuerst, immer in den leichtesten Teil).
function verteilen(tests, n, d=dauern()){
  const teile=Array.from({length:n},()=>({tests:[],sek:0}));
  const sek=t=>d[t]??15;
  [...tests].sort((a,b)=>sek(b)-sek(a)||a.localeCompare(b)).forEach(t=>{
    const k=teile.reduce((m,x)=>x.sek<m.sek?x:m);
    k.tests.push(t); k.sek+=sek(t);
  });
  teile.forEach(x=>x.tests.sort());
  return teile;
}

function teileZahl(tests, d=dauern()){
  const summe=tests.reduce((s,t)=>s+(d[t]??15),0);
  return Math.max(1, Math.min(MAX_TEILE, Math.ceil(summe/ZIEL_SEK)));
}

module.exports={auswaehlen, verteilen, teileZahl, nurVersion, nennt, touren, GRUNDCHECK};

if(require.main===module){
  const arg=process.argv[2];
  let a;
  if(!arg || arg==='--alle') a={tests:alleTests(), alle:true, grund:'volle Reihe angefordert'};
  else { let liste=null; try{ liste=JSON.parse(fs.readFileSync(arg,'utf8')); }catch(e){} a=auswaehlen(liste); }
  const n=teileZahl(a.tests);
  console.log(JSON.stringify({tests:a.tests, alle:a.alle, teile:Array.from({length:n},(_,i)=>i+1), grund:a.grund}));
}
