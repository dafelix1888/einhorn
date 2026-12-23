// Landingpage „Schatzweg“ von Marketer (UNICORN-22): Screenshots, sechs Erzähler-Stimmen, Rechtslinks, Funkel.
// Seit MAR-145 nur noch eine Fassung (Überschriften-Test beendet) und der Steckbrief auf dem ersten Bildschirm (HPM-2 A8).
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
  for(const v of ['a','b']){   // alte Links mit ?v=b zeigen dieselbe Seite
    await p.goto(B+'landing.html?v='+v); await p.waitForTimeout(500);
    ok(await p.locator('main').count()===1 && await p.locator('main[data-variant="a"]:not([hidden])').count()===1, '?v='+v+' zeigt die eine Fassung');
  }
  ok(await p.locator('main:not([hidden]) .funkel-buehne').count()===1 && await p.locator('.funkel-bild').isHidden(), 'Funkel steht oben, das gezeichnete Bild ist der Bühne gewichen');
  ok(await p.locator('footer a[href="impressum.html"]').count()===1 && await p.locator('footer a[href="datenschutz.html"]').count()===1, 'Impressum und Datenschutz unten');
  ok(/Schatzweg/.test(await p.title()+await p.locator('body').innerText()), 'Name Schatzweg auf der Seite');
  const st=p.locator('main:not([hidden]) [data-figur]').first();
  const figur=await st.getAttribute('data-figur'); await st.scrollIntoViewIfNeeded(); await st.click(); await p.waitForTimeout(200);
  ok((await p.evaluate(()=>__ev)).some(e=>e[0]==='hoerprobe_played' && e[1].figur), 'Erzähler-Stimme meldet hoerprobe_played mit Figur ('+figur+')');
  // MAR-145 (HPM-2 A8): erster Bildschirm in fester Reihenfolge, kein Hinweis auf ein anderes Abenteuer darüber (MAR-149)
  await p.goto(B+'landing.html'); await p.waitForTimeout(300);
  ok(await p.locator('.neu').count()===0, 'kein Hinweis auf ein anderes Abenteuer über der Überschrift');
  const oben=await p.evaluate(()=>['h1','.held .sub','[data-steckbrief]','[data-hauptknopf]','.held .kopf-figur .hoer'].map(s=>{ const e=document.querySelector('main '+s); return e ? e.getBoundingClientRect().top : -1; }));
  ok(oben.slice(0,4).every((y,i)=>y>=0 && (i===0 || y>oben[i-1])) && oben[4]>=0 && oben[4]<oben[1], 'Reihenfolge oben: Überschrift mit Figur und Knopf zum Anhören, Geschichte, Steckbrief, Hauptknopf (MAR-154)');
  ok((await p.locator('[data-steckbrief] dt').allInnerTexts()).join()==='Für,Dauer,Aufwand,Kosten', 'Steckbrief mit Für, Dauer, Aufwand, Kosten');
  ok(/Kostenlos/.test(await p.locator('.held').innerText()), '„Kostenlos“ steht auf dem ersten Bildschirm');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=393, 'kein Seitwärts-Scrollen');
  await p.evaluate(()=>{ __ev=[]; document.querySelector('[data-hauptknopf]').addEventListener('click',e=>e.preventDefault()); });
  await p.click('[data-hauptknopf]');
  ok((await p.evaluate(()=>__ev)).some(e=>e[0]==='cta_clicked' && e[1].ziel==='planer' && e[1].variant==='a'), 'Hauptknopf meldet cta_clicked mit ziel planer und variant a');
  // UNICORN-313 (MAR-121), UNICORN-404: fünf Material-Wege, dieselben Namen wie in der App
  { const w=p.locator('main [data-abschnitt="material-wege"]');
    ok(await w.count()===1 && (await w.locator('.weg b').allInnerTexts()).join()==='Ganz digital,Alles selbst machen,Gemischt,Alles kaufen,Auf Papier' && /je Kind/.test(await w.innerText()), '„Material: fünf Wege“ mit Preis je Kind'); }
  for(const s of ['einhorn-schatzsuche','schatzsuche-kindergeburtstag']){
    const t=await (await p.request.get(B+'../ideen/'+s+'.html')).text();
    ok(['„Ganz digital“','„Gemischt“','„Alles kaufen“'].every(x=>t.split(x).length>=3), s+': Material-Wege in der Antwort und in den Daten für Google');
  }
  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
