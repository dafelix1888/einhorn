// Startseite ohne Party (UNICORN-128): das erste Abenteuer kompakt, der nächste Abschnitt beginnt schon auf dem ersten Bildschirm.
const { chromium } = require('playwright');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{ const b=await chromium.launch(), c=await b.newContext({viewport:{width:393,height:852}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror',e=>pf.push(e.message));
  await p.goto('http://localhost:8765/app/'); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForSelector('.buehne');
  ok(/Jetzt spielbar/.test(await p.textContent('.start-k')) && !/erstes Abenteuer/.test(await p.textContent('.start-k')), 'Überschrift „Jetzt spielbar“ ohne „unser erstes Abenteuer“ (UNICORN-203)');
  const k=await p.locator('.buehne').boundingBox();
  ok(k.height<300, 'Karte kompakt ('+Math.round(k.height)+' px hoch)');
  // Seit die Piraten spielbar sind (UNICORN-267), folgt auf die Karte „Auch spielbar“ und erst danach „Bald auf Schatzweg“.
  const auch=await p.locator('.reihe-bald h2', {hasText:'Auch spielbar'}).boundingBox(), bald=await p.locator('.reihe-bald h2', {hasText:'Bald auf Schatzweg'}).boundingBox();
  ok(auch && auch.y<852, '„Auch spielbar“ schon auf dem ersten Bildschirm (y='+Math.round(auch&&auch.y)+')');
  const karten=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.tour && t.id!=='einhorn').length;   // je Karte rund 106 px
  ok(auch && bald && bald.y>auch.y && bald.y-auch.y<140+110*karten, '„Bald auf Schatzweg“ folgt gleich danach (y='+Math.round(bald&&bald.y)+')');
  ok(await p.locator('.buehne a.voll').isVisible() && await p.locator('.buehne .probeknopf').isVisible(), '„Party planen“ und Hörprobe bleiben');
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0); })();
