// Ohne Netz nachreichen (UNICORN-426): Das Spiel meldet `tour_beendet` am Ende der Tour, oft draußen ohne Internet.
// Baustein: Konto.mkMelden in app/konto.js. Kommt die Meldung nicht an, wartet sie im Speicher der Seite (nie im Gerät) und geht raus, sobald wieder Netz da ist.
const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:393,height:852}}), an=[]; let kaputt=false;
  await c.route(/^https:\/\/(efdjomgubucdnvgtuqmp|test-konto)\./, r=>{
    if(r.request().method()==='POST' && /functions\/v1\/track/.test(r.request().url())){
      if(kaputt) return r.abort('internetdisconnected');
      an.push(JSON.parse(r.request().postData())); }
    return r.fulfill({status:204, headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}}); });
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test-konto.supabase.co', key:'k'}; window.MK_TEST=true; });
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.Konto && Konto.mkMelden);
  const ende=()=>an.filter(x=>x.name==='tour_beendet');

  // 1. Gerät meldet „kein Netz“: nichts geht raus, nichts im Gerät; wieder online: kommt nach, mit echtem Zeitpunkt
  await c.setOffline(true);
  const vorher=Date.now();
  await p.evaluate(()=>Konto.mkMelden('tour_beendet', {stationen:7}));
  await p.waitForTimeout(400);
  ok(ende().length===0, 'ohne Netz: noch nichts gesendet');
  const lager=await p.evaluate(()=>Object.keys(localStorage).filter(k=>/mk/.test(k)));
  ok(lager.length===0, 'nichts im Gerät gespeichert ('+lager.join()+')');
  await c.setOffline(false);
  await p.waitForTimeout(800);
  let e=ende();
  ok(e.length===1, 'wieder Netz: tour_beendet kommt genau einmal nach ('+e.length+')');
  ok(e[0] && e[0].properties.nachgereicht===true && e[0].properties.stationen===7 && e[0].properties.thema==='einhorn', 'nachgereicht mit stationen und thema');
  ok(e[0] && Date.parse(e[0].properties.erlebt)>=vorher-1000 && Date.parse(e[0].properties.erlebt)<=vorher+1500, 'erlebt = Zeitpunkt am Ende der Tour');

  // 2. Netz scheinbar da, Senden scheitert trotzdem (Funkloch): später nachgereicht
  kaputt=true;
  await p.evaluate(()=>Konto.mkMelden('tour_beendet', {stationen:5}));
  await p.waitForTimeout(400);
  ok(ende().length===1, 'Funkloch: Senden scheitert');
  kaputt=false;
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.waitForTimeout(600);
  e=ende();
  ok(e.length===2 && e[1].properties.stationen===5 && e[1].properties.nachgereicht===true, 'Funkloch vorbei: kommt nach');
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.waitForTimeout(400);
  ok(ende().length===2, 'nichts doppelt');

  // 3. Mit Netz: wie bisher sofort, ohne nachgereicht
  await p.evaluate(()=>Konto.mkMelden('activated', {rolle:'eltern'}));
  await p.waitForTimeout(400);
  const a=an.filter(x=>x.name==='activated').pop();
  ok(a && !('nachgereicht' in a.properties), 'mit Netz: sofort, ohne nachgereicht');

  // 4. Eigene Prüfläufe (UNICORN-448): ?pruefung=praxis kommt auch beim direkten Senden mit, Unsinn nicht
  const p2=await c.newPage(); p2.on('pageerror',e=>errs.push(e.message));
  await p2.goto(B+'spiel.html?thema=einhorn&pruefung=praxis'); await p2.waitForFunction(()=>window.Konto && Konto.mkMelden);
  await p2.evaluate(()=>Konto.mkMelden('druck_geoeffnet'));
  await p2.goto(B+'spiel.html?thema=einhorn&pruefung=quatsch'); await p2.waitForFunction(()=>window.Konto && Konto.mkMelden);
  await p2.evaluate(()=>Konto.mkMelden('druck_gedruckt'));
  await p2.waitForTimeout(500);
  const d1=an.filter(x=>x.name==='druck_geoeffnet').pop(), d2=an.filter(x=>x.name==='druck_gedruckt').pop();
  ok(d1 && d1.properties.pruefung==='praxis', 'pruefung=praxis kommt mit');
  ok(d2 && !('pruefung' in d2.properties), 'anderer Wert für pruefung kommt nicht mit');

  ok(errs.length===0, 'keine Fehler auf der Seite '+errs.join(' | '));
  await b.close();
  console.log(f ? f+' Fehler' : 'alles gut'); process.exit(f?1:0);
})();
