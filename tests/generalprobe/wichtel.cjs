// Generalprobe Wichtel Bommi (UNICORN-151): der ganze Weg der Eltern auf schatzweg.de im Handy-Format, als wiederholbarer Prüflauf.
// Läuft in GitHub Actions (Workflow „Generalprobe“), weil die geplanten Läufe schatzweg.de nicht erreichen.
// Jeder Schritt meldet grün, rot oder offen (offen = gibt es noch nicht oder Voraussetzung fehlt). Rot → Lauf schlägt fehl.
//
//   BASIS    Adresse, Standard https://schatzweg.de (lokal: http://localhost:8765)
//   AUSGABE  Ordner für Ergebnis (ergebnis.json, ergebnis.md) und Bilder
//   ACTIONS_ID_TOKEN_REQUEST_URL/_TOKEN  stellt GitHub bereit (permissions: id-token: write). Damit holt der Lauf
//            bei der Edge Function „pruef-anmeldung“ einen Code für das Testkonto, ohne Postfach und ohne Schlüssel.
//
// Die Anfrage „Code schicken“ fängt der Lauf ab: Es geht keine Mail raus. Den Code liefert die Edge Function.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const H = require('../haenger.cjs');
const BASIS = (process.env.BASIS || 'https://schatzweg.de').replace(/\/$/, '');
const FAMILIE_PROBE = 'f-generalprobe';   // feste Kennung der Generalprobe im Feedback-Link (UNICORN-223), Muster f-[a-z0-9]{6,20}
const AUS = process.env.AUSGABE || path.join(require('os').tmpdir(), 'generalprobe');
const SUPA = 'https://fsqnzmwuojngopffcxso.supabase.co';
const MESSUNG = 'efdjomgubucdnvgtuqmp.supabase.co';
const HANDY = devices['iPhone 13'];
// Jeder Aufruf einer Seite mit Messung (Landingpage, Wichtel-App) trägt ?pruefung=praxis, damit Marketer die Probe sicher aus dem Dashboard lässt (UNICORN-239, MAR-99).
const PRAXIS = '?pruefung=praxis';
fs.mkdirSync(AUS, { recursive: true });
// Hänger (UNICORN-329): festhalten, welche Datei hing, einmal neu versuchen. In die Tabelle „fehler“ nur im echten Lauf gegen schatzweg.de.
const S = H.sammler({ seite: '/generalprobe', quelle: 'tests/generalprobe/wichtel.cjs', an: !!process.env.GITHUB_ACTIONS && BASIS === 'https://schatzweg.de' });
const beobachtet = [];
function beobachte(p) { const b = H.seiteBeobachten(p, S); beobachtet.push(b); p.on('close', () => beobachtet.splice(beobachtet.indexOf(b), 1)); }

const ergebnis = [];
function melde(schritt, stand, info) { ergebnis.push({ schritt, stand, info: info || '' }); console.log({ gruen: 'grün ', rot: 'ROT  ', offen: 'offen' }[stand] + ' ' + schritt + (info ? ' · ' + info : '')); }
async function schritt(name, fn) {
  const vorher = S.liste.length;
  const neu = () => S.liste.slice(vorher);
  try {
    const r = await fn();
    if (r && r.offen) melde(name, 'offen', r.offen);
    else melde(name, 'gruen', [r && r.info, neu().length && 'Hänger, zweiter Versuch ok: ' + neu().join(' | ')].filter(Boolean).join(' · '));
    return true;
  } catch (e) {
    if (H.istZeit(e)) for (const d of beobachtet.flatMap(x => x.haengend(5000)).slice(0, 3)) await S.fest(d);   // auch wenn ein Warten im Schritt abläuft
    melde(name, 'rot', String(e && e.message || e).split('\n')[0].slice(0, 200) + (neu().length ? ' · Hänger: ' + neu().join(' | ') : '')); return false;
  }
}
function pruefe(c, t) { if (!c) throw new Error(t); }

async function codeHolen() {
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) return { offen: 'kein Ausweis von GitHub (nur im Workflow „Generalprobe“ auf main)' };
  const a = await fetch(u + '&audience=schatzweg-generalprobe', { headers: { Authorization: 'Bearer ' + t } }).then(r => r.json());
  const r = await fetch(SUPA + '/functions/v1/pruef-anmeldung', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ausweis: a.value }) });
  if (r.status === 404) return { offen: 'Edge Function „pruef-anmeldung“ ist noch nicht in Supabase (Handgriff in COO-19)' };
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.code) throw new Error('pruef-anmeldung antwortet ' + r.status + ' ' + (j.fehler || ''));
  return j;
}

(async () => {
  const b = await chromium.launch();
  const fehler = [];
  async function geraet(lokal) {
    const c = await b.newContext({ ...HANDY, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const otp = [], mess = [];
    await c.route(SUPA + '/auth/v1/otp**', r => { otp.push(r.request().postData()); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });   // keine echte Mail
    c.on('request', q => { const d = q.postData() || ''; if (q.method() === 'POST' && (q.url().includes(MESSUNG) || /wichtel_|signup/.test(d))) mess.push(d); });   // m.js, sonst Konto.mkMelden
    if (lokal) await c.addInitScript(o => { if (!sessionStorage.getItem('gp')) { sessionStorage.setItem('gp', '1'); for (const k in o) localStorage.setItem(k, o[k]); } }, lokal);
    // Frage nach Cookies schon mit „Ablehnen“ beantwortet: Der Banner steht nicht im Weg, und Prüfläufe zählen nie bei Google (app/einwilligung.js)
    await c.addInitScript(() => { try { if (!localStorage.getItem('sj.einwilligung')) localStorage.setItem('sj.einwilligung', JSON.stringify({ v: 1, ja: false, am: new Date().toISOString() })); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message));
    beobachte(p);
    return { c, p, otp, mess };
  }
  const bild = (p, n) => p.screenshot({ path: path.join(AUS, n + '.png') }).catch(() => {});
  // Buch bis zur Schluss-Seite blättern (UNICORN-180/186: nach Bild 5 kommt die Schluss-Seite #ende). Geht auch mit der alten Ansicht (#ende am Bild 5).
  async function bisZumSchluss(q) {
    for (let i = 0; i < 7 && !(await q.locator('#ende').isVisible()); i++) { if (await q.locator('#weiter').isEnabled()) await q.click('#weiter'); await q.waitForTimeout(350); }
  }
  const breit = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  // Video bis zum Ende abspielen (stumm, 16-fach schnell; Spulen geht am lokalen Server nicht) und Messung Start/Ende im Format video prüfen (UNICORN-140).
  async function videoBisEnde(G, nr) {
    const ok = await G.p.evaluate(() => new Promise(r => { const v = document.getElementById('video'); const t = setTimeout(() => r(false), 20000);
      v.addEventListener('ended', () => { clearTimeout(t); r(true); }, { once: true });
      v.muted = true; v.playbackRate = 16; const q = v.play(); if (q && q.catch) q.catch(() => { clearTimeout(t); r(false); }); }));
    pruefe(ok, 'Video ' + nr + ' spielt nicht bis zum Ende');
    await G.p.waitForSelector('#s-bilder:not([hidden])', { timeout: 5000 });
    await G.p.waitForTimeout(800);
    const neu = await G.p.evaluate(n => (window.wichtelMessung || []).filter(e => e.props && e.props.format === 'video' && e.props.geschichte === n).map(e => e.name), nr);   // wie im Schritt Feedback, geht auch lokal
    pruefe(neu.includes('wichtel_story_started'), 'Messung: Video ' + nr + ' gestartet fehlt');
    pruefe(neu.includes('wichtel_story_completed'), 'Messung: Video ' + nr + ' zu Ende fehlt');
  }

  const A = await geraet();
  const p = A.p;
  let gewaehlt = 0;

  await schritt('Landingpage: Trailer oben und Vorschaubild für WhatsApp (MAR-75)', async () => {
    const vorher = A.mess.length;
    const r = await p.goto(BASIS + '/wichtel/' + PRAXIS); pruefe(r && r.ok(), 'Landingpage HTTP ' + (r && r.status()));
    pruefe(await p.locator('section.held video#trailer').count() === 1, 'Trailer fehlt oben auf /wichtel/');
    const codes = [];
    for (const [pfad, typ] of [['/app/themen/wichtel/trailer.mp4', 'video/mp4'], ['/wichtel/teilen.jpg', 'image/jpeg'], ['/app/themen/wichtel/einstieg.jpg', 'image/jpeg']]) {
      const a = await p.request.fetch(BASIS + pfad, { method: 'HEAD' });
      const ct = a.headers()['content-type'] || '';
      pruefe(a.ok() && ct.startsWith(typ), pfad + ' ' + a.status() + ' ' + ct);
      codes.push(pfad + ' ' + a.status() + ' ' + ct);
    }
    const og = await p.locator('meta[property="og:image"]').getAttribute('content');
    pruefe(og === 'https://schatzweg.de/wichtel/teilen.jpg', 'og:image ist ' + og);
    await p.waitForTimeout(1000);
    const visits = A.mess.slice(vorher).filter(d => /visit/.test(d));
    return { info: codes.join(' · ') + ' · visit mit praxis: ' + visits.filter(d => /praxis/.test(d)).length + '/' + visits.length };
  });

  // Landingpages der freigeschalteten Abenteuer (UNICORN-330, MAR-108). Neues Abenteuer (Detektiv): beim Freischalten eine Zeile dazu.
  for (const [name, pfad, thema, ticket] of [
    ['Piraten', '/piraten/', 'piraten', 'MAR-108'],
    ['Dino', '/dino/', 'dino', 'MAR-137'],
    ['Drache', '/ritter/', 'ritter', 'MAR-139'],
  ]) await schritt('Landingpage ' + name + ': online und Besuch gemessen (' + ticket + ')', async () => {
    const G = await geraet();
    try {
      // Auf die Antwort warten, nicht nur auf das Absenden: Wer den Browser vorher schließt, bricht den Besuch ab (UNICORN-332).
      const antwort = G.p.waitForResponse(a => a.request().method() === 'POST' && a.url().includes(MESSUNG) && /"name":"visit"/.test(a.request().postData() || '') && /praxis/.test(a.request().postData() || ''), { timeout: 0 }).catch(() => null);
      const r = await G.p.goto(BASIS + pfad + PRAXIS); pruefe(r && r.ok(), 'Landingpage HTTP ' + (r && r.status()));
      pruefe(await G.p.locator('a.cta[href*="thema=' + thema + '"]').count() > 0, 'Hauptknopf zur Schatzsuche „' + thema + '“ fehlt');
      const visits = () => G.mess.filter(d => /visit/.test(d) && /praxis/.test(d));
      for (let i = 0; i < 10 && !visits().length; i++) await G.p.waitForTimeout(500);
      if (!visits().length && BASIS !== 'https://schatzweg.de' && !(await G.p.evaluate(() => !!window.marketer))) return { offen: 'Messung lokal nicht geladen (m.js), Seite und Hauptknopf ok' };
      pruefe(visits().length > 0, 'kein Besuch mit praxis gesendet');
      const a = await Promise.race([antwort, new Promise(f => setTimeout(f, 10000, null))]);
      if (!(a && a.status() === 200) && BASIS !== 'https://schatzweg.de') return { offen: 'Messung nimmt lokale Besuche nicht an, Seite und Hauptknopf ok' };
      pruefe(a && a.status() === 200, 'Besuch nicht angenommen: ' + (a ? a.status() : 'keine Antwort'));   // 202 = angenommen, aber nicht gespeichert (Verdacht auf Bot)
      return { info: 'visit mit praxis: ' + visits().length + ', Status ' + a.status() + ' um ' + new Date().toISOString().slice(11, 19) + ' UTC' };
    } finally { await G.c.close(); }
  });

  await schritt('Landingpage: „Kurz reinhören“ lädt Ton erst beim Tippen und misst hoerprobe_played (MAR-88)', async () => {   // UNICORN-206
    const ton = [];
    const hoer = q => { if (/\.mp3(\?|$)/.test(q.url())) ton.push(q.url()); };
    p.on('request', hoer);
    try {
      const r = await p.goto(BASIS + '/wichtel/' + PRAXIS); pruefe(r && r.ok(), 'Landingpage HTTP ' + (r && r.status()));
      pruefe(await p.locator('.kacheln .hoer').count() === 8, 'nicht 8 Knöpfe „Kurz reinhören“');
      pruefe(await p.locator('.kacheln img[loading="lazy"]').count() === 8, 'nicht 8 Kachelbilder mit loading=lazy');
      await p.waitForTimeout(800);
      pruefe(ton.length === 0, 'Ton lädt schon vor dem Tippen: ' + ton[0]);
      const vorher = A.mess.length;
      const k = p.locator('.kacheln .hoer').first();
      await k.scrollIntoViewIfNeeded();
      await k.click();
      await p.waitForTimeout(1500);
      pruefe(ton.length > 0, 'Ton lädt nach dem Tippen nicht');
      const src = await k.getAttribute('data-src');
      const a = await p.request.fetch(BASIS + src, { method: 'HEAD' });
      pruefe(a.ok() && (a.headers()['content-type'] || '').startsWith('audio/'), src + ' ' + a.status());
      const neu = A.mess.slice(vorher).join(' ');
      const gemessen = /hoerprobe_played/.test(neu) && /wichtel/.test(neu);
      await k.click();   // wieder aus
      pruefe(await k.getAttribute('aria-pressed') === 'false', 'zweites Tippen hält den Ton nicht an');
      if (!gemessen && !/^https:\/\/schatzweg\.de$/.test(BASIS) && !(await p.evaluate(() => !!window.marketer))) return { offen: 'Messung lokal nicht geladen (m.js), Ton ok: ' + src };
      pruefe(gemessen, 'hoerprobe_played mit produkt wichtel nicht gesendet');
      return { info: src + ' ' + a.status() + ', hoerprobe_played gesendet' };
    } finally { p.off('request', hoer); }
  });

  await schritt('Landingpage: „Alle 8 Geschichten planen“ führt zur Auswahl', async () => {
    const r = await p.goto(BASIS + '/wichtel/' + PRAXIS); pruefe(r && r.ok(), 'Landingpage HTTP ' + (r && r.status()));
    await p.$eval('a.zweit', a => { const u = new URL(a.href); u.searchParams.set('pruefung', 'praxis'); a.href = u.href; });   // Knopf trägt praxis weiter in die App (UNICORN-239)
    await p.click('a.zweit'); await p.waitForSelector('#pakete button', { timeout: 15000 });
    await bild(p, '1-auswahl');
  });

  await schritt('Auswahl und Zeitplan (Paket Ganz, gemischt)', async () => {
    if (!(await p.locator('#pakete button').count())) { await p.goto(BASIS + '/app/wichtel.html' + PRAXIS); await p.click('#los'); }
    await p.click('[data-paket=ganz]');
    gewaehlt = await p.locator('#geschichten input:checked').count();
    pruefe(gewaehlt === 8, 'Ganz wählt ' + gewaehlt + ' statt 8');
    await p.click('#s-auswahl [data-weiter]'); await p.click('[data-szenario=gemischt]'); await p.click('#s-szenario [data-weiter]');
    pruefe(await p.locator('#plan li').count() === 8, 'Zeitplan ohne 8 Zeilen');
    const t = await p.locator('#s-plan').innerText();
    pruefe(/Bestellen bis/.test(t) && /Basteln bis/.test(t), '„Bestellen bis“ oder „Basteln bis“ fehlt');
    pruefe(await breit(p), 'Seite ragt seitlich heraus');
    await bild(p, '2-zeitplan');
    return { info: '8 Geschichten im Plan' };
  });

  await schritt('Material besorgen und Druckvorlagen', async () => {
    await p.click('#material'); await p.waitForSelector('#s-material:not([hidden])');
    const amazon = await p.locator('#s-material a[href*="amazon.de"]').count();
    pruefe(amazon > 0, 'keine Amazon-Links');
    const pdf = await p.request.get(BASIS + '/app/themen/wichtel/druckvorlagen.pdf');
    pruefe(pdf.ok() && (pdf.headers()['content-type'] || '').includes('pdf'), 'Druckvorlagen-PDF HTTP ' + pdf.status());
    await bild(p, '3-material');
    return { info: amazon + ' Amazon-Links, PDF da' };
  });

  await schritt('Geschichte 1 ohne Konto: Video und Bildergeschichte, Messung mit ?pruefung=praxis', async () => {
    await p.goto(BASIS + '/app/wichtel-kind.html?nr=1&pruefung=praxis');
    await p.waitForSelector('#s-video:not([hidden])', { timeout: 15000 });
    const v = await p.evaluate(() => new Promise(r => { const v = document.getElementById('video'); const t = setTimeout(() => r({ ok: v.readyState >= 1, d: v.duration, w: v.videoWidth, h: v.videoHeight }), 15000);
      if (v.readyState >= 1) { clearTimeout(t); r({ ok: true, d: v.duration, w: v.videoWidth, h: v.videoHeight }); } else v.addEventListener('loadedmetadata', () => { clearTimeout(t); r({ ok: true, d: v.duration, w: v.videoWidth, h: v.videoHeight }); }); }));
    pruefe(v.ok && v.d > 20, 'Video lädt nicht');
    pruefe(v.h > v.w, 'Video nicht hochkant');
    await videoBisEnde(A, 1);
    await p.goto(BASIS + '/app/wichtel-kind.html?nr=1&ab=bilder&pruefung=praxis'); await p.waitForSelector('#s-bilder:not([hidden])', { timeout: 15000 });
    await bisZumSchluss(p);
    await p.waitForSelector('#ende:not([hidden])', { timeout: 5000 });
    pruefe(await p.locator('#fertig').isVisible() && await p.locator('#noch-einmal').isVisible(), 'Schluss-Seite ohne „Fertig“ oder „Noch einmal“');   // UNICORN-186
    await bild(p, '4-geschichte1-ende');
    await p.waitForTimeout(2500);
    const m = A.mess.join('\n');
    pruefe(/wichtel_story_started/.test(m) && /wichtel_story_completed/.test(m), 'Messung: Start/Ende nicht gesendet');
    pruefe(/praxis/.test(m), 'Messung ohne Markierung praxis');
    return { info: 'Video ' + Math.round(v.d) + ' s, ' + A.mess.length + ' Messpunkte' };
  });

  await schritt('Geschichten 2 bis 8: alle Dateien erreichbar (Video, 5 Bilder, 5 Töne)', async () => {
    const fehlt = [];
    for (let nr = 2; nr <= 8; nr++) {
      const m = await p.evaluate(n => WichtelKern.medien(n), nr);
      for (const d of [m.video, ...m.bilder.flatMap(x => [x.bild, x.ton])]) {
        const r = await p.request.fetch(BASIS + '/app/' + d, { method: 'HEAD' });
        if (!r.ok()) fehlt.push(d + ' ' + r.status());
      }
    }
    pruefe(!fehlt.length, fehlt.length + ' fehlen: ' + fehlt.slice(0, 3).join(', '));
    return { info: '77 Dateien' };
  });

  await schritt('Geschichte 2 ohne Konto: Schranke „Bommi bleibt bei euch“', async () => {
    await p.goto(BASIS + '/app/wichtel-kind.html?nr=2&pruefung=praxis'); await p.waitForSelector('#s-schranke:not([hidden])', { timeout: 15000 });
    pruefe(!(await p.locator('#erinnern').isChecked()), 'Häkchen vorausgewählt');
    pruefe(await breit(p), 'Schranke ragt seitlich heraus');
    await bild(p, '5-schranke');
  });

  let angemeldet = false;
  await schritt('Anmeldung mit Testkonto (Code ohne Postfach)', async () => {
    const z = await codeHolen(); if (z.offen) return z;
    await p.click('#anmelden');
    await p.waitForSelector('#kd-mail'); await p.fill('#kd-mail', z.email); await p.click('#kd-los');
    await p.waitForSelector('#kd-code'); pruefe(A.otp.length === 1, '„Code schicken“ nicht ausgelöst');
    await p.fill('#kd-code', z.code); await p.click('#kd-ok');
    await p.waitForSelector('#s-video:not([hidden]), #s-bilder:not([hidden])', { timeout: 20000 });
    angemeldet = true; await bild(p, '6-angemeldet');
    return { info: 'Geschichte 2 startet nach der Anmeldung' };
  });

  await schritt('Geschichten 2 bis 8 angemeldet: Video und Bildergeschichte bis zum Ende, Messung je Format', async () => {
    if (!angemeldet) return { offen: 'braucht die Anmeldung' };
    for (let nr = 2; nr <= 8; nr++) {
      await p.goto(BASIS + '/app/wichtel-kind.html?nr=' + nr + '&pruefung=praxis'); await p.waitForSelector('#s-video:not([hidden])', { timeout: 15000 });
      const ok = await p.evaluate(() => new Promise(r => { const v = document.getElementById('video'); if (v.readyState >= 1) return r(true); v.addEventListener('loadedmetadata', () => r(true)); setTimeout(() => r(false), 15000); }));
      pruefe(ok, 'Video ' + nr + ' lädt nicht');
      await videoBisEnde(A, nr);
      await p.goto(BASIS + '/app/wichtel-kind.html?nr=' + nr + '&ab=bilder&pruefung=praxis'); await p.waitForSelector('#s-bilder:not([hidden])', { timeout: 15000 });
      pruefe(!(await p.locator('#s-schranke').isVisible()), 'Schranke trotz Anmeldung bei ' + nr);
      await bisZumSchluss(p);
      await p.waitForSelector('#ende:not([hidden])', { timeout: 5000 });
    }
    await p.waitForTimeout(2000);
    return { info: '7 Geschichten, Video und Bilder je mit Messung' };
  });

  await schritt('Konto auf zweitem Gerät: Plan und Fortschritt kommen an', async () => {
    if (!angemeldet) return { offen: 'braucht die Anmeldung' };
    const s = await p.evaluate(() => localStorage.getItem('sj.konto'));
    const B2 = await geraet({ 'sj.konto': s });
    await B2.p.goto(BASIS + '/app/wichtel.html' + PRAXIS); await B2.p.waitForSelector('#s-vorb:not([hidden])', { timeout: 15000 });
    const n = await B2.p.locator('#vorb li').count();
    pruefe(n === gewaehlt, 'Vorbereiten zeigt ' + n + ' statt ' + gewaehlt + ' Geschichten');
    const g = await B2.p.evaluate(() => JSON.parse(localStorage.getItem('sj.wichtel.gespielt') || '[]'));
    pruefe(g.includes(8), 'Fortschritt fehlt auf Gerät 2');
    const z = await B2.p.evaluate(() => Konto.wichtelHolen());
    pruefe(z && z.daten && z.daten.termine, 'Termine für die Erinnerung fehlen im Konto');
    await bild(B2.p, '7-zweites-geraet');
    await B2.c.close();
    return { info: n + ' Geschichten, gespielt ' + g.join(',') };
  });

  // Namens-Sätze (UNICORN-266, UNICORN-267): eine Test-Party im Testkonto, der echte Weg über die Edge Function „namen“, danach ist die Party wieder weg.
  // Immer derselbe Name: Ab dem zweiten Lauf kommen die Sätze aus dem Stimmen-Speicher und kosten nichts.
  // Die Party wird direkt abgelegt (nicht über Party.speichern), damit kein party_created gezählt wird.
  for (const [thema, figur] of [['piraten', 'Käpt’n Kringel'], ['einhorn', 'Funkel']]) await schritt('Namens-Sätze: ' + figur + ' spricht das Geburtstagskind mit Namen an', async () => {
    if (!angemeldet) return { offen: 'braucht die Anmeldung' };
    const N = await geraet({ 'sj.konto': await p.evaluate(() => localStorage.getItem('sj.konto')) });
    try {
      await N.p.goto(BASIS + '/app/party.html?thema=' + thema + '&pruefung=praxis');
      await N.p.waitForFunction(() => window.Konto && window.Party && Konto.angemeldet(), null, { timeout: 15000 });
      const r = await N.p.evaluate(async th => {
        const da = Party.lesen(th); if (da) return { fehler: 'im Testkonto liegt schon eine Party für ' + th };
        localStorage.setItem('sj.party.' + th, JSON.stringify({ format: 1, thema: th, kind: { name: 'Mia', alter: 6 }, kinder: 6, ort: 'draussen', helfer: 2, datum: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), start: '15:00', erledigt: {}, einkauf: {} }));
        localStorage.setItem('sj.plan.' + th, JSON.stringify({ format: 1, thema: th, variante: 'a', kinder: 6, stand: new Date().toISOString(), stationen: [], strecke: 0 }));
        try {
          if (!await Konto.sync(th, true)) return { fehler: 'Test-Party nicht gespeichert' };
          const a = await Konto.namenErzeugen(th, 'Mia', '', 6, 'neu'), o = {};
          for (const k in a.saetze || {}) {
            const x = a.saetze[k], b = Uint8Array.from(atob(x.b64 || ''), z => z.charCodeAt(0));
            o[k] = { text: x.text, sek: b.length ? (await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(b.buffer)).duration : 0 };
          }
          return { saetze: o };
        } catch (e) { return { fehler: String(e && e.message || e) }; }
        finally { const q = Party.lesen(th); if (q) await Konto.serverLoeschen(th, q); localStorage.removeItem('sj.party.' + th); localStorage.removeItem('sj.plan.' + th); }
      }, thema);
      pruefe(!r.fehler, r.fehler);
      const l = Object.entries(r.saetze);
      for (const k of ['gruss', 'schatz', 'abschied']) pruefe(r.saetze[k] && /Mia/.test(r.saetze[k].text), 'Satz „' + k + '“ fehlt oder nennt das Kind nicht');
      for (const [k, x] of l) pruefe(x.sek > 1, 'Satz „' + k + '“ hat keinen Ton');
      return { info: l.map(([k, x]) => k + ' ' + x.sek.toFixed(1) + ' s').join(' · ') };
    } finally { await N.c.close(); }
  });

  // Mails (UNICORN-139): Häkchen im Konto setzen → das Konto steht mit Terminen auf der Liste für die Erinnerung am Vorabend.
  // Dann der Link „Abbestellen“ aus der Mail (ohne Anmeldung) → Häkchen ist aus. Echte Mails bekommt das Testkonto erst über die Mail-Probe am Ende.
  // Den Versand selbst macht Supabase jeden Abend um 17:03 (Job „wichtel-erinnerung“); der Prüflauf schickt keine Mail.
  await schritt('Mails: Häkchen „Bommi darf mich erinnern“ und Abbestellen-Link', async () => {
    if (!angemeldet) return { offen: 'braucht die Anmeldung' };
    // Eigenes Gerät mit derselben Anmeldung (wie Gerät 2): Dort zeigt der Wichtel-Bereich „Vorbereiten“ mit dem Konto.
    const M = await geraet({ 'sj.konto': await p.evaluate(() => localStorage.getItem('sj.konto')) });
    try {
    const zeile = () => M.p.evaluate(async () => { const s = JSON.parse(localStorage.getItem('sj.konto'));
      const r = await fetch('https://fsqnzmwuojngopffcxso.supabase.co/rest/v1/wichtel?select=erinnern,abbestellt,abmelde,daten', { headers: { apikey: 'sb_publishable_mD1QtSgNGkljx0XrBMfvgQ_tL0vOGku', Authorization: 'Bearer ' + s.access_token } });
      return (await r.json())[0] || null; });
    await M.p.goto(BASIS + '/app/wichtel.html' + PRAXIS); await M.p.waitForSelector('#s-vorb:not([hidden]) #konto-erinnern', { timeout: 15000 });
    let z = null;
    // Nach der Mail-Probe des letzten Laufs steht das Häkchen schon: erst aus, und warten, bis das im Konto ist (sonst überholt das Aus das An).
    if (await M.p.locator('#konto-erinnern').isChecked()) {
      await M.p.uncheck('#konto-erinnern');
      z = await zeile();
      for (let i = 0; i < 20 && z && z.erinnern; i++) { await p.waitForTimeout(500); z = await zeile(); }
      pruefe(z && !z.erinnern, 'Häkchen lässt sich im Konto nicht ausschalten');
      z = null;
    }
    await M.p.check('#konto-erinnern');
    for (let i = 0; i < 20 && !(z && z.erinnern); i++) { await p.waitForTimeout(500); z = await zeile(); }
    pruefe(z && z.erinnern && !z.abbestellt, 'Häkchen kommt nicht im Konto an');
    const termine = Object.keys((z.daten && z.daten.termine) || {}).length;
    pruefe(termine === gewaehlt, termine + ' Termine im Konto statt ' + gewaehlt);
    await bild(M.p, '8a-mails-haken');
    const F = await geraet();
    try {
      await F.p.goto(BASIS + '/app/abbestellen.html?t=00000000-0000-4000-8000-000000000000');
      await F.p.waitForFunction(() => /nicht gefunden/.test(document.getElementById('titel').textContent), null, { timeout: 15000 });
      await F.p.goto(BASIS + '/app/abbestellen.html?t=' + z.abmelde);
      await F.p.waitForFunction(() => document.getElementById('titel').textContent === 'Abbestellt', null, { timeout: 15000 });
      pruefe(await breit(F.p), 'Abbestellen-Seite ragt seitlich heraus');
      await bild(F.p, '8b-abbestellt');
    } finally { await F.c.close(); }
    z = await zeile();
    pruefe(z && !z.erinnern && z.abbestellt, 'Abbestellen hat das Häkchen nicht ausgeschaltet');
    return { info: 'Konto mit ' + termine + ' Terminen auf der Liste, Abbestellen schaltet aus, keine echte Mail' };
    } finally { await M.c.close(); }
  });
  await schritt('Feedback und Beitrags-Link: Abschicken zählt, Beitrag führt zu PayPal', async () => {   // UNICORN-139/140
    // Kein echtes Feedback: meinung_geben wird abgefangen (sonst Eintrag in `meinungen` und Mail an Felix). PayPal wird nicht geladen.
    const F = await geraet();
    try {
      let meinung = 0, paypal = '';
      const ereignisse = [];   // was die Seiten messen wollen (window.wichtelMessung), auch wenn m.js lokal fehlt
      await F.c.exposeFunction('gpEreignis', n => ereignisse.push(n));
      await F.c.addInitScript(() => { const a = []; a.push = function (e) { try { window.gpEreignis(e.name + (e.props && e.props.familie ? ' familie=' + e.props.familie : '')); } catch (x) {} return Array.prototype.push.call(this, e); }; window.wichtelMessung = a; });
      await F.c.route(SUPA + '/rest/v1/rpc/meinung_geben**', r => { meinung++; r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }); });
      await F.c.route('https://www.paypal.com/**', r => { paypal = r.request().url(); r.fulfill({ status: 200, contentType: 'text/html', body: '<p>PayPal (Prüflauf)</p>' }); });
      await F.p.goto(BASIS + '/app/wichtel-feedback.html?m=1&pruefung=praxis&f=' + FAMILIE_PROBE); await F.p.waitForSelector('#sterne [data-stern="5"]', { timeout: 15000 });   // f wie im Link der Feedback-Mail (UNICORN-223)
      pruefe(await breit(F.p), 'Feedback-Seite ragt seitlich heraus');
      await F.p.click('#sterne [data-stern="5"]'); await F.p.click('#senden');
      await F.p.waitForSelector('#danke:not([hidden])', { timeout: 10000 });
      pruefe(meinung === 1, 'Abschicken hat meinung_geben ' + meinung + '-mal aufgerufen');
      await bild(F.p, '9-feedback-danke');
      await F.p.waitForTimeout(800);
      await F.p.click('#beitrag');
      await F.p.waitForURL(/paypal\.com/, { timeout: 10000 });
      pruefe(/paypal\.com\/qrcodes\//.test(paypal), 'Beitrag führt nicht zum PayPal-Link');
      await F.p.waitForTimeout(500);
      const m = F.mess.join('\n') + '\n' + ereignisse.join('\n');
      pruefe(m.includes('wichtel_feedback_sent'), 'Abschicken wird nicht gezählt');
      pruefe(m.includes('wichtel_feedback_sent familie=' + FAMILIE_PROBE), 'Feedback trägt die Familie aus dem Mail-Link nicht');   // UNICORN-223
      pruefe(m.includes('wichtel_contribution_clicked'), 'Klick auf den Beitrag wird nicht gezählt');
      return { info: '5 Sterne, Danke-Seite, PayPal erreicht, 2 Ereignisse, Feedback mit familie' };
    } finally { await F.c.close(); }
  });
  await schritt('Weitersagen: Knopf zählt, geteilter Link kommt mit Herkunft empfehlung an', async () => {   // UNICORN-233 (MAR-102)
    // Mit pruefung=test, damit Marketer den Eintrag als Prüflauf erkennt. Teilen wird abgefangen (kein echtes Teilen), meinung_geben auch.
    const W = await geraet();
    try {
      const ereignisse = [];
      await W.c.exposeFunction('gpEreignis', n => ereignisse.push(n));
      await W.c.addInitScript(() => {
        const a = []; a.push = function (e) { try { window.gpEreignis(e.name); } catch (x) {} return Array.prototype.push.call(this, e); }; window.wichtelMessung = a;
        Object.defineProperty(navigator, 'share', { configurable: true, value: d => { window.gpGeteilt = d && d.url; return Promise.resolve(); } });
      });
      await W.c.route(SUPA + '/rest/v1/rpc/meinung_geben**', r => r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }));
      await W.p.goto(BASIS + '/app/wichtel-feedback.html?m=1&pruefung=test'); await W.p.waitForSelector('#sterne [data-stern="5"]', { timeout: 15000 });
      await W.p.click('#sterne [data-stern="5"]'); await W.p.click('#senden');
      await W.p.waitForSelector('#weitersagen:visible', { timeout: 10000 });
      const k = await W.p.locator('#weitersagen').boundingBox();
      pruefe(k && k.height >= 44, 'Knopf „Weitersagen“ ist niedriger als 44 px');
      pruefe(await breit(W.p), 'Danke-Seite mit Weitersagen ragt seitlich heraus');
      await W.p.click('#weitersagen'); await W.p.waitForTimeout(1500);
      await bild(W.p, '9b-weitersagen');
      const geteilt = await W.p.evaluate(() => window.gpGeteilt || '');
      pruefe(/^https:\/\/schatzweg\.de\/wichtel\/\?utm_source=empfehlung&utm_campaign=weitersagen&utm_content=feedback$/.test(geteilt), 'Geteilter Link stimmt nicht: ' + geteilt);
      pruefe(ereignisse.includes('wichtel_shared'), 'Klick auf Weitersagen wird nicht gezählt');
      const live = /^https:\/\/schatzweg\.de$/.test(BASIS);
      if (live) pruefe(W.mess.some(d => d.includes('wichtel_shared')), 'wichtel_shared geht nicht an die Messung');
      const vorher = W.mess.length;
      await W.p.goto(geteilt.replace('https://schatzweg.de', BASIS) + '&pruefung=test', { waitUntil: 'load' });
      await W.p.waitForTimeout(2500);
      const besuch = W.mess.slice(vorher).some(d => d.includes('empfehlung'));
      if (!besuch && !live) return { offen: 'Messung lokal nicht geladen (m.js), Knopf und Link ok' };
      pruefe(besuch, 'Aufruf des geteilten Links kommt ohne Herkunft empfehlung bei der Messung an');
      return { info: 'Knopf ' + Math.round(k.height) + ' px, wichtel_shared gesendet, Besuch mit utm_source=empfehlung (pruefung=test)' };
    } finally { await W.c.close(); }
  });
  await schritt('Herunterladen (ohne Internet spielen)', async () => {   // UNICORN-145: Paket Klein laden, dann ohne Netz Geschichte 1
    const G = await geraet({ 'sj.wichtel': JSON.stringify({ schritt: 5, paket: 'klein', nr: [1, 2, 8], szenario: 'gemischt', erster: '2026-12-01', letzter: '2026-12-22', eigene: {} }) });
    try {
      await G.p.goto(BASIS + '/app/wichtel.html?pruefung=praxis'); await G.p.waitForSelector('#laden-knopf:not([hidden])', { timeout: 20000 });
      const groesse = await G.p.locator('#laden-knopf').innerText();
      await G.p.click('#laden-knopf');
      await G.p.waitForFunction(() => /Alles ist auf diesem Gerät/.test(document.getElementById('laden-text').textContent), null, { timeout: 240000 });
      await bild(G.p, '8-herunterladen');
      await G.c.setOffline(true);
      const k = await G.c.newPage(); k.on('pageerror', e => fehler.push(e.message)); beobachte(k);
      await k.goto(BASIS + '/app/wichtel-kind.html?nr=1&pruefung=praxis'); await k.waitForSelector('#s-video:not([hidden])', { timeout: 15000 });
      const ok = await k.evaluate(() => new Promise(r => { const v = document.getElementById('video'); if (v.readyState >= 1) return r(true); v.addEventListener('loadedmetadata', () => r(true)); setTimeout(() => r(false), 15000); }));
      pruefe(ok, 'Video 1 lädt ohne Netz nicht');
      const da = await k.evaluate(async () => (await Promise.all(['themen/wichtel/muster/g1-bild5.jpg', 'themen/wichtel/g8/g8-video.mp4', 'themen/wichtel/druckvorlagen.pdf'].map(u => fetch(u).then(r => r.ok, () => false)))).every(Boolean));
      pruefe(da, 'Bilder, Video 8 oder Druckvorlagen fehlen ohne Netz');
      return { info: groesse + ', danach Geschichte 1 ohne Netz' };
    } finally { await G.c.setOffline(false).catch(() => {}); await G.c.close(); }
  });
  // Messung Eltern-Ansicht (UNICORN-140, MAR-77): Trailer, Amazon-Klick, Druckvorlage und „Bommi liest vor“.
  // Eigenes Gerät, von Anfang an als praxis markiert. Amazon wird nie abgerufen (PBIM-33): Der Klick wird abgefangen.
  await schritt('Messung: Trailer, Amazon-Klick, Druckvorlage, Vorlesen', async () => {
    const M = await geraet({ 'sj.wichtel.pruefung': JSON.stringify('praxis') });
    const amazon = [];
    await M.c.route(/amazon\.de/, r => { amazon.push(r.request().url()); r.fulfill({ status: 204, body: '' }); });
    M.c.on('page', q => { if (q !== M.p) q.close().catch(() => {}); });   // Amazon und PDF öffnen in neuem Fenster
    const namen = q => q.evaluate(() => (window.wichtelMessung || []).filter(e => e.props && e.props.pruefung === 'praxis').map(e => e.name));
    try {
      const q = M.p;
      await q.goto(BASIS + '/app/wichtel.html?pruefung=praxis'); await q.waitForSelector('#s-start:not([hidden]) #trailer', { timeout: 15000 });
      const ende = await q.evaluate(() => new Promise(r => { const v = document.getElementById('trailer'); const t = setTimeout(() => r(false), 25000);
        v.addEventListener('ended', () => { clearTimeout(t); r(true); }, { once: true });
        v.muted = true; v.preload = 'auto'; v.playbackRate = 16; const x = v.play(); if (x && x.catch) x.catch(() => { clearTimeout(t); r(false); }); }));
      pruefe(ende, 'Trailer spielt nicht bis zum Ende');
      await q.waitForTimeout(500);
      await q.click('#los'); await q.waitForSelector('#pakete button', { timeout: 10000 });
      await q.click('[data-paket=klein]'); await q.click('#s-auswahl [data-weiter]'); await q.click('[data-szenario=gemischt]'); await q.click('#s-szenario [data-weiter]');
      await q.click('#material'); await q.waitForSelector('#s-material:not([hidden])');
      await q.locator('#s-material a.knopf[href*="amazon.de"]').first().click();
      await q.click('#vorlagen');
      await q.waitForTimeout(800);
      const e1 = await namen(q);
      for (const n of ['wichtel_trailer_started', 'wichtel_trailer_completed', 'wichtel_shopping_list_opened', 'wichtel_amazon_clicked', 'wichtel_template_downloaded']) pruefe(e1.includes(n), n + ' fehlt');
      await bild(q, '9-messung-material');
      await q.goto(BASIS + '/app/wichtel-kind.html?nr=1&ab=bilder&pruefung=praxis'); await q.waitForSelector('#s-bilder:not([hidden])', { timeout: 15000 });
      await q.click('#vorlesen'); await q.waitForTimeout(500);
      const e2 = await namen(q);
      pruefe(e2.includes('wichtel_read_aloud'), 'wichtel_read_aloud fehlt');
      await q.click('#vorlesen');   // wieder aus
      await q.waitForTimeout(2500);   // m.js sendet
      return { info: 'Trailer bis zum Ende, Amazon (abgefangen, ' + amazon.length + '), Druckvorlage, Vorlesen, alle mit praxis' };
    } finally { await M.c.close(); }
  });
  // „Bommi liest vor“ blättert mit (UNICORN-195): echte Töne, 16-fach schnell und stumm. Das Buch muss nach jedem Ton
  // selbst umblättern, bis zur Schluss-Seite, und nie länger als 1 Sekunde den Ton einer anderen Seite spielen.
  await schritt('Vorlesen: Buch blättert mit der Stimme bis zur Schluss-Seite', async () => {
    const V = await geraet();
    try {
      const q = V.p;
      await q.goto(BASIS + '/app/wichtel-kind.html?nr=1&ab=bilder&pruefung=praxis'); await q.waitForSelector('#s-bilder:not([hidden])', { timeout: 15000 });
      await q.waitForTimeout(700);
      await q.evaluate(() => { const t = window.wichtelTon; t.muted = true; t.defaultPlaybackRate = 16; t.playbackRate = 16;
        t.addEventListener('play', () => { t.playbackRate = 16; });
        window.__falsch = 0; window.__lang = 0; setInterval(() => { const m = /bild(\d)\./.exec(t.src || ''), sb = document.getElementById('s-bilder');
          const fremd = !t.paused && m && (+m[1] !== +sb.getAttribute('data-seite') || !document.getElementById('ende').hidden);
          window.__falsch = fremd ? window.__falsch + 100 : 0; window.__lang = Math.max(window.__lang, window.__falsch); }, 100); });
      await q.click('#vorlesen');
      const da = await q.waitForFunction(() => !document.getElementById('ende').hidden, null, { timeout: 45000 }).then(() => true, () => false);
      const seite = await q.evaluate(() => document.getElementById('s-bilder').getAttribute('data-seite'));
      pruefe(da, 'Buch bleibt beim Vorlesen auf Seite ' + seite + ' stehen');
      const lang = await q.evaluate(() => window.__lang);
      pruefe(lang <= 1000, 'Ton einer anderen Seite lief ' + lang + ' ms');
      await bild(q, '10-vorlesen-schluss');
      return { info: 'alle 5 Seiten vorgelesen und umgeblättert, Schluss-Seite erreicht' };
    } finally { await V.c.close(); }
  });
  // Klickwege mit echter Anmeldung (UNICORN-348, Regel A9 in HPM-2): fünf Wege auf frischen Geräten, je Weg Tipps und Bild.
  // Vor der Mail-Probe, weil sie das Konto verändern; die Einhorn-Party ist danach wieder weg. Abmelden wirkt nur auf dem Gerät
  // (/auth/v1/logout abgefangen), sonst wären die Sitzungen der übrigen Schritte ungültig. Messung aus, damit keine Party gezählt wird.
  const wege = await require('../konto-wege.cjs')({ basis: BASIS, praxis: 'pruefung=praxis', schritt, pruefe, bild,
    code: codeHolen,
    geraet: async () => {
      const g = await geraet();
      await g.c.route(SUPA + '/auth/v1/logout**', r => r.fulfill({ status: 204, body: '' }));
      await g.c.route(u => u.toString().includes(MESSUNG), r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      return g;
    } });

  // Mail-Probe (UNICORN-139, Start-Kriterium 3 in STRAT-46): Das Testkonto bleibt am Ende mit Häkchen stehen, damit Supabase
  // ihm echte Mails schickt. Termin nur für Geschichte 1, und zwar auf den Tag, für den der nächste Abend-Versand (17:03 UTC)
  // erinnert. Gespielt bis einschließlich FEEDBACK1_BIS nur 1 bis 3 (→ Feedback-Mail 1 um 9:07 UTC), danach alle 8
  // (→ Feedback-Mail 2). Jede Mail-Art geht je Konto nur einmal raus (wichtel_mails), also höchstens drei Mails insgesamt.
  // Muss der letzte Schritt mit Konto sein: Spätere Geräte würden Termine und Gespieltes wieder überschreiben.
  const FEEDBACK1_BIS = '2026-11-24';
  await schritt('Mail-Probe: Testkonto bekommt echte Mails (Erinnerung, Feedback 1 und 2)', async () => {
    if (!angemeldet) return { offen: 'braucht die Anmeldung' };
    if (!/^https:\/\/schatzweg\.de$/.test(BASIS)) return { offen: 'nur gegen schatzweg.de' };
    const berlin = d => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
    const jetzt = new Date(), utc = jetzt.getUTCHours() * 60 + jetzt.getUTCMinutes();
    const termin = berlin(new Date(jetzt.getTime() + (utc < 17 * 60 + 3 ? 1 : 2) * 86400000));   // Tag, für den der nächste Versand erinnert
    const gespielt = berlin(jetzt) <= FEEDBACK1_BIS ? [1, 2, 3] : [1, 2, 3, 4, 5, 6, 7, 8];
    const M = await geraet({ 'sj.konto': await p.evaluate(() => localStorage.getItem('sj.konto')) });
    try {
      await M.p.goto(BASIS + '/app/wichtel.html' + PRAXIS); await M.p.waitForSelector('#s-vorb:not([hidden]) #konto-erinnern', { timeout: 15000 });
      await M.p.waitForTimeout(1500);   // Abgleich beim Öffnen abwarten, sonst überschreibt er die Probe
      await M.p.evaluate(async ([termin, gespielt]) => {
        const alt = (await Konto.wichtelHolen()) || {};
        await Konto.wichtelSpeichern(Object.assign({}, alt.daten, { termine: { 1: termin }, gespielt }), true);
      }, [termin, gespielt]);
      await M.p.waitForTimeout(1500);
      const z = await M.p.evaluate(async () => {
        const r = await fetch('https://fsqnzmwuojngopffcxso.supabase.co/rest/v1/wichtel?select=erinnern,abbestellt,daten', { headers: { apikey: 'sb_publishable_mD1QtSgNGkljx0XrBMfvgQ_tL0vOGku', Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('sj.konto')).access_token } });
        return (await r.json())[0] || null;
      });
      pruefe(z && z.erinnern && !z.abbestellt, 'Häkchen fürs Testkonto kommt nicht an');
      pruefe(z && z.daten && z.daten.termine && z.daten.termine['1'] === termin && Object.keys(z.daten.termine).length === 1, 'Termin für die Mail-Probe fehlt');
      pruefe(z && JSON.stringify(z.daten.gespielt) === JSON.stringify(gespielt), 'Gespieltes für die Feedback-Mail stimmt nicht');
      return { info: 'Häkchen an, Erinnerung für Geschichte 1 am ' + termin + ', gespielt ' + gespielt.length + ' (Feedback-Mail ' + (gespielt.length === 8 ? 2 : 1) + ')' };
    } finally { await M.c.close(); }
  });

  // Zurückfinden (UNICORN-204, Regel A0): schatzweg.de und Saison-Kachel in drei Zuständen. Wichtel begonnen = Schritt > 0.
  // Die Kachel gibt es erst ab dem Start (UNICORN-146); bis dahin ist ihr Teil offen.
  await schritt('Zurückfinden: schatzweg.de und Saison-Kachel', async () => {
    // Tage immer um heute herum: Ist der letzte Tag vorbei, ist der Wichtel geschafft und steht nicht mehr unter „Weiter“ (UNICORN-495)
    const tag = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const W = JSON.stringify({ schritt: 5, paket: 'ganz', nr: [1, 2, 3, 4, 5, 6, 7, 8], szenario: 'gemischt', erster: tag(-5), letzter: tag(18), eigene: {}, vorbNr: null });
    const P = JSON.stringify({ format: 1, thema: 'einhorn', kind: { name: 'Mia', alter: 5 }, datum: '2030-06-01', start: '15:00', kinder: 6, erledigt: {}, einkauf: {} });
    // Seit UNICORN-440 (HPM-2 A9 Punkt 3, A11): schatzweg.de zeigt allen die Startseite, auch in der Saison. Wer etwas begonnen hat,
    // sieht oben die Zeile „Weiter“; ihr Ziel ist die Stelle (start). Abgemeldet ohne Stand: keine Zeile.
    // Seit UNICORN-430: mit Party steht Bommi als Kachel unter „Wer feiert als Nächstes?“ (Ziel Landingpage oder App), begonnen als kleine Karte
    // unter „Auch angefangen“, deren Knopf zur nächsten Geschichte oder zu „Vorbereiten“ führt.
    // Seit 25.12.2026 („nurBegonnen“ im Katalog): Bommi steht in der Übersicht nur, wenn er begonnen ist (Ziel null = keine Kachel).
    const faelle = [['abgemeldet', {}, null, null], ['Einhorn-Party', { 'sj.party.einhorn': P }, /\/app\/party(\.html)?\?thema=einhorn/, null], ['Wichtel begonnen', { 'sj.wichtel': W }, /\/app\/wichtel(-kind)?(\.html)?(\?|#|$)/, /^wichtel(-kind)?\.html([?#]|$)/]];   // Cloudflare kürzt .html weg (UNICORN-206)
    let kachel = 0;
    for (const [name, daten, start, ziel] of faelle) {
      const G = await geraet(daten);
      await G.c.route('https://' + MESSUNG + '/functions/v1/track**', r => r.abort());   // schatzweg.de muss ohne Parameter starten, also hier gar nicht messen (UNICORN-239)
      try {
        await G.p.goto(BASIS + '/'); await G.p.waitForSelector('.karte-wahl', { timeout: 15000 }).catch(() => {});
        pruefe(/^https?:\/\/[^/]+\/(\?[^#]*)?(#.*)?$/.test(G.p.url()), name + ': schatzweg.de führt auf ' + G.p.url().replace(BASIS, ''));
        pruefe(await G.p.locator('h1').first().isVisible(), name + ': Startseite ohne Überschrift');
        pruefe(await G.p.locator('.karte-wahl').count() === 4, name + ': Startseite zeigt keine vier Geschichten');   // UNICORN-540
        await G.p.waitForTimeout(500);
        const wz = await G.p.locator('[data-weiter]:not([hidden]) a').first().getAttribute('href', { timeout: start ? 10000 : 1500 }).catch(() => null);   // ohne Stand gibt es die Zeile nicht: nicht 30 Sekunden darauf warten
        pruefe(start ? wz && start.test(wz) : !wz, name + ': Zeile „Weiter“ ' + (wz || 'fehlt'));
        await G.p.goto(BASIS + '/app/#/'); await G.p.waitForSelector('#haupt .inhalt', { timeout: 15000 });
        // Begonnenes steht unter „Weitermachen“, Nicht-Begonnenes neben einer Party unter „Noch mehr Abenteuer“ (UNICORN-347)
        const k = G.p.locator('.handy a.saison, .handy .weitermachen .wm[data-welt="wichtel"] a.wm-kopf, .handy .noch-mehr .neu[data-welt="wichtel"] a.knopf, .handy a.kachel[data-welt="wichtel"], .handy .klein-karte[data-welt="wichtel"] a.knopf').first();
        if (!ziel) { pruefe(!(await k.count()), name + ': Wichtel steht in der Übersicht, obwohl nicht begonnen'); continue; }
        pruefe(await k.count(), name + ': begonnener Wichtel fehlt in der Übersicht');
        pruefe(ziel.test(await k.getAttribute('href')), name + ': Kachel führt auf ' + (await k.getAttribute('href')));
        const box = k.locator('xpath=ancestor-or-self::*[contains(concat(" ", @class, " "), " neu ") or contains(concat(" ", @class, " "), " saison ") or contains(concat(" ", @class, " "), " wm ") or contains(concat(" ", @class, " "), " kachel ") or contains(concat(" ", @class, " "), " klein-karte ")][1]');
        if (/\b(neu|saison)\b/.test(await box.getAttribute('class'))) pruefe(/Kostenlos/.test(await box.innerText()), name + ': Kachel ohne „Kostenlos“');   // begonnen und Kachel (Kurztext, UNICORN-431): ohne Preis
        kachel++;
      } finally { await G.c.close(); }
    }
    pruefe(kachel === 1, 'begonnener Wichtel nicht geprüft');
    return { info: 'schatzweg.de in allen drei Zuständen richtig, Wichtel in der Übersicht nur begonnen' };
  });

  // Ort der Seiten (UNICORN-165, HPM-2 A12, UNICORN-440): Einhorn liegt unter /einhorn/, die alte Adresse /app/landing.html leitet per
  // _redirects (Cloudflare) dorthin, samt Anhang. Lokal (ohne Cloudflare) gibt es die Weiterleitung nicht, dann offen.
  // Text der Landingpage nach der Veröffentlichung (UNICORN-313, UNICORN-319): nur lesen, zählt keinen Besuch.
  // Seit UNICORN-352 eine Fassung. Keine festen Sätze zählen (UNICORN-372), sondern den Aufbau prüfen, damit Texte von Marketer
  // den Schritt nicht rot machen: Abschnitt „material-wege“ genau einmal mit den fünf Wegen aus der Wortliste (UNICORN-404,
  // UNICORN-410), „Alles kaufen“ mit grobem Betrag für 8 Kinder (seit UNICORN-439 ohne Preis je Kind; steht er doch da, muss er
  // zum Betrag passen, PBIM-72), Steckbrief „Kosten“ mit dem Preis-Wort aus app/themen/index.json.
  await schritt('Einhorn-Landingpage: fünf Material-Wege und Betrag für 8 Kinder', async () => {
    const r = await p.request.get(BASIS + '/einhorn/'); pruefe(r.ok(), 'HTTP ' + r.status());
    const t = (await r.text()).replace(/&nbsp;|\u00a0/g, ' ');
    const teile = t.split('data-abschnitt="material-wege"');
    pruefe(teile.length === 2, 'Abschnitt „material-wege“ steht ' + (teile.length - 1) + '-mal da statt einmal');
    const ab = teile[1].split('</section>')[0];
    const namen = [...ab.matchAll(/class="karte weg"[^>]*><div><b>([^<]+)<\/b>/g)].map(m => m[1]);
    pruefe(namen.join() === 'Auf Papier,Ganz digital,Alles selbst machen,Gemischt,Alles kaufen', 'Material-Wege: ' + (namen.join(', ') || 'keine'));
    const kauf = ab.slice(ab.lastIndexOf('<b>Alles kaufen</b>')), preis = (kauf.split('<strong>')[1] || '').split('</strong>')[0];
    const kinder = /für (\d+) Kinder/.exec(preis), summe = /(\d+) €/.exec(preis.replace(/<small>[^<]*<\/small>/g, '')), je = /(\d+(?:,\d+)?) € je Kind/.exec(preis);
    pruefe(kinder && +kinder[1] === 8, '„Alles kaufen“ nennt ' + (kinder ? kinder[1] : 'keine') + ' statt 8 Kinder');
    pruefe(summe, '„Alles kaufen“ ohne Betrag für 8 Kinder');
    const s = +summe[1], k = je ? +je[1].replace(',', '.') : null;
    pruefe(k === null || Math.abs(s / 8 - k) <= 1, 'Preis je Kind ' + k + ' € passt nicht zu ' + s + ' € für 8 Kinder');
    const ix = await p.request.get(BASIS + '/app/themen/index.json'); pruefe(ix.ok(), 'index.json HTTP ' + ix.status());
    const th = (await ix.json()).themen.find(x => x.id === 'einhorn'), wort = th && th.preis;
    pruefe(wort, 'Preis-Wort für einhorn fehlt in index.json');
    const kosten = (/data-zeile="kosten">([\s\S]*?)<\/div>/.exec(t) || [])[1] || '';
    pruefe(kosten.includes('App ' + wort.charAt(0).toLowerCase() + wort.slice(1)), 'Steckbrief „Kosten“ ohne „App ' + wort.toLowerCase() + '“');
    return { info: 'fünf Wege, „Alles kaufen“ ' + s + ' € für 8 Kinder' + (k === null ? '' : ', rund ' + k + ' € je Kind') + ', Steckbrief „App ' + wort.toLowerCase() + '“' };
  });

  await schritt('Zurückfinden: /einhorn/ und die alte Adresse führen zur Einhorn-Landingpage', async () => {
    const G = await geraet();
    try {
      let mit = 0;
      for (const q of ['/einhorn/', '/einhorn', '/app/landing.html']) {
        if (q === '/app/landing.html' && !/^https:\/\/schatzweg\.de$/.test(BASIS)) continue;   // Weiterleitung gibt es nur bei Cloudflare
        const r = await G.p.goto(BASIS + q + PRAXIS);
        if (r && r.status() === 404 && !/^https:\/\/schatzweg\.de$/.test(BASIS)) return { offen: 'lokal ohne Cloudflare-Weiterleitung (_redirects)' };
        pruefe(r && r.ok(), q + ' HTTP ' + (r && r.status()));
        pruefe(/\/einhorn\/(\?|#|$)/.test(G.p.url()), q + ' führt auf ' + G.p.url().replace(BASIS, ''));
        pruefe(await G.p.locator('link[rel="canonical"][href="https://schatzweg.de/einhorn/"]').count() === 1, q + ': Seite ist nicht die Einhorn-Landingpage');
        if (/pruefung=praxis/.test(G.p.url())) mit++;
      }
      return { info: '/einhorn, /einhorn/ und /app/landing.html landen auf /einhorn/, ?pruefung=praxis kommt ' + mit + '/3 mit an' };
    } finally { await G.c.close(); }
  });

  await schritt('Keine Skriptfehler auf den Seiten', async () => { pruefe(!fehler.length, fehler.slice(0, 2).join(' | ')); });

  await b.close();
  const zahl = s => ergebnis.filter(e => e.stand === s).length;
  const md = '## Generalprobe Wichtel (' + BASIS + ')\n\n' + zahl('gruen') + ' grün, ' + zahl('rot') + ' rot, ' + zahl('offen') + ' offen\n\n| Schritt | Stand | Hinweis |\n|---|---|---|\n' +
    ergebnis.map(e => '| ' + e.schritt + ' | ' + { gruen: '🟢 grün', rot: '🔴 rot', offen: '⚪ offen' }[e.stand] + ' | ' + e.info.replace(/\|/g, '/') + ' |').join('\n') + '\n';
  fs.writeFileSync(path.join(AUS, 'ergebnis.json'), JSON.stringify(ergebnis, null, 1));
  const tippe = wege.length ? '\n\n### Klickwege mit Anmeldung (UNICORN-348)\n\n| Weg | Tipps | Ergebnis |\n|---|---|---|\n' + wege.map(w => '| ' + w.weg + ' | ' + w.tipps + ' | ' + w.ergebnis.replace(/\|/g, '/') + ' |').join('\n') + '\n' : '';
  fs.writeFileSync(path.join(AUS, 'ergebnis.md'), md + tippe);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  console.log('\n' + md);
  process.exit(zahl('rot') ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
