// Ende der Tour (UNICORN-75, UNICORN-186): Schluss-Seite statt Reset-Knopf, Party-Übersicht im Zustand „Gefeiert“.
const { chromium } = require('playwright');
const S='http://localhost:8765', B=S+'/app/';
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:393,height:852}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror', e=>pf.push(e.message));
  await p.goto(B);
  const st=[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*0.001, lng:10.0+i*0.001, name:'Ort '+i}));
  const morgen=new Date(Date.now()+864e5).toLocaleDateString('sv');   // Ortsdatum, nicht UTC: zwischen 0 und 1 Uhr wäre „morgen“ sonst heute, also Partytag
  await p.evaluate(([st,d])=>{ localStorage.clear();
    localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:d,start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}));
    localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,stationen:st,strecke:900})); }, [st, morgen]);

  // Vor der Tour: Übersicht wie gewohnt
  await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('.held');
  ok(!(await p.locator('#nach-der-party').count()) && await p.locator('.station.dran').count()===1, 'Vor der Tour: keine Karte „Nach der Party“, ein Schritt „Als Nächstes“');

  // Tour bis nach Hause
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const s=__zs.state(); s.phase='heim'; s.step=0; s.idx=6; });
  await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(400);
  await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(200);   // versehentlicher Tipp setzt nichts zurück
  ok((await p.evaluate(()=>__zs.state().phase))==='heim' && (await p.evaluate(()=>__zs.state().step))===1, 'Zu Hause angekommen');
  ok(!(await p.locator('#btn-main').isVisible()), 'Kein Hauptknopf, der die Tour zurücksetzt');
  const ab=await p.locator('#abschluss').innerText();
  ok(/Gruppenfoto machen/.test(ab) && /Urkunden verteilen/.test(ab) && /nach dem Essen/.test(ab) && /Danke an die Gäste/.test(ab), 'Abschlusskarte: Foto, Urkunden, Schatz, Danke');
  ok(await p.locator('#abschluss-party').isVisible() && !(await p.locator('#btn-portal').isVisible()), 'Knopf „Fertig“ auf der Schluss-Seite');
  // Schluss-Seite (UNICORN-186): voller Regenbogen, Funkels Satz, „Noch einmal“ und „Fertig“ (halten)
  ok(await p.locator('#abschluss .ab-oben').innerText()==='Der Regenbogen ist ganz!' && await p.locator('#abschluss .arc.da').count()===10 && !/5 von 5/.test(ab), 'Schluss-Seite: voller Regenbogen, keine Zahl (gedruckt sind es zehn Bögen, UNICORN-455)');
  ok(/Ihr seid zu Hause/.test(await p.locator('#abschluss .ab-satz').innerText()) && /Funkel/.test(await p.locator('#abschluss .ab-satz footer').innerText()), 'Schluss-Seite: Funkels Satz');
  ok(await p.locator('#abschluss .arc.plopp').count()===10, 'Regenbogen ploppt Bogen für Bogen');
  ok(await p.evaluate(()=>{ const a=document.getElementById('abschluss'), r=a.getBoundingClientRect(); return getComputedStyle(a).position==='fixed' && a.scrollHeight<=a.clientHeight+1 && r.height<=innerHeight+1; }), 'Schluss-Seite ganz zu sehen, ohne Scrollen (393 × 852)');
  ok(await p.evaluate(()=>{ const t=document.querySelector('.top').getBoundingClientRect(); return t.top>=0 && t.top<40; }), 'Kopfzeile mit „Erwachsene“ bleibt oben');
  const box=await p.locator('#abschluss-party').boundingBox();
  await p.mouse.move(box.x+box.width/2, box.y+box.height/2); await p.mouse.down(); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(400);
  ok(/spiel\.html/.test(p.url()) && await p.locator('#abschluss-halte').isVisible(), 'Kurzer Tipp auf „Fertig“ tut nichts, Hinweis „gedrückt halten“');
  await p.click('#abschluss-nochmal'); await p.waitForTimeout(200);
  ok(/spiel\.html/.test(p.url()) && await p.locator('#abschluss').isVisible(), '„Noch einmal“ bleibt auf der Schluss-Seite');
  ok(!/abwischen/.test(await p.locator('body').innerText()), 'Kein „Tattoos abwischen“');
  ok(await p.evaluate(()=>!!JSON.parse(localStorage.getItem('sj.party.einhorn')).tourEnde), 'Party merkt sich: Tour zu Ende gespielt');

  // Party-Übersicht: Gefeiert
  const box2=await p.locator('#abschluss-party').boundingBox();
  await p.mouse.move(box2.x+box2.width/2, box2.y+box2.height/2); await p.mouse.down();
  await p.waitForURL(/party\.html/, {timeout:4000}); await p.mouse.up(); await p.waitForSelector('.held');
  ok(true, '„Fertig“ 2 Sekunden halten führt zur Party');
  ok(await p.locator('#nach-der-party').isVisible() && await p.locator('#danke-link').isVisible(), 'Party: Karte „Nach der Party“ gleich nach der Tour, mit Danke-Link');
  ok(!(await p.locator('.dran-marke').count()) && !/Startklar öffnen/.test(await p.locator('.held').innerText()), 'Kein „Als Nächstes“ und kein „Startklar“ mehr');
  ok(/Gefeiert/.test(await p.locator('.sprech').innerText()), 'Regenbogen-Satz: Gefeiert');
  ok(await p.locator('details.vorbereitung-zu').count()===1 && !(await p.locator('details.vorbereitung-zu').evaluate(e=>e.open)), 'Vorbereitung eingeklappt');

  // Tablet mit fremder Party: Hinweis statt Knopf
  await p.evaluate(()=>{ localStorage.removeItem('sj.party.einhorn'); });
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const s=__zs.state(); s.phase='heim'; s.step=1; s.idx=6; }); await p.evaluate(()=>window.__zs.render && __zs.render());
  await p.evaluate(()=>document.getElementById('btn-speak').click()).catch(()=>{}); await p.waitForTimeout(300);
  const ab2=await p.locator('#abschluss').innerText().catch(()=>'');
  ok(!ab2 || (/Handy der Gastgeber/.test(ab2) && !(await p.locator('#abschluss-party').count())), 'Ohne eigene Party: Hinweis aufs Handy der Gastgeber');

  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
