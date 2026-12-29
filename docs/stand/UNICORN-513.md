# UNICORN-513: Kleinkram aus dem Durchklicken

Stand 29.12.2026, gebaut im Chat mit Felix, zusammen mit UNICORN-511 und UNICORN-512.

- **„Mehr anzeigen“** steht nur, wenn der Text gekürzt ist (`mehrPruefen` in `app/index.html`).
- **Weg auf der großen Karte:** Der Ring um den aktuellen Schritt ist ganz zu sehen, das Zeichen am Ende 36 statt 21 px breit, die Linie endet davor (`app/ueb-start.js`). Es bleibt grau bis zum Abschluss (A7).
- **Auflösung:** Die Liste der Stationen nennt für die letzte nur den ersten Schritt ohne Namen (`stationName`). Fridolin ist „Der kleine Fuchs“, Kniffel „Die kleine Krabbe“, Mama Langhals „Die Dino-Mama“. Im Planer und auf dem Blatt für Erwachsene bleibt alles.
- **Ein Wort je Sache:** „Startklar“ statt Bereit-Check, „Figuren“ statt Charaktere, neuer Satz im Feedback-Feld. Steht in B1 der gemeinsamen Regeln (`CLAUDE.md` ist mit 8 KB voll), `tests/text-regeln.test.cjs` hält es fest. Ausnahme: `app/landing.html` (wird nicht geändert).
- **Party anlegen:** „Kinder, mit Geburtstagskind“. Beim Einladen geht „Treffpunkt“ über die ganze Breite.
- **Spiel am Handy:** Erzählt die Figur nur (Klasse `nur-text`), ist das Gerät auf kurzen Bildschirmen kleiner, der Hauptknopf steht bei 390 × 664 ohne Scrollen im Bild. Meldungen stehen am Handy oben statt über Text und Knopf.
- **Spiel am Tablet:** hellere Schrift und kräftigerer Schatten über dem gemalten Bild, Kontrast je Zeile ab 9 (vorher bis 3,0).
- **Wichtel:** Vom 27. Dezember bis Ende Oktober steht „Bommi kommt im Advent wieder“ statt „euren Dezember“.
- **Kopfzeile:** „Alle Abenteuer“ fängt jetzt auch `committed` ab, kein „Invalid key“ mehr in der Konsole.
- **Barrieren:** Reihe „Wer mitspielt“ mit der Tastatur erreichbar (Piraten, Dino, Ritter), kleine Beschriftung auf den Blättern dunkler.
- **Offen, nur im Cloudflare-Konto zu sehen:** ob das Mess-Skript von Cloudflare („Web Analytics“) auch bei Besuchern aus Deutschland eingebaut wird.
- **Randfälle:** Texte an der Grenze, 320 bis 1280 px, Eintrag im Verlauf weg, Tage um den 27. Dezember und den 1. November, Tour und Ausprobieren (`tests/abenteuer-seite.test.cjs`, `tests/lesbar.test.cjs`, `tests/spiel-anzeige.test.cjs`, `tests/einladung-wo.test.cjs`)
