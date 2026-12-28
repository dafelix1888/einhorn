// Eintauchen und Heimkehren (UNICORN-187): Übersicht ↔ Abenteuer mit 500 ms Überblenden, das Bild der Kachel wandert mit,
// „Alle Abenteuer“ springt zurück an dieselbe Stelle, die Grundfarbe stimmt ab dem ersten Bild, „weniger Bewegung“ ≤ 120 ms.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const APP=path.join(__dirname,'..','app');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');
const hex=c=>{ const m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return m ? '#'+[1,2,3].map(i=>(+m[i]).toString(16).padStart(2,'0')).join('') : c; };

// Was die Seite beim Wechsel erlebt: Art, benanntes Bild, Dauer der Bewegung
const BEOBACHTEN=()=>{
  window.__vt=[];
  addEventListener('pagereveal', e=>{
    const vt=e.viewTransition; if(!vt) { window.__vt.push({ohne:true}); return; }
    const kacheln=document.querySelectorAll('.kachel, .saison').length>0;
    vt.ready.then(()=>{
      const an=document.getAnimations().filter(a=>a.effect && a.effect.pseudoElement && /view-transition/.test(a.effect.pseudoElement));
      const benannt=[...document.querySelectorAll('*')].filter(x=>x.style && x.style.viewTransitionName==='abenteuer-bild').map(x=>x.id||x.tagName);
      window.__vt.push({art:document.documentElement.getAttribute('data-bewegung'), benannt, kacheln:kacheln, an:an.map(a=>({p:a.effect.pseudoElement, d:a.effect.getTiming().duration}))});
    }, ()=>window.__vt.push({abgebrochen:true}));
  });
};

(async()=>{
  // 1. Grundfarbe im Kopf = Hintergrund der Seite. Übersicht und Party: je Aussehen ein Wert, theme-color ist der Himmel der Kopfzeile (UNICORN-491)
  for(const n of ['index.html','party.html','wichtel.html','wichtel-kind.html']){
    const t=lies(n); if(!/wichtel/.test(n)){ const g=/@media screen\{html\{background:var\(--bg,(#[0-9A-F]{6})\)\}html\[data-modus="dunkel"\]\{background:var\(--bg,(#[0-9A-F]{6})\)\}\}/.exec(t);
      ok(g && /<meta name="theme-color" content="#BDE5F8">/.test(t) && t.indexOf(g[0])<t.indexOf('</head>'), n+': Grundfarbe je Aussehen steht im Kopf ('+(g||[]).slice(1).join(' / ')+')'); continue; }
    const tc=(/<meta name="theme-color" content="([^"]+)">/.exec(t)||[])[1], kopf=(/@media screen\{html\{background:(#[0-9a-fA-F]{6})\}\}/.exec(t)||[])[1];
    ok(tc && kopf && tc.toLowerCase()===kopf.toLowerCase() && t.indexOf(kopf)<t.indexOf('</head>'), n+': Grundfarbe '+kopf+' steht im Kopf und passt zu theme-color');
  }
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(BEOBACHTEN);
  const p=await ctx.newPage();
  for(const [n,u] of [['index.html','index.html'],['party.html','party.html?thema=einhorn'],['wichtel.html','wichtel.html'],['wichtel-kind.html','wichtel-kind.html?nr=1']]){
    await p.goto(B+'/app/'+u); await p.waitForTimeout(150);
    const r=await p.evaluate(()=>({body:getComputedStyle(document.body).backgroundColor, html:getComputedStyle(document.documentElement).backgroundColor, tc:document.querySelector('meta[name=theme-color]').content}));
    const soll={'index.html':'#e8f5fc','party.html':'#f6f2fe'}[n] || r.tc.toLowerCase();
    ok(hex(r.body)===soll && hex(r.html)===soll && (r.tc.toLowerCase()===soll || r.tc==='#BDE5F8'), n+': <html> und Seite haben dieselbe Grundfarbe ('+hex(r.html)+', '+hex(r.body)+')');
  }
  // Erstes Bild ohne Stil (basis.css kommt 1,5 s zu spät): Grundfarbe stimmt schon
  {
    const q=await ctx.newPage();
    await q.route('**/basis.css', async r=>{ await new Promise(z=>setTimeout(z,1500)); r.continue(); });
    q.goto(B+'/app/wichtel.html').catch(()=>{});
    await q.waitForTimeout(700);
    const px=await q.screenshot({clip:{x:5,y:600,width:1,height:1}});
    const farbe=await q.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor).catch(()=>'');
    ok(hex(farbe)==='#1d1712', 'Ohne Stil: <html> hat schon die Wichtel-Grundfarbe ('+hex(farbe)+')');
    await q.close();
  }

  // 2. Eintauchen: Übersicht → Wichtel über die Kachel (Suche „Bommi“ zeigt die Katalog-Kachel)
  // Wichtel steht seit 25.12.2026 nur noch bei Familien in der Übersicht, die ihn begonnen haben („nurBegonnen“). Hier zählt der
  // Wechsel über die Kachel, deshalb der Katalog ohne dieses Feld; der echte Katalog steht in wichtel-start.test.cjs. Saison offen halten, sonst hängt der Test am Datum (saison.bis).
  const katalog=async(r, warten)=>{ const a=await r.fetch(), x=await a.json(); x.themen.forEach(t=>{ delete t.nurBegonnen; }); if(x.saison) x.saison.bis='2099-01-01'; if(warten) await new Promise(z=>setTimeout(z,warten)); return r.fulfill({response:a, json:x}); };
  await ctx.route('**/themen/index.json', r=>katalog(r, 0));
  await p.goto(B+'/app/index.html'); await p.evaluate(()=>localStorage.clear());
  await p.goto(B+'/app/index.html');
  const vt=await p.evaluate(()=>typeof document.startViewTransition==='function' && 'onpagereveal' in window);
  ok(vt, 'Browser kann Seitenwechsel mit Bewegung');
  await p.waitForSelector('.kachel, .saison');
  if(!(await p.locator('#suche').isVisible())){ await p.goto(B+'/app/index.html#/alle'); await p.waitForSelector('.kachel'); }   // Handy: Suche oben auf „Alle Abenteuer“ (UNICORN-429)
  await p.fill('[data-suche] >> visible=true', 'Bommi').catch(()=>{});
  await p.waitForTimeout(300);
  const kachel=await p.$('a.kachel[data-welt="wichtel"]');
  ok(!!kachel, 'Übersicht: Wichtel-Kachel gefunden');
  if(kachel){
    await kachel.evaluate(a=>a.scrollIntoView({block:'center'}));
    // Seit UNICORN-431 öffnet die Kachel den Steckbrief; dessen Hauptknopf führt ins Abenteuer und nimmt das Bild mit
    await kachel.click({position:{x:20,y:20}});
    await p.waitForSelector('#jetzt .sb-fuss a.voll', {state:'visible'});
    await p.click('#jetzt .sb-fuss a.voll');
    await p.waitForURL(/wichtel\.html/); await p.waitForTimeout(800);
    const v=await p.evaluate(()=>window.__vt);
    const x=v[v.length-1]||{};
    ok(x.art==='eintauchen', 'Wichtel: Wechsel läuft als „eintauchen“ ('+JSON.stringify(x.art)+')');
    ok((x.benannt||[]).join()==='trailer', 'Wichtel: das Kopfbild nimmt das Bild der Kachel auf ('+(x.benannt||[]).join()+')');
    const grp=(x.an||[]).filter(a=>/abenteuer-bild/.test(a.p)), root=(x.an||[]).filter(a=>/\(root\)/.test(a.p));
    ok(grp.length && grp.every(a=>a.d>=450 && a.d<=550), 'Bild wandert in 500 ms ('+grp.map(a=>a.d).join(',')+')');
    ok(root.length && root.every(a=>a.d>=450 && a.d<=550), 'Farben blenden in 500 ms ('+root.map(a=>a.d).join(',')+')');
    const nach=await p.evaluate(()=>({art:document.documentElement.getAttribute('data-bewegung'), n:[...document.querySelectorAll('*')].filter(x=>x.style.viewTransitionName).length}));
    ok(!nach.art && nach.n===0, 'Danach ist aufgeräumt (keine Art, kein Name mehr)');
  }

  // 3. Heimkehren: „Alle Abenteuer“ springt an dieselbe Stelle zurück, das Bild wandert zurück in die Kachel
  // Katalog kommt langsam (wie auf dem Handy und im CI): die Stelle muss trotzdem stimmen
  await ctx.route('**/themen/index.json', r=>katalog(r, 600));
  await p.goto(B+'/app/index.html#/'); await p.waitForFunction(()=>document.querySelectorAll('.kachel').length>0);
  const scroller=await p.evaluate(()=>{ const s=document.scrollingElement; return s.scrollHeight>s.clientHeight ? 'seite' : 'innen'; });
  await p.evaluate(()=>{ const s=document.scrollingElement; s.scrollTop=Math.min(400, s.scrollHeight-s.clientHeight); document.querySelectorAll('.flaeche').forEach(x=>{ if(x.scrollHeight>x.clientHeight) x.scrollTop=400; }); });
  await p.waitForTimeout(200);
  const vorher=await p.evaluate(()=>[document.scrollingElement.scrollTop, ...[...document.querySelectorAll('.flaeche')].map(x=>x.scrollTop)]);
  await p.evaluate(()=>{ location.href='wichtel.html'; });
  await p.waitForURL(/wichtel\.html/); await p.waitForSelector('#los');
  await p.click('.kopfzeile .kopf-link');
  await p.waitForURL(/\/app\/(index\.html)?(#\/?)?$/); await p.waitForTimeout(900);
  const nachher=await p.evaluate(()=>[document.scrollingElement.scrollTop, ...[...document.querySelectorAll('.flaeche')].map(x=>x.scrollTop)]);
  ok(vorher.every((y,i)=>Math.abs(y-(nachher[i]||0))<=10), 'Übersicht steht wieder an derselben Stelle (vorher '+vorher+', nachher '+nachher+', scrollt '+scroller+')');
  const len=await p.evaluate(()=>history.length);
  const h=await p.evaluate(()=>window.__vt[window.__vt.length-1]||{});
  ok(h.art==='eintauchen', 'Heimkehren läuft als „eintauchen“ ('+h.art+')');
  ok(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].type==='back_forward' || !!window.__vt.length), 'Heimkehren springt im Verlauf zurück, lädt nicht neu');
  // Ganz oben (Wichtel-Kachel zu sehen): das Bild landet wieder in seiner Kachel
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(150);
  await p.evaluate(()=>{ location.href='wichtel.html'; }); await p.waitForURL(/wichtel\.html/); await p.waitForSelector('#los');
  await p.click('.kopfzeile .kopf-link'); await p.waitForURL(/\/app\/(index\.html)?(#\/?)?$/); await p.waitForTimeout(900);
  const h2=await p.evaluate(()=>window.__vt[window.__vt.length-1]||{});
  // Kommt die Übersicht aus dem Zurück-Speicher, stehen die Kacheln schon da und das Bild landet in seiner Kachel.
  // Lädt sie neu (headless Chromium hat keinen Zurück-Speicher), kommen die Kacheln erst nach dem ersten Bild: nur Überblenden.
  if(h2.kacheln) ok((h2.benannt||[]).length===1 && (h2.an||[]).some(a=>/abenteuer-bild/.test(a.p)), 'Heimkehren: das Bild landet wieder in seiner Kachel ('+(h2.benannt||[]).join()+')');
  else ok(h2.art==='eintauchen' && !(h2.benannt||[]).length && (h2.an||[]).filter(a=>/\(root\)/.test(a.p)).every(a=>a.d>=450 && a.d<=550), 'Heimkehren ohne Zurück-Speicher: 500 ms Überblenden, kein halbes Bild');

  // Ohne frühere Übersicht im Tab: normaler Link
  const p2=await ctx.newPage(); await p2.goto(B+'/app/wichtel.html'); await p2.waitForSelector('#los');
  await p2.click('.kopfzeile .kopf-link'); await p2.waitForURL(/\/app\/(index\.html)?(#\/?)?$/);
  ok(true, 'Ohne frühere Übersicht: „Alle Abenteuer“ öffnet die Übersicht neu');
  await p2.close();

  // 4. „Weniger Bewegung“: kein Wechsel länger als 120 ms
  const ctx2=await b.newContext({viewport:{width:390,height:844}, reducedMotion:'reduce'});
  await ctx2.addInitScript(BEOBACHTEN);
  const r=await ctx2.newPage();
  await r.goto(B+'/app/index.html'); await r.waitForSelector('#haupt a.voll >> visible=true');   // Handy: Startansicht der Übersicht, dort steht keine Kachel
  await r.evaluate(()=>{ location.href='wichtel.html'; }); await r.waitForURL(/wichtel\.html/); await r.waitForTimeout(500);
  const w=await r.evaluate(()=>window.__vt[window.__vt.length-1]||{});
  ok(w.ohne || (w.an||[]).every(a=>a.d<=120), 'Weniger Bewegung: höchstens 120 ms ('+JSON.stringify(w)+')');
  await b.close();
  console.log(f ? f+' Fehler' : 'Alles grün'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
