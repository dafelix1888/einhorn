# UNICORN-432: Entwurf löschen

- Entwurf = Route (`sj.plan.<thema>` mit mehr als einer Station), aber keine Party. Die Karte unter „Weitermachen“ heißt dann „Entwurf, Route 947 m“ (aus `plan.strecke`), Knopf „Party anlegen“, daneben der Papierkorb (`[data-entwurf-weg]`, vorgelesen „Entwurf löschen: <Titel>“).
- Ein Tipp löscht sofort (`Party.planLoeschen`), nimmt den Eintrag aus `sj.zuletzt` und zeichnet die Übersicht über das Ereignis `konto` (`art:'entwurf-geloescht'`) neu. Meldung `#entwurf-toast` (8 Sekunden, `role="status"`), „Rückgängig“ legt mit `Party.planZurueck` und dem alten `sj.zuletzt`-Wert alles genau so zurück.
- Nie bei Party, fremder Party oder Wichtel (`Karte.entwurf(t)` gibt dann `null`).
- `Karte.klein(thema)` (auch `U.klein`): kleine Karte für „Meine Abenteuer“ (UNICORN-429) und „Auch angefangen“ (UNICORN-430): Bild, Titel, eine Zeile Stand, ein Knopf, beim Entwurf der Papierkorb.
- Alles in `app/ueb-karte.js`. Test: `tests/entwurf-karte.test.cjs`.
