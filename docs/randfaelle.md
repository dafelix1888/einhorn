# Randfälle: was außer dem geraden Weg geprüft wird

Von Felix gewünscht (29.12.2026, [UNICORN-510](https://fepu.atlassian.net/browse/UNICORN-510)). Anlass: Fast jede Änderung hatte einen Test, geprüft war aber meist nur der Weg, bei dem alles klappt. Beim gezielten Suchen gingen an einem Abend zehn Randfälle rund ums Datum der Party schief ([UNICORN-508](https://fepu.atlassian.net/browse/UNICORN-508)).

## So geht es

1. **Vor dem Bau** die Fragen unten durchgehen. Was passt, kommt ins Ticket unter „Fertig, wenn“.
2. **Erst nachstellen, dann ändern:** die Fälle mit einem kurzen Skript im Browser durchspielen und aufschreiben, was wirklich passiert.
3. **Test im selben PR:** auf dem alten Stand rot, danach grün. Dazu mindestens ein Fall, der bleiben muss, wie er war.
4. **In `docs/stand/<Ticket>.md`** eine Zeile, sonst wird der PR rot (`tests/randfaelle.test.cjs`, läuft an jedem PR):
   - `**Randfälle:** vergangenes Datum, zwei Tabs (tests/party-datum.test.cjs)` oder
   - `**Randfälle:** keine, weil nur ein Bild getauscht ist`
5. **Meldet Felix oder eine Familie einen Fehler:** zuerst der Test, der ihn zeigt, dann die Korrektur. Passt der Fehler zu keiner Frage unten, kommt eine neue Zeile dazu.

## Die Fragen

| Nr. | Frage | So ging es schief | Test |
|---|---|---|---|
| 1 | **Zeit:** Tag vorbei, heute mit vergangener Uhrzeit, kurz vor und kurz nach der Grenze, Jahr nur halb getippt? | Neue Party mit dem Datum von gestern stand sofort unter „Nach der Party“ (UNICORN-508) | `tests/party-datum.test.cjs` |
| 2 | **Zustand vorbei:** Weiß es jede Ansicht, auch der einzelne Schritt? | Überblick sagte „gefeiert“, der Schritt bot „Einladung ist raus“ an (UNICORN-505) | `tests/tour-schluss.test.cjs`, `tests/stand.test.cjs`, `tests/stand-abgleich.test.cjs` |
| 3 | **Noch einmal von vorn:** Was muss zurückgesetzt werden, was bleibt? Haken, Antworten der Gäste, Mails? | Neues Datum, aber Einladung galt als verschickt und alte Zusagen zählten mit (UNICORN-508), die Mail nach der Feier kam kein zweites Mal (UNICORN-509) | `tests/party-datum.test.cjs`, `tests/mail-neues-datum.test.cjs` |
| 4 | **Zu früh oder nur ausprobiert:** Eltern tippen alles einmal durch? | Tour zehn Tage vorher durchgetippt, danach „Gefeiert am …“ in der Zukunft (UNICORN-508) | `tests/party-datum.test.cjs` |
| 5 | **Leer, halb, kaputt, alt:** Feld fehlt, Daten auf dem Gerät von einer früheren Fassung? | Party ohne Datum: Fehlerseite ohne Ausweg (UNICORN-508) | `tests/party-datum.test.cjs`, `tests/stolperstellen.test.cjs` |
| 6 | **Kleinster und größter Wert:** 3 und 30 Kinder, sehr langer Name, sehr jung und sehr alt? | | `tests/kinder-30.test.cjs`, `tests/alter.test.cjs` |
| 7 | **Wer ist es:** Eltern, Gast, Vorausgeher, Tablet mit fremder Party? | Fremde Party ließ sich über eine Adresse mit Schritt bearbeiten (UNICORN-508) | `tests/fremde-party.test.cjs`, `tests/party-datum.test.cjs` |
| 8 | **Quer einsteigen:** Adresse mit Sprungmarke, Neuladen, Zurück-Taste, Abbrechen ohne Speichern? | „Zurück“ führte nicht dorthin, woher man kam (UNICORN-496) | `tests/zurueck-wege.test.cjs`, `tests/klickwege.test.cjs` |
| 9 | **Zweites Fenster, zweites Gerät, Seite lag über Nacht offen?** | Im anderen Tab gelöschte Party kam beim nächsten Tipp zurück (UNICORN-508) | `tests/party-datum.test.cjs`, `tests/abmelden.test.cjs` |
| 10 | **Kein Netz, Server sagt nein oder antwortet nicht?** Steht ein klarer Satz da, geht nichts verloren? | | `tests/zustand.test.cjs`, `tests/ohne-netz.test.cjs`, `tests/haenger.test.cjs` |
| 11 | **Der Browser tut etwas von selbst:** Felder ausfüllen, alte Seite aus dem Speicher? | Browser füllte das Spam-Feld aus, die Nachricht ging verloren, die Seite sagte „Danke“ (UNICORN-503) | `tests/kontakt.test.cjs` |
| 12 | **Gibt es das für jedes Abenteuer?** Zeigt ein Knopf auf eine Aufnahme, ein Bild oder einen Text, der nur bei einem da ist? | Hörprobe mit „Emma“ blieb bei Piraten, Dino und Ritter stumm, ohne ein Wort (UNICORN-511) | `tests/hoerprobe-emma.test.cjs` |
| 13 | **Woanders als gedacht:** Eltern tippen zu Hause auf dem Sofa, was für draußen gemeint ist? Lässt es sich zurücknehmen? | „Station 5 hier setzen“ zog die Station ans Sofa, ohne Rückfrage und ohne Rückgängig (UNICORN-512) | `tests/planer-station.test.cjs` |
| 14 | **Kurzer Bildschirm** (390 × 664, Leisten des Browsers sichtbar): Ist der Hauptknopf zu sehen, verdeckt ihn nichts? | Cookie-Frage über dem Hauptknopf, im Spiel lag er 190 px unter dem Rand (UNICORN-512, UNICORN-513) | `tests/einwilligung.test.cjs`, `tests/spiel-anzeige.test.cjs` |
| 15 | **Echte Daten sind lückenhaft:** Was passiert, wenn in der Karte ein kurzes Stück fehlt, gesperrt oder anders eingetragen ist? Gibt es eine Grenze, ab der das Ergebnis Unsinn ist? | Ein Stück Einfahrt fehlte im Wegenetz: 1,1 km Heimweg statt 250 m, ohne Obergrenze für den Umweg (UNICORN-518) | `tests/heimweg-direkt.test.cjs` |
| 16 | **Ton und Bild:** Wer gerade spricht, ist der auch zu sehen, und bewegt nur der den Mund? Auch, wenn zwei Figuren in einem Satz sprechen? | Rabe Rupert war nur zu hören, dazu bewegte Dodo den Mund; bei Pieps und Schnuffel genauso (UNICORN-523) | `tests/nebenfiguren.test.cjs` |

## Fallen beim Testen

- **Uhrzeit** mit `page.clock.setFixedTime` festhalten, sonst kippt der Test abends oder um Mitternacht. Tage als Ortsdatum rechnen, nicht mit `toISOString()`.
- **Zwei Tabs** brauchen zwei Seiten im selben Kontext: Das Ereignis `storage` kommt nie in dem Tab an, der schreibt.
- **Auf etwas warten**, nicht auf eine Zeit: `waitForSelector` statt `waitForTimeout`. Feste Wartezeiten werden rot, wenn mehrere Tests zugleich laufen (KM-50).
- **Testdaten gültig machen:** Ein zu kurzer Link-Schlüssel wird zu Recht abgelehnt und sieht aus wie ein Fehler der Seite.
- **Neuer Test** braucht im selben PR eine Dauer in `tests/dauer.json` (KM-50).
