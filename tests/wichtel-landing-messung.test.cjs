// Wichtel-Landingpage (UNICORN-231, MAR-99): Trailer meldet wichtel_video_progress 25/50/75 % mit ort landing,
// je Abspielen und Stufe einmal; nach dem Ende zählt neues Abspielen wieder. Schnipsel von Marketer (PR #73), unverändert.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(()=>{ window.__mk=[]; Object.defineProperty(window,'marketer',{configurable:true, get:()=>({track:(n,p)=>window.__mk.push([n,p])}), set:()=>{}}); });
  const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
  await p.goto(B+'/wichtel/index.html', {waitUntil:'load'}); await p.waitForSelector('#trailer', {state:'attached'});
  const spule=schritte=>p.evaluate(schritte=>{ const v=document.getElementById('trailer');
    Object.defineProperty(v,'duration',{configurable:true, get:()=>40}); Object.defineProperty(v,'currentTime',{configurable:true, get:()=>window.__t||0, set:x=>{window.__t=x;}});
    for(const s of schritte){ if(typeof s==='number'){ window.__t=s; v.dispatchEvent(new Event('timeupdate')); } else v.dispatchEvent(new Event(s)); } }, schritte);
  const vp=()=>p.evaluate(()=>window.__mk.filter(e=>e[0]==='wichtel_video_progress'));
  await spule([0, 'play', 6, 11, 21, 21, 31, 39]);
  let l=await vp();
  ok(l.map(e=>e[1].prozent).join()==='25,50,75', 'Trailer: 25, 50, 75 je einmal ('+l.map(e=>e[1].prozent).join()+')');
  ok(l.length>0 && l.every(e=>e[1].ort==='landing' && e[1].produkt==='wichtel'), 'mit ort landing und produkt wichtel');
  await spule(['pause', 'play', 30, 35]);
  ok((await vp()).length===3, 'Pause und weiter zählt nicht doppelt');
  await spule([40, 'ended', 40, 'play', 0, 12]);
  l=await vp();
  ok(l.map(e=>e[1].prozent).join()==='25,50,75,25', 'nach dem Ende zählt neues Abspielen wieder ab 25');
  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
