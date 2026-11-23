// Plattform-Klammer (UNICORN-176, UNICORN-178, UNICORN-183, UNICORN-187):
//  * eine Kopfzeile für alle Eltern-Seiten beider Abenteuer (Aufbau, Höhe, Konto-Zustand, ein Tipp zu „Alle Abenteuer“),
//  * die Übersicht als Zuhause: Wichtel als Kachel mit Stand (nur mit Start-Schalter oder ?vorschau=wichtel), jede Kachel mit Stand,
//  * Übergänge: Planer mit Zurück-Taste, Stelle in der Übersicht, Bild wächst zum Kopfbild, „weniger Bewegung“, Grundfarbe ab dem ersten Bild.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), zlib=require('zlib');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
const S='https://test.supabase.co';
const WK=require('../app/wichtel-kern.js');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const PLAN={format:1, thema:'einhorn', variante:'a', kinder:6, adresse:'Musterweg 1', strecke:900, stationen:[{lat:53.55,lng:9.99,name:'Haustür'},{lat:53.551,lng:9.991,name:'Ecke'},{lat:53.552,lng:9.992,name:'Bank'}]};
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const WICHTEL={schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-24', eigene:{}};
const SITZUNG={access_token:'AT-eltern@test.de', refresh_token:'RT', ablauf:Date.now()+36e5, email:'eltern@test.de', id:'U-eltern@test.de'};
const ix=JSON.parse(fs.readFileSync(path.join(__dirname,'..','app','themen','index.json'),'utf8'));

// Supabase im Kleinen: Anmeldung mit Code 123456, sonst leere Antworten
async function supabase(route){
  const u=new URL(route.request().url()), body=route.request().postData()?JSON.parse(route.request().postData()):null;
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/otp') return j(200,{});
  if(u.pathname==='/auth/v1/verify'){ if(body.token!=='123456') return j(403,{msg:'falsch'}); return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email}}); }
  if(u.pathname==='/auth/v1/logout') return j(204);
  if(route.request().method()==='GET') return j(200, []);
  return j(201);
}
// PNG aus dem Bildschirmfoto lesen (8 Bit, RGB oder RGBA), Farbe eines Punktes
function pixel(png, x, y){
  let i=8, w=0, h=0, typ=0, idat=[];
  while(i<png.length){ const n=png.readUInt32BE(i), t=png.toString('ascii',i+4,i+8), d=png.slice(i+8,i+8+n);
    if(t==='IHDR'){ w=d.readUInt32BE(0); h=d.readUInt32BE(4); typ=d[9]; } if(t==='IDAT') idat.push(d); i+=12+n; }
  const bpp=typ===6?4:3, roh=zlib.inflateSync(Buffer.concat(idat)), zeile=w*bpp, bild=Buffer.alloc(h*zeile);
  for(let r=0;r<h;r++){ const f=roh[r*(zeile+1)], q=roh.slice(r*(zeile+1)+1,(r+1)*(zeile+1));
    for(let c=0;c<zeile;c++){ const a=c>=bpp?bild[r*zeile+c-bpp]:0, b=r?bild[(r-1)*zeile+c]:0, cc=r&&c>=bpp?bild[(r-1)*zeile+c-bpp]:0;
      let v=q[c]; if(f===1) v+=a; else if(f===2) v+=b; else if(f===3) v+=(a+b)>>1; else if(f===4){ const p=a+b-cc, pa=Math.abs(p-a), pb=Math.abs(p-b), pc=Math.abs(p-cc); v+=pa<=pb&&pa<=pc?a:pb<=pc?b:cc; }
      bild[r*zeile+c]=v&255; } }
  const o=y*zeile+x*bpp; return [bild[o],bild[o+1],bild[o+2]];
}
const nah=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=4);
const EINHORN=[15,11,23], PAPIER=[251,246,236];

(async()=>{
  const b=await chromium.launch(), errs=[];
  // opt: {breite, hoehe, daten (localStorage), server (true = nachgebaut), reduce, start (index.json: Wichtel freigeschaltet), ohneUebergang}
  async function neu(opt){
    opt=opt||{};
    const c=await b.newContext({viewport:{width:opt.breite||390, height:opt.hoehe||844}, reducedMotion:opt.reduce?'reduce':'no-preference'});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    if(opt.server){ await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; }); await c.route(S+'/**', supabase); }
    else await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; });
    await c.route(/^https?:\/\/(?!localhost|test\.supabase\.co)/, r=>r.abort());
    if(opt.start) await c.route(/themen\/index\.json$/, r=>{ const x=JSON.parse(JSON.stringify(ix)); x.themen.forEach(t=>{ if(t.id==='wichtel') t.status='verfuegbar'; }); r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(x)}); });
    await c.addInitScript(d=>{
      if(!sessionStorage.getItem('__init')){ sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }
      // Messung: Layout-Verschiebungen (mit Quelle) und Animationen der Übergänge
      window.__shift=[]; try{ new PerformanceObserver(l=>l.getEntries().forEach(e=>{ if(!e.hadRecentInput) window.__shift.push({v:e.value, kopf:(e.sources||[]).some(s=>s.node && s.node.closest && s.node.closest('#sw-kopf'))}); })).observe({type:'layout-shift', buffered:true}); }catch(e){}
      window.__vt=null;
      addEventListener('pagereveal', e=>{ const v=e.viewTransition; window.__vt={da:!!v}; if(v) v.ready.then(()=>{ window.__vt.anim=document.getAnimations().map(a=>[a.effect.pseudoElement, a.effect.getTiming().duration]); }, ()=>{}); });
      if(document.startViewTransition){ const vt=document.startViewTransition.bind(document);
        document.startViewTransition=function(a){ const v=vt(a); window.__vtSeite={}; v.ready.then(()=>{ window.__vtSeite.anim=document.getAnimations().map(x=>[x.effect.pseudoElement, x.effect.getTiming().duration]); }, ()=>{}); return v; }; }
    }, opt.daten||{});
    if(opt.ohneUebergang) await c.addInitScript(()=>{ addEventListener('pageswap', e=>{ if(e.viewTransition) try{ e.viewTransition.skipTransition(); }catch(x){} }); });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(p.url()+': '+e.message)); return p;
  }
  const alles={'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY, 'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1,2]};
  async function bereit(p){ await p.waitForSelector('#sw-kopf .sw-marke', {timeout:10000}).catch(()=>{}); await p.waitForTimeout(700); }

  // ---------- 1) Eine Kopfzeile für alle Eltern-Seiten: gleicher Aufbau, gleiche Höhe, nichts ragt heraus (Handy, Tablet hoch und quer) ----------
  const SEITEN=[['Übersicht','index.html',{}],['Party','party.html?thema=einhorn',{}],['Assistent','party.html?thema=einhorn',{'sj.party.einhorn':undefined}],
    ['Planer Eingabe','planer.html?thema=einhorn',{'sj.plan.einhorn':undefined}],['Planer Karte','planer.html?thema=einhorn',{}],['Startklar','bereit.html?thema=einhorn',{}],
    ['Drucken','druck.html?thema=einhorn',{}],['Stationen aufbauen','vorausgeher.html?thema=einhorn&modus=selbst',{}],['Wichtel Einstieg','wichtel.html',{'sj.wichtel':undefined}],
    ['Wichtel Vorbereiten','wichtel.html',{}],['Wichtel Feedback','wichtel-feedback.html?m=1',{}]];
  for(const [w,h] of [[390,844],[820,1180],[1180,820],[320,640]]){
    const masse=[];
    for(const [name, pfad, extra] of SEITEN){
      const d=Object.assign({}, alles, extra); for(const k in d) if(d[k]===undefined) delete d[k];
      const p=await neu({breite:w, hoehe:h, daten:d}); await p.goto(B+pfad); await bereit(p);
      const m=await p.evaluate(()=>{
        const k=document.getElementById('sw-kopf'); if(!k) return null; const r=k.getBoundingClientRect();
        const teile=[...k.querySelectorAll('a,button')].filter(e=>e.getClientRects().length).map(e=>{ const q=e.getBoundingClientRect(); return {t:e.textContent.trim(), cls:e.className, l:q.left, r:q.right, h:q.height, w:q.width}; });
        return {top:r.top, h:r.height, links:k.querySelector('.sw-marke') && k.querySelector('.sw-marke').textContent.trim(), alle:!!k.querySelector('a.sw-alle'), konto:!!k.querySelector('#profil'),
          aufbau:[...k.children].map(e=>e.className.split(' ')[0]).filter(c=>c!=='sw-mitte').join(' '), teile, breit:document.documentElement.scrollWidth<=innerWidth, iw:innerWidth,
          shift:(window.__shift||[]).filter(s=>s.kopf).length};
      });
      if(!m){ ok(false, w+' px, '+name+': Kopfzeile fehlt'); await p.context().close(); continue; }
      masse.push(m.h);
      ok(m.top===0 && m.links==='Schatzweg' && m.alle && m.konto && m.aufbau===(name==='Übersicht'?'sw-marke sw-rechts':'sw-marke sw-luft sw-rechts'), w+' px, '+name+': Aufbau „Schatzweg“ · „Alle Abenteuer“ · Konto ('+m.aufbau+')');
      // 320 px (sehr kleine Handys): nur die Kopfzeile selbst; Assistent und Druckvorschau sind dort schon vorher breiter
      ok((m.breit || w<390) && m.teile.every(t=>t.l>=0 && t.r<=m.iw+0.5 && t.h>=44 && t.w>=44), w+' px, '+name+': nichts ragt heraus, Tippflächen ≥ 44 px');
      ok(m.shift===0, w+' px, '+name+': Kopfzeile springt nicht (Layout-Verschiebung 0)');
      await p.context().close();
    }
    ok(masse.length===SEITEN.length && masse.every(x=>Math.abs(x-masse[0])<0.5), w+' px: gleiche Höhe auf allen Seiten ('+[...new Set(masse)].join(', ')+' px)');
  }

  // ---------- 2) Kinder-Ansichten ohne Kopfzeile, Helfer mit Link ohne Übersicht und Konto ----------
  for(const s of ['spiel.html?thema=einhorn','wichtel-kind.html?nr=1']){
    const p=await neu({daten:alles}); await p.goto(B+s, {waitUntil:'domcontentloaded'}); await p.waitForTimeout(900);
    ok(await p.locator('#sw-kopf').count()===0, s+': keine Kopfzeile (Kinder-Ansicht)'); await p.context().close();
  }
  { const p=await neu({daten:{}}); await p.goto(B+'vorausgeher.html?thema=einhorn'); await bereit(p);
    ok(await p.locator('#sw-kopf .sw-marke').count()===1 && await p.locator('#sw-kopf .sw-alle').count()===0 && await p.locator('#sw-kopf #profil').count()===0, 'Vorausgeher mit Link (Helfer): Kopfzeile ohne Übersicht und Konto (UNICORN-25)');
    await p.context().close(); }
  { const p=await neu({daten:alles}); await p.goto(B+'vorausgeher.html?thema=einhorn&modus=selbst'); await bereit(p);
    ok(await p.locator('#seite a#zur-party').getAttribute('href')==='party.html?thema=einhorn', 'Stationen aufbauen: Rückweg „← Zur Party“ (UNICORN-178)');
    await p.context().close(); }

  // ---------- 3) Konto-Knopf zeigt den Zustand, Anmelden und Abmelden gehen von jeder Seite ----------
  { const p=await neu({daten:alles}); await p.goto(B+'party.html?thema=einhorn'); await bereit(p);
    ok(await p.locator('#profil svg').count()===1 && !/Anmelden/.test(await p.locator('#profil').innerText()) && await p.getAttribute('#profil','aria-label')==='Mein Bereich', 'Ohne Server: Kreis mit Person, „Mein Bereich“');
    await p.context().close(); }
  { const p=await neu({server:true, daten:Object.assign({'sj.konto':SITZUNG}, alles)}); await p.goto(B+'bereit.html?thema=einhorn'); await bereit(p);
    ok((await p.locator('#profil').innerText()).trim()==='E' && /eltern@test\.de/.test(await p.getAttribute('#profil','aria-label')), 'Angemeldet: Anfangsbuchstabe schon im ersten Bild, Name nennt das Konto');
    await p.context().close(); }
  for(const [name, pfad] of [['Wichtel','wichtel.html'],['Planer','planer.html?thema=einhorn']]){
    const p=await neu({server:true, daten:{'sj.wichtel':WICHTEL}}); await p.goto(B+pfad); await bereit(p);
    ok(/Anmelden/.test(await p.locator('#profil').innerText()), name+': nicht angemeldet → „Anmelden“');
    await p.click('#profil'); await p.waitForSelector('dialog.konto-dlg[open] .mb');
    await p.click('.mb [data-konto="anmelden"]'); await p.waitForSelector('#kd1');
    ok(/^Anmelden$/.test((await p.locator('#kd1 h2').innerText()).trim()), name+': Anmelden ohne Party fragt nicht nach „Party speichern“');
    await p.fill('#kd-mail','eltern@test.de'); await p.click('#kd-los'); await p.waitForSelector('#kd-code'); await p.fill('#kd-code','123456'); await p.click('#kd-ok');
    await p.waitForFunction(()=>{ const e=document.getElementById('profil'); return e && e.textContent.trim()==='E'; }, null, {timeout:10000}).catch(()=>{});
    ok((await p.locator('#profil').innerText()).trim()==='E', name+': nach der Anmeldung zeigt die Kopfzeile das Konto');
    await p.waitForFunction(()=>!document.querySelector('dialog.konto-dlg[open]'), null, {timeout:6000}).catch(()=>{});
    await p.waitForTimeout(400); await bereit(p);
    p.once('dialog', d=>d.accept());
    await p.click('#profil'); await p.waitForSelector('dialog.konto-dlg[open] .mb [data-konto="abmelden"]'); await p.click('.mb [data-konto="abmelden"]');
    await p.waitForFunction(()=>/Anmelden/.test((document.getElementById('profil')||{}).textContent||''), null, {timeout:6000}).catch(()=>{});
    ok(/Anmelden/.test(await p.locator('#profil').innerText()), name+': nach dem Abmelden wieder „Anmelden“');
    await p.context().close();
  }

  // ---------- 4) Von jeder Eltern-Seite in einem Tipp zu „Alle Abenteuer“ ----------
  for(const [name, pfad] of SEITEN.filter(s=>s[0]!=='Übersicht')){
    const p=await neu({daten:alles}); await p.goto(B+pfad); await bereit(p);
    const a=p.locator('#sw-kopf a.sw-alle');
    const ziel=await a.evaluate(e=>new URL(e.href).pathname);
    await Promise.all([p.waitForURL(/\/app\/(#.*)?$/, {timeout:8000}).catch(()=>{}), a.click()]);
    ok(ziel==='/app/' && /\/app\/(#.*)?$/.test(p.url()), name+' → ein Tipp → Übersicht');
    await p.context().close();
  }
  { const p=await neu({daten:alles}); await p.goto(B+'party.html?thema=einhorn'); await bereit(p);
    const namen=await p.$$eval('#sw-kopf a[aria-label], .heim-link[aria-label]', l=>l.map(a=>[a.getAttribute('aria-label'), a.getAttribute('href')]));
    ok(namen.every(([n,h])=>/Übersicht/.test(n) ? h==='./' : true), 'aria-label nennt das echte Ziel ('+namen.map(x=>x.join(' → ')).join(', ')+')');
    await p.goto(B+'bereit.html?thema=einhorn'); await bereit(p);
    const haus=await p.locator('a.heim-link').evaluate(a=>[a.getAttribute('aria-label'), a.getAttribute('href')]);
    ok(haus[0]==='Zur Party' && /^party\.html/.test(haus[1]), 'Startklar: Haus-Knopf heißt „Zur Party“ und führt dorthin');
    await p.context().close(); }

  // ---------- 5) Übersicht: Wichtel nur mit Start-Schalter, jede Kachel zeigt den Stand (drei Stände je Abenteuer) ----------
  { const p=await neu({breite:1180, hoehe:820, daten:alles}); await p.goto(B); await p.waitForSelector('#haupt .kachel');
    ok(await p.locator('[data-thema="wichtel"]').count()===0, 'Ohne Start-Schalter: keine Wichtel-Kachel (UNICORN-146 entscheidet)');
    await p.context().close();
    const h=await neu({daten:alles}); await h.goto(B); await h.waitForSelector('#haupt .handy');
    ok(await h.locator('[data-thema="wichtel"]').count()===0, 'Ohne Start-Schalter: auch auf dem Handy kein Wichtel');
    await h.context().close(); }
  const termine=WK.termine(WICHTEL), kurz=n=>WK.kurz(termine[n]);
  const WSTAND=[[{}, /3 bis 8 Jahre · 8 Geschichten/, 'neu'],
    [{'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1,2,3]}, new RegExp('^3 von 8 Bommeln · weiter mit Geschichte 4 am '+kurz(4).replace(/\./g,'\\.')+'$'), 'begonnen'],
    [{'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1,2,3,4,5,6,7,8]}, /^8 von 8 Bommeln · alle Geschichten erlebt$/, 'fertig']];
  for(const [daten, muster, stand] of WSTAND){
    for(const [w,h,wo] of [[390,844,'.ab-karte .ab-stand'],[1180,820,'.kachel[data-thema="wichtel"] .stand']]){
      const p=await neu({breite:w, hoehe:h, daten}); await p.goto(B+'?vorschau=wichtel'); await p.waitForSelector('#haupt [data-thema="wichtel"]', {timeout:8000}).catch(()=>{});
      const t=(await p.locator('#haupt '+wo).first().innerText().catch(()=>'')).trim();
      ok(muster.test(t), 'Wichtel '+stand+', '+w+' px: „'+t+'“');
      if(w===390){ ok(await p.locator('#haupt .buehne, #haupt .kompakt').first().isVisible(), 'Wichtel '+stand+': Schatzsuche bleibt sichtbar');
        ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Wichtel '+stand+': Handy ohne seitliches Scrollen'); }
      await p.context().close();
    }
  }
  const ESTAND=[[{}, 'neu'], [{'sj.plan.einhorn':PLAN, 'sj.party.einhorn':Object.assign({}, PARTY, {erledigt:{'schritt.bestellen':true,'schritt.einladen':true}})}, 'begonnen'],
    [{'sj.plan.einhorn':PLAN, 'sj.party.einhorn':Object.assign({}, PARTY, {datum:'2024-05-01'})}, 'gefeiert']];
  for(const [daten, stand] of ESTAND){
    const p=await neu({breite:1180, hoehe:820, daten}); await p.goto(B); await p.waitForSelector('#haupt .kachel[data-thema="einhorn"]');
    const t=(await p.locator('.kachel[data-thema="einhorn"] .stand').innerText()).trim(), href=await p.getAttribute('.kachel[data-thema="einhorn"]','href');
    const soll=await p.evaluate(()=>fetch('themen/einhorn/tour.json').then(r=>r.json()).then(tour=>{ const pa=Party.lesen('einhorn'); if(!pa) return null;
      const l=Party.aufgaben(pa, tour, Party.plan('einhorn')); return {fertig:l.filter(a=>a.fertig).length, von:l.length, n:(Party.naechste(l)||{}).titel}; }));
    if(stand==='neu') ok(/3 bis 6 Jahre/.test(t) && /Kostenlos/.test(await p.locator('.kachel[data-thema="einhorn"] .marke-oben').innerText()) && href==='#/abenteuer/einhorn', 'Schatzsuche neu: „Kostenlos“, Tipp führt zum Einstieg ('+t+')');
    if(stand==='begonnen') ok(soll && soll.fertig>0 && t===soll.fertig+' von '+soll.von+' Bögen · als Nächstes: '+soll.n && href==='party.html?thema=einhorn', 'Schatzsuche begonnen: „'+t+'“, Tipp führt zur Party');
    if(stand==='gefeiert') ok(soll && t==='Gefeiert · '+soll.fertig+' von '+soll.von+' Bögen', 'Schatzsuche gefeiert: „'+t+'“');
    await p.context().close();
  }
  // ein Tipp hinein: Wichtel-Kachel → wichtel.html (ein Seitenwechsel)
  { const p=await neu({daten:alles}); await p.goto(B+'?vorschau=wichtel'); await p.waitForSelector('.ab-karte');
    await Promise.all([p.waitForURL(/wichtel\.html/, {timeout:8000}).catch(()=>{}), p.click('.ab-karte')]);
    ok(/\/app\/wichtel\.html$/.test(p.url()), 'Wichtel-Kachel: ein Tipp → Wichtel'); await p.context().close(); }

  // ---------- 6) Planer: Zurück-Taste von der Karte zur Eingabe, erst dann aus dem Planer ----------
  { const p=await neu({daten:{'sj.plan.einhorn':PLAN}}); await p.goto(B+'landing.html'); await p.goto(B+'planer.html?thema=einhorn'); await p.waitForFunction(()=>!document.getElementById('ergebnis').hidden);
    await p.click('#start-pille'); await p.waitForFunction(()=>!document.getElementById('eingabe').hidden);
    await p.click('#zur-route'); await p.waitForFunction(()=>!document.getElementById('ergebnis').hidden);
    ok(/#karte$/.test(p.url()), 'Eingabe → Karte: Eintrag im Verlauf (#karte)');
    await p.goBack(); await p.waitForFunction(()=>!document.getElementById('eingabe').hidden, null, {timeout:5000}).catch(()=>{});
    ok(/planer\.html\?thema=einhorn$/.test(p.url()) && await p.locator('#eingabe').isVisible(), 'Zurück-Taste: Karte → Eingabe, noch im Planer');
    await p.goBack(); await p.waitForURL(/landing\.html/, {timeout:5000}).catch(()=>{});
    ok(/landing\.html/.test(p.url()), 'Zurück-Taste noch einmal: aus dem Planer');
    await p.context().close(); }

  // ---------- 7) Stelle in der Übersicht (± 10 px): innerhalb der Übersicht und nach einem Abenteuer ----------
  { const p=await neu({daten:{}}); await p.goto(B); await p.waitForSelector('.handy .band a');
    await p.evaluate(()=>window.scrollTo(0, 520)); await p.waitForTimeout(200);
    const y0=await p.evaluate(()=>scrollY);
    await p.evaluate(()=>document.querySelector('.handy .band a[href="#/abenteuer/dino"]').click()); await p.waitForSelector('#haupt .held'); await p.waitForTimeout(700);
    ok(await p.evaluate(()=>scrollY)<5, 'Abenteuer-Seite beginnt oben');
    await p.goBack(); await p.waitForSelector('.handy'); await p.waitForTimeout(800);
    const y1=await p.evaluate(()=>scrollY);
    ok(Math.abs(y1-y0)<=10, 'Handy: Zurück-Taste → gleiche Stelle ('+y0+' → '+y1+')');
    await p.evaluate(()=>document.querySelector('.handy .band a[href="#/abenteuer/dino"]').click()); await p.waitForSelector('#haupt .held'); await p.waitForTimeout(700);
    await p.click('#sw-kopf .sw-alle'); await p.waitForSelector('.handy'); await p.waitForTimeout(800);
    const y2=await p.evaluate(()=>scrollY);
    ok(Math.abs(y2-y0)<=10, 'Handy: „Alle Abenteuer“ → gleiche Stelle ('+y0+' → '+y2+')');
    await p.context().close(); }
  { const p=await neu({breite:1180, hoehe:820, daten:{}}); await p.goto(B); await p.waitForSelector('.desk .kachel');
    await p.evaluate(()=>{ document.getElementById('haupt').scrollTop=430; }); await p.waitForTimeout(200);
    const y0=await p.evaluate(()=>document.getElementById('haupt').scrollTop);
    await p.evaluate(()=>document.querySelector('.desk .kachel[data-thema="dino"]').click()); await p.waitForSelector('#haupt .held'); await p.waitForTimeout(700);
    await p.goBack(); await p.waitForSelector('.desk .kachel'); await p.waitForTimeout(800);
    const y1=await p.evaluate(()=>document.getElementById('haupt').scrollTop);
    ok(Math.abs(y1-y0)<=10, 'Tablet quer: Zurück → gleiche Stelle in der Liste ('+y0+' → '+y1+')');
    await p.context().close(); }
  { const p=await neu({daten:{'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY}, start:true}); await p.goto(B); await p.waitForSelector('.ab-karte');
    await p.evaluate(()=>window.scrollTo(0, 300)); await p.waitForTimeout(200); const y0=await p.evaluate(()=>scrollY);
    await Promise.all([p.waitForURL(/wichtel\.html/), p.evaluate(()=>document.querySelector('.ab-karte').click())]); await bereit(p);
    await Promise.all([p.waitForURL(/\/app\/$/), p.click('#sw-kopf .sw-alle')]); await p.waitForSelector('.ab-karte'); await p.waitForTimeout(900);
    const y1=await p.evaluate(()=>scrollY);
    ok(Math.abs(y1-y0)<=10, 'Wichtel → „Alle Abenteuer“: Übersicht an derselben Stelle ('+y0+' → '+y1+')');
    const vt=await p.evaluate(()=>window.__vt);
    const bild=vt && vt.anim && vt.anim.find(a=>a[0]==='::view-transition-group(abenteuer-bild)');
    ok(!!bild && Math.abs(bild[1]-500)<=50, 'Heimkehren: Bild wächst zurück in die Kachel, '+(bild?bild[1]:'–')+' ms');
    await p.context().close(); }

  // ---------- 8) Übergänge: Bild wächst zum Kopfbild (500 ms), „weniger Bewegung“ ≤ 120 ms ----------
  { const p=await neu({daten:{}, start:true}); await p.goto(B); await p.waitForSelector('.ab-karte');
    await Promise.all([p.waitForURL(/wichtel\.html/), p.click('.ab-karte')]); await p.waitForTimeout(900);
    const vt=await p.evaluate(()=>window.__vt), bild=vt && vt.anim && vt.anim.find(a=>a[0]==='::view-transition-group(abenteuer-bild)');
    ok(vt && vt.da && !!bild && Math.abs(bild[1]-500)<=50, 'Übersicht → Wichtel: Kachel-Bild wächst zum Kopfbild, '+(bild?bild[1]:'–')+' ms');
    ok(vt && vt.anim && vt.anim.some(a=>a[0]==='::view-transition-new(sw-kopf)'), 'Kopfzeile hat eigenen Übergang (bleibt stehen)');
    await p.context().close(); }
  { const p=await neu({daten:{}}); await p.goto(B); await p.waitForSelector('.handy .kompakt, .handy .buehne');
    await p.click('.handy .buehne .b-oben a'); await p.waitForSelector('#haupt .held'); await p.waitForTimeout(800);
    const a=(await p.evaluate(()=>window.__vtSeite))||{}, bild=(a.anim||[]).find(x=>x[0]==='::view-transition-group(abenteuer-bild)');
    ok(!!bild && Math.abs(bild[1]-500)<=50, 'Übersicht → Abenteuer-Seite: Bild wächst, '+(bild?bild[1]:'–')+' ms (UNICORN-178)');
    await p.context().close(); }
  { const p=await neu({daten:{}, reduce:true, start:true}); await p.goto(B); await p.waitForSelector('.handy .buehne');
    ok(await p.locator('.spielknopf').first().evaluate(e=>getComputedStyle(e).transitionDuration.split(',').every(d=>parseFloat(d)*(/ms/.test(d)?1:1000)<=120)), 'Weniger Bewegung: Übergänge in der Übersicht höchstens 120 ms');
    await p.click('.handy .buehne .b-oben a'); await p.waitForSelector('#haupt .held'); await p.waitForTimeout(500);
    const a=(await p.evaluate(()=>window.__vtSeite))||{};
    ok(!a.anim || a.anim.every(x=>x[1]<=120), 'Weniger Bewegung: Übersicht → Abenteuer nur Überblenden ≤ 120 ms ('+(a.anim||[]).map(x=>x[1]).join(',')+')');
    await p.goBack(); await p.waitForSelector('.ab-karte');
    await Promise.all([p.waitForURL(/wichtel\.html/), p.click('.ab-karte')]); await p.waitForTimeout(700);
    const vt=await p.evaluate(()=>window.__vt);
    ok(vt && (!vt.anim || vt.anim.every(x=>x[1]<=120)), 'Weniger Bewegung: Übersicht → Wichtel ≤ 120 ms ('+(vt&&vt.anim||[]).map(x=>x[1]).join(',')+')');
    await p.context().close(); }

  // ---------- 9) Ohne Übergänge (ältere Browser): Grundfarbe schon im ersten Bild der Zielseite ----------
  { const p=await neu({daten:alles, start:true, ohneUebergang:true}); await p.goto(B+'party.html?thema=einhorn'); await bereit(p);
    async function wechsel(klick, url, farbe, name){
      await Promise.all([p.waitForURL(url, {waitUntil:'commit'}), p.click(klick)]);
      await p.waitForFunction(()=>performance.getEntriesByType('paint').length>0, null, {timeout:5000, polling:16}).catch(()=>{});
      const bild=await p.screenshot({clip:{x:0, y:0, width:390, height:844}});
      const f=pixel(bild, 3, 600);
      ok(nah(f, farbe), name+': erstes Bild hat die Grundfarbe ('+f.join(',')+')');
      await bereit(p);
    }
    await wechsel('#sw-kopf .sw-alle', /\/app\/$/, EINHORN, 'Party → Übersicht (nicht mehr Schwarz)');
    await p.waitForSelector('.ab-karte');
    await wechsel('.ab-karte', /wichtel\.html/, PAPIER, 'Übersicht → Wichtel');
    await wechsel('#sw-kopf .sw-alle', /\/app\/$/, EINHORN, 'Wichtel → Übersicht');
    ok(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(15, 11, 23)', 'Übersicht: Grund --bg statt #000');
    await p.context().close(); }
  // Übersicht lädt ohne Layout-Verschiebung (erster Besuch und Rückkehr mit Stand)
  { const p=await neu({daten:alles, start:true}); await p.goto(B); await p.waitForSelector('.ab-karte'); await p.waitForTimeout(600);
    const s1=await p.evaluate(()=>window.__shift.reduce((a,s)=>a+s.v,0));
    await p.reload(); await p.waitForSelector('.ab-karte'); await p.waitForTimeout(600);
    const s2=await p.evaluate(()=>window.__shift.reduce((a,s)=>a+s.v,0));
    ok(s1<0.001 && s2<0.001, 'Übersicht ohne Layout-Verschiebung ('+s1.toFixed(4)+' / '+s2.toFixed(4)+')');
    await p.context().close(); }

  ok(errs.length===0, 'keine Seitenfehler '+errs.slice(0,4).join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
