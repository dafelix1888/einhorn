// Feinschliff App-Start (UNICORN-441): Kreise auf dem Weg sind rund, die zwei Knöpfe der großen Karte sind gleich hoch und
// stehen auf einer Linie, und unter „Meine Abenteuer“ lässt sich ein Entwurf mit einem Tipp löschen und mit „Rückgängig“ zurückholen.
const { chromium } = require('playwright');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=(thema, name, datum)=>({format:1, thema, kind:{name, alter:5}, datum, start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}});
const plan=(thema, m)=>({format:1, thema, variante:'a', kinder:8, adresse:'Teststraße 1', strecke:m||1200, stand:'x', stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]});
const HANDY={width:390,height:844}, RECHNER={width:1440,height:900};

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const seite=async(vp, daten, hash)=>{
    const c=await br.newContext({viewport:vp});
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
    await p.goto(B+'index.html#'+(hash||'/')); await p.waitForSelector('#haupt .inhalt, #haupt .ma'); await p.waitForTimeout(400);
    return p;
  };
  const daten={'sj.party.einhorn':party('einhorn','Emma',tag(13)), 'sj.plan.einhorn':plan('einhorn'), 'sj.plan.dino':plan('dino', 947)};

  // 1. und 2. Start: Kreise rund, Knöpfe gleich hoch und auf einer Linie (Rechner und Handy)
  for(const [name, vp, wo] of [['Rechner',RECHNER,'.desk'],['Handy',HANDY,'.handy']]){
    const p=await seite(vp, daten);
    const r=await p.evaluate(w=>{
      const s=document.querySelector(w+' .sn-held'); if(!s) return null;
      const kreise=[...s.querySelectorAll('.weg .fp:not(.ziel) i')].map(e=>{ const b=e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; });
      const k=[...s.querySelectorAll('.h-knoepfe .knopf')].map(e=>{ const b=e.getBoundingClientRect(); return {h:Math.round(b.height), o:Math.round(b.top), l:Math.round(b.left)}; });
      return {kreise, k};
    }, wo);
    ok(r && r.kreise.length>=8 && r.kreise.every(([w,h])=>w===h && w>=24), name+': jeder Kreis auf dem Weg ist so hoch wie breit ('+(r&&r.kreise.map(x=>x.join('×')).join(' '))+')');
    ok(r && r.k.length===2 && r.k[0].h===r.k[1].h, name+': beide Knöpfe gleich hoch ('+(r&&r.k.map(x=>x.h).join(' / '))+')');
    if(name==='Rechner') ok(r && r.k.length===2 && r.k[0].o===r.k[1].o, name+': beide Knöpfe mit derselben Oberkante ('+(r&&r.k.map(x=>x.o).join(' / '))+')');
    else ok(r && r.k.length===2 && r.k[0].l===r.k[1].l, name+': Knöpfe untereinander, bündig links');
    await p.context().close();
  }

  // 3. Meine Abenteuer: Entwurf mit Papierkorb löschen, mit „Rückgängig“ zurückholen
  for(const [name, vp] of [['Rechner',RECHNER],['Handy',HANDY]]){
    const p=await seite(vp, daten, '/meine');
    const sek='#haupt section[aria-label="Entwürfe"]';
    const zeile=await p.locator(sek+' [data-welt="dino"]').first().innerText().catch(()=>'');
    ok(/Entwurf, Route 947 m/.test(zeile) && /Party anlegen/.test(zeile), name+': Entwurf zeigt „Entwurf, Route 947 m“ und „Party anlegen“');
    const weg=p.locator(sek+' [data-entwurf-weg="dino"]');
    ok(await weg.count()===1 && await weg.isVisible(), name+': Papierkorb steht beim Entwurf');
    const g=await weg.count() ? await weg.boundingBox() : null;
    ok(g && g.width>=44 && g.height>=44 && g.x+g.width<=vp.width, name+': Papierkorb mindestens 44 px, ragt nicht heraus');
    if(!g){ await p.context().close(); continue; }
    await weg.click(); await p.waitForTimeout(300);
    ok(!(await p.evaluate(()=>localStorage.getItem('sj.plan.dino'))) && await p.locator(sek).count()===0, name+': ein Tipp löscht den Entwurf');
    const zur=p.locator('#entwurf-toast [data-entwurf-zurueck]');
    ok(await zur.isVisible(), name+': „Rückgängig“ erscheint');
    await zur.click(); await p.waitForTimeout(300);
    ok(!!(await p.evaluate(()=>localStorage.getItem('sj.plan.dino'))) && await p.locator(sek+' [data-entwurf-weg="dino"]').count()===1, name+': „Rückgängig“ holt den Entwurf zurück');
    await p.context().close();
  }
  ok(!fehler.length, 'keine Fehler im Browser'+(fehler.length?': '+fehler.join(' | '):''));
  await br.close(); console.log(f ? f+' Fehler' : 'Alles ok'); process.exit(f?1:0);
})();
