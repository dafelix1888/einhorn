# UNICORN-455: Außenblick auf Einhorn, Piraten, Dino und Ritter

27.12.2026, Auftrag Felix im Chat (Bericht „Schatzsuchen im Außenblick“, dazu zwei Rückmeldungen von Kunden).

## Im Spiel (`app/spiel.html`)

- **Ankommen:** „Angekommen!“ und der Knopf „Alle da, los!“ stehen unter dem Gerät (`#pop`, Klasse `ankunft`), nicht mehr als Karte mitten darin. Im Gerät steht die Figur groß.
- **Querformat:** ab 700 px Breite quer liegt das Gerät links, Text und Knopf (`.tour-text`) rechts. Handy quer hat eigene, kleinere Größen.
- **Fortschritt:** Karte, Nest und Kessel stehen jetzt auch im Spiel oben links (`ZFORM`, `Party.zeichen`). Das neue Teil kommt mit dem Tipp auf den Knopf der Station, groß eingeblendet mit dem Ton „Zauber“. `fortschritt.finaleAb` sagt, ab welchem Schritt der letzten Station das siebte Teil zählt.
- **Station 6 in zwei Schritten:** `vorherSay/vorherGo/vorherTask/vorherPic` (Dino: erst suchen, dann das Ei) oder `danachGo/danachTask/danachPic` (Piraten, Ritter: erst schleichen oder flüstern, dann die Auflösung). Schlüssel für die Aufnahme: `s5.vorher`.
- **Drinnen kein Heimweg:** Am Schluss steht „Tschüss sagen“, das führt direkt auf „Zu Hause“ (`ohneHeimweg()`).
- **Schluss-Satz** je Schatzsuche in `spiel.endeTun`, Bild in `spiel.endeBild`. „Zu Hause“ zeigt das fertige Zeichen in der Farbe der Geschichte.
- „Anhören“ statt „Käpt’n Kringel sprechen lassen“. Beim Sprechen bleibt das Bild zu sehen.
- **Behoben:** `FARBE` (Farben je Station) wurde seit UNICORN-356 von der Klangfarbe überschrieben, jetzt `KLANG_FARBE`.

## Texte, Bilder, Ausdrucke

- Piraten: Krabbenspur statt Pfoten (`spuren.webp`, auch auf Karte und Papier), `sandx.webp` vor der Kiste, `nebel.webp`, Kringel nennt am Anfang die sieben Fetzen, „Linie am Boden“, „Werft die Kugeln hinein“. Drei Druckvorlagen, die im Spiel niemand braucht, stehen nur noch in der Liste, wenn kein Material-Weg gewählt ist. Krabbe zum Falten: vorne schlafend, hinten wach.
- Dino: „Hut aus Luft“ auch bei Kaufen und Selbst machen, eigener Satz für Station 2 „Ganz digital“, Farnblatt 4 drinnen in der Ecke des nächsten Zimmers.
- Ritter: „eine Tür“ statt „ein Auto“, „Im Licht liegt mein Schatz!“ (nur mit echtem Schatz), Zutat 3 ist ein lila Stern, Hauptknopf kräftig rot, Station 7 auf Papier in getrennten Blöcken.
- Einhorn: Fuchs-Tür drinnen weg (`material.kauf.erzaehlerWieDraussen`), neutrale Orte, Blatt mit Hufen und Pfoten und Blatt „Wolke“ bei Selbst machen, Bau als gemaltes Bild statt zweiter Funkel, Einstieg rund 5 Sekunden kürzer, überall „Band“ statt „Schleife“ (dafür keine neue Aufnahme nötig).
- Eltern-Seiten: Straßen-Hinweis nur beim Einhorn, Titel in „Alle Abenteuer“ zweizeilig. Schatzkarte: oben mehr Abstand, das Schriftband verdeckt keine Nummer mehr.

## Tests

`tests/aussenblick.test.cjs` (neu) hält die Punkte fest: Ankommen, Querformat an allen sieben Stationen, Fund, Station 6, drinnen kein Heimweg, Kontrast Ritter, Texte.

## Offen

Stationsbilder beim Einhorn im gemalten Stil: eigenes Ticket, kostet Punkte und braucht vorher eine Entscheidung zum Stil.

## Aufnahmen

Elf Sätze neu (Einhorn 2, Piraten 5, Dino 2, Ritter 2), am Branch über „Stimmen erzeugen“, rund 1.000 Punkte. Die Hörproben von Einhorn und Piraten (`hoerprobe.mp3`, auch „Gruß anhören“ in der Einladung) sprachen noch mit der alten Stimme, jetzt sind sie der neue erste Satz der Tour (12 und 18 Sekunden).

## Testzeit

Der neue Test riss die Grenze von 610 Sekunden je Teil. Die Reihe ist dafür kürzer geworden, die Grenze bleibt: Zwei Tests warteten 30 Sekunden auf etwas, das es dort nicht gibt (`kopf.test.cjs`, Generalprobe Wichtel „Zurückfinden“), `kopf` und `klickwege` laden Seiten nicht mehr mehrfach, `geraet-form` prüft die Schatzsuchen gleichzeitig. `tests/dauer.json` hat jetzt die Zeiten aus dem Lauf vom 27.12. auf GitHub.
