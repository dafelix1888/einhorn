// Wichtel Bommi, Eltern-Seite (UNICORN-179): Material-Weg wählen wie die Spielart der Schatzsuche.
// Dieselbe Wahl-Karte an drei Stellen (Schritt 2, „Material besorgen“, „Vorbereiten“) mit Kosten und Aufwand (ohne „Bestellen bis“, Felix 25.11.);
// ein Wechsel an jeder Stelle ändert Summe, Material und Zeitplan ohne Neuladen; der Hinweis nennt die Unterschiede in Zahlen;
// jeder Kaufartikel springt mit „Selbst machen“ an die richtige Stelle; Handy 390 px ohne Überstand, Tablet: Karten nebeneinander;
// Wechsel ohne Layout-Verschiebung, Bewegung nur mit festen Werten, bei „weniger Bewegung“ ohne. Messung unverändert.
const fs=require('fs'), path=require('path');
const WK=require('../app/wichtel-kern.js');
const W=path.join(__dirname,'..','app','themen','wichtel');
const M=JSON.parse(fs.readFileSync(path.join(W,'material.json'),'utf8'));
const G=JSON.parse(fs.readFileSync(path.join(W,'geschichten.json'),'utf8'));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const wahl=(k,p='ganz')=>({ nr:WK.paket(M,p), szenario:k, erster:'2026-12-01', letzter:'2026-12-22', sonntage:p==='advent', eigene:{} });
const werte=(k,p)=>WK.wegWerte(M,G,wahl(k,p),'2026-11-23');

// 1. Rechnung ohne Browser
ok(werte('kaufen').kaufen===11 && werte('kaufen').basteln===0 && werte('kaufen').bis==='2026-11-27', 'Ganz, alles kaufen: 11 Teile bestellen, nichts basteln, bis Fr 27.11.');
ok(werte('gemischt').kaufen===4 && werte('gemischt').basteln===7 && Math.abs(werte('gemischt').summe-22.58)<0.01, 'Ganz, gemischt: 4 Teile für ca. 22,58 €, 7 Teile basteln');
ok(werte('selbst').kaufen===0 && werte('selbst').basteln===12 && werte('selbst').bis===null && werte('selbst').summe===0, 'Ganz, alles selbst: 0 €, 12 Teile basteln, nichts zu bestellen');
for(const p of Object.keys(M.pakete)) for(const k of Object.keys(M.szenarien)){
  const w=werte(k,p), e=WK.einkauf(WK.plan(M,G,wahl(k,p),'2026-11-23'));
  ok(w.kaufen===e.kaufen.length && Math.abs(w.summe-e.summe)<0.01 && w.bis===(e.kaufen[0]?e.kaufen[0].bis:null), p+'/'+k+': Werte der Karte passen zu „Material besorgen“');
}
for(const [a,b] of [['gemischt','selbst'],['gemischt','kaufen'],['selbst','kaufen'],['kaufen','selbst'],['selbst','gemischt']]){
  const l=WK.wegWechsel(werte(a), werte(b));
  ok(l.length>=2 && l.every(x=>/\d/.test(x)), 'Hinweis '+a+' → '+b+' nennt Zahlen: '+l.join(' | '));
}
ok(WK.wegWechsel(werte('gemischt'), werte('gemischt')).length===0, 'Kein Wechsel, kein Hinweis');
{ // Bestelltag vorbei (Felix 29.11.): kein Datum aus der Vergangenheit im Hinweis
  const spaet=k=>WK.wegWerte(M,G,wahl(k),'2026-11-29');
  const l=WK.wegWechsel(spaet('selbst'), spaet('gemischt'));
  ok(l.some(x=>/am besten heute bestellen/.test(x)) && !l.some(x=>/27\.11\./.test(x)), 'Bestelltag vorbei: Hinweis sagt „heute“ statt Fr 27.11. ('+l.join(' | ')+')');
  const l2=WK.wegWechsel(werte('selbst'), werte('gemischt'));
  ok(l2.some(x=>/Bestellen bis Fr 27\.11\./.test(x)), 'Bestelltag noch offen: Datum bleibt ('+l2.join(' | ')+')');
}
const ganz=WK.plan(M,G,wahl('gemischt'),'2026-11-23');
ok(WK.naechste(ganz.zeilen,'2026-11-23',[]).nr===1 && WK.naechste(ganz.zeilen,'2026-12-03',[1]).nr===2 && WK.naechste(ganz.zeilen,'2026-12-05',[1,2]).nr===3, 'Nächste Geschichte: erst 1, am 3.12. die von morgen, danach die nächste offene');
ok(WK.naechste(ganz.zeilen,'2026-12-24',[1,2,3,4,5,6,7,8])===null, 'Alles gespielt: kein Hauptknopf');
// Druckvorlagen-Seiten aus material.json stimmen mit dem PDF überein
const vorlage=fs.readFileSync(path.join(W,'druckvorlagen.html'),'utf8');
const seiten=[...vorlage.matchAll(/<!-- Seite (\d)[^>]*-->\s*<section class="seite"[^>]*>\s*<h2[^>]*>([^<]+)</g)].reduce((o,m)=>(o[m[1]]=m[2],o),{});
const SOLL={tuer:/Wichteltür/, waesche:/Waschmittel/, baustelle:/Baustellenschilder/};
ok(M.artikel.filter(a=>a.vorlage).length===3 && M.artikel.filter(a=>a.vorlage).every(a=>SOLL[a.id] && SOLL[a.id].test(seiten[a.vorlage]||'')), 'Vorlagen-Seiten passen: '+M.artikel.filter(a=>a.vorlage).map(a=>a.id+' S. '+a.vorlage+' „'+seiten[a.vorlage]+'“').join(', '));
const zeilen=WK.einkauf(WK.plan(M,G,wahl('kaufen'),'2026-11-23')).basteln;
ok(M.artikel.filter(a=>!a.aus).every(a=>zeilen.some(z=>z.statt.some(s=>s.id===a.id && s.selbst===a.selbst))), 'Alles kaufen: jeder Kaufartikel steht als „statt“ bei seiner Geschichte');

// 2. Im Browser
(async()=>{
  const { chromium }=require('playwright');
  const b=await chromium.launch();
  const neu=async(vp, opt={})=>{
    const c=await b.newContext({viewport:vp, ...opt});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.__ls=[]; try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()) window.__ls.push({v:e.value, eingabe:e.hadRecentInput}); }).observe({type:'layout-shift', buffered:true}); }catch(e){} });
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    return {c, p, errs};
  };
  // Bauplan einer Karte (ohne Text) und ihre Werte
  const bau=(p, sel)=>p.$$eval(sel+' .wahlkarte', l=>l.map(k=>{ const b=e=>e.tagName+'.'+[...e.classList].join('.')+'('+[...e.children].map(b).join(',')+')'; return b(k); }));
  const werteText=(p, sel)=>p.$$eval(sel+' .wahlkarte .werte', l=>l.map(w=>w.innerText.replace(/\s+/g,' ').trim()));
  const breit=p=>p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  const ruhig=p=>p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'), null, {timeout:3000});   // Bewegung des Schritts vorbei
  const boxen=(p, sel)=>p.$$eval(sel+' .wahlkarte', l=>l.map(k=>{ const r=k.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top+scrollY), Math.round(r.width), Math.round(r.height)].join(','); }));

  { // Handy: drei Stellen, gleiches Bauteil, Wechsel an jeder Stelle
    const {c, p, errs}=await neu({width:390, height:844});
    await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
    await p.evaluate(()=>{ window.__ohneNeuladen=1; });
    await p.click('#los'); await p.click('#s-auswahl [data-weiter]');
    // Stelle 1: Schritt 2
    ok(await p.locator('#szenarien .wahlkarte').count()===3, 'Schritt 2: drei Wahl-Karten');
    const bau1=await bau(p,'#szenarien'), werte1=await werteText(p,'#szenarien');
    ok(werte1.every(t=>/Material/.test(t) && /Basteln/.test(t) && !/Bestellen bis/.test(t)), 'Schritt 2: zwei Werte je Karte, ohne „Bestellen bis“ ('+werte1[1]+')');
    ok(await p.locator('[data-szenario=gemischt]').getAttribute('aria-pressed')==='true' && /Gemischt/.test(await p.locator('[data-szenario=gemischt] > b').innerText()), 'Schritt 2: „Gemischt“ vorgewählt, das Wort bleibt');
    ok(await breit(p), 'Schritt 2, Handy: nichts ragt heraus');
    await ruhig(p); let vorher=await boxen(p,'#szenarien');
    await p.click('[data-szenario=kaufen]');
    ok(JSON.stringify(await boxen(p,'#szenarien'))===JSON.stringify(vorher), 'Schritt 2: Karten bleiben beim Wechsel, wo sie sind');
    let h=await p.locator('#wechsel-szenario').innerText();
    ok(await p.locator('#wechsel-szenario').isVisible() && /7 Teile mehr bestellen/.test(h) && /€/.test(h), 'Schritt 2: Hinweis nennt Zahlen ('+h.replace(/\s+/g,' ')+')');
    await p.click('#s-szenario [data-weiter]');
    ok(/Alles kaufen/.test(await p.locator('#plan-zeile').innerText()) && /Mini-Garten/.test(await p.locator('#plan').innerText()), 'Wechsel in Schritt 2: Zeitplan folgt (Alles kaufen, Mini-Garten bestellen)');
    // Stelle 2: Material besorgen
    await p.click('#material');
    ok(await p.locator('#wege').isHidden() && /Alles kaufen/.test(await p.locator('#mat-weg-text').innerText()), '„Material besorgen“: Zeile nennt den Weg, Karten erst nach „Ändern“ (UNICORN-208)');
    await p.click('#mat-weg-aendern');
    ok(JSON.stringify(await bau(p,'#wege'))===JSON.stringify(bau1), '„Material besorgen“: dasselbe Bauteil wie in Schritt 2');
    ok(JSON.stringify(await werteText(p,'#wege'))===JSON.stringify(werte1), '„Material besorgen“: dieselben Werte');
    ok(await p.locator('#kauf li[data-id]').count()===11 && await p.locator('[data-weg=kaufen]').getAttribute('aria-pressed')==='true', '„Material besorgen“: Alles kaufen, 11 Teile');
    await ruhig(p); vorher=await boxen(p,'#wege');
    await p.click('[data-weg=selbst]');
    ok(JSON.stringify(await boxen(p,'#wege'))===JSON.stringify(vorher), '„Material besorgen“: Karten bleiben beim Wechsel, wo sie sind');
    h=await p.locator('#wechsel-weg').innerText();
    ok(/11 Teile weniger bestellen/.test(h) && /12 Teile mehr basteln/.test(h), '„Material besorgen“: Hinweis nennt Zahlen ('+h.replace(/\s+/g,' ')+')');
    ok(await p.locator('#kauf li[data-id]').count()===0 && /kauft nichts/.test(await p.locator('#mat-zeile').innerText()), 'Wechsel in „Material besorgen“: Material-Liste folgt sofort');
    ok(await breit(p), '„Material besorgen“, Handy: nichts ragt heraus');
    await p.click('#s-material [data-zurueck]');
    ok(/Alles selbst machen/.test(await p.locator('#plan-zeile').innerText()) && !/Bestellen bis/.test(await p.locator('#plan').innerText()), 'Wechsel in „Material besorgen“: Zeitplan folgt (nichts zu bestellen)');
    // Stelle 3: Vorbereiten
    await p.click('#vorbereiten');
    ok(/Alles selbst machen/.test(await p.locator('#vorb-weg-text').innerText()), '„Vorbereiten“: Zeile nennt den Material-Weg');
    ok(await p.locator('#vorb-wege').isHidden(), '„Vorbereiten“: Karten erst nach „Ändern“');
    await p.click('#vorb-weg-aendern');
    ok(JSON.stringify(await bau(p,'#vorb-wege'))===JSON.stringify(bau1) && JSON.stringify(await werteText(p,'#vorb-wege'))===JSON.stringify(werte1), '„Vorbereiten“: dasselbe Bauteil mit denselben Werten');
    await ruhig(p); vorher=await boxen(p,'#vorb-wege');
    await p.click('[data-vorb-weg=gemischt]');
    ok(JSON.stringify(await boxen(p,'#vorb-wege'))===JSON.stringify(vorher), '„Vorbereiten“: Karten bleiben beim Wechsel, wo sie sind');
    h=await p.locator('#wechsel-vorb').innerText();
    ok(/4 Teile mehr bestellen/.test(h) && /22,58 €/.test(h) && /5 Teile weniger basteln/.test(h), '„Vorbereiten“: Hinweis nennt Zahlen ('+h.replace(/\s+/g,' ')+')');
    ok(/Gemischt/.test(await p.locator('#vorb-weg-text').innerText()) && /etwa 23 €/.test(await p.locator('#vorb-weg-text').innerText()), 'Wechsel in „Vorbereiten“: Summe in der Zeile folgt');
    ok(await breit(p), '„Vorbereiten“, Handy: nichts ragt heraus');
    await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-materialweg-vorbereiten.png'), fullPage:true}).catch(()=>{});
    await p.click('#vorb-material');
    ok(await p.locator('#kauf li[data-id]').count()===4 && /Gemischt/.test(await p.locator('#mat-weg-text').innerText()), 'Wechsel in „Vorbereiten“: Material-Liste folgt (4 Teile)');
    await p.click('#s-material [data-zurueck]'); await p.click('#vorb-plan');
    ok(/Gemischt/.test(await p.locator('#plan-zeile').innerText()) && /Bestellen bis/.test(await p.locator('#plan').innerText()), 'Wechsel in „Vorbereiten“: Zeitplan folgt');
    ok(await p.evaluate(()=>window.__ohneNeuladen===1), 'Alles ohne Neuladen');
    const ls=await p.evaluate(()=>window.__ls), cls=ls.filter(x=>!x.eingabe).reduce((a,x)=>a+x.v,0);
    ok(cls===0, 'Wechsel ohne Layout-Verschiebung (CLS '+cls.toFixed(4)+')');
    const m=await p.evaluate(()=>(window.wichtelMessung||[]).filter(e=>e.name==='wichtel_package_chosen'));
    ok(m.length===1 && m[0].props.material==='kaufen' && m[0].props.anzahl===8, 'wichtel_package_chosen unverändert: einmal, mit material und anzahl');
    // Bewegung: Hinweis blendet mit festem Wert ein
    await p.click('#vorbereiten'); await p.click('#vorb-weg-aendern'); await p.click('[data-vorb-weg=selbst]');
    const d=await p.$eval('#wechsel-vorb', e=>e.getAnimations().map(a=>a.effect.getComputedTiming().duration));
    ok(d.length===1 && d[0]===240, 'Hinweis blendet in 240 ms ein');
    ok(errs.length===0, 'Handy: keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  { // weniger Bewegung: Hinweis ohne Bewegung, Sprung ohne Gleiten
    const {c, p}=await neu({width:390, height:844}, {reducedMotion:'reduce'});
    await p.goto(B+'/app/wichtel.html#material-weg'); await p.waitForSelector('#szenarien .wahlkarte');
    await p.click('[data-szenario=selbst]');
    ok(await p.$eval('#wechsel-szenario', e=>e.getAnimations().length)===0, 'Weniger Bewegung: Hinweis ohne Bewegung');
    await c.close();
  }

  // „Selbst machen“: jeder Kaufartikel landet an der richtigen Stelle (Ganz, alles kaufen = alle Artikel; dazu gemischt)
  for(const weg of ['kaufen','gemischt']){
    const {c, p, errs}=await neu({width:390, height:844});
    await c.addInitScript(k=>{ if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:4, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:k, erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); } }, weg);
    await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#s-material:not([hidden]) #kauf li[data-id]');
    const ids=await p.$$eval('#kauf li[data-id]', l=>l.map(x=>x.getAttribute('data-id')));
    const soll=weg==='kaufen' ? M.artikel.filter(a=>!a.aus).map(a=>a.id) : M.szenarien.gemischt.kauf;
    ok(ids.length===soll.length && soll.every(i=>ids.includes(i)), weg+': alle '+soll.length+' Kaufartikel in der Liste');
    let gut=0;
    for(const id of ids){
      const a=M.artikel.find(x=>x.id===id), nr=a.nr==='alle' ? 1 : a.nr;
      await p.click('#kauf li[data-id="'+id+'"] details.selbst > summary');   // „Oder selbst machen“ aufklappen (UNICORN-208)
      await p.click('#kauf li[data-id="'+id+'"] [data-selbst-zu]');
      const da=await p.waitForFunction(i=>{ const z=document.querySelector('#bast [data-selbst="'+i+'"]'); if(!z) return false; const r=z.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight && z.classList.contains('gezeigt') && document.activeElement===z; }, id, {timeout:4000}).then(()=>true, ()=>false);
      const z=await p.$eval('#bast [data-selbst="'+id+'"]', (e)=>({ nr:+e.closest('li').getAttribute('data-nr'), text:e.textContent, link:(e.querySelector('a.vorlage')||{}).href||'' })).catch(()=>null);
      const passt=da && z && z.nr===nr && z.text.includes(a.selbst) && (a.vorlage ? z.link.endsWith('druckvorlagen.pdf#page='+a.vorlage) : !z.link);
      if(passt) gut++; else ok(false, weg+': „Selbst machen“ bei '+id+' landet falsch '+JSON.stringify(z));
    }
    ok(gut===ids.length, weg+': „Selbst machen“ landet bei allen '+ids.length+' Artikeln an der richtigen Zeile (Geschichte, Ersatz, Vorlage)');
    if(weg==='kaufen') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-selbst-machen.png')}).catch(()=>{});
    ok(errs.length===0, weg+': keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  // Tablet: drei Karten nebeneinander, nichts ragt heraus
  for(const [name, vp] of [['Tablet quer',{width:1180,height:820}],['Tablet hoch',{width:820,height:1180}]]){
    const {c, p}=await neu(vp);
    await p.goto(B+'/app/wichtel.html#material-weg'); await p.waitForSelector('#szenarien .wahlkarte');
    await ruhig(p); const k=(await boxen(p,'#szenarien')).map(x=>x.split(',').map(Number));
    ok(k.length===3 && k[0][1]===k[1][1] && k[1][1]===k[2][1] && k[0][0]<k[1][0] && k[1][0]<k[2][0], name+': drei Karten nebeneinander');
    ok(await breit(p), name+': nichts ragt heraus');
    if(name==='Tablet quer') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-materialweg-tablet.png')}).catch(()=>{});
    await c.close();
  }

  await b.close();
  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
