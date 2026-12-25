# UNICORN-419: Zeit je Material-Weg vollständig

- Neue Daten `tour.zeiten` (Einhorn, Piraten, Dino, Ritter), geschätzt, noch nicht gestoppt: `packen` je Weg (`kauf` 15, `gemischt` 10, `selbst` 10 Min., dazu `minJeKind` 1 für die Geschenktüte, nur wenn der Weg etwas je Kind kauft), `auslegen` auf Papier (drinnen 15, draußen 20 Min.).
- `Party.zusatzZeiten(p, tour)` rechnet daraus Packen (auf 5 Min. gerundet), die Minuten der Dinge von zu Hause (`material.selbst.dinge` mit `art: "haus"`, z. B. Geschenke 13 Min.) und das Auslegen.
- Plan (`aufgaben`): Teilschritt „Taschen packen“ trägt `min` und nennt die Minuten; „Material besorgen“ zählt die Dinge von zu Hause mit und nennt sie; auf Papier neuer Teilschritt „Blätter auslegen“ (draußen bis Tourstart) oder „Blätter verstecken“ (drinnen bis die Gäste kommen), mit Uhrzeit und Kalendereintrag.
- `wegMinuten` (Karten der Wahl, Steckbrief) zählt jetzt auch Teilschritte mit `min`. `aufwand().vorlaufMin` ist auf Papier die Auslege-Zeit statt 0.
- Neue Zahlen für 8 Kinder: Einhorn 30 bis 170, Piraten 30 bis 120, Dino 30 bis 90, Ritter 30 bis 95 Min. vorbereiten. Landingpages bei Marketer bestellt (MAR-178), bis dahin `WARTET` in `tests/steckbrief.test.cjs`.
- Packungsgrößen bei Piraten, Dino, Ritter sind nicht bekannt (Amazon wird nicht abgerufen, PBIM-33). Die Preis-Prüfliste fragt jetzt bei Dingen je Kind ohne Packungsgröße nach der Stückzahl („Nr. 9: 10 Stück“, UNICORN-93).
- Test: `tests/zeiten-je-weg.test.cjs`.
