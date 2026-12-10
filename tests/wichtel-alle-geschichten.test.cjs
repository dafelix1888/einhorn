// Wichtel Bommi (UNICORN-297): Alle 8 Geschichten sind immer erreichbar, auch die nicht gewählten.
// „Weitere Geschichten“ in „Vorbereiten“, Springen in der Vorbereitung, „In den Zeitplan nehmen“.
const fs=require('fs'), path=require('path');
const WK=require('../app/wichtel-kern.js');
const W=path.join(__dirname,'..','app','themen','wichtel');
const M=JSON.parse(fs.readFileSync(path.join(W,'material.json'),'utf8'));
const G=JSON.parse(fs.readFileSync(path.join(W,'geschichten.json'),'utf8'));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const wahl=(paket, mehr)=>Object.assign({ paket, nr:WK.paket(M,paket), szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', sonntage:paket==='advent', eigene:{} }, mehr||{});

// Kern: weitere()
const wA=WK.weitere(M,G,wahl('advent'));
ok(wA.map(z=>z.nr).join(',')==='3,4,6,7', 'Advent (1, 2, 5, 8): weitere sind 3, 4, 6, 7, nach Nummer');
ok(wA.every(z=>z.geplant===false && z.datum===null && z.bestellenBis===null && !z.kaufen.length), 'Weitere: ohne Tag und ohne Bestellung');
ok(wA.every(z=>z.titel && z.material.length && z.material.every(m=>!m.gekauft && m.selbst)), 'Weitere: Titel und Material da, alles als „selbst gemacht“');
ok(WK.weitere(M,G,wahl('ganz')).length===0, 'Ganz: keine weiteren');
ok(WK.weitere(M,G,wahl('klein')).length===5, 'Klein: 5 weitere');
for(const z of wA){ const v=WK.vorbereitung(z, G.geschichten.find(g=>g.nr===z.nr)); ok(v.liste.length>=3 && v.brief && v.mitmachen, 'Nr. '+z.nr+' ohne Zeitplan: Aufbau, Brief und Mitmachen da'); }
ok(WK.plan(M,G,wahl('advent'),'2026-12-10').zeilen.length===4, 'Der Zeitplan selbst bleibt bei 4 Geschichten');

// Kern: dazunehmen()
const vor=WK.termine(wahl('advent')), d=WK.dazunehmen(wahl('advent'), 4, '2026-12-10');
ok(d && d.nr.join(',')==='1,2,4,5,8', 'Dazunehmen: Nr. 4 ist drin');
ok([1,2,5,8].every(n=>d.eigene[n]===vor[n]), 'Dazunehmen: die Tage der anderen bleiben');
ok(d.datum==='2026-12-11' && d.eigene[4]==='2026-12-11', 'Dazunehmen: erster freier Tag ab morgen');
const belegt=WK.dazunehmen(wahl('advent',{eigene:{2:'2026-12-11'}}), 4, '2026-12-10');
ok(belegt.datum==='2026-12-12', 'Dazunehmen: belegter Tag wird übersprungen');
const frueh=WK.dazunehmen(wahl('klein'), 3, '2026-11-20');
ok(frueh.datum==='2026-12-02', 'Dazunehmen vor dem Start: der Tag nach Geschichte 1');
ok(d.datum<vor[8] && frueh.datum<WK.termine(wahl('klein'))[8], 'Dazunehmen: vor dem Finale');
const spaet=WK.dazunehmen(wahl('klein'), 3, '2026-12-23');
ok(spaet.datum==='2026-12-24', 'Dazunehmen nach dem Finale: morgen');
const eng=WK.dazunehmen(wahl('klein',{eigene:{8:'2026-12-12'}}), 3, '2026-12-11');
ok(eng.datum==='2026-12-12', 'Dazunehmen am Vorabend des Finales: morgen, nie in der Vergangenheit');
ok(WK.dazunehmen(wahl('advent'), 5, '2026-12-10')===null && WK.dazunehmen(wahl('advent'), 9, '2026-12-10')===null && WK.dazunehmen({nr:[1,8]}, 3, '2026-12-10')===null, 'Dazunehmen: schon drin, ungültig oder ohne Zeitplan → nichts');
const nach=Object.assign(wahl('advent'), {nr:d.nr, eigene:d.eigene, paket:WK.welchesPaket(M,d.nr)});
ok(WK.plan(M,G,nach,'2026-12-10').zeilen.length===5 && WK.weitere(M,G,nach).map(z=>z.nr).join(',')==='3,6,7', 'Danach: 5 im Zeitplan, 3 weitere');
const zu=WK.dazunehmen(wahl('klein'), 5, '2026-12-10'), zuW=Object.assign(wahl('klein'), {nr:zu.nr, eigene:zu.eigene, paket:WK.welchesPaket(M,zu.nr)});
ok(zuW.paket==='advent' && WK.termine(zuW)[2]===WK.termine(wahl('klein'))[2], 'Wird daraus genau das Paket Advent, bleiben die Tage trotzdem stehen');

// Im Browser (Handy)
(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(()=>{ if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'advent', nr:[1,2,5,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); localStorage.setItem('sj.wichtel.gespielt', JSON.stringify([1])); } });
  const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const breit=()=>p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  const titel=()=>p.locator('#vg-titel').innerText();
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#s-vorb:not([hidden]) #vorb li', {timeout:15000});

  // Vorbereiten: gewählte oben, weitere darunter
  ok(await p.locator('#vorb li').count()===4, 'Vorbereiten: 4 Geschichten im Zeitplan');
  ok(await p.locator('#weitere').isVisible() && await p.locator('#vorb-weitere li').count()===4, 'Vorbereiten: 4 weitere Geschichten darunter');
  ok((await p.locator('#weitere h3').innerText())==='Weitere Geschichten', 'Überschrift „Weitere Geschichten“');
  ok((await p.locator('#vorb-weitere button[data-nr="3"]').innerText()).includes('Nicht im Zeitplan'), 'Weitere: „Nicht im Zeitplan“ statt Tag');
  ok(await p.locator('#vorb-weitere button').evaluateAll(l=>l.every(k=>k.getBoundingClientRect().height>=44)), 'Weitere: Tippflächen mindestens 44 px');
  ok((await p.locator('#fortschritt').innerText()).includes('1 von 4 Bommeln'), 'Fortschritt zählt nur den Zeitplan: 1 von 4');
  ok(await breit(), 'Vorbereiten am Handy: nichts ragt seitlich heraus');
  await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-alle-vorbereiten.png'), fullPage:true}).catch(()=>{});

  // Weitere Geschichte öffnen
  await p.click('#vorb-weitere button[data-nr="3"]'); await p.waitForFunction(()=>location.hash==='#geschichte-3');
  ok((await titel()).startsWith('3. '), 'Geschichte 3 (nicht gewählt) öffnet ihre Vorbereitung');
  ok((await p.locator('#vg-wann').innerText())==='Nicht in eurem Zeitplan' && await p.locator('#vg-dazu').isVisible(), 'Ohne Tag: „Nicht in eurem Zeitplan“ und „In den Zeitplan nehmen“');
  ok(await p.locator('#vg-aufbau li').count()>=3 && (await p.locator('#vg-brief').innerText()).includes('Oma Mooswinkel'), 'Aufbau und Brief sind da');
  ok((await p.locator('#vg-kinder').getAttribute('href'))==='wichtel-kind.html?nr=3', '„Den Kindern zeigen“ öffnet Geschichte 3');
  ok(await p.locator('#s-geschichte .unten > *').count()===2, 'Knopfleiste bleibt bei zwei Knöpfen (HPM-2 C5)');
  ok(await breit(), 'Vorbereitung am Handy: nichts ragt seitlich heraus');
  await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-alle-geschichte.png'), fullPage:true}).catch(()=>{});

  // Springen über alle 8
  ok((await p.locator('#vg-vorige').innerText()).startsWith('‹ 2. ') && (await p.locator('#vg-folgende').innerText()).startsWith('4. '), 'Springen: zurück zu 2, vor zu 4');
  ok(await p.locator('.springen .textknopf').evaluateAll(l=>l.every(k=>k.getBoundingClientRect().height>=44)), 'Springen: Tippflächen mindestens 44 px');
  await p.click('#vg-folgende'); await p.waitForFunction(()=>location.hash==='#geschichte-4');
  ok((await titel()).startsWith('4. '), 'Vor: Geschichte 4, Adresse #geschichte-4');
  await p.click('#vg-folgende'); await p.waitForFunction(()=>location.hash==='#geschichte-5');
  ok((await titel()).startsWith('5. ') && !(await p.locator('#vg-dazu').isVisible()) && /aufbauen bis zum Vorabend/.test(await p.locator('#vg-wann').innerText()), 'Geschichte 5 (gewählt): mit Tag, ohne „In den Zeitplan nehmen“');
  await p.goBack(); await p.waitForFunction(()=>location.hash==='#geschichte-4');
  ok((await titel()).startsWith('4. '), 'Zurück-Taste: genau einen Schritt zurück (HPM-2 E4)');
  await p.goto(B+'/app/wichtel.html#geschichte-8'); await p.waitForFunction(()=>(document.getElementById('vg-titel').textContent||'').indexOf('8. ')===0);
  ok(!(await p.locator('#vg-folgende').isVisible()) && await p.locator('#vg-vorige').isVisible(), 'Geschichte 8: kein „vor“, nur „zurück“');
  await p.goto(B+'/app/wichtel.html#geschichte-1'); await p.waitForFunction(()=>(document.getElementById('vg-titel').textContent||'').indexOf('1. ')===0);
  ok(!(await p.locator('#vg-vorige').isVisible()) && await p.locator('#vg-folgende').isVisible(), 'Geschichte 1: kein „zurück“, nur „vor“');

  // Direkte Adresse einer nicht gewählten Geschichte
  await p.goto(B+'/app/wichtel.html#geschichte-6'); await p.waitForFunction(()=>(document.getElementById('vg-titel').textContent||'').indexOf('6. ')===0, null, {timeout:10000}).catch(()=>{});
  ok((await titel()).startsWith('6. '), 'Adresse #geschichte-6 öffnet Geschichte 6, auch wenn sie nicht gewählt ist');

  // In den Zeitplan nehmen
  const hoehe=()=>p.evaluate(()=>document.getElementById('vg-titel').getBoundingClientRect().top+window.scrollY);
  const y0=await hoehe();
  await p.click('#vg-dazu');
  ok(!(await p.locator('#vg-dazu').isVisible()) && /aufbauen bis zum Vorabend/.test(await p.locator('#vg-wann').innerText()), 'In den Zeitplan nehmen: die Zeile zeigt jetzt den Tag');
  ok(Math.abs((await hoehe())-y0)<1, 'In den Zeitplan nehmen: nichts verschiebt sich (HPM-2 E3)');
  const w=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.wichtel')));
  ok(w.nr.join(',')==='1,2,5,6,8' && w.paket===null && w.eigene[2]==='2026-12-06', 'Gemerkt: 5 Geschichten, eigene Auswahl, alte Tage unverändert');
  ok((await p.locator('#fortschritt').innerText()).includes('1 von 5 Bommeln'), 'Fortschritt: jetzt 1 von 5');
  await p.goto(B+'/app/wichtel.html?wieder=1#vorbereiten'); await p.waitForSelector('#s-vorb:not([hidden]) #vorb li', {timeout:15000});
  ok(await p.locator('#vorb li').count()===5 && await p.locator('#vorb-weitere li').count()===3, 'Vorbereiten: 5 im Zeitplan, 3 weitere');

  // Alle 8 gewählt: kein Abschnitt
  const c8=await b.newContext({viewport:{width:390,height:844}});
  await c8.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c8.addInitScript(()=>{ localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); });
  const p8=await c8.newPage(); p8.on('pageerror', e=>errs.push(e.message));
  await p8.goto(B+'/app/wichtel.html#vorbereiten'); await p8.waitForSelector('#s-vorb:not([hidden]) #vorb li', {timeout:15000});
  ok(await p8.locator('#vorb li').count()===8 && !(await p8.locator('#weitere').isVisible()), 'Alle 8 gewählt: kein Abschnitt „Weitere Geschichten“');
  ok(errs.length===0, 'keine JS-Fehler '+errs.slice(0,2).join(' | '));
  await b.close(); ende();
})();
function ende(){ console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0); }
