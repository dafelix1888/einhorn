// Planer am Handy: mit einer Station arbeiten, ohne etwas kaputt zu machen (UNICORN-512, Felix 29. Dezember).
//   1. Angetippte Station liegt im freien Teil der Karte. Vorher wuchs das Blatt mit ihrem Text und verdeckte sie.
//   2. „Station 5 hier setzen“ weit weg von der Station (zu Hause auf dem Sofa) fragt erst. Vorher sprang sie ohne Frage an die Haustür.
//   3. „Rückgängig“ nach dem Setzen und nach dem Ziehen, auch mehrere Schritte, auch gespeichert.
//   4. Schnellstart: ohne Tablet misst niemand den Abstand, der Knopf „hier setzen“ und der Rat zum Gerät fehlen dort.
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
// Gerade Straße nach Norden mit Wegenetz, Stationen alle 80 m, damit Strecke und Rückweg gerechnet werden
const LAT=53.55, LNG=10, M=1/111320, st=i=>({lat:+(LAT+i*80*M).toFixed(6), lng:LNG, name:'Ort '+(i+1), nachMeter:i*80, gefunden:true});
const plan=x=>Object.assign({format:1, thema:'einhorn', variante:'a', kinder:7, adresse:'Musterweg 1', start:{lat:LAT,lng:LNG}, richtung:'N', distanz:500, rundkurs:false, strecke:480, heimweg:480, stand:'x', stationen:[0,1,2,3,4,5,6].map(st), route:[0,1,2,3,4,5,6].map(i=>[st(i).lat,LNG])}, x);
const OSM=JSON.stringify({version:.6, elements:[{type:'way', id:1, tags:{highway:'residential', name:'Musterweg'}, nodes:Array.from({length:61},(_,i)=>1000+i), geometry:Array.from({length:61},(_,i)=>({lat:LAT+i*20*M, lon:LNG}))}]});
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, o)=>{ o=o||{};
    const c=await b.newContext({viewport:{width:o.breit||390, height:o.hoch||664}, hasTouch:true, reducedMotion:'reduce', permissions:['geolocation'], geolocation:{latitude:LAT, longitude:LNG, accuracy:6}});
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>/overpass/.test(r.request().url()) ? r.fulfill({contentType:'application/json', headers:{'Access-Control-Allow-Origin':'*'}, body:OSM}) : r.abort());
    await c.addInitScript(p=>{ window.KONTO_TEST={url:'',key:''}; if(!localStorage.getItem('sj.plan.einhorn')) localStorage.setItem('sj.plan.einhorn', JSON.stringify(p)); }, plan(o.plan));
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.fragen=[]; p.antwort=true; p.on('dialog', d=>{ p.fragen.push(d.message()); return p.antwort ? d.accept() : d.dismiss(); }); p.on('pageerror', e=>err.push(e.message));
    await p.goto(B+adresse); await p.waitForSelector('.pin', {state:'attached'}); await p.waitForTimeout(350); return p; };
  const lies=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn')));
  const tippen=(p,i)=>p.evaluate(i=>{ document.querySelectorAll('.pin')[i].click(); }, i);
  // Liegt die Mitte der Station frei, also nicht unter Blatt, Leiste oben oder Rand?
  const frei=(p,i)=>p.waitForFunction(i=>{ const e=document.querySelectorAll('.pin')[i], r=e.getBoundingClientRect(), o=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!(o && e.contains(o)); }, i, {timeout:1200}).then(()=>true, ()=>false);   // die Karte gleitet kurz
  const setzen=async(p, la, lo)=>{ const hier=i=>p.context().setGeolocation({latitude:la+i*1e-7, longitude:lo, accuracy:6}); await hier(0); await p.click('#hier-setzen'); for(let i=1;i<5;i++){ await p.waitForTimeout(110); await hier(i); } await p.waitForTimeout(250); };
  const rueck=p=>p.locator('#rueckgaengig');

  const liste=[
    ...[[390,664],[360,640],[390,844],[1280,800]].map(([breit,hoch])=>async()=>{ // 1. Jede Station antippen, im Schnellstart und mit Party-Route
      for(const [adresse,wie] of [['planer.html?thema=einhorn&ziel=karten','Schnellstart'],['planer.html?thema=einhorn','ganze Party']]){
        const p=await auf(adresse, {breit, hoch}), weg=[];
        for(const i of [5,6,0,3,1,4,2]){ await tippen(p,i); if(!(await frei(p,i))) weg.push(i+1); }
        ok(!weg.length, breit+' × '+hoch+' px, '+wie+': Jede angetippte Station ist zu sehen'+(weg.length?', verdeckt: '+weg.join(', '):'')); await p.context().close(); } }),
    async()=>{ // 2. Zu Hause getippt: erst fragen
      const p=await auf('planer.html?thema=einhorn'); await tippen(p,4); p.antwort=false; await setzen(p, LAT, LNG); const n=await lies(p);
      ok(p.fragen.length===1 && /^Ihr seid gerade 320 m von Station 5 weg\. Soll die Station wirklich hierher\?$/.test(p.fragen[0]), '„Station 5 hier setzen“ zu Hause: fragt erst ('+p.fragen[0]+')');
      ok(n.stationen[4].lat===st(4).lat && n.strecke===480 && /Nicht gesetzt/.test(await p.innerText('#vor-ort-status')) && await rueck(p).isHidden() && await p.locator('#hier-setzen').isEnabled(), 'Abbrechen: nichts ändert sich, der Satz sagt, was jetzt zu tun ist');
      p.antwort=true; await setzen(p, LAT, LNG); const m=await lies(p); ok(p.fragen.length===2 && Math.abs(m.stationen[4].lat-LAT)<1e-5 && m.strecke>600, 'Ja: Die Station liegt hier, die Strecke wächst ('+m.strecke+' m)');
      await rueck(p).click(); await p.waitForTimeout(120); const z=await lies(p); // 3. Rückgängig
      ok(z.stationen[4].lat===st(4).lat && !z.stationen[4].vorOrt && z.strecke===480 && await p.locator('#zieh-tipp').isVisible() && await rueck(p).isHidden() && /480 m/.test(await p.innerText('#k-kurz')), '„Rückgängig“: Station, Strecke und gespeicherte Route sind wieder wie vorher');
      await p.reload(); await p.waitForSelector('.pin', {state:'attached'}); ok((await lies(p)).stationen[4].lat===st(4).lat, 'Auch nach neuem Laden'); await p.context().close(); },
    async()=>{ // 2. bleibt: an der Station selbst ohne Frage
      const p=await auf('planer.html?thema=einhorn'); await tippen(p,6); await setzen(p, st(6).lat+60*M, LNG); const n=await lies(p);
      ok(!p.fragen.length && Math.abs(n.stationen[6].lat-(LAT+540*M))<2e-5 && n.stationen[6].vorOrt===6 && /Station 7 sitzt jetzt genau hier/.test(await p.innerText('#vor-ort-status')), 'Vor Ort, 60 m neben dem Punkt: gesetzt wie bisher, ohne Frage');
      ok(await frei(p,6), 'Die gesetzte Station ist auf der Karte zu sehen'); await p.context().close(); },
    async()=>{ // 3. Zweimal gezogen, zweimal zurück
      const p=await auf('planer.html?thema=einhorn', {breit:1280, hoch:800}), ziehen=async(i,dy)=>{ const r=await p.locator('.pin').nth(i).boundingBox(), x=r.x+r.width/2, y=r.y+r.height/2; await p.mouse.move(x,y); await p.mouse.down(); await p.mouse.move(x,y+dy/2,{steps:3}); await p.mouse.move(x,y+dy,{steps:3}); await p.mouse.up(); await p.waitForTimeout(200); };
      await ziehen(3,-40); const a=await lies(p); await ziehen(5,-40); const z=await lies(p);
      ok(a.stationen[3].verschoben && z.stationen[5].verschoben && /Station 6 verschoben/.test(await p.innerText('#rueck-text')) && await rueck(p).isVisible(), 'Zwei Stationen gezogen: „Station 6 verschoben. Rückgängig“');
      await rueck(p).click(); const e=await lies(p); ok(!e.stationen[5].verschoben && e.stationen[3].verschoben && /Station 4 verschoben/.test(await p.innerText('#rueck-text')), 'Einmal zurück: nur die letzte, die davor bleibt verschoben');
      await rueck(p).click(); const v=await lies(p); ok(v.stationen.every((s,i)=>s.lat===st(i).lat && !s.verschoben) && await rueck(p).isHidden() && await p.locator('#zieh-tipp').isVisible(), 'Noch einmal: alles wie am Anfang, der Tipp zum Verschieben steht wieder da'); await p.context().close(); },
    async()=>{ // 4. Schnellstart
      const p=await auf('planer.html?thema=einhorn&ziel=karten'); await tippen(p,4); ok(await p.locator('#hier-setzen').isHidden() && await p.locator('#station').isVisible(), 'Schnellstart: Station ansehen ja, „hier setzen“ nein');
      ok(!/dasselbe Gerät/.test(await p.evaluate(()=>[...document.querySelectorAll('.tipp-info .tipp, .tipp-info .tipp *')].filter(e=>!e.closest('[hidden]')).map(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join('')).join(' '))), 'Schnellstart: kein Rat, welches Gerät ihr nehmt'); await p.context().close();
      const q=await auf('planer.html?thema=einhorn'); await tippen(q,4); ok(await q.locator('#hier-setzen').isVisible() && /Station 5 hier setzen/.test(await q.innerText('#hier-setzen')), 'Ganze Party: „Station 5 hier setzen“ bleibt'); await q.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
