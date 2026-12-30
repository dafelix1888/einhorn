# UNICORN-534: Schatzsuche auf Papier: Aufgaben ohne Lücken

Stand 29.12.2026, gebaut im Chat mit Felix, zusammen mit UNICORN-529.

- **Piraten, Station 3:** Das Schild mit der Krone lehnt außer Sicht, sonst verrät es die Lösung.
- **Piraten und Dino, Station 4:** „Nächste Ecke“ heißt Richtung Station 5. Gesprochene Sätze sind unverändert.
- **„Das liegt bereit“:** nennt an jeder Station auch die Wegkarte zur nächsten (`stationsKarte` in `app/papier-kern.js`, außer der Text nennt sie schon) und am Schluss bei allen vier Schatzsuchen die Urkunden.
- **Piraten, Klappern:** mit Schlüsseln, Münzen oder den Fingernägeln.
- **Stelle aus der Route (`stelle` in `app/papier-kern.js`):** Stationskarten und Vorlesen nennen „Zaun an der Lindenallee“ statt „An einem Zaun oder einer Hecke“. Ohne Route wie bisher.
- **Vorlesen:** ein Knopf zur eigenen Karte, zurück geht es an dieselbe Station. Unten gibt es kein zweites „Zurück“ mehr. Der Satz zu Station 1 drinnen verweist auf die Karte, weil es je Geschichte anders ist.
- **Druckseite:** „Wie viele Kinder?“ steht im Schnellstart offen vor dem Drucken. Jede Zeile der Liste sagt, wofür das Blatt ist.
- **Blatt für Erwachsene:** Die Minuten zählen das Einladen nicht mit. Darum sind es fünf weniger als auf der Landingpage.

**Randfälle:** ohne Route, drinnen, 3 und 30 Kinder, Karte ansehen und zurück, Blatt passt weiter auf A4 (tests/neuling.test.cjs, tests/papier.test.cjs, tests/urkunden-zahl.test.cjs)
