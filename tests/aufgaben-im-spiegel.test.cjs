// Aufgaben im Spiegel (UNICORN-274, Teil C von UNICORN-270): Bausteine der Engine für die Fassung „digital“.
// Geprüft an der Einhorn-Tour im Entwurf (Schalter im Test an, live aus): Spur merken und tippen ohne Malen;
// Bogen fangen ohne Kamera (Knopf „Gefunden“ sofort) und mit Kamera ohne Treffer (Knopf kommt von selbst, niemand
// bleibt hängen); der Farbton wird im Zauberkreis erkannt; die Figur taucht im Finale von selbst auf; der graue Bau
// wird am Schluss bunt getippt; das Zeichen leuchtet beim Ankommen. Teil 2: Spuren auf dem Weg, Bögen fliegen ein,
// die letzten Bögen werden angetippt. Ohne Material-Variante bleibt alles wie bisher.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/einhorn/tour.json'),'utf8'));
const S=tour.stationen, D=tour.material.digital;

// 1. Form: Bausteine stehen nur in der Fassung „digital“, der Schalter ist aus
ok(tour.material.an!==true, 'Schalter ist aus: live gilt die heutige Fassung');
ok(S[1].digital.fangen.farbe==='rot' && S[5].digital.fangen.farbe==='gruen' && !S[1].fangen && !S[5].fangen, 'Bogen fangen: Station 2 rot, Station 6 grün, nur in „digital“');
ok(S[6].digital.steps[1].finden.pic==='fuchs' && !S[6].steps.some(x=>x.finden), 'Figur finden: Finale, Schritt 2, nur in „digital“');
ok(D.spiel.bunt && D.spiel.bunt.pic==='bau' && D.spiel.bunt.teile===7 && !(tour.spiel||{}).bunt, 'Bunt tippen: Schluss, 7 Teile, nur in „digital“');
ok(S[0].digital.zeichen===true && !S[0].zeichen, 'Zeichen im Spiegel: Station 1, nur in „digital“');
ok(Array.isArray(S[1].digital.spuren) && !S[1].spuren && S[3].digital.fliegen===true && !S[3].fliegen && S[6].digital.steps[2].tippen.farben.length===2 && !S[6].steps.some(x=>x.tippen), 'Teil 2: Spuren (Weg zu Station 2), Fliegen (Station 4), Antippen (Finale), nur in „digital“');
ok(D.spiel.urkunde && D.spiel.urkunde.text && D.spiel.urkunde.fuer.length<=17 && !(tour.spiel||{}).urkunde && /Urkunde/.test(D.spiel.endeTun), 'Teil 3: Urkunde im Spiegel am Schluss, nur in „digital“, kurze Zeile „'+((D.spiel.urkunde||{}).fuer||'')+'“');

(async()=>{
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}), pf=[];
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  async function spiel(party, zustand, opt){
    opt=opt||{};
    const c=await b.newContext({viewport:{width:393,height:852}, permissions:opt.kamera?['camera']:[]});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    if(!opt.aus) await c.route(/themen\/einhorn\/tour\.json/, r=>{ const t=JSON.parse(JSON.stringify(tour)); t.material.an=true; r.fulfill({contentType:'application/json', body:JSON.stringify(t)}); });
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([party, zustand, punkte, speicher])=>{
      localStorage.clear();
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:zustand.variante||'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      if(party) localStorage.setItem('sj.party.einhorn', JSON.stringify(Object.assign({thema:'einhorn', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00'}, party)));
      localStorage.setItem(speicher+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zustand)));
    }, [party, zustand, PUNKTE, tour.speicher]);
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1200);
    return p;
  }
  const knopf=p=>p.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
  const tipp=async p=>{ await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(250); };
  const st=p=>p.evaluate(()=>{ const state=__zs.state(); return {idx:state.idx, phase:state.phase, step:state.step, spur:state.spur||'', fang:state.fang||0, fund:state.fund||'', bunt:state.bunt||0}; });
  const bogenDa=(p,a)=>p.evaluate(a=>!!__zs.boegen()[a], a);
  const DIG={material:'digital'};

  // 2. Bogen fangen ohne Kamera: Knopf „Gefunden“ sofort, Bogen zählt erst danach
  let p=await spiel(DIG, {idx:1, phase:'scene'});
  ok(await knopf(p)==='Bild verzaubern', 'Station 2 digital: erst das Farbrätsel');
  await tipp(p);
  ok(await knopf(p)==='Gefunden' && !(await bogenDa(p,'rot')), 'Ohne Kamera: Knopf „Gefunden“ ist sofort da, der rote Bogen fehlt noch');
  ok(/Rotes suchen/.test(await p.evaluate(()=>__zs.jetzt())), 'Für Erwachsene steht da, was zu tun ist (etwas Rotes suchen)');
  await tipp(p);
  ok((await st(p)).fang===2 && await bogenDa(p,'rot') && await knopf(p)===tour.spiel.farbeGo, 'Nach „Gefunden“: Bogen ist da, Knopf „'+tour.spiel.farbeGo+'“');
  ok(await p.evaluate(()=>!!document.querySelector('#mirror-pic svg.bogen-gross')), 'Der Spiegel zeigt die Bögen groß');
  await p.reload(); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(900);
  ok((await st(p)).fang===2 && await knopf(p)===tour.spiel.farbeGo, 'Nach Neuladen bleibt der Bogen gefangen');
  await tipp(p);
  ok((await st(p)).idx===2 && (await st(p)).phase==='seek', 'Weiter zur nächsten Station');
  await p.context().close();

  // 3. Mit Kamera ohne Treffer: Knopf kommt nach kurzer Zeit von selbst; der Farbton wird im Zauberkreis erkannt
  p=await spiel(DIG, {idx:1, phase:'scene', kamera:true}, {kamera:true});
  await p.waitForFunction(()=>__zs.kamera().an, null, {timeout:8000}).catch(()=>{});
  const kam=await p.evaluate(()=>__zs.kamera().an);
  ok(kam, 'Kamera läuft im Test (künstliches Bild)');
  await p.evaluate(()=>__zs.fangAb(2));                       // im Test trifft das künstliche Bild nie
  await tipp(p);
  ok(kam && await knopf(p)==='' && await p.evaluate(()=>!document.getElementById('linse').hidden), 'Mit Kamera: Zauberkreis im Kamerabild, zuerst kein Knopf');
  await p.waitForTimeout(5400);
  ok(await knopf(p)==='Gefunden', 'Nach 5 Sekunden ohne Treffer: Knopf „Gefunden“ kommt von selbst');
  const anteil=await p.evaluate(()=>{ const w=60,h=60, bild=(r,g,b)=>{ const a=new Uint8ClampedArray(w*h*4); for(let i=0;i<w*h;i++){ a[i*4]=r; a[i*4+1]=g; a[i*4+2]=b; a[i*4+3]=255; } return a; };
    return {rot:__zs.fangAnteil(bild(210,30,40),w,h,'rot'), haut:__zs.fangAnteil(bild(224,172,140),w,h,'rot'), gruenInRot:__zs.fangAnteil(bild(40,170,60),w,h,'rot'), gruen:__zs.fangAnteil(bild(40,170,60),w,h,'gruen'), grau:__zs.fangAnteil(bild(128,128,128),w,h,'gruen')}; });
  ok(anteil.rot>0.9 && anteil.gruen>0.9 && anteil.haut<0.05 && anteil.gruenInRot===0 && anteil.grau===0, 'Farbton: Rot und Grün werden erkannt, Haut, Grau und die falsche Farbe nicht');
  await p.evaluate(()=>__zs.fangAb(-1));                      // jetzt trifft jedes Bild: Kreis füllt sich, Bogen kommt
  await p.waitForFunction(()=>__zs.state().fang===2, null, {timeout:6000}).catch(()=>{});
  ok((await st(p)).fang===2 && await bogenDa(p,'rot') && await knopf(p)===tour.spiel.farbeGo, 'Treffer im Zauberkreis: Bogen ist von selbst gefangen');
  await p.context().close();

  // 4. Spur merken und tippen: ohne Malen gleich zur Wahl (draußen)
  p=await spiel(DIG, {idx:4, phase:'scene'});
  ok(await knopf(p)==='Spur zeigen', 'Station 5 digital: „Spur zeigen“');
  await tipp(p);
  await p.waitForFunction(()=>__zs.state().spur==='wahl', null, {timeout:8000}).catch(()=>{});
  ok((await st(p)).spur==='wahl' && await p.evaluate(()=>document.querySelectorAll('#choices .choice').length)===3, 'Nach dem Nebel: drei Spuren zum Antippen, kein Malen');
  await p.context().close();

  // 5. Figur finden: taucht ohne Kamera von selbst auf, Knopf bleibt immer da
  p=await spiel(DIG, {idx:6, phase:'scene', step:1});
  ok(await knopf(p)===S[6].digital.steps[1].go && (await st(p)).fund==='' && !(await p.evaluate(()=>/Fuchs/.test(document.getElementById('mirror-pic').innerHTML))), 'Finale, Schritt 2: zuerst die Pfote, Knopf ist da');
  await p.waitForFunction(()=>__zs.state().fund==='6.1', null, {timeout:9000}).catch(()=>{});
  ok((await st(p)).fund==='6.1' && await p.evaluate(()=>/Fuchs/.test(document.getElementById('mirror-pic').innerHTML)), 'Nach kurzer Zeit schaut Fridolin von selbst aus dem Spiegel');
  await tipp(p);                                              // Schritt 3: zwei blaue Bögen antippen, dann weiter
  await tipp(p); await tipp(p); await tipp(p);
  ok((await st(p)).phase==='end', 'Finale zu Ende gespielt');

  // 6. Bunt tippen: sieben Tipps, auf den Spiegel oder auf den Knopf, dann erst „Heimweg starten“
  ok(await knopf(p)==='Bau bunt tippen' && await p.evaluate(()=>document.getElementById('scene-title').textContent)==='Macht Fridolins Bau bunt!' && await p.evaluate(()=>document.querySelectorAll('#mirror-pic .bau-teil').length===7 && !document.querySelector('#mirror-pic .bau-teil.bunt')), 'Schluss: grauer Bau mit 7 Teilen, Knopf „Bau bunt tippen“');
  for(let i=0;i<3;i++){ await p.evaluate(()=>document.getElementById('mirror').click()); await p.waitForTimeout(120); }
  ok((await st(p)).bunt===3 && await p.evaluate(()=>document.querySelectorAll('#mirror-pic .bau-teil.bunt').length)===3, 'Drei Tipps auf den Spiegel: drei Teile bunt');
  for(let i=0;i<4;i++) await tipp(p);
  ok((await st(p)).bunt===7 && await knopf(p)==='Heimweg starten' && await p.evaluate(()=>document.getElementById('scene-title').textContent)===D.spiel.endeTitel, 'Sieben Tipps: Bau ist bunt, „'+D.spiel.endeTitel+'“, Knopf „Heimweg starten“');
  await p.evaluate(()=>document.getElementById('mirror').click()); await p.waitForTimeout(150);
  ok((await st(p)).bunt===7 && (await st(p)).phase==='end', 'Weitere Tipps ändern nichts mehr');

  // 6a. Urkunde im Spiegel (Teil 3): kommt nach dem Bunt-Tippen von selbst, bleibt nach Neuladen, steht groß auf der Schluss-Seite
  const U=D.spiel.urkunde;
  ok(!(await p.evaluate(()=>__zs.spiegel().urkunde)) && await p.evaluate(()=>!!document.querySelector('#mirror-pic .bau-teil.bunt')), 'Gleich nach dem letzten Tipp: der bunte Bau steht noch im Spiegel');
  await p.waitForTimeout(2000);
  ok(await p.evaluate(()=>__zs.spiegel().urkunde && !!document.querySelector('#mirror-pic svg.urk-bild')) && await p.evaluate(()=>document.getElementById('scene-title').textContent)===U.titel && await knopf(p)==='Heimweg starten', 'Kurz danach: die Urkunde steht im Spiegel, „'+U.titel+'“, Knopf „Heimweg starten“');
  ok(await p.evaluate(u=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'), l=s.getAttribute('aria-label'); return l.indexOf(u.text)>=0 && l.indexOf(u.fuer)>=0 && [].map.call(s.querySelectorAll(':scope > g > text'), x=>x.textContent).join('|')==='Urkunde|'+u.fuer; }, U), 'Urkunde im Spiegel: Wort „Urkunde“, „'+U.fuer+'“, der ganze Satz zum Vorlesen im Namen des Bildes');
  ok(await p.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'), m=document.getElementById('mirror').getBoundingClientRect(), f=s.getBoundingClientRect().width/200; const r=s.querySelector('rect').getBoundingClientRect(); return 13*f>=12 && r.left>=m.left && r.right<=m.right && r.top>=m.top && r.bottom<=m.bottom; }), 'Urkunde liegt ganz im Spiegel, kleinste Schrift mindestens 12 px (393 px breit)');
  await p.reload(); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(900);
  ok(await p.evaluate(()=>__zs.spiegel().urkunde && !!document.querySelector('#mirror-pic svg.urk-bild')), 'Nach Neuladen steht die Urkunde sofort wieder da');
  await tipp(p);
  ok((await st(p)).phase==='heim', '„Heimweg starten“ führt wie bisher auf den Heimweg');
  await p.evaluate(()=>{ const state=__zs.state(); state.step=1; __zs.zeigen(); }); await p.waitForTimeout(700);
  const ab=await p.evaluate(()=>{ const a=document.getElementById('abschluss'), k=a.querySelector('.ab-urkunde'); if(a.hidden || !k) return null; const r=k.getBoundingClientRect(), z=[...a.querySelectorAll('.ab-urkunde,.ab-satz,.ab-mitmachen,.ab-leiste')].map(e=>e.getBoundingClientRect());
    return {text:k.innerText, alles:a.innerText, links:r.left, rechts:r.right, breit:innerWidth, quer:document.documentElement.scrollWidth>innerWidth, boegen:k.querySelectorAll('.arc.da').length, schrift:Math.min(...[...k.querySelectorAll('p')].map(x=>parseFloat(getComputedStyle(x).fontSize))), ueber:z.some((x,i)=>i>0 && x.top<z[i-1].bottom-1), unten:z[z.length-1].bottom, hoch:innerHeight}; });
  ok(!!ab && ab.text.indexOf('Urkunde')>=0 && ab.text.indexOf(U.fuer)>=0 && ab.text.indexOf(U.text)>=0 && ab.text.indexOf('Funkel')>=0 && ab.boegen>0, 'Schluss-Seite: Urkunde mit ganzem Regenbogen, Satz und Funkels Namen');
  ok(!!ab && /Urkunde gemeinsam ansehen/.test(ab.alles) && !/Urkunden verteilen/.test(ab.alles) && !/Schatz nach dem Essen/.test(ab.alles) && /Gruppenfoto machen/.test(ab.alles) && /Danke an die Gäste/.test(ab.alles), 'Schluss-Seite: „Urkunde gemeinsam ansehen“ statt verteilen, kein Schatz zum Verteilen');
  ok(!!ab && ab.links>=0 && ab.rechts<=ab.breit && !ab.quer && ab.schrift>=14 && !ab.ueber && ab.unten<=ab.hoch, 'Schluss-Seite passt bei 393 × 852 px auf einen Bildschirm, nichts überlappt, Schrift mindestens 14 px');
  await p.context().close();

  // 6b. „Gemischt“: Die Urkunde folgt der Fassung der letzten Station
  p=await spiel({material:'gemischt', materialJe:{'6':'digital'}}, {idx:6, phase:'end', bunt:7});
  ok(await p.evaluate(()=>__zs.spiegel().urkunde), 'Gemischt, letzte Station digital: Urkunde im Spiegel');
  await p.context().close();
  p=await spiel({material:'gemischt', materialJe:{'0':'digital','6':'echt'}}, {idx:6, phase:'end'});
  ok(!(await p.evaluate(()=>__zs.spiegel().urkunde)) && await knopf(p)==='Heimweg starten', 'Gemischt, letzte Station gekauft: keine Urkunde im Spiegel, Schluss wie bisher');
  await p.context().close();

  // 7. Zeichen im Spiegel beim Ankommen
  p=await spiel(DIG, {idx:0, phase:'scene'});
  ok(await p.evaluate(()=>document.getElementById('mirror-pic').classList.contains('zeichen')), 'Station 1 digital: das Zeichen leuchtet im Spiegel');
  await p.context().close();

  // 7a. Spuren auf dem Weg (Teil 2): Hufspuren und Pfoten im Spiegel, nur auf dem Weg zu Station 2
  p=await spiel(DIG, {idx:1, phase:'seek'});
  ok(await p.evaluate(()=>{ const w=document.getElementById('wegspur'); return !w.hidden && w.querySelectorAll('svg[aria-label="Hufspuren"]').length===5 && w.querySelectorAll('svg[aria-label="Kleine Pfote"]').length===4; }), 'Weg zu Station 2 digital: Hufspuren und kleine Pfoten im Spiegel');
  ok(await p.evaluate(()=>{ const m=document.getElementById('mirror').getBoundingClientRect(); const R=m.width/2; return [].every.call(document.querySelectorAll('#wegspur span'), x=>{ const r=x.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)+Math.max(r.width,r.height)/2 <= R; }); }), 'Die Spuren liegen ganz im Spiegel');
  await p.evaluate(()=>{ const state=__zs.state(); state.idx=2; state.phase='seek'; __zs.zeigen(); });
  ok(await p.evaluate(()=>document.getElementById('wegspur').hidden), 'Weg zu Station 3: keine Spuren');
  await p.context().close();

  // 7b. Bögen fliegen in den Spiegel (Teil 2): Station 4 nach der richtigen Antwort
  p=await spiel(DIG, {idx:3, phase:'scene'});
  ok(!(await p.evaluate(()=>__zs.spiegel().fliegen)), 'Station 4 digital: vor der Antwort fliegt nichts');
  await p.evaluate(()=>{ const state=__zs.state(); state.step=1; __zs.zeigen(); });
  ok(await p.evaluate(()=>document.querySelectorAll('#mirror-pic svg.bogen-gross .arc.gelb.da.flug').length)===2 && await bogenDa(p,'gelb'), 'Nach der Antwort: gelber und oranger Bogen fliegen in den Spiegel');
  ok(await knopf(p)===S[3].go, 'Knopf „'+S[3].go+'“ ist da');
  await p.context().close();

  // 7c. Blaue Bögen antippen (Teil 2): Finale, Schritt 3, auf den Spiegel oder den Knopf
  p=await spiel(DIG, {idx:6, phase:'scene', step:2});
  ok(await knopf(p)==='Blauen Bogen antippen' && await p.evaluate(()=>document.querySelectorAll('#mirror-pic .tipp-teil:not(.fort)').length)===2 && !(await bogenDa(p,'blau')), 'Finale, Schritt 3: zwei blaue Bögen liegen im Spiegel, Blau fehlt noch');
  ok(await p.evaluate(()=>[].every.call(document.querySelectorAll('#mirror-pic .tipp-teil'), x=>x.getBoundingClientRect().width>=64)), 'Die Bögen sind groß genug zum Tippen');
  await p.evaluate(()=>document.getElementById('mirror').click()); await p.waitForTimeout(900);
  await p.evaluate(()=>__zs.zeigen());
  ok(await p.evaluate(()=>__zs.state().tipp)==='6.2.1' && await p.evaluate(()=>document.querySelectorAll('#mirror-pic .tipp-teil:not(.fort)').length)===1 && (await st(p)).step===2, 'Ein Tipp auf den Spiegel: ein Bogen ist losgeflogen, einer liegt noch da');
  await p.reload(); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(900);
  ok(await p.evaluate(()=>__zs.state().tipp)==='6.2.1' && await knopf(p)==='Blauen Bogen antippen', 'Nach Neuladen bleibt der Stand');
  await tipp(p);
  ok(await bogenDa(p,'blau') && await knopf(p)===S[6].digital.steps[2].go && await p.evaluate(()=>!!document.querySelector('#mirror-pic svg.bogen-gross .arc.blau.da') && !document.querySelector('#mirror-pic .tipp-teile')), 'Zweiter Tipp auf den Knopf: Blau ist da, der Spiegel zeigt den ganzen Regenbogen, Knopf „'+S[6].digital.steps[2].go+'“');
  await tipp(p);
  ok((await st(p)).phase==='end' && await p.evaluate(()=>!__zs.state().tipp), 'Danach geht es zum Schluss');
  await p.context().close();

  // 8. Ohne Material-Variante (live): keine neuen Bausteine
  p=await spiel(null, {idx:1, phase:'scene'}, {aus:true});
  await tipp(p);
  ok(await knopf(p)===tour.spiel.farbeGo && await bogenDa(p,'rot'), 'Live (Schalter aus): nach dem Farbrätsel wie bisher, kein „Gefunden“');
  await p.evaluate(()=>{ const state=__zs.state(); state.idx=0; state.phase='scene'; state.step=0; __zs.zeigen(); });
  ok(await p.evaluate(()=>!document.getElementById('mirror-pic').classList.contains('zeichen') && !__zs.spiegel().bunt && !__zs.spiegel().finden), 'Live: kein Zeichen, kein Bunt-Tippen, kein Finden');
  await p.evaluate(()=>{ const state=__zs.state(); state.idx=1; state.phase='seek'; state.step=0; __zs.zeigen(); });
  ok(await p.evaluate(()=>document.getElementById('wegspur').hidden && !__zs.spiegel().spuren), 'Live: keine Spuren im Spiegel auf dem Weg');
  await p.evaluate(()=>{ const state=__zs.state(); state.idx=6; state.phase='scene'; state.step=2; __zs.zeigen(); });
  ok(await knopf(p)===S[6].steps[2].go && await p.evaluate(()=>!__zs.spiegel().tippen && !__zs.spiegel().fliegen), 'Live: im Finale kein Antippen, Knopf wie bisher');
  await p.evaluate(()=>{ const state=__zs.state(); state.idx=6; state.phase='end'; state.step=0; __zs.zeigen(); });
  ok(await knopf(p)==='Heimweg starten' && !(await p.evaluate(()=>__zs.spiegel().urkunde || !!document.querySelector('#mirror-pic .urk-bild'))), 'Live: Schluss mit „Heimweg starten“ wie bisher, keine Urkunde im Spiegel');
  await p.context().close();

  ok(!pf.length, 'Keine Fehler in der Seite'+(pf.length?' · '+pf.slice(0,3).join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})();
