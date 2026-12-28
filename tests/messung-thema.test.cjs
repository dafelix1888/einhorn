// Jedes Ereignis der Schatzsuche nennt sein Abenteuer (UNICORN-323, MAR-138): thema = Kennung aus themen/index.json.
// m.js ist hier ein Nachbau mit derselben Regel: ohne data-auto="off" sendet es „visit“ von selbst. So fällt ein doppelter Besuch auf.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const MJS=`(function(){ var s=document.currentScript;
  function track(n,p){ var l=JSON.parse(sessionStorage.getItem('ev')||'[]'); l.push([n,p||{}]); sessionStorage.setItem('ev', JSON.stringify(l)); }
  window.marketer={track:track}; if(s.dataset.auto!=='off') track('visit'); })();`;
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(){
    const c=await b.newContext({viewport:{width:393,height:852}}), direkt=[];
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>{
      if(/m\.js$/.test(r.request().url())) return r.fulfill({status:200, contentType:'text/javascript', body:MJS});
      if(r.request().method()==='POST') direkt.push(JSON.parse(r.request().postData()));
      return r.fulfill({status:204, headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}}); });
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; window.MK_TEST=true; HTMLMediaElement.prototype.play=function(){ this.dispatchEvent(new Event('play')); return Promise.resolve(); }; });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.direkt=direkt;
    p.ev=n=>p.evaluate(n=>JSON.parse(sessionStorage.getItem('ev')||'[]').filter(x=>x[0]===n).map(x=>x[1]), n);
    p.leer=()=>p.evaluate(()=>sessionStorage.removeItem('ev'));
    return p;
  }
  const einmal=(l,th)=>l.length===1 && l[0].thema===th;
  for(const th of ['einhorn','piraten']){
    const p=await seite();
    for(const s of ['planer','party']){
      await p.goto(B+s+'.html?thema='+th); await p.waitForTimeout(400);
      ok(einmal(await p.ev('visit'),th), th+': '+s+'.html sendet genau einen visit mit thema');
      await p.leer();
    }
    await p.evaluate(t=>{ Party.speichern({format:1,thema:t,kind:{name:'X',alter:5}}); Party.speichern(Party.lesen(t)); }, th);
    ok(einmal(await p.ev('party_created'),th), th+': party_created');
    await p.evaluate(()=>localStorage.clear()); await p.goto(B+'#/abenteuer/'+th); await p.waitForTimeout(800); await p.leer();
    await p.locator('#probe:visible,[data-probe]:visible').first().click(); await p.waitForTimeout(200);
    // Mit Trailer (UNICORN-357) startet der Knopf den Trailer: trailer_started statt hoerprobe_played
    const mitTrailer=!!JSON.parse(fs.readFileSync(path.join(__dirname,'..','app/themen/index.json'),'utf8')).themen.find(x=>x.id===th && x.trailer), probeEv=mitTrailer ? 'trailer_started' : 'hoerprobe_played';
    if(mitTrailer) await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem('ev')||'[]').some(x=>x[0]==='trailer_started'), null, {timeout:5000}).catch(()=>{});
    ok(einmal(await p.ev(probeEv),th), th+': '+probeEv+' mit dem Thema');
    await p.goto(B+'spiel.html?thema='+th); await p.waitForTimeout(800);
    await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(400);
    const akt=p.direkt.filter(x=>x.name==='activated');
    ok(akt.length===1 && akt[0].properties.thema===th && akt[0].properties.rolle==='eltern' && 'route' in akt[0].properties, th+': activated mit thema, Rolle und Route bleiben');
    await p.context().close();
  }
  const p=await seite();
  for(const s of ['planer','party']){ await p.goto(B+s+'.html'); await p.waitForTimeout(400); ok(einmal(await p.ev('visit'),'einhorn'), s+'.html ohne Angabe zählt als Einhorn'); await p.leer(); }
  await p.evaluate(()=>Konto.mkMelden('signup')); ok(einmal(await p.ev('signup'),'einhorn'), 'signup auf der Party-Seite nennt das Abenteuer');
  await p.goto(B+'index.html'); await p.waitForTimeout(400);
  const v=await p.ev('visit'); ok(v.length===1 && !('thema' in v[0]), 'Auswahl: ein visit, ohne thema');
  await p.leer(); await p.evaluate(()=>Konto.mkMelden('signup')); ok(!('thema' in (await p.ev('signup'))[0]), 'signup auf der Auswahl: kein geratenes Thema');
  await p.goto(B+'wichtel.html'); await p.waitForTimeout(400);
  if(await p.evaluate(()=>!!(window.Konto&&Konto.mkMelden))){ await p.leer(); await p.evaluate(()=>Konto.mkMelden('signup',{herkunft:'wichtel'})); const w=await p.ev('signup'); ok(w.length===1 && !('thema' in w[0]) && w[0].herkunft==='wichtel', 'Wichtel-Bereich unverändert'); }
  ok(/track\('route_planned', SCHNELL \? \{thema:thema, weg:'schnell'\} : \{thema:thema\}\)/.test(fs.readFileSync(path.join(__dirname,'../app/planer.js'),'utf8')), 'route_planned nennt das Abenteuer, im Schnellstart dazu den Weg (Planer, UNICORN-492)');
  ok(errs.length===0, 'keine Seitenfehler '+errs.join());
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
