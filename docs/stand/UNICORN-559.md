# UNICORN-559: Sätze vom Einhorn standen in jeder Schatzsuche

Stand 31.12.2026, gebaut im Chat mit Felix. Die Sätze standen fest im Code und galten darum für alle.

- **Geschenktüte (`aufgaben` in `app/party.js`):** „Taschen packen: … mit je einer Geschenktüte für jedes Kind“ steht nur noch beim Einhorn (`zeiten.jeKind` in `tour.json`). Sonst: „Zählt dabei ab, was jedes Kind bekommt.“ Die Minuten sind gleich.
- **Räume:** Der Schritt „Räume festlegen“ nennt die Räume aus `varianten.c.raeume`. Fehlt das Feld, steht „Jede Station bekommt einen Raum“. Vorher stand überall „Küche, Flur, Treppe, Toberaum und Sofa“.
- **Zu Hause im Spiel (`app/spiel.html`):** `spiel.zuHause` und `spiel.zuHauseListe`. Piraten, Dino und Ritter verteilen dort keinen Schatz mehr (die Kinder haben ihn an Station 7 gefunden), nur noch Urkunden, wenn welche gedruckt sind. Beim Einhorn bleibt der Satz.
- **Merk-Rätsel:** `merken.hinweis` an der Station. Dino: „Gleich deckt der Sand die Spur zu.“ Ritter: „Gleich klappt Rupert das Buch zu.“ Ohne Feld bleibt „Gleich kommt der Nebel.“
- **Unterwegs:** `spiel.wegTitel`, beim Ritter „Weiter zur nächsten Station!“ statt „Folgt der Spur!“.
- **Blätter (`bilderBlock` in `app/papier-kern.js`):** Ist keine Karte richtig (Piraten und Dino, Station 4), heißt es „Zeigt ein Kind auf eine Karte, sagt …“ statt „auf das Falsche“.
- **Gesprochene Sätze** sind unverändert.

**Randfälle:** alle vier Schatzsuchen, Feld fehlt (alter Satz bleibt), Einhorn unverändert (tests/neuling-drei.test.cjs)
