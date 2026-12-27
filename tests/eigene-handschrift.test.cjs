// Keine Schatzsuche leiht sich etwas vom Einhorn, und Bild, Text und Anzeige widersprechen sich nicht (HPM-2 H3, H4; Felix, 27.12.).
// Auslöser: Bei der Detektivin stand rechts das Horn vom Einhorn. Geprüft werden alle Themen im Ordner, auch „bald“ und das Prüf-Thema.
const { chromium }=require('playwright'); const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/', J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const ALLE=fs.readdirSync(path.join(R,'app/themen')).filter(id=>fs.existsSync(path.join(R,'app/themen',id,'tour.json')) && J('app/themen/'+id+'/tour.json').stationen);
const FREMD=ALLE.filter(id=>id!=='einhorn'), OFFEN=FREMD.filter(id=>/^offen, UNICORN-\d+$/.test(J('app/themen/'+id+'/tour.json').handschrift||'')), ECHT=FREMD.filter(id=>id!=='probe' && !OFFEN.includes(id));
// Im Bau: tour.json „handschrift“: „offen, UNICORN-<n>“ erlaubt fehlende Bausteine (dann neutraler Ersatz), aber nicht für freigeschaltete
const FREI=J('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar').map(t=>t.id); ok(!OFFEN.some(id=>FREI.includes(id)), 'Kein freigeschaltetes Thema mit offener Handschrift'+(OFFEN.length?' (im Bau: '+OFFEN.join(', ')+')':''));

// 1. Jede Schatzsuche füllt jeden Baustein selbst, keine zwei teilen sich einen
const BAU={Gerät:t=>t.spiel.geraetForm, Skala:t=>t.spiel.skalaForm, Feier:t=>t.spiel.feier, Bewegung:t=>t.spiel.bewegung, Klangfarbe:t=>(t.spiel.klang||{}).farbe, 'Ton Ankunft':t=>(t.spiel.klang||{}).da,
  'Zeichen für den Fortschritt':t=>(t.fortschritt||{}).form, Schmuckform:t=>t.schmuck, Heimweg:t=>(t.spiel.heim||{}).titel, 'Einheit Heimweg':t=>(t.spiel.heim||{}).einheit};
for(const [name,wert] of Object.entries(BAU)){ const da=new Map();
  for(const id of ECHT){ const w=wert(J('app/themen/'+id+'/tour.json')); ok(!!w && !da.has(w), id+': eigener Baustein „'+name+'“ ('+(w||'fehlt')+(da.has(w)?', auch '+da.get(w):'')+')'); if(w) da.set(w,id); } }
for(const id of ECHT){ const F=J('app/themen/'+id+'/tour.json').fortschritt; ok(/erste/.test(F.erstes||'') && /^Wieder/.test(F.neu), id+': Das erste Teil heißt nicht „Wieder ein …“ ('+F.erstes+')'); }

// 2. Zeichen für den Fortschritt: zeigt, was der Satz sagt
{ const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
  require('vm').runInNewContext(fs.readFileSync(path.join(R,'app/party.js'),'utf8'), box); const P=box.Party, l=(n,m)=>Array.from({length:m},(_,i)=>({an:i<n}));
  ok(/ei-fehlt/.test(P.zeichen('nest', l(6,7))) && !/ei-fehlt/.test(P.zeichen('nest', l(7,7))), 'Dino: Das verlorene Ei liegt erst im Nest, wenn alle Blätter da sind');
  const mitten=(svg,re)=>[...svg.matchAll(re)].map(m=>[+m[1],+m[2]]);
  const kessel=mitten(P.zeichen('kessel', l(7,7)), /cx="([\d.]+)" cy="([\d.]+)" r="9\.6"/g); ok(kessel.length===7 && kessel.every(([x,y])=>x>72 && x<164 && y>=50 && y<=70), 'Ritter: Zutaten „im Kessel“ liegen im Kessel, nicht darüber');
  for(const n of [5,6,7]){ const k=mitten(P.zeichen('keksdose', l(n,n)), /cx="([\d.]+)" cy="([\d.]+)" r="16"/g); ok(k.length===n && k.every(([x,y])=>Math.hypot(x-100,y-66)+16<=55), 'Detektiv: '+n+' Kekse passen ganz in die Dose'); }
  ok(P.zeichenStand({stand:'{f} von {l} Keksen sind da.'},1,7)==='1 von 7 Keksen ist da.' && P.zeichenStand({stand:'{f} von {l} Farnblättern liegen da.'},1,7)==='1 von 7 Farnblättern liegt da.' && P.zeichenStand({stand:'{f} von {l} Keksen sind da.'},2,7)==='2 von 7 Keksen sind da.', 'Satz zum Stand: eins „ist“, zwei „sind“'); }

// 3. Im Spiel
(async()=>{
  const b=await chromium.launch(), PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0012,lng:9.9,name:'Punkt '+(i+1)}));
  const auf=async (th, route, ort)=>{ const c=await b.newContext({viewport:{width:390,height:700}, reducedMotion:'reduce', geolocation:{latitude:53.5008,longitude:9.9,accuracy:5}, permissions:['geolocation']});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; try{ DeviceOrientationEvent.requestPermission=undefined; SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 20); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort()); const p=await c.newPage(); p.fremd=[]; p.fe=[]; p.on('pageerror',e=>p.fe.push(e.message));
    p.on('request', r=>{ const m=/\/themen\/([a-z-]+)\//.exec(r.url()); if(m && m[1]!==th) p.fremd.push(m[1]); });
    await p.goto(B+'recht.js'); await p.evaluate(([th,pk,v])=>{ localStorage.clear(); if(pk) localStorage.setItem('sj.plan.'+th, JSON.stringify({format:1,thema:th,variante:v,kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:pk})); }, [th, route?PUNKTE:null, ort||'a']);
    await p.goto(B+'spiel.html?thema='+th); await p.waitForFunction(()=>window.__BILDER, null, {timeout:9000}); await p.waitForTimeout(250); return p; };
  const unterwegs=async p=>{ await p.click('#btn-main'); for(let i=0;i<14;i++){ if(await p.evaluate(()=>__zs.state().phase==='seek')) break; if(await p.locator('#btn-main').isVisible()) await p.click('#btn-main'); await p.waitForTimeout(150); } await p.waitForTimeout(500); };
  const einhornFeier='#E23A3F #F2B90F #3A9D4B #2B6FE0 #9050C8';
  await Promise.all(ALLE.map(async th=>{
    const p=await auf(th,true), N=J('app/themen/'+th+'/tour.json').stationen.length;
    const r=await p.evaluate(()=>{ const s=getComputedStyle(document.documentElement), w=k=>s.getPropertyValue(k).trim(), e=document.getElementById('spiegel-ecke'), t=[]; document.querySelectorAll('body *').forEach(x=>{ if(!x.closest('script,style,#kaka')) [...x.childNodes].forEach(n=>{ if(n.nodeType===3) t.push(n.textContent); }); });
      return {horn:!!document.getElementById('hornform'), geraet:e.getAttribute('data-geraet'), bew:e.getAttribute('data-bewegung'), feier:[1,2,3,4,5].map(i=>w('--feier-'+i)).join(' '), himmel:w('--himmel-c'), kopf:document.getElementById('count').textContent, text:t.join(' \n ')}; });
    if(th==='einhorn') ok(r.horn && !r.geraet && r.bew==='funkeln' && r.feier===einhornFeier, 'einhorn: Horn, Spiegel, Funkeln und Regenbogen bleiben');
    else ok(!r.horn && r.geraet && r.bew!=='funkeln' && r.feier!==einhornFeier && r.himmel!=='#4E3A6B', th+': kein Horn, kein Zauberspiegel, kein Funkeln, keine Regenbogen-Farben, kein lila Himmel ('+[r.horn,r.geraet,r.bew].join(' ')+')');
    if(th!=='einhorn') ok(!/Funkel\b|Funkels|Einhorn|Regenbogen|Hüpft nach Hause|\bSprünge\b/.test(r.text), th+': kein Wort vom Einhorn im Spiel, auch nicht versteckt');
    ok(!p.fremd.length, th+': lädt keine Datei einer anderen Schatzsuche '+[...new Set(p.fremd)].join(', '));
    ok(r.kopf===N+' Stationen, Route steht', th+': Startzeile passt zur Zahl der Stationen („'+r.kopf+'“)');
    await unterwegs(p);
    const pfeil=()=>p.evaluate(()=>{ const x=document.querySelector('#kompass .pfeil'); return {da:!!x, ohne:document.getElementById('kompass').classList.contains('ohne-richtung'), skala:getComputedStyle(document.getElementById('skala')).visibility}; });
    const vor=await pfeil(); let nach=vor; for(let i=0;i<30 && nach.ohne;i++){ await p.evaluate(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute',{alpha:50,beta:0,gamma:0,absolute:true}))); await p.waitForTimeout(200); nach=await pfeil(); }
    if(th==='einhorn') ok(!vor.da, 'einhorn: Das Horn zeigt den Weg, kein Pfeil'); else ok(vor.da && vor.ohne && !nach.ohne, th+': Der Pfeil aus der Anleitung ist da, sobald es eine Richtung gibt');
    ok(vor.skala==='visible', th+': mit Route zeigt die Skala, wie nah das Ziel ist'); ok(!p.fe.length, th+': keine Skriptfehler '+p.fe.join(' | ')); await p.context().close();
    const q=await auf(th,false); ok(/noch ohne Route/.test(await q.textContent('#count')), th+': ohne Route steht das auch da'); await unterwegs(q);
    const o=await q.evaluate(()=>({skala:getComputedStyle(document.getElementById('skala')).visibility, text:document.getElementById('mirror-read').textContent})); ok(o.skala==='hidden' && o.text==='Ohne Route unterwegs', th+': ohne Route keine leere Skala ('+o.text+')'); await q.context().close();
  }));
  // 4. Seiten für Eltern: Sätze, die nur fürs Einhorn stimmten
  const p=await (await b.newContext({viewport:{width:390,height:700}})).newPage(); await p.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await p.goto(B+'papier.html?thema=detektiv'); await p.waitForTimeout(900); const t=await p.evaluate(()=>document.body.innerText); ok(/noch keine Schatzsuche auf Papier/.test(t) && !/Funkels Regenbogen/.test(t) && /Piraten, Dino und Ritter/.test(t), 'Auf Papier: nennt alle Schatzsuchen, die es auf Papier gibt');
  ok(!/Rätsel im Zauberspiegel/.test(fs.readFileSync(path.join(R,'app/index.html'),'utf8')), 'Vorschau kommender Abenteuer verspricht keinen Zauberspiegel');
  await b.close(); console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})();
