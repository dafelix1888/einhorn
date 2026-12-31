// Entwurf löschen (UNICORN-432): Papierkorb auf der Karte eines Entwurfs (Route, keine Party), ein Tipp löscht sofort,
// 8 Sekunden „Entwurf gelöscht.“ mit „Rückgängig“. Prüft: weg auch nach dem Neuladen, nicht mehr in sj.zuletzt,
// wieder unter „Noch mehr Abenteuer“; „Rückgängig“ legt Route, Kinderzahl und Haken genau so zurück;
// kein Papierkorb bei fremder Party und Wichtel; Tastatur und vorgelesene Meldung; Karte.klein.
// UNICORN-491: Eigene Party direkt auf Start, „Meine Abenteuer“ und „Alle Abenteuer“ löschen, mit Rückfrage.
const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
const PLAN={format:1, thema:'einhorn', start:{lat:50.1,lng:8.6}, distanz:900, kinder:8, strecke:947, stationen:[{lat:50.1,lng:8.6},{lat:50.101,lng:8.601},{lat:50.102,lng:8.602}]};
const LISTE={a:true, b:false, c:true};
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:tag(20), start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const WICHTEL={schritt:6, paket:'eigen', nr:[1,4,6,8], erster:tag(-10), letzter:tag(10), eigene:{}};
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(daten, vp){
    const c=await b.newContext({viewport:vp||{width:390,height:844}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, typeof d[k]==='string'?d[k]:JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await p.goto(B); await p.waitForSelector('#haupt .inhalt', {timeout:10000}); await p.waitForTimeout(400); return p;
  }
  const muell='.handy .klein-karte[data-welt="einhorn"] [data-entwurf-weg]';   // seit UNICORN-430 unter „Auch angefangen“
  const jetzt=Date.now();
  const ENTWURF={'sj.plan.einhorn':PLAN, 'sj.einhorn.liste':LISTE, 'sj.zuletzt':{einhorn:jetzt}};

  // 1. Entwurf: Karte, Papierkorb, sofort weg, auch nach dem Neuladen
  let p=await seite(ENTWURF);
  const karte=await p.evaluate(()=>{ const k=document.querySelector('.handy .klein-karte[data-welt="einhorn"]'); if(!k) return null;
    const m=k.querySelector('[data-entwurf-weg]'), r=m&&m.getBoundingClientRect();
    return {stand:k.querySelector('.kk-stand').textContent, wo:(k.querySelector('.kk-wo')||{}).textContent, knopf:k.querySelector('a.knopf').textContent, label:m&&m.getAttribute('aria-label'), w:r&&r.width, h:r&&r.height, rechts:r&&r.right}; });
  ok(karte && karte.stand==='Route geplant · als Nächstes: Party' && karte.wo==='947 m bis zum Ziel', 'Karte: „Route geplant · als Nächstes: Party“, darunter „947 m bis zum Ziel“ ('+(karte&&karte.stand+' / '+karte.wo)+')');   // ein Wort je Stand (UNICORN-545)
  ok(karte && karte.knopf==='Party anlegen', 'Knopf „Party anlegen“');
  ok(karte && karte.label==='Entwurf löschen: Einhorn-Schatzsuche' || (karte && /^Entwurf löschen: \S/.test(karte.label||'')), 'Papierkorb wird vorgelesen als „Entwurf löschen: <Titel>“ ('+(karte&&karte.label)+')');
  ok(karte && karte.w>=44 && karte.h>=44 && karte.rechts<=390, 'Papierkorb mindestens 44 px, nichts ragt über 390 px');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390), '390 px ohne seitliches Scrollen');
  // Tastatur: Papierkorb fokussieren und mit Enter auslösen
  await p.focus(muell); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  let s=await p.evaluate(()=>({plan:localStorage.getItem('sj.plan.einhorn'), liste:localStorage.getItem('sj.einhorn.liste'), z:JSON.parse(localStorage.getItem('sj.zuletzt')||'{}'),
    karte:!!document.querySelector('.klein-karte[data-welt="einhorn"]'), weiter:(window.Weitermachen?Weitermachen.liste():[]).map(x=>x.id),
    toast:(()=>{ const t=document.getElementById('entwurf-toast'); return t && !t.hidden ? {text:t.textContent, role:t.getAttribute('role'), live:t.getAttribute('aria-live'), fokus:document.activeElement===t.querySelector('button')} : null; })(),
    mehr:!!document.querySelector('.handy .kachel[data-welt="einhorn"]')}));
  ok(!s.plan && !s.liste && !s.karte, 'Ein Tipp (Enter) löscht Route und Checkliste, ohne Rückfrage, die Karte ist weg');
  ok(!('einhorn' in s.z) && !s.weiter.includes('einhorn'), 'Eintrag in sj.zuletzt entfernt, schatzweg.de führt nicht mehr dorthin');
  ok(s.toast && /Entwurf gelöscht\./.test(s.toast.text) && /Rückgängig/.test(s.toast.text) && s.toast.role==='status' && s.toast.live==='polite', 'Meldung „Entwurf gelöscht.“ mit „Rückgängig“, wird vorgelesen');
  ok(s.toast && s.toast.fokus, 'Tastatur: Fokus steht auf „Rückgängig“');
  ok(s.mehr, 'Nichts mehr begonnen: Einhorn steht wieder als Angebot auf der Startseite');
  await p.reload(); await p.waitForSelector('#haupt .inhalt'); await p.waitForTimeout(300);
  ok(await p.locator('.klein-karte[data-welt="einhorn"]').count()===0 && !(await p.evaluate(()=>localStorage.getItem('sj.plan.einhorn'))), 'Nach dem Neuladen bleibt der Entwurf weg');
  await p.close();

  // 2. Rückgängig: Route, Kinderzahl und Haken genau wie vorher
  p=await seite(ENTWURF);
  const vorher=await p.evaluate(()=>[localStorage.getItem('sj.plan.einhorn'), localStorage.getItem('sj.einhorn.liste')]);
  await p.click(muell); await p.waitForTimeout(200);
  await p.click('#entwurf-toast [data-entwurf-zurueck]'); await p.waitForTimeout(300);
  s=await p.evaluate(()=>({plan:localStorage.getItem('sj.plan.einhorn'), liste:localStorage.getItem('sj.einhorn.liste'), z:JSON.parse(localStorage.getItem('sj.zuletzt')||'{}'),
    stand:(document.querySelector('.handy .klein-karte[data-welt="einhorn"] .kk-stand')||{}).textContent, toast:document.getElementById('entwurf-toast').hidden}));
  ok(s.plan===vorher[0] && JSON.parse(s.plan).kinder===8 && s.liste===vorher[1], '„Rückgängig“ legt Route, Kinderzahl und Haken genau so zurück');
  ok(s.z.einhorn===jetzt && s.stand==='Route geplant · als Nächstes: Party' && s.toast, 'Karte ist wieder da, sj.zuletzt wie vorher, Meldung weg');
  // Meldung verschwindet nach 8 Sekunden von selbst. Die Uhr der Seite wird vorgestellt, statt 8 Sekunden zu warten (KM-50, UNICORN-554).
  await p.clock.install(); await p.click(muell); await p.waitForSelector('#entwurf-toast:not([hidden])'); await p.clock.fastForward(7000);
  const noch=await p.evaluate(()=>!document.getElementById('entwurf-toast').hidden); await p.clock.fastForward(1500);
  ok(noch && await p.evaluate(()=>document.getElementById('entwurf-toast').hidden), 'Meldung steht nach 7 Sekunden noch da und verschwindet nach 8 Sekunden');
  await p.close();

  // 2b. Wichtel läuft weiter: Einhorn steht nach dem Löschen unter „Noch mehr Abenteuer“
  p=await seite(Object.assign({'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1]}, ENTWURF));
  await p.click(muell); await p.waitForTimeout(300);
  ok(await p.locator('.handy .noch-mehr-neu [data-welt="einhorn"]').count()>0 && await p.locator('.handy .klein-karte[data-welt="wichtel"]').count()===1, 'Mit Wichtel: Einhorn steht wieder unter „Noch mehr Abenteuer“, Wichtel bleibt');
  await p.close();

  // 3. Kein Papierkorb bei Party, fremder Party und Wichtel
  p=await seite({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY, 'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1]});
  ok(await p.locator('[data-entwurf-weg]').count()===0 && await p.locator('.wm[data-welt="einhorn"]').count()>0, 'Party: kein Papierkorb für Entwürfe, der löscht ohne Rückfrage');
  ok(await p.locator('.klein-karte[data-welt="wichtel"] [data-entwurf-weg]').count()===0 && await p.locator('.klein-karte[data-welt="wichtel"]').count()>0, 'Wichtel: kein Papierkorb');
  await p.close();
  p=await seite({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':Object.assign({}, PARTY, {fremd:true})});
  ok(await p.locator('[data-entwurf-weg],[data-party-weg]').count()===0, 'Fremde Party: kein Papierkorb');
  ok(await p.evaluate(()=>Karte.klein('einhorn').indexOf('data-entwurf-weg')<0), 'Karte.klein: fremde Party ohne Papierkorb');
  await p.close();

  // 4. Karte.klein: Bild, Titel, Stand, ein Knopf, beim Entwurf der Papierkorb
  p=await seite(ENTWURF);
  const kl=await p.evaluate(()=>{ const d=document.createElement('div'); d.innerHTML=Karte.klein('einhorn'); const k=d.firstChild;
    return {bild:!!k.querySelector('img'), titel:!!k.querySelector('b'), stand:k.querySelector('.kk-stand').textContent, knoepfe:k.querySelectorAll('a.knopf').length, weg:!!k.querySelector('[data-entwurf-weg]')}; });
  ok(kl.bild && kl.titel && kl.stand==='Route geplant · als Nächstes: Party' && kl.knoepfe===1 && kl.weg, 'Karte.klein: Bild, Titel, eine Zeile Stand, ein Knopf, Papierkorb beim Entwurf');
  ok(await p.evaluate(()=>Karte.klein('wichtel').indexOf('data-entwurf-weg')<0), 'Karte.klein: Wichtel ohne Papierkorb');
  await p.close();

  // Rechner: Papierkorb auch dort
  p=await seite(ENTWURF, {width:1280,height:900});
  ok(await p.locator('.desk .klein-karte[data-welt="einhorn"] [data-entwurf-weg]').count()===1, 'Rechner: Papierkorb auf der Entwurfs-Karte');
  await p.close();

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  // 5. Eigene Party direkt löschen (UNICORN-491): Papierkorb mit Rückfrage auf Start, Meine Abenteuer und Kachel, am Handy und am Rechner
  const ZWEI={'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY, 'sj.party.piraten':Object.assign({}, PARTY, {thema:'piraten', kind:{name:'Lia', alter:6}, datum:tag(40)}), 'sj.zuletzt':{einhorn:jetzt, piraten:jetzt-1}};
  for(const [vp, wo] of [[{width:390,height:844}, '.handy'], [{width:1440,height:900}, '.desk']]){
    p=await seite(ZWEI, vp);
    const gross=wo+' .sn-held[data-welt="einhorn"] [data-party-weg]', kl=wo+' .klein-karte[data-welt="piraten"] [data-party-weg]';
    const m=await p.evaluate(([a, b])=>[a, b].map(x=>{ const e=document.querySelector(x), r=e && e.getBoundingClientRect(); return e && {label:e.getAttribute('aria-label'), w:r.width, h:r.height, rechts:r.right}; }), [gross, kl]);
    ok(m.every(x=>x && /^Party löschen: \S/.test(x.label) && x.w>=44 && x.h>=44 && x.rechts<=vp.width), vp.width+' px: Papierkorb an der großen und an der kleinen Karte, ab 44 px ('+JSON.stringify(m)+')');
    await p.click(gross); await p.waitForSelector('#party-weg[open]');
    ok(/Mias .*wirklich löschen\?/.test(await p.textContent('#party-weg')) && await p.evaluate(()=>document.activeElement.getAttribute('data-mb')==='behalten'), vp.width+' px: Rückfrage nennt die Party, Fokus auf „Party behalten“');
    await p.click('#party-weg [data-mb="behalten"]');
    ok(await p.evaluate(()=>!document.getElementById('party-weg').open && !!localStorage.getItem('sj.party.einhorn')), vp.width+' px: „Party behalten“ schließt nur');
    await p.click(gross); await p.check('#party-weg [data-mb-entwurf]'); await p.click('#party-weg [data-mb="weg"]'); await p.waitForSelector(wo+' .klein-karte[data-welt="einhorn"] [data-entwurf-weg]');
    ok(await p.evaluate(()=>!localStorage.getItem('sj.party.einhorn') && !!localStorage.getItem('sj.plan.einhorn') && /gelöscht/.test(document.getElementById('entwurf-toast').textContent)), vp.width+' px: Party weg, Route bleibt mit Häkchen als Entwurf, Meldung unten');
    await p.click(wo+' [data-welt="piraten"] [data-party-weg]'); await p.click('#party-weg [data-mb="weg"]'); await p.waitForFunction(()=>!localStorage.getItem('sj.party.piraten')); await p.waitForTimeout(200);
    ok(await p.evaluate(()=>!('piraten' in JSON.parse(localStorage.getItem('sj.zuletzt')||'{}')) && !document.querySelector('.klein-karte[data-welt="piraten"], .sn-held[data-welt="piraten"]')), vp.width+' px: Party ohne Häkchen ganz weg, auch aus „Zuletzt“');
    await p.evaluate(()=>{ location.hash='#/alle'; }); await p.waitForSelector('.kachel[data-kachel="einhorn"] [data-entwurf-weg]');
    await p.click('.kachel[data-kachel="einhorn"] [data-entwurf-weg]'); await p.waitForFunction(()=>!localStorage.getItem('sj.plan.einhorn')); await p.waitForTimeout(200);
    ok(await p.evaluate(()=>!document.querySelector('.kachel .wm-weg') && !document.querySelector('.raster.mit-steckbrief')), vp.width+' px: „Alle Abenteuer“: Entwurf auf der Kachel gelöscht, der Steckbrief bleibt zu');
    await p.close();
  }
  p=await seite(ZWEI, {width:1440,height:900}); await p.evaluate(()=>{ location.hash='#/meine'; }); await p.waitForSelector('.ma .wm');
  ok(await p.locator('.ma .wm [data-party-weg]').count()===2, '„Meine Abenteuer“: Papierkorb an jeder laufenden Party');
  await p.close();

  await b.close(); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
