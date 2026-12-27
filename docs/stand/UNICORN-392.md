# UNICORN-392: Dodo spricht mit Mortimer (Teil 9 von UNICORN-382)

27.12.2026, Lauf 13:13-8edd32 (Unicorn).

- `stimmen/rollen-ritter.json`: Dodo auf Mortimer (`oxnbzdXqVokeUrUyaExS`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Gesprochen wird der Text aus `stimmen/regie-ritter.json` (UNICORN-387). Rupert behält seine Stimme (Felix: „passt“ in UNICORN-388).
- `app/themen/ritter/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Dodo.
- Aufnahme am Branch (Ablauf „Stimmen erzeugen“, `thema=ritter`): 28 Sätze, 3.579 Zeichen mit Regie. Guthaben vorher rund 89.000 frei.
- Test: `tests/dodo-mortimer.test.cjs`; `tests/stimmen-regie.test.cjs` erwartet jetzt auch bei Ritter eleven_v4 für die Namens-Sätze.
