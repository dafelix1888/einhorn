# UNICORN-505: Auch der einzelne Schritt weiß, dass die Party vorbei ist

Stand 28.12.2026, gebaut im Chat mit Felix (zwei Bilder: „Einladung ist raus“ getippt, danach „Nach der Party“).

- **Ursache:** Der Überblick in `app/party.html` fragte `Party.stand` nach dem Ende der Party, die Ansicht eines Schritts nicht. Bei einer Party mit Datum in der Vergangenheit standen dort offene Kreise und der gelbe Knopf, der Tipp führte zum Überblick und damit zu „Nach der Party“.
- **Jetzt:** `uebersicht()` rechnet den Stand einmal aus und gibt ihn an Überblick und Schritt weiter (HPM-2 G1, G2). Ist die Party vorbei, steht im Schritt oben „Gefeiert am …“ mit „Neues Datum wählen“ (`#neues-datum`, öffnet „Party ändern“ mit dem Feld „Datum“). Alle Kreise und Listen haben Haken, abzuhaken gibt es nichts, keine Kachel ist hervorgehoben (`.zu`).
- **Neues Datum in der Zukunft:** Weiter geht es im selben Schritt. Zurückgesetzt werden `tourEnde`, `abgeschlossen` und neu `erledigt.danke`; sonst galt die nächste Feier nach zwei Stunden sofort als geschafft. Die übrigen Haken bleiben.
- **Seite lag lange offen:** Ist die Party beim Tippen inzwischen vorbei, bleibt der Schritt stehen und sagt es. Nur vom „Partytag“ geht es weiter zum Danke.
- **Test:** `tests/tour-schluss.test.cjs`, Teil 4.
