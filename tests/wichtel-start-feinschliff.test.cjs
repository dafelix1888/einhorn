// Kleine Start-Tickets aus dem UX-Abgleich (UNICORN-168 bis 172):
// 168 „Bommi liest vor“ und Schluss ohne Scrollen sichtbar, 169 kein Platzhalter „Beispielbild folgt“,
// 170 Laden und Fehler, 171 nächstes Bild vorladen, 172 Einstieg blitzt nicht auf.
const { chromium } = require('playwright');
const B = 'http://localhost:8765';
let f = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) f++; };
const GROESSEN = [['Handy', { width: 390, height: 844 }], ['Handy klein', { width: 375, height: 667 }], ['Tablet hoch', { width: 820, height: 1180 }], ['Tablet quer', { width: 1180, height: 820 }]];

(async () => {
  const b = await chromium.launch();
  const neu = async (vp, opt = {}) => { const c = await b.newContext({ viewport: vp, hasTouch: true, ...opt }); await c.route(/supabase\.co/, r => r.abort()); return { c, p: await c.newPage() }; };
  const imFenster = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }, sel);

  // 168: Leiste und Schluss sichtbar
  for (const [name, vp] of GROESSEN) {
    const { c, p } = await neu(vp);
    await p.goto(B + '/app/wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])');
    ok(await imFenster(p, '#vorlesen'), name + ': „Bommi liest vor“ ohne Scrollen sichtbar');
    for (let i = 0; i < 5; i++) { await p.click('#weiter'); await p.waitForTimeout(150); }   // Schluss-Seite nach Bild 5 (UNICORN-186)
    await p.waitForSelector('#ende:not([hidden])'); await p.waitForTimeout(900);
    ok(await imFenster(p, '#ende'), name + ': Schluss-Karte ganz im Fenster');
    await c.close();
  }
  { // weniger Bewegung: kein animiertes Scrollen, Karte trotzdem sichtbar (Handy quer)
    const { c, p } = await neu({ width: 844, height: 390 }, { reducedMotion: 'reduce' });
    await p.goto(B + '/app/wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])');
    for (let i = 0; i < 5; i++) { await p.click('#weiter'); await p.waitForTimeout(150); }
    await p.waitForTimeout(200);
    ok(await imFenster(p, '#ende'), 'Handy quer, weniger Bewegung: Schluss-Karte sofort im Fenster');
    await c.close();
  }

  // 171: Bild 2 ist angefragt, bevor jemand tippt; während des Videos Bild 1 und 2
  {
    const { c, p } = await neu({ width: 390, height: 844 });
    const anfragen = []; p.on('request', r => { const m = /g1-bild(\d)\.(jpg|mp3)/.exec(r.url()); if (m) anfragen.push(m[1] + m[2]); });
    await p.goto(B + '/app/wichtel-kind.html?nr=1'); await p.waitForSelector('#s-video:not([hidden])'); await p.waitForTimeout(800);
    ok(anfragen.includes('1jpg') && anfragen.includes('2jpg'), 'Video läuft: Bild 1 und 2 schon geholt (' + anfragen.join(',') + ')');
    anfragen.length = 0;
    await p.goto(B + '/app/wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await p.waitForTimeout(300);
    ok(['2jpg', '3jpg', '2mp3', '3mp3'].every(x => anfragen.includes(x)), 'Seite 1: Bild und Ton der nächsten zwei Seiten vorgeladen (UNICORN-180: ' + anfragen.join(',') + ')');
    await p.click('#weiter'); await p.waitForTimeout(600);
    ok(anfragen.includes('3jpg') && anfragen.includes('4jpg'), 'Seite 2: Bild 3 und 4 vorgeladen (' + anfragen.join(',') + ')');
    await c.close();
  }

  // 170: Texte laden nicht → Satz und Knopf, kein schwarzer Bildschirm, „Los geht's“ reagiert
  for (const datei of ['geschichten', 'material']) {
    const { c, p } = await neu({ width: 390, height: 844 });
    await c.route(new RegExp(datei + '\\.json'), r => r.abort());
    const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(B + '/app/wichtel-kind.html?nr=1'); await p.waitForTimeout(1000);
    ok(await p.locator('#s-fehler').isVisible() && await p.locator('#nochmal').isVisible(), datei + ' fehlt: Kinder-Ansicht zeigt Satz und „Noch einmal versuchen“');
    await p.goto(B + '/app/wichtel.html'); await p.waitForTimeout(1000);
    ok(await p.locator('#s-fehler').isVisible(), datei + ' fehlt: Eltern-Seite zeigt den Fehler');
    const h = await p.locator('#nochmal').boundingBox(); ok(h && h.height >= 48, 'Knopf mindestens 48 px hoch');
    ok(!fehler.length, 'kein Skriptfehler (' + fehler.join(' | ') + ')');
    await c.close();
  }
  { // langsam: „Los geht's“ reagiert sofort mit der Ladezeile, danach kommt die Auswahl
    const { c, p } = await neu({ width: 390, height: 844 });
    await c.route(/geschichten\.json/, async r => { await new Promise(x => setTimeout(x, 1500)); r.continue(); });
    await p.goto(B + '/app/wichtel.html'); await p.waitForSelector('#los');
    await p.click('#los');
    ok(await p.locator('#laden-zeile').isVisible(), 'langsam: „Los geht’s“ zeigt „Einen Moment …“');
    await p.waitForSelector('#s-auswahl:not([hidden]) #pakete button', { timeout: 5000 });
    ok(true, 'langsam: danach die Auswahl');
    await c.close();
  }

  // 172: Einstieg nie sichtbar, wenn ein späterer Schritt gemerkt ist
  for (const [name, url, schritt] of [['?von=landing', '/app/wichtel.html?von=landing', null], ['?vorbereiten=3', '/app/wichtel.html?vorbereiten=3', null], ['Schritt 3 gemerkt', '/app/wichtel.html', 3], ['Schritt 6 gemerkt', '/app/wichtel.html', 6]]) {
    const { c, p } = await neu({ width: 390, height: 844 });
    await c.route(/geschichten\.json/, async r => { await new Promise(x => setTimeout(x, 600)); r.continue(); });
    if (schritt) await c.addInitScript(n => { if (!localStorage.getItem('sj.wichtel')) localStorage.setItem('sj.wichtel', JSON.stringify({ schritt: n, paket: 'ganz', nr: [1, 2, 3, 4, 5, 6, 7, 8], szenario: 'gemischt', erster: '2026-12-01', letzter: '2026-12-22', eigene: {}, vorbNr: 1 })); }, schritt);
    await c.addInitScript(() => { window.__start = []; document.addEventListener('DOMContentLoaded', () => { const s = document.getElementById('s-start'); const pr = () => window.__start.push(getComputedStyle(s).display !== 'none' && !s.hidden); pr(); new MutationObserver(pr).observe(s, { attributes: true }); new MutationObserver(pr).observe(document.documentElement, { attributes: true }); }); });
    await p.goto(B + url); await p.waitForFunction(() => [...document.querySelectorAll('section[data-schritt]')].some(s => !s.hidden && s.id !== 's-start'), null, { timeout: 5000 });
    const st = await p.evaluate(() => window.__start);
    ok(!st.some(Boolean), name + ': Einstieg nie sichtbar');
    await c.close();
  }
  { // erster Besuch: Einstieg wie bisher, Zurück aus der Auswahl führt wieder zum Einstieg
    const { c, p } = await neu({ width: 390, height: 844 });
    await p.goto(B + '/app/wichtel.html?von=landing'); await p.waitForSelector('#s-auswahl:not([hidden])');
    await p.click('#s-auswahl [data-zurueck]');
    ok(await p.locator('#s-start').isVisible(), 'Zurück aus der Auswahl zeigt den Einstieg wieder');
    await c.close();
  }

  // 169: kein Platzhalter in den 8 Geschichten
  {
    const { c, p } = await neu({ width: 390, height: 844 });
    for (let n = 1; n <= 8; n++) {
      await p.goto(B + '/app/wichtel.html?vorbereiten=' + n); await p.waitForSelector('#s-geschichte:not([hidden]) #vg-aufbau li');
      const t = await p.locator('#s-geschichte').innerText();
      if (/Beispielbild/.test(t) || await p.locator('#s-geschichte .platz').count()) { ok(false, 'Geschichte ' + n + ': Platzhalter'); }
    }
    ok(true, '8 Geschichten ohne „Beispielbild folgt“');
    await c.close();
  }
  await b.close();
  console.log(f ? f + ' FEHLER' : 'ALLES OK'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
