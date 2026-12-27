# UNICORN-390: Kringel spricht mit Rufus (Teil 7 von UNICORN-382)

27.12.2026, Lauf 07:48-7ba7dc (Unicorn).

- `stimmen/rollen-piraten.json`: Kringel auf Rufus (`6H3bSMYtaOIq4PGDaXum`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Übergangsstimme `ersatz` (PBIM-69) entfernt. Gesprochen wird der Text aus `stimmen/regie-piraten.json` (UNICORN-387).
- `app/themen/piraten/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Kringel. Namens-Sätze und Ortsansagen sprechen mit derselben Stimme, ohne `<break>`, mit Stille vorweg.
- Aufnahme am Branch (Ablauf „Stimmen erzeugen“, `thema=piraten`, Lauf 52082060529, nach PBIM-74): 39 Sätze, 5.327 Zeichen, rund 2.344 Punkte. Der Abruf aus dem ElevenLabs-Verlauf fand die verlorenen Aufnahmen nicht (nur 1 Treffer), darum neu bezahlt.
- Test: `tests/kringel-rufus.test.cjs`; `stimmen-regie` liest jetzt aus `rollen*.json`, welche Figuren schon umgeschaltet sind (Dino und Ritter brauchen dort keine Änderung mehr).
- `s5.weg` ist geflüstert (Regie `[whispers]`) und war 4,2 dB unter der Mitte (Prüfung in `tests/piraten-freischalten.test.cjs`). Die Aufnahme ist um 4 dB angehoben (Feld `lauter: 4` im Clip), Fingerabdruck unverändert, also bleibt sie bei der nächsten Erzeugung. Wird der Satz neu aufgenommen, wieder prüfen.
