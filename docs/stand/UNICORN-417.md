# UNICORN-417: Seite des Abenteuers, Trailer nach oben

- Oben unter dem Titel zwei Haupt-Knöpfe als Pillen: „Party planen“ (gefüllt, `.aktion a.voll`) und „▶ Trailer ansehen“ (`#probe`, ohne Trailer „▶ Hörprobe“). Mit Party: „Zur Party“, „Spiel öffnen“, „▶ Trailer ansehen“.
- Der runde ▶ (`.gross`) und die Trailer-Zeile unter „Informationen“ (`.probe`) sind weg. ▶ steht nur noch am Knopf, der abspielt.
- „Merken“ ist leiser (`.leise`).
- Nach dem Trailer bekommt `.aktion a.voll` den Fokus (A10).
- Test: `tests/klickwege.test.cjs` Abschnitt 12 prüft Einhorn (mit/ohne Party), Piraten, Dino, Ritter bei 390 × 664.
