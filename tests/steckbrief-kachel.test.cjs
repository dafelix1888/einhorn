// Kachel und Steckbrief in der Übersicht (UNICORN-431, Felix 25.12.): Maus darüber oder Tab zeigt Kurztext, „Trailer“ und Herz;
// ein Klick öffnet rechts den Steckbrief, ×, Esc und Zurück schließen ihn. Er bleibt zu, bis die nächste Kachel geklickt wird.
// 1. Daten: jedes Abenteuer hat einen Kurztext `satz` (höchstens 90 Zeichen) in app/themen/index.json.
// 2. Rechner: beim Laden zu, kein Video geladen; Kurztext und Trailer ohne Seitenwechsel, mit Maus und Tastatur; nichts verschiebt sich.
// 3. Steckbrief: Für, Dauer, Aufwand wie auf der Landingpage (app/steckbrief.js); Kosten nur als grobe Spanne auf volle 10 € (HPM-2 A8).
// 4. Messen: trailer_started, trailer_progress, trailer_completed mit thema und ort „kachel“ oder „steckbrief“.
// 5. Handy: „▶ 0:44“ ist ein Knopf ab 44 px, ein Tipp öffnet den Steckbrief als Blatt von unten; nichts ragt heraus.
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js'));
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(R('app/party.js'), box);
const katalog=J('app/themen/index.json').themen;

// 1. Daten
for(const t of katalog) ok(typeof t.satz==='string' && t.satz.length>10 && t.satz.length<=90, t.id+': Kurztext da, höchstens 90 Zeichen ('+(t.satz||'').length+')');

(async()=>{
  const { chromium, devices } = require('playwright');
  const b=await chromium.launch(), fehler=[];
  async function seite(opt, url){
    const c=await b.newContext(opt); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(/themen\/index\.json/, async r=>{ const a=await r.fetch(), x=await a.json(); x.themen.forEach(t=>{ delete t.nurBegonnen; }); r.fulfill({response:a, json:x}); });   // Wichtel auch unbegonnen prüfen, im echten Katalog steht er nur begonnen
    await c.addInitScript(()=>{ window.gemessen=[]; window.marketer={track:(n,p)=>window.gemessen.push([n,Object.assign({},p)])}; });
    const p=await c.newPage(), videos=[]; p.on('pageerror', e=>fehler.push(e.message)); p.on('request', q=>{ if(/\.mp4(\?|$)/.test(q.url())) videos.push(q.url()); });
    await p.goto(B+'/app/'+url); await p.waitForSelector('.kachel[data-kachel]', {state:'attached'}); await p.waitForTimeout(500);
    return {c, p, videos};
  }
  const zustand=p=>p.evaluate(()=>{ const j=document.getElementById('jetzt'), r=j.getBoundingClientRect();
    return {offen:UebSpalte.offen(), sichtbar:r.width>0 && getComputedStyle(j).display!=='none', video:document.querySelectorAll('#jetzt video').length, hash:location.hash}; });

  // 2. Rechner
  {
    const {c, p, videos}=await seite({viewport:{width:1440, height:900}}, '#/');
    let z=await zustand(p);
    ok(!z.offen && !z.sichtbar, 'Rechner: beim Laden ist die rechte Spalte zu');
    ok(await p.evaluate(()=>{ const h=document.getElementById('haupt').getBoundingClientRect(), r=document.querySelector('.raster').getBoundingClientRect(); return r.right-h.right<20; }), 'Rechner: die Mitte nutzt den Platz bis zum Rand');
    const k=p.locator('.desk .kachel[data-kachel="einhorn"]').first(); await k.scrollIntoViewIfNeeded();
    const lage=()=>k.evaluate(a=>{ const r=a.querySelector('h3').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left), a.getBoundingClientRect().height]; });
    const vorher=await lage();
    const ruhe=await k.evaluate(a=>({dauer:(a.querySelector('.k-dauer')||{}).textContent, zeile:a.querySelector('h3+p').textContent}));
    ok(ruhe.dauer==='0:40' && ruhe.zeile==='3 bis 6 Jahre, kostenlos', 'In Ruhe: „▶ 0:40“ (Trailer Fassung 3, UNICORN-415, gekürzt mit UNICORN-486) unten links, darunter „3 bis 6 Jahre, kostenlos“ ('+ruhe.dauer+' · '+ruhe.zeile+')');
    const piraten=await p.locator('.desk .kachel[data-kachel="piraten"] h3+p').first().textContent();
    ok(piraten==='4 bis 8 Jahre, vorerst kostenlos', 'Piraten: „4 bis 8 Jahre, vorerst kostenlos“');
    await k.hover(); await p.waitForTimeout(400);
    const maus=await k.evaluate(a=>{ const m=a.querySelector('.k-mehr'); return {op:getComputedStyle(m).opacity, satz:a.querySelector('.k-satz').textContent, trailer:!!a.querySelector('.k-trailer'), herz:!!a.querySelector('.k-herz')}; });
    ok(maus.op==='1' && maus.satz===katalog.find(t=>t.id==='einhorn').satz && maus.trailer && maus.herz, 'Maus darüber: Kurztext, „Trailer“ und Herz sichtbar');
    ok(JSON.stringify(await lage())===JSON.stringify(vorher), 'Maus darüber: nichts verschiebt sich');
    ok(videos.length===0 && !(await p.locator('video').count()), 'Vor dem ersten Tipp: kein Video geladen');
    // Klick öffnet, ×, Wechsel der Seite, Esc, Zurück
    await k.click({position:{x:30, y:30}}); await p.waitForTimeout(400);
    z=await zustand(p);
    ok(z.offen==='einhorn' && z.sichtbar && z.hash==='#/', 'Klick auf die Kachel öffnet rechts den Steckbrief, ohne Seitenwechsel');
    ok(videos.length===0 && !z.video, 'Steckbrief offen: noch kein Video geladen');
    const zeilen=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#jetzt [data-zeile]')].map(d=>[d.dataset.zeile, d.textContent])));
    const inhalt=await p.evaluate(()=>{ const j=document.getElementById('jetzt'); return {titel:j.querySelector('.sb-titel').textContent, mehr:j.querySelector('.sb-mehr').getAttribute('href'), knopf:j.querySelector('.sb-fuss .voll').textContent, herz:!!j.querySelector('.sb-fuss [data-merken]'), figuren:j.querySelectorAll('.fig-link').length, ohneParty:!/Eure nächste/.test(j.textContent)}; });
    ok(inhalt.titel==='Funkels Regenbogen' && inhalt.mehr==='#/abenteuer/einhorn' && inhalt.knopf==='Route planen' && inhalt.herz && inhalt.figuren>0 && inhalt.ohneParty, 'Steckbrief: Titel, Figuren, „Mehr zur Geschichte“, unten „Party planen“ und Herz, kein „Eure nächste …“');
    // 3. Zahlen wie auf der Landingpage
    const lp=await c.newPage(); await lp.goto(B+'/app/landing.html'); await lp.waitForTimeout(300);
    const land=await lp.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-steckbrief] [data-zeile]')].map(d=>[d.dataset.zeile, d.textContent]))); await lp.close();
    // Neue Zahlen bei Marketer bestellt (wie WARTET in tests/steckbrief.test.cjs): gilt nur, solange die Landingpage genau die alten zeigt
    const WARTET={aufwand:{ticket:'MAR-178', alt:[3,30,145,90]}};   // UNICORN-419
    for(const n of ['fuer','dauer','aufwand']){
      const w=WARTET[n], ist=JSON.stringify(S.zahlen(land[n]));
      if(w && land[n] && ist===JSON.stringify(w.alt) && JSON.stringify(S.zahlen(zeilen[n]))!==ist){ console.log('wartet Steckbrief „'+n+'“: Landingpage zeigt noch die alten Zahlen ('+w.ticket+'), App: '+zeilen[n]); continue; }
      ok(land[n] && JSON.stringify(S.zahlen(zeilen[n]))===JSON.stringify(S.zahlen(land[n])), 'Steckbrief „'+n+'“ = Landingpage ('+zeilen[n]+')'+(w ? ' – erfüllt, WARTET löschen ('+w.ticket+')' : ''));
    }
    const sb=S.schatzsuche(box.Party, J('app/themen/einhorn/tour.json'), katalog.find(t=>t.id==='einhorn')), sp=sb.kosten.spanne;
    const g=S.zahlen(zeilen.kosten), lz=S.zahlen(land.kosten);
    ok(g.length>=2 && g[0]%10===0 && g[1]%10===0 && g[0]<=sp[0] && g[1]>=sp[1] && g[1]-sp[1]<10 && sp[0]-g[0]<10, 'Kosten: grobe Spanne auf volle 10 € ('+g[0]+' bis '+g[1]+' €, Daten '+sp[0]+' bis '+sp[1]+' €)');
    ok(lz.includes(sp[1]) || lz.some(x=>x>=g[0] && x<=g[1]), 'Kosten: Spanne deckt die Zahl der Landingpage ab');
    ok(/^App kostenlos\./.test(zeilen.kosten) && /für 8 Kinder/.test(zeilen.kosten), 'Kosten: Preis-Wort im Satz klein, dieselbe Kinderzahl wie überall');
    await p.click('#jetzt [data-sb-zu]'); await p.waitForTimeout(300);
    z=await zustand(p); ok(!z.offen && !z.sichtbar && z.hash==='#/', '× schließt den Steckbrief');
    for(const h of ['#/alle', '#/', '#/abenteuer/einhorn', '#/']){ await p.evaluate(x=>{ location.hash=x; }, h); await p.waitForTimeout(300); }
    z=await zustand(p); ok(!z.offen && !z.sichtbar, 'Nach × bleibt er zu, auch nach dem Wechsel zwischen Start, Alle Abenteuer und Seite des Abenteuers');
    await p.evaluate(()=>{ location.hash='#/alle'; }); await p.waitForTimeout(400);
    await p.locator('.kachel[data-kachel="piraten"]:visible').first().click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    await p.evaluate(()=>{ location.hash='#/'; }); await p.waitForTimeout(300);
    ok((await zustand(p)).offen==='piraten', 'Offen bleibt offen beim Wechsel von Alle Abenteuer zum Start');
    await p.click('#jetzt [data-sb-zu]'); await p.waitForTimeout(300);
    await p.locator('.desk .kachel[data-kachel="dino"]').first().click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(!(await zustand(p)).offen, 'Esc schließt');
    await p.locator('.desk .kachel[data-kachel="ritter"]').first().click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    ok((await zustand(p)).offen==='ritter', 'Nächster Klick öffnet wieder');
    await p.goBack(); await p.waitForTimeout(400);
    z=await zustand(p); ok(!z.offen && z.hash==='#/', 'Zurück-Taste schließt, die Seite bleibt');
    // Tastatur
    await p.keyboard.press('Tab'); await k.focus(); await p.waitForTimeout(300);
    ok(await k.evaluate(a=>getComputedStyle(a.querySelector('.k-mehr')).opacity==='1'), 'Tastatur: ausgewählte Kachel zeigt Kurztext und „Trailer“');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok((await zustand(p)).offen==='einhorn', 'Tastatur: Enter öffnet den Steckbrief');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // 4. Trailer aus der Kachel und aus dem Steckbrief, Messen
    await k.hover(); await k.locator('.k-trailer').click(); await p.waitForTimeout(400);
    z=await zustand(p);
    ok(z.offen==='einhorn' && z.video===1 && await p.evaluate(()=>/themen\/einhorn\/trailer(-3a)?\.mp4$/.test(document.querySelector('#jetzt video').getAttribute('src'))), '„Trailer“ öffnet den Steckbrief und spielt dort den Trailer');
    ok(await p.evaluate(()=>{ const v=document.querySelector('#jetzt video'), r=v.getBoundingClientRect(), j=document.querySelector('#jetzt .sb-inhalt').getBoundingClientRect(); return r.height>r.width && r.width>=j.width-40; }), 'Trailer hochkant, volle Breite der Spalte');
    const spiel=()=>p.evaluate(()=>{ const v=document.querySelector('#jetzt video'); v.pause(); window.gemessen=[];
      Object.defineProperty(v, 'duration', {configurable:true, get:()=>40}); let z=0; Object.defineProperty(v, 'currentTime', {configurable:true, get:()=>z, set:x=>{ z=x; }});
      v.dispatchEvent(new Event('play')); [11,21,31].forEach(s=>{ z=s; v.dispatchEvent(new Event('timeupdate')); }); v.dispatchEvent(new Event('ended'));
      return window.gemessen.filter(x=>/^trailer_/.test(x[0])).map(x=>x[0].replace('trailer_','')+(x[1].prozent?':'+x[1].prozent:'')+'@'+x[1].thema+'/'+x[1].ort).join(' '); });
    let m=await spiel();
    ok(m==='started@einhorn/kachel progress:25@einhorn/kachel progress:50@einhorn/kachel progress:75@einhorn/kachel completed@einhorn/kachel', 'Messen mit ort „kachel“ ('+m+')');
    await p.click('#jetzt [data-sb-zu]'); await p.waitForTimeout(200);
    await k.click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    ok(!(await zustand(p)).video, 'Nach dem Schließen ist das Video weg');
    await p.click('#jetzt [data-sb-trailer]'); await p.waitForTimeout(300);
    m=await spiel();
    ok(/^started@einhorn\/steckbrief .*completed@einhorn\/steckbrief$/.test(m), 'Messen mit ort „steckbrief“ ('+m+')');
    await p.locator('.desk .kachel[data-kachel="piraten"]').first().click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    z=await zustand(p); ok(z.offen==='piraten' && !z.video, 'Anderes Abenteuer: Trailer hält an, Steckbrief zeigt das neue');
    // Wichtel und „Bald“
    // Wichtel steht in der Saison nicht als Kachel im Raster: dann direkt öffnen, wie es die Kachel täte
    if(await p.locator('.desk .kachel[data-kachel="wichtel"]').count()) await p.locator('.desk .kachel[data-kachel="wichtel"]').first().click({position:{x:30, y:30}});
    else await p.evaluate(()=>UebSpalte.oeffnen('wichtel'));
    await p.waitForTimeout(800);
    const w=await p.evaluate(()=>({id:UebSpalte.offen(), knopf:(document.querySelector('#jetzt .sb-fuss .voll')||{}).getAttribute && document.querySelector('#jetzt .sb-fuss .voll').getAttribute('href'), kosten:(document.querySelector('#jetzt [data-zeile="kosten"]')||{}).textContent}));
    ok(w.id==='wichtel' && w.knopf==='wichtel.html' && /^App kostenlos\. Material ab (0|\d+0) €/.test(w.kosten||''), 'Wichtel: Hauptknopf in den Wichtel-Bereich, Kosten grob ('+w.kosten+')');
    await p.locator('.desk .kachel[data-kachel="weltraum"]').first().click({position:{x:30, y:30}}); await p.waitForTimeout(300);
    const bald=await p.evaluate(()=>({id:UebSpalte.offen(), fuer:document.querySelector('#jetzt [data-zeile="fuer"]').textContent, planen:/Route planen/.test(document.getElementById('jetzt').textContent)}));
    ok(bald.id==='weltraum' && /6 bis 10 Jahre/.test(bald.fuer) && !bald.planen, '„Bald“: Steckbrief ohne „Party planen“');
    await c.close();
  }
  // 5. Handy
  {
    const {c, p, videos}=await seite(devices['iPhone 13'], '#/figur/kringel');
    const k=p.locator('.kachel[data-kachel="piraten"]:visible').first(); await k.scrollIntoViewIfNeeded();
    const d=await k.locator('button.k-dauer').boundingBox();
    ok(d && d.height>=44 && d.width>=44, 'Handy: „▶ 0:44“ ist ein Knopf ab 44 px ('+(d&&Math.round(d.width))+' × '+(d&&Math.round(d.height))+')');
    ok(await k.evaluate(a=>getComputedStyle(a.querySelector('.k-mehr')).display==='none'), 'Handy: kein Überdecken beim Tippen');
    await k.tap({position:{x:60, y:20}}); await p.waitForTimeout(500);
    const z=await zustand(p), blatt=await p.evaluate(()=>{ const r=document.getElementById('jetzt').getBoundingClientRect(); return {unten:Math.round(innerHeight-r.bottom), breit:r.width>=innerWidth-2, sw:document.documentElement.scrollWidth<=innerWidth}; });
    ok(z.offen==='piraten' && blatt.unten===0 && blatt.breit && !z.video, 'Handy: Tipp auf die Kachel öffnet den Steckbrief als Blatt von unten, ohne Video');
    ok(blatt.sw, 'Handy: nichts ragt seitlich heraus');
    const fuss=await p.evaluate(()=>{ const r=document.querySelector('#jetzt .sb-fuss .voll').getBoundingClientRect(); return r.bottom<=innerHeight && r.height>=44; });
    ok(fuss, 'Handy: Hauptknopf fest unten im Blatt, mindestens 44 px');
    await p.tap('#jetzt [data-sb-zu]'); await p.waitForTimeout(300);
    ok(!(await zustand(p)).offen, 'Handy: × schließt');
    ok(videos.length===0, 'Handy: ohne Tipp auf den Trailer kein Video geladen');
    await k.locator('button.k-dauer').tap(); await p.waitForTimeout(400);
    const z2=await zustand(p); ok(z2.offen==='piraten' && z2.video===1, 'Handy: Tipp auf „▶ 0:44“ öffnet und spielt den Trailer');
    await c.close();
  }
  ok(!fehler.length, 'Ohne Skriptfehler'+(fehler.length?' · '+fehler[0]:''));
  await b.close();
  console.log(f ? f+' FEHLER' : 'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
