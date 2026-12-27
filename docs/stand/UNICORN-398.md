# UNICORN-398: Detektiv-Stimmen (Teil 2 von UNICORN-336)

27.12.2026, Lauf 17:13-13cc8b (Unicorn).

- `stimmen/rollen-detektiv.json` (neu): Kommissarin Krümel spricht mit Maria (`BzlFz2ECxs3AuwflSpSK`), Dackel Schnuffel mit Nikolaus (`uYBtrwzOqK8qaectN0V2`), beide `eleven_v4` mit Regie, `stability` 0.5 (Wahl Felix, UNICORN-388).
- `stimmen/regie-detektiv.json` (neu): Regieanweisungen für alle 30 Sätze. Schnuffel bellt mit `[barks]`.
- `app/themen/detektiv/tour.json`: „Schnuffel sagt:“ fällt an Station 1, 4, 6 und 7 weg; Schnuffel spricht selbst (`s0.b` ganz, `s3.antwort`, `s6.weg`, `s6.f2` als „teile“). `stimmen` nennt Rollen und Pakete. `namenSaetze` neu (Regel UNICORN-379), Stimme wie Krümel, „sie“.
- Aufnahme am Branch (Ablauf „Stimmen erzeugen“, `thema=detektiv`): 30 Sätze, 3.360 Zeichen ohne Regie. Guthaben vorher rund 77.100 frei.
- Lautstärke (mittlere dB): Sätze zwischen −34 und −24 dB, Schnuffels „Wuff!“ (`s0.b`) −21 dB, etwas lauter. Bei der Abnahme anhören.
- Detektiv bleibt „bald“: Freischalten mit Generalprobe ist UNICORN-336.
- Tests: `tests/detektiv-stimmen.test.cjs` (neu); `tests/detektiv.test.cjs` erwartet jetzt Aufnahmen statt Computerstimme.
