// Seite „Einstellungen“ (UNICORN-445): dasselbe Menü wie auf der Übersicht (am Rechner links, am Handy als Leiste unten),
// „Einstellungen“ ist markiert, mit einem Tipp geht es zu Start, Alle und Meine Abenteuer. Abstand unter „Anmelden“,
// der Hinweis zum Gerät steht nur einmal, nichts berührt etwas anderes.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const RECHNER={width:1440, height:900}, HANDY={width:390, height:664};
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(vp){
    const c=await b.newContext({viewport:vp});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); localStorage.setItem('sj.party.einhorn', JSON.stringify(d)); }, PARTY);
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'einstellungen.html'); await p.waitForSelector('#einst [data-es="einhorn"]'); await p.waitForTimeout(200);
    return p;
  }
  for(const [wo, vp] of [['Rechner', RECHNER], ['Handy', HANDY]]){
    const p=await seite(vp);
    const r=await p.evaluate(()=>{
      const sicht=e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e); return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='none'; };
      const n=document.querySelector('.menue'), nr=n ? n.getBoundingClientRect() : null, m=document.querySelector('main').getBoundingClientRect();
      const punkte=n ? [...n.querySelectorAll('.mn-punkt')].filter(sicht) : [];
      // Was in einer Karte steht, berührt sich nicht
      let beruehrt=[];
      document.querySelectorAll('.es-karte').forEach(k=>{ const kinder=[...k.children].filter(sicht).map(e=>[e, e.getBoundingClientRect()]);
        for(let i=0;i<kinder.length;i++) for(let j=i+1;j<kinder.length;j++){ const a=kinder[i][1], c=kinder[j][1];
          if(a.left<c.right && c.left<a.right && a.top<c.bottom+1 && c.top<a.bottom+1) beruehrt.push(kinder[i][0].className+' / '+kinder[j][0].className); } });
      const anm=document.querySelector('.es-konto [data-konto="anmelden"]'), fb=document.querySelector('.es-konto [data-mb="meinung"]');
      const text=document.getElementById('einst').innerText;
      return {punkte:punkte.map(e=>e.textContent.trim()), hoehe:Math.min(...punkte.map(e=>e.getBoundingClientRect().height)),
        aktiv:(n && n.querySelector('[aria-current=page]')||{textContent:''}).textContent.trim(), fest:n && getComputedStyle(n).position,
        links:nr && nr.right<=m.left+1, unten:nr && Math.round(innerHeight-nr.bottom), breit:nr && Math.round(nr.width),
        abstand:anm && fb ? Math.round(fb.getBoundingClientRect().top-anm.getBoundingClientRect().bottom) : null,
        geraet:(text.match(/nur auf diesem Gerät/g)||[]).length, beruehrt, seitwaerts:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    });
    ok(r.punkte.join('|')==='Start|Alle Abenteuer|Meine Abenteuer|Einstellungen', wo+': Menü mit den vier Punkten ('+r.punkte.join(', ')+')');
    ok(r.aktiv==='Einstellungen', wo+': „Einstellungen“ ist markiert ('+r.aktiv+')');
    ok(r.hoehe>=44, wo+': jeder Punkt mindestens 44 px hoch ('+r.hoehe+')');
    if(wo==='Rechner') ok(r.links && r.fest!=='fixed', wo+': Menü steht links neben dem Inhalt');
    else ok(r.fest==='fixed' && r.unten===0 && r.breit===390, wo+': Menü als Leiste unten ('+r.fest+', '+r.unten+', '+r.breit+')');
    ok(r.abstand===null || r.abstand>=12, wo+': Abstand zwischen „Anmelden“ und „Feedback geben“ ('+r.abstand+' px)');
    ok(r.geraet===1, wo+': Hinweis „nur auf diesem Gerät“ steht genau einmal ('+r.geraet+'×)');
    ok(!r.beruehrt.length, wo+': nichts berührt sich in den Karten'+(r.beruehrt.length ? ' ('+r.beruehrt.slice(0,3).join('; ')+')' : ''));
    ok(r.seitwaerts<=0, wo+': nichts ragt seitlich heraus ('+r.seitwaerts+')');
    if(wo==='Handy'){
      const d=await p.evaluate(()=>{ scrollTo(0, document.documentElement.scrollHeight); const n=document.querySelector('.menue').getBoundingClientRect();
        const letzt=[...document.querySelectorAll('main a, main button')].filter(e=>e.getBoundingClientRect().height>0).pop().getBoundingClientRect(); return Math.round(letzt.bottom-n.top); });
      ok(d<=0, wo+': die Leiste verdeckt ganz unten nichts ('+d+')');
    }
    await p.context().close();
    // Ein Tipp von „Einstellungen“ zu Start, Alle und Meine Abenteuer
    for(const [m, hash, titel] of [['start', /^#\/?$/, 'Start'], ['alle', /^#\/alle$/, 'Alle Abenteuer'], ['meine', /^#\/meine$/, 'Meine Abenteuer']]){
      const q=await seite(vp);
      await Promise.all([q.waitForURL(/index\.html|\/app\/(#.*)?$/), q.click('.menue [data-m="'+m+'"]')]);
      await q.waitForSelector('#haupt h1, #haupt .kachel, #haupt .wm, #haupt .ma', {state:'attached'}); await q.waitForTimeout(200);
      const u=new URL(q.url()), a=await q.evaluate(()=>(document.querySelector('.menue [aria-current=page]')||{textContent:''}).textContent.trim());
      ok(hash.test(u.hash) && a===titel, wo+': ein Tipp auf „'+titel+'“ öffnet '+u.pathname.split('/').pop()+u.hash+' (markiert: '+a+')');
      await q.context().close();
    }
  }
  // Live liefert Cloudflare die Seite ohne Endung aus (/app/einstellungen): auch dort führt das Menü zur Übersicht
  { const c=await b.newContext({viewport:RECHNER}); await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    const html=await (await fetch(B+'einstellungen.html')).text();
    await c.route(/\/app\/einstellungen(\?.*)?$/, r=>r.fulfill({status:200, contentType:'text/html', body:html}));
    const q=await c.newPage(); q.on('pageerror', e=>errs.push(e.message));
    await q.goto(B+'einstellungen'); await q.waitForSelector('.menue [data-m="alle"]');
    const a=await q.evaluate(()=>(document.querySelector('.menue [aria-current=page]')||{textContent:''}).textContent.trim());
    await Promise.all([q.waitForURL(/\/app\/(index\.html)?#\/alle$/).catch(()=>{}), q.click('.menue [data-m="alle"]')]);
    ok(a==='Einstellungen' && /\/app\/(index\.html)?#\/alle$/.test(q.url()), 'Ohne Endung: „Einstellungen“ markiert ('+a+'), „Alle Abenteuer“ öffnet die Übersicht ('+q.url().split('/').slice(-2).join('/')+')');
    await c.close(); }
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.slice(0,2).join(' / '):''));
  await b.close();
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
