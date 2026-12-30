// Klickwege mit Anmeldung und zweitem Gerät (UNICORN-348, Regel A9 in HPM-2): Nach der Anmeldung steht man dort, wo man war,
// und der Stand kommt auf einem zweiten Gerät an. Fünf Wege, je Weg die Zahl der Tipps und ein Bildschirmfoto.
//
// Eine Quelle für zwei Läufe:
//   tests/klickwege.test.cjs        lokal, gegen ein nachgebautes Supabase (Code 123456)
//   tests/generalprobe/wichtel.cjs  auf schatzweg.de, mit echter Anmeldung (Code für das Testkonto über „pruef-anmeldung“)
//
// o = { basis, praxis, geraet() → {c, p}, code() → {email, code} oder {offen}, schritt(name, fn), pruefe(bed, text), bild(p, name) }
// Adressen: schatzweg.de zeigt sie ohne „.html“ (Cloudflare), lokal mit; die Prüfungen nehmen beides.
// Tipps zählen nur Klicks. Tippen in Felder (Name, Mail, Code) zählt nicht mit.
// Am Ende ist die Einhorn-Party wieder aus dem Konto (die Generalprobe braucht ein Konto ohne Party, siehe „Namens-Sätze“).
module.exports = async function kontoWege(o) {
  const { basis, schritt, pruefe, bild } = o;
  const praxis = o.praxis || '';
  const mit = (u, q) => u + (praxis ? (u.includes('?') ? '&' : '?') + praxis.replace(/^[?&]/, '') : '') + (q || '');
  const bericht = [];
  const geraete = [];
  const neu = async () => { const g = await o.geraet(); geraete.push(g); g.p.on('dialog', d => d.accept().catch(() => {})); return g; };
  function weg(name) {
    const w = { name, tipps: 0, hakt: [] };
    bericht.push(w);
    w.tipp = async (p, sel) => { w.tipps++; await p.locator(sel).first().click({ timeout: 10000 }); };
    return w;
  }
  // Anmelde-Fenster von Konto.bereit: Mail, „Code schicken“, Code, „Anmelden“
  async function anmelden(w, p) {
    const z = await o.code(); if (z.offen) return z;
    await p.waitForSelector('#kd-mail', { timeout: 10000 }); await p.fill('#kd-mail', z.email); await w.tipp(p, '#kd-los');
    await p.waitForSelector('#kd-code', { timeout: 10000 }); await p.fill('#kd-code', z.code); await w.tipp(p, '#kd-ok');
    await p.waitForFunction(() => window.Konto && Konto.angemeldet(), null, { timeout: 20000 });
    await p.waitForFunction(() => !document.querySelector('dialog.konto-dlg[open]'), null, { timeout: 20000 }).catch(() => {});
    return z;
  }
  // Wo steht man im Wichtel-Bereich? Vorbereiten (5) oder eine Geschichte (6) sind beide richtig: Es geht dort weiter, wo die Familie war.
  const wichtelStelle = p => p.evaluate(() => { const s = document.querySelector('section[data-schritt]:not([hidden])'); if (!s) return { ok: false, text: 'nichts' };
    const h = s.querySelector('h1,h2'); const n = +s.getAttribute('data-schritt'); return { ok: n === 5 || n === 6, text: (h ? h.innerText.trim() : s.id).slice(0, 40) }; }).catch(() => ({ ok: false, text: '?' }));
  const sichtbar = (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
  let D1 = null, D2 = null, D3 = null, eingeloggt = false, partyDa = false;

  try {
    // Weg 1: Wichtel, Landingpage bis Geschichte 2, dort anmelden → man steht in Geschichte 2
    await schritt('Klickweg A9, Weg 1 (Wichtel): nach der Anmeldung in Geschichte 2', async () => {
      const w = weg('Wichtel: Landingpage → Geschichte 2 → Anmelden');
      D1 = await neu(); const p = D1.p;
      await p.goto(mit(basis + '/wichtel/'));
      if (praxis) await p.$eval('a.zweit', (a, q) => { const u = new URL(a.href); u.searchParams.set('pruefung', q); a.href = u.href; }, praxis.replace(/^.*=/, ''));
      await w.tipp(p, 'a.zweit');
      await p.waitForSelector('#pakete button', { timeout: 8000 }).catch(() => {});
      if (!(await sichtbar(p, '#pakete button')) && await sichtbar(p, '#los')) await w.tipp(p, '#los');
      await w.tipp(p, '[data-paket=ganz]'); await w.tipp(p, '#s-auswahl [data-weiter]');
      await w.tipp(p, '[data-szenario=gemischt]'); await w.tipp(p, '#s-szenario [data-weiter]');
      await w.tipp(p, '#vorbereiten'); await p.waitForSelector('#s-vorb:not([hidden])', { timeout: 10000 });
      await w.tipp(p, '#vorb li:nth-child(2) button');
      await p.waitForSelector('#s-geschichte:not([hidden])', { timeout: 10000 });
      await w.tipp(p, '#vg-kinder');
      await p.waitForSelector('#s-schranke:not([hidden])', { timeout: 15000 });
      await w.tipp(p, '#anmelden');
      const z = await anmelden(w, p); if (z.offen) return z;
      eingeloggt = true;
      await p.waitForSelector('#s-video:not([hidden]), #s-bilder:not([hidden])', { timeout: 20000 }).catch(() => {});
      const u = new URL(p.url()), da = await sichtbar(p, '#s-video:not([hidden]), #s-bilder:not([hidden])');
      await bild(p, 'a9-1-wichtel');
      w.ergebnis = da && u.searchParams.get('nr') === '2' ? 'steht in Geschichte 2' : 'steht auf ' + u.pathname + u.search;
      pruefe(/\/wichtel-kind(\.html)?$/.test(u.pathname) && u.searchParams.get('nr') === '2', 'nach der Anmeldung auf ' + u.pathname + u.search + ' statt Geschichte 2');
      pruefe(da, 'Geschichte 2 zeigt weder Video noch Bilder');
      return { info: w.tipps + ' Tipps, ' + w.ergebnis };
    });

    // Weg 2: Einhorn, Planer bis zur Party, „Speichern und teilen“ → nach dem Code dieselbe Party-Seite, Party liegt im Konto
    await schritt('Klickweg A9, Weg 2 (Einhorn): nach „Speichern und teilen“ in der eigenen Party', async () => {
      const w = weg('Einhorn: Planer → Party → Speichern und teilen');
      D2 = await neu(); const p = D2.p;
      await p.goto(mit(basis + '/app/planer.html?thema=einhorn'));
      await w.tipp(p, 'button:has-text("Drinnen")');   // geht gleich zur Party (UNICORN-447)
      await p.waitForSelector('#name', { timeout: 15000 });
      await p.fill('#name', 'Mia'); await p.fill('#alter', '6');
      await p.fill('#datum', new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10));
      await w.tipp(p, '#weiter');   // eine Seite (UNICORN-446)
      await p.waitForSelector('button:has-text("Speichern und teilen")', { timeout: 15000 });
      partyDa = true;
      const vorher = new URL(p.url());
      await w.tipp(p, 'button:has-text("Speichern und teilen")');
      const z = await anmelden(w, p); if (z.offen) return z;
      eingeloggt = true;
      await p.waitForFunction(() => { const q = window.Party && Party.lesen('einhorn'); return !!(q && q.server && q.server.id); }, null, { timeout: 20000 }).catch(() => {});
      // Teilen-Blatt danach: schließen, wie Eltern es tun würden
      if (await sichtbar(p, 'dialog[open] .neben, dialog[open] [data-zu], dialog[open] #kd-zu')) await w.tipp(p, 'dialog[open] .neben, dialog[open] [data-zu], dialog[open] #kd-zu');
      const u = new URL(p.url()), gesichert = await p.evaluate(() => { const q = window.Party && Party.lesen('einhorn'); return !!(q && q.server && q.server.id); });
      const titel = (await p.locator('h1').first().innerText().catch(() => '')).trim();
      await bild(p, 'a9-2-einhorn');
      w.ergebnis = (u.pathname === vorher.pathname ? 'bleibt auf „' + titel + '“' : 'springt auf ' + u.pathname) + (gesichert ? ', Party im Konto' : ', Party NICHT im Konto');
      pruefe(u.pathname === vorher.pathname && u.searchParams.get('thema') === 'einhorn', 'nach der Anmeldung auf ' + u.pathname + u.search + ' statt der Party');
      pruefe(/Mia/.test(titel), 'Party-Seite zeigt „' + titel + '“');
      pruefe(gesichert, 'Party nach der Anmeldung nicht im Konto');
      // UNICORN-463: danach stehen die Links zum Teilen gleich da, ohne weiteren Tipp, „Einladung teilen“ hat den Fokus
      await p.waitForFunction(() => document.activeElement && document.activeElement.getAttribute('data-teile') === 'gast', null, { timeout: 5000 }).catch(() => {});
      const teile = await p.$$eval('[data-teile]', l => l.filter(x => x.offsetParent).map(x => x.getAttribute('data-teile')));
      pruefe(teile[0] === 'gast' && teile.includes('tablet'), 'nach dem Speichern keine Teilen-Knöpfe (' + teile.join(',') + ')');
      pruefe(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-teile') === 'gast'), 'nach dem Speichern hat „Einladung teilen“ nicht den Fokus');
      pruefe(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nach dem Speichern ragt etwas heraus');
      w.ergebnis += ', ' + teile.length + ' Teilen-Knöpfe';
      return { info: w.tipps + ' Tipps, ' + w.ergebnis };
    });

    // Weg 3: frischer Browser, über die Übersicht anmelden → beide Abenteuer mit Stand, „Weiter“ führt hin
    await schritt('Klickweg A9, Weg 3 (zweites Gerät): Übersicht zeigt beide Abenteuer, „Weiter“ führt hin', async () => {
      if (!eingeloggt) return { offen: 'braucht Weg 1 oder 2' };
      const w = weg('Zweites Gerät: Übersicht → Anmelden → Weiter');
      D3 = await neu(); const p = D3.p;
      await p.goto(mit(basis + '/app/'));
      await w.tipp(p, '#kopf-konto, .kopfzeile button:has-text("Anmelden")');
      if (!(await sichtbar(p, '#kd-mail'))) await w.tipp(p, 'dialog[open] [data-konto="anmelden"], dialog[open] button:has-text("Anmelden")');
      const z = await anmelden(w, p); if (z.offen) return z;
      await p.waitForTimeout(1500);
      if (!/\/app\/(index\.html)?$/.test(new URL(p.url()).pathname)) await p.goto(mit(basis + '/app/'));
      await p.waitForTimeout(1500);
      const text = await p.locator('main').first().innerText().catch(() => '');
      const wichtel = await p.evaluate(() => { try { return (JSON.parse(localStorage.getItem('sj.wichtel') || 'null') || {}).nr || []; } catch (e) { return []; } });
      const einhorn = await p.evaluate(() => !!(window.Party && Party.lesen('einhorn')));
      await bild(p, 'a9-3-uebersicht');
      const zeigtW = /Bommi|Wichtel/.test(text), zeigtE = /Mia/.test(text);
      w.ergebnis = 'Übersicht: Wichtel ' + (zeigtW ? 'ja' : 'nein') + ' (' + wichtel.length + ' Geschichten auf dem Gerät), Einhorn-Party ' + (zeigtE ? 'ja' : 'nein') + (einhorn ? '' : ' (nicht auf dem Gerät)');
      pruefe(wichtel.length === 8, 'Wichtel-Plan kommt nicht auf das zweite Gerät (' + wichtel.length + ' Geschichten)');
      pruefe(einhorn, 'Einhorn-Party kommt nicht auf das zweite Gerät');
      pruefe(zeigtW && zeigtE, 'Übersicht zeigt nicht beide Abenteuer: ' + w.ergebnis);
      // „Weiter“ je Abenteuer: Hauptknopf der Karte tippen, Ziel ansehen, zurück zur Übersicht
      const ziel = async (sel) => {
        await p.goto(mit(basis + '/app/')); await p.waitForTimeout(1500);
        if (!(await sichtbar(p, sel))) return 'kein Knopf';
        await w.tipp(p, sel); await p.waitForLoadState('domcontentloaded'); await p.waitForTimeout(1500);
        const x = new URL(p.url()); return x.pathname + x.search + x.hash;
      };
      // Karten unter „Weitermachen“ (UNICORN-347): „Weiter“ nennt die Stelle und führt hin
      const zielE = await ziel('.handy .wm[data-welt="einhorn"] a.m-weiter');
      const zielW = await ziel('.handy .wm[data-welt="wichtel"] a.knopf, .handy .klein-karte[data-welt="wichtel"] a.knopf, .handy .geschafft a.g-zeile[data-welt="wichtel"]');   // seit UNICORN-430 klein unter „Auch angefangen“, alles gesehen (Testkonto): Zeile unter „Geschafft“ (UNICORN-495)
      await p.waitForTimeout(800); const kind = /wichtel-kind\.html\?nr=\d/.test(zielW), st = kind ? { ok: true, text: 'Geschichte ' + zielW.slice(-1) } : await wichtelStelle(p), vorb = st.ok;
      await bild(p, 'a9-3-weiter-wichtel');
      w.ergebnis += '; „Weiter“ Einhorn → ' + zielE + '; „Weiter“ → ' + zielW + ' („' + st.text + '“)';
      pruefe(/party(\.html)?\?thema=einhorn/.test(zielE), '„Weiter“ bei Einhorn führt nach ' + zielE + ' statt zur Einhorn-Party');
      pruefe(/\/wichtel(-kind)?(\.html)?([?#]|$)/.test(zielW) && vorb, '„Weiter“ bei Wichtel führt nach ' + zielW + ' statt zu Vorbereiten oder der Geschichte');
      return { info: w.tipps + ' Tipps, ' + w.ergebnis };
    });

    // Weg 4: erstes Gerät abmelden und wieder anmelden → Stand ist wieder da
    await schritt('Klickweg A9, Weg 4 (erstes Gerät): abmelden und wieder anmelden, Stand ist noch da', async () => {
      if (!D1 || !eingeloggt) return { offen: 'braucht Weg 1' };
      const w = weg('Erstes Gerät: Abmelden → Anmelden');
      const p = D1.p;
      await p.goto(mit(basis + '/app/wichtel.html'));
      await p.waitForSelector('section[data-schritt]:not([hidden])', { timeout: 15000 });
      await w.tipp(p, '#kopf-konto, .kopfzeile .kopf-konto');
      await w.tipp(p, 'dialog[open] [data-konto="abmelden"], #einst [data-konto="abmelden"]');   // Fenster „Euer Konto“ (UNICORN-495)
      await p.waitForFunction(() => !Konto.angemeldet(), null, { timeout: 15000 });
      const nachAbmelden = await p.evaluate(() => ((JSON.parse(localStorage.getItem('sj.wichtel') || 'null') || {}).nr || []).length);
      await p.waitForSelector('.kd-abgemeldet', { timeout: 15000 }).catch(() => {});
      await p.keyboard.press('Escape').catch(() => {});
      await p.waitForURL(u => /\/app\/(index\.html)?$/.test(new URL(u).pathname), { timeout: 5000 }).catch(() => {});   // zu: Die Seite zeigt den Stand nicht mehr, es geht zur Übersicht
      await p.goto(mit(basis + '/app/wichtel.html')); await p.waitForTimeout(1000);
      await w.tipp(p, '#kopf-konto, .kopfzeile button:has-text("Anmelden")');
      if (!(await sichtbar(p, '#kd-mail'))) await w.tipp(p, 'dialog[open] [data-konto="anmelden"], dialog[open] button:has-text("Anmelden")');
      const z = await anmelden(w, p); if (z.offen) return z;
      await p.waitForTimeout(2000);
      const nach = await p.evaluate(() => ({ nr: ((JSON.parse(localStorage.getItem('sj.wichtel') || 'null') || {}).nr || []).length, url: location.pathname + location.search, einhorn: !!localStorage.getItem('sj.party.einhorn') }));
      await bild(p, 'a9-4-wieder-angemeldet');
      w.ergebnis = 'nach Abmelden ' + nachAbmelden + ' Geschichten auf dem Gerät, nach Anmelden ' + nach.nr + ', Einhorn-Party ' + (nach.einhorn ? 'da' : 'fehlt') + ', steht auf ' + nach.url;
      pruefe(nach.nr === 8, 'Wichtel-Plan nach erneuter Anmeldung nicht da (' + nach.nr + ')');
      pruefe(!partyDa || nach.einhorn, 'Einhorn-Party nach erneuter Anmeldung nicht auf dem Gerät');
      pruefe(/\/wichtel(\.html)?([?#]|$)/.test(nach.url), 'nach der Anmeldung auf ' + nach.url + ' statt Wichtel');
      return { info: w.tipps + ' Tipps, ' + w.ergebnis };
    });

    // Weg 5: angemeldet von Wichtel in den Einhorn-Planer und zurück
    await schritt('Klickweg A9, Weg 5 (angemeldet): von Wichtel zum Einhorn und zurück', async () => {
      if (!D3 || !eingeloggt) return { offen: 'braucht Weg 3' };
      const w = weg('Wechsel: Wichtel → Einhorn → Wichtel');
      const p = D3.p;
      await p.goto(mit(basis + '/app/wichtel.html'));
      await p.waitForSelector('section[data-schritt]:not([hidden])', { timeout: 15000 });
      await w.tipp(p, '.kopfzeile a:has-text("Alle Abenteuer")');
      await p.waitForLoadState('domcontentloaded'); await p.waitForTimeout(1000);
      await w.tipp(p, '.kachel[data-kachel="einhorn"] h3'); await w.tipp(p, '#jetzt .sb-fuss a.voll');   // „Alle Abenteuer“ ist die Liste (UNICORN-546): Kachel, dann „Weiter“
      await p.waitForLoadState('domcontentloaded'); await p.waitForTimeout(1000);
      const beimEinhorn = new URL(p.url()), anE = await p.evaluate(() => !!(window.Konto && Konto.angemeldet()));
      await bild(p, 'a9-5-einhorn');
      await w.tipp(p, '.kopfzeile a:has-text("Alle Abenteuer")');
      await p.waitForLoadState('domcontentloaded'); await p.waitForTimeout(1000);
      await w.tipp(p, '.kachel[data-kachel="wichtel"] h3'); await w.tipp(p, '#jetzt .sb-fuss a.voll');
      await p.waitForLoadState('domcontentloaded');
      await p.waitForSelector('section[data-schritt]:not([hidden])', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
      const st = /wichtel-kind\.html/.test(p.url()) ? { ok: true, text: 'Geschichte ' + new URL(p.url()).searchParams.get('nr') } : await wichtelStelle(p);   // kleine Karte führt direkt in die Geschichte (UNICORN-430)
      const zurueck = await p.evaluate(() => ({ url: location.pathname, an: !!(window.Konto && Konto.angemeldet()) }));
      zurueck.vorb = st.ok; zurueck.text = st.text;
      await bild(p, 'a9-5-zurueck');
      w.ergebnis = 'Einhorn: ' + beimEinhorn.pathname + beimEinhorn.search + (anE ? ' (angemeldet)' : ' (NICHT angemeldet)') + '; zurück: ' + zurueck.url + ' („' + zurueck.text + '“)' + (zurueck.an ? '' : ', abgemeldet');
      pruefe(/\/app\/party(\.html)?$/.test(beimEinhorn.pathname) && beimEinhorn.searchParams.get('thema') === 'einhorn', 'Einhorn-Kachel führt nach ' + beimEinhorn.pathname + ' statt zur eigenen Party');
      pruefe(anE && zurueck.an, 'beim Wechsel abgemeldet');
      pruefe(zurueck.vorb, 'zurück bei Wichtel weder in Vorbereiten noch in der Geschichte (' + zurueck.url + ', ' + zurueck.text + ')');
      return { info: w.tipps + ' Tipps, ' + w.ergebnis };
    });
  } finally {
    // Einhorn-Party wieder aus dem Konto und von den Geräten
    if (partyDa) for (const g of [D2, D3, D1].filter(Boolean)) {
      await g.p.goto(mit(basis + '/app/party.html?thema=einhorn')).catch(() => {});
      await g.p.waitForFunction(() => window.Party && window.Konto, null, { timeout: 10000 }).catch(() => {});
      const weg = await g.p.evaluate(async () => {
        try { const q = window.Party && Party.lesen('einhorn'); if (q && window.Konto && Konto.angemeldet()) { await Konto.serverLoeschen('einhorn', q); Party.loeschen('einhorn'); return true; } } catch (e) {}
        return false;
      }).catch(() => false);
      if (weg) break;
    }
    for (const g of geraete) await g.c.close().catch(() => {});
  }
  return bericht.map(w => ({ weg: w.name, tipps: w.tipps, ergebnis: w.ergebnis || 'abgebrochen' }));
};
