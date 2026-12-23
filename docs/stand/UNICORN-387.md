# UNICORN-387: Regieanweisungen für Piraten, Dino und Ritter

23.12.2026, Lauf 19:24-e779db (Unicorn). Teil 4 von UNICORN-382.

- Neu: `stimmen/regie-piraten.json` (Kringel, 42 Schlüssel, 39 verschiedene Sätze), `stimmen/regie-dino.json` (Knochenfeld, 31), `stimmen/regie-ritter.json` (Dodo, 28): je Satz der Text mit Regieanweisungen wie `[warmly]`, `[whispers]`, `[chuckles]`, höchstens zwei je Satz.
- Sätze mit mehreren Stimmen (`teile` in `stimmen/rollen-<thema>.json`) sind eine Liste, ein Text je Teil. Die Teile von Pieps und Rupert stehen ohne Anweisung da, bis Felix deren Stimmen gewählt hat (UNICORN-388).
- Nur Text: `erzeugen.mjs` liest die Dateien noch nicht (UNICORN-384), `--neu` zeigt überall „0 Sätze neu“. Aufnahme: UNICORN-390, UNICORN-391, UNICORN-392.
- Umfang der Hauptfiguren mit Anweisungen: Piraten 5.327, Dino 3.809, Ritter 3.377 Zeichen (ohne: 4.526, 3.189, 2.849).
- Test: `tests/regie-themen.test.cjs`. Wer einen Satz im Spiel ändert, zieht die Regie-Datei nach, sonst wird der Test rot.
