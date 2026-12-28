# UNICORN-486: „Auf Papier“ als Vorauswahl, Weitersagen von überall, kürzerer Einhorn-Trailer

Stand 28.12.2026, gebaut im Chat mit Felix (seine Antworten vom 28.12., 7:11). Nimmt UNICORN-466 mit.

- **Vorauswahl (F3):** Eine neue Party beginnt mit „Auf Papier“ (`Party.materialVorwahl(tour, mitTablet)`). Beim Anlegen stehen zwei offene Karten da: „Auf Papier“ und „Mit Tablet“ (`womitWahl` in `party.html`). „Mit Tablet“ startet mit „Gemischt“ und merkt sich den zuletzt gewählten Weg (`tabletWeg`). „Material“ und „Liest vor“ gibt es nur mit Tablet. Partys von früher bleiben, wie sie sind.
- **Fahrplan:** ohne Party 7 Schritte (Route, Karten, Party, Einladung, Generalprobe, Partytag, Abschluss), mit Tablet 9.
- **Planer:** Die Stationstexte folgen der Vorauswahl. Neu je Station `planer.papier` in allen vier `tour.json`: kein Spiegel, Fernrohr, keine Lupe, kein Zauberbuch, keine Kreide. `tests/material-weg.test.cjs` prüft das für jedes Thema mit `papier` im Katalog. **Bekommt der Detektiv eine Fassung auf Papier, braucht er diese Texte auch.**
- **Steckbrief (A8):** „Aufwand“ nennt zuerst die Minuten auf Papier (Einhorn 40 bis 65), klein dahinter die Spanne mit Tablet. Vorher stand dort „30 bis 170 Min.“ über alle Wege. Aus `Steckbrief.schatzsuche` (`aufwand.papier`, `aufwand.mitTablet`).
- **Reihenfolge der Wege** überall: „Ohne Tablet“ zuerst, dann „Mit Tablet“ (`wegGruppen`, Landingpages).
- **„Ein Handy geht auch“:** Startseite, Landingpages und die Karte „Mit Tablet“.
- **Weitersagen (A14):** `app/weitersagen.js`. Knopf mit `data-weitersagen="<ort>"`, dazu von selbst in jeder Zeile „Rechtliches“. Link mit `utm_source=empfehlung`, Ereignis `schatzweg_shared` {ort, weg, thema}. Nach der Party dazu „Fürs nächste Mal“ (`weitersagenKarte`). Datenschutz Abschnitt 5 und 6 ergänzt.
- **Trailer Einhorn (A10):** Fassung A mit sechs Tafeln, 40 Sekunden statt 72, aus derselben Aufnahme (keine Kosten). Neu sind die Tafeln mit Schatzkarte und Wegkarten. Texte unten in den Tafeln stehen jetzt mittig (`.unten{display:block}` gegen den Baustein aus `basis.css`). Piraten, Dino und Ritter folgen mit UNICORN-418 nach diesem Muster.
- **Musterkarten** in `docs/muster/karten` und auf den vier Landingpages neu gezeichnet (`karten-bilder.cjs` im Repo Marketer, erfundene Kleinstadt): Sie zeigten noch die alte Funkel und Stände von vor UNICORN-477.
- **`start/party.webp`** neu, mit der Vorauswahl.
- **Nebenbei:** Auf der Schluss-Seite im Spiel brach bei langem Namen das Datum um („28. Dezember / 2026“), dann passte die Seite mit Foto nicht mehr auf den Bildschirm. Das Datum bleibt jetzt zusammen, das Foto ist etwas kleiner (`.ab-urk-foto`).
- **Falle:** Die Generalprobe (`tests/generalprobe/wichtel.cjs`) prüft live die Reihenfolge der Material-Wege. Wer sie ändert, zieht die Liste dort nach.
- **Tests:** `weitersagen` neu; Schrittzahl und Vorauswahl in `klickzahl` (geht jetzt beide Wege), `fahrplan`, `gesamtablauf`, `fast-lane`, `auf-papier`, `material-weg`, `fuenf-wege`, `messpunkte` und den Touren. `dauer.json` mit den gemessenen Zeiten aus der Pipeline neu eingetragen (Summe sank um 120 Sekunden), Grenze unverändert.
