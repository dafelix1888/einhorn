# UNICORN-543: Planer: erst fragen, dann ersetzen, Orte ehrlich, Strecke mit Heimweg

Stand 30.12.2026, gebaut im Chat mit Felix.

- **Erst fragen (`fragen`, `begonnen`, `frageText` in `app/planer.js`):** Gehört die gespeicherte Route zu einer Party oder zu einem begonnenen Schnellstart (Weg gewählt, Karten gesehen oder gedruckt), fragt der Planer vor der ersten neuen Route: „Neue Route nehmen“ oder „Alte behalten“. Bei einer Party steht dabei, was sich in der Einladung ändert: Treffpunkt und Abholzeit, aber nur, wenn sie niemand selbst eingetragen hat. Danach fragt er auf dieser Seite nicht noch einmal. Escape, Tipp daneben und Zurück-Taste heißen „Alte behalten“, dann ändert sich nichts.
- **`frisch` in der Route:** steht dort, bis „Route übernehmen“ oder „Weiter: ausdrucken“ getippt ist. So fragt der Planer nichts, solange man noch aussucht, auch nach neuem Laden. Neben einer Party zählt `frisch` nicht: Die Einladung nimmt die Route sofort.
- **„Eure Karten“:** nach einer neuen Route wieder offen, auf Papier auch „Alles gedruckt“ und „Ausgeschnitten“. „Vorige Route zurückholen“ legt die Haken wieder hin. In `app/party.js` (`kartenSchritt`) zählt Gedrucktes nicht mehr als „Karten angesehen“, wenn der Planer `erledigt.karten` auf `false` gesetzt hat.
- **Orte (`brauchtPlatz` in `app/planer-kern.js`):** Welche Station Platz braucht, steht schon in `tour.json`: „freie Wiese“ oder „freier Platz“ in `wo` oder `planer.ort`, wofür in „Raum zum Werfen“. Ohne diese Worte fällt der Hinweis weg, der Test nennt die Stationen. Liegt eine Wiese, ein Park (Mitte unter 60 m) oder ein Spielplatz (unter 40 m) an der Strecke, nimmt der Planer diese Stelle (`platz` in der Station). Sonst steht bei der Station „Braucht Platz zum Werfen. Liegt an einer Ecke: …“ und oben, wie viele es sind. Von Hand gesetzt gilt als passend.
- **Strecke und Dauer:** In der Eingabe und im Kopf der Karte steht der ganze Weg mit Heimweg und die Dauer für beides („Mit Heimweg 1,6 km · etwa 1 Std. 30“). Der Heimweg allein steht unter „Alle Stationen“. Ab einer Stunde auf zehn Minuten gerundet.
- **Sätze vor dem Übernehmen:** „Route 1 von 10. Gefällt sie euch?“ statt „Auf diesem Gerät gespeichert“, beim Ziehen „Station 5 verschoben“.
- **Mitgenommen:** Eine neue Route löschte die Wahl, wer erzählt (`erz` im Plan). Sie bleibt jetzt.
- **Falle:** Der Planer liest vor dem Fragen den gespeicherten Plan, nicht den im Speicher der Seite: Druckseite, Party und andere Tabs schreiben dort hinein.
- **Bewusst nicht gebaut:** mehrere Routen je Schatzsuche speichern.

**Randfälle:** Escape, Zurück-Taste und neu geladen bei offener Frage, im anderen Tab gedruckt, Einladung schon raus, Treffpunkt selbst eingetragen, Party auf Papier, noch nicht übernommene Route, Rundkurs, Station von Hand gesetzt, Rasenstreifen statt Wiese (tests/neuling.test.cjs)
