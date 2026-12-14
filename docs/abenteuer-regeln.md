# Gemeinsame Regeln für alle Abenteuer

Kopie von [HPM-2](https://fepu.atlassian.net/browse/HPM-2), **Fassung 4** (7.12.2026: B3 und Abschnitt F „Material-Wege“, übernommen mit UNICORN-276; davor Fassung 3 vom 25.11.2026). A7 aus Fassung 5 zieht UNICORN-287 nach. Das Original steht in HPM-2, Änderungen nur dort. Unicorn zieht diese Datei nach ([UNICORN-166](https://fepu.atlassian.net/browse/UNICORN-166)).

Gilt für jedes Abenteuer (Einhorn-Schatzsuche, Wichtel Bommi, jedes neue) und für die Landingpages von Marketer ([MAR-83](https://fepu.atlassian.net/browse/MAR-83)). Jede Regel ist mit Ja oder Nein prüfbar. Abweichung nur mit Kommentar in HPM-2.

Welcher Test welche Regel prüft, steht unten unter „Prüfungen im Repo“. `tests/abenteuer-regeln.test.cjs` hält diese Liste mit den Testdateien in Einklang.

## A. Aufbau und Klickpfad

| Nr. | Regel |
| --- | --- |
| A0 | Jedes freigeschaltete Abenteuer ist von der Übersicht „Alle Abenteuer“ in höchstens 2 Tipps erreichbar, angemeldet und abgemeldet. Von jeder Seite eines Abenteuers führt ein Tipp zurück zur Übersicht (Kinder-Ansicht: über „Erwachsene“, also 2). |
| A1 | Jedes Abenteuer hat drei Teile: Landingpage, Eltern-Bereich (Schritte), Kinder-Ansicht. |
| A2 | Reihenfolge im Eltern-Bereich immer: Auswahl → Vorbereiten (Material, Drucken, Herunterladen) → Durchführen → Abschluss. |
| A3 | Der Hauptknopf der Landingpage führt direkt zur Auswahl, kein zweites „Los geht's“. |
| A4 | Anmeldung erst, wenn etwas geteilt oder der zweite Inhalt geöffnet wird. Immer Mail-Code, kein Passwort, ein Konto für alle Abenteuer. |
| A5 | Von jeder Eltern-Seite und Landingpage gibt es einen Weg zurück: oben „Schatzweg“ (Link) und in jedem Schritt außer dem ersten „Zurück“. In der Kopfzeile stehen außerdem „Alle Abenteuer“ und das Konto (UNICORN-176). |
| A6 | Jede Eltern-Seite und Landingpage hat unten Impressum und Datenschutz. |

## B. Benennungen (feste Wörter)

| Nr. | Regel |
| --- | --- |
| B1 | Feste Wörter: „Vorbereiten“, „Material besorgen“, „Plan ausdrucken“, „Alles herunterladen“, „Zurück“, „Erwachsene“ (Rückweg aus der Kinder-Ansicht), „Alle Abenteuer“, „Kostenlos“ (nie „Gratis“). Kein zweites Wort für dieselbe Sache. |
| B2 | „Tablet“, nie „iPad“. Keine Fachwörter (App-Store-Deutsch, Englisch) in Eltern-Texten. |
| B3 | Die Wahl heißt überall „Material-Weg“ (wie bei Wichtel). Kartennamen in jedem Abenteuer gleich: „Alles kaufen“, „Gemischt“, dazu bei Schnitzeljagden „Ganz digital“ (bei Wichtel „Alles selbst machen“). Bei „Gemischt“ je Station: „Kaufen“ oder „Digital“. Nicht auf dem Bildschirm: „Komplett-Kauf“, „voll digital“, „Mischung“, „echt“, „kauf“ (das sind Namen im Code). |

Dazu gilt die Wortliste in `CLAUDE.md` (UNICORN-119).

## C. Gestaltung

| Nr. | Regel |
| --- | --- |
| C0 | Die Plattform (Übersicht, Kopfzeile, Konto, Rechtliches) ist neutral in dunklem Graphit (`data-thema="plattform"`, Werte in UNICORN-203). Farbe kommt dort nur vom Schatzweg-Ring und von den Kacheln. Kein Abenteuer gibt der Plattform seine Farben. |
| C1 | Jedes Abenteuer bringt seine eigene Farbwelt mit (Einhorn Nachtviolett, Wichtel „Winternacht“: dunkel, Kerzengold, Bommel-Rot; Papier nur für Buchseiten und Briefe; Piraten Nachtmeer mit Türkis; Dino Urwald bei Nacht mit Bernstein; Ritter Burgstein-Blau mit Drachenrot). Die Farb-Namen sind überall gleich und kommen aus einer Quelle, `app/basis.css`: `--bg`, `--panel`, `--karte`, `--linie`, `--text`, `--leise`, `--akzent` (dazu `--akzent-tief`, `--gut`, `--achtung`, `--fehler`). Gilt auch für Landingpages: keine eigenen Farbwerte (MAR-85). |
| C2 | Text auf Hintergrund mindestens Kontrast 4,5 : 1, Hauptknopf ebenso. |
| C3 | Eltern-Seiten und Landingpages ohne Serifen (`system-ui` oder Avenir). Buchschrift (Georgia) nur für Briefe, Geschichtentexte und die Kinder-Ansicht. |
| C4 | Knöpfe sind Pillen (`border-radius:999px`), mindestens 44 px hoch, Hauptknopf 48 px. |
| C5 | In jeder Knopfleiste unten höchstens zwei Knöpfe: ein gefüllter Hauptknopf und „Zurück“. Nebenwege als Textknopf darüber. |
| C6 | Karten mit 14 px Ecken und dünnem Rahmen. |
| C7 | Handy 390 px breit: nichts ragt seitlich heraus, kein seitliches Scrollen. |
| C8 | Bildsprache: eine gezeichnete Hauptfigur je Abenteuer, durchgehend gleich; Videos hochkant, ohne Untertitel. |

## D. Tonfall

| Nr. | Regel |
| --- | --- |
| D1 | Eltern werden mit „ihr“ angesprochen, nie „Sie“, nicht gemischt mit „du“. |
| D2 | Kinder hören die Figur des Abenteuers; die Figur spricht die Kinder mit „du“ bzw. „ihr“ an. |
| D3 | Kurze Sätze, ein Gedanke pro Satz, Knöpfe mit Verb („Vorbereiten“, nicht „Weiter zur Vorbereitung“). |

## E. Bewegung, Übergänge und Zustände

| Nr. | Regel |
| --- | --- |
| E1 | Jeder Wechsel hat eine der festen Bewegungen (Schritt vor und zurück, hinein und heraus, Dialog) mit festen Dauern: 120, 240, 380 oder 500 ms. |
| E2 | Mit „weniger Bewegung“ läuft keine Bewegung länger als 120 ms. |
| E3 | Bei keinem Wechsel verschiebt sich das Layout. |
| E4 | Jeder Schritt hat eine eigene Adresse. Die Zurück-Taste führt genau einen Schritt zurück, die Stelle auf der Seite kommt wieder. |
| E5 | Zwischen zwei Seiten steht nie ein Bild mit falscher Grundfarbe und nie länger als 300 ms ein leerer Bildschirm. Gilt auch für den Schritt Landingpage → App. |
| E6 | Jede Seite hat einen Lade-, einen Leer- und einen Fehlerzustand. Der Fehler hat einen Satz ohne Fachwort und „Noch einmal versuchen“. |

## F. Material-Wege (Vorgabe Felix, 7.12.)

| Nr. | Regel |
| --- | --- |
| F1 | Jede Schnitzeljagd hat drei Material-Wege: „Ganz digital“ (nichts kaufen, nichts basteln), „Gemischt“ (je Station kaufen oder digital), „Alles kaufen“ (alles mit gekauften Dingen, nichts basteln). Kreide-Kreise und Kreide-Striche gelten nicht als Basteln. Druckvorlagen höchstens als Extra. |
| F2 | Geschichte, Aufgaben und Sprecher passen zum gewählten Weg: an digitalen Stationen kein Ding, das man anfassen müsste; bei „Ganz digital“ und „Alles kaufen“ keine Bastel-Anweisung. |
| F3 | Die Wahl sieht in jedem Abenteuer gleich aus: drei Karten mit Preis für die eingestellte Kinderzahl, Reihenfolge „Ganz digital“, „Gemischt“, „Alles kaufen“; „Gemischt“ ist vorgewählt (wie bei Wichtel). Wechsel später: Hinweis, was dazukommt und wegfällt. |
| F4 | Material, „Basteln und drucken“ und Packliste zeigen nur, was zum gewählten Weg gehört. Bei „Ganz digital“ gibt es keinen Schritt „Material besorgen“. |
| F5 | Ein neues Thema geht erst öffentlich, wenn alle drei Wege durchspielbar sind. Head of Product prüft jeden Weg einmal in Handy-Größe. |

Geprüft von `tests/material-variante.test.cjs` (F1, F2) und `tests/material-weg.test.cjs` (B3, F3, F4).

## Prüfungen im Repo

Eine Zeile je Regel. „Sichtprüfung“ heißt: Head of Product prüft mit dem Auge, kein Test.

| Nr. | Geprüft von |
| --- | --- |
| A0 | `tests/klickwege.test.cjs`, `tests/wichtel-generalprobe.test.cjs` |
| A1 | `tests/abenteuer-regeln.test.cjs` |
| A2 | `tests/wichtel-schritte.test.cjs`, `tests/planer.test.cjs` |
| A3 | `tests/wichtel-landing.test.cjs`, `tests/landing.test.cjs` |
| A4 | `tests/konto.test.cjs`, `tests/wichtel-konto.test.cjs` |
| A5 | `tests/kopf.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| A6 | `tests/wichtel-recht.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| B1 | `tests/text-regeln.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| B2 | `tests/text-regeln.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| C0 | `tests/basis.test.cjs` |
| C1 | `tests/basis.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| C2 | `tests/basis.test.cjs` |
| C3 | `tests/wichtel-kopf.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| C4 | `tests/basis.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| C5 | `tests/wichtel-knoepfe.test.cjs`, `tests/basis.test.cjs` |
| C6 | `tests/basis.test.cjs` |
| C7 | `tests/abenteuer-regeln.test.cjs`, `tests/wichtel-landing.test.cjs` |
| C8 | Sichtprüfung |
| D1 | `tests/tonfall.test.cjs`, `tests/uebersicht-ihr.test.cjs` |
| D2 | Sichtprüfung |
| D3 | Sichtprüfung |
| E1 | `tests/bewegung.test.cjs` |
| E2 | `tests/bewegung.test.cjs`, `tests/eintauchen.test.cjs` |
| E3 | `tests/wichtel-schritte.test.cjs`, `tests/bewegung.test.cjs` |
| E4 | `tests/wichtel-schritte.test.cjs`, `tests/uebergaenge.test.cjs`, `tests/klickwege.test.cjs` |
| E5 | `tests/eintauchen.test.cjs`, `tests/uebergaenge.test.cjs` |
| E6 | `tests/zustand.test.cjs`, `tests/fehler.test.cjs` |

## Seiten, für die die Regeln gelten

Eltern-Seiten, Landingpages und Plattform-Seiten stehen in `tests/abenteuer-regeln.test.cjs` in der Liste `SEITEN`. Ein neues Abenteuer trägt dort seine Seiten ein und in `ABENTEUER` seine drei Teile (A1). Schon im Bau (Status „bald“) steht es dort; fehlt die Landingpage noch, nennt `fehlt` das MAR-Ticket dafür. Nutzt es die Einhorn-Seiten mit `?thema=` (`thema: true`), laufen Planer, Party und Startklar mit seinem Thema durch dieselben Prüfungen. Seiten für Gäste, den Vorausgeher, den Druck und Weiterleitungen gehören nicht dazu.

Bekannte Abweichungen stehen im Test in der Liste `AUSNAHMEN`, jede mit Ticket-Schlüssel. Ist das Ticket erledigt, fliegt die Zeile raus.
