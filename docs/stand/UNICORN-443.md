# UNICORN-443: Kleine Karte am Handy ohne Überdeckung

- `app/ueb-karte.js`: `.klein-karte` bricht um (`flex-wrap:wrap`, `.kk-kopf{flex:1 1 200px}`). Sind neben dem Titel keine 200 px frei, rutschen „Party anlegen“ und Papierkorb in eine zweite Zeile. Gilt überall, wo `Karte.klein(thema)` steht; vorher nur auf dem Start unter „Auch angefangen“.
- `app/ueb-start.js`: „Alle ansehen“ (`.sn-alle`) mit `white-space:nowrap` und `flex:none`, steht in einer Zeile; die Überschrift daneben darf umbrechen.
- Test: `tests/start-fein.test.cjs`, Teil 4, bei 360, 375, 390 und 430 px auf Start und „Meine Abenteuer“ (mit Piraten-Entwurf, Fund Felix).
