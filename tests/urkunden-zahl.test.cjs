// Schnellstart: Wie viele Kinder kommen? (UNICORN-512, Felix 29. Dezember.) Gedruckt wird je Kind eine Urkunde, ein ganzes Blatt in Farbe.
// Vorher waren es beim Einhorn immer 10, ohne dass jemand gefragt hat. Die Zahl steht in der Route, geht im Link zum Rechner mit
// und ist die Vorgabe für eine spätere Party. Mit Party zählt die Party.
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const plan=(th,x)=>Object.assign({format:1, thema:th, variante:'a', weg:'schnell', mitKarte:1, kinder:10, strecke:480, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür', nachMeter:i*80})), route:Array.from({length:7},(_,i)=>[53.55+i*.0006,9.95])}, x);
const tag=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=x=>Object.assign({format:1, thema:'einhorn', kind:{name:'Mia', alter:6}, datum:tag(9), start:'15:00', kinder:14, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'papier', erledigt:{}, einkauf:{}}, x);
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, daten)=>{
    const c=await b.newContext({viewport:{width:390, height:664}, hasTouch:true, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{ window.__gedruckt=document.querySelectorAll('#vorschau .pp-blatt[data-teil="urkunden"]:not(.aus)').length; }; if(!sessionStorage.getItem('da')){ sessionStorage.setItem('da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(e.message)); await p.goto(B+adresse, {waitUntil:'domcontentloaded'}); await p.waitForSelector('#vorschau .pp-blatt', {state:'attached'}); return p; };
  const urk=p=>p.locator('#vorschau [data-teil="urkunden"]').count(), kurz=p=>p.textContent('#pp-einst-kurz');
  const tippen=async(p,d,n)=>{ if(!(await p.locator('#pp-einst').evaluate(e=>e.open))) await p.click('#pp-einst summary'); for(let i=0;i<n;i++) await p.click('[data-kinder="'+d+'"]'); };
  const bis=(p,n)=>p.waitForFunction(n=>document.querySelectorAll('#vorschau [data-teil="urkunden"]').length===n, n, {timeout:4000}).then(()=>true, ()=>false);
  const SCHNELL='&schnell=1&ort=draussen';

  const liste=[
    async()=>{ // Zahl ändern, merken, später Party
      const p=await auf('papier.html?thema=einhorn'+SCHNELL, {'sj.plan.einhorn':plan('einhorn')}), n=await p.locator('#vorschau .pp-blatt').count();
      ok(await urk(p)===10 && /davon 10 Urkunden\./.test(await p.innerText('#pp-kurz')) && /10 Kinder/.test(await kurz(p)), 'Vor dem Drucken steht da, dass 10 Urkunden dabei sind und für wie viele Kinder');
      await tippen(p,-1,4); ok(await p.innerText('#pp-kinder')==='6' && await bis(p,6), 'Viermal „weniger“: 6 Kinder, 6 Urkunden');
      ok(new RegExp('Alles drucken \\('+(n-4)+' Seiten\\)').test(await p.innerText('#pp-alles')) && /davon 6 Urkunden\./.test(await p.innerText('#pp-kurz')) && /6 Kinder/.test(await kurz(p)), 'Seitenzahl am Knopf und im Satz ziehen mit ('+n+' → '+(n-4)+')');
      const l=await p.evaluate(()=>DruckLink.lesen(new URL(DruckLink.adresse(Party.plan('einhorn'),'einhorn')).hash,'einhorn').kinder); ok(l===6, 'Der Link zum Rechner nimmt die 6 mit');
      await p.reload(); await p.waitForSelector('#vorschau .pp-blatt', {state:'attached'}); ok(await urk(p)===6, 'Nach neuem Laden bleibt es bei 6');
      await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name'); ok(/^6$/.test((await p.innerText('[data-z="kinder"][data-d="1"] >> xpath=../b')).trim()), 'Danach eine Party anlegen: beginnt mit 6 Kindern'); await p.context().close(); },
    async()=>{ // Grenzen, und Drucken gleich nach dem Tippen
      const p=await auf('papier.html?thema=piraten'+SCHNELL, {'sj.plan.piraten':plan('piraten',{kinder:4})}); await tippen(p,-1,1);
      ok(await p.innerText('#pp-kinder')==='3' && await p.locator('[data-kinder="-1"]').isDisabled(), 'Unten ist bei 3 Schluss (3 bis 30 Kinder)'); await tippen(p,1,2); await p.click('#pp-alles');
      ok(await p.evaluate(()=>window.__gedruckt)===5, 'Tippen und sofort drucken: gedruckt wird die neue Zahl (5)'); await p.context().close();
      const q=await auf('papier.html?thema=ritter'+SCHNELL, {'sj.plan.ritter':plan('ritter',{kinder:30})}); await q.click('#pp-einst summary'); ok(await q.locator('[data-kinder="1"]').isDisabled() && await urk(q)===30, 'Oben ist bei 30 Schluss'); await q.context().close(); },
    async()=>{ // ohne Route
      const p=await auf('papier.html?thema=dino'); ok(await urk(p)===6 && await p.locator('#pp-kinder-wahl').evaluate(e=>!e.hidden), 'Ohne Route: Vorgabe des Abenteuers, der Zähler ist da'); await tippen(p,1,2); await bis(p,8); await p.reload(); await p.waitForSelector('#vorschau .pp-blatt', {state:'attached'});
      ok(await urk(p)===8, 'Ohne Route merkt sich das Gerät die 8'); await p.context().close(); },
    async()=>{ // mit Party
      const p=await auf('papier.html?thema=einhorn', {'sj.plan.einhorn':plan('einhorn',{weg:undefined}), 'sj.party.einhorn':party()}); ok(await urk(p)===14 && await p.locator('#pp-kinder-wahl').isHidden(), 'Mit Party: so viele wie in der Party (14), kein eigener Zähler'); await p.context().close(); },
    async()=>{ // fremde Route aus dem Link: die eigene bleibt
      const eigen=plan('einhorn',{kinder:9, stand:'eigen'}), p=await auf('papier.html?thema=einhorn'+SCHNELL, {'sj.plan.einhorn':eigen}), h=await p.evaluate(x=>new URL(DruckLink.adresse(x,'einhorn')).hash, plan('einhorn',{kinder:5}));
      await p.goto(B+'impressum.html'); await p.goto(B+'papier.html?thema=einhorn'+SCHNELL+h); await p.waitForSelector('#vorschau .pp-blatt', {state:'attached'}); await tippen(p,1,1); await bis(p,6);
      ok(await urk(p)===6 && await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn')).kinder)===9, 'Route aus einem Link: gedruckt werden deren Kinder, die eigene Route bleibt bei 9'); await p.context().close(); },
    async()=>{ const p=await auf('papier.html?thema=einhorn&teil=karte&ort=draussen', {'sj.plan.einhorn':plan('einhorn')}); ok(await p.locator('#pp-kinder-wahl').isHidden(), 'Nur die Karte drucken: keine Frage nach Kindern'); await p.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
