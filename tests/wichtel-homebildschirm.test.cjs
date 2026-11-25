// Wichtel Bommi (UNICORN-196 Teil 2): App-Datei für den Home-Bildschirm (ohne Browserleiste, auch auf dem iPhone),
// Hinweis „Ohne Leiste“ nur auf iPhone und iPad im Browser, eine gemeinsame Sperre „Bildschirm bleibt an“.
const { chromium, devices } = require('playwright');
const fs=require('fs'), path=require('path');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const APP=path.join(__dirname,'..','app');
const PLAN=()=>{ if(!localStorage.getItem('sj.wichtel')) localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); };

(async()=>{
  // App-Datei: Vollbild, Farben, Symbole vorhanden und in beiden Seiten verlinkt
  const m=JSON.parse(fs.readFileSync(path.join(APP,'wichtel.webmanifest'),'utf8'));
  ok(m.display==='fullscreen' && m.start_url==='wichtel.html' && m.scope==='./', 'App-Datei: Vollbild, startet in der Eltern-Seite');
  ok(m.icons.length>=2 && m.icons.every(i=>fs.existsSync(path.join(APP,i.src))), 'App-Datei: Symbole liegen im Repo');
  ok(fs.existsSync(path.join(APP,'symbol/wichtel-180.png')), 'Symbol für den Home-Bildschirm am iPhone liegt im Repo');
  for(const s of ['wichtel.html','wichtel-kind.html']){
    const h=fs.readFileSync(path.join(APP,s),'utf8');
    ok(h.includes('rel="manifest" href="wichtel.webmanifest"') && h.includes('apple-touch-icon') && h.includes('apple-mobile-web-app-capable'), s+': verweist auf App-Datei und Symbol');
  }
  const laden=fs.readFileSync(path.join(APP,'wichtel-laden.js'),'utf8'), sw=fs.readFileSync(path.join(APP,'sw.js'),'utf8');
  ok(laden.includes("'wichtel.webmanifest'") && sw.includes("'./wichtel.webmanifest'"), 'App-Datei ist bei „Alles herunterladen“ und im Speicher dabei');

  const b=await chromium.launch();
  const fall=async(name, opt, sichtbar, extra)=>{
    const c=await b.newContext(opt);
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(PLAN); if(extra) await c.addInitScript(extra);
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#vorb li', {timeout:15000}).catch(()=>{});
    const v=await p.locator('#home-hinweis').isVisible();
    ok(v===sichtbar, name+': Hinweis „Ohne Leiste“ '+(sichtbar?'sichtbar':'nicht sichtbar'));
    if(sichtbar){
      const hb=await p.locator('#home-hinweis').boundingBox(), lb=await p.locator('#laden').boundingBox().catch(()=>null);
      ok(!lb || hb.y<lb.y, name+': Hinweis steht vor „Alles herunterladen“');
      ok(hb.x>=0 && hb.x+hb.width<=opt.viewport.width+1, name+': Hinweis passt in die Breite');
    }
    ok(errs.length===0, name+': keine Fehler'+(errs.length?': '+errs.join(' | '):''));
    await c.close();
  };
  const iphone=devices['iPhone 13'];
  await fall('iPhone im Browser', {viewport:iphone.viewport, userAgent:iphone.userAgent, isMobile:true, hasTouch:true}, true);
  await fall('iPhone vom Home-Bildschirm', {viewport:iphone.viewport, userAgent:iphone.userAgent, isMobile:true, hasTouch:true}, false,
    ()=>{ Object.defineProperty(navigator,'standalone',{configurable:true, value:true}); });
  await fall('Android-Tablet', {viewport:{width:800,height:1280}, userAgent:'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', isMobile:true, hasTouch:true}, false);
  await fall('Rechner', {viewport:{width:1280,height:800}}, false);

  // Eine gemeinsame Sperre: Vorlesen und Ton fragen nie zwei Sperren zugleich an
  {
    const c=await b.newContext({viewport:{width:820,height:1180}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.__offen=0; window.__max=0; window.__an=0;
      Object.defineProperty(navigator,'wakeLock',{configurable:true, value:{ request(){ window.__an++; window.__offen++; window.__max=Math.max(window.__max, window.__offen);
        const l=new EventTarget(); l.released=false; l.release=()=>{ if(!l.released){ l.released=true; window.__offen--; l.dispatchEvent(new Event('release')); } return Promise.resolve(); };
        return Promise.resolve(l); } }}); });
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html?nr=1&ab=bilder');
    await p.waitForFunction(()=>!document.getElementById('s-bilder').hidden, null, {timeout:10000});
    await p.waitForTimeout(500);
    await p.click('#vorlesen');
    await p.waitForFunction(()=>!window.wichtelTon.paused, null, {timeout:8000}).catch(()=>{});
    await p.waitForTimeout(400);
    const r=await p.evaluate(()=>({offen:window.__offen, max:window.__max, vor:window.wichtelVorlesen.wach()}));
    ok(r.offen===1 && r.max===1 && r.vor, 'Vorlesen: genau eine Sperre „Bildschirm bleibt an“');
    await p.click('#vorlesen');   // aus
    await p.waitForTimeout(2000);
    ok(await p.evaluate(()=>window.__offen===0 && !window.wichtelVorlesen.wach()), 'Vorlesen aus: Sperre wieder frei');
    ok(errs.length===0, 'Sperre: keine Fehler'+(errs.length?': '+errs.join(' | '):''));
    await c.close();
  }
  await b.close();
  console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
