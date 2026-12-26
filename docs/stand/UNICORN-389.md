# UNICORN-389: Funkel spricht mit Emilia (Teil 6 von UNICORN-382)

26.12.2026, Lauf 21:13-203be5 (Unicorn).

- `stimmen/rollen.json`: nur Funkel umgestellt auf Emilia (`ghgFyr7gmpr57xyTgX9q`), `"modell": "eleven_v4"`, `"regie": true`, Einstellungen `{ "stability": 0.5 }`. Gesprochen wird der Text aus `stimmen/regie-einhorn.json` (UNICORN-386). Nebenfiguren und Grund-Modell bleiben.
- `app/themen/einhorn/tour.json` → `namenSaetze`: `stimme`, `modell`, `einstellungen` wie Funkel. Damit sprechen Namens-Sätze (Function `namen`) und Ortsansagen (Worker) mit derselben Stimme, ohne `<break>`, mit 300 ms Stille vorweg. Alte Namens-Aufnahmen bekommen einen neuen Schlüssel und werden beim nächsten Abruf neu erzeugt.
- `stimmen/beispiel.mjs` (Hörprobe `namen-beispiel`): nimmt Funkels eigenes Modell.
- `node stimmen/erzeugen.mjs --neu` vor dem Merge: 41 Sätze neu, alle von Funkel, 6.157 Zeichen (mit Anweisungen). Hörprobe 312 Zeichen. Die Aufnahme startet der Merge (Ablauf „Stimmen erzeugen“).
- Test: `tests/funkel-emilia.test.cjs`; angepasst `stimmen-regie` und `namen-thema` (Einhorn ist jetzt umgestellt).
- Fertig erst nach „ok“ von Felix am Tablet; daran hängen Piraten, Dino und Ritter (UNICORN-390 bis 392).
