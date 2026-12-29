# UNICORN-520: Einstellungen nur noch für Einstellungen, alle Abenteuer unter „Meine Abenteuer“, Feedback und Weitersagen immer erreichbar

Stand 29.12.2026, gebaut im Chat mit Felix (Auftrag mit Bild der Seite „Einstellungen“). Löst den Aufbau aus UNICORN-433 und UNICORN-495 ab.

- **Meine Abenteuer (`app/ueb-meine.js`):** der eine Ort für Begonnenes, Entwürfe, Gemerktes und Geschafftes. Jede Karte hat unten Werkzeuge: „Ausdrucken“ und „Links teilen“ klappen ein Fach auf (je Karte höchstens eins), führt „Ausdrucken“ nur an eine Stelle, ist es ein Link. Dazu ein Satz, wo es liegt oder wann es gelöscht wird. Löschen ist der Papierkorb wie überall, jetzt auch bei Geschafftem. Geschafft hat „Ansehen“ als Werkzeug, keinen Hauptknopf (G3). Am Rechner stehen zwei Karten nebeneinander.
- **Nur Geschafftes:** oben „Gerade läuft nichts.“ mit „Nächstes Abenteuer aussuchen“. Abgemeldet steht der Hinweis „Nur auf diesem Gerät“ einmal oben statt an jeder Karte.
- **Code:** Die Karten stehen nicht mehr in `konto.js` (rund 200 Zeilen weniger auf jeder Seite, `Konto.einstellungen` gibt es nicht mehr). `data-konto`-Knöpfe nehmen das Thema aus `data-konto-thema` am Rahmen, sonst wie bisher das der Seite.
- **Einstellungen (`app/einstellungen.html`):** Aussehen, Mails, Dieses Gerät. Gleiche weiße Fläche und Überschrift wie die Übersicht, nichts springt beim Wechsel.
  - **Aussehen:** neu „Wie euer Gerät“ (`sj.modus`=`geraet`), wechselt auch bei offener Seite mit. Standard bleibt „Frühling“.
  - **Mails:** alle Schalter an einer Stelle, je gesicherter Party zwei, für Bommi einer. Nie vorausgewählt (LEG-3). Der Wortlaut in Datenschutz und „Abbestellen“ („unter ‚Einstellungen‘ bei eurer Party“) stimmt weiter.
  - **Cookies:** zeigt die Wahl und öffnet dieselbe Frage wie die Startseite. `einwilligung.js` nur mit `data-nur="einstellungen"`, der Tag Manager lädt in der App nie.
  - **Alles von diesem Gerät löschen:** nennt vorher, was nur hier liegt. Angemeldet wird erst gesichert und abgemeldet, klappt das nicht, fragt es noch einmal. Weg sind danach alle Schlüssel `sj.…`, die Aufnahmen (IndexedDB `sj.…`) und Heruntergeladenes. Das Konto selbst bleibt.
- **Feedback und Weitersagen:** am Rechner unten links im Menü, am Handy unten rechts hinter „Mehr“ (Blatt von unten, dort auch Einstellungen, Impressum, Datenschutz). Bewusst kein schwebender Knopf: Er hätte am Handy Papierkorb und Hauptknopf verdeckt (Randfall 14). Planer, Party, Papier, Vorlesen und Startklar haben „Feedback“ in der Zeile „Rechtliches“ (`weitersagen.js`), Gäste und Bommi nicht.
- **Kleinigkeit:** Ein gelöschter Schnellstart heißt auch in der Meldung „Schnellstart“, nicht „Entwurf“.
- **Falle:** `.leer` (Kasten der Übersicht) traf auch Knöpfe mit `.knopf.leer` und nahm ihnen die Pillenform. Jetzt `.leer:not(.knopf)`.
- **Falle:** `location.reload()` direkt nach `location.replace()` bricht den Wechsel ab und lädt die alte Seite.
- **Bewusst nicht gebaut:** Konto selbst löschen (braucht den Server, heute per Mail), Tipps und Töne im Spiel (stehen dort unter „Einrichten“), Adresse vorbelegen (gehört in den Planer).
- **Randfälle:** nichts begonnen, nur Geschafftes, abgemeldet, fremde Party, ohne Server, kein Netz beim Schalter und beim Löschen, in einem anderen Tab gelöscht, Tipp vor dem Laden der Titel, 390 × 664, Fenster wird breit, Gerät schaltet auf dunkel (`tests/meine-abenteuer.test.cjs`, `tests/einstellungen-menue.test.cjs`, `tests/modus.test.cjs`, `tests/fremde-party.test.cjs`)
