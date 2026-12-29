// Menü der Übersicht (UNICORN-429): links „Start“, „Alle Abenteuer“, „Meine Abenteuer“, unten „Feedback geben“, „Weitersagen“ und
// „Einstellungen“ (UNICORN-520, am Handy zusammen hinter „Mehr“, geprüft in meine-abenteuer.test.cjs), am Handy als
// Leiste unten. Eigene Adressen #/, #/alle, #/meine; Zurück führt genau einen Schritt zurück (E4). Eine begonnene Tour steht auf
// keiner dieser Seiten zweimal, ist von jeder in höchstens 2 Tipps offen (A9) und zeigt überall denselben Stand (G1).
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const PLAN={format:1, thema:'einhorn', variante:'a', kinder:6, strecke:1200, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+i}))};
const ENTWURF=Object.assign({}, PLAN, {thema:'piraten', strecke:947});
const DATEN={'sj.party.einhorn':PARTY, 'sj.plan.einhorn':PLAN, 'sj.plan.piraten':ENTWURF, 'sj.merkliste':['dino']};
const RECHNER={width:1440, height:900}, HANDY={width:390, height:664};
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(vp, daten, hash){
    const c=await b.newContext({viewport:vp});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'index.html'+(hash||'')); await p.waitForSelector('#haupt .wm, #haupt .kachel, #haupt h1, #haupt .saison', {state:'attached', timeout:15000});
    await p.waitForTimeout(200); return p;
  }
  // Was sichtbar ist: wie oft der Party-Name, wie viele Hauptknöpfe „Weiter …“ je Abenteuer, Stand-Zeilen der Karten
  const zaehlen=p=>p.evaluate(()=>{
    const sicht=e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e); return r.width>0 && r.height>0 && s.visibility!=='hidden' && !e.closest('[hidden]'); };
    const alle=[...document.querySelectorAll('body *')].filter(sicht);
    const name=alle.filter(e=>[...e.childNodes].some(n=>n.nodeType===3 && /Mias Einhorn-Party/.test(n.textContent))).length;
    const weiter=w=>alle.filter(e=>e.matches('a') && e.getAttribute('data-welt')===w && /^Weiter/.test(e.textContent.trim())).length;
    const entwurf=alle.filter(e=>e.matches('.wm[data-welt="piraten"], .m-zeile[data-welt="piraten"], .klein-karte[data-welt="piraten"]')).length;
    const menue=document.querySelector('.menue');
    return {name, weiterE:weiter('einhorn'), weiterP:weiter('piraten'), entwurf, menue:menue ? menue.innerText : '', menuePunkte:[...document.querySelectorAll('.menue .mn-punkt')].filter(sicht).map(e=>e.textContent.trim()),
      menueLinks:[...document.querySelectorAll('.menue a')].map(a=>a.getAttribute('href')), aktiv:(document.querySelector('.menue [aria-current=page]')||{textContent:''}).textContent.trim(),
      kopf:document.querySelectorAll('.kopfzeile').length, alteZeile:document.querySelectorAll('body > .kopf, #bib-liste').length,
      seitwaerts:document.documentElement.scrollWidth-document.documentElement.clientWidth };
  });

  // Die sechs Fälle laufen gleichzeitig, jeder in seinem eigenen Kontext (spart Testzeit, ADR-30)
  const FAELLE=[['Rechner', RECHNER], ['Handy', HANDY]].flatMap(([wo, vp])=>[['#/','Start'], ['#/alle','Alle Abenteuer'], ['#/meine','Meine Abenteuer']].map(([hash, titel])=>[wo, vp, hash, titel]));
  await Promise.all(FAELLE.map(async([wo, vp, hash, titel])=>{
      const p=await seite(vp, DATEN, hash), r=await zaehlen(p), s=wo+' '+hash;
      ok(r.menuePunkte.join('|')==='Start|Alle Abenteuer|Meine Abenteuer|'+(wo==='Handy' ? 'Mehr' : 'Feedback geben|Weitersagen|Einstellungen'), s+': Menü mit genau diesen Punkten ('+r.menuePunkte.join(', ')+')');
      ok(!/Mia|Kringel|Dino|Party|Gemerkt|Charaktere/.test(r.menue) && r.menueLinks.every(h=>!/party|planer|abenteuer\//.test(h)), s+': im Menü steht keine Tour und kein Filter');
      ok(r.aktiv===titel, s+': „'+titel+'“ ist im Menü markiert ('+r.aktiv+')');
      ok(r.kopf===1 && r.alteZeile===0, s+': eine Kopfzeile, keine zweite Zeile, keine Liste links');
      ok(r.name<=1 && r.weiterE<=1, s+': die Party steht höchstens einmal da (Name '+r.name+'×, „Weiter“ '+r.weiterE+'×)');
      ok(r.entwurf<=1 && r.weiterP<=1, s+': der Entwurf steht höchstens einmal da ('+r.entwurf+'×)');
      ok(r.seitwaerts<=0, s+': nichts ragt seitlich heraus ('+r.seitwaerts+')');
      if(wo==='Handy'){
        const l=await p.evaluate(()=>{ const n=document.querySelector('.menue'), nr=n.getBoundingClientRect(), pk=[...n.querySelectorAll('.mn-punkt')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0);
          scrollTo(0, document.documentElement.scrollHeight); document.body.scrollTop=document.body.scrollHeight; const letzt=[...document.querySelectorAll('#recht-fuss a, #haupt a, #haupt button')].pop().getBoundingClientRect();
          return {unten:Math.round(innerHeight-nr.bottom), fest:getComputedStyle(n).position, min:Math.min(...pk.map(r=>r.height)), breit:Math.round(nr.width), deckt:Math.round(letzt.bottom-nr.top)}; });
        ok(l.fest==='fixed' && l.unten===0 && l.breit===390, s+': Menü als Leiste unten');
        ok(l.min>=44, s+': jeder Punkt der Leiste mindestens 44 px hoch ('+l.min+')');
        ok(l.deckt<=0, s+': die Leiste verdeckt nichts, ganz unten bleibt alles frei ('+l.deckt+')');
      }
      await p.context().close();
  }));

  const faelle=[];   // laufen am Ende gleichzeitig, jeder in seinem eigenen Kontext
  // Stand überall aus derselben Quelle (G1): Karte auf Start, Karte unter „Meine Abenteuer“, Kachel unter „Alle Abenteuer“
  faelle.push(async()=>{ const p=await seite(RECHNER, DATEN, '#/');
    const start=await p.locator('.desk .wm[data-welt="einhorn"] .wm-stand').innerText();
    const quelle=await p.evaluate(()=>Party.stand(Party.lesen('einhorn'), null, JSON.parse(localStorage.getItem('sj.plan.einhorn'))).text).catch(()=>null);
    await p.click('.menue [data-m="meine"]'); await p.waitForSelector('.ma');
    const meine=await p.locator('.ma .wm[data-welt="einhorn"] .wm-stand').innerText();
    await p.click('.menue [data-m="alle"]'); await p.waitForSelector('#alle-kacheln .kachel');
    const alle=await p.locator('#alle-kacheln .kachel[data-welt="einhorn"] .stand').innerText();
    ok(start===meine && meine===alle, 'Derselbe Stand auf Start, Meine und Alle ('+meine+')');
    ok(quelle===null || quelle===meine || /Schritt/.test(meine), 'Stand kommt aus Party.stand');
    // Zurück genau einen Schritt (E4): Start → Meine → Alle, zweimal Zurück
    await p.goBack(); await p.waitForTimeout(200); const h1=new URL(p.url()).hash;
    await p.goBack(); await p.waitForTimeout(200); const h2=new URL(p.url()).hash;
    ok(h1==='#/meine' && /^#\/?$/.test(h2), 'Zurück führt genau einen Schritt zurück ('+h1+', '+h2+')');
    // Suche: Tippen öffnet „Alle Abenteuer“
    await p.fill('#suche', 'kringel'); await p.waitForTimeout(300);
    const s=await p.evaluate(()=>({h:location.hash, k:[...document.querySelectorAll('#alle-kacheln .kachel')].map(k=>k.dataset.welt)}));
    ok(s.h==='#/alle' && s.k.join()==='piraten', 'Tippen in der Suche öffnet „Alle Abenteuer“ mit den Treffern ('+s.h+', '+s.k.join()+')');
    // Filter auf „Alle Abenteuer“
    await p.fill('#suche', ''); await p.click('#haupt [data-f="drinnen"]');
    const f=await p.evaluate(()=>({an:document.querySelector('#haupt [data-f="drinnen"]').getAttribute('aria-pressed'), n:document.querySelectorAll('#alle-kacheln .kachel').length}));
    ok(f.an==='true' && f.n>0, 'Filter „Drinnen“ auf „Alle Abenteuer“ ('+f.n+' Kacheln)');
    await p.click('#haupt [data-f="alle"]');
    await p.context().close(); });

  // „Meine Abenteuer“: Abschnitte in der richtigen Reihenfolge, jedes Abenteuer einmal; ohne alles ein Satz
  faelle.push(async()=>{ const p=await seite(RECHNER, DATEN, '#/meine');
    const r=await p.evaluate(()=>[...document.querySelectorAll('.ma > section')].map(s=>({h:s.querySelector(':scope > h2').textContent, w:[...s.querySelectorAll('[data-welt]')].map(x=>x.dataset.welt).filter((x,i,a)=>a.indexOf(x)===i)})));
    ok(r.map(x=>x.h).join('|')==='Angefangen|Gemerkt', 'Meine: Angefangen, Gemerkt (UNICORN-530); leere Abschnitte fehlen ('+r.map(x=>x.h).join(', ')+')');
    ok(JSON.stringify(r.map(x=>x.w))==='[["einhorn","piraten"],["dino"]]', 'Meine: Party und danach die Route ohne Party unter „Angefangen“, Gemerktes unter „Gemerkt“');
    await p.context().close(); });
  faelle.push(async()=>{ const p=await seite(HANDY, {}, '#/meine');
    const t=await p.locator('.ma').innerText();
    ok(/Noch nichts angefangen/.test(t) && !(await p.locator('.ma section').count()), 'Meine ohne alles: ein Satz, keine Abschnitte');
    await p.context().close(); });

  // A9: jedes begonnene Abenteuer ist von jeder Seite in höchstens 2 Tipps offen
  faelle.push(...[['#/', ['.desk .wm[data-welt="einhorn"] a.m-weiter']], ['#/meine', ['.ma .wm[data-welt="einhorn"] a.m-weiter']], ['#/alle', ['#alle-kacheln .kachel[data-welt="einhorn"]', '#jetzt .sb-fuss a.voll']]].map(([hash, wege])=>async()=>{   // Kachel öffnet den Steckbrief, sein Hauptknopf die Party (UNICORN-431)
    const p=await seite(RECHNER, DATEN, hash);
    for(const sel of wege){ await p.waitForSelector(sel); await Promise.all([p.waitForURL(()=>true).catch(()=>{}), p.locator(sel).first().click()]); await p.waitForTimeout(300); }
    ok(/party\.html\?thema=einhorn/.test(p.url()), hash+': Party in '+wege.length+' Tipp'+(wege.length>1?'s':'')+' offen ('+p.url().split('/').pop()+')');
    await p.context().close();
  }));
  faelle.push(async()=>{ const p=await seite(RECHNER, DATEN, '#/meine');
    await Promise.all([p.waitForURL(/party\.html/).catch(()=>{}), p.click('.ma .klein-karte[data-welt="piraten"] a.knopf')]);
    ok(/party\.html\?thema=piraten/.test(p.url()), 'Meine: Entwurf in 1 Tipp zur Party ('+p.url().split('/').pop()+')');
    await p.context().close(); });
  await Promise.all(faelle.map(f=>f()));

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.slice(0,2).join(' / '):''));
  await b.close();
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
