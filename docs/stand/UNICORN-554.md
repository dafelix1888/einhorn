# UNICORN-554: Planer: Meldung verschwindet beim Tippen, andere Länge wird erklärt, ein Satz zum Ort, „ihr“ statt „du“

Stand 31.12.2026, gebaut im Chat mit Felix. Schließt an UNICORN-531 und UNICORN-543 an.

- **Meldung zur Adresse (`adresseDa`, `ADRESSE_FEHLT` in `app/planer.js`):** „Bitte eine Startadresse eingeben …“ verschwindet, sobald im Feld getippt wird. Andere Meldungen bleiben stehen.
- **Andere Länge (`laengeHinweis`):** Weicht die Route um mindestens ein Fünftel und 100 m von der eingestellten Länge ab, steht im Blatt: „494 m statt 800 m: Dort liegt ein guter Platz für den Schluss. Länger? „Andere Route“.“ Ohne gefundenen Ort am Schluss oder beim Rundweg: „… statt der eingestellten … „Andere Route“ zeigt die nächste.“ Nichts steht da, wenn eine Station verschoben wurde.
- **Eine Zeile, drei Fälle (`rueckZeigen`):** Der Satz steht an der Stelle des Tipps „Station gedrückt halten …“, nicht zusätzlich. Vorrang hat „Vorige Route zurückholen“. So bleibt das Blatt gleich hoch und die Karte füllt bei 390 × 664 weiter die obere Hälfte (`tests/fast-lane.test.cjs` hatte die erste Fassung mit eigener Zeile rot gemacht). Bei 390 und 360 px sind es höchstens zwei Zeilen.
- **Station ohne passenden Ort:** nennt den gesuchten Ort einmal („Passt gut: …“), dazu „Passt so. Wer mag, zieht die Station an eine Stelle, die besser passt.“ „Gesucht war: …“ steht nur noch, wenn es keinen Satz für „Passt gut“ gibt.
- **Einhorn, Station 6 und 7 (`app/themen/einhorn/tour.json`):** `wo` und `planer.ort` nennen denselben Ort (ruhige Ecke, am liebsten unten an einem Hügel; Bank oder Baum am Ende des Wegs).
- **Gerät noch offen:** Kommt man von der Startseite (`ziel=wahl`), sagt „So bedient ihr die Karte“: „Spielt ihr später mit Tablet, nehmt zum Setzen der Punkte dasselbe Gerät wie bei der Tour.“ Mit Party bleibt der Satz mit Spiegel, Fernrohr, Lupe oder Zauberbuch.
- **Kleines:** „sucht eine Stelle abseits vom Weg“ (ihr statt du), „etwa 49 Min.“ statt „ca. 49 min“, auf flacher Strecke (höchstens 2 m Unterschied) keine Höhenzeile und kein „10 m hoch“; sonst „· Höhe 14 m“.
- **Testzeit:** Der neue Test `tests/neuling-drei.test.cjs` hätte die Grenze von 610 Sekunden je Teil gerissen. Die Grenze bleibt. `tests/entwurf-karte.test.cjs` stellt die Uhr der Seite vor, statt 8 Sekunden auf das Verschwinden der Meldung zu warten, und prüft dabei neu, dass sie nach 7 Sekunden noch steht.

**Randfälle:** ohne Adresse, unbekannte Adresse, Route kürzer als eingestellt, Route wie eingestellt, andere Route und zurück, Station ohne passenden Ort, flache und hügelige Strecke, mit und ohne Party, kurzer Bildschirm 390 × 664 (tests/neuling-drei.test.cjs, tests/fast-lane.test.cjs)
