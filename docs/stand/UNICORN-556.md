# UNICORN-556: Entwürfe und Abschluss: Gedrucktes gilt auch in der Party, Hinweise zur rechten Zeit

Stand 31.12.2026, gebaut im Chat mit Felix. Schließt an UNICORN-530, UNICORN-545 und UNICORN-551 an.

- **Schnellstart gedruckt, dann Party (`speichern`, `kartenSchritt` in `app/party.js`):** Neben `kartenDa` zählt jetzt auch `gedruckt` der Route. Die neue Party zeigt „Eure Karten“ als erledigt (3 von 9 statt 2 von 9). Nach einer neuen Route ist der Schritt wieder offen wie seit UNICORN-543: Der Planer nimmt `gedruckt` dann weg.
- **Start der App (`mehrTitel` in `app/ueb-start.js`):** Stehen unter den begonnenen Schatzsuchen nur noch Kacheln mit „Bald“, heißt die Überschrift „Kommt bald“ statt „Diese Abenteuer passen“. Die Filter darüber ziehen die Überschrift mit.
- **Hinweis „Nur auf diesem Gerät“ (`geraetHinweis`):** zählt geschaffte Routen nicht mehr mit. Mit einer offenen Route steht er wie bisher.
- **Name der Party im Menü der Startseite:** `Stand.standMerken` (`app/weitermachen.js`) merkt sich neben dem Stand den Titel, wie die Karten ihn nennen („Lenas Einhorn-Party“), und den Namen des Kindes. `start/start.js` nimmt den Titel nur, wenn Abdruck und Name noch passen. Sonst bleibt der alte Text („Lenas Party: Funkels Regenbogen“). Beim Wichtel bleibt alles, wie es ist.
- **Partytag nach der Startzeit (`uhrVorbei` in `app/party.html`):** „Die Tour war für 15:20 Uhr geplant. Starten könnt ihr jederzeit.“ statt „Die Tour startet um 15:20 Uhr.“

**Randfälle:** Schnellstart mit und ohne Drucken, alle vier begonnen, nur geschaffte Routen, Party-Seite noch nie offen, Name im anderen Tab geändert, Partytag vor und nach der Startzeit mit fester Uhr (tests/neuling-drei.test.cjs, tests/neuling.test.cjs)
