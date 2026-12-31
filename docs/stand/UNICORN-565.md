# UNICORN-565: Spiel: Hilfe beim Merk-Rätsel steht am richtigen Schritt und verrät nichts

Stand 31.12.2026, gebaut im Chat mit Felix. Im Spiel nachgestellt: Piraten Station 3 und 4, Dino Station 3 und 4, Ritter Station 3, mit „Alles kaufen“ und „Ganz digital“, der Dino auch drinnen.

- **Vorher:** Hinter dem Info-Knopf stand schon beim Rätsel, was danach kommt. Piraten, Station 3: „Tun: Alle legen die Hände als Krone auf den Kopf · Weiter: „Krone auf!“ tippen“, während die Kinder noch das Zeichen suchen. Den Knopf gab es in dem Schritt nicht. Nach der richtigen Wahl war der Info-Knopf weg.
- **Ursache:** Das Spiel nimmt den Eintrag `<Station>.<Schritt>`. Beim Rätsel bleibt der Schritt 0, erst die richtige Wahl macht ihn zu 1. In den Daten stand unter `.0`, was nach dem Rätsel kommt.
- **Jetzt:** Je Rätsel zwei Einträge, wie beim Einhorn (`info` und `material.digital.info`, bei den Piraten auch `material.kauf.info`, in `app/themen/piraten|dino|ritter/tour.json`). `.0` sagt, wie das Rätsel geht, mit der Zeile „Lösung“ für die Erwachsenen (so macht es das Einhorn, `tests/stichpunkte.test.cjs`). `.1` sagt, was die Kinder danach tun. Der Info-Knopf bleibt nach der richtigen Wahl da.
- **Frage beim Rätsel:** „Ein Kind tippt auf das Zeichen, das alle gesehen haben.“ Vorher „das sie gesehen haben“.
- **Tests:** `tests/ritter.test.cjs` erwartet den Eintrag „2.1“.
- **Nicht geändert:** gesprochene Sätze.

**Randfälle:** Schritt beim Rätsel und Schritt danach, „Alles kaufen“ und „Ganz digital“, draußen und drinnen, Stationen ohne Rätsel (tests/neuling-drei.test.cjs, tests/stichpunkte.test.cjs, tests/ritter.test.cjs)
