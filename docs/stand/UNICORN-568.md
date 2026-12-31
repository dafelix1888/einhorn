# UNICORN-568: Einladung einer Party auf Papier verspricht kein Gerät

Stand 31.12.2026, gebaut im Chat mit Felix.

- **Vorher:** Auch bei einer Party „Auf Papier“ lud die Einladung zu einer „Einhorn-Schatzsuche mit sprechendem Zauberspiegel“ ein, beim Dino „mit Forscher-Lupe“, beim Ritter „mit Zauberbuch“. Auf Papier gibt es das Gerät nicht.
- **Jetzt:** `Party.einladungSatz(tour, art, papier)` (`app/party.js`) nimmt auf Papier die Sätze `texte.einladungPapier`, `einladungDruckPapier` und `einladungChatPapier` aus `tour.json`: „… mit sieben Stationen“ (Einhorn, Dino), „… mit sieben Mutproben“ (Ritter). Die Piraten brauchen keinen eigenen Satz, ihre Flaschenpost gibt es auch auf Papier. Ein Thema ohne eigene Sätze lädt auf Papier ohne Gerät ein.
- **Seite der Gäste (`app/einladung.html`):** Die Daten der Einladung tragen `m: "papier"`, nur wenn die Party auf Papier läuft. Ältere Links ohne das Feld zeigen den Satz wie bisher. Mit Konto liegt die Einladung als freies Feld (`links.daten`) auf dem Server: Dort ändert sich nichts, der neue Satz steht nach dem nächsten Speichern der Party da.
- **Ausdruck und Text für die Eltern-Gruppe (`app/druck.html`):** fragen `Party.material` der Party.
- **Seite des Abenteuers (`app/index.html`):** Unter „So könnt ihr spielen“ stand bei „Draußen“ nur „das Tablet führt per GPS“, direkt unter dem Knopf „Ohne Tablet, ihr lest vor“. Jetzt: „Ihr lauft durch eure Straße. Mit Tablet führt euch das GPS, auf Papier die Schatzkarte.“ (bei den Piraten „die Seekarte“).
- **Unverändert:** Einladungen von Partys mit Tablet.

**Randfälle:** alle vier Schatzsuchen, Link von früher ohne das neue Feld, Thema ohne eigene Sätze, Party mit Tablet, Seite der Gäste mit Link ohne Konto (tests/neuling-drei.test.cjs)
