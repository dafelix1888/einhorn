// Wichtel Bommi (UNICORN-145): „Alles herunterladen“. Lade-Liste vollständig und unter 100 MB, dateien.json aktuell,
// im Browser (Handy) laden, dann ohne Netz Geschichte 1 mit Video und Bildergeschichte abspielen.
const fs=require('fs'), path=require('path');
const APP=path.join(__dirname,'..','app');
const WK=require('../app/wichtel-kern.js'), WL=require('../app/wichtel-laden.js');
const D=JSON.parse(fs.readFileSync(path.join(APP,'themen','wichtel','dateien.json'),'utf8'));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// Lade-Liste
const alle=WL.liste([1,2,3,4,5,6,7,8], WK, D), urls=alle.map(x=>x.u);
for(let nr=1; nr<=8; nr++){
  const m=WK.medien(nr), soll=[m.video].concat(...m.bilder.map(b=>[b.bild,b.ton]));
  ok(soll.every(u=>urls.includes(u)), 'Nr. '+nr+': Video, 5 Bilder und 5 Töne stehen in der Lade-Liste');
}
ok(['themen/wichtel/geschichten.json','themen/wichtel/druckvorlagen.pdf','wichtel-kind.html','themen/wichtel/einstieg.jpg'].every(u=>urls.includes(u)), 'Texte, Druckvorlagen, Kinder-Ansicht und Ersatzbild in der Lade-Liste');
ok(alle.every(x=>fs.existsSync(path.join(APP,x.u))), 'Jede Datei der Lade-Liste liegt im Repo');
const klein=WL.liste([1,2,8], WK, D).map(x=>x.u);
ok(!klein.some(u=>/\/g[3-7]\//.test(u)) && klein.includes('themen/wichtel/g8/g8-video.mp4'), 'Paket Klein lädt nur 1, 2 und 8');
// Jedes Skript, das die beiden Wichtel-Seiten laden, muss mit auf das Gerät
for(const s of ['wichtel.html','wichtel-kind.html']){
  const src=[...fs.readFileSync(path.join(APP,s),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(u=>!/^https?:/.test(u));
  ok(src.every(u=>urls.includes(u)), s+': alle eigenen Skripte in der Lade-Liste ('+src.filter(u=>!urls.includes(u)).join(', ')+')');
}
// dateien.json passt zu den Dateien
ok(fs.readFileSync(path.join(APP,'themen','wichtel','dateien.json'),'utf8')===require('../stimmen/wichtel-dateien.cjs').erzeugen(), 'dateien.json ist aktuell (sonst: node stimmen/wichtel-dateien.cjs)');
ok(alle.filter(x=>!x.seite).every(x=>x.b>0 && x.h), 'Jedes Bild, jeder Ton, jedes Video hat Größe und Stand');
const mb=WL.summe(alle)/1e6;
ok(mb<100, 'Alle 8 Geschichten zusammen unter 100 MB ('+mb.toFixed(1)+' MB)');
ok(alle.filter(x=>/\.mp4$/.test(x.u)).every(x=>x.b<10e6), 'Jedes Video unter 10 MB');
const sw=fs.readFileSync(path.join(APP,'sw.js'),'utf8');
ok(/function teil\(/.test(sw) && /caches\.match\(req/.test(sw), 'Service Worker liefert Stücke aus dem Speicher und sucht in allen Speichern');

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:393,height:852}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(()=>{ if(!localStorage.getItem('sj.wichtel')) localStorage.setItem('sj.wichtel', JSON.stringify({schritt:5, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); });
  const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(B+'/app/wichtel.html');
  await p.waitForSelector('#laden-knopf:not([hidden])', {timeout:15000});
  const vorher=await p.locator('#laden-text').innerText(), knopf=await p.locator('#laden-knopf').innerText();
  ok(/Zusammen \d+ MB/.test(vorher) && /Alles herunterladen \(\d+ MB\)/.test(knopf), 'Vor dem Laden: Größe steht da ('+knopf+')');
  ok((await p.locator('#laden-netz').innerText()).includes('WLAN'), 'Hinweis auf WLAN');
  await p.click('#laden-knopf');
  await p.waitForFunction(()=>/Alles ist auf diesem Gerät/.test(document.getElementById('laden-text').textContent), null, {timeout:120000});
  ok(await p.locator('#laden-knopf').isHidden(), 'Nach dem Laden: „Alles ist auf diesem Gerät“, kein Knopf mehr');
  const im=await p.evaluate(async()=>{ const c=await caches.open('wichtel-dateien'); return (await c.keys()).map(r=>new URL(r.url).pathname); });
  ok(['/app/themen/wichtel/muster/g1-video.mp4','/app/themen/wichtel/g2/g2-bild5.mp3','/app/themen/wichtel/g8/g8-video.mp4','/app/themen/wichtel/druckvorlagen.pdf'].every(u=>im.includes(u)) && !im.some(u=>/\/g[3-7]\//.test(u)), 'Im Speicher: Geschichten 1, 2, 8 und Druckvorlagen ('+im.length+' Dateien)');
  await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'wichtel-laden.png'), fullPage:true}).catch(()=>{});

  // Ohne Netz
  await c.setOffline(true);
  const k=await c.newPage(); k.on('pageerror', e=>errs.push(e.message));
  await k.goto(B+'/app/wichtel-kind.html?nr=1');
  const video=await k.waitForFunction(()=>{ const v=document.querySelector('video'); return v && v.readyState>=2 && v.videoWidth>0; }, null, {timeout:20000}).then(()=>true, ()=>false);
  ok(video, 'Ohne Netz: Video von Geschichte 1 lädt');
  const stueck=await k.evaluate(async()=>{ const r=await fetch('themen/wichtel/muster/g1-video.mp4',{headers:{Range:'bytes=100-199'}}); return [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('content-range')]; });
  ok(stueck[0]===206 && stueck[1]===100 && /^bytes 100-199\//.test(stueck[2]), 'Ohne Netz: Video kommt auch stückweise (für Safari) '+stueck.join(' '));
  const bild=await k.evaluate(async()=>{ const i=new Image(); i.src='themen/wichtel/muster/g1-bild3.jpg'; await i.decode().catch(()=>{}); const a=new Audio('themen/wichtel/muster/g1-bild3.mp3'); const t=await new Promise(ok=>{ a.oncanplay=()=>ok(true); a.onerror=()=>ok(false); setTimeout(()=>ok(false),8000); a.load(); }); return [i.naturalWidth, t]; });
  ok(bild[0]>0 && bild[1], 'Ohne Netz: Bild und Ton der Bildergeschichte laden');
  // Das Buch (UNICORN-180) läuft ohne Netz bis zur Schluss-Seite (buch.js und buch.css liegen im Speicher)
  await k.goto(B+'/app/wichtel-kind.html?nr=1&ab=bilder'); await k.waitForSelector('#s-bilder:not([hidden])', {timeout:15000}).catch(()=>{});
  const buchDa=await k.evaluate(()=>!!window.Buch && getComputedStyle(document.getElementById('s-bilder')).position==='fixed');
  for(let i=0;i<5;i++){ await k.click('#weiter').catch(()=>{}); await k.waitForTimeout(150); }
  await k.waitForSelector('#ende:not([hidden])', {timeout:5000}).catch(()=>{});
  ok(buchDa && await k.locator('#ende').isVisible() && await k.evaluate(()=>{ const i=new Image(); i.src='themen/wichtel/muster/g1-bild5.jpg'; return i.decode().then(()=>i.naturalWidth>0, ()=>false); }), 'Ohne Netz: Buch mit Stil, Blättern und Schluss-Seite');
  const neu=await c.newPage(); await neu.goto(B+'/app/wichtel.html'); await neu.waitForSelector('#vorb li', {timeout:15000}).catch(()=>{});
  ok(await neu.locator('#vorb li').count()===3, 'Ohne Netz: Eltern-Ansicht öffnet mit den 3 Geschichten');
  await c.setOffline(false);
  ok(errs.length===0, 'keine JS-Fehler '+errs.slice(0,2).join(' | '));
  await b.close(); ende();
})();
function ende(){ console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0); }
