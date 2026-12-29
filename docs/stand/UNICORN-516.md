# UNICORN-516: Erklärvideos „So geht es jetzt weiter“

Felix, 29.12.2026: An der Stelle „Alles gedruckt“ im Schnellstart ein kurzes Erklärvideo (20 bis 30 Sekunden), das sagt, was jetzt zu tun ist: wofür die Blätter sind, ob man am Handy weiterklickt, was es mit den Gegenständen auf sich hat. Je Geschichte eigen, dazu je eins für die ganze Party mit Tablet. Acht Videos im Stil der Trailer. Muster mit dem Ritter am 29.12. gesehen, danach „Ja, alle acht bauen“.

## Wo es in der App steht

- **Schnellstart** (`app/papier.html`, Schritt 2 von 3): vor dem Drucken unter eurer Karte („So geht es nach dem Drucken“), danach rückt die Zeile über die Karte und heißt „Alles gedruckt? So geht es los“. Am Ende des Videos ist „Weiter: Tour starten“ dran.
- **Party-Plan** (`app/party.html`): Zeile „So läuft der große Tag“ im Überblick direkt unter den sechs Schritten (die passen damit weiter auf einen Bildschirm) und beim Schritt „Partytag“ oben.
- Baustein `app/erklaer.js`, Stil `.erklaer` in `app/basis.css`. Welche Videos es gibt und wie lange sie dauern: `app/themen/index.json`, Feld `erklaer`.
- `Erklaer.wegFuer` wählt die Fassung: „Auf Papier“ → `schnell`, echtes Material → `party`, „Ganz digital“ → `digital`. Drinnen, ohne Route, ohne Netz und nach der Party steht nichts da.
- Messen: `erklaer_started` und `erklaer_completed`, je mit `thema` und `weg`. Neue Namen, die vorhandenen Ereignisse sind unverändert.

## So sind die Videos gebaut

- Bauen: `node stimmen/erklaer.cjs schnell/ritter` (rund eine Minute je Video, kostet nichts), ohne Namen alle zwölf. Ansehen ohne Rendern: `--probe <ordner> 0.5`.
- Drehbuch: `stimmen/erklaer/<weg>/<thema>.json` mit Sätzen, Aufnahme (`.mp3`) und Schnitt. `digital` ist keine eigene Aufnahme, sondern `party` ohne die Sätze zu Packliste und Vorausgeher: Bei „Ganz digital“ gibt es nichts hinzulegen, das Video hätte dort etwas Falsches gesagt.
- Zahlen und Namen: `stimmen/erklaer-daten.cjs` liest sie aus den Themen-Daten. Welches Teil an welcher Station liegt, kommt aus `papier.json` (`liegtWo`), was der Vorausgeher aufbaut, aus `Party.aufbau`. Die Piraten-Party hat keine Papierfetzen, dort liegen Planke, Eimer, Krabbe und Schatzkiste (`texte.legt`).
- Szenen: `stimmen/trailer-bau/szenen-erklaer.js` auf den Bausteinen der Trailer. Gezeigt werden die echten Blätter und Seiten der App in einer erfundenen Stadt (`aufnahme.cjs`).
- Stimme: eine Aufnahme je Video, nicht beschleunigt, Pausen wie gesprochen (Regel aus UNICORN-515). ElevenLabs: 2.635 Punkte für acht Aufnahmen. Funkel, Kringel und die Professorin seit UNICORN-521 mit den Stimmen der Trailer.
- **Ändert sich ein Text der App** (Name der Karte, Zahl der Teile, Stationen des Vorausgehers), wird `tests/erklaer.test.cjs` rot. Dann Drehbuch anpassen und neu bauen.

**Randfälle:** drinnen, ohne Route, ohne Netz, „Ganz digital“, „Auf Papier“, Party vorbei, Datei lädt nicht, Zurück-Taste, kurzer Bildschirm 390 × 664, Schatzsuche ohne Video (tests/erklaer.test.cjs)
