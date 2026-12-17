// Überschrift am Schluss (UNICORN-327): „Der Schatz erscheint!“ steht nur da, wenn an der letzten Station wirklich ein Schatz liegt.
// Alle Themen mit Material-Weg, jede Wahl an der letzten Station, dazu Partys mit „Gemischt“ ohne gespeicherte Wahl.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B='http://localhost:8765/app/', T=path.join(__dirname,'../app/themen');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const SCHATZ='Der Schatz erscheint!';
(async()=>{
  const b=await chromium.launch(), pf=[];
  const themen=fs.readdirSync(T).filter(id=>id!=='probe' && fs.existsSync(path.join(T,id,'tour.json'))).map(id=>[id, JSON.parse(fs.readFileSync(path.join(T,id,'tour.json'),'utf8'))])
    .filter(([,t])=>t.material && t.material.gemischt && t.material.digital && t.material.kauf);
  ok(['einhorn','piraten','dino','ritter'].every(x=>themen.some(([id])=>id===x)), 'Themen mit Material-Weg: '+themen.map(x=>x[0]).join(', '));
  for(const [id, t] of themen){
    const letzte=t.stationen.length-1, D=t.material.digital.spiel;
    const titel=async (material, je, bunt)=>{
      const c=await b.newContext({viewport:{width:390,height:844}, reducedMotion:'reduce'});
      await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
      const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message));
      await p.goto(B+'recht.js');
      await p.evaluate(([id,n,sp,material,je,bunt])=>{ const st=Array.from({length:n},(_,i)=>({lat:53.55+i*0.001,lng:10,name:'Ort '+i}));
        localStorage.setItem('sj.einfuehrung','fertig'); localStorage.setItem('sj.vorschau.material','1');
        localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:'a',kinder:6,stationen:st,strecke:900}));
        localStorage.setItem('sj.party.'+id, JSON.stringify({format:1,thema:id,kind:{name:'Mia',alter:6},kinder:6,datum:'2027-03-01',start:'15:00',material,materialJe:je}));
        localStorage.setItem(sp+'.v1', JSON.stringify({points:st,radius:15,showTest:true,autoSag:false,variante:'a',idx:n-1,phase:'end',step:0,bunt})); }, [id,letzte+1,t.speicher,material,je,bunt]);
      await p.goto(B+'spiel.html?thema='+id); await p.waitForFunction(()=>window.__zs && document.getElementById('scene-title').textContent); await p.waitForTimeout(bunt ? 2200 : 300);   // die Urkunde kommt kurz nach dem letzten Tipp
      const r=await p.evaluate(()=>({ph:__zs.state().phase, t:document.getElementById('scene-title').textContent})); await c.close();
      return r.ph==='end' ? r.t : 'falsche Phase '+r.ph;
    };
    const je=w=>({[letzte]:w});
    for(const [name, m, j] of [['ohne Material-Weg'],['„Alles kaufen“','kauf'],['„Gemischt“, letzte Station „Kaufen“','gemischt',je('kauf')]]){
      const x=await titel(m, j, 0); ok(x===SCHATZ, id+', '+name+': „'+x+'“'); }
    for(const [name, m, j] of [['„Ganz digital“','digital'],['„Gemischt“, letzte Station „Digital“','gemischt',je('digital')]]){
      const x=await titel(m, j, 0), y=await titel(m, j, D.bunt.teile); ok(x===D.bunt.titel && y===D.urkunde.titel, id+', '+name+': „'+x+'“, danach „'+y+'“'); }
    const o=await titel('gemischt', undefined, 0);
    ok(o===D.endeTitel && o!==SCHATZ, id+', „Gemischt“ ohne gespeicherte Wahl: „'+o+'“ statt „'+SCHATZ+'“');
  }
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.log('FEHL '+e.message); process.exit(1); });
