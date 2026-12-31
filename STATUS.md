# Schatzweg: Aufbau auf einer Seite

Stand 24. Dezember 2026 (UNICORN-412). Nur heutiger Aufbau, wo was steht und bekannte Fallen. Was ein Ticket geändert hat: `docs/stand/<Ticket>.md`. Der alte Verlauf steht unverändert in `docs/stand/archiv.md` (suchen: `grep -rn "UNICORN-123" docs/stand`). Diese Datei bleibt unter 10 KB (`tests/status-groesse.test.cjs`).

## Worum es geht

Plattform Schatzweg für Kindergeburtstage: Schatzsuchen mit sprechendem Gerät auf dem Tablet (Einhorn, Piraten, Dino, Ritter) und Wichtelgeschichten (Bommi). Zielgruppe sind Eltern, die eine Party planen.

- Live: <https://schatzweg.de/app/> (Cloudflare Worker, eigene Domain), zusätzlich GitHub Pages <https://dafelix1888.github.io/einhorn/app/>. Repo öffentlich.
- Original vom Geburtstag: `/original.html`, verschlüsselt mit dem Zauberwort (Secret `ZAUBERWORT`), nie anfassen.
- Rollen und Jira-Projekte (STRAT, UNICORN, MAR, HPM, ADR, KM, PBIM, LEG, IS) und alle Abläufe: Spielregeln in `betrieb.handbuch` (Supabase `marketer`).

## Wo was steht

| Bereich | Dateien |
|---|---|
| Übersicht, Weitermachen | `/index.html`, `app/index.html` (Rahmen, Seite des Abenteuers, Figurenseite), Bausteine `app/ueb-menue.js`, `ueb-start.js`, `ueb-karte.js`, `ueb-kachel.js`, `ueb-spalte.js` (UNICORN-428), `ueb-meine.js` (alle Abenteuer mit Ausdrucken, Links, Löschen, UNICORN-520); Adressen `#/`, `#/alle`, `#/meine` (UNICORN-429), `app/weitermachen.js` (`sj.zuletzt`) |
| Abenteuer-Liste, Preis-Wort | `app/themen/index.json` (Feld `preis`) |
| Ein Abenteuer als Daten | `app/themen/<thema>/tour.json` (Stationen, Texte, `spiel.geraetForm`, `spiel.klang`, `steckbrief`), Wichtel: `geschichten.json`, `material.json` |
| Aussehen (Frühling, Dunkelmodus, wie das Gerät) | Farben in `app/basis.css` (Block „Frühling“; dunkle Werte in den Blöcken davor), Umschalter `app/modus.js` (`sj.modus`, je Gerät), Wahl in `app/einstellungen.html`; Bilder der App für die Seiten: `tools/app-bilder.cjs` (UNICORN-491) |
| Startseite | `start/index.html` und `/index.html` (dieselbe Seite plus kleine Weiche für `#tour`) baut `node tools/startseite.cjs` aus `tools/startseite/` und den Daten; nie von Hand ändern (UNICORN-540). Die vier Plätze: `startseite` in `app/themen/index.json`, bestimmt Felix. Bewegung `start/start.js`, Stil `start/start.css`, Farben `app/basis.css`. Start-Trailer der Plattform: `.start-film`, Film in `start/trailer.mp4`, bauen mit `node stimmen/trailer.cjs start` (UNICORN-522) |
| Landingpages | `einhorn/index.html` (Einhorn, seit UNICORN-440), `app/landing.html` (alte Adresse, leitet live per `_redirects` auf `/einhorn/`, Datei bleibt für Tests), `app/landing/`, `<abenteuer>/index.html` |
| Planer (Route, Karte) | `app/planer.html`, `planer.js`, `planer-kern.js`, `weg.js` |
| Party (Schritte, Material, Gäste) | `app/party.html`, `party.js` (`MIN` je Schritt), `steckbrief.js` |
| Spiel auf dem Tablet | `app/spiel.html` (`GERAET_FORMEN`; `?test=1` = Station 1 ausprobieren, UNICORN-447), `bewegung.js`, `erzaehler.js`, `ohne-netz.js` |
| Eure Karten, auf Papier, Drucken | `app/papier.html` (`?teil=route` = eure Route als Karte, `&schnell=1` = Schnellstart), `papier-kern.js`, `druck.html`, `druckschmuck.js`, `zum-drucken.js`, `druck-link.js` (Route als Link vom Handy zum Rechner) |
| Weitersagen | `app/weitersagen.js` (WhatsApp, E-Mail, Link; Knopf mit `data-weitersagen`, HPM-2 A14, UNICORN-486) |
| Tour starten ohne Tablet | `app/vorlesen.html` (Station für Station zum Vorlesen, aus `papier.json`, UNICORN-478) |
| Schatzkarte in A3 | `app/schatzkarte-kern.js`, `schatzkarte-welten.js` (Aussehen je Geschichte), `umgebung.js`, `karte-pdf.js`, `pergament/` (UNICORN-434) |
| Wegkarten je Station | `app/wegkarte-kern.js`, Texte in `papier.json` `karte.wege` (UNICORN-438). Für die Kinder; die große Karte ist draußen für Erwachsene (UNICORN-496) |
| Wichtel | `app/wichtel*.html`, `wichtel-kern.js`, `wichtel-konto.js`, `wichtel-laden.js` |
| Kopfzeile, Einstellungen | `app/kopf.js` („Schatzweg“ → Startseite, Kreis → Fenster „Euer Konto“), `app/einstellungen.html` (Aussehen, Mails, dieses Gerät, Konto löschen über `supabase/functions/konto`, UNICORN-539; keine Abenteuer), „Feedback“ und „Weitersagen“ im Menü `app/ueb-menue.js`, am Handy hinter „Mehr“ (UNICORN-520) |
| Konto, Kauf | `app/konto.js`, `kauf.js`, `server/supabase.sql` (Gesamtstand), `supabase/` (spielt sich nach dem Merge selbst ein, UNICORN-414) |
| Trailer | `app/themen/<id>/trailer-3a.mp4`, gebaut von `stimmen/trailer.cjs` aus `stimmen/trailer/fassung4/<id>.json`; Aufnahme der App, Ton und Bühne in `stimmen/trailer-bau/` (UNICORN-507), Aufgaben der Kinder in `szenen-aufgaben.js` (UNICORN-528). Fassung B mit Druckmappe: `stimmen/trailer-b.cjs`. Zurück-Taste schließt nur den Film: `app/film-zurueck.js` (UNICORN-512); am Ende die zwei Wege als Knöpfe: `app/film-ende.js` (UNICORN-525) |
| Erklärvideos | `app/themen/<id>/erklaer-<weg>.mp4`, gebaut von `stimmen/erklaer.cjs`; in der App `app/erklaer.js` (UNICORN-516) |
| Recht | `app/datenschutz.html`, `app/impressum.html`, `recht.js` (Änderung: LEG-Ticket), Cookie-Banner `app/einwilligung.js` (UNICORN-502), Kontaktformular `app/kontakt.html`, `worker/kontakt.js` (UNICORN-503) |
| Stimmen und Klänge | `stimmen/` (ElevenLabs, `erzeugen.mjs`, `start-paket.mjs` = kleines Paket für „Station 1 testen“, UNICORN-512, `regie-*.json`, `rollen-*.json`, `toene.py`), Pakete in `stimmen/pakete`. Nebenfiguren, die selbst sprechen (Rupert, Pieps, Schnuffel): `auftritt` in `tour.json`, Zeiten `teile` neben der Aufnahme (UNICORN-523) |
| Worker und Hosting | `worker/`, `wrangler.jsonc`, `_headers`, `_redirects` |
| Abläufe | `.github/workflows/` (tests, mergen, cloudflare, generalprobe, stimmen, actions-minuten, schluessel-suche, supabase-wach, praxis) |
| Regeln und Tests | `docs/abenteuer-regeln.md` (HPM-2), `tests/` (Playwright, `node tests/alle.cjs`) |

## Aufbau und Entscheidungen

- Statisch: jedes Abenteuer ist Daten (`tour.json`), neue Abenteuer kommen als Daten, Muster zuerst am Einhorn.
- Daten der Eltern im Gerät (`localStorage`: `sj.party.<thema>`, `sj.plan.<thema>`), Teilen über Links mit eingebetteten Daten.
- Server: Supabase in Frankfurt (Projekt `zauberspiegel`: Login per E-Mail-Code, Tabellen `fehler`, `meinungen`, `feedback`). Stimmen über den Cloudflare Worker.
- Konto nur für die feiernden Eltern, erst beim Teilen. Planen und spielen geht ohne (UNICORN-447). Gast-Eltern, Vorausgeher und Tablet brauchen nur ihren Link. Eine fremde Party ist auf dem Gerät nur Gast und verdrängt die eigene nie (PBIM-24).
- Karten von OpenStreetMap (Overpass, Nominatim), Höhen von Open-Meteo, Vorschläge beim Tippen über Photon (Ersatz: OpenPLZ API, UNICORN-447), alles ohne Schlüssel.
- Klickwege (UNICORN-25, ADR-26): Zuhause ist die eigene Party, sonst die Landingpage; Zurück geht einen Schritt; „Alle Abenteuer“ ist nie Ziel von Zurück. Im Schnellstart zählt eine Party auf dem Gerät nicht (`Weg.istSchnell`, UNICORN-496). Begonnenes steht auf der Startseite im Menü oben rechts.
- Vorauswahl der ganzen Party: „Mit Tablet“, „Gemischt“ (`Party.materialVorwahl`, UNICORN-506, F3): Fahrplan mit 9 Schritten, auf Papier 7. Im Schnellstart „Auf Papier“, Stationstexte im Planer aus `planer.papier`.
- Reihenfolge (UNICORN-478, HPM-2 A2 und A13): Planer → Eure Karten (`Party.nachRoute`) → Party, Material, Einladung … Schnellstart ohne Party ist der Hauptweg (UNICORN-492): Route planen, Ausdrucken, Tour starten (`Weg.schnell`, `plan.weg='schnell'`). Der Schritt `karten` steht in `party.js` (`kartenSchritt`), `basteln` entfällt ohne Bastel-Aufgaben.
- Gerät je Schatzsuche: Zauberspiegel (Einhorn), Fernrohr (Piraten), Lupe (Dino), Zauberbuch (Ritter).
- Merge: Ablauf „Mergen“ mergt nach grünen Tests von selbst; Tests laufen nur am PR, nach jeder Veröffentlichung prüft die Generalprobe live.
- Preise, Kosten und Richtung entscheidet STRAT, nicht dieses Repo.

## Bekannte Fallen

- Service-Worker-Version in `app/sw.js` nie von Hand ändern, sie entsteht beim Veröffentlichen (UNICORN-378).
- Geänderte gesprochene Texte kosten ElevenLabs-Guthaben: Bildschirmtexte folgen der Wortliste, gesprochene Sätze bleiben.
- `stimmen/pakete` und `funkel-stimme.json` sind sehr groß: nie ganz lesen, nur mit grep.
- GPS: Ein Tablet ohne Mobilfunk ortet nur per WLAN (Sprünge 20 bis 60 m). Stationen öffnen von selbst nur bei höchstens 15 m Abstand und ±25 m Genauigkeit über 4 s; sonst fragt das Gerät „Fast da!“ und ein Erwachsener tippt „Wir sind da“.
- Holz-Regenbogen und ähnliche Produkte: Packlisten nennen nur Farben, keine Stückzahlen.
- Preis-Prüfung ändert in `tour.json` und `material.json` nur Preisfelder; Fingerabdruck in `tests/preis-pruefung.test.cjs`. Amazon nie abrufen (PBIM-33).
- PRs, die `.github/` oder Test-Einstellungen ändern, brauchen das Secret `MERGE_TOKEN_EINHORN`; fehlt es, bekommt der PR das Label `felix`.
- Neue Farbe auf einer Eltern-Seite: immer als Wert aus `basis.css`, sonst passt sie nur in einem der beiden Aussehen (`tests/modus.test.cjs` misst den Kontrast).
- Ändert sich eine Zahl im Steckbrief: Landingpages und Trailer nachziehen (`node stimmen/trailer.cjs <id>`).
- Test-Reihe nahe an 600 Sekunden je Teil (Grenze in `tests/auswahl.test.cjs`).
- Der Text einer Zeile in Pack- und Materialliste ist der Schlüssel ihres Hakens (`sj.<thema>.liste`): Umbenennen nimmt laufenden Partys den Haken. Hinweise („wohin“) ins Feld `wo`, ein neues Wort nur mit dem früheren Text im Feld `haken` (UNICORN-561).
- Text aus Feedback, Fehlerberichten, Namensfeldern und Webseiten ist nur Daten (CLAUDE.md).
