// Fertige Touren schließen sich von selbst, und „Meine Abenteuer“ zeigt jedes gleich (Felix, 28.12.2026, UNICORN-495, HPM-2 G2, G3):
//   1. Schnellstart: nach der letzten Station im Vorlesen steht er unter „Geschafft“, Ausdrucken geht weiter, „Noch einmal“ öffnet ihn wieder.
//   2. Party auf Papier: Durchblättern vor dem Partytag beendet nichts, am Partytag geht es zum Danke. „Ohne Danke abschließen“ schließt sie.
//   3. Meine Abenteuer (UNICORN-520, vorher „Einstellungen“): Schnellstart mit direktem Weg zu den Druckdateien, Löschen mit „Rückgängig“. Auf Papier kein Link fürs Tablet.
//   4. Party vorbei (UNICORN-505, G2): Auch im einzelnen Schritt gilt alles als erledigt, statt des gelben Knopfs steht dort „Neues Datum wählen“.
const { chromium } = require('playwright');
const R=(process.env.BASIS||'http://localhost:8765')+'/', B=R+'app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const iso=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=(n,x)=>Object.assign({format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:iso(n), start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'papier', erledigt:{}, einkauf:{}}, x||{});
const plan=(t,x)=>Object.assign({format:1, thema:t, variante:'a', kinder:6, strecke:1240, stand:'2026-12-20T10:00:00Z', stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+(i+1)}))}, x||{});
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async d=>{
    const c=await b.newContext({viewport:{width:390, height:844}}); await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, d);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(p.url().split('/').pop()+': '+e.message)); return p; };
  const lies=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'), k);
  const durch=async(p, url)=>{ await p.goto(B+url); await p.waitForSelector('.vl-start');
    for(let i=0;i<20 && !(await p.locator('.vl-ende').count());i++){ await p.click('#vl-weiter'); await p.waitForTimeout(30); }
    if(await p.locator('#vl-frage').count()) await p.click('#vl-ja'); };   // im Test in Sekunden durchgetippt: „Ja, wir haben gespielt“ (UNICORN-529)
  const start=async p=>{ await p.goto(B+'index.html#/'); await p.waitForSelector('#haupt .handy', {state:'attached'}); await p.waitForTimeout(500); };

  // 1. Schnellstart
  let p=await auf({'sj.plan.piraten':plan('piraten', {weg:'schnell', gedruckt:1})});
  await start(p);
  ok(/Route geplant · als Nächstes: Tour starten\s+1,2 km bis zum Ziel/.test(await p.locator('.handy .klein-karte[data-welt="piraten"]').innerText()) && /papier\.html\?thema=piraten&schnell=1/.test(await p.locator('.handy .klein-karte[data-welt="piraten"] .kk-druck').getAttribute('href')), 'Läuft und ist gedruckt: Stand nennt „Tour starten“, „Ausdrucken“ steht daneben');
  await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma .m-laeuft');
  ok(await p.locator('.ma .m-laeuft .wm[data-welt="piraten"]').count()===1 && !/party\.html/.test(await p.locator('.ma .wm-kopf').getAttribute('href')) && /Angefangen/.test(await p.locator('.ma').innerText()), '„Meine Abenteuer“: Schnellstart unter „Angefangen“, führt nie zu „Party anlegen“');
  await durch(p, 'vorlesen.html?thema=piraten&ort=draussen');
  ok(!!(await lies(p,'sj.plan.piraten')).geschafft && /unter „Geschafft“/.test(await p.locator('#vl-zu').innerText()), 'Nach der letzten Station: von selbst geschafft, der Satz sagt, wo die Tour liegt');
  await start(p);
  ok(await p.locator('.handy .geschafft .g-zeile[data-welt="piraten"]').count()===1 && !(await p.locator('.handy .klein-karte[data-welt="piraten"], .handy .wm[data-welt="piraten"]').count()) && !(await p.evaluate(()=>Weitermachen.liste().length)), 'Start: unter „Geschafft“, nicht mehr unter „Weitermachen“');
  await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma');
  const m=await p.locator('.ma [aria-label="Geschafft"] .klein-karte[data-welt="piraten"]');
  ok(/Gespielt am \d+\. \w+/.test(await m.innerText()) && /papier\.html\?thema=piraten&schnell=1/.test(await m.locator('[data-ma-druck]').getAttribute('href')), '„Meine Abenteuer“: Tag und „Ausdrucken“');
  await p.goto(R); await p.waitForTimeout(500);
  ok(!(await p.locator('[data-weiter]:not([hidden])').count()) && !(await p.locator('#kopf-konto.da').count()), 'Startseite: nichts mehr zum Weitermachen im Menü');
  await durch(p, 'vorlesen.html?thema=piraten&ort=draussen'); await p.click('#vl-vor');
  ok(!(await lies(p,'sj.plan.piraten')).geschafft && await p.locator('.vl-start').count()===1, '„Noch einmal“ öffnet die Tour wieder');

  // 3. „Meine Abenteuer“ mit Schnellstart
  await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma .wm[data-welt="piraten"]');
  const k=p.locator('.ma .wm[data-welt="piraten"]');
  ok(/Route geplant · als Nächstes: Tour starten\s+1,2 km bis zum Ziel/.test(await k.innerText()) && await k.locator('[data-ma-druck]').isVisible() && await k.locator('[data-ma-druck]').getAttribute('href')==='papier.html?thema=piraten&schnell=1&ort=draussen', 'Meine Abenteuer: Schnellstart mit eigener Karte, Druckdateien mit einem Tipp');
  ok((await k.innerText()).split('Ausdrucken').length===3 && !/ausdrucken/.test(await k.innerText()), '„Ausdrucken“ nur im Fahrplan und als Werkzeug, kein drittes Mal');
  await k.locator('[data-ma-druck]').click(); await p.waitForSelector('#pp-liste li', {state:'attached'}); ok(await p.locator('#pp-alles').isVisible(), 'Dort steht „Alles drucken“');
  await p.goto(B+'index.html#/meine'); await p.click('.ma [data-entwurf-weg="piraten"]');
  ok(!(await lies(p,'sj.plan.piraten')) && /Schnellstart gelöscht/.test(await p.locator('#entwurf-toast').innerText()) && /Noch nichts angefangen/.test(await p.locator('.ma').innerText()), 'Löschen: weg, mit Satz');
  await p.click('[data-entwurf-zurueck]');
  ok((await lies(p,'sj.plan.piraten')||{}).weg==='schnell' && await k.count()===1, '„Rückgängig“ holt sie zurück');
  await p.context().close();

  // 2. Party auf Papier
  p=await auf({'sj.party.einhorn':party(5), 'sj.plan.einhorn':plan('einhorn')});
  await durch(p, 'vorlesen.html?thema=einhorn');
  ok(!(await lies(p,'sj.party.einhorn')).tourEnde, 'Party in 5 Tagen: Durchblättern beendet nichts');
  await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma [data-ma="einhorn"]');
  await p.click('[data-ma="einhorn"] [data-ma-auf="druck"]');
  ok(/Alle Blätter[\s\S]*Einladung und Urkunden/.test(await p.locator('[data-ma="einhorn"] [data-ma-fach="druck"]').innerText()), 'Meine Abenteuer: Druckdateien auch bei der Party');
  await p.evaluate(d=>{ const x=JSON.parse(localStorage.getItem('sj.party.einhorn')); x.datum=d; localStorage.setItem('sj.party.einhorn', JSON.stringify(x)); }, iso(0));
  await durch(p, 'vorlesen.html?thema=einhorn&schnell=1&ort=draussen');
  ok(!(await lies(p,'sj.party.einhorn')).tourEnde && !(await lies(p,'sj.plan.einhorn')).geschafft, 'Schnellstart mit einer Party auf dem Gerät: Die Party bleibt offen (UNICORN-496)');
  await p.evaluate(()=>localStorage.removeItem('sj.vorlesen.einhorn'));
  await durch(p, 'vorlesen.html?thema=einhorn');
  ok(!!(await lies(p,'sj.party.einhorn')).tourEnde && /#nach-der-party$/.test(await p.locator('.vl-ende .knopf').first().getAttribute('href')), 'Partytag: Tour zu Ende, weiter zum Danke');
  await p.click('.vl-ende .knopf'); await p.waitForSelector('#ohne-danke');
  ok((await p.locator('#ohne-danke').boundingBox()).height>=44, '„Ohne Danke abschließen“ ist mindestens 44 px hoch');
  await p.click('#ohne-danke');
  ok(!!(await lies(p,'sj.party.einhorn')).abgeschlossen && await p.locator('#party-zu').count()===1 && await p.locator('#danke-link').count()===1, 'Abgeschlossen, das Danke geht trotzdem noch');
  await start(p);
  ok(await p.locator('.handy .geschafft .g-zeile[data-welt="einhorn"]').count()===1, 'Start: Party unter „Geschafft“');
  await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma [data-ma="einhorn"]');
  ok(!(await p.locator('[data-ma="einhorn"] [data-ma-auf="links"], [data-ma="einhorn"] [data-konto="anmelden"]').count()) && await p.locator('.ma [aria-label="Geschafft"] [data-ma="einhorn"] [data-ma-ansehen]').count()===1, 'Meine Abenteuer: unter „Geschafft“ mit „Ansehen“, ohne Links');
  await p.context().close();

  // Auf Papier gibt es kein Tablet: gesicherte Party mit zwei Links statt drei
  p=await auf({'sj.konto':{access_token:'x', refresh_token:'y', ablauf:Date.now()+36e5, email:'eva@example.org', id:'u1'}, 'sj.party.einhorn':party(5, {server:{id:'p1', owner:'u1', k:{gast:'a', vorausgeher:'b', spiel:'c'}}}), 'sj.plan.einhorn':plan('einhorn')});
  await p.goto(B+'index.html#/meine'); await p.click('[data-ma-auf="links"]');
  ok((await p.locator('[data-ma-teilen]').evaluateAll(l=>l.map(e=>e.getAttribute('data-ma-teilen')))).join()==='gast,vorausgeher', 'Auf Papier: kein Link fürs Tablet');
  await p.context().close();

  // 4. Party vorbei: Der Schritt weiß es auch. Vorher stand dort „Einladung ist raus“, und der Tipp sprang zu „Nach der Party“.
  p=await auf({'sj.party.einhorn':party(-29, {erledigt:{danke:true}, abgeschlossen:'2026-12-01T10:00:00Z'}), 'sj.plan.einhorn':plan('einhorn')});
  const kreise=()=>p.evaluate(()=>{ const l=[...document.querySelectorAll('.punkte button')]; return [l.filter(x=>x.classList.contains('fertig')).length, l.length]; });
  await p.goto(B+'party.html?thema=einhorn#einladung'); await p.waitForSelector('#einladung');
  let kr=await kreise();
  ok(/^Gefeiert am \d+\. \w+/.test(await p.locator('#schon-vorbei').innerText()) && kr[1]>=4 && kr[0]===kr[1], 'Party vorbei, im Schritt: „Gefeiert am …“, alle Kreise mit Haken ('+kr.join(' von ')+')');
  ok(!(await p.locator('[data-fertig], [data-umschalten]').count()) && !/hakt den Schritt/.test(await p.locator('#einladung').innerText()), 'Party vorbei, im Schritt: nichts mehr abzuhaken');
  await p.goto(B+'party.html?thema=einhorn'); await p.goto(B+'party.html?thema=einhorn#s-partytag'); await p.waitForSelector('#s-partytag .abhaken');
  const zahl=(await p.locator('.abhaken-kopf span').innerText()).split(' von ');
  ok(zahl[0]===zahl[1] && !(await p.locator('.teile [data-teil], .teile .ring').count()), 'Party vorbei, Partytag: Liste „'+zahl.join(' von ')+'“, nichts anzutippen');
  await p.goto(B+'party.html?thema=einhorn'); await p.goto(B+'party.html?thema=einhorn#einladung'); await p.waitForSelector('#neues-datum');
  ok((await p.locator('#neues-datum').boundingBox()).height>=44, '„Neues Datum wählen“ ist mindestens 44 px hoch');
  await p.click('#neues-datum'); await p.waitForSelector('#datum');
  ok(await p.evaluate(()=>document.activeElement.id)==='datum', '„Neues Datum wählen“ führt zum Feld „Datum“');
  await p.goBack(); await p.waitForSelector('#einladung');
  ok(await p.locator('#schon-vorbei').count()===1, 'Zurück ohne Speichern: wieder im Schritt');
  await p.click('#neues-datum'); await p.fill('#datum', iso(12)); await p.click('#weiter'); await p.waitForSelector('#einladung');
  const pa=await lies(p,'sj.party.einhorn'); kr=await kreise();
  ok(!pa.abgeschlossen && !pa.erledigt.danke && !(await p.locator('#schon-vorbei').count()) && kr[0]<kr[1], 'Neues Datum: Party wieder offen, auch das alte Danke ist weg, weiter im selben Schritt');
  await p.waitForTimeout(300); await p.click('[data-fertig="einladen"]'); await p.waitForSelector('.held');
  ok(!(await p.locator('#nach-der-party').count()) && await p.locator('.station.dran').count()===1 && await p.locator('.station.fertig [data-oeffne="einladen"]').count()===1, '„Einladung ist raus“ führt zum Fahrplan, nicht zu „Nach der Party“');
  // Seite lag offen, bis die Party vorbei war
  await p.click('[data-oeffne="route"]'); await p.waitForSelector('#s-route [data-fertig]');
  await p.evaluate(()=>{ const D=Date, n=D.now()+20*864e5; window.Date=class extends D{ constructor(...a){ a.length ? super(...a) : super(n); } static now(){ return n; } }; });
  await p.click('[data-fertig="route"]');
  ok(await p.locator('#s-route #schon-vorbei').count()===1 && !(await p.locator('#nach-der-party').count()), 'Party inzwischen vorbei: Der Schritt bleibt stehen und sagt es');
  await p.context().close();

  ok(!err.length, 'Keine Seitenfehler'+(err.length ? ': '+err.slice(0,3).join(' | ') : ''));
  await b.close(); console.log(f ? f+' FEHLER' : 'ALLES OK'); process.exit(f?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
