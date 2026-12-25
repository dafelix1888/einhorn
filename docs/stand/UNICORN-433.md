# UNICORN-433: Seite „Einstellungen“ statt Fenster „Mein Bereich“

**25. Dezember, Felix im Chat:** „der einstellungsbereich ist auch wenig intuitiv..“. Design: Tafeln „Einstellungen“ und
„Handy: Einstellungen“ (freigegeben).

## Was es ist

- Eigene Seite `app/einstellungen.html`. Der Kreis oben rechts (angemeldet) und der Menüpunkt „Einstellungen“ der Übersicht führen
  dorthin. „Anmelden“ (nicht angemeldet) öffnet gleich das Anmelde-Fenster.
- Eine Karte je Party in ihrer Farbwelt (`data-welt`), die nächste zuerst, gefeierte danach. Darin: „Party öffnen“, „Gäste“,
  „Wer bekommt welchen Link?“ (Gast-Eltern mit „Einladung teilen“, Vorausgeher und Tablet mit „Link teilen“), „Mail am Morgen nach der
  Party“ (nie vorausgewählt, LEG-3), „Am <Datum> löschen wir diese Party von selbst.“ und „Jetzt löschen“ mit der Rückfrage aus UNICORN-427.
- „Link teilen“ gibt den bestehenden Link weiter (`Party.einladungsLink`, `vorausgeherLink`, `spielLink`) und macht nie einen neuen.
  „Neuer Link“ liegt hinter „⋯“ mit dem Satz „Link in falsche Hände geraten? Ein neuer Link sperrt den alten.“
- Karte „Euer Konto“: angemeldet als, „Abmelden“, „Bommi erinnert euch“ (nur mit Wichtel-Plan und angemeldet), „Feedback geben“,
  ein Satz zum Löschen der Daten.
- Zustände wie vorher: ohne Server, nicht angemeldet („Anmelden und sichern“), Party nur auf dem Gerät („Party sichern“), Party über
  einen fremden Link („Über einen Link geöffnet“), keine Party („Noch keine Party“).

## Aufbau

- `Konto.einstellungen(el)` in `app/konto.js` zeichnet die Karten (Titel und Cover aus `themen/index.json`). `Konto.bereich()` heißt
  noch so und führt nur noch zur Seite. Das Feedback bleibt ein Fenster (`meinung`, `wo: 'bereich'` unverändert, Server-Wert).
- Tests: `gaeste.test.cjs` (zwei Partys, „Link teilen“, „⋯“, 390 px), `konto.test.cjs`, `abmelden.test.cjs`, `entwurf.test.cjs`,
  `fremde-party.test.cjs`, `kopf.test.cjs`, `meinung.test.cjs`, `erinnerung-nach-party.test.cjs`.

- Datenschutz, Absatz „Mail am Morgen nach der Party“: „Mein Bereich“ durch „Einstellungen“ ersetzt (Lauf 21:13-ddeb24).
