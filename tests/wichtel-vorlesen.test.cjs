// Wichtel Bommi (UNICORN-195): „Bommi liest vor“ – spricht Bommi, läuft das Buch mit.
// Mit kurzen Test-Tönen (WAV aus dem Test, statt der echten Töne): Nach dem Ende von Ton n ist spätestens nach 2 Sekunden
// Seite n+1 zu sehen, für alle 5 Seiten, danach die Schluss-Seite. Nie läuft länger als 1 Sekunde ein Ton einer anderen Seite.
// Blättern von Hand wechselt den Ton, „Vorlesen aus“ und wieder an setzt an derselben Stelle fort, der Bildschirm bleibt an.
// Bei 390 × 844, 820 × 1180 und 1180 × 820, mit und ohne „weniger Bewegung“.
const { chromium } = require('playwright');
const B = (process.env.BASIS || 'http://localhost:8765');
let f = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) f++; };

function wav(sek) {   // leiser Sinus, 8 kHz, 16 bit mono
  const rate = 8000, n = Math.round(rate * sek), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / rate * 2 * Math.PI * 440) * 3000), 44 + i * 2);
  return b;
}

// Bildschirm wach halten: Attrappe, damit der Test sieht, wann angefragt und freigegeben wird
const WACH = () => {
  window.__wach = { an: 0, aus: 0 };
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => { window.__wach.an++; const h = {};
    const l = { released: false, release: () => { if (!l.released) { l.released = true; window.__wach.aus++; (h.release || []).forEach(f => f()); } return Promise.resolve(); },
      addEventListener: (t, fn) => { (h[t] = h[t] || []).push(fn); } }; return Promise.resolve(l); } } });
};
// Mitschrift alle 50 ms: sichtbare Seite und welcher Ton gerade läuft
const MITSCHRIFT = () => { window.__log = []; const t0 = performance.now(); setInterval(() => {
  const sb = document.getElementById('s-bilder'), t = window.wichtelTon, m = /bild(\d)\./.exec(t && t.src || '');
  window.__log.push({ t: performance.now() - t0, seite: +(sb && sb.getAttribute('data-seite') || 0), schluss: !document.getElementById('ende').hidden, ton: m ? +m[1] : 0, laeuft: !!(t && !t.paused) });
}, 50); };

async function neu(b, vp, weniger, sek) {
  const c = await b.newContext({ viewport: vp, hasTouch: true, reducedMotion: weniger ? 'reduce' : 'no-preference' });
  await c.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r => r.abort());
  const ton = wav(sek);
  await c.route(/g1-bild\d\.mp3/, r => r.fulfill({ status: 200, contentType: 'audio/wav', body: ton }));
  await c.addInitScript(WACH);
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + '/app/wichtel-kind.html?nr=1&ab=bilder');
  await p.waitForSelector('#s-bilder:not([hidden])'); await p.waitForTimeout(700);
  await p.evaluate(MITSCHRIFT);
  return { c, p, errs };
}

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1180, height: 820 }]) {
    for (const weniger of [false, true]) {
      const name = vp.width + '×' + vp.height + (weniger ? ', weniger Bewegung' : '');
      const { c, p, errs } = await neu(b, vp, weniger, 0.8);
      await p.click('#vorlesen');
      const fertig = await p.waitForFunction(() => !document.getElementById('ende').hidden, null, { timeout: 25000 }).then(() => true, () => false);
      ok(fertig, name + ': Bommi liest alle 5 Seiten vor, danach die Schluss-Seite');
      await p.waitForTimeout(1000);   // Schluss-Seite landet (Umschlag 500 ms)
      const log = await p.evaluate(() => window.__log);
      // Jede Seite 1 bis 5 hatte ihren eigenen Ton
      for (let n = 1; n <= 5; n++) ok(log.some(e => e.seite === n && e.ton === n && e.laeuft), name + ': Seite ' + n + ' mit Ton ' + n);
      // Nach dem Ende von Ton n kommt spätestens nach 2 s die nächste Seite
      let langsam = 0;
      for (let n = 1; n <= 5; n++) {
        const ende = log.findIndex((e, i) => i > 0 && log[i - 1].laeuft && log[i - 1].ton === n && !e.laeuft);
        const weiter = log.findIndex(e => n < 5 ? e.seite === n + 1 : e.schluss);
        if (ende < 0 || weiter < 0 || log[weiter].t - log[ende].t > 2000) langsam = Math.max(langsam, ende < 0 || weiter < 0 ? 99999 : log[weiter].t - log[ende].t);
      }
      ok(langsam === 0, name + ': nach jedem Ton spätestens nach 2 s umgeblättert' + (langsam ? ' (' + Math.round(langsam) + ' ms)' : ''));
      // Nie länger als 1 s ein Ton, der nicht zur sichtbaren Seite gehört
      let falsch = 0, lang = 0;
      for (const e of log) { if (e.laeuft && (e.ton !== e.seite || e.schluss)) { falsch += 50; lang = Math.max(lang, falsch); } else falsch = 0; }
      ok(lang <= 1000, name + ': nie länger als 1 s ein Ton einer anderen Seite (' + lang + ' ms)');
      const mess = await p.evaluate(() => window.wichtelMessung.map(e => e.name + ':' + (e.props.format || '')));
      ok(mess.filter(n => n.startsWith('wichtel_read_aloud')).length === 1, name + ': wichtel_read_aloud genau einmal');
      ok(mess.filter(n => n === 'wichtel_story_completed:bilder').length === 1, name + ': wichtel_story_completed beim letzten Bild, einmal');
      const w = await p.evaluate(() => window.__wach);
      ok(w.an >= 1 && w.aus >= 1, name + ': Bildschirm bleibt beim Vorlesen an, an der Schluss-Seite wieder frei');
      ok(!errs.length, name + ': keine Skriptfehler ' + errs.join(' | '));
      await c.close();
    }
  }
  { // Von Hand blättern während des Vorlesens: der Ton springt mit
    const { c, p } = await neu(b, { width: 390, height: 844 }, false, 4);
    await p.click('#vorlesen');
    await p.waitForFunction(() => !window.wichtelTon.paused && /bild1\./.test(window.wichtelTon.src), null, { timeout: 5000 });
    await p.click('#weiter');
    const mit = await p.waitForFunction(() => document.getElementById('s-bilder').getAttribute('data-seite') === '2' && !window.wichtelTon.paused && /bild2\./.test(window.wichtelTon.src), null, { timeout: 3000 }).then(() => true, () => false);
    ok(mit, 'Pfeil während des Vorlesens: Seite 2 und Ton 2');
    // Wischen zurück
    await p.waitForTimeout(400);
    await p.evaluate(() => { const r = document.getElementById('rahmen'), y = innerHeight * .55, e = (t, x) => r.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0 }));
      e('pointerdown', 100); e('pointermove', 130); e('pointermove', 200); e('pointermove', 300); e('pointerup', 300); });
    const zurueck = await p.waitForFunction(() => document.getElementById('s-bilder').getAttribute('data-seite') === '1' && !window.wichtelTon.paused && /bild1\./.test(window.wichtelTon.src), null, { timeout: 3000 }).then(() => true, () => false);
    ok(zurueck, 'Wischen während des Vorlesens: Seite 1 und Ton 1');
    // Vorlesen aus hält Ton und Blättern an, wieder an setzt an derselben Stelle fort
    await p.waitForTimeout(1200);
    await p.click('#vorlesen');
    const stelle = await p.evaluate(() => window.wichtelTon.currentTime);
    await p.waitForTimeout(4000);
    ok(await p.evaluate(() => window.wichtelTon.paused && document.getElementById('s-bilder').getAttribute('data-seite') === '1'), 'Vorlesen aus: Ton steht, Buch blättert nicht weiter');
    await p.click('#vorlesen');
    await p.waitForTimeout(300);
    const nach = await p.evaluate(() => ({ t: window.wichtelTon.currentTime, an: !window.wichtelTon.paused, eins: /bild1\./.test(window.wichtelTon.src) }));
    ok(nach.an && nach.eins && nach.t >= stelle - .05 && stelle > .5, 'Wieder an: weiter an derselben Stelle (' + stelle.toFixed(2) + ' s → ' + nach.t.toFixed(2) + ' s)');
    const w = await p.evaluate(() => window.__wach);
    ok(w.an >= 2 && w.aus >= 1, 'Vorlesen aus gibt den Bildschirm frei, wieder an hält ihn wach');
    await c.close();
  }
  { // Pause vor dem Umblättern: erst nach etwa 0,6 s, nicht sofort
    const { c, p } = await neu(b, { width: 390, height: 844 }, true, 0.8);
    await p.click('#vorlesen');
    await p.waitForFunction(() => /bild1\./.test(window.wichtelTon.src) && window.wichtelTon.paused && window.wichtelTon.currentTime > .7, null, { timeout: 5000 });
    const sofort = await p.evaluate(() => document.getElementById('s-bilder').getAttribute('data-seite'));
    ok(sofort === '1', 'Nach dem Ton bleibt die Seite kurz stehen (Pause vor dem Umblättern)');
    await p.waitForFunction(() => document.getElementById('s-bilder').getAttribute('data-seite') === '2', null, { timeout: 2000 });
    ok(true, 'Danach blättert das Buch selbst um');
    await c.close();
  }
  await b.close();
  console.log(f ? f + ' Fehler' : 'Alles gut');
  process.exit(f ? 1 : 0);
})();
