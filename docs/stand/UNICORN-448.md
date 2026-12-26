# UNICORN-448: Test-Besuch für die vier Messpunkte (26.12.2026)

- Alle vier Messpunkte aus UNICORN-350 sind einmal in `events` angekommen: `material_geoeffnet`, `druck_geoeffnet`, `druck_gedruckt`, `tour_beendet`.
- Lücke behoben: Seiten ohne `m.js` (Druckseite, Spiel) senden direkt über `Konto.mkMelden` und gaben `?pruefung=` bisher nicht mit. Jetzt kommt `pruefung` (`test` oder `praxis`) auch dort mit, wie bei `m.js`. Test: `tests/nachreichen.test.cjs`, Teil 4.
- Falle: Ein Browser ohne Bildschirm (Kennzeichen „HeadlessChrome“) wird von `track` als Bot verworfen. Für Test-Besuche ein normales Browser-Kennzeichen setzen.
