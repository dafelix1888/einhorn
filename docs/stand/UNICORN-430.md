# UNICORN-430: Startseite mit einer großen Karte

- Alles in `app/ueb-start.js` (`neuArt`, `neuHtml`, `heldHtml`, `weg`, `werHtml`). `startZeigen` schaltet die neue Startseite vor, solange nicht gesucht wird.
- Mit Party (`data-start="party"`): die nächste Party groß (früheste unter den begonnenen Schatzsuchen, Abschluss offen zählt mit), Klasse `.wm.sn-held` in der Farbwelt des Abenteuers (`data-welt`), Hauptfigur `heldBild`, Name wie die Party-Seite, Termin, `.wm-stand` aus `Party.stand`, „Als Nächstes: …“, ein gefüllter Hauptknopf `.m-weiter.h-los` und „Party öffnen“.
- Stand der Karte (`data-lage`): `planung` (Knopf = `Party.stand().weiter`), `partytag` (heute, nur wenn als Nächstes das Tablet dran ist oder nichts mehr offen ist: „Startklar öffnen“ → `bereit.html`), `abschluss` („Danke-Link schicken“ → Danke der Party-Seite).
- Weg darunter: dieselben Schritte und Direktlinks wie der Fahrplan (`U.schritte`), am Ende das Zeichen des Abenteuers (`miniBogen`, beim Dino das Nest), grau bis zum Abschluss. Am Handy ohne Wörter, dafür „Schritt n von m“.
- „Auch angefangen“: alle anderen begonnenen Abenteuer mit `Karte.klein` (UNICORN-432), Knopf nur als Rahmen. „Noch mehr Abenteuer“: vier nicht begonnene Kacheln, „Alle ansehen“ → `#/alle` (UNICORN-429).
- Ohne Party, aber angemeldet oder mit Entwurf oder Wichtel (`data-start="wer"`): „Wer feiert als Nächstes?“ mit Alter und Ort (`[data-wer]`), die Kacheln „Diese Abenteuer passen“ filtern sofort mit (ohne Wichtel).
- Ganz neu und abgemeldet bleibt die Bühne wie bisher (UNICORN-128).
- Regel A7 in `docs/abenteuer-regeln.md` neu gefasst (volle Leiste nur bei der nächsten Party). Test: `tests/start-gross.test.cjs`.
