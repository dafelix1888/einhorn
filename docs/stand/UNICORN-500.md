# UNICORN-500: Satz zum späteren Preis bei Piraten, Dino und Ritter

Regel B1 (HPM-16, STRAT-8): Wo bei einer Schatzsuche mit „Vorerst kostenlos“ mehr als das Preis-Wort steht, steht genau
„Vorerst kostenlos, später mit Preis. Eine Party, die ihr jetzt plant, bleibt kostenlos.“ Kein Betrag, kein Datum.

- `app/themen/index.json`: neues Feld `preisSatz` bei Piraten, Dino und Ritter (nicht bei Einhorn, Wichtel und „bald“).
- `app/steckbrief.js`, `kostenZeile()`: Steht `preisSatz` da, beginnt die Zeile „Kosten“ damit statt mit „App vorerst kostenlos.“.
  Das zeigt auch der Steckbrief in der Übersicht der App.
- `app/index.html`, Seite des Abenteuers: Hinweis `[data-preissatz]` unter den Knöpfen. Zeigt `Kauf.preisZeigen()` einen echten
  Preis (Schalter `bezahlung` an, neue Party), verschwindet der Satz.
- Landingpages `piraten/`, `dino/`, `ritter/`: Zeile „Kosten“ mit dem Satz. Damit der Hauptknopf bei 390 × 664 sichtbar
  bleibt, steht der zweite Satz klein, mit dem Material in einer Zeile; „und lässt sich leicht selbst machen“ ist dafür
  weggefallen („Vieles ist optional.“ bleibt). In den Fragen der Landingpages steht nichts zum Preis, dort gibt es nichts zu ändern.
- Kachel und Trailer: unverändert, nur das Preis-Wort.
- `docs/abenteuer-regeln.md`: B1 ergänzt, Fassung 27. In HPM-2 zieht Head of Product nach.

Tests: `tests/preis-wort.test.cjs` (Daten, Steckbrief, Landingpages, Seite des Abenteuers bei 390 und 1280 px),
`tests/steckbrief.test.cjs` (Kosten-Zeile beginnt mit dem Satz, Hauptknopf bei 390 × 664 sichtbar).

**Randfälle:** Einhorn und Wichtel ohne Satz, Themen „bald“ ohne Satz, kurzer Bildschirm 390 × 664 mit Hauptknopf, 390 px nichts ragt heraus, Schalter an mit echtem Preis blendet den Satz aus, Satz ohne Zahl und Datum (tests/preis-wort.test.cjs, tests/steckbrief.test.cjs, tests/tour-kauf.test.cjs)
