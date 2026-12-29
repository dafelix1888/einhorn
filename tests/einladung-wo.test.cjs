// Einladung: Wo ist die Party? (UNICORN-512, UNICORN-513, Felix 29. Dezember)
//   1. „Wo“ steht über die ganze Breite. Vorher brach die Adresse in der schmalen Spalte mitten im Wort um („Musterstra“, „ße 12“).
//   2. Ein Tipp auf eine Adresse öffnet die Karten-App des Geräts. „bei uns zu Hause“ ist kein Link.
//   3. Beim Einladen ist das Feld „Treffpunkt“ so breit, dass die eigene Adresse ganz zu lesen ist.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const tag=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const link=w=>'einladung.html?e='+Buffer.from(JSON.stringify({t:'piraten', n:'Mia', a:6, d:tag(12), s:'15:00', w, b:'17:30', o:'draussen', r:tag(5), tel:'', h:''})).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1', ANDROID='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', RECHNER='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, o)=>{ o=o||{}; const c=await b.newContext({viewport:{width:o.breit||390, height:844}, userAgent:o.ua||RECHNER}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, o.daten||{}); c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(e.message)); await p.goto(B+adresse); return p; };
  // Zeilen, in denen ein Wort mitten durchbricht: jedes Wort muss auf einer Zeile stehen
  const heil=p=>p.evaluate(()=>{ const t=document.querySelector('.wo b, .kacheln div:nth-child(2) b').firstChild, w=t.data.split(/(\s+)/); let i=0; return w.every(x=>{ const r=document.createRange(); r.setStart(t,i); r.setEnd(t,i+x.length); i+=x.length; return !x.trim() || new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size===1; }); });
  const lage=p=>p.evaluate(()=>{ const w=document.getElementById('wo'), k=document.querySelector('.kacheln').getBoundingClientRect(), r=w && w.getBoundingClientRect(); return w ? {breit:Math.abs(r.width-k.width)<1, hoch:r.height, tag:w.tagName, href:w.getAttribute('href'), raus:document.documentElement.scrollWidth>innerWidth, text:w.innerText.replace(/\s+/g,' ')} : null; });
  const ORT='Musterstraße 12, 12345 Musterstadt';
  const liste=[
    ...[320,390,820].map(w=>async()=>{ const p=await auf(link(ORT), {breit:w}); await p.waitForSelector('.kacheln'); const l=await lage(p); ok(l && l.breit && !l.raus && await heil(p), w+' px: „Wo“ über die ganze Breite, kein Wort ist zerbrochen'); await p.context().close(); }),
    async()=>{ const p=await auf(link('Donaudampfschifffahrtsgesellschaftsweg 123a, 12345 Musterstadt'), {breit:320}); await p.waitForSelector('.kacheln'); ok(!(await lage(p)).raus, '320 px, sehr langer Straßenname: nichts ragt heraus'); await p.context().close(); },
    ...[['iPhone',IPHONE,'https://maps.apple.com/?q='],['Android',ANDROID,'geo:0,0?q='],['Rechner',RECHNER,'https://www.openstreetmap.org/search?query=']].map(([n,ua,anfang])=>async()=>{
      const p=await auf(link(ORT), {ua}); await p.waitForSelector('#wo'); const l=await lage(p); ok(l.tag==='A' && l.href===anfang+encodeURIComponent(ORT) && l.hoch>=44 && /Auf der Karte ansehen/.test(l.text), n+': Tipp auf die Adresse öffnet '+anfang.replace(/^https:\/\//,'').split(/[/:?]/)[0]); await p.context().close(); }),
    async()=>{ const p=await auf(link('bei uns zu Hause')); await p.waitForSelector('#wo'); const l=await lage(p); ok(l.tag==='DIV' && l.breit && !/Karte/.test(l.text), '„bei uns zu Hause“: steht da, ist aber kein Link'); await p.context().close(); },
    async()=>{ const p=await auf(link('')); await p.waitForSelector('.kacheln'); ok(await p.locator('#wo').count()===0 && await p.locator('.kacheln > *').count()===2, 'Kein Treffpunkt im Link: kein leeres Feld'); await p.context().close(); },
    async()=>{ const p=await auf(link('<img src=x onerror=alert(1)> 5"')); await p.waitForSelector('#wo'); ok(await p.locator('#wo img').count()===0 && /%3Cimg/.test((await lage(p)).href), 'Text von außen bleibt Text, auch im Link'); await p.context().close(); },
    async()=>{ // 3. Treffpunkt beim Einladen
      const pl={format:1, thema:'einhorn', variante:'a', kinder:7, adresse:'Musterstraße 12, 12345 Musterstadt', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:'Ort '+i}))};
      const pa={format:1, thema:'einhorn', kind:{name:'Mia', alter:6}, datum:tag(9), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}};
      const p=await auf('party.html?thema=einhorn#einladung', {daten:{'sj.plan.einhorn':pl, 'sj.party.einhorn':pa}}); await p.waitForSelector('#ein-treff'); const r=await p.evaluate(()=>{ const e=document.getElementById('ein-treff'); return {ganz:e.scrollWidth<=e.clientWidth+1, text:e.value, ab:document.getElementById('ein-abholen').getBoundingClientRect().top>e.getBoundingClientRect().bottom}; });
      ok(r.ganz && r.text===pl.adresse && r.ab, 'Einladen am Handy: Im Feld „Treffpunkt“ ist die eigene Adresse ganz zu lesen'); await p.fill('#ein-treff','Spielplatz am Musterweg 3'); await p.locator('#ein-treff').blur(); await p.waitForTimeout(150);
      ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')).treffpunkt)==='Spielplatz am Musterweg 3', 'Ändern und Speichern geht wie bisher'); await p.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(/Auf der Karte ansehen/.test(fs.readFileSync(path.join(__dirname,'../app/datenschutz.html'),'utf8')), 'Der Datenschutz nennt den Weg zur Karten-App');
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
