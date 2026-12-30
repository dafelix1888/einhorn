# UNICORN-551: Menü der Startseite nennt bei einer Party denselben Stand wie die Karten

Stand 30.12.2026, Lauf Unicorn (Rest aus UNICORN-545, HPM-2 G1).

- **Vorher:** Im Menü oben rechts auf schatzweg.de stand bei einer Party nur „Party geplant“, der Tipp führte zum Überblick der Party. Auf den Karten stand „Schritt 4 von 9 · als Nächstes: …“.
- **Jetzt:** `Party.stand` (app/party.js) merkt sich Stand-Zeile und Ziel von „Weiter“ beim Zeichnen in `sj.stand.<thema>`, mit einem Fingerabdruck aller `sj.*`-Daten dieser Party (`Stand.standMerken`, `Stand.standGemerkt` in app/weitermachen.js). Das Menü liest nur diesen Eintrag, die Startseite lädt weder `party.js` noch `tour.json`.
- **Alt oder fremd:** Hat sich seit dem Zeichnen etwas an Party, Route, Haken, Gästen oder Probe geändert, passt der Abdruck nicht, und das Menü zeigt weiter „Party geplant“ mit Ziel Party-Seite. Gemerkt wird nur, wenn Party und Route genau die gespeicherten sind (kein Entwurf aus Formular oder Planer) und mit echter Uhrzeit. Ziele außer `<seite>.html…` werden nicht benutzt.
- **Unverändert:** Partytag, Abschluss und Geschafft kommen weiter direkt aus `Stand.party` und `Stand.partytag`.

**Randfälle:** Kein gemerkter Stand, Party seitdem geändert, kaputter oder fremder Eintrag mit falschem Ziel, Entwurf im Formular, Rechnen mit anderem „jetzt“ (tests/startseite.test.cjs, tests/stand.test.cjs)
