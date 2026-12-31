# UNICORN-557: Seite des Abenteuers und Druckliste: dieselbe Angabe überall gleich

Stand 31.12.2026, gebaut im Chat mit Felix. Schließt an UNICORN-534 und UNICORN-549 an.

- **Dauer (`dauerKurz` in `app/index.html`):** Kopf und Fakten der Seite eines Abenteuers sagen „50 Min. plus Heimweg“ wie der Steckbrief, vorher „ca. 50 min“. Bei Schatzsuchen, die erst kommen, ohne Heimweg. Auch „ca. 90 Min. Vorbereitung“ und „etwa N Min.“ unter „Eure nächste Tour“ (`app/ueb-spalte.js`).
- **Strecke:** Piraten, Dino, Ritter und Detektiv „300 m bis 1,5 km“ (`strecke.text`), vorher „300 bis 1.500 m“. So schreibt es das Einhorn, der Planer (ab 1000 m in km) und jede Themenseite unter `ideen/`.
- **Druckliste:** Jede Zeile sagt, wofür das Blatt ist. Der Text steht in `papier.json` des Abenteuers (`wofuer`, je Teil), `PapierKern.teile` reicht ihn durch, `app/papier.html` hängt ihn an, wenn die Zeile sonst nur die Seitenzahl hätte. Sieben Zeilen hatten nichts: Einhorn Bögen und Malblatt, Piraten Fetzen und Taler, Dino die Blätter zum Sammeln, Ritter Zutaten und Taler.
- **Steckbrief einer Schatzsuche, die erst kommt (`app/ueb-spalte.js`):** keine Zeile „Kosten: Kommt bald“ mehr. Stattdessen: „Kommt bald. Mit dem Herz merkt ihr sie euch, dann steht sie unter „Meine Abenteuer“.“

**Randfälle:** Zweck aller eigenen Blätter der vier Schatzsuchen in den Daten, Druckseite draußen und drinnen, Schreibweise der Strecke gegen die Themenseiten, Schatzsuche ohne Heimweg (erst geplant), Steckbrief mit und ohne Preis (tests/neuling-drei.test.cjs, tests/material-weg.test.cjs)
