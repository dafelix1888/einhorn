// Kürzerer Weg, Teil 2 (UNICORN-447, Felix, 26. Dezember), in jeder Schatzsuche gleich: Station 1 ohne Adresse testen (zwei Tipps,
// nichts gespeichert, kein GPS, keine Kamera), „Drinnen“ geht gleich zur Party, Adressvorschläge ohne Koordinaten planen auch,
// „Tablet startklar machen“ ohne doppelte Punkte, Häkchen „Mail am Tag vor der Party“ nur mit gesicherter Party.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', S='https://test.supabase.co', R=path.join(__dirname,'..');
const jl=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const iso=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv', {timeZone:'Europe/Berlin'});
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  async function geraet(daten, suche){
    const c=await b.newContext({viewport:{width:393,height:852}, timezoneId:'Europe/Berlin', reducedMotion:'reduce'}), gefragt=[], gesendet=[];
    const j=(r,o,st)=>r.fulfill({status:st||200, contentType:'application/json', body:JSON.stringify(o===undefined?null:o), headers:{'Access-Control-Allow-Origin':'*'}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>{ const u=new URL(r.request().url()); gefragt.push(u.hostname+u.pathname); return r.abort(); });
    await c.route(/schnitzeljagd-karte\./, r=>{ const u=new URL(r.request().url()); gefragt.push(u.pathname+u.search);
      if(u.pathname==='/suche') return suche ? j(r, suche) : j(r, {}, 502); if(u.pathname==='/adresse') return j(r, [{lat:'53.55', lon:'9.95', display_name:'Hafenstraße 12, Hamburg'}]); return j(r, {}, 502); });
    await c.route(S+'/**', r=>{ const q=r.request(); if(q.method()==='POST' && /\/parties/.test(q.url())) gesendet.push(JSON.parse(q.postData())); return j(r, null); });
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.__ort=0; window.__kamera=0; window.__ev=[];
      window.marketer={track:(n,e)=>window.__ev.push(Object.assign({name:n}, e))};
      try{ navigator.geolocation.watchPosition=navigator.geolocation.getCurrentPosition=()=>{ window.__ort++; return 1; }; navigator.mediaDevices.getUserMedia=()=>{ window.__kamera++; return Promise.reject(new Error('nein')); }; }catch(e){}
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); p.gefragt=gefragt; p.gesendet=gesendet; return p;
  }
  const PLAN=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))});
  const PARTY=(th,mehr)=>Object.assign({format:1, thema:th, kind:{name:'Emma',alter:6}, datum:iso(3), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'digital'}, mehr||{});
  const KONTO={access_token:'a', refresh_token:'r', ablauf:Date.now()+3e6, email:'x@example.org', id:'U1'}, SERVER={id:'11111111-1111-4111-8111-111111111111', k:{gast:'a', vorausgeher:'b', spiel:'c'}, owner:'U1'};
  const themen=jl('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar' && t.tour && fs.existsSync(path.join(R,t.id,'index.html'))).map(t=>t.id);
  ok(['einhorn','piraten','dino','ritter'].every(t=>themen.includes(t)), 'Geprüft werden alle Schatzsuchen: '+themen.join(', '));

  await Promise.all(themen.map(async th=>{
    // 1. Landingpage → „Station 1 jetzt testen“ → aufwecken: die Figur spricht
    let p=await geraet({'sj.namen.x':1}); await p.goto(W+th+'/'); await p.waitForSelector('.held .testen');
    ok(await p.evaluate(()=>{ const h=document.querySelector('.held [data-hauptknopf]').getBoundingClientRect(), t=document.querySelector('.held .testen').getBoundingClientRect(); return t.top>=h.bottom && t.height>=44; }), th+': „Station 1 jetzt testen“ steht unter dem Hauptknopf, 44 px');
    ok((await p.innerText('#kopf-konto')).trim()==='Anmelden' && /\/app\/#anmelden$/.test(await p.getAttribute('#kopf-konto','href')), th+': Neue Besucher lesen oben „Anmelden“');
    await p.click('.held .testen'); await p.waitForFunction(()=>window.__zs && !document.getElementById('btn-main').hidden);
    await p.click('#btn-main'); await p.waitForFunction(()=>__zs.state().phase==='scene', null, {timeout:15000}).catch(()=>{});
    ok(await p.evaluate(()=>__zs.state().phase==='scene' && __zs.state().idx===0 && !document.querySelector('dialog[open]')), th+': Zwei Tipps, dann läuft Station 1');
    ok(await p.locator('#btn-erw').isHidden() && await p.locator('#test-zu').isVisible() && /Zum Ausprobieren/.test(await p.innerText('#station-nr')) && await p.locator('#einf-angebot, #einf-tipp').count()===0, th+': kein Menü und keine Einführung, dafür „Beenden“');
    ok(!/Foto machen/.test(await p.innerText('#jetzt-was')), th+': Aufgabe ohne Team-Foto');
    await p.click('#btn-main'); await p.waitForSelector('#test-planen');
    ok(/planer\.html\?thema=/.test(await p.getAttribute('#test-planen','href')) && /Station 1 geschafft/.test(await p.innerText('#abschluss')), th+': danach „Route für eure Straße planen“');
    ok(await p.evaluate(()=>window.__ort===0 && window.__kamera===0), th+': fragt nicht nach Standort oder Kamera');
    ok((await p.evaluate(()=>Object.keys(localStorage).join()))==='sj.namen.x', th+': nichts auf dem Gerät gespeichert ('+(await p.evaluate(()=>Object.keys(localStorage).join()))+')');
    const ev=await p.evaluate(()=>__ev.filter(x=>x.name!=='visit').map(x=>x.name+':'+(x.teil||'')+':'+(x.thema||''))); ok(ev.join()==='station_getestet:start:'+th+',station_getestet:ende:'+th, th+': Messpunkte nur station_getestet ('+ev.join()+')');
    await p.click('#test-nochmal'); ok(await p.locator('#abschluss').isHidden() && await p.evaluate(()=>__zs.state().phase==='start'), th+': „Station 1 noch einmal“ beginnt von vorn');
    ok(!p.fehler.length, th+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    // Mit Party auf dem Gerät: „Meine Party“ statt „Anmelden“, kein Testknopf; Test-Station lässt die laufende Tour in Ruhe
    p=await geraet({['sj.party.'+th]:PARTY(th), ['sj.plan.'+th]:PLAN(th)}); await p.goto(W+th+'/');
    ok((await p.innerText('#kopf-konto')).trim()==='Meine Party' && await p.locator('.held .testen').isHidden(), th+': Mit Party „Meine Party“, Testknopf weg'); await p.context().close();
    // Abenteuer-Seite in der App
    p=await geraet(); await p.goto(B+'#/abenteuer/'+th); await p.waitForSelector('#station-testen'); ok(/spiel\.html\?thema=.*&test=1/.test(await p.getAttribute('#station-testen','href')), th+': Abenteuer-Seite: „Station 1 testen“');
    // 2. „Drinnen“: gleich zur Party, eine geplante Route bleibt liegen
    await p.goto(B+'planer.html?thema='+th); await p.click('[data-spielart="drinnen"]'); await p.waitForURL('**/party.html**', {timeout:8000}).catch(()=>{});
    ok(/party\.html/.test(p.url()), th+': „Drinnen“ geht mit einem Tipp zur Party'); await p.context().close();
    p=await geraet({['sj.plan.'+th]:PLAN(th)}); await p.goto(B+'planer.html?thema='+th); await p.waitForTimeout(500); await p.evaluate(()=>{ document.querySelector('[data-spielart="drinnen"]').click(); }); await p.waitForURL('**/party.html**', {timeout:8000}).catch(()=>{});
    ok(await p.evaluate(t=>{ const x=JSON.parse(localStorage.getItem('sj.plan.'+t)); return x.variante==='c' && x.stationen.length===7; }, th), th+': „Drinnen“ behält die geplante Route für draußen'); await p.context().close();
    // 3. Schritt „Tablet startklar machen“: nichts doppelt, Häkchen für die Mail nur mit gesicherter Party und nie vorausgewählt
    p=await geraet({['sj.party.'+th]:PARTY(th), ['sj.plan.'+th]:PLAN(th)}); await p.goto(B+'party.html?thema='+th+'#s-geraet'); await p.waitForSelector('.schritt-kopf');
    ok(await p.locator('.teile').count()===0 && await p.locator('.kachel[href^="bereit.html"]').count()===1 && await p.locator('#vortag-mail').count()===0, th+': Schritt „Tablet“ ohne doppelte Punkte, ohne Konto kein Mail-Häkchen'); await p.context().close();
  }));

  { const p=await geraet({'sj.konto':KONTO, 'sj.party.dino':PARTY('dino',{server:SERVER}), 'sj.plan.dino':PLAN('dino')}); await p.goto(B+'party.html?thema=dino#s-geraet'); await p.waitForSelector('#vortag-mail');
    ok(!(await p.isChecked('#vortag-mail')), 'Mail am Tag vorher: nie vorausgewählt'); p.gesendet.length=0; await p.click('#vortag-mail'); await p.waitForTimeout(500);
    ok(p.gesendet.length>0 && /^\d{4}-/.test(p.gesendet[p.gesendet.length-1].vortag_mail_seit||''), 'Häkchen geht mit Zeitpunkt auf den Server');
    await p.goto(B+'einstellungen.html'); await p.waitForSelector('[data-es-auf="mails"]'); ok(/Am Tag davor/.test(await p.innerText('[data-es-auf="mails"] summary')), '„Mails“ nennt zugeklappt, welche an ist'); await p.click('[data-es-auf="mails"] summary'); await p.waitForSelector('[data-es-vortag]'); ok(await p.isChecked('[data-es-vortag]') && !(await p.isChecked('[data-es-nachher]')), 'Derselbe Schalter unter „Einstellungen“, die Mail danach bleibt aus');
    await p.click('[data-es-vortag]'); await p.waitForTimeout(500); ok(p.gesendet[p.gesendet.length-1].vortag_mail_seit===null, 'Abwählen geht auch auf den Server'); ok(!p.fehler.length, 'keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); }

  // 4. Adressvorschläge aus dem Ersatz-Verzeichnis (ohne Koordinaten): Tipp sucht die Adresse und plant; ganz ohne Dienst steht ein Hinweis da
  { const p=await geraet(null, {quelle:'openplz', features:[{geometry:null, properties:{street:'Hafenstraße', housenumber:'12', postcode:'20359', city:'Hamburg'}}]});
    await p.goto(B+'planer.html?thema=piraten'); await p.waitForSelector('#adresse', {state:'visible'}); await p.fill('#adresse','Hafenstr 12, Hamb'); await p.waitForSelector('#vorschlaege li[data-i="0"]');
    ok(/Hafenstraße 12/.test(await p.innerText('#vorschlaege')) && /OpenPLZ/.test(await p.innerText('#vorschlaege .quelle')), 'Vorschläge aus dem Verzeichnis, Quelle genannt'); await p.click('#vorschlaege li[data-i="0"]'); await p.waitForTimeout(700);
    ok(p.gefragt.some(x=>/^\/adresse\?.*Hafenstra/.test(x)) && p.gefragt.some(x=>/^\/overpass/.test(x)), 'Ein Tipp sucht die Adresse und plant gleich ('+p.gefragt.filter(x=>x[0]==='/').join(' ').slice(0,120)+')'); ok(!p.fehler.length, 'Planer: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    const q=await geraet(); await q.goto(B+'planer.html?thema=piraten'); await q.waitForSelector('#adresse', {state:'visible'}); await q.fill('#adresse','Hafenstr 12, Hamb'); await q.waitForFunction(()=>/Vorschläge gehen gerade nicht/.test(document.getElementById('start-info').textContent), null, {timeout:9000}).catch(()=>{});
    ok(/Route planen/.test(await q.innerText('#start-info')), 'Kein Dienst da: Hinweis, was ihr stattdessen tut'); await q.context().close(); }
  await b.close(); console.log(fehler?fehler+' Fehler':'Alles grün'); process.exit(fehler?1:0);
})();
