// UNICORN-486 (Felix, 28.12.: „generell sollte es immer eine Möglichkeit geben, Schatzweg weiterzuempfehlen, via WhatsApp etc.“), Regel A14.
// Jede Seite für Eltern hat „Weitersagen“ in der Zeile „Rechtliches“; größer steht es auf der Startseite, der Seite des Abenteuers, am Ende der Tour auf Papier und nach der Party.
// Der Text nennt nie Kind, Datum oder Ort der Party, der Link trägt nur die Herkunft. Die Ansichten für Kinder haben es nicht.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const W = process.env.BASIS || 'http://localhost:8765', repo = path.join(__dirname, '..');
let f = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) f++; };
const katalog = JSON.parse(fs.readFileSync(repo + '/app/themen/index.json', 'utf8')).themen;
const frei = katalog.filter(t => t.status === 'verfuegbar'), spielbar = frei.filter(t => t.art !== 'geschichten').map(t => t.id);
const quelle = fs.readFileSync(repo + '/app/weitersagen.js', 'utf8');
const gestern = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const PLAN = t => ({ format: 1, thema: t, variante: 'a', kinder: 7, kartenDa: 1, strecke: 800, stationen: Array.from({ length: 7 }, (_, i) => ({ lat: 53.55 + i * .0006, lng: 9.95, name: i ? 'Geheimplatz ' + i : 'Haustür' })) });
const PARTY = (t, dazu) => Object.assign({ format: 1, thema: t, kind: { name: 'Zottelinchen', alter: 5 }, datum: gestern, start: '15:00', kinder: 7, helfer: 2, ort: 'draussen', erledigt: {}, einkauf: {}, material: 'papier' }, dazu);
(async () => {
  // 0. Daten
  const themen = eval('(' + quelle.match(/THEMEN=(\{[^}]*\})/)[1] + ')');
  ok(spielbar.length >= 4 && frei.every(t => themen[t.id]), 'Jedes freigeschaltete Abenteuer hat seinen Namen im Text (' + frei.filter(t => !themen[t.id]).map(t => t.id).join(', ') + ')');
  for (const d of ['spiel.html', 'wichtel-kind.html', 'vorschau.html']) { if (!fs.existsSync(repo + '/app/' + d)) continue; const s = fs.readFileSync(repo + '/app/' + d, 'utf8'); ok(!/weitersagen\.js|recht\.js/.test(s), 'app/' + d + ' (Ansicht für Kinder) hat kein Weitersagen'); }

  const b = await chromium.launch(), fehler = [];
  const seite = async (daten, teilen) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
    await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await c.addInitScript(([d, t]) => { window.__ev = []; window.marketer = { track: (n, p) => window.__ev.push([n, p]) }; window.KONTO_TEST = { url: '', key: '' };
      if (t) navigator.share = o => { window.__geteilt = o; return Promise.resolve(); }; else { try { delete Navigator.prototype.share; } catch (e) {} }
      for (const k in d) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(d[k])); }, [daten || {}, !!teilen]);
    const p = await c.newPage(); p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message)); return p;
  };
  const dialog = p => p.evaluate(() => { const d = document.querySelector('dialog.ws-dlg'); if (!d || !d.open) return null; const wa = d.querySelector('[data-weg="whatsapp"]'), q = wa.href.split('?text=');
    const r = d.getBoundingClientRect(); return { ziel: q[0], wa: decodeURIComponent(q[1]), mail: decodeURIComponent(d.querySelector('[data-weg="mail"]').href), text: d.innerText, breit: r.left >= -1 && r.right <= innerWidth + 1, hoch: [...d.querySelectorAll('.ws-l>*')].every(x => x.getBoundingClientRect().height >= 44) }; });

  // 1. In der Zeile „Rechtliches“ auf allen Seiten für Eltern
  const eltern = ['/', '/einhorn/', '/piraten/', '/dino/', '/ritter/', '/wichtel/', '/ideen/', '/ideen/schatzsuche-kindergeburtstag.html', '/app/', '/app/einstellungen.html', '/app/wichtel.html', '/app/papier.html?thema=einhorn', '/app/vorlesen.html?thema=einhorn', '/app/planer.html?thema=einhorn', '/app/party.html?thema=einhorn'];
  for (const u of eltern) {
    const p = await seite({ 'sj.party.einhorn': PARTY('einhorn'), 'sj.plan.einhorn': PLAN('einhorn') }); await p.goto(W + u); await p.waitForTimeout(700);
    const n = await p.locator('[data-weitersagen]').count(); ok(n >= 1, u + ' bietet „Weitersagen“ an (' + n + ')'); await p.context().close();
  }

  // 2. Startseite: Knopf öffnet die Auswahl, der Link trägt die Herkunft
  let p = await seite(); await p.goto(W + '/'); await p.waitForTimeout(500);
  await p.locator('button[data-weitersagen="start"]').first().click(); let d = await dialog(p);
  ok(d && d.ziel === 'https://wa.me/' && d.wa.endsWith('https://schatzweg.de/?utm_source=empfehlung&utm_campaign=weitersagen&utm_content=start'), 'Startseite: WhatsApp öffnet mit Text und Link zur Startseite');
  ok(d && /^mailto:\?subject=.+body=/.test(d.mail) && /utm_source=empfehlung/.test(d.mail), 'E-Mail bringt Betreff, Text und Link mit');
  ok(d && d.breit && d.hoch, 'Die Auswahl passt auf 390 px, jeder Knopf ist mindestens 44 px hoch');
  ok(d && !/Andere App/.test(d.text), 'Ohne Teilen-Menü im Browser gibt es „Andere App“ nicht');
  await p.click('.ws-dlg [data-weg="link"]'); await p.waitForTimeout(200);
  ok(/utm_content=start/.test(await p.evaluate(() => navigator.clipboard.readText())) && /kopiert/i.test(await p.textContent('.ws-ok')), '„Link kopieren“ kopiert den Link und sagt es');
  const ev = await p.evaluate(() => window.__ev.filter(e => e[0] === 'schatzweg_shared'));
  ok(ev.length === 1 && ev[0][1].ort === 'start' && ev[0][1].weg === 'link' && Object.keys(ev[0][1]).sort().join() === 'ort,thema,weg', 'Gezählt wird nur Ort, Weg und Thema (' + JSON.stringify(ev) + ')');
  await p.click('.ws-dlg .ws-zu'); ok(await dialog(p) === null, '× schließt die Auswahl'); await p.context().close();

  // 3. Mit Teilen-Menü (Handy): „Andere App“
  p = await seite({}, true); await p.goto(W + '/einhorn/'); await p.waitForTimeout(500); await p.locator('[data-weitersagen]').last().click(); d = await dialog(p);
  ok(d && /Andere App/.test(d.text) && /schatzweg\.de\/einhorn\/\?utm_source=empfehlung/.test(d.wa) && /Einhorn-Schatzsuche/.test(d.wa), 'Landingpage: Link und Text nennen die Einhorn-Schatzsuche, am Handy gibt es „Andere App“');
  await p.click('.ws-dlg [data-weg="menue"]'); await p.waitForTimeout(200); ok(/schatzweg\.de\/einhorn\//.test(await p.evaluate(() => (window.__geteilt || {}).url || (window.__geteilt || {}).text || '')), '„Andere App“ reicht den Link ans Teilen-Menü weiter'); await p.context().close();

  // 4. Nach der Party: Weitersagen und die nächste Schatzsuche; nie etwas über die eigene Party
  for (const t of spielbar) {
    p = await seite({ ['sj.party.' + t]: PARTY(t), ['sj.plan.' + t]: PLAN(t) }); await p.goto(W + '/app/party.html?thema=' + t); await p.waitForSelector('#weitersagen-karte');
    const k = await p.evaluate(() => ({ t: document.getElementById('weitersagen-karte').innerText, l: [...document.querySelectorAll('#weitersagen-karte a')].map(a => a.getAttribute('href')), danke: document.getElementById('nach-der-party').innerText }));
    ok(k.l.length === spielbar.length - 1 && !k.l.some(h => h.includes('/' + t) || h.includes('thema=' + t)), t + ': „Fürs nächste Mal“ zeigt die anderen Schatzsuchen (' + k.l.length + ')');
    ok(!/direkt aus dem Spiel/.test(k.danke), t + ': auf Papier ist kein Gruppenfoto „aus dem Spiel“ versprochen');
    await p.click('#weitersagen-karte [data-weitersagen]'); d = await dialog(p);
    ok(d && !/Zottelinchen|Geheimplatz|53\.55|9\.95/.test(d.wa + d.mail) && !d.wa.includes(gestern), t + ': Text und Link verraten nichts über Kind, Ort oder Datum');
    await p.context().close();
  }
  p = await seite({ 'sj.party.einhorn': PARTY('einhorn', { material: 'gemischt' }), 'sj.plan.einhorn': PLAN('einhorn') }); await p.goto(W + '/app/party.html?thema=einhorn'); await p.waitForSelector('#nach-der-party');
  ok(/direkt aus dem Spiel/.test(await p.innerText('#nach-der-party')), 'Mit Tablet bleibt der Hinweis auf das Gruppenfoto'); await p.context().close();

  // 5. Ende der Tour auf Papier
  p = await seite({ 'sj.plan.piraten': PLAN('piraten') }); await p.goto(W + '/app/vorlesen.html?thema=piraten'); await p.waitForTimeout(700);
  ok(await p.locator('[data-weitersagen="tour-ende"]').count() === 0 || !(await p.locator('[data-weitersagen="tour-ende"]').isVisible()), 'Beim Vorlesen steht „Weitersagen“ nicht im Weg');
  for (let i = 0; i < 12 && !(await p.locator('[data-weitersagen="tour-ende"]').count() && await p.locator('[data-weitersagen="tour-ende"]').isVisible()); i++) { if (!(await p.locator('#vl-weiter').isVisible())) break; await p.click('#vl-weiter'); await p.waitForTimeout(150); }
  if (await p.locator('#vl-ja').count()) await p.click('#vl-ja');   // in Sekunden durchgetippt: die Seite fragt nach (UNICORN-529)
  await p.click('[data-weitersagen="tour-ende"]'); d = await dialog(p); ok(d && /unsere eigene Straße/.test(d.wa) && /schatzweg\.de\/piraten\//.test(d.wa), 'Ende der Tour auf Papier: „Weitersagen“ mit dem Satz für danach'); await p.context().close();

  ok(!fehler.length, 'Keine Fehler auf den Seiten ' + fehler.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? f + ' FEHLER' : 'alles ok'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FEHLER Abbruch: ' + e.message); process.exit(1); });
