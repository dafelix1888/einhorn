// Wichtel Bommi (UNICORN-197 B): Beim Vorlesen tritt der Buchtext zurück.
// Vorlesen an: Bild mindestens so groß wie vorher, Text kleiner und blasser. Ein Tipp auf den Text holt ihn groß zurück
// (und blättert nicht). Vorlesen aus: alles wie vorher. Bei 390 × 844 und 1180 × 820.
const { chromium } = require('playwright');
const B = (process.env.BASIS || 'http://localhost:8765');
let f = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) f++; };

function wav(sek) {
  const rate = 8000, n = Math.round(rate * sek), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}
const mass = p => p.evaluate(() => {
  const bild = document.querySelector('#blatt .teil-bild').getBoundingClientRect(), t = document.getElementById('text'), cs = getComputedStyle(t);
  const blatt = document.getElementById('blatt').getBoundingClientRect();
  return { bildH: bild.height, bildF: bild.width * bild.height, gr: parseFloat(cs.fontSize), farbe: cs.color, seite: document.getElementById('s-bilder').getAttribute('data-seite'),
    leise: document.getElementById('s-bilder').classList.contains('leise'), rechts: blatt.right, breite: innerWidth };
});

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 390, height: 844 }, { width: 1180, height: 820 }]) {
    const n = vp.width + '×' + vp.height;
    const c = await b.newContext({ viewport: vp, hasTouch: true });
    await c.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r => r.abort());
    await c.route(/g1-bild\d\.mp3/, r => r.fulfill({ status: 200, contentType: 'audio/wav', body: wav(30) }));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(B + '/app/wichtel-kind.html?nr=1&ab=bilder');
    await p.waitForSelector('#s-bilder:not([hidden])'); await p.waitForTimeout(600);
    const aus = await mass(p);
    ok(!aus.leise, n + ': ohne Vorlesen kein „leise“');

    await p.click('#vorlesen'); await p.waitForTimeout(400);
    const an = await mass(p);
    ok(an.leise, n + ': Vorlesen an → Text tritt zurück');
    ok(an.bildF >= aus.bildF - 1, n + ': Bild mindestens so groß wie vorher (' + Math.round(aus.bildH) + ' → ' + Math.round(an.bildH) + ' px hoch)');
    if (vp.width < 700) ok(an.bildH > aus.bildH + 20, n + ': Bild im Hochformat sichtbar größer');
    ok(an.gr < aus.gr, n + ': Text kleiner (' + aus.gr + ' → ' + an.gr + ' px)');
    ok(an.farbe !== aus.farbe, n + ': Text blasser');
    ok(an.rechts <= an.breite + 1, n + ': nichts ragt rechts heraus');

    const seiteVor = an.seite;
    await p.tap('#text'); await p.waitForTimeout(400);
    const tipp = await mass(p);
    ok(!tipp.leise && tipp.gr === aus.gr, n + ': Tipp auf den Text holt ihn groß zurück (' + tipp.gr + ' px)');
    ok(tipp.seite === seiteVor, n + ': Tipp auf den Text blättert nicht');

    await p.click('#vorlesen'); await p.waitForTimeout(300);
    const wieder = await mass(p);
    ok(!wieder.leise && wieder.gr === aus.gr && Math.abs(wieder.bildH - aus.bildH) < 1, n + ': Vorlesen aus → wie vorher');
    await p.click('#vorlesen'); await p.waitForTimeout(300);
    ok((await mass(p)).leise, n + ': Vorlesen wieder an → Text tritt wieder zurück');
    ok(errs.length === 0, n + ': keine Skriptfehler ' + errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(f ? f + ' Fehler' : 'Alles gut'); process.exit(f ? 1 : 0);
})();
