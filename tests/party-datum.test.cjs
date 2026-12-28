// Randfälle rund ums Datum der Party (Felix, 28.12.2026, UNICORN-508, HPM-2 G2). Alle waren vorher falsch, außer den mit „bleibt“ genannten.
//   1. Anlegen und neues Datum: vergangener Tag oder vergangene Uhrzeit heute wird nicht angenommen.
//   2. Neues Datum nach der Feier: Party offen, Einladung wieder offen, Material bleibt abgehakt, alte Zusagen zählen nicht.
//   3. Wann ist die Party vorbei: Grenze von zwei Stunden, später Tourstart, Tour zu früh durchgetippt.
//   4. Kaputte Daten, fremde Party, zwei Tabs, Seite lag über Nacht offen.
//   5. Gast-Eltern: neuer Termin fragt noch einmal, vergangener Tag ohne Knöpfe.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const iso=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const um=(h,m,n)=>{ const d=new Date(); d.setDate(d.getDate()+(n||0)); d.setHours(h,m,0,0); return d; };
const party=(n,x)=>Object.assign({format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:typeof n==='number' ? iso(n) : n, start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'papier', erledigt:{}, einkauf:{}}, x||{});
const plan={format:1, thema:'einhorn', variante:'a', kinder:8, strecke:1240, stand:'x', stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+(i+1)}))};
const K='abcdefghijklmnopqrstuvwx', SCHRITT='party.html?thema=einhorn#einladung';
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(d, uhr, server)=>{
    const c=await b.newContext({viewport:{width:390, height:844}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>server && r.request().url().startsWith(S) ? server(r) : r.abort());
    await c.addInitScript(u=>{ window.KONTO_TEST={url:u, key:u?'anon':''}; }, server ? S : '');
    const p=await c.newPage(); p.on('pageerror', e=>err.push(e.message)); if(uhr) await p.clock.setFixedTime(uhr);
    await p.goto(B+'impressum.html'); await p.evaluate(x=>{ localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, Object.assign({'sj.plan.einhorn':plan}, d)); return p; };
  const mit=(pa, uhr, server)=>auf({'sj.party.einhorn':pa}, uhr, server);
  const lies=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')||'null'));
  const neuesDatum=async(p, tag)=>{ await p.goto(B+SCHRITT); await p.click('#neues-datum'); await p.fill('#datum', tag); await p.click('#weiter'); await p.waitForTimeout(250); };
  const fehler=p=>p.locator('#fehler').innerText();

  const faelle=[
  async()=>{ // 1. Anlegen
    const p=await auf({}, um(20,0)); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
    await p.fill('#name','Mia'); await p.fill('#alter','5'); await p.fill('#datum', iso(-1)); await p.click('#weiter');
    ok(/schon vorbei/.test(await fehler(p)) && !(await lies(p)) && await p.locator('#datum[aria-invalid]').count()===1, 'Anlegen, Datum gestern: Satz am Feld, keine Party');
    await p.fill('#datum', iso(0)); await p.click('#weiter');
    ok(/Heute um 15:00 Uhr ist schon vorbei/.test(await fehler(p)) && !(await lies(p)), 'Anlegen, heute 15 Uhr, es ist 20 Uhr: Satz nennt die Uhrzeit');
    await p.fill('#datum', '0026-12-29'); await p.click('#weiter');
    ok(/schon vorbei/.test(await fehler(p)) && !(await lies(p)), 'Anlegen, Jahr nur zweistellig getippt (0026): nicht angenommen');
    await p.fill('#datum', iso(9)); await p.waitForTimeout(80); ok(!(await fehler(p)), 'Richtiges Datum: Der Satz verschwindet beim Tippen');
    await p.click('#weiter'); await p.waitForSelector('.held'); ok((await lies(p)).datum===iso(9) && !(await p.locator('#nach-der-party').count()), 'Anlegen mit künftigem Datum bleibt, wie es war');
    await p.context().close(); },
  async()=>{ // 1. Neues Datum
    const p=await mit(party(-29)); await p.goto(B+SCHRITT); await p.click('#neues-datum');
    ok(await p.inputValue('#datum')==='', '„Neues Datum wählen“: Feld ist leer, der alte Tag steht nicht mehr da');
    await p.click('#weiter'); ok(/Bitte ein Datum wählen/.test(await fehler(p)), 'Neues Datum leer: Satz am Feld');
    await p.fill('#datum', iso(-29)); await p.click('#weiter'); ok(/schon vorbei/.test(await fehler(p)), 'Neues Datum gleich dem alten: nicht angenommen');
    await p.fill('#datum', iso(-3)); await p.click('#weiter'); ok(/schon vorbei/.test(await fehler(p)) && (await lies(p)).datum===iso(-29), 'Neues Datum vergangen: nicht angenommen, gespeichert bleibt das alte');
    await p.click('#zurueck'); await p.waitForSelector('#schon-vorbei'); ok((await lies(p)).datum===iso(-29), '„← Zur Party“ ohne Speichern: Die gefeierte Party bleibt, wie sie war');
    await p.goto(B+'party.html?thema=einhorn'); await p.goto(B+'party.html?thema=einhorn#x'); await p.click('#aendern'); await p.fill('#name','Ben'); await p.click('#weiter'); await p.waitForSelector('#nach-der-party');
    ok((await lies(p)).kind.name==='Ben' && (await lies(p)).datum===iso(-29), 'Gefeierte Party, nur den Namen ändern: bleibt erlaubt, ohne neues Datum');
    await p.context().close(); },
  async()=>{ // 2. Neues Datum heute, Tour war gespielt
    const p=await mit(party(-29, {tourEnde:um(17,0,-29).toISOString(), abgeschlossen:um(18,0,-29).toISOString(), erledigt:{danke:true}}), um(9,0));
    await neuesDatum(p, iso(0)); const x=await lies(p);
    ok(!x.tourEnde && !x.abgeschlossen && !x.erledigt.danke && await p.locator('[data-fertig="einladen"]').count()===1, 'Neues Datum heute nach gespielter Tour: Party ist offen');
    await p.click('#zum-ueberblick'); ok(await p.locator('#heute').count()===1 && !(await p.locator('#nach-der-party').count()), 'Überblick: „Heute ist Partytag“ statt „Nach der Party“');
    await p.context().close(); },
  async()=>{ // 2. Was am Tag hängt, ist wieder offen
    const alle={}; ['einladen','schritt.einladen','schritt.partytag','start','geraet','schritt.geraet','bestellen','schritt.bestellen','basteln','drucken','schritt.basteln'].forEach(k=>alle[k]=true);
    const p=await mit(party(-29, {material:'gemischt', erledigt:alle})); await neuesDatum(p, iso(12)); const e=(await lies(p)).erledigt;
    ok(!e['schritt.einladen'] && !e.einladen && !e['schritt.geraet'] && !e['schritt.partytag'], 'Neues Datum nach der Feier: Einladung, Tablet und Partytag sind wieder offen');
    ok(e['schritt.bestellen'] && e['schritt.basteln'], 'Material und Gebasteltes bleiben abgehakt');
    ok(/noch einmal ein/.test(await p.locator('#toast').innerText()), 'Hinweis: noch einmal einladen'); await p.context().close();
    const q=await mit(party(5, {erledigt:{einladen:true, 'schritt.einladen':true}})); await q.goto(B+'party.html?thema=einhorn'); await q.click('#aendern'); await q.fill('#datum', iso(8)); await q.click('#weiter'); await q.waitForSelector('.held');
    ok((await lies(q)).erledigt['schritt.einladen']===true && !(await lies(q)).antwortenAb, 'Laufende Party verschoben: Haken bleiben'); await q.context().close(); },
  async()=>{ // 2. Alte Zusagen
    const server=r=>{ const u=r.request().url(), j=o=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(o)});
      return /\/antworten/.test(u) ? j([{kennung:'a', name:'Alt', kommt:true, geaendert:um(10,0,-40).toISOString()}, {kennung:'b', name:'Neu', kommt:true, geaendert:um(10,0,1).toISOString()}]) : /\/links\?/.test(u) ? j([{geoeffnet:3}]) : j([]); };
    const p=await auf({'sj.konto':{access_token:'x', refresh_token:'y', ablauf:Date.now()+36e5, email:'eva@example.org', id:'u1'}, 'sj.party.einhorn':party(-29, {server:{id:'p1', owner:'u1', k:{gast:'a', vorausgeher:'b', spiel:'c'}}})}, null, server);
    await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('.held'); const vorher=await p.evaluate(()=>Konto.gaeste('einhorn'));
    await p.goto(B+'impressum.html'); await neuesDatum(p, iso(12)); const g=await p.evaluate(()=>Konto.gaeste('einhorn'));
    ok(vorher.ja===2 && g.ja===1 && g.liste[0].name==='Neu', 'Zusagen von der alten Feier zählen für das neue Datum nicht ('+vorher.ja+' → '+g.ja+')'); await p.context().close(); },
  async()=>{ // 3. Grenze und später Tourstart
    const da=async(pa, uhr)=>{ const p=await mit(pa, uhr); await p.goto(B+SCHRITT); await p.waitForSelector('#einladung'); const v=await p.locator('#schon-vorbei').count(); await p.context().close(); return !!v; };
    ok(!(await da(party(0), um(16,59))) && await da(party(0), um(17,1)), 'Grenze bleibt: 1:59 nach Beginn läuft die Party, 2:01 danach ist sie vorbei');
    const spaet=party(0, {start:'11:00', tourStart:'14:30'});
    ok(!(await da(spaet, um(14,0))) && !(await da(spaet, um(16,0))) && await da(spaet, um(16,31)), 'Gäste um 11, Tour um 14:30 Uhr: vor und während der Tour nicht „vorbei“');
    ok(!(await da(party(10, {tourEnde:new Date().toISOString()}))), 'Tour 10 Tage vorher durchgetippt: Party bleibt offen, kein „Gefeiert am“ in der Zukunft');
    ok(!(await da(party(0, {tourEnde:um(18,0,-1).toISOString()}), um(9,0))), 'Tour am Vorabend ganz gespielt: Am Partytag ist Partytag');
    ok(await da(party(1, {tourEnde:um(12,0).toISOString()}), um(13,0)), 'Einen Tag vorgezogen und gespielt: bleibt gefeiert'); },
  async()=>{ // 4. Kaputtes Datum, fremde Party
    for(const [d, n] of [['', 'ohne Datum'], ['20266-01-01', 'mit fünfstelligem Jahr'], ['2027-02-', 'mit halbem Datum']]){
      const p=await mit(party(d)); await p.goto(B+SCHRITT); await p.waitForSelector('#datum', {timeout:5000}).catch(()=>{});
      const t=await p.locator('#seite').innerText();
      ok(/Bitte ein Datum wählen/.test(t) && !/Invalid|NaN|nicht öffnen/.test(t), 'Party '+n+': fragt nach dem Datum statt Fehlerseite');
      if(!d){ await p.fill('#datum', iso(7)); await p.click('#weiter'); ok(await p.locator('[data-fertig="einladen"]').count()===1, 'Datum nachgetragen: weiter im Schritt'); }
      await p.context().close(); }
    const p=await mit(party(-3, {fremd:true})); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#eigene-oeffnen');
    await p.evaluate(()=>{ location.hash='#einladung'; }); await p.waitForTimeout(250);
    ok(await p.locator('#eigene-oeffnen').count()===1 && !(await p.locator('#einladung, #neues-datum').count()), 'Fremde Party, Adresse mit Schritt: nichts zum Bearbeiten'); await p.context().close(); },
  async()=>{ // 4. Zwei Tabs
    const p=await mit(party(-29)); await p.goto(B+SCHRITT); await p.waitForSelector('#neues-datum');
    const q=await p.context().newPage(); await q.goto(B+SCHRITT); await q.click('#neues-datum'); await q.fill('#datum', iso(12)); await q.click('#weiter'); await q.waitForSelector('[data-fertig="einladen"]');
    await p.waitForTimeout(300); ok(!(await p.locator('#schon-vorbei').count()) && await p.locator('[data-fertig="einladen"]').count()===1, 'Zweiter Tab setzt ein neues Datum: Der erste zieht nach');
    await p.fill('#gh', 'Gummistiefel'); await q.click('[data-fertig="einladen"]'); await p.waitForTimeout(300);
    ok(await p.inputValue('#gh')==='Gummistiefel', 'Zweiter Tab hakt ab, während im ersten getippt wird: Der Text bleibt stehen');
    await q.evaluate(()=>localStorage.removeItem('sj.party.einhorn')); await p.waitForTimeout(900);
    ok(!(await lies(p)) && !(await p.locator('[data-fertig]').count()), 'Zweiter Tab löscht die Party: Der erste bietet nichts mehr zum Abhaken an und holt sie nicht zurück'); await p.context().close(); },
  async()=>{ // 4. Seite lag offen
    const p=await mit(party(1), um(20,0)); await p.goto(B+SCHRITT); await p.waitForSelector('[data-fertig]');
    await p.clock.setFixedTime(um(20,0,2)); await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(150);
    ok(await p.locator('#schon-vorbei').count()===1 && !(await p.locator('[data-fertig]').count()), 'Seite lag bis nach der Feier offen: beim Zurückkommen stimmt sie, ohne Tipp'); await p.context().close(); },
  async()=>{ // 5. Gast-Eltern
    const daten=d=>({t:'einhorn', n:'Mia', a:5, d, s:'15:00', b:'18:00', w:'bei uns', o:'draussen'}); let tag=iso(9);
    const server=r=>{ const u=r.request().url(), j=o=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(o)});
      return /link_lesen/.test(u) ? j({rolle:'gast', daten:daten(tag)}) : /antwort_geben|einladung_gesehen/.test(u) ? j(true) : j([]); };
    const p=await auf({}, null, server); await p.goto(B+'einladung.html?k='+K); await p.fill('#kind','Tom'); await p.click('[data-sag="1"]'); await p.waitForSelector('.danke.gut');
    await p.reload(); await p.waitForSelector('#antwort *'); ok(await p.locator('.danke.gut').count()===1, 'Gast hat zugesagt, gleicher Tag: Zusage bleibt stehen');
    tag=iso(16); await p.reload(); await p.waitForSelector('#antwort *');
    ok(await p.locator('#neuer-termin').count()===1 && await p.locator('[data-sag]').count()===2 && await p.inputValue('#kind')==='Tom', 'Neuer Termin: Die Einladung fragt noch einmal, der Vorname steht schon da');
    await p.click('[data-sag="1"]'); await p.waitForSelector('.danke.gut'); await p.reload(); await p.waitForSelector('#antwort *');
    ok(await p.locator('.danke.gut').count()===1 && !(await p.locator('#neuer-termin').count()), 'Für den neuen Termin zugesagt: fragt nicht weiter');
    tag=iso(-1); await p.reload(); await p.waitForSelector('#antwort *'); ok(await p.locator('#schon-vorbei').count()===1 && !(await p.locator('#antwort button, #antwort a').count()), 'Einladung zu einem vergangenen Tag: kein „Wir kommen!“ mehr');
    tag=iso(0); await p.evaluate(k=>localStorage.removeItem(k), 'sj.antwort.'+K); await p.reload(); await p.waitForSelector('#antwort *'); ok(await p.locator('[data-sag]').count()===2, 'Am Partytag selbst geht die Antwort noch'); await p.context().close(); }
  ];
  // je drei gleichzeitig: jeder Fall hat ein eigenes Gerät (Kontext)
  const lauf=faelle.slice(); await Promise.all([0,1,2].map(async()=>{ while(lauf.length){ const x=lauf.shift(); try{ await x(); }catch(e){ ok(false, 'Abbruch: '+e.message.split('\n')[0]); } } }));
  ok(!err.length, 'Keine Seitenfehler'+(err.length ? ': '+err.slice(0,3).join(' | ') : ''));
  await b.close(); console.log(f ? f+' FEHLER' : 'ALLES OK'); process.exit(f?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
