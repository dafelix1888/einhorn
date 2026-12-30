# UNICORN-530: Mehrere Entwürfe

Stand 29.12.2026, gebaut im Chat mit Felix, zusammen mit UNICORN-529.

- **Entwurf für drinnen:** `Weitermachen.liste()` und `entwurf()` (`app/ueb-karte.js`) verlangten mehr als eine Station auf der Karte. Drinnen gibt es keine, darum fehlte er im Menü, unter „Weitermachen“ und beim Papierkorb. Er heißt jetzt „drinnen“, nicht „Route geplant“.
- **Ein Wort:** „Meine Abenteuer“ hat „Angefangen“ statt „Läuft“ und „Entwürfe“. Auf dem Start steht ohne Party alles Begonnene unter „Weitermachen“, zuletzt Benutztes zuerst; „Auch angefangen“ gibt es nur noch neben einer Party.
- **Ein Knopf je Ziel:** „Ausdrucken“ entfällt auf einer Karte, wenn der Hauptknopf schon dorthin führt.
- **Seite eines Abenteuers:** Die rechte Spalte („Eure nächste Tour“) meint dort nur dieses Abenteuer. Mit einem Party-Entwurf heißt der Knopf im Kasten ohne Tablet „Lieber ohne Tablet: alles ausdrucken“, es bleibt genau ein „Weiter“.
- **Party zu einem anderen Abenteuer:** steht nur noch auf Seiten von Abenteuern, die erst kommen (UNICORN-511), sonst zeigt die Seite nur ihren eigenen Stand.
- **Vorige Route (`merkeRoute`, `vorigeRoute` in `app/planer.js`):** Dieselbe Liste wie „Rückgängig“ beim Verschieben, bis zu zehn. Bringt Adresse, Länge, verschobene Stationen und „schon gedruckt“ zurück. Gilt, solange die Seite offen ist.
- **Landingpages:** Der Nebenknopf bei Begonnenem heißt „Route ändern“ (drinnen „Planung ändern“) und bleibt auf demselben Weg. „Weiter“ nennt auch „Karten ansehen“.
- **Bewusst nicht gebaut:** mehrere Routen je Schatzsuche dauerhaft speichern.
- **Falle:** Marketer liefert die Landingpages aus eigenen Kopien (MAR-201). Der Block „Weitermachen“ ist in allen vier Seiten wortgleich.

**Randfälle:** nur drinnen begonnen, löschen und zurückholen, Party-Entwurf neben Schnellstart, Seite des Abenteuers ohne eigenen Plan, neue Adresse in anderer Gegend, schon gedruckte Route (tests/neuling.test.cjs, tests/entwurf.test.cjs)
