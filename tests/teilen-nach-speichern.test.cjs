// UNICORN-463 Punkt 1: Nach „Speichern und teilen“ stehen die Links zum Teilen gleich da (Einladung, Tablet, Vorausgeher),
// der erste mit Fokus, ohne weiteren Tipp. Vorher stand nur „Gespeichert. Jetzt könnt ihr die Links teilen.“
// Randfälle: Party ohne Vorausgeher (nur zwei Knöpfe), noch nicht gespeichert (keine Knöpfe), Neuladen (Knöpfe bleiben),
// fremde Party über einen Link (keine Knöpfe), Speichern klappt nicht (keine Knöpfe, klarer Satz).
const { chromium } = require('playwright');
const B = '' + (process.env.BASIS || 'http://localhost:8765') + '/app/';
let fehler = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) fehler++; };
const PLAN = { format: 1, thema: 'einhorn', stationen: [{ lat: 53.55, lon: 9.99 }, { lat: 53.551, lon: 9.991 }, { lat: 53.552, lon: 9.992 }], strecke: 900, adresse: 'Musterweg 1' };
const in20 = () => { const d = new Date(Date.now() + 20 * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const PARTY = h => ({ format: 1, thema: 'einhorn', kind: { name: 'Mia', alter: 6 }, datum: in20(), start: '15:00', kinder: 6, helfer: h, vorausgeher: h >= 2, ort: 'draussen', planB: true, ausdrucke: true, erledigt: {}, einkauf: {} });

(async () => {
  const b = await chromium.launch(), errs = [];
  async function geraet(party, opt) {
    opt = opt || {};
    const N = require('./konto-nachbau.cjs')();
    const c = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true });
    await c.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(N.url), r => r.abort());
    await N.route(c);
    if (opt.kaputt) await c.route(N.url + '/rest/v1/parties**', r => r.fulfill({ status: 500, body: '' }));   // nach N.route: die spätere Regel gilt
    await c.addInitScript(([pa, pl]) => {
      window.KONTO_TEST = { url: 'https://test.supabase.co', key: 'anon' };
      if (sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init', '1');
      localStorage.clear(); localStorage.setItem('sj.party.einhorn', JSON.stringify(pa)); localStorage.setItem('sj.plan.einhorn', JSON.stringify(pl));
    }, [party, PLAN]);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
    await p.goto(B + 'party.html?thema=einhorn');
    await p.waitForSelector('button:has-text("Speichern und teilen")', { timeout: 15000 });
    return { c, p, N };
  }
  async function speichern(p) {
    await p.locator('button:has-text("Speichern und teilen")').first().click();
    await p.waitForSelector('#kd-mail', { timeout: 10000 }); await p.fill('#kd-mail', 'probe@example.org'); await p.click('#kd-los');
    await p.waitForSelector('#kd-code', { timeout: 10000 }); await p.fill('#kd-code', '123456'); await p.click('#kd-ok');
    await p.waitForFunction(() => window.Konto && Konto.angemeldet(), null, { timeout: 15000 });
    await p.waitForFunction(() => !document.querySelector('dialog.konto-dlg[open]'), null, { timeout: 15000 }).catch(() => {});
  }
  const knoepfe = p => p.$$eval('[data-teile]', l => l.filter(x => x.offsetParent).map(x => x.getAttribute('data-teile')));

  // 1) Mit Vorausgeher: drei Knöpfe, der erste hat den Fokus, nichts ragt heraus (C7)
  {
    const { c, p } = await geraet(PARTY(2));
    ok((await knoepfe(p)).length === 0, 'vor dem Speichern: keine Teilen-Knöpfe');
    await speichern(p);
    await p.waitForSelector('[data-teile]', { timeout: 15000 }).catch(() => {});
    const k = await knoepfe(p);
    ok(k.join(',') === 'gast,tablet,vg', 'nach dem Speichern drei Teilen-Knöpfe ohne weiteren Tipp (' + k.join(',') + ')');
    await p.waitForFunction(() => document.activeElement && document.activeElement.getAttribute('data-teile') === 'gast', null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-teile')) === 'gast', 'Fokus auf „Einladung teilen“');
    const im = await p.$eval('[data-teile="gast"]', x => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).catch(() => false);
    ok(im, 'erster Knopf ist im Bild');
    const breit = await p.evaluate(() => [...document.querySelectorAll('[data-teile]')].every(x => x.getBoundingClientRect().right <= innerWidth + 0.5) && document.documentElement.scrollWidth <= innerWidth);
    ok(breit, 'bei 390 px ragt nichts heraus');
    // Tipp auf „Tablet“ teilt den Tablet-Link (Zwischenablage, weil der Testbrowser kein Teilen-Blatt hat)
    await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(B).origin }).catch(() => {});
    await p.click('[data-teile="tablet"]');
    await p.waitForFunction(() => /Link kopiert/.test(document.body.innerText), null, { timeout: 5000 }).catch(() => {});
    const kopiert = await p.evaluate(() => navigator.clipboard.readText().catch(() => '')).catch(() => '');
    ok(/spiel|#|\?/.test(kopiert) && kopiert.length > 20, 'Tablet-Knopf kopiert den Tablet-Link');
    // Neuladen: die Knöpfe bleiben, ohne Fokus-Sprung
    await p.reload(); await p.waitForSelector('[data-teile]', { timeout: 15000 }).catch(() => {});
    ok((await knoepfe(p)).length === 3, 'nach dem Neuladen stehen die drei Knöpfe weiter da');
    await p.screenshot({ path: require('path').join(process.env.BILDER || require('os').tmpdir(), 'teilen-nach-speichern.png') }).catch(() => {});
    await c.close();
  }
  // 2) Ohne Vorausgeher (ein Erwachsener): zwei Knöpfe
  {
    const { c, p } = await geraet(PARTY(1));
    await speichern(p);
    await p.waitForSelector('[data-teile]', { timeout: 15000 }).catch(() => {});
    const k = await knoepfe(p);
    ok(k.join(',') === 'gast,tablet', 'ohne Vorausgeher: zwei Knöpfe (' + k.join(',') + ')');
    await c.close();
  }
  // 3) Speichern klappt nicht: keine Knöpfe, klarer Satz
  {
    const { c, p } = await geraet(PARTY(2), { kaputt: true });
    await speichern(p);
    await p.waitForTimeout(800);
    ok((await knoepfe(p)).length === 0, 'Speichern schlägt fehl: keine Teilen-Knöpfe');
    ok(/Nicht gespeichert|Das ging nicht/.test(await p.locator('body').innerText()), 'Speichern schlägt fehl: klarer Satz');
    await c.close();
  }
  // 4) Fremde Party: keine Knöpfe
  {
    const f = Object.assign(PARTY(2), { fremd: true });
    const N = require('./konto-nachbau.cjs')();
    const c = await b.newContext({ viewport: { width: 390, height: 664 } });
    await c.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(N.url), r => r.abort());
    await N.route(c);
    await c.addInitScript(([pa, pl]) => { window.KONTO_TEST = { url: 'https://test.supabase.co', key: 'anon' }; localStorage.setItem('sj.party.einhorn', JSON.stringify(pa)); localStorage.setItem('sj.plan.einhorn', JSON.stringify(pl)); }, [f, PLAN]);
    const p = await c.newPage(); await p.goto(B + 'party.html?thema=einhorn'); await p.waitForSelector('h1', { timeout: 10000 });
    ok((await knoepfe(p)).length === 0, 'fremde Party: keine Teilen-Knöpfe');
    await c.close();
  }
  ok(errs.length === 0, 'keine Seitenfehler ' + errs.slice(0, 3).join(' | '));
  console.log(fehler ? fehler + ' FEHLER' : 'ALLES OK'); await b.close(); process.exit(fehler ? 1 : 0);
})();
