// Welche Tests braucht ein Pull Request, und wie werden sie auf parallele Teile verteilt? (UNICORN-224, ADR-30)
//
// Sparhebel 7, nur testen, was betroffen ist:
//   - Immer: der Grundcheck (alle Seiten laden ohne Skriptfehler, Wichtel-Seiten laden).
//   - Dazu jeder Test, der eine geänderte Datei beim Namen nennt, und jeder geänderte Test selbst.
//   - Ein geändertes Skript oder Stylesheet in app/ zählt auch für die Seiten, die es einbinden.
//   - Die volle Reihe läuft, wenn: Testrahmen oder Workflows geändert, mehr als eine Seite geändert,
//     ein Skript oder Stylesheet steckt in mehr als 3 Seiten, oder eine geänderte Code-Datei nennt kein Test.
//   - app/sw.js zählt nicht, wenn nur die Versionsnummer (CACHE) hochgezählt wurde.
// Sparhebel 6, aufteilen: die gewählten Tests nach gemessener Dauer (dauer.json) auf bis zu 4 Teile verteilen.
//
// Aufruf: node tests/auswahl.cjs <dateien.json>   (Liste wie von GET /pulls/{n}/files: [{filename, patch}])
//         node tests/auswahl.cjs --alle
// Ausgabe (JSON): {"tests": ["a.test.cjs", …], "alle": true|false, "teile": [1,2,…], "grund": "…"}
const fs=require('fs'), path=require('path');
const WURZEL=path.join(__dirname,'..');
const GRUNDCHECK=['seiten.test.cjs','wichtel-laden.test.cjs'];
const VOLL=/^(\.github\/|server\/|tests\/(alle|auswahl)\.cjs$|tests\/dauer\.json$|tests\/package(-lock)?\.json$|tests\/playwright\.config)/;
const CODE=/\.(html|js|mjs|cjs|css|json|webmanifest)$/;
const OHNE_BELANG=/^(docs\/|claude\/|.*\.md$|tests\/preis-pruefliste\.cjs$)/;
const MAX_TEILE=4, ZIEL_SEK=300;   // ein Teil soll höchstens ~5 Minuten Tests haben

function alleTests(){ return fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.cjs')).sort(); }
function dauern(){ try{ return JSON.parse(fs.readFileSync(path.join(__dirname,'dauer.json'),'utf8')); }catch(e){ return {}; } }
const lies=(f)=>{ try{ return fs.readFileSync(f,'utf8'); }catch(e){ return ''; } };
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Nennt der Text den Dateinamen? „kind.html“ soll nicht in „wichtel-kind.html“ zählen.
const nennt=(text,name)=>new RegExp('(^|[^A-Za-z0-9_.-])'+esc(name)+'(?![A-Za-z0-9_-])').test(text);

// Nur die Versionsnummer im Service Worker geändert?
function nurVersion(patch){
  if(!patch) return false;
  const z=patch.split('\n').filter(l=>/^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  return z.length>0 && z.every(l=>/^[+-]\s*var CACHE\s*=/.test(l));
}

function auswaehlen(dateien, opt={}){
  const tests=opt.tests||alleTests(), quelle=opt.quelle||(t=>lies(path.join(__dirname,t)));
  const seiten=opt.seiten||fs.readdirSync(path.join(WURZEL,'app')).filter(n=>n.endsWith('.html'));
  const seitenText=opt.seitenText||(s=>lies(path.join(WURZEL,'app',s)));
  const voll=grund=>({tests, alle:true, grund});
  if(!Array.isArray(dateien)) return voll('keine Liste der geänderten Dateien');
  const geaendert=dateien.map(d=>typeof d==='string'?{filename:d}:d).filter(d=>d && d.filename);
  if(!geaendert.length) return voll('keine geänderten Dateien gefunden');
  const gewaehlt=new Set(GRUNDCHECK.filter(t=>tests.includes(t)));
  const seitenGeaendert=geaendert.filter(d=>/^app\/[^/]+\.html$/.test(d.filename)).length;
  if(seitenGeaendert>1) return voll(seitenGeaendert+' Seiten geändert');
  for(const d of geaendert){
    const f=d.filename, name=path.basename(f);
    if(VOLL.test(f)) return voll(f+' gehört zum Testrahmen');
    if(f==='app/sw.js' && nurVersion(d.patch)) continue;
    if(/^tests\/[^/]+\.test\.cjs$/.test(f)){ if(tests.includes(name)) gewaehlt.add(name); continue; }
    if(OHNE_BELANG.test(f)) continue;
    const namen=[name];
    if(/^app\/[^/]+\.(js|css)$/.test(f)){
      const einbinden=seiten.filter(s=>nennt(seitenText(s),name));
      if(einbinden.length>3) return voll(f+' steckt in '+einbinden.length+' Seiten');
      namen.push(...einbinden);
    }
    const treffer=tests.filter(t=>namen.some(n=>nennt(quelle(t),n)));
    treffer.forEach(t=>gewaehlt.add(t));
    if(!treffer.length && CODE.test(f) && d.status!=='removed') return voll(f+' nennt kein Test');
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

module.exports={auswaehlen, verteilen, teileZahl, nurVersion, nennt, GRUNDCHECK};

if(require.main===module){
  const arg=process.argv[2];
  let a;
  if(!arg || arg==='--alle') a={tests:alleTests(), alle:true, grund:'volle Reihe angefordert'};
  else { let liste=null; try{ liste=JSON.parse(fs.readFileSync(arg,'utf8')); }catch(e){} a=auswaehlen(liste); }
  const n=teileZahl(a.tests);
  console.log(JSON.stringify({tests:a.tests, alle:a.alle, teile:Array.from({length:n},(_,i)=>i+1), grund:a.grund}));
}
