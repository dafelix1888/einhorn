// „Meine Abenteuer“, Menü und „Einstellungen“ neu aufgeteilt (Felix, 29.12.2026, UNICORN-520, HPM-2 A5, A14, G3):
//   1. Feedback und Weitersagen sind auf jeder Seite der Übersicht erreichbar: am Rechner unten links ohne Scrollen, am Handy hinter „Mehr“ (2 Tipps).
//   2. Meine Abenteuer: nur Geschafftes, abgemeldet, in einem anderen Tab gelöscht.
//   3. Einstellungen: Mails ohne laufende Party, Cookies, „Alles von diesem Gerät löschen“ mit und ohne Konto, mit und ohne Netz.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const iso=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=(t,n,x)=>Object.assign({format:1, thema:t, kind:{name:'Mia', alter:5}, datum:iso(n), start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x||{});
const plan=(t,x)=>Object.assign({format:1, thema:t, variante:'a', kinder:6, strecke:1240, stand:'2026-12-20T10:00:00Z', stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+(i+1)}))}, x||{});
const SERVER={id:'p1', owner:'u1', k:{gast:'a'.repeat(24), vorausgeher:'b'.repeat(24), spiel:'c'.repeat(24)}};
const KONTO={access_token:'x', refresh_token:'y', ablauf:Date.now()+36e5, email:'eva@example.org', id:'u1'};
const RECHNER={width:1440, height:700}, HANDY={width:390, height:664};
(async()=>{
  const b=await chromium.launch(), err=[];
  // netz: {kaputt:true} = der Server antwortet nicht mehr
  async function geraet(vp, daten, netz){
    const c=await b.newContext({viewport:vp, reducedMotion:'reduce'}); netz=netz||{};
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(S+'/**', r=>netz.kaputt ? r.abort() : r.fulfill({status:200, contentType:'application/json', body:r.request().method()==='GET' ? '[]' : 'null', headers:{'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'*'}}));
    await c.addInitScript(([d, S])=>{ window.KONTO_TEST={url:S, key:'anon'}; window.EINWILLIGUNG_TEST=1; if(localStorage.getItem('__da')) return; localStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, [daten||{}, S]);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(p.url().split('/').pop()+': '+e.message)); return p;
  }
  const da=p=>p.waitForSelector('#haupt h1, #haupt .kachel, #haupt .wm, #einst-titel', {state:'attached'});
  const imBild=(p,s)=>p.evaluate(s=>{ const e=[...document.querySelectorAll(s)].find(x=>x.getBoundingClientRect().height>0); if(!e) return false; const r=e.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight && r.height>=44; }, s);
  const faelle=[];

  // 1. Menü
  faelle.push(async()=>{
    const p=await geraet(RECHNER, {'sj.party.einhorn':party('einhorn', 12), 'sj.plan.einhorn':plan('einhorn')});
    for(const u of ['index.html#/', 'index.html#/alle', 'index.html#/meine', 'index.html#/abenteuer/dino', 'einstellungen.html']){
      await p.goto(B+u); await da(p); await p.waitForSelector('.menue [data-weitersagen]:not([hidden])');
      ok(await imBild(p, '.menue [data-mn="feedback"]') && await imBild(p, '.menue [data-weitersagen]') && await imBild(p, '.menue [data-m="einstellungen"]'), 'Rechner '+u+': Feedback, Weitersagen und Einstellungen unten links, ohne Scrollen');
    }
    await p.click('.menue [data-mn="feedback"]'); await p.waitForSelector('dialog.konto-dlg[open] .mg'); ok(true, 'Rechner: „Feedback geben“ öffnet die Sterne mit einem Tipp'); await p.click('.mg [data-mb="zu"]');
    await p.click('.menue [data-weitersagen]'); await p.waitForSelector('dialog.ws-dlg[open]'); ok(/utm_content=menue/.test(decodeURIComponent(await p.locator('.ws-dlg [data-weg="whatsapp"]').getAttribute('href'))), 'Rechner: „Weitersagen“ öffnet die Auswahl, die Herkunft heißt „menue“');
    await p.context().close();
  });
  faelle.push(async()=>{
    const p=await geraet(HANDY, {'sj.party.einhorn':party('einhorn', 12), 'sj.plan.einhorn':plan('einhorn')});
    for(const u of ['index.html#/', 'index.html#/meine', 'einstellungen.html']){
      await p.goto(B+u); await da(p); await p.waitForFunction(()=>window.Weitersagen && window.Konto);
      ok(await imBild(p, '.menue .mn-mehr') && await p.evaluate(()=>![...document.querySelectorAll('body *')].some(e=>getComputedStyle(e).position==='fixed' && e.getBoundingClientRect().height>0 && !e.closest('.menue,.ew,.kopfzeile,dialog'))), 'Handy '+u+': „Mehr“ in der Leiste, kein schwebender Knopf über dem Inhalt');
      await p.click('.mn-mehr'); await p.waitForSelector('.mn-blatt[open]'); await p.evaluate(()=>Promise.all(document.querySelector('.mn-blatt').getAnimations().map(a=>a.finished)));
      const m=await p.evaluate(()=>{ const d=document.querySelector('.mn-blatt'), r=d.getBoundingClientRect(); return {t:[...d.querySelectorAll('.mn-zeile b')].map(x=>x.textContent).join('|'), recht:d.querySelectorAll('.mn-recht a').length, h:Math.min(...[...d.querySelectorAll('.mn-zeile, .mn-recht a, .mn-zu')].map(x=>x.getBoundingClientRect().height)), unten:Math.round(innerHeight-r.bottom), oben:r.top, breit:r.left>=0 && r.right<=innerWidth}; });
      ok(m.t==='Feedback geben|Schatzweg weitersagen|Einstellungen' && m.recht===2 && m.h>=44 && m.unten===0 && m.oben>0 && m.breit, 'Handy '+u+': Blatt von unten mit allem ('+m.t+', kleinste Höhe '+m.h+')');
      await p.keyboard.press('Escape'); await p.waitForFunction(()=>!document.querySelector('.mn-blatt[open]'));
      ok(await p.evaluate(()=>document.activeElement.classList.contains('mn-mehr')), 'Handy '+u+': Esc schließt, der Fokus steht wieder auf „Mehr“');
    }
    await p.click('.mn-mehr'); await p.click('.mn-blatt [data-mn="feedback"]'); await p.waitForSelector('dialog.konto-dlg[open] .mg');
    ok(!(await p.locator('.mn-blatt[open]').count()), 'Handy: Feedback in zwei Tipps, das Blatt ist zu'); await p.click('.mg [data-mb="zu"]');
    await p.click('.mn-mehr'); await p.click('.mn-blatt [data-weitersagen]'); await p.waitForSelector('dialog.ws-dlg[open]'); ok(!(await p.locator('.mn-blatt[open]').count()), 'Handy: Weitersagen in zwei Tipps'); await p.click('.ws-zu');
    await p.click('.mn-mehr'); await p.setViewportSize(RECHNER); await p.waitForFunction(()=>!document.querySelector('.mn-blatt[open]')); ok(true, 'Fenster wird breit: das Blatt geht von selbst zu');
    await p.context().close();
  });

  // 2. Meine Abenteuer
  faelle.push(async()=>{   // Nur Geschafftes, angemeldet: der Fall aus Felix' Bild
    const p=await geraet(RECHNER, {'sj.konto':KONTO, 'sj.party.einhorn':party('einhorn', -20, {server:SERVER, erledigt:{danke:true}}), 'sj.plan.einhorn':plan('einhorn'), 'sj.wichtel':{nr:[1,2,3,4,5,6,7,8], schritt:6}, 'sj.wichtel.gespielt':[1,2,3,4,5,6,7,8]});
    await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma');
    const t=await p.locator('.ma').innerText();
    ok(/Gerade läuft nichts\./.test(t) && await p.locator('.ma section').count()===1 && /Mias Einhorn-Party\s*Gefeiert am/.test(t) && /Alle 8 Bommel/.test(t), 'Nur Geschafftes: „Gerade läuft nichts“ mit Weg zum nächsten Abenteuer, darunter beide');
    await p.click('[data-ma="einhorn"] [data-ma-auf="druck"]'); ok(await p.locator('[data-ma="einhorn"] .ma-ziel:visible').count()===2 && !(await p.locator('[data-ma="wichtel"] .ma-ziel:visible').count()), 'Ausdrucken klappt nur auf der eigenen Karte auf');
    await p.click('[data-ma="einhorn"] [data-ma-auf="druck"]'); ok(!(await p.locator('.ma-ziel:visible').count()), 'Noch ein Tipp klappt es zu');
    ok(!(await p.locator('[data-ma-auf="links"]').count()) && await p.locator('.ma [data-party-weg="einhorn"]').count()===1 && /Am .+ löschen wir diese Party von selbst/.test(t), 'Geschafft: keine Links mehr, löschen geht, Löschdatum steht da');
    await p.goto(B+'einstellungen.html'); await p.waitForSelector('#mails p');
    ok(/Gerade gibt es nichts zu erinnern/.test(await p.locator('#mails').innerText()) && !(await p.locator('#mails input').count()) && !/Mia|Bommi/.test(await p.locator('main').innerText()), 'Einstellungen: ohne laufende Party ein Satz statt Schaltern, kein Abenteuer');
    await p.context().close();
  });
  faelle.push(async()=>{   // Abgemeldet: Hinweis einmal, Links verlangen das Konto. Zweiter Tab löscht die Party
    const p=await geraet(HANDY, {'sj.party.einhorn':party('einhorn', 12), 'sj.plan.einhorn':plan('einhorn'), 'sj.plan.piraten':plan('piraten')});
    await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma .wm');
    ok((await p.locator('.ma').innerText()).split('Nur auf diesem Gerät').length===2 && !/Liegt nur/.test(await p.locator('.ma').innerText()), 'Abgemeldet: der Hinweis zum Gerät steht genau einmal, oben');
    await p.click('[data-ma="einhorn"] [data-ma-auf="links"]'); await p.click('[data-ma="einhorn"] [data-konto="anmelden"]'); await p.waitForSelector('dialog.konto-dlg[open] #kd-mail'); ok(true, 'Links teilen ohne Konto: „Anmelden und sichern“ öffnet das Anmelde-Fenster');
    await p.click('dialog.konto-dlg .kd-zu, dialog.konto-dlg .neben').catch(()=>{}); await p.evaluate(()=>document.querySelector('dialog.konto-dlg').close());
    ok(await p.locator('[data-ma="piraten"] [data-ma-druck]').getAttribute('href')==='papier.html?thema=piraten&teil=route', 'Entwurf: „Ausdrucken“ führt direkt zu den Karten der Route');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), '390 px: nichts ragt seitlich heraus');
    const q=await p.context().newPage(); await q.goto(B+'einstellungen.html'); await q.waitForSelector('#mails p');
    await q.evaluate(()=>{ localStorage.removeItem('sj.party.einhorn'); localStorage.removeItem('sj.plan.einhorn'); });
    await p.waitForFunction(()=>!document.querySelector('.ma [data-welt="einhorn"]'), null, {timeout:4000}).catch(()=>{});
    ok(!(await p.locator('.ma [data-welt="einhorn"]').count()) && await p.locator('.ma [data-welt="piraten"]').count()>0, 'In einem anderen Tab gelöscht: Die Karte verschwindet auch hier');
    await p.context().close();
  });

  faelle.push(async()=>{   // UNICORN-545: Ins Konto kommen Partys und Wichtel, Routen ohne Party nicht. Der Hinweis sagt es und verspricht nichts
    const hinweis=(p,w)=>p.evaluate(w=>{ const h=document.querySelector(w+' .nur-hier'); return h && {t:h.innerText, knopf:!!h.querySelector('button'), breit:document.documentElement.scrollWidth<=innerWidth}; }, w), neu=(p,d)=>p.evaluate(d=>{ Object.keys(localStorage).filter(k=>/^sj\.(party|plan|wichtel)/.test(k)).forEach(k=>localStorage.removeItem(k)); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); window.dispatchEvent(new CustomEvent('konto', {detail:{}})); }, d);
    const p=await geraet(HANDY, {'sj.plan.piraten':plan('piraten', {weg:'schnell'})}); await p.goto(B+'index.html#/'); await p.waitForSelector('.handy .nur-hier'); let h=await hinweis(p, '.handy');
    ok(/Nur auf diesem Gerät/.test(h.t) && /Eure Route liegt nur in diesem Browser/.test(h.t) && /erst mit einer Party/.test(h.t) && !h.knopf && !/sichern/.test(h.t) && h.breit, 'Nur eine Route ohne Party: sagt, wo sie liegt, kein Knopf „sichern“');
    const link=h.t; await p.click('.handy .klein-karte[data-welt="piraten"] .knopf'); await p.waitForSelector('#pp-senden:not([hidden])'); ok(/Link schicken/.test(link) && /Link schicken/.test(await p.innerText('#pp-senden')), '„Link schicken“ gibt es dort, wo der Hinweis es sagt');
    await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma .nur-hier'); ok(!(await hinweis(p, '.ma')).knopf, 'Meine Abenteuer: derselbe Hinweis');
    await neu(p, {'sj.plan.piraten':plan('piraten', {variante:'c', stationen:[], strecke:0, weg:'schnell'}), 'sj.plan.dino':plan('dino', {variante:'c', stationen:[], strecke:0})}); h=await hinweis(p, '.ma'); ok(h && /Eure Planung liegt/.test(h.t) && !/Route|Link schicken/.test(h.t.replace(/Routen ohne/,'')), 'Nur drinnen geplant: keine Rede von einer Route');
    await neu(p, {'sj.party.ritter':party('ritter', 5, {fremd:true}), 'sj.plan.ritter':plan('ritter')}); ok(!(await hinweis(p, '.ma')), 'Nur eine fremde Party: kein Hinweis, es ist nicht eure');
    await neu(p, {'sj.wichtel':{schritt:1, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2027-12-01', letzter:'2027-12-22', eigene:{}}}); ok(!(await hinweis(p, '.ma')), 'Wichtel früher nur geöffnet: kein Hinweis');
    await neu(p, {'sj.wichtel':{schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2027-12-01', letzter:'2027-12-22', eigene:{}}}); h=await hinweis(p, '.ma'); ok(h && h.knopf, 'Wichtel geplant: „Anmelden und sichern“ ist da');
    await neu(p, {'sj.party.einhorn':party('einhorn', 12), 'sj.plan.einhorn':plan('einhorn'), 'sj.party.dino':party('dino', 30), 'sj.plan.dino':plan('dino'), 'sj.plan.piraten':plan('piraten')}); h=await hinweis(p, '.ma');
    ok(h.knopf && /Partys und Wichtel ins Konto/.test(h.t) && /Routen ohne Party bleiben auf diesem Gerät/.test(h.t), 'Party und Route: Hinweis nennt, was ins Konto kommt und was hier bleibt');
    const da=[], j=(r,x)=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(x), headers:{'Access-Control-Allow-Origin':'*'}});
    await p.route(S+'/auth/v1/verify', r=>r.request().method()==='POST' ? j(r, {access_token:'x', refresh_token:'y', expires_in:3600, user:{id:'u1', email:'eva@example.org'}}) : r.fallback()); await p.route(S+'/rest/v1/parties**', r=>{ if(r.request().method()==='POST') da.push(JSON.parse(r.request().postData()).thema); return r.fallback(); });
    await p.click('.ma [data-nur-hier]'); await p.waitForSelector('dialog.konto-dlg[open] #kd-mail'); const f1=await p.innerText('dialog.konto-dlg'); ok(/Partys und Wichtel kommen ins Konto/.test(f1) && /Routen ohne Party bleiben auf diesem Gerät/.test(f1), 'Anmelde-Fenster sagt dasselbe');
    await p.fill('#kd-mail', 'eva@example.org'); await p.click('#kd-los'); await p.fill('#kd-code', '123456'); await p.waitForSelector('.kd-fertig'); ok(/Ab jetzt kommen Partys und Wichtel auch ins Konto/.test(await p.innerText('.kd-fertig')), 'Danach: kein „Jetzt liegt es auch im Konto“ für alles');
    for(let i=0;i<60 && !(da.includes('einhorn') && da.includes('dino'));i++) await p.waitForTimeout(100); ok(da.includes('einhorn') && da.includes('dino') && !da.includes('piraten'), 'Beide Partys gehen ins Konto, die Route ohne Party nicht ('+da.join(', ')+')');
    await p.context().close();
  });

  // 3. Einstellungen: Cookies und „Alles löschen“
  faelle.push(async()=>{   // Abgemeldet
    const p=await geraet(HANDY, {'sj.party.einhorn':party('einhorn', 12), 'sj.plan.einhorn':plan('einhorn'), 'sj.plan.dino':plan('dino', {weg:'schnell'}), 'sj.party.ritter':party('ritter', 5, {fremd:true, kind:{name:'Leo', alter:5}}), 'sj.einwilligung':{v:1, ja:false, am:new Date().toISOString()}});
    await p.goto(B+'einstellungen.html'); await p.waitForSelector('#mails img, #mails p');
    ok(/abgelehnt\. Beim Spiel der Kinder nie\./.test(await p.locator('#es-cookies').innerText()) && !(await p.evaluate(()=>!!document.querySelector('script[src*="googletagmanager"]'))), 'Cookies: zeigt die Wahl, in der App lädt nichts von Google');
    await p.click('[data-einwilligung]'); await p.click('[data-ew="ja"]'); await p.waitForFunction(()=>/erlaubt/.test(document.getElementById('es-cookies').textContent));
    ok(!(await p.evaluate(()=>!!document.querySelector('script[src*="googletagmanager"]'))) && await p.evaluate(()=>getComputedStyle(document.body).paddingBottom)!=='0px', 'Cookies: Wahl geändert, trotzdem kein Google in der App, die Leiste unten behält ihren Platz');
    await p.evaluate(()=>Promise.all([caches.open('wichtel-dateien').then(c=>c.put('/x', new Response('x'))), new Promise(o=>{ const q=indexedDB.open('sj.einhorn',1); q.onupgradeneeded=()=>q.result.createObjectStore('clips'); q.onsuccess=()=>{ q.result.close(); o(); }; })]));
    await p.click('#es-alles-weg'); const t=await p.locator('.es-frage').innerText();
    ok(/nur auf diesem Gerät und ist danach weg/.test(t) && /Mias Party/.test(t) && /Schnellstart: Das verlorene Dino-Ei/.test(t) && !/Leo/.test(t) && !/abgemeldet/.test(t), 'Alles löschen: nennt, was nur hier liegt, ohne die fremde Party');
    ok(await p.evaluate(()=>document.activeElement.hasAttribute('data-es-behalten')), 'Der Fokus steht auf „Behalten“');
    await p.click('[data-es-behalten]'); ok(await p.evaluate(()=>!!localStorage.getItem('sj.party.einhorn')), '„Behalten“ ändert nichts');
    await p.click('#es-alles-weg'); await Promise.all([p.waitForURL(/\/app\/#\/$/), p.click('[data-es-jetzt]')]); await da(p);
    const r=await p.evaluate(async()=>({k:Object.keys(localStorage).filter(k=>/^sj/.test(k)), c:(await caches.keys()).filter(k=>/^wichtel/.test(k)), d:(await indexedDB.databases()).map(x=>x.name)}));
    ok(!r.k.filter(k=>!/^sj\.(zuletzt|uebersicht)/.test(k)).length && !r.c.length && !r.d.includes('sj.einhorn'), 'Danach ist alles weg: Angaben, Heruntergeladenes, Aufnahmen ('+JSON.stringify(r)+')');
    await p.context().close();
  });
  faelle.push(async()=>{   // Angemeldet, erst ohne Netz, dann mit
    const netz={}, p=await geraet(RECHNER, {'sj.konto':KONTO, 'sj.party.einhorn':party('einhorn', 12, {server:SERVER}), 'sj.plan.einhorn':plan('einhorn')}, netz);
    await p.goto(B+'einstellungen.html'); await p.waitForSelector('#mails [data-es-vortag]');
    netz.kaputt=true; await p.click('#mails [data-es-nachher]'); await p.waitForFunction(()=>/nicht geklappt/.test(document.querySelector('[data-es-f]').textContent), null, {timeout:9000}).catch(()=>{});
    ok(/Hat gerade nicht geklappt/.test(await p.locator('[data-es-f]').innerText()) && !(await p.isChecked('#mails [data-es-nachher]')), 'Mail-Schalter ohne Netz: springt zurück und sagt es');
    await p.click('#es-alles-weg'); const t=await p.locator('.es-frage').innerText();
    ok(/Ihr werdet abgemeldet\. Was im Konto liegt, bleibt dort/.test(t) && !/danach weg/.test(t), 'Alles löschen, angemeldet: Was im Konto liegt, bleibt dort');
    await p.click('[data-es-jetzt]'); await p.waitForFunction(()=>/Trotzdem löschen\?/.test(document.querySelector('.es-frage').textContent), null, {timeout:12000}).catch(()=>{});
    ok(/ließen sich gerade nicht im Konto sichern/.test(await p.locator('.es-frage').innerText()) && await p.evaluate(()=>!!localStorage.getItem('sj.party.einhorn')), 'Ohne Netz: nichts geht still verloren, es wird noch einmal gefragt');
    await p.click('[data-es-behalten]'); ok(await p.evaluate(()=>!!localStorage.getItem('sj.party.einhorn')) && /braucht ihr ein Konto/.test(await p.locator('#mails').innerText()), '„Behalten“: Die Party bleibt auf dem Gerät, die Mails zeigen „abgemeldet“');
    await p.context().close();
    const q=await geraet(RECHNER, {'sj.konto':KONTO, 'sj.party.einhorn':party('einhorn', 12, {server:SERVER}), 'sj.plan.einhorn':plan('einhorn')});
    await q.goto(B+'einstellungen.html'); await q.waitForSelector('#mails [data-es-vortag]'); await q.click('#es-alles-weg');
    await Promise.all([q.waitForURL(/\/app\/#\/$/, {timeout:20000}), q.click('[data-es-jetzt]')]);
    ok(await q.evaluate(()=>!localStorage.getItem('sj.party.einhorn') && !localStorage.getItem('sj.konto')), 'Mit Netz: gesichert, abgemeldet, alles vom Gerät weg');
    await q.context().close();
  });

  (await Promise.allSettled(faelle.map(x=>x()))).forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Fall '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n').slice(0,3).join(' ')); });
  ok(!err.length, 'Keine Skriptfehler'+(err.length ? ': '+err.slice(0,3).join(' | ') : ''));
  await b.close(); console.log(f ? f+' Fehler' : 'Alles grün'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
