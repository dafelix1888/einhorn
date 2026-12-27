// Baustein „Ohne Internet“ (UNICORN-181): gleiche Wörter und vier Zustände in beiden Abenteuern,
// Laden lässt sich nach einem Abbruch fortsetzen, der Balken wächst ohne Layout-Verschiebung, „weniger Bewegung“ ohne Animation.
const fs=require('fs'), path=require('path');
const APP=path.join(__dirname,'..','app');
const ON=require('../app/ohne-netz.js');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

// ---------- Wörter je Zustand ----------
const offen=ON.texte('offen', {was:'die Schatzsuche', gesamt:12e6, offen:8e6});
ok(offen.zustand==='offen' && offen.knopf==='Alles herunterladen (8 MB)' && /Zusammen 12 MB\./.test(offen.text) && /WLAN/.test(offen.netz), 'offen: Größe und Knopf „Alles herunterladen (8 MB)“');
const laedt=ON.texte('laedt', {bytes:3e6, bytesVon:8e6});
ok(laedt.text==='Lädt: 3 von 8 MB.' && laedt.anteil===38, 'lädt: „x von y MB“ und Anteil ('+laedt.text+')');
const fertig=ON.texte('fertig', {fertigSatz:'Stimmen und Spiel laufen auch ohne Empfang.'});
ok(/^Alles ist auf diesem Gerät\./.test(fertig.text) && !fertig.knopf, 'fertig: „Alles ist auf diesem Gerät“, kein Knopf');
const ab=ON.texte('abgebrochen');
ok(ab.knopf==='Weiter laden' && /schon Geladenes bleibt/.test(ab.text), 'abgebrochen: „Weiter laden“, schon Geladenes bleibt');
ok(ON.texte('offen', {nach:true, offen:2e6}).knopf==='Nachladen (2 MB)', 'schon einmal geladen, Neues dazu: „Nachladen“');
const alle=[offen,laedt,fertig,ab].map(z=>z.text+' '+z.knopf+' '+z.netz).join(' ');
ok(!/Download|Offline|\bdu\b|\bdein/i.test(alle) && /\bIhr\b/.test(ON.texte('offen',{}).netz+' Ihr'), 'Kein „Download“, kein „du“ (Eltern mit „ihr“)');
ok(!/Du bist gerade/.test(lies('wichtel.html')), 'Wichtel: kein „Du bist gerade im Mobilfunk“ mehr');

// ---------- Beide Abenteuer nutzen den Baustein ----------
for(const s of ['wichtel.html','bereit.html']){
  const h=lies(s);
  ok(h.includes('<script src="ohne-netz.js"></script>') && /OhneNetz\.texte\(|ON\.texte\(/.test(h), s+': Wörter und Zustände aus ohne-netz.js');
  ok(h.includes('class="ladebalken"') && !/\.balken\s*\{|\.balken i\s*\{/.test(h), s+': Balken aus dem Baustein, keine eigene Fassung');
}
ok(/'\.\/ohne-netz\.js'/.test(lies('sw.js')), 'Service Worker hält ohne-netz.js vor');
ok(require('../app/wichtel-laden.js').SEITEN.includes('ohne-netz.js'), 'Wichtel-Lade-Liste enthält ohne-netz.js');
const css=lies('basis.css');
ok(/\.ladebalken>i\{[^}]*transform:scaleX\(0\)/.test(css) && /transition:transform/.test(css), 'Balken wächst über transform (keine Layout-Verschiebung)');

// ---------- Im Browser: Startklar (Schatzsuche) ----------
(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch(), errs=[];
  for(const [name, vp, mot] of [['Handy',{width:390,height:844},'no-preference'],['Tablet hoch',{width:820,height:1180},'reduce'],['Tablet quer',{width:1180,height:820},'no-preference']]){
    const c=await b.newContext({viewport:vp, reducedMotion:mot});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    let sperren=name==='Handy';   // Handy: das zweite Paket bricht beim ersten Mal ab
    await c.route(/stimmen\/pakete\/einhorn-kakapups\.json/, r=>{ if(sperren && r.request().method()==='GET') return r.abort(); return r.continue(); });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/bereit.html?thema=einhorn');
    await p.waitForSelector('#laden', {timeout:15000});
    const zeile=p.locator('.check[data-zustand]');
    const t0=await zeile.innerText();
    ok(/Ohne Internet/.test(t0) && /Zusammen \d+ MB/.test(t0) && /^Alles herunterladen \(\d+ MB\)$/.test((await p.locator('#laden').innerText()).trim()), name+': Zeile „Ohne Internet“ mit Größe und „Alles herunterladen (x MB)“');
    if(name==='Handy'){   // UNICORN-292: Knopf unter dem Text, Text über die ganze Spalte
      const m=await zeile.evaluate(e=>{ const t=e.querySelector('.text'), k=e.querySelector('#laden'), r=t.getBoundingClientRect(), kr=k.getBoundingClientRect();
        return {breite:r.width, zeilen:Math.round(r.height/parseFloat(getComputedStyle(t).lineHeight)), knopfH:kr.height, unter:kr.top>=r.bottom-1, rechts:kr.right, innen:window.innerWidth}; });
      ok(m.breite>=240 && m.zeilen<=4, 'Handy: Text der Zeile „Ohne Internet“ ist '+Math.round(m.breite)+' px breit, '+m.zeilen+' Zeilen (höchstens 4)');
      ok(m.unter && m.knopfH>=44 && m.rechts<=m.innen, 'Handy: Knopf steht unter dem Text, '+Math.round(m.knopfH)+' px hoch, ragt nicht heraus');
    }
    const h0=await zeile.evaluate(e=>e.getBoundingClientRect().height);
    if(mot==='reduce') ok(await p.locator('.ladebalken>i').evaluate(e=>parseFloat(getComputedStyle(e).transitionDuration))===0, name+': „weniger Bewegung“: Balken ohne Animation');
    await p.click('#laden');
    if(sperren){
      await p.waitForFunction(()=>/Weiter laden/.test(document.getElementById('liste').textContent), null, {timeout:20000});
      ok(true, name+': Abbruch zeigt „Weiter laden“');
      const da=await p.evaluate(()=>new Promise(ok=>{ const r=indexedDB.open('sj.einhorn',1); r.onsuccess=()=>{ const q=r.result.transaction('clips').objectStore('clips').count(); q.onsuccess=()=>ok(q.result); }; r.onerror=()=>ok(-1); }))
        .catch(()=>-1);
      sperren=false;
      await p.click('#laden');
      ok(da!==0, name+': schon Geladenes bleibt nach dem Abbruch ('+da+' Sätze)');
    }
    await p.waitForFunction(()=>/Alles ist auf diesem Gerät/.test(document.getElementById('liste').textContent), null, {timeout:60000}).catch(()=>{});
    const t1=await zeile.innerText();
    ok(/Alles ist auf diesem Gerät/.test(t1) && await p.locator('#laden').count()===0, name+': fertig: „Alles ist auf diesem Gerät“, kein Knopf');
    ok(await zeile.evaluate(e=>e.querySelector('.punkt').classList.contains('ok')), name+': Haken bei „Ohne Internet“');
    const breit=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    ok(breit, name+': nichts ragt seitlich heraus');
    if(name==='Handy') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'ohne-netz-bereit.png'), fullPage:true}).catch(()=>{});
    void h0;
    await c.close();
  }
  // Wirklich ohne Netz (UNICORN-479): Tablet war nur auf „Startklar“, dann Netz weg. Die Piraten-Schatzsuche muss mit Bildern und Figur starten.
  {
    const c=await b.newContext({viewport:{width:390,height:844}}), p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await p.goto(B+'/app/bereit.html?thema=piraten'); await p.waitForSelector('#laden', {timeout:15000}); await p.click('#laden');
    const voll=await p.waitForFunction(()=>/Alles ist auf diesem Gerät/.test(document.getElementById('liste').textContent), null, {timeout:60000}).then(()=>true, ()=>false);
    await c.setOffline(true); const fehlt=[]; p.on('requestfailed', r=>{ if(/localhost|127\.0\.0\.1/.test(r.url()) && !/schatzweg\.svg/.test(r.url())) fehlt.push(r.url().replace(/^.*\/app\//,'')); });
    await p.goto(B+'/app/spiel.html?thema=piraten').catch(()=>{});
    const figur=await p.waitForFunction(()=>window.Funkel3D && Funkel3D.zustand().bilder>3, null, {timeout:15000}).then(()=>true, ()=>false);
    await p.waitForTimeout(500);
    ok(voll && figur && !fehlt.length, 'Piraten nach „Alles herunterladen“ ohne Netz: Spiel startet mit Kringel und allen Bildern'+(fehlt.length?' (fehlt: '+[...new Set(fehlt)].slice(0,5).join(', ')+')':''));
    await c.close();
  }
  // Balken: Höhe der Wichtel-Box bleibt beim Laden gleich (Platz reserviert)
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
  await p.goto(B+'/app/impressum.html');
  await p.evaluate(()=>{ localStorage.clear(); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'klein', nr:[1], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); });
  await p.goto(B+'/app/wichtel.html');
  await p.waitForSelector('#laden-knopf:not([hidden])', {timeout:15000});
  await p.waitForFunction(()=>getComputedStyle(document.getElementById('laden-knopf')).visibility==='visible');
  const box=p.locator('#laden'), vor=await box.evaluate(e=>e.getBoundingClientRect().height);
  ok(await box.getAttribute('data-zustand')==='offen' && /^Alles herunterladen \(\d+ MB\)$/.test(await p.locator('#laden-knopf').innerText()), 'Wichtel: gleicher Knopf „Alles herunterladen (x MB)“');
  await p.route(/\.mp4$/, r=>new Promise(ok=>setTimeout(ok, 600)).then(()=>r.continue()));
  await p.click('#laden-knopf');
  await p.waitForFunction(()=>document.getElementById('laden').getAttribute('data-zustand')==='laedt');
  const waehrend=await box.evaluate(e=>e.getBoundingClientRect().height);
  ok(Math.abs(waehrend-vor)<1, 'Wichtel: Box springt beim Start des Ladens nicht ('+Math.round(vor)+' → '+Math.round(waehrend)+' px)');
  ok(/^Lädt: \d+ von \d+ MB\.$/.test(await p.locator('#laden-text').innerText()), 'Wichtel: „Lädt: x von y MB.“ wie bei der Schatzsuche');
  await p.waitForFunction(()=>document.getElementById('laden').getAttribute('data-zustand')==='fertig', null, {timeout:120000});
  ok(/^Alles ist auf diesem Gerät\./.test(await p.locator('#laden-text').innerText()), 'Wichtel: fertig mit demselben Satz');
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''));
  await b.close(); ende();
})().catch(e=>{ console.log('FEHLER '+e.message); f++; ende(); });
function ende(){ console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0); }
