// Bilder der Stationen kommen aus dem Thema (UNICORN-247, Teil 1 von UNICORN-16).
// themen/<thema>/bilder.js legt window.THEMA_BILDER an, tour-laden.js lädt die Datei, spiel.html übernimmt PIC und SPUR.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const spiel=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const bilderJs=fs.readFileSync(path.join(R,'app/themen/einhorn/bilder.js'),'utf8');
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/einhorn/tour.json'),'utf8'));
const sw=fs.readFileSync(path.join(R,'app/sw.js'),'utf8');
const ENGINE=['bogen','galerie'];      // 'bogen' = Fortschritt des Themas (FORTSCHRITT.svg, UNICORN-248), 'galerie' = Bilder der Optionen

// 1. Engine ohne Einhorn-Bilder
ok(/var PIC=\(window\.THEMA_BILDER\|\|\{\}\)\.PIC\|\|\{\}/.test(spiel), 'spiel.html nimmt PIC und SPUR aus dem Thema');
ok(!/aria-label="(Erdbeere|Frosch|Möhre|Elefant|Kuh|Hufspuren)"/.test(spiel), 'spiel.html enthält keine Stationsbilder mehr');
ok(sw.includes("'./themen/einhorn/bilder.js'"), 'bilder.js ist im Ohne-Internet-Paket (sw.js)');

// 2. Jedes Bild, das die Tour nennt, gibt es im Thema
const ctx={window:{}}; vm.createContext(ctx); vm.runInContext(bilderJs, ctx);
const PIC=ctx.window.THEMA_BILDER.PIC, SPUR=ctx.window.THEMA_BILDER.SPUR;
const fehlt=[];
(function lauf(o){ if(Array.isArray(o)) return o.forEach(lauf); if(!o||typeof o!=='object') return;
  if(typeof o.pic==='string' && !ENGINE.includes(o.pic) && !PIC[o.pic]) fehlt.push('pic '+o.pic);
  Object.values(o).forEach(lauf); })(tour);
tour.stationen.forEach(s=>(s.optionen||[]).forEach(o=>{ if(s.pic==='pfote' ? !SPUR[o.id] : !PIC[o.id]) fehlt.push('option '+o.id); }));
ok(!fehlt.length, 'alle Bilder aus tour.json sind im Thema'+(fehlt.length?': fehlt '+fehlt.join(', '):''));
let kaputt=[]; Object.keys(PIC).forEach(k=>{ try{ const s=PIC[k]('#123456'); if(!/^<svg[\s\S]*<\/svg>$/.test(s)) kaputt.push(k); }catch(e){ kaputt.push(k+' ('+e.message+')'); } });
ok(!kaputt.length, Object.keys(PIC).length+' Bilder liefern ein SVG'+(kaputt.length?': '+kaputt.join(', '):''));

// 2b. Fortschritt und Farben kommen aus dem Thema (UNICORN-248, Teil 2 von UNICORN-16)
ok(!/var ARCS=\[|var PAARE=|var FARBE=\{/.test(spiel), 'spiel.html enthält keine Regenbogen-Farben mehr (ARCS, PAARE, FARBE)');
ok(/var FORTSCHRITT=\(window\.THEMA_BILDER\|\|\{\}\)\.FORTSCHRITT/.test(spiel), 'spiel.html nimmt den Fortschritt aus dem Thema');
ok(!/Der Regenbogen ist ganz|Farben sind zurück|' Bögen gefunden/.test(spiel), 'Texte zum Fortschritt stehen im Thema');
const FS=ctx.window.THEMA_BILDER.FORTSCHRITT;
ok(FS && Array.isArray(FS.funde) && FS.funde.join()==='rot,gelb,gruen,blau,lila', 'Einhorn sammelt fünf Farben, außen nach innen');
ok(FS && FS.funde.every(a=>/^--/.test(FS.farbe[a])), 'jede Farbe hat eine CSS-Farbe');
const tourArcs=tour.stationen.map(s=>s.arc).filter(Boolean);
ok(tourArcs.every(a=>FS.funde.includes(a)) && FS.funde.every(a=>tourArcs.includes(a)), 'jede Station mit Fund passt zu den Funden des Themas');
// Einhorn sieht aus wie vorher: dieselben Pfade wie die frühere Engine-Fassung
function alt(found, such, cls){ var css=v=>'var('+v+')', ARCS=['rot','gelb','gruen','blau','lila'], PAARE={rot:['--rot','--rotorange'], gelb:['--orange','--gelb'], gruen:['--hellgruen','--gruen'], blau:['--tuerkis','--blau'], lila:['--indigo','--kern']};
  var out='<svg class="'+(cls||'bogen')+'" viewBox="0 0 300 165" role="img" aria-label="Funkels Regenbogen"><title>Funkels Regenbogen</title>', n=0;
  ARCS.forEach(function(a){ PAARE[a].forEach(function(farbe){ var kern=n===9, r=kern ? 14 : 137-n*13, c='arc '+a+(kern?' kern':'')+(found[a]?' da':'')+(such===a&&!found[a]?' such':'');
    out+='<path class="'+c+'" style="--c:'+css(farbe)+'" d="M'+(150-r)+' 152 A'+r+' '+r+' 0 0 1 '+(150+r)+' 152"/>'; n++; }); });
  return out+'</svg>'; }
const faelle=[[{},null,null],[{rot:true,gelb:true},'blau','bogen-gross'],[{rot:true,gelb:true,gruen:true,blau:true,lila:true},null,'bogen']];
ok(faelle.every(f=>FS.svg(f[0],f[1],f[2])===alt(f[0],f[1],f[2])), 'Regenbogen sieht aus wie vorher (3 Stände verglichen)');
ok(FS.text.kopf(2,5)==='Regenbogen: 2 von 5 Bögen gefunden' && FS.text.zahl(5)==='5 von 5 Bögen' && FS.wort.test('Bögen'), 'Texte zum Fortschritt wie vorher');

// 3. Im Browser: Thema lädt die Bilder, der Spiegel zeigt eines
(async()=>{
  const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const fe=[]; p.on('pageerror',e=>fe.push(e.message));
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.__BILDER, null, {timeout:8000});
  const n=await p.evaluate(()=>[Object.keys(__BILDER.PIC).length, Object.keys(__BILDER.SPUR).length]);
  ok(n[0]>=11 && n[1]>=3, 'Browser: PIC und SPUR sind nach dem Laden gefüllt ('+n.join('/')+')');
  const kopf=await p.evaluate(()=>{ const e=document.getElementById('fortschritt'); return [e.querySelectorAll('.arc').length, e.getAttribute('aria-label')]; });
  ok(kopf[0]===10 && /^Regenbogen: \d von 5 Bögen gefunden$/.test(kopf[1]), 'Browser: Kopfzeile zeigt den Regenbogen des Themas ('+kopf.join(' / ')+')');
  ok(!fe.length, 'keine Skriptfehler'+(fe.length?': '+fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
