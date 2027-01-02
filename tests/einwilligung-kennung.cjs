// Einwilligung an die Messung von Marketer weitergeben (UNICORN-527, MAR-206, LEG-25): Mit Ja im Banner darf m.js die Kennung „mk_aid“ auf dem
// Gerät halten, damit die Herkunft über mehrere Tage bleibt. Ohne Ja, nach Nein und nach Widerruf ist sie weg. m.js wird nachgestellt
// (gleiche Schnittstelle wie docs/integration.md im Repo Marketer: marketer.einwilligung(true|false), marketer.track), der Test braucht kein Netz.
const fs=require('fs'), path=require('path');
const B=process.env.BASIS||'http://localhost:8765', R=path.join(__dirname,'..'), lies=f=>fs.readFileSync(path.join(R,f),'utf8');
// Teil von tests/einwilligung.test.cjs (eine eigene Datei sprengt die Testreihe, UNICORN-574): module.exports(browser, ok)

// Nachgestelltes m.js: merkt sich jeden Aufruf und mit welcher Kennung ein Ereignis ginge
const MJS=`(function(){ var s=document.currentScript, nein=false; window.__mk=window.__mk||[];
  function id(){ if(nein) return ''; try{ return localStorage.getItem('mk_aid')||''; }catch(e){ return ''; } }
  window.marketer={
    einwilligung:function(ja){ window.__mk.push('einwilligung:'+ja); if(ja){ nein=false; try{ if(!localStorage.getItem('mk_aid')) localStorage.setItem('mk_aid','mk_20270102_test'); }catch(e){} return true; }
      nein=true; try{ localStorage.removeItem('mk_aid'); }catch(e){} return false; },
    track:function(n){ window.__mk.push(n+':'+id()); } };
  if(s.dataset.auto!=='off') window.marketer.track('visit'); })();`;

module.exports=async function(b, ok){
  const fehler=[];
  // 1. Texte wörtlich nach LEG-25
  const ew=lies('app/einwilligung.js'), ds=lies('app/datenschutz.html');
  ok(/FASSUNG=2\b/.test(ew), 'einwilligung.js: FASSUNG auf 2, alle werden neu gefragt');
  ok(ew.includes('Mit eurem Ja zählen wir mit Google Analytics und unserer eigenen Statistik, welche Seiten Eltern helfen und woher ihr zu uns kommt. Dafür speichern Google (Cookies) und wir (eine Zufallszahl) etwas auf eurem Gerät. Daten von Google gehen auch in die USA. Ohne Ja geht alles genauso. Jederzeit änderbar.'), 'Banner: Satz aus LEG-25');
  ok(ds.includes('Es setzt keine Cookies. Ohne euer Ja speichert es nichts auf eurem Gerät.') && !ds.includes('Es setzt keine Cookies und speichert nichts auf eurem Gerät.'), 'Datenschutz: alter Satz ersetzt');
  ok(ds.includes('Nur mit eurem Ja zur Statistik: Dann legen wir zusätzlich eine Zufallszahl im Speicher eures Browsers ab (localStorage, „mk_aid“).') && ds.includes('Rechtsgrundlage: eure Einwilligung (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO), widerrufbar für die Zukunft.'), 'Datenschutz: neuer Absatz zur Zufallszahl');

  async function seite(pfad, {wahl, kennung, gesperrt}={}){
    const c=await b.newContext({viewport:{width:390,height:664}});
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ const u=r.request().url();
      if(/\/track\/m\.js/.test(u)) return r.fulfill({contentType:'application/javascript', body:MJS});
      if(/google/.test(u)) return r.fulfill({contentType:'application/javascript', body:'window.__gtm=1;'});
      return r.abort(); });
    await c.addInitScript(([wahl, kennung, gesperrt])=>{ window.EINWILLIGUNG_TEST=1; window.KONTO_TEST={url:'',key:''};
      if(gesperrt){ Object.defineProperty(window, 'localStorage', {get(){ throw new Error('gesperrt'); }}); return; }
      if(sessionStorage.getItem('__vorbereitet')) return; sessionStorage.setItem('__vorbereitet','1');
      if(wahl) localStorage.setItem('sj.einwilligung', JSON.stringify(wahl)); if(kennung) localStorage.setItem('mk_aid', kennung); }, [wahl||null, kennung||null, !!gesperrt]);
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(pfad+': '+e.message));
    await p.goto(B+pfad); await p.waitForLoadState('load'); await p.waitForTimeout(250);
    return {c, p, zu:()=>c.close()};
  }
  const mk=p=>p.evaluate(()=>window.__mk||[]), aid=p=>p.evaluate(()=>localStorage.getItem('mk_aid'));
  const JA={v:2, ja:true, am:new Date().toISOString()};

  const gruppe=[];
  // 2. Ohne Antwort: keine Kennung, der erste visit geht ohne; eine alte Kennung von früher wird entfernt
  gruppe.push(async()=>{
    const s=await seite('/einhorn/', {kennung:'mk_20261201_alt'});
    let l=await mk(s.p);
    ok(await aid(s.p)===null && l.includes('visit:') && !l.includes('einwilligung:true'), 'Banner noch offen: keine Kennung, visit ohne, alte Kennung weg ('+l.join(' ')+')');
    // Ja im Banner: Kennung da; beim nächsten Aufruf trägt schon der erste visit sie
    await s.p.locator('[data-ew="ja"]').click(); await s.p.waitForTimeout(150);
    ok((await mk(s.p)).includes('einwilligung:true') && await aid(s.p)==='mk_20270102_test', 'Zustimmen: Einwilligung geht an die Messung, Kennung liegt auf dem Gerät');
    await s.p.reload(); await s.p.waitForLoadState('load'); await s.p.waitForTimeout(250); l=await mk(s.p);
    ok(l[0]==='einwilligung:true' && l.find(x=>/^visit:/.test(x))==='visit:mk_20270102_test', 'Nächster Aufruf: Einwilligung vor dem ersten visit, visit trägt die Kennung ('+l.join(' ')+')');
    // Widerruf über „Cookie-Einstellungen“: Kennung gelöscht, danach nichts mehr mit Kennung
    await s.p.locator('footer [data-einwilligung]').click(); await s.p.locator('[data-ew="nein"]').click(); await s.p.waitForLoadState('load'); await s.p.waitForTimeout(300);
    l=await mk(s.p);
    ok(await aid(s.p)===null && !l.some(x=>/^visit:mk_/.test(x)), 'Widerruf: Kennung gelöscht, kein visit mit Kennung ('+l.join(' ')+')');
    await s.zu();
  });
  // 3. Ablehnen gleich beim ersten Mal: nie eine Kennung, auch nach neuem Laden
  gruppe.push(async()=>{
    const s=await seite('/');
    await s.p.locator('[data-ew="nein"]').click(); await s.p.reload(); await s.p.waitForLoadState('load'); await s.p.waitForTimeout(250);
    const l=await mk(s.p); ok(await aid(s.p)===null && !l.includes('einwilligung:true') && !l.some(x=>/mk_/.test(x)), 'Ablehnen: nie eine Kennung, auch nach neuem Laden');
    await s.zu();
  });
  // 4. Ja aus der alten Fassung (nur Google): fragt neu, bis dahin keine Kennung
  gruppe.push(async()=>{
    const s=await seite('/piraten/', {wahl:{v:1, ja:true, am:new Date().toISOString()}, kennung:'mk_20261230_x'});
    const l=await mk(s.p); ok(await s.p.locator('.ew:not([hidden])').count()===1 && await aid(s.p)===null && !l.includes('einwilligung:true'), 'Ja aus alter Fassung: Banner fragt neu, keine Kennung');
    await s.zu();
  });
  // 5. Ja liegt vor: jede öffentliche Seite gibt es an die Messung weiter, bevor sie den ersten visit sendet
  for(const pfad of ['/', '/ideen/', '/ideen/dino-schatzsuche.html', '/ritter/']) gruppe.push(async()=>{
    const s=await seite(pfad, {wahl:JA}), l=await mk(s.p);
    ok(l[0]==='einwilligung:true' && await aid(s.p)==='mk_20270102_test' && (l.find(x=>/^visit:/.test(x))||'visit:mk_20270102_test')==='visit:mk_20270102_test', pfad+': mit Ja Kennung vor dem ersten visit ('+l.join(' ')+')');
    await s.zu();
  });
  // 6. Widerruf unter „Einstellungen“ und im Datenschutz (dort läuft keine Messung): Kennung trotzdem weg
  for(const pfad of ['/app/einstellungen.html', '/app/datenschutz.html']) gruppe.push(async()=>{
    const s=await seite(pfad, {wahl:JA, kennung:'mk_20270101_y'});
    ok(await aid(s.p)==='mk_20270101_y', pfad+': mit Ja bleibt die Kennung');
    await s.p.locator('[data-einwilligung]:visible').first().click(); await s.p.locator('[data-ew="nein"]').click(); await s.p.waitForTimeout(150);
    ok(await aid(s.p)===null, pfad+': „Ablehnen“ löscht die Kennung');
    await s.zu();
  });
  // 7. Speicher gesperrt (privater Modus): kein Fehler, Banner da, Ja geht ohne Absturz
  gruppe.push(async()=>{
    const s=await seite('/einhorn/', {gesperrt:true});
    ok(await s.p.locator('.ew:not([hidden])').count()===1, 'Speicher gesperrt: Banner da');
    await s.p.locator('[data-ew="ja"]').click(); await s.p.waitForTimeout(150);
    ok(await s.p.locator('.ew:not([hidden])').count()===0, 'Speicher gesperrt: Zustimmen geht ohne Fehler');
    await s.zu();
  });
  // 8. App mit den Kindern bleibt wie heute: kein Banner, keine Einwilligung an die Messung
  for(const pfad of ['/app/spiel.html?thema=einhorn', '/app/wichtel-kind.html']) gruppe.push(async()=>{
    const s=await seite(pfad, {wahl:JA}), l=await mk(s.p);
    ok(!l.some(x=>/^einwilligung:/.test(x)) && await s.p.locator('.ew').count()===0, pfad+': kein Banner, keine Einwilligung an die Messung');
    await s.zu();
  });
  while(gruppe.length) await Promise.all(gruppe.splice(0,6).map(g=>g()));   // sechs gleichzeitig (Testreihe voll, UNICORN-574)

  ok(fehler.length===0, 'Kennung: keine Seitenfehler '+fehler.slice(0,3).join(' | '));
};
