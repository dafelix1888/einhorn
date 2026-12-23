// Feier und Bewegung je Schatzsuche (UNICORN-362, HPM-2 H2, H5, H6, E2):
// Einhorn Sterne und Funkeln, Piraten Goldtaler und Schaukeln, Dino Farnblätter und Stampfen, Ritter Funken und Flackern.
// Geprüft bei 390 px: gleiche Zahl der Teile, gleicher Startpunkt und gleiche Dauer in allen vier, eigene Farben je Thema,
// das Gerät macht bei der Feier seine Bewegung (600 ms), mit „weniger Bewegung“ läuft nichts davon.
// Dazu eine kurze Messung mit vierfach gebremster CPU (älteres Tablet): Bilder je Sekunde während der großen Schluss-Feier.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=id=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',id,'tour.json'),'utf8'));
const SOLL={einhorn:['sterne','funkeln','feier-funkeln'], piraten:['taler','schaukeln','feier-schaukeln'], dino:['farn','stampfen','feier-stampfen'], ritter:['funken','flackern','feier-flackern']};
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function spiel(id, ruhig){
    const c=await b.newContext({viewport:{width:390,height:844}, reducedMotion:ruhig?'reduce':'no-preference'});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([id, punkte, sp])=>{ localStorage.clear();
      localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0, idx:1, phase:'seek'}));
    }, [id, PUNKTE, tour(id).speicher]);
    await p.goto(B+'spiel.html?thema='+id); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(700);
    return {p, c};
  }
  // Eine Feier auslösen und bis zum Ende zählen: Teile, Startpunkte, Bilder bis zum Ende, Farben, Bewegung des Geräts
  const feiern=p=>p.evaluate(()=>new Promise(fertig=>{
    const F=window.__zs.feier, konf=(F.an(90, .5, .4), F.teile());
    const e=document.getElementById('spiegel-ecke'), cvs=document.getElementById('konfetti');
    const teile=konf.length, start=new Set(konf.map(k=>Math.round(k.x)+'/'+Math.round(k.y))).size, farben=[...new Set(konf.map(k=>k.f.toUpperCase()))].sort();
    const anim=getComputedStyle(e).animationName, dauer=getComputedStyle(e).animationDuration, klasse=e.classList.contains('feiert');
    let bilder=0; (function zaehle(){ if(cvs.hidden) return fertig({teile, start, farben, anim, dauer, klasse, bilder, art:F.art, bewegung:e.getAttribute('data-bewegung')}); bilder++; requestAnimationFrame(zaehle); })();
  }));

  // 1. Je Thema: eigene Feier und Bewegung, gleiche Zahl und Dauer
  const erg={};
  for(const id of Object.keys(SOLL)){
    const sp=tour(id).spiel||{};
    ok(sp.feier===SOLL[id][0] && sp.bewegung===SOLL[id][1], id+': tour.json nennt Feier „'+sp.feier+'“ und Bewegung „'+sp.bewegung+'“');
    const {p, c}=await spiel(id, false), m=await feiern(p); erg[id]=m;
    ok(m.art===SOLL[id][0] && m.bewegung===SOLL[id][1], id+': im Spiel läuft '+m.art+' mit '+m.bewegung);
    ok(m.teile===90 && m.start===1, id+': 90 Teile, alle vom selben Punkt ('+m.teile+', '+m.start+' Startpunkt)');
    ok(m.farben.length===5, id+': fünf Farben der Teile ('+m.farben.join(' ')+')');
    ok(m.klasse && m.anim===SOLL[id][2] && m.dauer==='0.6s', id+': das Gerät macht bei der Feier „'+m.anim+'“ ('+m.dauer+')');
    const mehr=await p.evaluate(()=>{ window.__zs.feier.an(90,.5,.4); return document.getAnimations().filter(a=>{ const x=a.effect && a.effect.target; return a.playState==='running' && a.effect.getTiming().iterations===Infinity && x && x.getClientRects().length && !x.closest('#spiegel-ecke'); }).map(a=>a.effect.target.id||String(a.effect.target.className)).slice(0,5); });   // Dauer-Bewegungen; ein einmaliges Einblenden von Text zählt nicht
    ok(mehr.length===0, id+': während der Feier bewegen sich nur Feier und Gerät (H5)'+(mehr.length?' – auch '+mehr.join(', '):''));
    await c.close();
  }
  const bilder=Object.values(erg).map(m=>m.bilder);
  ok(Math.max(...bilder)-Math.min(...bilder)<=2, 'Feier dauert in allen vier gleich lang ('+bilder.join(', ')+' Bilder)');
  const alleFarben=Object.entries(erg).map(([id,m])=>m.farben.join(' '));
  ok(new Set(alleFarben).size===4, 'keine zwei Themen haben dieselben Farben der Feier');

  // 2. Funkeln im Gerät bewegt sich je Thema anders (Stand der Sterne zu zwei Zeitpunkten)
  for(const id of ['piraten','dino']){
    const {p, c}=await spiel(id, false);
    const v=await p.evaluate(()=>{ const F=window.__zs.feier, a=F.jetzt(200), z=F.jetzt(80); return {a, z, t1:F.twinkeln(F.sterne[0],100), t2:F.twinkeln(F.sterne[0],600)}; });
    if(id==='piraten') ok(Math.abs(v.a.dreh)>0.01 && v.t1===v.t2, 'Piraten: die Sterne schaukeln, statt zu funkeln');
    else ok(v.z.dy>0 && v.z.gr>1, 'Dino: die Sterne stampfen');
    await c.close();
  }

  // 3. Mit „weniger Bewegung“: keine Feier, keine Bewegung des Geräts (E2)
  for(const id of ['einhorn','ritter']){
    const {p, c}=await spiel(id, true);
    const r=await p.evaluate(()=>{ const F=window.__zs.feier; F.an(90,.5,.4); const e=document.getElementById('spiegel-ecke'); return {teile:F.teile().length, sicht:!document.getElementById('konfetti').hidden, klasse:e.classList.contains('feiert'), anim:getComputedStyle(e).animationName, raf:F.raf()}; });
    ok(r.teile===0 && !r.sicht && !r.klasse && r.anim==='none', id+' mit „weniger Bewegung“: keine Feier, das Gerät steht still');
    ok(r.raf===null, id+' mit „weniger Bewegung“: das Funkeln im Gerät steht still');
    await c.close();
  }

  // 4. Älteres Tablet (CPU vierfach gebremst): große Schluss-Feier (160 + 2 × 120 Teile), Bilder je Sekunde mit und ohne Feier.
  // Das Einhorn hat eine 3D-Figur. Sie passt sich in den ersten Sekunden an ein langsames Gerät an (UNICORN-381), so lange wird gewartet.
  const messen=(p, mit)=>p.evaluate(mit=>new Promise(fertig=>{
    if(mit){ const F=window.__zs.feier; F.an(160,.5,.3); setTimeout(()=>{ F.an(120,.2,.35); F.an(120,.8,.35); }, 500); }
    const t=[]; const t0=performance.now(); (function z(n){ t.push(n); if(n-t0<2000) requestAnimationFrame(z); else { const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b); fertig({fps:Math.round(1000*(t.length-1)/(t[t.length-1]-t[0])), p95:Math.round(d[Math.floor(d.length*.95)])}); } })(t0);
  }), mit);
  for(const id of Object.keys(SOLL)){
    const {p, c}=await spiel(id, false);
    const cdp=await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', {rate:4}); if(id==='einhorn') await p.waitForTimeout(6000);
    const ohne=await messen(p, false), mit=await messen(p, true);
    console.log('info  '+id+' bei 4-fach gebremster CPU: '+mit.fps+' Bilder je Sekunde mit Feier (95 % unter '+mit.p95+' ms), ohne Feier '+ohne.fps);
    if(id==='einhorn') ok(mit.fps>=20, id+': Feier läuft auch gebremst flüssig ('+mit.fps+' Bilder je Sekunde, UNICORN-381)');
    else ok(mit.fps>=24, id+': Feier läuft auch gebremst flüssig ('+mit.fps+' Bilder je Sekunde)');
    await c.close();
  }

  ok(pf.length===0, 'keine Fehler auf der Seite'+(pf.length?' – '+pf.slice(0,3).join(' | '):''));
  await b.close();
  if(fehler){ console.log(fehler+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
