# UNICORN-511: Fünf Fehler aus dem Durchklicken

Stand 29.12.2026, gebaut im Chat mit Felix („ja alles beheben“). Grundlage: [Notizen vom 28.12.](https://claude.ai/artifact/Nk5STETyVMyQTYac2r6yft), dazu UNICORN-512 (Stolperstellen) und UNICORN-513 (Kleinkram).

- **Hörprobe mit „Emma“:** Der Knopf steht nur da, wo die Aufnahme liegt: `namenSaetze.beispiel` in `tour.json`, gelesen mit `Namen.beispielDa(tour)`. Heute nur beim Einhorn. Bei Piraten, Dino und Ritter blieb er stumm (404). Ohne Netz sagt die Seite jetzt „Die Hörprobe braucht Internet.“ statt nichts.
- **Neue Aufnahme dazu:** `namen-beispiel.mp3` und `.json` ablegen, `beispiel` auf `true`. `stimmen/beispiel.mjs` kann bisher nur Einhorn.
- **„Eure nächste Tour“** unter der Seite des Abenteuers und der Übersicht (`.mobil-jetzt`, `kopfZeile` in `app/ueb-spalte.js`): kleines Bild neben Titel und Stand. Vorher 600 × 600 px, weil die Regel für das Bild an `.jetzt` hing. Auf Seiten, die erst kommen, steht kein Vorschlag für ein anderes Abenteuer mehr.
- **Schnellstart:** keine Checkliste, kein Weg ins Tablet-Spiel, keine Kinderzahl, nach der niemand gefragt hat (`plan.weg==='schnell'`).
- **„Station 1 testen“:** Nur gefundene Farben leuchten (`.ab-bogen .arc.da`), die anderen sind angedeutet wie beim Schweben während der Tour.
- **Drinnen:** groß steht „Nächster Ort: Küche“. Was in `wo` hinter dem Komma steht („Letzter Raum, Schatz unter einer Decke“), ist für Erwachsene und bleibt im kleinen Hinweis.
- **Randfälle:** kein Netz, Netz wieder da, Aufnahme nur bei einem Abenteuer, langer Name, 320 bis 1180 px, Abenteuer kommt erst, eigene Party daneben, Ende der ganzen Tour, draußen ohne Route (`tests/hoerprobe-emma.test.cjs`, `tests/naechste-tour.test.cjs`, `tests/spiel-anzeige.test.cjs`)
