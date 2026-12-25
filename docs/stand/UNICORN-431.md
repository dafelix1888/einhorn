# UNICORN-431: Kachel mit Kurztext und Trailer, rechte Spalte wird der Steckbrief

Felix, 25.12.: Trailer und eine ganz kurze Zusammenfassung ohne Öffnen; die rechte Spalte wegklicken können.

| Datei | Was |
|---|---|
| `app/ueb-kachel.js` | Kachel: in Ruhe „▶ 0:44“ (Länge aus `trailerSek`) oder „Bald“ unten links, darunter „Alter, Preis-Wort klein“. Maus darüber oder Tab: Kurztext `satz`, Knopf „Trailer“, Herz (`data-merken`), über dem Bild, nichts verschiebt sich. Handy (`hover:none`): „▶ 0:44“ ist der Trailer-Knopf (44 px). |
| `app/ueb-spalte.js` | Steckbrief in `#jetzt`: beim Laden zu (`.raster.mit-steckbrief` fehlt, die Mitte reicht bis rechts). Klick auf eine Kachel öffnet ihn, „Trailer“ öffnet und spielt. ×, Esc, Zurück-Taste (eigener Eintrag im Verlauf) schließen. Bleibt zu bis zum nächsten Klick, auch beim Wechsel der Seite. Bis 1180 px als Fläche rechts über allem, bis 820 px als Blatt von unten. `window.UebSpalte` (`oeffnen`, `schliessen`, `zeichnen`, `offen`). |
| `app/themen/index.json` | Feld `satz` je Abenteuer (höchstens 90 Zeichen). |
| `app/index.html` | `zeigen()` schreibt rechts nicht mehr „Eure nächste Tour/Party“, sondern frischt nur den Steckbrief auf. „Eure nächste …“ steht weiter unter der Mitte (`.mobil-jetzt`). |
| `app/sw.js` | `steckbrief.js` in `DATEIEN` (wird vom Steckbrief nachgeladen, ebenso `bescheid.js`). |

- Zahlen: Für, Dauer, Aufwand aus `app/steckbrief.js` (wie die Landingpage). Kosten nur als grobe Spanne auf volle 10 € (HPM-2 A8, Fassung 12), gerechnet in `ueb-spalte.js` (`UebSpalte.grob`). Den Text vereinheitlicht danach UNICORN-439.
- Video: entsteht erst beim Tipp auf „Trailer“. Messen wie bisher (`trailer_started`, `trailer_progress`, `trailer_completed`) mit `ort` `kachel` oder `steckbrief`. Der Trailer über allem (Startseite, Seite des Abenteuers) bleibt mit `ort` `app`.
- „Bald“: Hauptknopf „Bescheid geben“ nur, wenn `Bescheid.an()`; sonst nur das Herz.
- Test: `tests/steckbrief-kachel.test.cjs`.
