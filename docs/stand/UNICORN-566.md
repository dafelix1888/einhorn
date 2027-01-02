# UNICORN-566: Dauer: überall 60 Minuten bei Piraten, Dino und Ritter

Stand 01.01.2027, gebaut im Chat mit Felix. Antwort von Felix im Ticket: „60 Min“.

- **Vorher:** Dino und Ritter versprachen 55 Minuten, der Planer rechnete mit der vorgewählten Strecke von 800 m aber 63. Bei den Piraten waren 60 versprochen, der Zeitplan im Spiel endete bei 55.
- **Jetzt:** 60 Minuten in Katalog, Landingpages, Themenseiten, Planer und Zeitplan. Die Rechnung geht auf: 40 Minuten an den Stationen plus 700 m bei 35 m je Minute. Vorgewählt sind darum 700 m statt 800 m (`strecke.standard`), die Minuten an den Stationen bleiben.
- **Zeitplan im Spiel (`zeitplan`):** auf 60 Minuten gestreckt, je Station im selben Verhältnis wie vorher.
- **Rat im Planer:** „Ab 4 Jahren gehen gut 700 m. Mit Kleineren lieber 500 m.“ Die Länge kommt aus den Daten.
- **Unverändert:** Einhorn (50 Minuten, 500 m), Startseite („50 bis 60 Minuten“), Trailer (nennen keine Dauer der Tour), schon geplante Routen, gesprochene Sätze.
- **Nach dem Merge:** MAR-Ticket zum Nachziehen der Kopien von Landingpages und Themenseiten.

**Randfälle:** alle vier Schatzsuchen, Rundkurs und Hin und zurück, kürzere Strecke als vorgewählt, kürzere Route als eingestellt (tests/neuling-drei.test.cjs, tests/neuling.test.cjs, tests/alter-einheitlich.test.cjs)
