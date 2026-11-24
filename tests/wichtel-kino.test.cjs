// Wichtel Bommi (UNICORN-196): Kinder-Ansicht als „Kino“. Startknopf öffnet das Vollbild, „Erwachsene“ beendet es,
// wer es anders verlässt, sieht „Vollbild“. Bildschirm bleibt an, solange Video oder Vorlesen läuft (Wake Lock, hier nachgebaut).
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
// Wake Lock gibt es im Test-Browser nicht zuverlässig: nachbauen und mitschreiben
const WACH=()=>{ window.__wach=[]; let n=0;
  Object.defineProperty(navigator, 'wakeLock', { configurable:true, value:{ request(t){ const id=++n; window.__wach.push('an'+id);
    const l=new EventTarget(); l.released=false; l.type=t; l.release=()=>{ if(!l.released){ l.released=true; window.__wach.push('aus'+id); l.dispatchEvent(new Event('release')); } return Promise.resolve(); };
    return Promise.resolve(l); } } }); };
const wach=p=>p.evaluate(()=>{ const a=window.__wach||[]; let offen=0; a.forEach(x=>{ offen+=x.startsWith('an')?1:-1; }); return offen>0; });
const voll=p=>p.evaluate(()=>!!document.fullscreenElement);

(async()=>{
  const b=await chromium.launch({ args:['--autoplay-policy=no-user-gesture-required'] });
  for(const [name, vp] of [['Tablet',{width:820,height:1180}],['Quer',{width:1180,height:820}],['Handy',{width:390,height:844}]]){
    const c=await b.newContext({viewport:vp});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(WACH);
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html?nr=1');
    await p.waitForSelector('#start:not([hidden])', {timeout:10000});
    ok(!(await voll(p)) && await p.locator('#kino-vollbild').isHidden(), name+': vor dem Start kein Vollbild, kein Knopf');
    await p.evaluate(()=>{ document.getElementById('video').muted=true; });
    await p.click('#start');
    await p.waitForFunction(()=>!!document.fullscreenElement, null, {timeout:3000}).catch(()=>{});
    ok(await voll(p), name+': Tipp auf den Startknopf öffnet das Vollbild');
    await p.waitForFunction(()=>!document.getElementById('video').paused, null, {timeout:8000}).catch(()=>{});
    await p.waitForTimeout(200);
    ok(await wach(p), name+': Video läuft, Bildschirm bleibt an');
    await p.evaluate(()=>document.getElementById('video').pause());
    await p.waitForTimeout(2000);
    ok(!(await wach(p)), name+': Video pausiert, Bildschirm wieder frei');
    // Vollbild anders verlassen (Wischgeste, Esc): kleiner Knopf „Vollbild“
    await p.evaluate(()=>document.exitFullscreen());
    await p.waitForFunction(()=>!document.fullscreenElement, null, {timeout:3000}).catch(()=>{});
    ok(await p.locator('#kino-vollbild').waitFor({state:'visible', timeout:2000}).then(()=>true, ()=>false), name+': Vollbild verlassen, Knopf „Vollbild“ erscheint');
    const kb=await p.locator('#kino-vollbild').boundingBox(), eb=await p.locator('#erw').boundingBox();
    ok(kb && eb && (kb.x+kb.width<eb.x || eb.x+eb.width<kb.x), name+': „Vollbild“ und „Erwachsene“ überdecken sich nicht');
    // Bildergeschichte mit Vorlesen
    await p.evaluate(()=>{ const v=document.getElementById('video'); v.dispatchEvent(new Event('ended')); });
    await p.waitForFunction(()=>!document.getElementById('s-bilder').hidden, null, {timeout:10000});
    await p.waitForTimeout(600);
    await p.click('#vorlesen');
    await p.waitForFunction(()=>!window.wichtelTon.paused, null, {timeout:8000}).catch(()=>{});
    await p.waitForTimeout(200);
    ok(await wach(p), name+': Vorlesen läuft, Bildschirm bleibt an');
    await p.click('#kino-vollbild');
    await p.waitForFunction(()=>!!document.fullscreenElement, null, {timeout:3000}).catch(()=>{});
    ok(await voll(p) && await p.locator('#kino-vollbild').isHidden(), name+': Knopf „Vollbild“ holt das Vollbild zurück und verschwindet');
    await p.waitForTimeout(300);
    ok(await p.evaluate(()=>!window.wichtelTon.paused), name+': Vorlesen läuft beim Wechsel ins Vollbild weiter');
    await p.click('#vorlesen');   // aus
    await p.waitForTimeout(2000);
    ok(!(await wach(p)), name+': Vorlesen aus, Bildschirm wieder frei');
    if(name==='Tablet'){
      // Ende der Geschichte: zwischen den Seiten bleibt der Bildschirm an, nach der Schluss-Seite wird er frei
      await p.evaluate(()=>{ window.wichtelTon.defaultPlaybackRate=16; window.wichtelTon.playbackRate=16; });
      await p.click('#vorlesen');
      let zwischendurch=true;
      for(let i=0;i<40;i++){ await p.waitForTimeout(500); if(await p.evaluate(()=>document.getElementById('s-bilder').classList.contains('am-schluss'))) break; if(!(await wach(p))) zwischendurch=false; }
      ok(await p.evaluate(()=>document.getElementById('s-bilder').classList.contains('am-schluss')), name+': Vorlesen blättert bis zur Schluss-Seite');
      ok(zwischendurch, name+': zwischen den Seiten bleibt der Bildschirm an');
      await p.waitForTimeout(4600);
      ok(!(await wach(p)), name+': nach der Schluss-Seite Bildschirm wieder frei');
    }
    // „Erwachsene“ (2 Sekunden halten) beendet das Vollbild
    if(!(await voll(p))){ await p.click('#kino-vollbild').catch(()=>{}); await p.waitForTimeout(300); }
    const e=await p.locator('#erw').boundingBox();
    await p.mouse.move(e.x+e.width/2, e.y+e.height/2); await p.mouse.down(); await p.waitForTimeout(2300); await p.mouse.up();
    await p.waitForURL(/wichtel\.html/, {timeout:5000}).catch(()=>{});
    ok(/wichtel\.html/.test(p.url()) && !(await voll(p)), name+': „Erwachsene“ halten führt zurück, kein Vollbild mehr');
    ok(errs.length===0, name+': keine Fehler auf der Seite'+(errs.length?': '+errs.join(' | '):''));
    await c.close();
  }
  { // Gerät ohne Vollbild und ohne Wake Lock (iPhone-Safari): kein Fehler, kein Knopf
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(()=>{ delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; Object.defineProperty(navigator,'wakeLock',{configurable:true, value:undefined}); });
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html?nr=1');
    await p.waitForSelector('#start:not([hidden])', {timeout:10000});
    await p.evaluate(()=>{ document.getElementById('video').muted=true; });
    await p.click('#start');
    await p.waitForFunction(()=>!document.getElementById('video').paused, null, {timeout:8000}).catch(()=>{});
    ok(await p.evaluate(()=>!document.getElementById('video').paused), 'Ohne Vollbild: Video startet trotzdem');
    ok(await p.locator('#kino-vollbild').count()===0, 'Ohne Vollbild: kein toter Knopf');
    ok(errs.length===0, 'Ohne Vollbild und Wake Lock: keine Fehler'+(errs.length?': '+errs.join(' | '):''));
    await c.close();
  }
  await b.close();
  console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
