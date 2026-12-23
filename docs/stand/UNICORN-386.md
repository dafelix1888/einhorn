# UNICORN-386: Regieanweisungen für Funkels Sätze im Einhorn

23.12.2026, Lauf 22:13-21fd8d (Unicorn). Teil 3 von UNICORN-382.

- Neu: `stimmen/regie-einhorn.json`, je Satz von Funkel (41 Schlüssel aus `node stimmen/erzeugen.mjs --liste`, auch die Fassungen `.digital`, `.ohne`, `.drinnen`) der Satz mit Regieanweisungen wie `[warmly]`, `[whispers]`, `[giggles]`, höchstens zwei je Satz.
- Nur Text: `erzeugen.mjs` liest die Datei noch nicht, `--neu` zeigt „0 Sätze neu“. Einlesen für `eleven_v4` gehört zu UNICORN-384, die Aufnahme zu UNICORN-389.
- Umfang: 5.293 Zeichen Satz, 6.157 Zeichen mit Anweisungen. Ob ElevenLabs die Klammern mitzählt, zeigt die Schätzung in UNICORN-389.
- Test: `tests/regie-einhorn.test.cjs` (ohne Klammern gleich dem Satz im Spiel, jeder Satz da, höchstens zwei Anweisungen, Anweisungen ohne Umlaute).
