// Wichtel Bommi: Bildergeschichte als Buch (UNICORN-180), Doppelseite im Querformat (UNICORN-184), Video ↔ Buch (UNICORN-185),
// Schluss-Seite (UNICORN-186). Prüft die Akzeptanzkriterien am Handy (390×844, 375×667), Tablet (820×1180, 1180×820), Handy quer (844×390),
// mit und ohne „weniger Bewegung“ und mit einem langsamen Bild (1,2 s).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WK = require('../app/wichtel-kern.js'), WL = require('../app/wichtel-laden.js');
const B = (process.env.BASIS || 'http://localhost:8765') + '/app/';
let f = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) f++; };
const KLEIN = { schritt: 6, paket: 'klein', nr: [1, 2, 8], szenario: 'gemischt', erster: '2026-12-01', letzter: '2026-12-22', eigene: {}, vorbNr: 1 };
const G = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app', 'themen', 'wichtel', 'geschichten.json'), 'utf8'));
const TEXT = (nr, i) => G.geschichten.find(g => g.nr === nr).bilder[i].text;

// Ohne Browser: Bauteil im Offline-Paket, Titelkarte nimmt denselben Pfad wie WichtelKern.medien
const liste = WL.liste([1], WK, null).map(x => x.u);
ok(['buch.js', 'buch.css'].every(u => liste.includes(u)), '„Alles herunterladen“ holt buch.js und buch.css');
ok(/'\.\/buch\.js','\.\/buch\.css'/.test(fs.readFileSync(path.join(__dirname, '..', 'app', 'sw.js'), 'utf8')), 'Service Worker hält buch.js und buch.css vorrätig');
const kind = fs.readFileSync(path.join(__dirname, '..', 'app', 'wichtel-kind.html'), 'utf8');
ok(kind.includes("'themen/wichtel/'+(n===1?'muster':'g'+n)+'/g'+n+'-bild1.jpg'"), 'Titelkarte: früher Bild-Pfad steht im HTML');
ok([1, 2, 3, 4, 5, 6, 7, 8].every(n => 'themen/wichtel/' + (n === 1 ? 'muster' : 'g' + n) + '/g' + n + '-bild1.jpg' === WK.medien(n).bilder[0].bild), 'Titelkarte: früher Bild-Pfad passt zu WichtelKern.medien');
ok(/@view-transition\s*\{\s*navigation:\s*auto/.test(kind) && /prefers-reduced-motion:\s*no-preference\)\s*\{\s*@view-transition/.test(kind), 'Eltern → Kinder: View Transition nur ohne „weniger Bewegung“');

(async () => {
  const b = await chromium.launch(), fehler = [];
  async function neu(vp, opt = {}) {
    const c = await b.newContext({ viewport: vp, hasTouch: true, reducedMotion: opt.weniger ? 'reduce' : 'no-preference' });
    await c.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r => r.abort());
    await c.addInitScript(o => {
      window.__ls = []; window.__marke = 1;
      try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ls.push({ v: e.value, t: e.startTime }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
      if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('sj.konto.notweg', JSON.stringify(Date.now())); for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])); }
    }, opt.lokal || {});
    const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message));
    return { c, p };
  }
  const text = p => p.evaluate(() => document.getElementById('text').textContent);
  const textIst = (p, t, ms = 5000) => p.waitForFunction(x => document.getElementById('text').textContent === x, t, { timeout: ms }).then(() => true, () => false);
  const ruhig = p => p.waitForFunction(() => !document.querySelector('.buch-dreh, .blatt.kopie') && !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#rahmen')), null, { timeout: 4000 }).catch(() => {});
  const imFenster = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }, sel);
  const verschiebung = (p, ab) => p.evaluate(t => window.__ls.filter(e => e.t >= t).reduce((s, e) => s + e.v, 0), ab || 0);
  // Was sich gerade bewegt: Eigenschaften, Dauer und ob ein Umschlag (rotateY) dabei ist
  const bewegung = p => p.evaluate(() => document.getAnimations().map(a => {
    const k = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [], pr = new Set();
    k.forEach(x => Object.keys(x).forEach(n => { if (!['offset', 'computedOffset', 'easing', 'composite'].includes(n)) pr.add(n); }));
    if (a.transitionProperty) pr.add(a.transitionProperty);
    return { props: [...pr], dauer: a.effect.getTiming().duration, delay: a.effect.getTiming().delay || 0, easing: a.effect.getTiming().easing, dreh: JSON.stringify(k).includes('rotateY'), id: a.effect.target && a.effect.target.id };
  }));
  const zieh = (p, x0, x1, y, schritte = 6, los = true) => p.evaluate(([x0, x1, y, n, los]) => {
    const r = document.getElementById('rahmen'), e = (t, x) => r.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0 }));
    e('pointerdown', x0); for (let i = 1; i <= n; i++) e('pointermove', x0 + (x1 - x0) * i / n);
    const d = document.querySelector('.buch-dreh'), w = d ? d.style.transform : '';
    if (los) e('pointerup', x1); return w;
  }, [x0, x1, y, schritte, los]);

  // ---------- UNICORN-180: Blättern auf jedem Weg, Hochformat Handy und Tablet ----------
  for (const [name, vp] of [['Handy', { width: 390, height: 844 }], ['Tablet', { width: 820, height: 1180 }]]) {
    const { c, p } = await neu(vp);
    await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
    ok((await p.locator('#seitenzahl').innerText()) === 'Seite 1 von 5', name + ': „Seite 1 von 5“ neben den Punkten');
    const start = await p.evaluate(() => performance.now());
    // Pfeil
    await p.click('#weiter'); await p.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 2000 }).catch(() => {});
    const bw = await bewegung(p);
    ok(bw.some(a => a.dreh), name + ': Seite schlägt um (rotateY)');
    ok(bw.every(a => a.props.every(x => x === 'transform' || x === 'opacity')), name + ': beim Umblättern bewegen sich nur transform und opacity (' + [...new Set(bw.flatMap(a => a.props))].join(', ') + ')');
    ok(bw.filter(a => a.dreh).every(a => a.dauer === 500 && /0\.2, 1, 0\.3, 1/.test(a.easing)), name + ': Umschlag 500 ms mit --kurve-rein');
    ok(await textIst(p, TEXT(1, 1)), name + ': Pfeil vor');
    await ruhig(p);
    ok((await p.locator('#seitenzahl').innerText()) === 'Seite 2 von 5', name + ': Seitenzahl wechselt mit');
    await p.click('#zurueck'); ok(await textIst(p, TEXT(1, 0)), name + ': Pfeil zurück'); await ruhig(p);
    // Tastatur
    await p.keyboard.press('ArrowRight'); ok(await textIst(p, TEXT(1, 1)), name + ': Pfeiltaste vor'); await ruhig(p);
    await p.keyboard.press('ArrowLeft'); ok(await textIst(p, TEXT(1, 0)), name + ': Pfeiltaste zurück'); await ruhig(p);
    await p.keyboard.press(' '); ok(await textIst(p, TEXT(1, 1)), name + ': Leertaste vor'); await ruhig(p);
    // Tippzonen: rechtes Drittel vor, linkes zurück (auf dem Text, nicht auf einem Knopf)
    const tr = await p.locator('#text').boundingBox(), ty = tr.y + Math.min(tr.height, 80) / 2;
    await p.touchscreen.tap(vp.width * .86, ty); ok(await textIst(p, TEXT(1, 2)), name + ': Tippen rechts blättert vor'); await ruhig(p);
    await p.touchscreen.tap(vp.width * .5, ty); await p.waitForTimeout(400); ok(await text(p) === TEXT(1, 2), name + ': Tippen in der Mitte tut nichts');
    await p.touchscreen.tap(vp.width * .14, ty); ok(await textIst(p, TEXT(1, 1)), name + ': Tippen links blättert zurück'); await ruhig(p);
    // Wischen: die Seite folgt dem Finger, schnappt ab einem Drittel; kurzer Wisch fällt zurück
    const y = Math.round(tr.y + 20), w = vp.width;
    const halb = await zieh(p, w * .8, w * .55, y, 6, false), ganz = await zieh(p, w * .55, w * .3, y, 6, false);
    const g1 = +(/rotateY\((-?[\d.]+)deg\)/.exec(halb) || [])[1], g2 = +(/rotateY\((-?[\d.]+)deg\)/.exec(ganz) || [])[1];
    ok(g1 < -5 && g2 < g1, name + ': beim Wischen folgt die Seite dem Finger (' + g1 + '° → ' + g2 + '°)');
    await p.evaluate(x => document.getElementById('rahmen').dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 300, bubbles: true })), w * .3);
    ok(await textIst(p, TEXT(1, 2)), name + ': weiter Wisch blättert vor'); await ruhig(p);
    await zieh(p, w * .8, w * .72, y); await ruhig(p);
    ok(await text(p) === TEXT(1, 2) && !(await p.locator('.buch-dreh').count()), name + ': kurzer Wisch fällt zurück');
    ok(await verschiebung(p, start) === 0, name + ': Layout-Verschiebung 0 beim Blättern (' + await verschiebung(p, start) + ')');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': nichts ragt seitlich heraus');
    await c.close();
  }

  // ---------- „Weniger Bewegung“: kein Umschlag, nichts über 240 ms ----------
  for (const [name, vp] of [['Handy', { width: 390, height: 844 }], ['Tablet quer', { width: 1180, height: 820 }]]) {
    const { c, p } = await neu(vp, { weniger: true });
    await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
    await p.click('#weiter'); await p.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 2000 }).catch(() => {});
    const bw = await bewegung(p);
    ok(!bw.some(a => a.dreh) && bw.every(a => a.dauer + a.delay <= 240), name + ', weniger Bewegung: kein Umschlag, nichts länger als 240 ms (' + bw.map(a => a.dauer).join(', ') + ')');
    ok(await textIst(p, TEXT(1, 1)), name + ', weniger Bewegung: blättert trotzdem');
    // Schluss-Seite ohne Plopp
    for (let i = 0; i < 4; i++) { await p.click('#weiter'); await p.waitForTimeout(160); }
    await p.waitForSelector('#ende:not([hidden])'); await p.waitForTimeout(400);
    ok(!(await bewegung(p)).length && !(await p.locator('.warten').count()), name + ', weniger Bewegung: Schluss-Seite steht ohne Plopp');
    await c.close();
  }

  // ---------- Langsames Bild (1,2 s): nie neuer Text unter altem Bild ----------
  {
    const { c, p } = await neu({ width: 390, height: 844 });
    await c.route(/g1-bild2\.jpg/, async r => { await new Promise(x => setTimeout(x, 1200)); r.continue(); });
    await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])');
    await p.click('#weiter');
    let falsch = 0, neuDa = false;
    for (let i = 0; i < 70; i++) {
      const s = await p.evaluate(() => { const b = document.getElementById('bild'); return { t: document.getElementById('text').textContent, src: b.getAttribute('src'), da: b.complete && b.naturalWidth > 0, versteckt: b.classList.contains('laedt') }; });
      if (s.t === TEXT(1, 1)) { neuDa = true; if (!/g1-bild2\.jpg$/.test(s.src) || !(s.da || s.versteckt)) falsch++; }
      else if (!/g1-bild1\.jpg$/.test(s.src)) falsch++;
      await p.waitForTimeout(25);
    }
    ok(neuDa && !falsch, 'Langsames Bild: Text, Punkte und Pfeile wechseln erst mit dem Bild (' + falsch + ' falsche Momente)');
    await c.close();
  }

  // ---------- Weiterlesen ----------
  {
    const { c, p } = await neu({ width: 390, height: 844 });
    await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
    await p.click('#weiter'); await ruhig(p); await p.click('#weiter'); await textIst(p, TEXT(1, 2)); await ruhig(p);
    ok(JSON.stringify(await p.evaluate(() => JSON.parse(localStorage.getItem('sj.wichtel.seite')))) === '{"1":3}', 'Lesezeichen: Seite 3 steht im Gerät (sj.wichtel.seite)');
    await p.reload(); await p.waitForSelector('#s-bilder:not([hidden])'); await p.waitForTimeout(400);
    ok(await p.locator('#lesezeichen').isVisible() && (await p.locator('#weiterlesen').innerText()) === 'Weiterlesen auf Seite 3' && await p.locator('#von-vorn').isVisible(), 'Neu öffnen: „Weiterlesen auf Seite 3“ und „Von vorn“');
    await p.click('#weiterlesen'); ok(await textIst(p, TEXT(1, 2)), '„Weiterlesen“ springt auf Seite 3'); await ruhig(p);
    await p.goto(B + 'wichtel-kind.html?nr=1'); await p.waitForSelector('#s-video:not([hidden])'); await p.waitForTimeout(300);
    ok((await p.locator('#ueberspringen').innerText()) === 'Weiterlesen auf Seite 3' && (await p.locator('#start-text').innerText()) === 'Von vorn', 'Titelkarte: „Weiterlesen auf Seite 3“ und Start „Von vorn“');
    await p.click('#ueberspringen'); ok(await textIst(p, TEXT(1, 2)), 'Titelkarte: Weiterlesen öffnet Seite 3');
    await c.close();
  }

  // ---------- UNICORN-184: Doppelseite im Querformat ----------
  for (const [name, vp] of [['Tablet quer', { width: 1180, height: 820 }], ['Handy quer', { width: 844, height: 390 }]]) {
    for (const nr of [1, 5]) {   // Geschichte 5 hat die längsten Texte
      const { c, p } = await neu(vp);
      await p.goto(B + 'wichtel-kind.html?nr=' + nr + '&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
      const m = await p.evaluate(() => { const b = document.getElementById('bild').getBoundingClientRect(), t = document.getElementById('text').getBoundingClientRect(); return { bb: b.width, bh: b.height, bx: b.left, tx: t.left, gr: parseFloat(getComputedStyle(document.getElementById('text')).fontSize), quer: document.getElementById('s-bilder').classList.contains('quer') }; });
      ok(m.quer && m.tx > m.bx + m.bb - 1, name + ' Nr. ' + nr + ': Doppelseite, Bild links, Text rechts');
      ok(m.bb >= vp.width * .4 - 1 && m.bh >= vp.height - 22, name + ' Nr. ' + nr + ': Bild ' + Math.round(m.bb / vp.width * 100) + ' % der Breite, volle Höhe (' + Math.round(m.bh) + ' px)');
      if (vp.height >= 600) ok(m.gr >= 20, name + ' Nr. ' + nr + ': Schrift mindestens 20 px (' + m.gr + ')');
      let scroll = 0;
      for (let i = 0; i < 5; i++) {
        if (i) { await p.click('#weiter'); await textIst(p, TEXT(nr, i)); await ruhig(p); }
        if (await p.evaluate(() => { const t = document.querySelector('#blatt .teil-text'); return t.scrollHeight > t.clientHeight + 1; })) scroll++;
      }
      ok(!scroll, name + ' Nr. ' + nr + ': jeder Text ohne Scrollen lesbar (' + m.gr + ' px)');
      ok(await imFenster(p, '#vorlesen'), name + ' Nr. ' + nr + ': „Bommi liest vor“ im Fenster');
      await c.close();
    }
  }
  { // Drehen mitten in der Geschichte: gleiche Seite, Vorlesen läuft weiter, kein Neuladen, danach keine Verschiebung
    for (const weniger of [false, true]) {
      const { c, p } = await neu({ width: 820, height: 1180 }, { weniger });
      await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
      await p.click('#weiter'); await ruhig(p); await p.click('#weiter'); await textIst(p, TEXT(1, 2)); await ruhig(p);
      await p.click('#vorlesen'); await p.waitForFunction(() => !window.wichtelTon.paused, null, { timeout: 5000 }).catch(() => {});
      await p.evaluate(() => { window.__marke = 2; });
      await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(60);
      const an = await bewegung(p);
      await p.waitForTimeout(300); const nach = await p.evaluate(() => performance.now());
      const w = weniger ? ', weniger Bewegung' : '';
      ok(await text(p) === TEXT(1, 2) && await p.evaluate(() => document.getElementById('s-bilder').classList.contains('quer')), 'Drehen' + w + ': gleiche Seite, jetzt Doppelseite');
      ok(await p.evaluate(() => !window.wichtelTon.paused && /g1-bild3\.mp3$/.test(window.wichtelTon.src)), 'Drehen' + w + ': Vorlesen läuft weiter');
      ok(await p.evaluate(() => window.__marke === 2), 'Drehen' + w + ': kein Neuladen');
      ok(!an.some(a => a.dreh), 'Drehen' + w + ': kein Umschlag beim Drehen');
      await p.waitForTimeout(700);
      ok(await verschiebung(p, nach) === 0, 'Drehen' + w + ': danach keine weitere Layout-Verschiebung');
      await p.click('#vorlesen');
      await c.close();
    }
  }

  // ---------- UNICORN-185: Titelkarte, Video ↔ Buch ----------
  for (const [name, vp] of [['Handy', { width: 390, height: 844 }], ['Tablet hoch', { width: 820, height: 1180 }], ['Tablet quer', { width: 1180, height: 820 }]]) {
    const { c, p } = await neu(vp);
    await c.addInitScript(() => { window.__start = null; const f = () => { const s = document.getElementById('start'), v = document.getElementById('s-video'), i = document.getElementById('titelbild');
      if (s && v && !v.hidden && !s.hidden && i && i.getAttribute('src')) { window.__start = performance.now(); return; } requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.goto(B + 'wichtel-kind.html?nr=1'); await p.waitForTimeout(900);
    const t = await p.evaluate(() => window.__start);
    ok(t !== null && t < 300, name + ': Titelkarte mit Bild 1 und Startknopf nach ' + Math.round(t) + ' ms (höchstens 300)');
    ok((await p.locator('#titel-text').innerText()) === 'Bommi zieht ein' && await imFenster(p, '#start') && await imFenster(p, '#film'), name + ': Titel, Startknopf und Bild im Fenster');
    await p.evaluate(() => { document.getElementById('video').muted = true; });
    await p.click('#start'); await p.waitForFunction(() => !document.getElementById('video').paused, null, { timeout: 8000 }).catch(() => {});
    const vor = await p.evaluate(() => performance.now());
    await p.evaluate(() => { const v = document.getElementById('video'); v.pause(); v.dispatchEvent(new Event('ended')); });
    await p.waitForFunction(() => document.getAnimations().some(a => a.effect.target && a.effect.target.id === 'film'), null, { timeout: 3000 }).catch(() => {});
    const bw = await bewegung(p);
    const film = bw.find(a => a.id === 'film' && a.props.includes('transform'));
    ok(film && film.dauer === 380 && /0\.2, 1, 0\.3, 1/.test(film.easing), name + ': Video schrumpft auf Seite 1 in 380 ms mit --kurve-rein');
    ok(bw.every(a => a.props.every(x => x === 'transform' || x === 'opacity')), name + ': Video → Buch nur transform und opacity');
    await p.waitForFunction(() => document.getElementById('s-video').hidden, null, { timeout: 3000 }).catch(() => {});
    ok(await textIst(p, TEXT(1, 0)) && await verschiebung(p, vor) === 0, name + ': danach Seite 1, Layout-Verschiebung 0');
    // „Video noch einmal“ auf Seite 1: spielt von vorn, gezählt wird der Start nur einmal je Seitenaufruf
    ok(await p.locator('#video-nochmal').isVisible(), name + ': „Video noch einmal“ auf Seite 1');
    await p.click('#video-nochmal');
    await p.waitForFunction(() => { const v = document.getElementById('video'); return !v.paused && v.currentTime < 3; }, null, { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => { const v = document.getElementById('video'); return !document.getElementById('s-video').hidden && !v.paused && v.currentTime < 3; }), name + ': „Video noch einmal“ spielt von vorn');
    await p.evaluate(() => { const v = document.getElementById('video'); v.pause(); v.dispatchEvent(new Event('ended')); });
    await p.waitForFunction(() => document.getElementById('s-video').hidden && !document.getElementById('s-bilder').hidden, null, { timeout: 3000 }).catch(() => {});
    const n = await p.evaluate(() => window.wichtelMessung.filter(e => e.props.format === 'video').map(e => e.name));
    ok(n.filter(x => x === 'wichtel_story_started').length === 1 && n.filter(x => x === 'wichtel_story_completed').length === 1, name + ': Video-Start und -Ende je Seitenaufruf einmal gezählt (' + n.join(', ') + ')');
    await c.close();
  }
  { // weniger Bewegung: Einblenden in 120 ms statt Schrumpfen
    const { c, p } = await neu({ width: 390, height: 844 }, { weniger: true });
    await p.goto(B + 'wichtel-kind.html?nr=1'); await p.waitForSelector('#start:not([hidden])');
    await p.evaluate(() => { const v = document.getElementById('video'); v.dispatchEvent(new Event('ended')); });
    await p.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 3000 }).catch(() => {});
    const bw = await bewegung(p);
    ok(bw.length && bw.every(a => a.dauer <= 120 && !a.props.includes('transform')), 'Weniger Bewegung: Video → Buch blendet in 120 ms (' + bw.map(a => a.props + ' ' + a.dauer).join('; ') + ')');
    await c.close();
  }
  { // Eltern-Seite: „Den Kindern zeigen“ trägt Bild 1 der Geschichte (wächst per View Transition auf die Titelkarte)
    const { c, p } = await neu({ width: 390, height: 844 }, { lokal: { 'sj.wichtel': KLEIN } });
    await p.goto(B + 'wichtel.html?vorbereiten=2'); await p.waitForSelector('#s-geschichte:not([hidden]) #vg-aufbau li');
    ok((await p.locator('#vg-kinder-bild').getAttribute('src')) === WK.medien(2).bilder[0].bild && (await p.locator('#vg-kinder').getAttribute('href')) === 'wichtel-kind.html?nr=2', 'Eltern: „Den Kindern zeigen“ mit Bild 1 von Geschichte 2');
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('vg-kinder-bild')).viewTransitionName === 'bommi-bild'), 'Eltern: Bild 1 hat den Namen für den Übergang');
    await p.click('#vg-kinder'); await p.waitForSelector('#s-video:not([hidden]) #start:not([hidden])', { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('titelbild')).viewTransitionName === 'bommi-bild' && /g2-bild1\.jpg$/.test(document.getElementById('titelbild').src)), 'Kinder-Ansicht: Titelkarte mit demselben Bild (gleicher Übergangs-Name)');
    await c.close();
  }

  // ---------- UNICORN-186: Schluss-Seite ----------
  for (const [name, vp] of [['Handy', { width: 390, height: 844 }], ['Tablet hoch', { width: 820, height: 1180 }], ['Tablet quer', { width: 1180, height: 820 }], ['Handy quer', { width: 844, height: 390 }]]) {
    const { c, p } = await neu(vp, { lokal: { 'sj.wichtel': KLEIN } });
    await p.goto(B + 'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
    const start = await p.evaluate(() => performance.now());
    for (let i = 0; i < 4; i++) { await p.click('#weiter'); await ruhig(p); }
    ok(JSON.stringify(await p.evaluate(() => JSON.parse(localStorage.getItem('sj.wichtel.gespielt')))) === '[1]' && (await p.locator('#ende').isHidden()), name + ': „gespielt“ schon beim letzten Bild, Schluss-Seite danach');
    await p.click('#weiter'); await p.waitForSelector('#ende:not([hidden])');
    await p.waitForFunction(() => document.getAnimations().some(a => a.effect.target && a.effect.target.id === 'held'), null, { timeout: 3000 }).catch(() => {});
    const bw = await bewegung(p), held = bw.find(a => a.id === 'held');
    ok(held && /0\.2, 1\.3, 0\.4, 1/.test(held.easing) && bw.every(a => a.props.every(x => x === 'transform' || x === 'opacity')), name + ': Bommel ploppt mit --kurve-feder, nur transform und opacity');
    await p.waitForTimeout(1800);
    ok(await imFenster(p, '#ende') && await imFenster(p, '#fertig') && await imFenster(p, '#noch-einmal'), name + ': Schluss-Seite mit „Fertig“ und „Noch einmal“ ganz im Fenster');
    ok(await p.evaluate(() => [...document.querySelectorAll('#ende .teil')].every(t => t.scrollHeight <= t.clientHeight + 1)), name + ': Schluss-Seite ohne Scrollen');
    ok((await p.locator('#kette-zahl').innerText()) === '1 von 3 Bommeln' && await p.locator('#kette .kb').count() === 3 && await p.locator('#kette .kb.leer').count() === 2, name + ': Bommel an der Kette, „1 von 3 Bommeln“ (Paket Klein)');
    ok((await p.locator('#satz').innerText()) === 'Wo ein Bommel liegt, war ich da.' && (await p.locator('#mitmachen').innerText()).includes('Schild für meine Tür'), name + ': Satz der Figur und Mitmach-Aufgabe');
    ok(await verschiebung(p, start) === 0, name + ': Layout-Verschiebung 0 bis zur Schluss-Seite');
    const done = await p.evaluate(() => window.wichtelMessung.filter(e => e.name === 'wichtel_story_completed' && e.props.format === 'bilder').length);
    ok(done === 1, name + ': wichtel_story_completed (bilder) genau einmal');
    if (name === 'Handy') {
      await p.click('#fertig'); await p.waitForTimeout(500);
      ok(/wichtel-kind\.html/.test(p.url()) && await p.locator('#halte-hinweis').isVisible(), 'Kurzer Tipp auf „Fertig“ tut nichts (Hinweis: gedrückt halten)');
      await p.click('#noch-einmal'); ok(await textIst(p, TEXT(1, 0)), '„Noch einmal“ blättert auf Seite 1'); await ruhig(p);
      for (let i = 0; i < 5; i++) { await p.click('#weiter'); await p.waitForTimeout(120); }
      await p.waitForSelector('#ende:not([hidden])'); await ruhig(p);
      const fb = await p.locator('#fertig').boundingBox();
      await p.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2); await p.mouse.down();
      await p.waitForURL(/wichtel\.html\?fertig=1/, { timeout: 5000 }).catch(() => {}); await p.mouse.up();
      ok(/wichtel\.html\?fertig=1/.test(p.url()), '„Fertig“ 2 Sekunden halten führt in einem Schritt zurück');
      await p.waitForSelector('#s-vorb:not([hidden]) #vorb li', { timeout: 5000 }).catch(() => {});
      ok(await p.locator('#s-vorb').isVisible() && await p.locator('#vorb button.naechste[data-nr="2"]').count() === 1, '„Vorbereiten“: Geschichte 2 ist als Nächstes markiert');
      ok((await p.locator('#fortschritt').innerText()).includes('1 von 3 Bommeln') && (await p.locator('#vorb button[data-nr="1"]').innerText()).includes('gespielt'), '„Vorbereiten“: Stand stimmt (1 von 3 Bommeln, Nr. 1 gespielt)');
    }
    await c.close();
  }
  { // Kleines Handy: Schluss-Seite und Leiste passen auch dort
    const { c, p } = await neu({ width: 375, height: 667 });
    await p.goto(B + 'wichtel-kind.html?nr=8&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])'); await ruhig(p);
    ok(await imFenster(p, '#vorlesen') && await imFenster(p, '#weiter'), 'Handy klein: Leiste und Pfeil im Fenster');
    for (let i = 0; i < 5; i++) { await p.click('#weiter'); await p.waitForTimeout(120); }
    await p.waitForSelector('#ende:not([hidden])'); await p.waitForTimeout(1600);
    ok(await imFenster(p, '#ende') && await imFenster(p, '#fertig'), 'Handy klein: Schluss-Seite ganz im Fenster');
    await c.close();
  }

  ok(!fehler.length, 'keine Skriptfehler ' + fehler.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FEHLER' : 'ALLES OK'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
