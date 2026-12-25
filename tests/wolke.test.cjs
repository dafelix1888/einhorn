// Wolke ohne Ausdruck (UNICORN-41): nichts mehr zu drucken, die Wolke schläft nur im Spiegel.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=n=>fs.readFileSync(path.join(__dirname,'..','app',n),'utf8');
const PARTY={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};

(async()=>{
  ok(!/\bA3\b|Wolke/.test(lies('druck.html')), 'Druckseite: keine Wolke, kein A3 im Quelltext');
  // UNICORN-434, Auftrag Felix: Die gedruckte Schatzkarte gibt es in A3 (auch als zwei Blätter A4). Sonst bleibt es dabei: Nichts, was man braucht, verlangt A3.
  ok(!/\bA3\b/.test((lies('party.html')+lies('party.js')).replace(/druckkarte\)?\+' in A3/g,'')), 'Einrichtung und Checkliste: kein A3 außer bei der Schatzkarte zum Aufhängen');
  const tour=JSON.parse(lies('themen/einhorn/tour.json'));
  ok(!/\bA3\b|Wolken-Ausdruck/.test(JSON.stringify(tour)), 'Tour-Datei: kein Wolken-Ausdruck in den Listen');

  // UNICORN-41, Entscheidung B: Auch mit „Hinweise am Weg“ schleichen alle zur Wolke, vorhandene Sätze der Standard-Fassung
  const E=tour.erzaehler;
  ok(!/Bettlaken/.test(JSON.stringify(tour)), 'Tour-Datei: kein Bettlaken mehr (Sätze, Hinweise, Listen)');
  ok(!E.kaka['5']['1'].b && !(E.kern['5'] && E.kern['5']['1'] && E.kern['5']['1'].b) && !(E.also['5.1'] && E.also['5.1'].b), 'Erzähler an Station 6: keine eigene Fassung für „Hinweise am Weg“, es gilt „zur Wolke“');
  ok(!(tour.varianten.b.st && tour.varianten.b.st['5']), 'Hinweise am Weg: Station 6 wie draußen ohne Extra');
  ok(!(tour.vorbereitung.noetig.concat(tour.vorbereitung.extras).some(x=>/Laken/.test(x.x) && !(x.nur||[]).length)), 'Laken ist nirgends Pflicht');

  const b=await chromium.launch(), p=await b.newPage({viewport:{width:820,height:1180}});
  const fehlerSeite=[]; p.on('pageerror',e=>fehlerSeite.push(e.message));
  await p.goto(B+'party.html?thema=einhorn');
  await p.evaluate(x=>localStorage.setItem('sj.party.einhorn', JSON.stringify(x)), PARTY);
  await p.goto(B+'druck.html?thema=einhorn'); await p.waitForSelector('#auswahl label');
  ok(await p.locator('#auswahl label').count()===2 && !/Wolke/.test(await p.locator('body').innerText()), 'Druckseite zeigt nur Einladungen und Urkunden');

  for(const v of ['a','b','c']){
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.__zs);
    await p.evaluate(v=>{ const s=__zs.state(); s.variante=v; s.phase='scene'; s.idx=5; s.step=0; localStorage.setItem('sj.einhorn.v1', JSON.stringify(s)); }, v);
    await p.reload(); await p.waitForFunction(()=>window.__zs && document.querySelector('#mirror-pic .pic'));
    ok(await p.locator('#mirror-pic svg.deko-wolke').count()===1 && await p.locator('#mirror-pic .pic').count()===1, 'Variante '+v+': Am Wolkenberg schläft die Wolke im Spiegel');
  }
  await p.evaluate(()=>{ const s=__zs.state(); s.idx=4; s.step=0; localStorage.setItem('sj.einhorn.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForFunction(()=>window.__zs);
  ok(await p.locator('#mirror-pic svg.deko-wolke').count()===0, 'Andere Station: keine Wolke');
  ok(!fehlerSeite.length, 'Keine Fehler auf den Seiten'+(fehlerSeite.length?': '+fehlerSeite[0]:''));
  await b.close();
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
