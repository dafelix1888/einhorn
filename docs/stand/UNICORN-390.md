# UNICORN-390: Kringel spricht mit Rufus (Teil 7 von UNICORN-382)

27.12.2026, Lauf 07:48-7ba7dc (Unicorn).

- `stimmen/rollen-piraten.json`: Kringel auf Rufus (`6H3bSMYtaOIq4PGDaXum`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Übergangsstimme `ersatz` (PBIM-69) entfernt. Gesprochen wird der Text aus `stimmen/regie-piraten.json` (UNICORN-387).
- `app/themen/piraten/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Kringel. Namens-Sätze und Ortsansagen sprechen mit derselben Stimme, ohne `<break>`, mit Stille vorweg.
- `node stimmen/erzeugen.mjs --thema piraten --neu` vor dem Merge: 39 Sätze neu, alle von Kringel, 5.327 Zeichen (mit Anweisungen). Freies Guthaben vorher rund 95.600 Punkte. Die Aufnahme startet der Merge (Ablauf „Stimmen erzeugen“).
- Test: `tests/kringel-rufus.test.cjs`; `stimmen-regie` liest jetzt aus `rollen*.json`, welche Figuren schon umgeschaltet sind (Dino und Ritter brauchen dort keine Änderung mehr).
