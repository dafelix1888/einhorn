// Zustände nach einem Muster (UNICORN-182): Lädt (Platzhalter erst nach 300 ms), Fehler (ein Satz, „Noch einmal versuchen“,
// rohe Meldung nur an fehler.js), ohne Internet ein eigener Satz. Teil 1: Einhorn-Seiten Party, Danke, Vorausgeher,
// Einladung, Planer, Spiel laden. Übersicht und Wichtel folgen (Teil 2).
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const APP=path.join(__dirname,'..','app');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

// ---------- Im Code ----------
const SEITEN=['party.html','danke.html','vorausgeher.html','einladung.html','planer.html'];
for(const s of SEITEN){
  const h=lies(s), b=h.indexOf('href="basis.css"'), z=h.indexOf('<script src="zustand.js"></script>');
  ok(b>0 && z>b && z<h.indexOf('</head>'), s+': zustand.js im Kopf nach basis.css');
  ok(!/<p class="leise">(Lädt|Party wird geholt|Einladung wird geladen) …<\/p>/.test(h), s+': kein „Lädt …“ als blanker Text mehr');
  ok(!/innerHTML=[^;]*e\.message/.test(h), s+': keine rohe Meldung auf dem Bildschirm');
}
ok(!/e\.message[^;]*\)\s*;\s*\}\);\s*$/m.test(lies('tour-laden.js')) && !/\(\'\+String\(e\.message/.test(lies('tour-laden.js')), 'tour-laden.js: keine rohe Meldung auf dem Bildschirm');
ok(!/status\(String\(e\.message/.test(lies('planer.js')) && !/lässt sich nicht laden: '\+e\.message/.test(lies('planer.js')), 'planer.js: keine rohe Meldung im Status');
const css=lies('basis.css');
ok(/\.zustand-laedt\{[^}]*animation:zustand-zeigen 0s 300ms both/.test(css) && /@keyframes zustand-zeigen\{from\{visibility:hidden\}\}/.test(css), 'basis.css: Platzhalter erst nach 300 ms, Platz sofort reserviert');
ok(/@media \(prefers-reduced-motion:reduce\)\{ \.zustand-laedt i\{animation:none\} \}/.test(css), 'basis.css: Platzhalter ohne Puls bei weniger Bewegung');
ok(lies('sw.js').includes("'./zustand.js'"), 'Service Worker: zustand.js im Vorrat');
ok(!/wichtel/i.test(lies('zustand.js')), 'zustand.js nennt kein Abenteuer beim Namen');

const party={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
const plan={format:1,thema:'einhorn',variante:'a',kinder:6,strecke:1200,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001,lng:10+i*.001,name:'Ort '+i}))};
const ROH=/HTTP|Error|undefined|Failed|fetch|JSON|tour\.json/;

(async()=>{
  const b=await chromium.launch(), pagefehler=[];
  async function geraet(opt){
    const c=await b.newContext(Object.assign({viewport:{width:390,height:844}}, opt||{}));
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.__gemeldet=[]; window.FehlerMelden=function(m,q){ window.__gemeldet.push(String(m)); }; });
    const p=await c.newPage(); p.on('pageerror', e=>pagefehler.push(p.url().split('/').pop()+': '+e.message));
    await p.goto(B+'/app/impressum.html');
    await p.evaluate(([a,x])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(a)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(x)); }, [party, plan]);
    return {c, p};
  }
  const kaputt=(c, muster, art)=>c.route(muster, r=> art==='weg' ? r.abort('internetdisconnected') : r.fulfill({status:500, body:'kaputt'}));

  // ---------- Fehler: Server antwortet mit 500 ----------
  const FEHLER=[
    ['party.html', '/app/party.html?thema=einhorn', '**/themen/einhorn/tour.json*', '.zustand-fehler'],
    ['vorausgeher.html', '/app/vorausgeher.html?thema=einhorn', '**/themen/einhorn/tour.json*', '.zustand-fehler'],
    ['spiel.html', '/app/spiel.html?thema=einhorn', '**/themen/einhorn/tour.json*', '.zustand-fehler'],
  ];
  for(const art of ['500','weg']){
    for(const [s, url, muster, sel] of FEHLER){
      const {c, p}=await geraet(); await kaputt(c, muster, art);
      await p.goto(B+url); const da=await p.waitForSelector(sel, {timeout:15000}).then(()=>true, ()=>false);
      const r=await p.evaluate(sel=>{ const z=document.querySelector(sel); return z ? {text:z.innerText, knopf:[...z.querySelectorAll('button')].map(x=>x.textContent.trim()), gemeldet:window.__gemeldet} : null; }, sel);
      ok(da && r, s+' ('+art+'): Fehler-Baustein erscheint');
      if(r){
        ok(r.knopf.includes('Noch einmal versuchen'), s+' ('+art+'): Knopf „Noch einmal versuchen“');
        ok(!ROH.test(r.text), s+' ('+art+'): keine rohe Meldung ('+r.text.replace(/\s+/g,' ').slice(0,90)+')');
        if(art==='weg') ok(/Ohne Internet/.test(r.text) && r.gemeldet.length===0, s+': ohne Internet eigener Satz, keine Meldung an fehler.js');
        else ok(!/Ohne Internet/.test(r.text) && r.gemeldet.length>=1, s+': Fehler geht an fehler.js ('+r.gemeldet.length+')');
        // Noch einmal versuchen: mit heilem Netz lädt die Seite richtig
        await c.unroute(muster);
        await Promise.all([p.waitForNavigation({timeout:15000}).catch(()=>{}), p.click(sel+' button')]);
        const heil=await p.waitForFunction(()=>!document.querySelector('.zustand-fehler') && document.readyState==='complete', null, {timeout:15000}).then(()=>true, ()=>false);
        ok(heil, s+' ('+art+'): „Noch einmal versuchen“ lädt neu');
      }
      await c.close();
    }
  }

  // ---------- Planer: Thema lässt sich nicht laden ----------
  { const {c, p}=await geraet(); await kaputt(c, '**/themen/einhorn/tour.json*', '500');
    await p.goto(B+'/app/planer.html?thema=einhorn');
    const t=await p.waitForFunction(()=>{ const s=document.querySelector('.status.fehler,.sheet-status.fehler'); return s && s.textContent; }, null, {timeout:15000}).then(h=>h.jsonValue(), ()=>'');
    ok(t && !ROH.test(t) && /Ladet die Seite bitte neu/.test(t), 'planer.html: Fehler als Satz ohne Fachwort ('+t+')');
    ok((await p.evaluate(()=>window.__gemeldet.length))>=1, 'planer.html: Fehler geht an fehler.js');
    await c.close(); }

  // ---------- Lädt: Platzhalter erst nach 300 ms, dann der Inhalt ohne Sprung ----------
  { const {c, p}=await geraet();
    await c.route('**/themen/einhorn/tour.json*', async r=>{ await new Promise(x=>setTimeout(x,2000)); r.continue(); });
    await p.addInitScript(()=>{ window.__cls=0; try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value; }).observe({type:'layout-shift', buffered:true}); }catch(x){} });
    await p.goto(B+'/app/party.html?thema=einhorn', {waitUntil:'commit'});
    await p.waitForSelector('.zustand-laedt', {state:'attached'});
    const frueh=await p.evaluate(()=>getComputedStyle(document.querySelector('.zustand-laedt')).visibility);
    await p.waitForTimeout(700);
    const spaet=await p.evaluate(()=>{ const z=document.querySelector('.zustand-laedt'); return z && {v:getComputedStyle(z).visibility, teile:z.querySelectorAll('i').length, h:z.getBoundingClientRect().height, rolle:z.getAttribute('role')}; });
    ok(frueh==='hidden', 'party.html: Platzhalter in den ersten 300 ms unsichtbar ('+frueh+')');
    ok(spaet && spaet.v==='visible' && spaet.teile>=4 && spaet.h>200 && spaet.rolle==='status', 'party.html: danach Platzhalter in der Form der Seite ('+JSON.stringify(spaet)+')');
    await p.waitForSelector('.held', {timeout:15000});
    await p.waitForTimeout(400);
    const cls=await p.evaluate(()=>window.__cls);
    ok(!(await p.$('.zustand-laedt')), 'party.html: Platzhalter weg, wenn der Inhalt da ist');
    ok(cls<0.02, 'party.html: Layout-Verschiebung unter 0,02 ('+cls.toFixed(3)+')');
    await c.close(); }

  // ---------- Weniger Bewegung: Platzhalter pulsiert nicht ----------
  { const {c, p}=await geraet({reducedMotion:'reduce'});
    await c.route('**/themen/einhorn/tour.json*', async r=>{ await new Promise(x=>setTimeout(x,1500)); r.continue(); });
    await p.goto(B+'/app/party.html?thema=einhorn', {waitUntil:'commit'});
    await p.waitForSelector('.zustand-laedt i', {state:'attached'});
    const a=await p.evaluate(()=>getComputedStyle(document.querySelector('.zustand-laedt i')).animationName);
    ok(a==='none', 'weniger Bewegung: Platzhalter ohne Puls ('+a+')');
    await c.close(); }

  // ---------- Bausteine einzeln (Leer mit Knopf, HTML sicher) ----------
  { const {c, p}=await geraet();
    await p.goto(B+'/app/danke.html');
    const r=await p.evaluate(()=>{ const d=document.createElement('div'); document.body.appendChild(d); let geklickt=0;
      Zustand.leer(d, {satz:'Noch nichts hier <b>', knopf:{text:'Tour planen', los:()=>geklickt++}}); d.querySelector('button').click();
      const leer={knopf:d.querySelector('[data-zustand="los"]').textContent, satz:d.querySelector('b').textContent, geklickt};
      Zustand.fehler(d, {satz:'Geht nicht.', roh:new Error('HTTP 500 geheim')});
      return {leer, fehlerText:d.innerText, gemeldet:window.__gemeldet.slice()}; });
    ok(r.leer.knopf==='Tour planen' && r.leer.geklickt===1 && r.leer.satz==='Noch nichts hier <b>', 'Zustand.leer: Satz (sicher) und Knopf, der etwas tut');
    ok(!/HTTP|geheim/.test(r.fehlerText) && r.gemeldet.some(m=>/HTTP 500 geheim/.test(m)), 'Zustand.fehler: rohe Meldung nur an fehler.js');
    await c.close(); }

  ok(pagefehler.length===0, 'keine Skriptfehler'+(pagefehler.length?': '+pagefehler.slice(0,3).join(' | '):''));
  await b.close();
  console.log(f ? f+' Fehler' : 'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
