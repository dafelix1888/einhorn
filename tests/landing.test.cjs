// Landingpage „Schatzweg“ von Marketer (UNICORN-22): Varianten, Screenshots, sechs Erzähler-Stimmen, Rechtslinks, Funkel.
const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs=[];
  const c=await b.newContext({viewport:{width:393,height:852}});
  await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
  await c.addInitScript(()=>{ window.__ev=[]; window.marketer={track:(n,p)=>window.__ev.push([n,p||{}])}; HTMLMediaElement.prototype.play=function(){ Object.defineProperty(this,'paused',{value:false,configurable:true}); return Promise.resolve(); }; });
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  const html=await (await p.request.get(B+'landing.html')).text();
  const pfade=[...new Set(html.match(/landing\/[a-z0-9\/_.-]+/g)||[])];
  ok(pfade.filter(x=>x.endsWith('.webp')).length===3 && pfade.filter(x=>x.endsWith('.mp3')).length===6, 'Seite verweist auf 3 Screenshots und 6 Stimmen');
  for(const x of pfade){ const r=await p.request.get(B+x); ok(r.status()===200 && (await r.body()).length>1000, x+' wird geliefert'); }
  { const r=await p.request.get(B+'landing/2-party.webp'); ok(require('crypto').createHash('sha256').update(await r.body()).digest('hex')==='6b3393391e57c65b2976cc5d045effe23183df8a84f614ed73a7eda8b80b004c', 'Party-Bild ist die Fassung von Marketer (UNICORN-55)'); }
  for(const v of ['a','b']){
    await p.goto(B+'landing.html?v='+v); await p.waitForTimeout(500);
    ok(await p.locator('main:not([hidden])').count()===1, 'Variante '+v+' sichtbar');
  }
  ok(await p.locator('main:not([hidden]) .funkel-buehne').count()===1, 'Funkel steht über der Hörprobe');
  ok(await p.locator('footer a[href="impressum.html"]').count()===1 && await p.locator('footer a[href="datenschutz.html"]').count()===1, 'Impressum und Datenschutz unten');
  ok(/Schatzweg/.test(await p.title()+await p.locator('body').innerText()), 'Name Schatzweg auf der Seite');
  const st=p.locator('main:not([hidden]) [data-figur]').first();
  const figur=await st.getAttribute('data-figur'); await st.scrollIntoViewIfNeeded(); await st.click(); await p.waitForTimeout(200);
  ok((await p.evaluate(()=>__ev)).some(e=>e[0]==='hoerprobe_played' && e[1].figur), 'Erzähler-Stimme meldet hoerprobe_played mit Figur ('+figur+')');
  // UNICORN-190 (MAR-84): Hinweis auf Wichtel Bommi, Test von Marketer
  for(const v of ['a','b']){
    await p.goto(B+'landing.html?v='+v); await p.waitForTimeout(300);
    const h=p.locator('.neu a');
    ok(await h.count()===1 && (await h.getAttribute('href')).startsWith('/wichtel/'), 'Variante '+v+': Hinweis auf Wichtel Bommi führt auf /wichtel/');
    const bb=await h.boundingBox(); ok(bb && bb.y+bb.height<=852, 'Variante '+v+': Hinweis im ersten Bildschirm');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=393, 'Variante '+v+': kein Seitwärts-Scrollen');
  }
  await p.evaluate(()=>{ document.querySelector('.neu a').addEventListener('click',e=>e.preventDefault()); });
  await p.click('.neu a');
  ok((await p.evaluate(()=>__ev)).some(e=>e[0]==='cta_clicked' && e[1].ziel==='wichtel'), 'Hinweis meldet cta_clicked mit ziel wichtel');
  // UNICORN-313 (MAR-121): drei Material-Wege in beiden Varianten, dieselben Namen wie in der App
  for(const v of ['a','b']){
    await p.goto(B+'landing.html?v='+v); await p.waitForTimeout(300);
    const w=p.locator('main:not([hidden]) [data-abschnitt="material-wege"]');
    ok(await w.count()===1 && (await w.locator('.weg b').allInnerTexts()).join()==='Ganz digital,Gemischt,Alles kaufen' && /je Kind/.test(await w.innerText()), 'Variante '+v+': „Material: drei Wege“ mit Preis je Kind');
  }
  for(const s of ['einhorn-schatzsuche','schatzsuche-kindergeburtstag']){
    const t=await (await p.request.get(B+'../ideen/'+s+'.html')).text();
    ok(['„Ganz digital“','„Gemischt“','„Alles kaufen“'].every(x=>t.split(x).length>=3), s+': Material-Wege in der Antwort und in den Daten für Google');
  }
  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
