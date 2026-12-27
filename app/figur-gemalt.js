// Gemalte Figur, die spricht (UNICORN-456): Mund folgt der Lautstärke, dazu Blinzeln, Atmen, Nicken und Hüpfen.
// Gleiche Steuerung wie die 3D-Figur, darum auch derselbe Name (window.Funkel3D): start, sprich, hoeren, still, freude, zustand.
// Eine Figur braucht drei Bilder: das Grundbild (Mund zu, Augen auf), einen Streifen mit Mundstufen (von fast zu bis weit auf) und einen
// mit Lidstufen (halb, zu). „box“ sagt, wohin ein Ausschnitt im Grundbild gehört. So kostet das Sprechen fast keine Rechenzeit.
// Lacht die Figur auf dem Grundbild mit offenem Mund (Kringel, Knochenfeld, UNICORN-479): „mund.lacht“ dazu. Dann beginnt der Streifen bei „zu“
// und das Grundbild ist die weiteste Stufe. „mund.ruhe“ ist die Stufe, wenn sie schweigt (sonst 0).
export function figur(teil) {
  const F = { an: false, modus: 'still', pegel: null, freudeT: -9, laeuft: false, bilder: 0, letzterPegel: 0, stufe: 0 }, M = teil.mund, RUHE = M.ruhe || 0;
  const lade = (u) => new Promise((ok, nein) => { const b = new Image(); b.decoding = 'async'; b.onload = () => ok(b); b.onerror = nein; b.src = u; });

  function start(el) {
    if (F.an || !el) return;
    F.an = true;
    if (!document.querySelector('style[data-figur-gemalt]')) {   // Vorgabe ohne Gewicht: Die Seite darf Größe und Platz selbst setzen
      const s = document.createElement('style'); s.setAttribute('data-figur-gemalt', '');
      s.textContent = ':where(canvas.figur-bild){display:block;width:100%;height:100%;object-fit:contain}canvas.figur-bild{transform-origin:62% 100%;will-change:transform}';
      document.head.appendChild(s);
    }
    Promise.all([lade(teil.bild), lade(teil.mund.datei), lade(teil.lider.datei)]).then((b) => los(el, b), () => { F.an = false; el.hidden = true; });
  }

  function los(el, [grund, mund, lider]) {
    const B = grund.naturalWidth, H = grund.naturalHeight, flaeche = document.createElement('canvas'), leinwand = document.createElement('canvas');
    flaeche.width = B; flaeche.height = H; leinwand.className = 'figur-bild'; leinwand.width = leinwand.height = 1; el.appendChild(leinwand);
    const f = flaeche.getContext('2d'), l = leinwand.getContext('2d');
    const setze = (streifen, box, k) => { const [x, y, x2, y2] = box, w = x2 - x, h = y2 - y; f.clearRect(x, y, w, h); f.drawImage(streifen, 0, k * h, w, h, x, y, w, h); };
    let gemalt = '', breite = 0;
    function male(m, a) {                  // nur neu malen, wenn sich etwas geändert hat
      const s = m + '/' + a + '/' + breite; if (s === gemalt) return; gemalt = s;
      f.clearRect(0, 0, B, H); f.drawImage(grund, 0, 0);
      const zeile = M.lacht ? m : m - 1; if (zeile >= 0 && zeile < M.stufen) setze(mund, M.box, zeile);
      if (a) setze(lider, teil.lider.box, a - 1);
      l.imageSmoothingQuality = 'high'; l.clearRect(0, 0, leinwand.width, leinwand.height); l.drawImage(flaeche, 0, 0, leinwand.width, leinwand.height);
    }
    function messen() {                    // so viele Punkte, wie man gerade sieht (die Figur steht mal klein in der Ecke, mal groß da)
      const w = leinwand.getBoundingClientRect().width * Math.min(2, window.devicePixelRatio || 1), z = Math.max(80, Math.min(B, Math.ceil(w / 40) * 40));
      if (!w || z === breite) return;
      breite = z; leinwand.width = z; leinwand.height = Math.round(z * H / B); gemalt = '';
    }
    let sichtbar = true;
    if (window.IntersectionObserver) new IntersectionObserver((e) => { sichtbar = e[0].isIntersecting; if (sichtbar) an(); }).observe(el);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) an(); });
    const ruhig = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    let letztes = 0, massT = -9, kiefer = RUHE / M.stufen, nicken = 0, neigen = 0, blinzelT = 2, blinzelA = -9;

    // Schafft das Gerät zwei Sekunden hintereinander keine 32 Bilder je Sekunde, sagt die Figur der Seite einmal Bescheid (UNICORN-381):
    // Dann glänzt der Spiegelrahmen in Stufen und die Lichtpunkte stehen still. Die Figur selbst bewegt sich dann 20-mal je Sekunde.
    let fensterT = 0, fensterN = 0, langsam = 0, takt = 0.024;
    function tempoPruefen(ms) {
      if (F.sparsam) return;
      if (!fensterT || ms - fensterT > 2500) { fensterT = ms; fensterN = 0; return; }
      fensterN++; if (ms - fensterT < 1000) return;
      langsam = fensterN * 1000 / (ms - fensterT) < 32 ? langsam + 1 : 0; fensterT = ms; fensterN = 0;
      if (langsam < 2) return;
      F.sparsam = true; takt = 0.046; window.dispatchEvent(new Event('funkel3d-sparsam'));
    }
    function bild(ms) {
      if (!sichtbar || document.hidden) { F.laeuft = false; return; }
      requestAnimationFrame(bild); tempoPruefen(ms);
      const z = ms / 1000, dt = z - letztes; if (dt < takt) return;              // rund 30 Bilder je Sekunde reichen
      letztes = z; F.bilder++;
      if (z - massT > 0.25) { massT = z; messen(); }
      const n = Math.min(6, dt * 60), weich = (k) => 1 - Math.pow(1 - k, n), spricht = F.modus === 'spricht', hoert = F.modus === 'hoert';
      let p = 0; if (spricht && F.pegel) { try { p = Math.max(0, Math.min(1, F.pegel() || 0)); } catch (e) { p = 0; } }
      F.letzterPegel = p;
      const ziel = spricht ? p : M.lacht && z - F.freudeT < 1.2 ? 1 : RUHE / M.stufen;
      kiefer += (ziel - kiefer) * weich(ziel > kiefer ? 0.6 : 0.3);              // schnell auf, etwas langsamer zu
      F.stufe = Math.min(M.stufen, Math.round(kiefer * M.stufen * (spricht ? 1.05 : 1)));
      if (z > blinzelT) { blinzelA = z; blinzelT = z + (Math.random() < 0.2 ? 0.4 : 2.4 + Math.random() * 3.2); }
      const b = z - blinzelA, lid = b < 0.05 ? 1 : b < 0.14 ? 2 : b < 0.19 ? 1 : 0;
      male(F.stufe, lid);
      if (F.freudeWunsch) { F.freudeWunsch = false; F.freudeT = z; }
      if (ruhig) return;
      nicken += ((spricht ? p : 0) - nicken) * weich(0.25); neigen += ((hoert ? 1 : 0) - neigen) * weich(0.08);
      const h = z - F.freudeT, hopp = h < 0.9 ? Math.sin(h / 0.9 * Math.PI) * 9 : 0;
      leinwand.style.transform = 'translateY(' + (-hopp - Math.sin(z * 2) * 0.5).toFixed(2) + '%) rotate(' + (Math.sin(z * 1.1) * 1.1 - nicken * 2.2 + neigen * 3).toFixed(2) + 'deg) scale(1,' + (1 + Math.sin(z * 2) * 0.006).toFixed(4) + ')';
    }
    function an() { if (!F.laeuft) { F.laeuft = true; requestAnimationFrame(bild); } }
    an();
  }

  window.Funkel3D = {
    start,
    sprich(pegel) { F.modus = 'spricht'; F.pegel = pegel; },
    hoeren() { F.modus = 'hoert'; F.pegel = null; },
    still() { F.modus = 'still'; F.pegel = null; },
    freude() { F.freudeWunsch = true; },
    zustand() { return { modus: F.modus, pegel: F.letzterPegel, bilder: F.bilder, aktiv: F.an, sparsam: !!F.sparsam, stufe: F.stufe }; }
  };
  window.dispatchEvent(new Event('funkel3d-bereit'));
}
