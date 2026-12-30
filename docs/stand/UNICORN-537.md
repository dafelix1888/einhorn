# UNICORN-537: Startseite und vier Landingpages ohne eigene Farbwerte (HPM-2 C1, aus MAR-198)

Stand 30.12.2026, Lauf Unicorn 21:14-085338.

- **Vorher:** Die Leiste `.bleib` auf Einhorn, Piraten, Dino und Ritter trug einen Ersatzwert `rgba(128,128,128,.3)`, der nie galt. `start/start.css` hatte einen festen Schatten, vier schwarze Masken und sieben Farbmischungen (`color-mix`), die Zeichnung des Regenbogens drei feste Lichtfarben (`stop-color`).
- **Jetzt:** Alle Werte stehen in `app/basis.css` (Block `[data-seite="start"]`, `--schatten`, `--maske`, `--licht-1` bis `-3`, `--weich`, `--glas-hell`, `--glut-2-weich`, `--glut-3-weich`; die Tropfen-Töne `--f-tief` und `--f-schein` am Tropfen selbst, weil sie aus seiner eigenen Farbe entstehen). Die Seiten nutzen nur noch `var(--…)`. Die Zeichnung kommt weiter aus `tools/startseite/welten.cjs`.
- **Aussehen:** unverändert. Bildschirmfotos alt und neu bei 390 und 1280 px sind Byte für Byte gleich, die berechneten Farben (Leiste, Schatten, Glut, Tropfen, Masken, Licht) auch.
- **Test:** in `tests/basis.test.cjs` (eigene Datei hätte die Zeitgrenze je Testteil gerissen, `tests/auswahl.test.cjs`), auf dem alten Stand 17 Fehler, jetzt grün.
- **Nicht geändert:** `theme-color` im Kopf (Pflicht laut `tests/basis.test.cjs`, kein Stil). Der Hinweis zu `trailerSek` (30 und 29 im Katalog, 41 und 42 im Text der Landingpages) ist nicht Teil dieses Tickets.

**Randfälle:** Tropfen nehmen ihre eigene Farbe (Mischung am Element, nicht an der Wurzel), Thema ohne `--rand` (gibt es nicht, `tests/basis.test.cjs` verlangt es je Thema), schmal und breit gleich (tests/basis.test.cjs, Vergleich der Bildschirmfotos im Lauf)
