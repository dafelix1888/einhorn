// Wichtel Bommi (UNICORN-143): Kinder-Ansicht. Erst das Video, dann die Bildergeschichte mit „Bommi liest vor“.
// Am Handy und am Tablet, einmal mit Video und einmal ohne (dann startet sie direkt mit den Bildern).
// Seit UNICORN-180/186 ist die Bildergeschichte ein Buch: Text wechselt mit dem Bild (also kurz warten), nach Bild 5 kommt die Schluss-Seite.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const sichtbar=(p,id)=>p.evaluate(i=>!document.getElementById(i).hidden, id);
const namen=p=>p.evaluate(()=>window.wichtelMessung.map(e=>e.name+':'+(e.props.format||'')));
const textIst=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('text').textContent), re.source, {timeout:5000}).then(()=>true, ()=>false);

(async()=>{
  const b=await chromium.launch();
  for(const [name, vp] of [['Handy',{width:393,height:852}],['Tablet',{width:820,height:1180}]]){
    // ---- mit Video ----
    let c=await b.newContext({viewport:vp, hasTouch:true});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    let p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html?nr=1');
    await p.waitForSelector('#start:not([hidden])', {timeout:10000});
    ok(await sichtbar(p,'s-video') && !(await sichtbar(p,'s-bilder')), name+': zuerst das Video, keine Bilder');
    ok(await p.locator('a:visible, nav:visible, ul:visible').count()===0, name+': kein Menü, keine Liste');
    const vb=await p.locator('#video').boundingBox();
    ok(vb.height<=vp.height+1 && vb.width<=vp.width+1, name+': Video passt auf den Bildschirm');
    ok(Math.abs((vb.x+vb.width/2)-vp.width/2)<2, name+': Video steht mittig');
    ok(await p.evaluate(()=>getComputedStyle(document.getElementById('video')).objectFit)==='contain', name+': Video wird nicht verzerrt');
    await p.evaluate(()=>{ document.getElementById('video').muted=true; });
    await p.click('#start');
    await p.waitForFunction(()=>!document.getElementById('video').paused, null, {timeout:8000});
    ok(await p.locator('#start').isHidden(), name+': Start-Knopf verschwindet beim Abspielen');
    await p.evaluate(()=>{ const v=document.getElementById('video'); v.pause(); v.dispatchEvent(new Event('ended')); });   // der Test-Server kann nicht vorspulen
    await p.waitForFunction(()=>!document.getElementById('s-bilder').hidden, null, {timeout:10000});
    await p.waitForFunction(()=>document.getElementById('s-video').hidden, null, {timeout:3000}).catch(()=>{});   // Video schrumpft auf Seite 1 (UNICORN-185)
    ok(!(await sichtbar(p,'s-video')), name+': nach dem Video kommt die Bildergeschichte');
    ok(/Mitten in der Nacht/.test(await p.locator('#text').innerText()), name+': Bild 1 mit Text aus geschichten.json');
    ok(await p.locator('#zurueck').isDisabled(), name+': am Anfang kein Zurück');
    const fs=parseFloat(await p.evaluate(()=>getComputedStyle(document.getElementById('text')).fontSize));
    ok(fs>=22, name+': große Schrift zum Vorlesen ('+fs+' px)');
    // Pfeile (UNICORN-209): 44 px, halbdurchsichtig, Mitte auf der Kante der Seite, nie über den Bildschirmrand
    const pw=await p.locator('#weiter').boundingBox(), pz=await p.locator('#zurueck').boundingBox(), rb=await p.locator('#bild').boundingBox();
    ok(pw.width<=44.5 && pw.height<=44.5 && pz.width<=44.5, name+': Pfeile höchstens 44 px ('+Math.round(pw.width)+' px)');
    ok(pz.x>=0 && pw.x+pw.width<=vp.width, name+': Pfeile ragen nicht über den Bildschirm');
    ok(pw.x+pw.width/2>=rb.x+rb.width-4 && pz.x+pz.width/2<=rb.x+4, name+': Pfeile sitzen auf der Kante, höchstens halb im Bild');
    ok(/rgba\(0, 0, 0, 0\.28\)/.test(await p.evaluate(()=>getComputedStyle(document.getElementById('weiter')).backgroundColor)), name+': Pfeil halbdurchsichtig dunkel');
    await p.click('#weiter');
    ok(await textIst(p, /Drinnen war alles riesig/), name+': Pfeil blättert weiter');
    await p.waitForTimeout(700);
    // Wischen nach rechts = zurück (die Seite folgt dem Finger, UNICORN-180)
    await p.evaluate(()=>{ const r=document.getElementById('rahmen'), y=innerHeight*.55, e=(t,x)=>r.dispatchEvent(new PointerEvent(t,{pointerId:7, pointerType:'touch', isPrimary:true, clientX:x, clientY:y, bubbles:true, cancelable:true, button:0}));
      e('pointerdown',100); e('pointermove',130); e('pointermove',200); e('pointermove',300); e('pointerup',300); });
    ok(await textIst(p, /Mitten in der Nacht/), name+': Wischen blättert zurück');
    await p.waitForTimeout(700);
    // Bommi liest vor: spielt den Ton und blättert am Ende selbst weiter
    await p.click('#vorlesen');
    ok(await p.locator('#vorlesen').getAttribute('aria-pressed')==='true', name+': Vorlesen ist an');
    await p.waitForFunction(()=>!window.wichtelTon.paused && /g1-bild1\.mp3$/.test(window.wichtelTon.src), null, {timeout:8000}).catch(()=>{});
    ok(await p.evaluate(()=>!window.wichtelTon.paused), name+': Ton zu Bild 1 läuft');
    await p.evaluate(()=>{ const t=window.wichtelTon; t.pause(); t.dispatchEvent(new Event('ended')); });
    await p.waitForFunction(()=>/Drinnen war alles riesig/.test(document.getElementById('text').textContent), null, {timeout:60000}).catch(()=>{});
    ok(/Drinnen war alles riesig/.test(await p.locator('#text').innerText()), name+': nach dem Ton blättert Bommi selbst weiter');
    await p.click('#vorlesen');
    ok(await p.locator('#vorlesen').getAttribute('aria-pressed')==='false', name+': Vorlesen lässt sich ausschalten');
    for(let i=0;i<5;i++) await p.click('#weiter').catch(()=>{});
    await p.waitForFunction(()=>!document.getElementById('ende').hidden, null, {timeout:5000}).catch(()=>{});
    ok(await p.locator('#weiter').isDisabled() && await sichtbar(p,'ende'), name+': nach Bild 5 die Schluss-Seite mit Bommel und Mitmach-Aufgabe');
    ok((await p.locator('#mitmachen').innerText()).includes('Schild für meine Tür'), name+': Mitmach-Aufgabe steht da');
    ok((await p.locator('#satz').innerText())==='Wo ein Bommel liegt, war ich da.', name+': fester Schluss-Satz');
    ok(JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.wichtel.gespielt'))))==='[1]', name+': Geschichte 1 gilt als gespielt');
    const n=await namen(p);
    ok(['wichtel_story_started:video','wichtel_story_completed:video','wichtel_story_started:bilder','wichtel_story_completed:bilder','wichtel_read_aloud:'].every(x=>n.filter(y=>y===x).length===1), name+': Messpunkte je einmal, Video und Bilder getrennt ('+n.join(', ')+')');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), name+': nichts ragt seitlich heraus');
    await p.screenshot({path:require('path').join(process.env.BILDER||require('os').tmpdir(),'wichtel-kind-'+name.toLowerCase()+'.png')}).catch(()=>{});
    // Erwachsene: kurz tippen bleibt in der Geschichte und sagt, wie es geht (UNICORN-209); 2 Sekunden halten führt zurück
    ok(await p.locator('#erw-hinweis').isHidden(), name+': Hinweis an „Erwachsene“ erst nach dem Tippen');
    await p.click('#erw'); await p.waitForTimeout(300);
    ok(/wichtel-kind\.html/.test(p.url()), name+': kurzes Tippen auf „Erwachsene“ bleibt in der Geschichte');
    ok(await p.locator('#erw-hinweis').isVisible() && (await p.locator('#erw-hinweis').innerText())==='Für Erwachsene: 2 Sekunden gedrückt halten', name+': kurzer Tipp zeigt „Für Erwachsene: 2 Sekunden gedrückt halten“');
    const hb=await p.locator('#erw-hinweis').boundingBox(), eb0=await p.locator('#erw').boundingBox();
    ok(hb.y>=eb0.y+eb0.height && hb.x>=0 && hb.x+hb.width<=vp.width, name+': Hinweis steht unter dem Knopf und passt auf den Bildschirm');
    await p.waitForTimeout(2600);
    ok(await p.locator('#erw-hinweis').isHidden(), name+': Hinweis verschwindet nach 2,5 Sekunden');
    const eb=await p.locator('#erw').boundingBox();
    await p.mouse.move(eb.x+eb.width/2, eb.y+eb.height/2); await p.mouse.down();
    await p.waitForURL(/app\/wichtel\.html/, {timeout:5000}).catch(()=>{}); await p.mouse.up();
    ok(/app\/wichtel\.html/.test(p.url()), name+': 2 Sekunden halten führt zu den Eltern');
    ok(errs.length===0, name+': keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();

    // ---- ohne Video ----
    c=await b.newContext({viewport:vp});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.route(/g1-video\.mp4/, r=>r.fulfill({status:404, body:''}));
    p=await c.newPage(); errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html?nr=1');
    await p.waitForFunction(()=>!document.getElementById('s-bilder').hidden, null, {timeout:8000}).catch(()=>{});
    ok(await sichtbar(p,'s-bilder') && !(await sichtbar(p,'s-video')), name+' ohne Video: startet direkt mit der Bildergeschichte');
    ok(/Mitten in der Nacht/.test(await p.locator('#text').innerText()), name+' ohne Video: Bild 1 ist da');
    ok(!(await namen(p)).some(x=>/:video$/.test(x)), name+' ohne Video: kein Video-Messpunkt');
    ok(errs.length===0, name+' ohne Video: keine JS-Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  // Hilfsdatei fehlt (PBIM-42): statt ewig „Laden“ die Fehler-Seite mit „Noch einmal versuchen“, kein unbehandelter Fehler.
  for(const q of ['', '?nr=1']){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.route(/wichtel-kern\.js/, r=>r.fulfill({status:404, body:''}));
    const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/wichtel-kind.html'+q);
    const da=await p.waitForFunction(()=>!document.getElementById('s-fehler').hidden, null, {timeout:8000}).then(()=>true, ()=>false);
    ok(da && await p.locator('#s-laden').isHidden(), 'Ohne wichtel-kern.js'+(q?' mit '+q:'')+': Fehler-Seite statt „Laden“');
    ok(await p.locator('#nochmal').isVisible(), 'Ohne wichtel-kern.js'+(q?' mit '+q:'')+': Knopf „Noch einmal versuchen“');
    ok(errs.length===0, 'Ohne wichtel-kern.js'+(q?' mit '+q:'')+': kein unbehandelter Fehler '+errs.slice(0,2).join(' | '));
    await c.close();
  }

  // Heute dran: ohne ?nr= nimmt die Ansicht die letzte Geschichte im Zeitplan, deren Tag erreicht ist.
  const WK=require('../app/wichtel-kern.js');
  const z=[{nr:1,datum:'2026-12-01'},{nr:2,datum:'2026-12-04'},{nr:8,datum:'2026-12-24'}];
  ok(WK.heutige(z,'2026-12-05',null)===2, 'Zeitplan: am 5.12. ist Geschichte 2 dran');
  ok(WK.heutige(z,'2026-11-28',null)===1, 'Zeitplan: vor dem Start ist Geschichte 1 dran');
  ok(WK.heutige(z,'2026-12-05','8')===8, 'Zeitplan: ?nr= gewinnt');
  ok(WK.heutige(null,'2026-12-05',null)===1, 'Ohne Zeitplan: Geschichte 1');
  ok(WK.medien(1).video==='themen/wichtel/muster/g1-video.mp4' && WK.medien(3).bilder[4].ton==='themen/wichtel/g3/g3-bild5.mp3', 'Dateien je Geschichte');

  // Nirgends verlinkt, bis UNICORN-146 den Bereich öffnet
  const fsm=require('fs'), path=require('path'), html=fsm.readFileSync(path.join(__dirname,'..','app','wichtel-kind.html'),'utf8');
  ok(/name="robots" content="noindex/.test(html), 'Kinder-Ansicht ist für Suchmaschinen gesperrt');

  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
