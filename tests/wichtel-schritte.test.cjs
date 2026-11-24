// Wichtel Bommi, Eltern-Seite (UNICORN-177): Schritt-Übergänge.
// Eigene Adresse je Schritt, Zurück-Taste genau eine Ansicht zurück (aus Schritt 1 zum Einstieg), Neu laden behält
// Schritt und Geschichte, Liste „Vorbereiten“ steht nach einer Geschichte an derselben Stelle (±10 px), Bewegung 240 ms
// (bei „weniger Bewegung“ nur Einblenden in 120 ms), keine Layout-Verschiebung, Fortschritt in allen Ansichten und still,
// ein Wort für den Rückweg, Fokus auf der Überschrift, Mail-Link und ?von=landing gehen weiter, Messung unverändert.
// Handy 390 px, Tablet hoch 820 px und quer 1180 px.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// Ein Wort für den Rückweg, eine Knopfleiste nach Regel
const s=fs.readFileSync(path.join(__dirname,'..','app/wichtel.html'),'utf8');
const rueck=[...s.matchAll(/<button[^>]*data-zurueck[^>]*>([^<]*)<\/button>/g)].map(m=>m[1]);
ok(rueck.length>=6 && rueck.every(t=>t==='Zurück'), 'Jeder Rückweg heißt „Zurück“ ('+rueck.length+' Knöpfe: '+[...new Set(rueck)].join(', ')+')');
ok(!/>Zum Zeitplan<|>Alle Geschichten</.test(s), 'Keine alten Wörter „Zum Zeitplan“ oder „Alle Geschichten“');
ok(!/class="schritte"/.test(s), 'Kein Fortschritt mehr in den Schritten, sondern einer oben');

const SCHRITT={0:'s-start',1:'s-auswahl',2:'s-szenario',3:'s-plan',4:'s-material',5:'s-vorb',6:'s-geschichte'};
const ADRESSE={0:'',1:'#auswahl',2:'#material-weg',3:'#zeitplan',4:'#material',5:'#vorbereiten'};
const offen=p=>p.evaluate(()=>[...document.querySelectorAll('section[data-schritt]')].filter(x=>!x.hidden).map(x=>x.id).join());
const warte=(p,id)=>p.waitForFunction(i=>{ const e=document.getElementById(i); return e && !e.hidden; }, id, {timeout:5000});
const hash=p=>p.evaluate(()=>location.hash);
const breit=p=>p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);

(async()=>{
  const b=await chromium.launch();
  const neu=async(vp, opt={})=>{
    const c=await b.newContext({viewport:vp, ...opt});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.route(/dateien\.json/, async r=>{ await new Promise(x=>setTimeout(x, 900)); r.continue().catch(()=>{}); });   // langsames Netz: Kasten „Ohne Internet“ kommt spät
    await c.addInitScript(()=>{ window.__ls=[]; try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()) window.__ls.push({v:e.value, eingabe:e.hadRecentInput}); }).observe({type:'layout-shift', buffered:true}); }catch(e){} });
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    return {c, p, errs};
  };

  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet hoch',{width:820,height:1180}],['Tablet quer',{width:1180,height:820}]]){
    const {c, p, errs}=await neu(vp);
    await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
    const lang0=await p.evaluate(()=>history.length);
    ok(await p.locator('#fortschritt').isHidden(), name+': Einstieg ohne Fortschritt');
    // Vorwärts per Knopf: jeder Schritt hat eine Adresse, Fortschritt oben, Fokus auf der Überschrift, nichts ragt heraus
    const schritte=[[1,()=>p.click('#los')],[2,()=>p.click('#s-auswahl [data-weiter]')],[3,()=>p.click('#s-szenario [data-weiter]')],[4,()=>p.click('#material')],[5,()=>p.click('#s-material [data-vorbereiten]')]];
    const oben=[];
    for(const [n, klick] of schritte){
      await klick(); await warte(p, SCHRITT[n]);
      const mitten=await breit(p);   // während der Bewegung
      ok((await hash(p))===ADRESSE[n] && (await offen(p))===SCHRITT[n], name+': Schritt '+n+' mit Adresse '+ADRESSE[n]);
      const fs_=await p.locator('#fortschritt').innerText();
      ok(n<=3 ? fs_.includes('Schritt '+n+' von 3') : /\d von 8 Bommeln/.test(fs_), name+': Fortschritt in Schritt '+n+': '+fs_.replace(/\s+/g,' ').trim());
      oben.push(await p.evaluate(()=>document.getElementById('fortschritt').getBoundingClientRect().top+window.scrollY));
      const fokus=await p.evaluate(()=>{ const a=document.activeElement; return a && /^H[12]$/.test(a.tagName) && a.closest('section') && !a.closest('section').hidden; });
      ok(fokus, name+': Schritt '+n+': Überschrift hat den Fokus');
      await p.waitForTimeout(350);
      ok(mitten && await breit(p), name+': Schritt '+n+': nichts ragt seitlich heraus (auch während der Bewegung)');
    }
    ok(oben.every(y=>Math.abs(y-oben[0])<1), name+': Fortschritt steht in allen Schritten an derselben Stelle ('+oben.map(Math.round).join(', ')+')');
    ok((await p.evaluate(()=>history.length))===lang0+5, name+': fünf Einträge im Verlauf');
    // Hauptknopf in „Vorbereiten“
    ok(await p.locator('#s-vorb .unten .knopf:not(.leer)').isVisible() && (await p.locator('#s-vorb .unten .knopf:not(.leer)').innerText())==='Nächste Geschichte', name+': „Vorbereiten“ hat einen Hauptknopf „Nächste Geschichte“');
    // Stelle in der Liste: hinein in Geschichte 7 und zurück (Zurück-Taste und Knopf)
    const max=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
    const ziel=Math.min(350, max-20);
    await p.evaluate(y=>window.scrollTo(0,y), ziel); await p.waitForTimeout(100);
    const y0=await p.evaluate(()=>window.scrollY);
    ok(await p.locator('#vorb button[data-nr="7"]').evaluate(e=>{ const r=e.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight; }), name+': Geschichte 7 ohne Scrollen antippbar');
    // Antippen an der Stelle, an der die Liste steht (p.click würde vorher selbst scrollen)
    const tippe=sel=>p.$eval(sel, e=>e.click());
    await tippe('#vorb button[data-nr="7"]'); await warte(p, 's-geschichte');
    ok((await hash(p))==='#geschichte-7' && (await p.locator('#vg-titel').innerText()).startsWith('7. '), name+': Geschichte 7 offen, Adresse #geschichte-7');
    ok((await p.evaluate(()=>window.scrollY))===0, name+': Geschichte beginnt oben');
    await p.goBack(); await warte(p, 's-vorb'); await p.waitForTimeout(80);
    let y1=await p.evaluate(()=>window.scrollY);
    ok(Math.abs(y1-y0)<=10, name+': Zurück-Taste: Liste steht an derselben Stelle ('+y0+' → '+y1+')');
    await tippe('#vorb button[data-nr="7"]'); await warte(p, 's-geschichte');
    await p.click('#s-geschichte [data-zurueck]'); await warte(p, 's-vorb'); await p.waitForTimeout(80);
    y1=await p.evaluate(()=>window.scrollY);
    ok(Math.abs(y1-y0)<=10 && (await hash(p))==='#vorbereiten', name+': Knopf „Zurück“: Liste steht an derselben Stelle ('+y0+' → '+y1+')');
    await p.waitForTimeout(150);   // Knopf-Zurück zieht den Verlauf nach
    // Zurück-Taste: genau ein Schritt zurück bis zum Einstieg
    for(const n of [4,3,2,1,0]){
      await p.goBack(); await warte(p, SCHRITT[n]);
      ok((await offen(p))===SCHRITT[n] && (await hash(p))===ADRESSE[n], name+': Zurück-Taste → Schritt '+n+(n===0?' (Einstieg)':''));
    }
    await p.goForward(); await warte(p, 's-auswahl');
    ok((await offen(p))==='s-auswahl', name+': Vorwärts-Taste → Auswahl');
    await p.waitForTimeout(300);
    const ls=await p.evaluate(()=>window.__ls);
    const cls=ls.filter(x=>!x.eingabe).reduce((a,x)=>a+x.v,0);
    ok(cls===0, name+': Layout-Verschiebung 0 (CLS '+cls.toFixed(4)+', '+ls.length+' Einträge, davon nach Eingabe '+ls.filter(x=>x.eingabe).length+')');
    // Messung unverändert: je einmal
    const m=await p.evaluate(()=>(window.wichtelMessung||[]).map(e=>e.name));
    for(const n of ['wichtel_package_chosen','wichtel_schedule_created','wichtel_shopping_list_opened']) ok(m.filter(x=>x===n).length===1, name+': '+n+' genau einmal');
    if(name==='Handy') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-schritte-handy.png')}).catch(()=>{});
    ok(errs.length===0, name+': keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  // Neu laden: gleicher Schritt, gleiche Geschichte; Zurück danach weiter richtig
  {
    const {c, p, errs}=await neu({width:390,height:844});
    await p.goto(B+'/app/wichtel.html?von=landing'); await warte(p, 's-auswahl');
    await p.click('[data-paket=klein]'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]');
    await p.click('#vorbereiten'); await warte(p, 's-vorb');
    await p.click('#vorb button[data-nr="2"]'); await warte(p, 's-geschichte');
    await p.reload(); await warte(p, 's-geschichte');
    ok((await hash(p))==='#geschichte-2' && (await p.locator('#vg-titel').innerText()).startsWith('2. '), 'Neu laden in Geschichte 2: Geschichte 2 bleibt offen');
    await p.goBack(); await warte(p, 's-vorb');
    ok((await offen(p))==='s-vorb', 'Nach dem Neuladen: Zurück-Taste → Vorbereiten');
    await p.goBack(); await warte(p, 's-plan');
    await p.reload(); await warte(p, 's-plan');
    ok((await hash(p))==='#zeitplan' && (await offen(p))==='s-plan', 'Neu laden im Zeitplan: Zeitplan bleibt');
    await p.goBack(); await warte(p, 's-szenario');
    ok((await offen(p))==='s-szenario', 'Nach dem Neuladen: Zurück-Taste → Material-Weg');
    // Adresse von Hand, frisch geöffnet
    const q=await c.newPage(); await q.goto(B+'/app/wichtel.html#material'); await warte(q, 's-material');
    ok((await offen(q))==='s-material', 'Adresse #material frisch geöffnet: Material besorgen');
    await q.click('#s-material [data-zurueck]'); await warte(q, 's-plan');
    ok((await offen(q))==='s-plan' && (await hash(q))==='#zeitplan', 'Frisch geöffnet: „Zurück“ führt zum Schritt darüber');
    ok(errs.length===0, 'Neu laden: keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  // Link aus der Erinnerungs-Mail und von der Landingpage
  {
    const {c, p}=await neu({width:390,height:844});
    await c.addInitScript(()=>{ if(!localStorage.getItem('sj.wichtel')) localStorage.setItem('sj.wichtel', JSON.stringify({schritt:0, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); });
    await p.goto(B+'/app/wichtel.html?vorbereiten=3&utm_source=mail'); await warte(p, 's-geschichte');
    ok((await p.locator('#vg-titel').innerText()).startsWith('3. ') && (await hash(p))==='#geschichte-3', '?vorbereiten=3: gleich der Aufbau von Geschichte 3');
    await p.goBack(); await warte(p, 's-vorb');
    ok((await offen(p))==='s-vorb', '?vorbereiten=3: Zurück-Taste → Vorbereiten');
    await c.close();
    const n2=await neu({width:390,height:844});
    await n2.p.goto(B+'/app/wichtel.html?von=landing'); await warte(n2.p, 's-auswahl');
    ok((await offen(n2.p))==='s-auswahl' && (await hash(n2.p))==='#auswahl', '?von=landing: gleich die Auswahl');
    await n2.c.close();
    // „Fertig“ aus der Kinder-Ansicht (UNICORN-201): ohne Plan gleich die Auswahl, Zurück zum Wichtel-Start; mit Plan „Vorbereiten“
    const n3=await neu({width:390,height:844});
    await n3.p.goto(B+'/app/wichtel.html?fertig=1'); await warte(n3.p, 's-auswahl');
    ok((await offen(n3.p))==='s-auswahl', '?fertig=1 ohne Plan: gleich „Wie viele Geschichten?“');
    await n3.p.goBack(); await warte(n3.p, 's-start');
    ok((await offen(n3.p))==='s-start' && /wichtel\.html/.test(n3.p.url()), '?fertig=1 ohne Plan: Zurück-Taste → Wichtel-Start');
    await n3.c.close();
    const n4=await neu({width:390,height:844});
    await n4.c.addInitScript(()=>{ if(!localStorage.getItem('sj.wichtel')) localStorage.setItem('sj.wichtel', JSON.stringify({schritt:0, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); });
    await n4.p.goto(B+'/app/wichtel.html?fertig=1'); await warte(n4.p, 's-vorb');
    ok((await offen(n4.p))==='s-vorb', '?fertig=1 mit Plan: wie bisher „Vorbereiten“');
    await n4.c.close();
  }

  // Bewegung: 240 ms, bei „weniger Bewegung“ nur Einblenden in 120 ms
  for(const [name, opt, dauer] of [['normal',{},240],['weniger Bewegung',{reducedMotion:'reduce'},120]]){
    const {c, p}=await neu({width:390,height:844}, opt);
    await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
    if(await p.evaluate(()=>!!window.Bewegung)){ ok(true, name+': bewegung.js aktiv, Dauer prüft dessen Test'); await c.close(); continue; }
    await p.click('#los');
    const a=await p.evaluate(()=>document.getElementById('s-auswahl').getAnimations().map(x=>({d:x.effect.getComputedTiming().duration, t:x.effect.getKeyframes().some(k=>k.transform && k.transform!=='none')})));
    ok(a.length===1 && a[0].d===dauer, name+': Wechsel dauert '+(a[0]&&a[0].d)+' ms');
    ok(a.length===1 && (dauer===120 ? !a[0].t : a[0].t), name+(dauer===120?': nur Einblenden, keine Bewegung':': seitliche Bewegung'));
    await p.click('[data-paket=klein]'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]'); await p.click('#vorbereiten'); await warte(p, 's-vorb');
    await p.click('#vorb button[data-nr="2"]');
    const h=await p.evaluate(()=>document.getElementById('s-geschichte').getAnimations().map(x=>({d:x.effect.getComputedTiming().duration, n:x.animationName})));
    ok(h.length===1 && h[0].n===(dauer===120?'sw-blende':'sw-hinein'), name+': in eine Geschichte „hinein“ ('+(h[0]&&h[0].n)+')');
    await c.close();
  }

  await b.close();
  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
