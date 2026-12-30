// Eine Kopfzeile für alle Eltern-Seiten (UNICORN-176): „Schatzweg“ (immer zur Startseite schatzweg.de, UNICORN-495), „Alle Abenteuer“ und der Konto-Knopf,
// gleicher Aufbau und gleiche Höhe auf allen Eltern-Seiten beider Abenteuer und der Plattform (Impressum, Datenschutz, Abbestellen: UNICORN-205), statisch im HTML, nicht im Druck,
// nicht auf den Kinder-Ansichten. Ohne Server ist der Konto-Knopf weg, ohne Fehler.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const APP=path.join(__dirname,'..','app');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

const party={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
const plan={format:1,thema:'einhorn',variante:'a',kinder:6,strecke:1200,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001,lng:10+i*.001,name:'Ort '+i}))};
// Seite, Adresse, worauf gewartet wird (wie in den vorhandenen Tests)
const SEITEN=[
  ['index.html', '/app/index.html', '#haupt'],
  ['party.html', '/app/party.html?thema=einhorn', '.held'],
  ['planer.html', '/app/planer.html?thema=einhorn', '#variante'],
  ['bereit.html', '/app/bereit.html?thema=einhorn', '#liste'],
  ['druck.html', '/app/druck.html?thema=einhorn', '#drucken'],
  ['papier.html', '/app/papier.html?thema=einhorn', '#pp-liste'],
  ['vorlesen.html', '/app/vorlesen.html?thema=einhorn', 'main'],   // UNICORN-478
  ['wichtel.html', '/app/wichtel.html', '#los'],
  ['wichtel-feedback.html', '/app/wichtel-feedback.html?m=1', '#senden'],
  // Rechtliches und der Abbestell-Link aus der Mail (UNICORN-205): auch direkt geöffnet 1 Tipp zur Übersicht (Regel A0)
  ['impressum.html', '/app/impressum.html', 'h1'],
  ['kontakt.html', '/app/kontakt.html', 'h1'],
  ['datenschutz.html', '/app/datenschutz.html', 'h1'],
  ['abbestellen.html', '/app/abbestellen.html', '#titel'],
  ['bescheid.html', '/app/bescheid.html?bestaetigen=testtoken123', '#titel'],   // UNICORN-114
];
// Ohne Kopfzeile: Kinder-Ansichten und die Seite für den Vorausgeher (Helfer sehen nie den Katalog, UNICORN-25)
const KINDER=[['spiel.html','/app/spiel.html?thema=einhorn'],['wichtel-kind.html','/app/wichtel-kind.html'],['vorausgeher.html','/app/vorausgeher.html?thema=einhorn']];

// ---------- Im HTML: statisch, einmal, Skript nach konto.js; Kinder-Ansichten ohne ----------
for(const [s] of SEITEN){
  const h=lies(s), n=(h.match(/<header class="kopfzeile">/g)||[]).length;
  ok(n===1, s+': Kopfzeile steht einmal statisch im HTML');
  const k=h.indexOf('<script src="konto.js"></script>'), kp=h.indexOf('<script src="kopf.js"></script>');
  ok(k>0 && kp>k, s+': kopf.js nach konto.js');
}
for(const [s] of KINDER) ok(!/kopfzeile|kopf\.js/.test(lies(s)), s+': Kinder-Ansicht ohne Kopfzeile');
ok(!/wichtel/i.test(lies('kopf.js')), 'kopf.js nennt kein Abenteuer beim Namen');
ok(/\.kopfzeile\{[^}]*view-transition-name:kopfzeile/.test(lies('basis.css')), 'basis.css: eigener view-transition-name für die Kopfzeile');
ok(lies('sw.js').includes("'./kopf.js'"), 'Service Worker: kopf.js im Vorrat');

(async()=>{
  const b=await chromium.launch(), fehler=[];
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage(); p.on('pageerror', e=>fehler.push(p.url().split('/').pop()+': '+e.message));
  await p.goto(B+'/app/impressum.html');
  await p.evaluate(([a,b])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(a)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(b)); }, [party, plan]);

  const hoehen={};
  for(const [s, url, warte] of SEITEN){
    await p.goto(B+url); await p.waitForSelector(warte, {state:'attached', timeout:20000}).catch(()=>{}); await p.waitForTimeout(300);
    const r=await p.evaluate(()=>{
      const k=document.querySelectorAll('.kopfzeile'), z=k[0]; if(!z) return {anzahl:0};
      const m=z.querySelector('.kopf-marke'), l=z.querySelector('.kopf-link'), b=z.querySelector('.kopf-konto');
      const g=e=>{ const r=e.getBoundingClientRect(); return {w:r.width, h:r.height}; };
      const ziel=a=>{ if(!a) return ''; const u=new URL(a.href); return u.pathname.replace(/index\.html$/,'')+u.hash; };
      return { anzahl:k.length, hoehe:z.getBoundingClientRect().height, oben:z.getBoundingClientRect().top,
        marke:m && m.textContent.trim(), markeZiel:ziel(m), link:l && l.textContent.trim(), linkZiel:ziel(l),
        konto:b && b.tagName, kontoText:b && b.textContent.trim(), kontoSichtbar:!!b && !b.hidden && b.getBoundingClientRect().width>0,
        flaechen:[m,l,b].filter(Boolean).map(g), name:getComputedStyle(z).viewTransitionName,
        seitwaerts:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        erste:document.body.firstElementChild===z || (document.body.firstElementChild && document.body.firstElementChild.nextElementSibling===z && document.body.firstElementChild.tagName==='SCRIPT') };
    });
    ok(r.anzahl===1, s+': genau eine Kopfzeile');
    if(!r.anzahl) continue;
    hoehen[s]=r.hoehe;
    ok(r.oben===0 && r.erste, s+': Kopfzeile ganz oben');
    ok(r.marke==='Schatzweg' && r.markeZiel==='/', s+': „Schatzweg“ führt zur Startseite ('+r.markeZiel+')');
    ok(r.link==='Alle Abenteuer' && r.linkZiel==='/app/#/alle', s+': „Alle Abenteuer“ führt zur Liste aller Abenteuer ('+r.linkZiel+')');
    ok(r.konto==='BUTTON' && r.kontoSichtbar && r.kontoText==='Anmelden', s+': Konto-Knopf „Anmelden“ ('+r.kontoText+')');
    ok(r.flaechen.length===3 && r.flaechen.every(x=>x.h>=44 && x.w>=44), s+': Tippflächen ≥ 44 px ('+r.flaechen.map(x=>Math.round(x.w)+'×'+Math.round(x.h)).join(', ')+')');
    ok(r.seitwaerts<=0, s+': kein Seitwärts-Scrollen bei 390 px ('+r.seitwaerts+')');
    ok(r.name==='kopfzeile', s+': view-transition-name kopfzeile');
    // Andere Handys: alles passt in die Zeile, nichts wird abgeschnitten; ab 390 px kein Seitwärts-Scrollen. Die Seite wird dafür nicht neu geladen, nur schmaler oder breiter (spart Testzeit, ADR-30)
    for(const w of [320,360,375,390,430]){
      await p.setViewportSize({width:w, height:740}); await p.waitForTimeout(60);
      const r=await p.evaluate(()=>{ const z=document.querySelector('.kopfzeile'), zr=z.getBoundingClientRect(), st=getComputedStyle(z), kinder=[...z.querySelectorAll('.kopf-marke,.kopf-link,.kopf-konto')].filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
        return { innen:Math.round(Math.max(...kinder.map(k=>k.right))-(zr.right-parseFloat(st.paddingRight))), seite:document.documentElement.scrollWidth-document.documentElement.clientWidth, h:zr.height }; });
      ok(r.innen<=0 && (w<390 || r.seite<=0) && Math.abs(r.h-hoehen[s])<=1, s+' bei '+w+' px: Kopfzeile passt ('+r.innen+'/'+r.seite+')');   // unter 390 px nur die Kopfzeile: druck.html ist dort schon vorher breiter (Vorschau)
    }
    await p.setViewportSize({width:390, height:844});
  }
  await p.setViewportSize({width:390, height:844});
  const h=Object.values(hoehen), min=Math.min(...h), max=Math.max(...h);
  ok(h.length===SEITEN.length && max-min<=1, 'gleiche Höhe auf allen Seiten ('+Object.entries(hoehen).map(([s,x])=>s+' '+x).join(', ')+')');

  // „Schatzweg“ führt von jeder Seite zur Startseite, auch aus der Übersicht, angemeldet und abgemeldet (Felix, 28.12., UNICORN-495)
  for(const an of [false, true]){
    await p.evaluate(an=>{ if(an) localStorage.setItem('sj.konto', JSON.stringify({access_token:'x', refresh_token:'y', expires_at:Math.floor(Date.now()/1000)+3600, email:'eva@example.org', id:'u1'})); else localStorage.removeItem('sj.konto'); }, an);
    for(const u of ['/app/index.html#/', '/app/index.html#/abenteuer/einhorn', '/app/einstellungen.html', '/app/party.html?thema=einhorn']){
      await p.goto(B+u); await p.waitForTimeout(200); await p.click('.kopfzeile .kopf-marke'); await p.waitForURL(B+'/', {timeout:8000}).catch(()=>{});
      ok(new URL(p.url()).pathname==='/', u+(an?' angemeldet':' abgemeldet')+': „Schatzweg“ öffnet die Startseite ('+new URL(p.url()).pathname+')');
    }
  }
  await p.evaluate(()=>localStorage.removeItem('sj.konto'));
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
  // War die Übersicht vorher offen, springt „Alle Abenteuer“ dorthin zurück (UNICORN-187), sonst öffnet es ./#/alle (UNICORN-546)
  await Promise.all([p.waitForURL(u=>/^\/app\/(index\.html)?$/.test(new URL(u).pathname) && new URL(u).hash==='#/alle'), p.click('.kopfzeile .kopf-link')]);
  ok(true, 'Bommi: „Alle Abenteuer“ führt zur Liste');

  // Nicht angemeldet: „Anmelden“ öffnet gleich das Anmelde-Fenster (UNICORN-433); auf Bommis Seite Bommis Anmelde-Fenster
  await p.goto(B+'/app/party.html?thema=einhorn'); await p.waitForSelector('.held');
  await p.click('.kopfzeile .kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open] #kd-mail');
  ok(await p.locator('dialog.konto-dlg[open] #kd-mail').count()===1, 'Party: „Anmelden“ öffnet das Anmelde-Fenster');
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
  await p.click('.kopfzeile .kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open] #kd-mail');
  ok(/Bommi/.test(await p.locator('dialog.konto-dlg[open] h2').innerText()), 'Bommi: „Anmelden“ öffnet Bommis Anmelde-Fenster');

  // Angemeldet: Kreis mit Anfangsbuchstaben, öffnet das Fenster „Euer Konto“ auf derselben Seite (UNICORN-495), nicht die Seite „Einstellungen“
  await p.evaluate(()=>localStorage.setItem('sj.konto', JSON.stringify({access_token:'x', refresh_token:'y', expires_at:Math.floor(Date.now()/1000)+3600, email:'eva@example.org', id:'u1'})));
  for(const [s, url, warte] of [SEITEN[0], SEITEN[3], SEITEN[5]]){
    await p.goto(B+url); await p.waitForSelector(warte, {state:'attached'}).catch(()=>{});
    const t=await p.locator('.kopfzeile .kopf-konto').evaluate(e=>({t:e.textContent.trim(), an:e.classList.contains('an'), l:e.getAttribute('aria-label'), h:e.getBoundingClientRect().height}));
    ok(t.t==='E' && t.an && t.l==='Euer Konto' && t.h>=44, s+': angemeldet Kreis „E“ („Euer Konto“)');
    const vorher=p.url(); await p.click('.kopfzeile .kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open] .kd-konto');
    const k=await p.locator('.kd-konto').innerText();
    ok(p.url()===vorher && /Euer Konto/.test(k) && /eva@example\.org/.test(k) && /Abmelden/.test(k) && !/Mail am|Links teilen|Ausdrucken/.test(k), s+': Kreis öffnet „Euer Konto“ mit Adresse und „Abmelden“, sonst nichts');
  }
  // „Einstellungen“ ist etwas anderes: Aussehen, Mails, dieses Gerät. Kein Konto und keine Abenteuer (UNICORN-520)
  await p.goto(B+'/app/einstellungen.html'); await p.waitForSelector('#mails:not([hidden])');
  const es=await p.locator('main').innerText();
  ok(/Aussehen/.test(es) && /Mails/.test(es) && /Dieses Gerät/.test(es) && !/Eure Abenteuer|Geschafft|Euer Konto|Abmelden|eva@example/.test(es), '„Einstellungen“: Aussehen, Mails, dieses Gerät, keine Abenteuer, kein Konto und kein „Abmelden“');
  // Startseite und Landingpages führen mit #konto in dasselbe Fenster
  await p.goto(B+'/app/#konto'); await p.waitForSelector('dialog.konto-dlg[open] .kd-konto', {timeout:8000});
  ok(new URL(p.url()).hash==='', '/app/#konto öffnet „Euer Konto“');
  // Abmelden im Fenster: Knopf zeigt wieder „Anmelden“
  p.once('dialog', d=>d.accept());
  await p.click('.kd-konto [data-konto="abmelden"]'); await p.waitForSelector('.kd-abgemeldet');
  ok(await p.locator('.kopfzeile .kopf-konto').innerText()==='Anmelden', 'nach dem Abmelden wieder „Anmelden“');

  // Druck: keine Kopfzeile
  await p.goto(B+'/app/druck.html?thema=einhorn'); await p.waitForSelector('#drucken');
  await p.emulateMedia({media:'print'});
  ok(!(await p.locator('.kopfzeile').isVisible()), 'Druck: keine Kopfzeile');
  await p.emulateMedia({media:'screen'});

  // Kinder-Ansichten ohne Kopfzeile
  for(const [s, url] of KINDER){
    await p.goto(B+url, {waitUntil:'domcontentloaded'}); await p.waitForTimeout(500);
    ok(await p.locator('.kopfzeile').count()===0, s+': keine Kopfzeile');
  }

  // Ohne Server (kein Konto): Knopf weg, Links bleiben, keine Fehler
  const c2=await b.newContext({viewport:{width:390,height:844}});
  await c2.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c2.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const q=await c2.newPage(); q.on('pageerror', e=>fehler.push('ohne Server '+q.url().split('/').pop()+': '+e.message));
  for(const [s, url, warte] of [SEITEN[0], SEITEN[1], SEITEN[5], SEITEN[6]]){
    await q.goto(B+url); await q.waitForSelector(s==='party.html' ? '.kopfzeile' : warte, {state:'attached'}).catch(()=>{}); await q.waitForTimeout(200);   // hier ist keine Party da, auf .held würde 30 Sekunden vergeblich gewartet
    const r=await q.evaluate(()=>({k:document.querySelector('.kopfzeile .kopf-konto').hidden, l:!!document.querySelector('.kopfzeile .kopf-link'), h:document.querySelector('.kopfzeile').getBoundingClientRect().height}));
    ok(r.k && r.l && Math.abs(r.h-hoehen[s])<=1, s+': ohne Server kein Konto-Knopf, gleiche Höhe');
  }
  // Ohne konto.js: wirft nichts
  const c3=await b.newContext({viewport:{width:390,height:844}});
  await c3.route(/\/app\/konto\.js/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await c3.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const o=await c3.newPage(), ohne=[]; o.on('pageerror', e=>ohne.push(e.message));
  await o.goto(B+'/app/wichtel-feedback.html?m=1'); await o.waitForSelector('#senden');
  ok(await o.locator('.kopfzeile .kopf-konto').evaluate(e=>e.hidden) && !ohne.filter(m=>/kopf|Kopf/.test(m)).length, 'ohne konto.js: Knopf weg, kein Fehler aus der Kopfzeile');

  // Landingpages (MAR-152, HPM-2 G5, UNICORN-364): angemeldet der Buchstabe im Kreis (Klasse „an“), abgemeldet wie bisher; 44 × 44, nichts ragt bei 390 px heraus
  const LANDING=[['start','/','Meine Abenteuer','Anmelden'],['einhorn','/einhorn/','Euer Konto','Anmelden'],['piraten','/piraten/','Euer Konto','Anmelden'],['dino','/dino/','Euer Konto','Anmelden'],['ritter','/ritter/','Euer Konto','Anmelden'],['wichtel','/wichtel/','Euer Konto','Meine Wichtel']];
  const konto={access_token:'x', refresh_token:'y', expires_at:Math.floor(Date.now()/1000)+3600, email:'eva@example.org', id:'u1'};
  for(const angemeldet of [false, true]){
    const cl=await b.newContext({viewport:{width:390,height:844}});
    if(angemeldet) await cl.addInitScript(k=>{ try{ localStorage.setItem('sj.konto', k); }catch(e){} }, JSON.stringify(konto));
    await cl.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    const lp=await cl.newPage(); lp.on('pageerror', e=>fehler.push('Landingpage '+lp.url()+': '+e.message));
    for(const [t, url, wort, fremd] of LANDING){
      await lp.goto(B+url, {waitUntil:'domcontentloaded'}); await lp.waitForSelector('.kopfzeile .kopf-konto'); await lp.waitForTimeout(200);
      const r=await lp.evaluate(()=>{ const k=document.querySelector('.kopfzeile .kopf-konto'), g=k.getBoundingClientRect();
        return {t:k.textContent.trim(), an:k.classList.contains('an'), l:k.getAttribute('aria-label'), ziel:k.getAttribute('href'), marke:document.querySelector('.kopfzeile .kopf-marke').getAttribute('href'), w:Math.round(g.width), h:Math.round(g.height), rechts:g.right, breite:document.documentElement.scrollWidth}; });
      if(angemeldet) ok(r.t==='E' && r.an && r.l===wort && r.ziel===(t==='start' ? '/app/#/meine' : '/app/#konto') && r.w===44 && r.h===44, 'Landingpage '+t+' angemeldet: Buchstabe „'+r.t+'“, Klasse an, '+r.w+' × '+r.h+', „'+r.l+'“');
      else ok(r.t===fremd && !r.an && r.h>=44, 'Landingpage '+t+' abgemeldet: „'+r.t+'“ ('+r.w+' × '+r.h+')');
      if(t==='start' && angemeldet){   // Startseite (UNICORN-496): Am Kreis hängt ein Menü, „Euer Konto“ ist dort ein Eintrag
        await lp.click('#kopf-konto'); const m=await lp.locator('#konto-menue li:not([hidden]) a').evaluateAll(l=>l.map(a=>a.textContent.trim()+' '+a.getAttribute('href')+' '+(a.getBoundingClientRect().height>=44)));
        ok(m.join('|')==='Meine Abenteuer /app/#/meine true|Einstellungen /app/einstellungen.html true|Euer Konto /app/#konto true', 'Startseite angemeldet: Menü am Kreis mit „Einstellungen“ und „Euer Konto“ ('+m.join(', ')+')');
        await lp.keyboard.press('Escape'); }
      ok(r.marke==='/', 'Landingpage '+t+': „Schatzweg“ führt zur Startseite ('+r.marke+')');
      ok(r.rechts<=390 && r.breite<=390, 'Landingpage '+t+(angemeldet?' angemeldet':' abgemeldet')+': nichts ragt heraus (Seitenbreite '+r.breite+')');
    }
    await cl.close();
  }

  ok(!fehler.length, 'keine Seitenfehler'+(fehler.length?': '+fehler.join(' | '):''));
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
