// Wichtel Bommi, Landingpage (UNICORN-148, MAR-75): Die Seite von Marketer liegt unverändert unter /wichtel/,
// das Vorschaubild zum Teilen ist da, am Handy scrollt nichts seitlich, alle Links zeigen auf vorhandene Dateien.
// Seit dem Start (UNICORN-146) ist /wichtel/ für Suchmaschinen offen und steht in der Sitemap.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const { chromium } = require('playwright');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const seite=fs.readFileSync(path.join(R,'wichtel','index.html'));
// Marketers Fassung aus UNICORN-226 (MAR-96: weicher Übergang), dazu UNICORN-229 (Felix: Beträge sind Material, App kostenlos;
// gleiche Änderung als MAR-Ticket an Marketer), dazu UNICORN-232 (MAR-101: Aufklapper 44 px) und UNICORN-231 (MAR-99: Trailer-Fortschritt) und UNICORN-230 (MAR-99): data-lesen="an" am m.js-Tag und data-abschnitt an den 7 Abschnitten.
// UNICORN-240 (MAR-105): Geschichte 1 als erster Schritt, „Alle 8 Geschichten planen“ als zweiter, Knopf nach dem Trailer.
// UNICORN-245 (MAR-106): „Meine Wichtel“ oben rechts immer sichtbar.
// UNICORN-440 (MAR-176): Kasten „Bommi kommt im Advent wieder“ und Streifen zur Startseite, nur außerhalb der Saison.
// UNICORN-486: „Weitersagen“ in der Fußzeile (eine Zeile Skript, HPM-2 A14).
// UNICORN-495 (Felix, 28.12.): „Schatzweg“ führt zur Startseite, der Kreis angemeldet zu „Euer Konto“ (/app/#konto).
// UNICORN-502: Frage nach Cookies (eine Zeile Skript, app/einwilligung.js).
// UNICORN-546: „Alle Abenteuer“ in der Kopfzeile öffnet die Liste (/app/#/alle).
// UNICORN-493 (MAR-195): Schatzweg-Ring als Icon im Browser-Tab und auf dem Home-Bildschirm.
ok(crypto.createHash('sha256').update(seite).digest('hex')==='fec02210c6d245f7a1e773b02001d2b2ac46fef354fb38923501830103572753', 'wichtel/index.html ist die geprüfte Fassung (MAR-75, Grundstil MAR-85, Kacheln und Winternacht MAR-88, Knopf unten MAR-105, weiche Kosten und Abstand UNICORN-439)');

const bild=fs.readFileSync(path.join(R,'wichtel','teilen.jpg'));
ok(bild[0]===0xFF && bild[1]===0xD8, 'teilen.jpg ist ein JPEG');
// Breite und Höhe aus dem SOF-Block lesen
let b=0,h=0; for(let i=2;i<bild.length-9;){ if(bild[i]!==0xFF){ i++; continue; } const m=bild[i+1], l=bild.readUInt16BE(i+2); if(m>=0xC0&&m<=0xC2){ h=bild.readUInt16BE(i+5); b=bild.readUInt16BE(i+7); break; } i+=2+l; }
ok(b===1200 && h===630, 'teilen.jpg ist 1200 × 630 ('+b+' × '+h+')');
ok(bild.length<300*1024, 'teilen.jpg ist kleiner als 300 KB');

// Alle eigenen Pfade der Seite gibt es
const html=seite.toString('utf8');
ok((html.match(/href="\/app\/wichtel\.html\?von=landing"/g)||[]).length===2, 'beide „Alle 8 Geschichten planen“ springen mit ?von=landing gleich zur Auswahl');
ok(/<video id="trailer" src="\/app\/themen\/wichtel\/trailer\.mp4"/.test(html), 'Landingpage zeigt den Trailer (UNICORN-138)');
// UNICORN-229: Die Beträge bei „Material: drei Wege“ sind Material, nicht der Preis der App
ok(/Die App ist kostenlos\.<\/b> Die Beträge unten sind nur das Material[^<]*freiwillig etwas beitragen/.test(html) && (html.match(/<strong><small>Material<\/small>/g)||[]).length===3, 'Material-Wege: App kostenlos, jeder Betrag als „Material“ beschriftet (UNICORN-229)');
ok(/<small>Material<\/small><b>'\+\(w\.summe/.test(fs.readFileSync(path.join(R,'app','wichtel.html'),'utf8')), 'Wichtel-Bereich: Weg-Karten zeigen „Material“ statt „Kosten“ (UNICORN-229)');
const pfade=[...html.matchAll(/(?:href|src|poster)="(\/[^"?#]*)/g)].map(m=>m[1]).filter(p=>p!=='/app/landing');
pfade.forEach(p=>ok(fs.existsSync(path.join(R,p)), 'Datei da: '+p));

// Seit UNICORN-146 offen
ok(!/Disallow: \/wichtel/.test(fs.readFileSync(path.join(R,'robots.txt'),'utf8')), 'robots.txt sperrt /wichtel nicht mehr');
ok(!/wichtel[^\n]*\n\s+X-Robots-Tag: noindex/.test(fs.readFileSync(path.join(R,'_headers'),'utf8')), '_headers: kein noindex mehr für /wichtel/');
ok(!/name="robots"/.test(seite.toString()), 'Landingpage selbst ohne noindex');
ok(fs.readFileSync(path.join(R,'sitemap.xml'),'utf8').includes('<loc>https://schatzweg.de/wichtel/</loc>'), 'Sitemap enthält /wichtel/');

(async()=>{
  const br=await chromium.launch();
  const p=await br.newPage({viewport:{width:360,height:740}});
  await p.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await p.goto('http://localhost:8765/wichtel/');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy 360 px: kein seitliches Scrollen');
  ok(await p.locator('a.cta').first().isVisible() && (await p.locator('a.cta').first().textContent()).trim()==='Geschichte 1 ansehen', 'Knopf „Geschichte 1 ansehen“ oben sichtbar (UNICORN-240)');
  ok(await p.locator('#nach-trailer').isHidden(), 'Knopf im Trailer erst nach dem Ende');
  await p.evaluate(()=>document.getElementById('trailer').dispatchEvent(new Event('ended')));
  ok(await p.locator('#nach-trailer').isVisible(), 'nach dem Trailer: „Jetzt Geschichte 1 ansehen“ im Bild');
  await p.goto('http://localhost:8765/wichtel/?utm_source=whatsapp&utm_campaign=familien');
  ok((await p.locator('a.cta').first().getAttribute('href'))==='/app/wichtel-kind.html?nr=1&utm_source=whatsapp&utm_campaign=familien', 'Herkunft wird an Geschichte 1 weitergegeben (UNICORN-240)');
  ok((await p.locator('a.zweit').first().getAttribute('href'))==='/app/wichtel.html?von=landing&utm_source=whatsapp&utm_campaign=familien', 'Herkunft wird an den Wichtel-Bereich weitergegeben');
  // Klick wird erst gesendet, dann geht es weiter (MAR-105); mit Messung und ohne
  for(const mitMessung of [true,false]){
    const k=await br.newPage({viewport:{width:360,height:740}});
    await k.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
    if(mitMessung) await k.addInitScript(()=>{ window.__ev=[]; window.marketer={track:(n,pr)=>{ window.__ev.push([n,pr]); return Promise.resolve(); }}; });
    await k.goto('http://localhost:8765/wichtel/');
    await Promise.all([k.waitForURL(/wichtel-kind\.html\?nr=1/,{timeout:3000}).catch(()=>{}), k.locator('a.cta').first().click()]);
    ok(/\/app\/wichtel-kind\.html\?nr=1/.test(k.url()), 'Tippen auf „Geschichte 1 ansehen“ öffnet Geschichte 1 '+(mitMessung?'(mit Messung)':'(ohne Messung)'));
    await k.close();
  }
  // Von der Landingpage kommend nicht noch einmal „Los geht's“ zeigen, sondern gleich die Auswahl
  const q=await br.newPage({viewport:{width:360,height:740}});
  await q.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await q.goto('http://localhost:8765/app/wichtel.html?von=landing&utm_source=whatsapp');
  await q.waitForSelector('#s-auswahl:not([hidden])', {timeout:5000}).catch(()=>{});
  ok(await q.locator('#s-auswahl').isVisible() && !(await q.locator('#s-start').isVisible()), '?von=landing: gleich „Wie viele Geschichten?“');
  const r2=await br.newPage({viewport:{width:360,height:740}});
  await r2.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
  await r2.goto('http://localhost:8765/app/wichtel.html');
  await r2.waitForSelector('#s-start:not([hidden])', {timeout:5000}).catch(()=>{});
  ok(await r2.locator('#s-start').isVisible(), 'ohne Parameter: Startbildschirm wie bisher');
  await br.close();
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
