// Tempo im Spiel auf älteren Tablets (UNICORN-381, HPM-2 E2): Station 2 bei 820 × 1180, Prozessor vierfach gebremst.
// Mindestens 30 Bilder je Sekunde ohne und 20 mit Feier, in allen vier Schatzsuchen. Es zählt die beste von drei Messungen,
// damit ein Ruckler des Test-Rechners nicht zählt. Der Test-Browser hat keinen Grafik-Chip, ein echtes Tablet ist eher schneller.
// Einhorn: Funkel (funkel3d.js) schaltet auf einem langsamen Gerät von selbst auf sparsam. Auf einem schnellen bleibt alles, wie es war.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const tour=id=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',id,'tour.json'),'utf8'));
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
const themen=JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten').map(t=>t.id);
(async()=>{
  const b=await chromium.launch(), pf=[];
  for(const id of themen){
    const c=await b.newContext({viewport:{width:820,height:1180}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([id, pu, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:'a',kinder:6,stationen:pu,strecke:800}));
      localStorage.setItem(sp+'.v1', JSON.stringify({points:pu.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0, idx:1, phase:'seek'})); }, [id, PUNKTE, tour(id).speicher]);
    await p.goto(B+'spiel.html?thema='+id); await p.waitForSelector('#scene-say', {state:'attached'});
    const cdp=await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', {rate:4});
    if(id==='einhorn') await p.waitForFunction(()=>window.Funkel3D && Funkel3D.zustand().aktiv, null, {timeout:15000});
    await p.waitForTimeout(6000);   // so lange braucht Funkel höchstens, um sich anzupassen
    const messen=mit=>p.evaluate(mit=>new Promise(fertig=>{ if(mit) window.__zs.feier.an(90,.5,.4); let n=0; const t0=performance.now(); (function z(t){ n++; if(t-t0<2000) requestAnimationFrame(z); else fertig(Math.round(1000*n/(t-t0))); })(t0); }), mit);
    const ohne=Math.max(await messen(false), await messen(false), await messen(false)), mit=Math.max(await messen(true), await messen(true), await messen(true));
    ok(ohne>=30, id+': mindestens 30 Bilder je Sekunde ('+ohne+')');
    ok(mit>=20, id+': mit Feier mindestens 20 Bilder je Sekunde ('+mit+')');
    if(id==='einhorn'){
      const a=await p.evaluate(()=>{ const z=Funkel3D.zustand(), c=document.querySelector('#funkel3d canvas'); return {z, b:c.width, soll:c.clientWidth*(new DOMMatrix(getComputedStyle(document.getElementById('funkel3d')).transform)).a, voll:c.clientWidth, n:document.querySelectorAll('#funkel3d canvas').length}; });
      ok(a.n===1 && a.b>=a.soll && a.b<a.voll, 'Funkel klein in der Ecke: so viele Punkte wie man sieht ('+a.b+' bei '+Math.round(a.soll)+' px), nicht mehr '+a.voll);
      await p.evaluate(()=>document.getElementById('spiegel-ecke').classList.add('funkel-gross')); await p.waitForTimeout(1500);
      const g=await p.evaluate(()=>({b:document.querySelector('#funkel3d canvas').width, voll:document.querySelector('#funkel3d canvas').clientWidth, bilder:Funkel3D.zustand().bilder})); await p.waitForTimeout(700);
      ok(g.b>=g.voll, 'Funkel spricht groß: volle Zahl der Punkte ('+g.b+')'); ok(await p.evaluate(n=>Funkel3D.zustand().bilder>n+3, g.bilder), 'Funkel bewegt sich weiter');
      ok(await p.evaluate(()=>{ Funkel3D.sprich(()=>.8); return new Promise(r=>setTimeout(()=>r(Funkel3D.zustand().pegel>.5), 600)); }), 'Funkels Mund folgt der Lautstärke weiter');
    }
    await c.close();
  }
  ok(!pf.length, 'keine Fehler auf der Seite'+(pf.length?' – '+pf.slice(0,3).join(' | '):''));
  await b.close(); console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
