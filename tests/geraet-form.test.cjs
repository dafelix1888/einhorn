// Eigenes Gerät im Spiel je Schatzsuche (UNICORN-354, HPM-2 H2 bis H4): Fernrohr (Piraten), Lupe (Dino), Zauberbuch (Ritter).
// tour.json „spiel.geraetForm“ setzt data-geraet an #spiegel-ecke; ohne Angabe bleibt der Zauberspiegel (Einhorn).
// Geprüft bei 390 px und auf dem Tablet (820 px): Form und Rahmen da, kein Spiegel-Schmuck (Lichterkreis, Ringe) bei den anderen,
// das gemalte Bild füllt das Gerät, nichts ragt heraus, „Alle da, los!“ beim Ankommen mindestens 44 × 44 px, die Figur steht neben dem Griff,
// das Buch blättert um (500 ms) und mit „weniger Bewegung“ nicht.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=id=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',id,'tour.json'),'utf8'));
const SOLL={einhorn:null, piraten:'fernrohr', dino:'lupe', ritter:'buch'};
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function spiel(id, w, h, zustand, opt){
    const c=await b.newContext({viewport:{width:w,height:h}, reducedMotion:(opt&&opt.ruhig)?'reduce':'no-preference'});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([id, punkte, sp, zustand])=>{ localStorage.clear();
      localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zustand)));
    }, [id, PUNKTE, tour(id).speicher, zustand]);
    await p.goto(B+'spiel.html?thema='+id); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(900);
    return {p, c};
  }
  const messen=p=>p.evaluate(()=>{
    const e=document.getElementById('spiegel-ecke'), m=document.getElementById('mirror'), d=document.getElementById('geraet-deko');
    const r=x=>{ const q=x.getBoundingClientRect(); return {x:q.x, y:q.y, w:q.width, h:q.height}; }, sicht=x=>!!x && getComputedStyle(x).display!=='none';
    const pic=document.querySelector('#mirror-pic svg.pic'), vor=getComputedStyle(e,'::before').display;
    return {form:e.getAttribute('data-geraet'), ecke:r(e), mirror:r(m), rund:getComputedStyle(m).borderTopLeftRadius,
      deko:sicht(d) && !!d.querySelector('svg'), lichter:sicht(document.querySelector('#mirror .lichter')), ringe:vor!=='none',
      pic:pic ? r(pic) : null, breit:document.documentElement.scrollWidth, figur:(()=>{ const f=document.querySelector('#funkel3d .figur-bild, #funkel3d canvas'); return f ? r(f) : null; })()};
  });

  // 1. Form je Thema, Rahmen da, Spiegel-Schmuck nur beim Einhorn, Bild füllt das Gerät, nichts ragt heraus
  // je Größe alle vier Schatzsuchen gleichzeitig, das spart Testzeit (ADR-30)
  for(const [w,h] of [[390,844],[820,1180]]) await Promise.all(Object.keys(SOLL).map(async id=>{
    ok(((tour(id).spiel||{}).geraetForm||null)===SOLL[id], id+': tour.json nennt '+(SOLL[id]||'keine Form (Spiegel)'));
    const {p, c}=await spiel(id, w, h, {idx:0, phase:'scene'}), m=await messen(p);
    ok(m.form===SOLL[id], id+' '+w+': data-geraet „'+m.form+'“');
    ok(m.breit<=w, id+' '+w+': nichts ragt seitlich heraus ('+m.breit+' px)');
    if(!SOLL[id]){ ok(!m.deko && m.lichter && m.ringe, 'Einhorn '+w+': Spiegel mit Lichterkreis und Ringen, kein anderes Gerät'); await c.close(); return; }
    ok(m.deko && !m.lichter && !m.ringe, id+' '+w+': eigener Rahmen, kein Lichterkreis und keine Spiegel-Ringe (H4)');
    ok(m.mirror.x>=m.ecke.x-1 && m.mirror.x+m.mirror.w<=m.ecke.x+m.ecke.w+1 && m.mirror.y>=m.ecke.y-1 && m.mirror.y+m.mirror.h<=m.ecke.y+m.ecke.h+1, id+' '+w+': Glas liegt im Rahmen');
    ok(SOLL[id]==='buch' ? parseFloat(m.rund)<20 : /50%|^\d{3}/.test(m.rund) || parseFloat(m.rund)>=m.mirror.w/2-1, id+' '+w+': Fläche '+(SOLL[id]==='buch'?'eckig wie eine Seite':'rund')+' ('+m.rund+')');
    ok(m.pic && m.pic.w>=m.mirror.w-2 && m.pic.h>=m.mirror.h-2, id+' '+w+': das Bild der Station füllt das Gerät ('+(m.pic?Math.round(m.pic.w)+' von '+Math.round(m.mirror.w):'kein Bild')+' px)');
    // Glas im Verhältnis zum Rahmen auf jedem Gerät gleich groß (UNICORN-456: auf dem Tablet war es zu klein und saß schief im Ring)
    const soll={fernrohr:.84, lupe:.76, buch:.77}[SOLL[id]], ist=m.mirror.w/m.ecke.w; ok(Math.abs(ist-soll)<.015, id+' '+w+': Glas füllt den Rahmen ('+Math.round(ist*100)+' %)');
    if(SOLL[id]==='lupe' && m.figur) ok(m.figur.x+m.figur.w/2 < m.ecke.x+m.ecke.w/2, id+' '+w+': Figur steht unten links, der Griff zeigt nach rechts unten');
    await c.close();
  }));

  // 2. Beim Ankommen: „Alle da, los!“ mindestens 44 × 44 px (UNICORN-374, auch beim Einhorn).
  //    Die Schrift darauf ist in Lupe und Buch nicht kleiner als in Spiegel und Fernrohr. Jede Skala hat ihre Form, das Horn nur beim Einhorn.
  const SKALA={einhorn:'horn', piraten:'taler', dino:'spuren', ritter:'flammen'};
  for(const [w,h] of [[390,844],[820,1180]]){
    const schrift={};
    await Promise.all(Object.keys(SOLL).map(async id=>{
      const {p, c}=await spiel(id, w, h, {idx:1, phase:'seek'});
      await p.evaluate(()=>{ document.getElementById('pop').hidden=false; }); await p.waitForTimeout(800);   // nach dem Aufploppen (.55 s)
      const k=await p.evaluate(()=>{ const b=document.getElementById('btn-pop'), r=b.getBoundingClientRect(), sk=document.getElementById('skala'), sv=sk.querySelector('svg'), q=sk.getBoundingClientRect();
        return {w:r.width, h:r.height, fs:parseFloat(getComputedStyle(b).fontSize), skala:!sk.hidden && q.height>100, form:sv.getAttribute('data-form')||'horn', horn:!!sv.querySelector('#hornform'), regen:!!sv.querySelector('#regen'), teile:sv.querySelectorAll('clipPath > *').length}; });
      ok(k.w>=44 && k.h>=44, w+' px, '+id+': „Alle da, los!“ beim Ankommen '+Math.round(k.w)+' × '+Math.round(k.h)+' px');
      ok(k.skala && k.form===SKALA[id] && (id==='einhorn' ? k.horn : !k.horn && !k.regen), w+' px, '+id+': eigene Skala „'+k.form+'“'+(id==='einhorn'?' (Horn)':', kein Horn'));
      if(id==='dino') ok(k.teile===24, w+' px, Dino: sechs Fußspuren mit je drei Zehen ('+k.teile+' Teile)');
      if(id==='ritter') ok(k.teile===6, w+' px, Ritter: sechs Flammen ('+k.teile+')');
      schrift[id]=k.fs; await c.close();
    }));
    const klein=Math.min(schrift.einhorn, schrift.piraten);
    ok(schrift.dino>=klein-0.5 && schrift.ritter>=klein-0.5, w+' px: Schrift auf „Alle da, los!“ in Lupe und Buch nicht kleiner als in Spiegel und Fernrohr ('+JSON.stringify(schrift)+')');
  }

  // 3. Zauberbuch: neues Bild = Umblättern (500 ms), mit „weniger Bewegung“ ohne (E1, E2)
  for(const ruhig of [false, true]){
    const {p, c}=await spiel('ritter', 390, 844, {idx:0, phase:'scene'}, {ruhig});
    const a=await p.evaluate(()=>{ const mp=document.getElementById('mirror-pic'); mp.classList.remove('neu'); void mp.offsetWidth; mp.classList.add('neu');
      const s=getComputedStyle(mp.querySelector('svg')); return {name:s.animationName, dauer:s.animationDuration}; });
    if(ruhig) ok(a.name==='none', 'Zauberbuch mit „weniger Bewegung“: kein Umblättern ('+a.name+')');
    else ok(a.name==='umblaettern' && a.dauer==='0.5s', 'Zauberbuch: neues Bild blättert um ('+a.name+', '+a.dauer+')');
    await c.close();
  }

  // 4. Einrichten (UNICORN-478): ruhiger Grund ohne Landschaft, Name und „Zurück zur Tour“ stehen nebeneinander, kein Wort getrennt
  for(const id of Object.keys(SOLL)) for(const w of [390, 320]){
    const c=await b.newContext({viewport:{width:w,height:760}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror',e=>pf.push(id+': '+e.message)); await p.goto(B+'spiel.html?thema='+id+'#einrichten'); await p.waitForSelector('#tab-tour:visible'); await p.evaluate(()=>document.fonts.ready);
    const x=await p.evaluate(()=>{ const h=document.querySelector('.top h1'), k=document.getElementById('tab-tour').getBoundingClientRect(); let rechts=0, zeilen=0;
      h.textContent.split(' ').reduce((ab, wort)=>{ const r=document.createRange(); r.setStart(h.firstChild, ab); r.setEnd(h.firstChild, ab+wort.length); const q=r.getBoundingClientRect(); rechts=Math.max(rechts, q.right); zeilen=Math.max(zeilen, r.getClientRects().length); return ab+wort.length+1; }, 0);
      return {luft:Math.round(k.left-rechts), zeilen, bild:[...document.querySelectorAll('.landschaft')].some(e=>e.getClientRects().length>0)}; });
    ok(x.luft>=8 && x.zeilen===1, id+' bei '+w+' px, Einrichten: Name und „Zurück zur Tour“ berühren sich nicht ('+x.luft+' px)');
    ok(!x.bild, id+' bei '+w+' px, Einrichten: ruhiger Grund ohne Landschaft'); await c.close();
  }

  ok(pf.length===0, 'keine Fehler auf der Seite'+(pf.length?' – '+pf.slice(0,3).join(' | '):''));
  await b.close();
  if(fehler){ console.log(fehler+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
