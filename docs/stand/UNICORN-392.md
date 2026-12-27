# UNICORN-392: Dodo spricht mit Mortimer (Teil 9 von UNICORN-382)

27.12.2026, Lauf 13:13-8edd32 (Unicorn).

- `stimmen/rollen-ritter.json`: Dodo auf Mortimer (`oxnbzdXqVokeUrUyaExS`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Gesprochen wird der Text aus `stimmen/regie-ritter.json` (UNICORN-387). Rupert behält seine Stimme (Felix: „passt“ in UNICORN-388).
- `app/themen/ritter/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Dodo.
- Aufnahme am Branch (Ablauf „Stimmen erzeugen“, `thema=ritter`): 28 Sätze, 3.579 Zeichen mit Regie. Guthaben vorher rund 89.000 frei.
- Test: `tests/dodo-mortimer.test.cjs`; `tests/stimmen-regie.test.cjs` erwartet jetzt auch bei Ritter eleven_v4 für die Namens-Sätze.
- Hörprobe der Landingpage (`app/themen/ritter/hoerprobe.mp3`) ist der neue erste Satz s0.a, jetzt 17 statt 16 Sekunden (`hoerprobeSek` in `app/themen/index.json`).
- `s5.weg` und `s5.a` sind geflüstert (Regie `[whispers]`) und lagen 4 dB unter der Mitte (`tests/ritter-freischalten.test.cjs`). Beide sind um 4 dB angehoben (Feld `lauter: 4` im Clip, wie UNICORN-390), Fingerabdruck unverändert. Wird ein Satz neu aufgenommen, wieder prüfen.
