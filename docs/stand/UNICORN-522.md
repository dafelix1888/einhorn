# UNICORN-522: Start-Trailer der ganzen Plattform, „Wem helft ihr zuerst?“

Stand 29.12.2026, gebaut im Chat mit Felix („noch einen initialen starttrailer für die gesamte plattform“; Drehbuch vorgelegt, dann „Trailer so bauen“).

- **Idee:** Funkel, Kringel, Knochenfeld und Dodo rufen nacheinander um Hilfe, dann fragt Funkel: „Wem helft ihr zuerst?“ Danach vier Häuser, Adresse und Schatzkarte, die zwei Wege, Preis und Adresse. Am Ende soll Dodo die Kerzen anmachen: erst nur Rauch, dann rutscht ihm doch ein Feuerstrahl heraus. Sein Feuer ist wieder da. 29,9 Sekunden, 14 Szenen.
- **Wo:** im Kopf der Startseite, im Platz aus UNICORN-519 (`.start-film`). Dateien: `start/trailer.mp4`, `trailer.jpg` (Vorschaubild im Film), `trailer-klein.jpg` (Knopf), `trailer.json` (Tafeln, Szenen, Messwerte).
- **Bauen:** `node stimmen/trailer.cjs start` (rund eine Minute, kostet nichts), nur Bilder: `--probe <ordner> 0.5`.
- **Drehbuch:** `stimmen/trailer/start/start.json`. Neu darin: `wer` (wer spricht), `halt` (Sekunden, die das Bild nach dem Satz stehen bleibt), `musik.stuecke` (Musik wechselt mit der Welt), `musik.raster` 4 (Tafeln mindestens auf halbe Schläge).
- **Texte und Zahlen:** `datenStart` in `stimmen/trailer-daten.cjs`. Anzahl, Titel, Alter und Planungszeit kommen aus dem Katalog. Preis-Wort „Vorerst kostenlos“, solange es für eine der Schatzsuchen gilt (HPM-2 B1).
- **Szenen:** `stimmen/trailer-bau/szenen-start.js`. Ruf, „weg!“, Adresse und „Zack!“ stehen jetzt in `szenen-teile.js` und gelten für alle fünf Trailer. Die Szenen der vier Schatzsuchen sind dabei unverändert.
- **Stimmen:** dieselben vier wie in den Trailern (Livia, Frederick, Elinor, Mortimer), je eine eigene Aufnahme ohne Zeitraffer. Kringel spricht aus der Aufnahme des Piraten-Trailers. Neu aufgenommen: 874 Punkte bei ElevenLabs für drei Figuren, je zwei Fassungen.
- **Musik:** die vier vorhandenen Stücke. Alle haben 128 Schläge je Minute und laufen von Anfang an mit, deshalb passt jeder Wechsel. Kein neues Stück.
- **Kommt eine Schatzsuche dazu** oder ändert sich die Planungszeit, stimmt „Vier“ oder „drei Minuten“ nicht mehr: `tests/trailer.test.cjs` wird rot, dann Knochenfeld neu aufnehmen.
- **Falle:** Seit UNICORN-519 hängt der Trailer-Knopf am Haus der Startseite. `aufnahme.cjs` blendet ihn für die Bilder der Häuser aus, sonst steht er in jedem neu gebauten Trailer.
- **Falle:** `setz()` macht jedes Element sichtbar. Wer etwas im Stapel verstecken will, nimmt `display`, nicht `visibility`.
- **Messen:** `trailer_started` und die übrigen mit `ort: 'start'` und leerem `thema`.
- **Gegenhören:** Ein Modell mit Gehör hat jedes Wort richtig mitgeschrieben, keine abgeschnittenen Laute, keine Knackser, der Musikwechsel klingt gewollt. Danach geändert: der Feuerstrahl (vorher gingen die Kerzen ohne Grund an) und Alter und Ort früher im Bild. **Falle:** Der Zähler des Kontos stieg danach um rund 3.000 Punkte, obwohl der Knoten 32 als Preis nennt. Vor dem nächsten Mal `estimate_only` und den Zähler prüfen.
- **Marketer** hat eine eigene Kopie von `start/index.html` (MAR-201): Der Knopf `.start-film` ist jetzt sichtbar.

**Randfälle:** fünf Bildschirmgrößen mit Start-Trailer, Text ragt aus dem Bild, eine Schatzsuche mehr oder weniger, Sprecher fallen sich ins Wort, Länge am Knopf passt nicht zum Film (tests/trailer.test.cjs, tests/startseite.test.cjs)
