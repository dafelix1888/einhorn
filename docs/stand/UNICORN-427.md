# UNICORN-427: „Party löschen“ nimmt die Route mit, außer mit Häkchen

25. Dezember 2026, Lauf 09:10-558b1c

- `Party.planLoeschen(thema, tour)` räumt `sj.plan.<thema>` und `<tour.speicher>.liste` weg und gibt den alten Stand zurück; `Party.planZurueck(thema, was)` legt genau das wieder hin (für „Rückgängig“ in UNICORN-432).
- `Konto.partyLoeschen(thema, routeBehalten, tour)`: erst der Server, dann das Gerät. `Konto.serverLoeschen` gibt Fehler jetzt weiter und vergisst `sj.konto.stand` und `sj.gaeste` erst nach Erfolg.
- Eine Rückfrage für beide Stellen: `Konto.loeschFrageHtml(name)` und `Konto.loeschAusFrage(box, thema, tour)`. „Mein Bereich“ (`#mb-loeschen`) und die Party-Seite (`#loesch-frage`) nutzen sie. Häkchen „Route als Entwurf behalten“, nie vorausgewählt. Kein `confirm()` mehr beim Löschen.
- Serverfehler: nichts verschwindet, Satz „Hat gerade nicht geklappt. Bitte gleich noch einmal.“
- Test: `tests/entwurf.test.cjs`; `tests/konto.test.cjs` angepasst.
