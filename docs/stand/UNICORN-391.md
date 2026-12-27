# UNICORN-391: Knochenfeld spricht mit Lisa (Teil 8 von UNICORN-382)

27.12.2026, Lauf 12:40-2c80d1 (Unicorn).

- `stimmen/rollen-dino.json`: Knochenfeld auf Lisa (`p2Wol3C7j3rHbfOrbL18`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Gesprochen wird der Text aus `stimmen/regie-dino.json` (UNICORN-387). Pieps behält seine Stimme (Felix: „passt“ in UNICORN-388).
- `app/themen/dino/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Knochenfeld.
- Aufnahme am Branch (Ablauf „Stimmen erzeugen“, `thema=dino`): 31 Sätze, 3.853 Zeichen mit Regie. Guthaben vorher rund 90.700 frei.
- Test: `tests/knochenfeld-lisa.test.cjs`. `tests/stimmen-regie.test.cjs` nahm Dino als Beispiel für „noch nicht umgeschaltet“; Rollen und Fingerabdrücke von vorher liegen jetzt eingefroren in `tests/daten/regie-dino-*.json`, damit der Test vom echten Umschalten unabhängig bleibt.
- Hörprobe der Landingpage (`app/themen/dino/hoerprobe.mp3`) ist der neue erste Satz s0.a, jetzt 15 statt 21 Sekunden (`hoerprobeSek` in `app/themen/index.json`).
