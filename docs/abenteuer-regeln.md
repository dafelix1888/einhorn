# Gemeinsame Regeln für alle Abenteuer

Kopie von [HPM-2](https://fepu.atlassian.net/browse/HPM-2), **Fassung 13** (28.12.2026: A3, A5, A9 Punkt 3 und 4, A10, A11, A13 und F7 ergänzt mit [UNICORN-496](https://fepu.atlassian.net/browse/UNICORN-496), in HPM-2 zieht Head of Product nach; Fassung 12 vom 28.12.2026: A8, A10, C0, C1 und C2 neu gefasst mit [UNICORN-491](https://fepu.atlassian.net/browse/UNICORN-491), in HPM-2 zieht Head of Product nach; 25.12.2026: A7 neu gefasst mit [UNICORN-430](https://fepu.atlassian.net/browse/UNICORN-430), in HPM-2 zieht Head of Product nach; neue Startseite für alle, A9 Punkt 3 und A11 neu gefasst, A12 „Adressen“ neu; Material-Kosten nur als grobe, weiche Spanne in A8, A10, A11 und F6, übernommen mit [UNICORN-440](https://fepu.atlassian.net/browse/UNICORN-440); enthält Fassung 11 vom 23.12.2026: F7 „Papier-Blätter“ neu, A9, A11, F6, G1 und H4 ergänzt; enthält Fassung 10 vom 23.12.2026: A11 „Startseite“ neu, übernommen mit [UNICORN-365](https://fepu.atlassian.net/browse/UNICORN-365); enthält Fassung 9 vom 23.12.2026: Preis-Wort in B1, fünf Wege für jede Schatzsuche in B3 und Abschnitt F, F6 neu, H2 erweitert, H6 neu, A8 und A10 ergänzt, übernommen mit [UNICORN-358](https://fepu.atlassian.net/browse/UNICORN-358); enthält Fassung 8 vom 23.12.2026: Abschnitt H „Eigene Handschrift je Abenteuer“, A10 „Trailer“, C8 ergänzt; Fassung 7 vom 23.12.2026: Abschnitt G, mit [UNICORN-353](https://fepu.atlassian.net/browse/UNICORN-353); Fassung 6 vom 22.12.2026: A8 und A9, mit [UNICORN-344](https://fepu.atlassian.net/browse/UNICORN-344); davor Fassung 4 vom 7.12.2026 mit UNICORN-276). C1 nennt hier zusätzlich die Farbwelten von Piraten, Dino und Ritter. Das Original steht in HPM-2, Änderungen nur dort. Unicorn zieht diese Datei nach ([UNICORN-166](https://fepu.atlassian.net/browse/UNICORN-166)).

Gilt für jedes Abenteuer (Einhorn-Schatzsuche, Wichtel Bommi, jedes neue) und für die Landingpages von Marketer ([MAR-83](https://fepu.atlassian.net/browse/MAR-83)). Jede Regel ist mit Ja oder Nein prüfbar. Abweichung nur mit Kommentar in HPM-2.

Welcher Test welche Regel prüft, steht unten unter „Prüfungen im Repo“. `tests/abenteuer-regeln.test.cjs` hält diese Liste mit den Testdateien in Einklang.

## A. Aufbau und Klickpfad

| Nr. | Regel |
| --- | --- |
| A0 | Jedes freigeschaltete Abenteuer ist von der Übersicht „Alle Abenteuer“ in höchstens 2 Tipps erreichbar, angemeldet und abgemeldet. Von jeder Seite eines Abenteuers führt ein Tipp zurück zur Übersicht (Kinder-Ansicht: über „Erwachsene“, also 2). |
| A1 | Jedes Abenteuer hat drei Teile: Landingpage, Eltern-Bereich (Schritte), Kinder-Ansicht. |
| A2 | Reihenfolge im Eltern-Bereich immer: Auswahl → Vorbereiten (Material, Drucken, Herunterladen) → Durchführen → Abschluss. In Schatzsuchen draußen beginnt das Vorbereiten mit der Route: Nach dem Planer sieht man zuerst die eigene Route als Karte mit den Wegkarten (Schritt „Eure Karten“), erst danach kommen Party, Material und Einladung (Auftrag Felix, 27.12., UNICORN-478). |
| A3 | Der Hauptknopf der Landingpage führt direkt zur Auswahl, kein zweites „Los geht's“. Bei den Schatzsuchen ist der Hauptknopf der Schnellstart (A13), daneben oder darunter steht „Ganze Party planen“ als zweiter Weg (Felix, 28.12., UNICORN-492). Auf der Startseite steht der Hauptknopf direkt unter der Überschrift, an derselben linken Kante (UNICORN-496). |
| A4 | Anmeldung erst, wenn etwas geteilt oder der zweite Inhalt geöffnet wird. Immer Mail-Code, kein Passwort, ein Konto für alle Abenteuer. |
| A5 | Von jeder Eltern-Seite und Landingpage gibt es einen Weg zurück: oben „Schatzweg“ (Link) und in jedem Schritt außer dem ersten „Zurück“. „Zurück“ auf der Seite und die Zurück-Taste machen dasselbe: genau einen Schritt (E4, UNICORN-496). In der Kopfzeile stehen außerdem „Alle Abenteuer“ und das Konto (UNICORN-176). |
| A6 | Jede Eltern-Seite und Landingpage hat unten Impressum und Datenschutz. |
| A7 | Fahrplan: Die volle Leiste mit den echten Schritten (Reihenfolge von A2, letzter Schritt „Abschluss“, dort das Zeichen des Abenteuers, grau bis zum Abschluss, dann farbig) steht nur bei der nächsten Party, auf der großen Karte der Startseite. Haken = erledigt, hervorgehoben = jetzt dran. Jeder Schritt, der schon geht, ist ein Direktlink (1 Tipp). Schritte, für die noch eine Wahl fehlt, sind Vorschau und nicht tippbar. Am Handy ohne Wörter unter den Punkten, dafür „Schritt n von m“. Alle anderen begonnenen Abenteuer zeigen nur „Schritt n von m“ (kleine Karte, ein Knopf), nicht begonnene keine Leiste. Wo eine Schatzsuche ohne Party ihre Schritte zeigt (Übersicht für neue Besucher), sind es die drei des Schnellstarts, darunter der Link „Ganze Party planen“ (UNICORN-492). Gleich für angemeldet und abgemeldet. Neue Themen bringen ihren Fahrplan mit (UNICORN-430). |
| A8 | Steckbrief: Auf dem ersten Bildschirm jeder Landingpage (Handy 390 × 664, ohne Scrollen) stehen in dieser Reihenfolge: Überschrift, die Geschichte in einem Satz mit dem Ziel der Kinder, der Steckbrief mit den vier Zeilen „Für“, „Dauer“, „Aufwand“ und „Kosten“, der Hauptknopf. „Aufwand“ nennt Minuten für die Eltern, immer als zwei getrennte Zeiten, nie als eine große (Felix, 28.12., UNICORN-491): „vorbereiten“ (drucken, ausschneiden, einladen; vorausgewählter Weg „Auf Papier“ in Farbe) und „ablaufen und verstecken“ (einmal die Strecke gehen, alles an seinen Platz legen, etwa 30 Minuten, `Party.ablaufen`). Klein dahinter, ab wie vielen Minuten es mit Tablet geht. Schwarz-Weiß mit Anmalen und die übrigen Wege stehen an den Karten der Wege (F6). Wann man am Partytag losgeht, ist eine Uhrzeit im Plan und steht nie als Arbeitszeit da („bis 90 Min. aufbauen“). „Kosten“ nennt das Preis-Wort der App (B1) und fürs Material eine grobe Spanne in weichen Worten, der günstigste Weg zuerst, etwa: „Material ab 0 €. Wer wirklich alles kaufen will, bis rund 170 €. Vieles ist optional und lässt sich leicht selbst machen.“ Keine genauen Beträge: Die Grenzen sind auf volle 10 € gerundet (unten ab, oben auf) und decken die Zahlen aus den Daten ab. Genaue Beträge je Weg stehen erst beim Planen, wo man den Weg wählt (F6). Die Hauptfigur des Abenteuers ist auf dem ersten Bildschirm zu sehen. Die Zahlen stehen an einer Stelle in den Daten des Abenteuers; Landingpage und App rechnen die groben Spannen daraus und zeigen sie gleich. Über der Überschrift steht kein Hinweis auf ein anderes Abenteuer. |
| A9 | Weitermachen: (1) Von jeder Eltern-Seite und Landingpage sind es höchstens 2 Tipps zurück an die letzte Stelle jedes begonnenen Abenteuers. (2) Jede Geschichte und jeder Schritt eines begonnenen Abenteuers ist von der Übersicht in höchstens 2 Tipps offen. (3) schatzweg.de öffnet für alle die Startseite (A11). Begonnenes steht dort nicht auf der Seite, sondern im Menü oben rechts (Felix, 28.12., UNICORN-496): angemeldet hinter dem Kreis, sonst hinter „Meine Abenteuer“ (am Handy das Zeichen). Ein Tipp öffnet es, einer führt genau an die Stelle. (4) „Zurück“ führt dorthin, woher man kam, und nie von einer Seite der App auf eine Landingpage, von der man nicht kam. Wer im Schnellstart ist, kommt mit „Zurück“ nie in den Party-Bereich, auch wenn eine Party auf dem Gerät liegt; ohne Verlauf führt Schritt 1 zur Auswahl der Geschichte auf der Startseite (UNICORN-496). (5) Landingpages zeigen Begonnenen als Hauptknopf „Weiter“ mit der Stelle. (6) Stand-Zeile und „Weiter“ einer Karte meinen dieselbe Stelle. (7) Karten nennen Kind und Schatzsuche im selben Wortlaut wie die Party-Seite („Maxis Piraten-Party“), kein Name ist abgeschnitten. (8) Hat ein Abenteuer einen Kalender (Wichtel), richtet sich „als Nächstes“ nach dem Tag: morgen, sonst heute, sonst die nächste offene Geschichte. Gilt angemeldet und abgemeldet auf demselben Gerät, angemeldet auch auf einem zweiten Gerät. |
| A10 | Trailer: Jede Schatzsuche hat einen Trailer für Eltern, hochkant (720 × 1280), 35 bis 45 Sekunden (Felix, 28.12.: „ja kürzen“). Sechs Tafeln in fester Reihenfolge: Geschichte, „Das ist der Schatz“ (der Schatz groß im Bild, der Weg dorthin klein; die Figur sagt ihn im ersten Satz; Felix, 28.12., UNICORN-496), So läuft es (Gerät), „Eure Straße wird zur Schatzkarte“ (Bild der Schatzkarte), „Von Station zu Station“ (Bild der Wegkarten, auf Papier, mit Material und Minuten), Start (Preis-Wort aus B1, ohne Konto, Hauptknopf, schatzweg.de). Die übrigen Wege aus F1 stehen auf der Landingpage. Alle Trailer haben dieselben Überschriften und dieselbe Art von Angaben, „Von Station zu Station“ nennt Material, „vorbereiten“ und „ablaufen und verstecken“ (A8). Die Tafeln sehen aus wie die Startseite (Himmel und Wiese) mit der Farbe des Abenteuers, Drehbücher in `stimmen/trailer/fassung3/` (UNICORN-491). Die Hauptfigur spricht. Jede Tafel sagt ihre Aussage auch als kurzen Text, damit der Trailer ohne Ton verständlich ist. Alle Zahlen kommen beim Bau aus dem Steckbrief (A8); Material-Kosten nennt der Trailer nur als grobe Spanne wie dort, ohne genaue Beträge. Das gilt für neue Trailer und für jeden, der neu gebaut wird. Der Trailer steht auf der Landingpage als Nebenknopf „Trailer ansehen“ auf dem ersten Bildschirm und in der App am Abspiel-Knopf des Abenteuers (Übersicht und Seite des Abenteuers). Nach dem Trailer steht der Hauptknopf des Abenteuers. |
| A11 | Startseite: schatzweg.de zeigt allen die Startseite, auch Begonnenen (dann mit dem Menü aus A9 Punkt 3); keine Umleitung zur Saison. Sie beschreibt die ganze Plattform, mit den Schatzsuchen und Wichtel. Erster Bildschirm (Handy 390 × 664, ohne Scrollen): Überschrift, ein bis zwei Sätze, der gelbe Hauptknopf „Ausdrucken und losgehen“ (Schnellstart, A13), am Rechner daneben und am Handy darunter „Ganze Party planen“ mit Einladungen, GPS und sprechender Figur (beide springen zur Wahl der Geschichte, von dort ist es ein Tipp bis zur Adresse; Felix, 28.12., UNICORN-492) und der Anfang der Straße mit den Häusern der spielbaren Schatzsuchen zum Wischen. Jedes Haus zeigt Figur, Titel, Alter, Preis-Wort (B1) und den Knopf zum Trailer (A10; bis es ihn gibt, zur Hörprobe). Ein Tipp aufs Haus führt zur Seite des Abenteuers (A12). Läuft eine Saison, zeigt die Startseite eine Saison-Fläche; ob und welche, richtet sich nach dem Datum in `saison` in `app/themen/index.json`. Darunter einmal für alle: So läuft es, die Wege (F1), was es kostet (grobe Spanne wie in A8, für alle dieselbe Kinderzahl, F6). Die Seite nennt nur, was es schon gibt, und jede Zahl und jedes Wort kommt aus den Daten der Abenteuer. Der Rahmen ist neutral (C0). Keine erfundenen Elternstimmen. |
| A12 | Adressen: Jedes Abenteuer und jede Saison hat eine eigene Seite unter `schatzweg.de/<name>/` (Einhorn: `/einhorn/`). Posts und Anzeigen führen auf die Seite ihres Abenteuers oder ihrer Saison, das Profil in den Netzwerken auf schatzweg.de. Eine Saison-Seite bleibt nach der Saison stehen und sagt, wann es weitergeht. |
| A13 | Schnellstart (Auftrag Felix, 27.12., UNICORN-478): Jede freigeschaltete Schatzsuche hat einen Weg ohne Party und ohne Tablet in genau drei Schritten: „Route planen“, „Ausdrucken“, „Tour starten“. Er ist der Hauptweg auf Startseite, Landingpage, Übersicht und Seite des Abenteuers (Felix, 28.12., UNICORN-492), die Seiten dazwischen zeigen „Schnellstart · Schritt n von 3“. Schritt 1 zeigt den Weg groß auf der Karte, Schritt 2 zuerst die eigene Schatzkarte. Am Handy geht die Route als Link an den Rechner mit dem Drucker. Wer mittendrin aufhört, macht überall im Schnellstart weiter, nie bei „Party anlegen“. Eine Party auf dem Gerät ändert daran nichts (UNICORN-496). Geschichte, Rätsel und Schluss gehen allein mit den gedruckten Blättern und einer Schere. Alles andere steht unter „Wer mag, nimmt dazu“ und kommt in keinem Satz vor, der sonst nicht aufgeht. |
| A14 | Weitersagen (Felix, 28.12., UNICORN-486): Auf jeder Seite für Eltern steht „Weitersagen“ in der Zeile „Rechtliches“, größer auf der Startseite, auf der Seite des Abenteuers, am Ende der Tour auf Papier und nach der Party (dort mit „Fürs nächste Mal“ und den anderen Schatzsuchen). Ein Tipp öffnet WhatsApp, E-Mail, „Link kopieren“ und, wo der Browser es kann, „Andere App“. Der Text ist fertig und nennt nie Kind, Datum oder Ort, der Link trägt nur die Herkunft. Die Ansichten für Kinder haben es nicht. Ein Baustein für alle: `app/weitersagen.js`; neue Schatzsuche: Name in `THEMEN` eintragen. |

## B. Benennungen (feste Wörter)

| Nr. | Regel |
| --- | --- |
| B1 | Feste Wörter: „Vorbereiten“, „Material besorgen“, „Plan ausdrucken“, „Alles herunterladen“, „Zurück“, „Erwachsene“ (Rückweg aus der Kinder-Ansicht), „Alle Abenteuer“, „Kostenlos“ (nie „Gratis“). Kein zweites Wort für dieselbe Sache. Preis-Wort: „Kostenlos“ beim Einhorn und bei Wichtel, „Vorerst kostenlos“ bei jeder anderen Schatzsuche, solange sie nichts kostet (Felix, 23.12.). Das Preis-Wort steht je Abenteuer an einer Stelle in den Daten (`app/themen/index.json`, Feld `preis`) und ist auf Kachel, Steckbrief, Landingpage, Trailer und in neuen Posts gleich. Wo eine Schatzsuche mit „Vorerst kostenlos“ gemeint ist, steht nie nur „kostenlos“. |
| B2 | „Tablet“, nie „iPad“, nie „Tablet oder Handy“. Keine Fachwörter (App-Store-Deutsch, Englisch) in Eltern-Texten. |
| B3 | Die Wahl heißt überall „Material-Weg“. Namen der Wege in jedem Abenteuer gleich: „Ganz digital“, „Alles selbst machen“, „Gemischt“, „Alles kaufen“ und, ohne Tablet, „Auf Papier“ (Wichtel hat davon „Alles kaufen“, „Gemischt“ und „Alles selbst machen“). Die Gruppen heißen „Mit Tablet“ und „Ohne Tablet“. Bei „Gemischt“ je Station: „Kaufen“, „Selbst machen“ oder „Digital“. Die Druckseite heißt „Schatzsuche auf Papier“, die Druckliste bleibt „Zum Ausdrucken“. Nicht auf dem Bildschirm: „Komplett-Kauf“, „voll digital“, „Mischung“, „echt“, „kauf“, „selbst“, „Bastel-Weg“, „Papier-Variante“ (das sind Namen im Code und in Tickets). |

Dazu gilt die Wortliste in `CLAUDE.md` (UNICORN-119).

## C. Gestaltung

| Nr. | Regel |
| --- | --- |
| C0 | Zwei Aussehen (Felix, 28.12., UNICORN-491). „Frühling“ ist Standard: hell, im Einklang mit der Startseite, oben überall dieselbe Kopfzeile in Himmelblau. „Dunkelmodus“ sind die Farben bis zum 28.12. und lässt sich in „Einstellungen“ → „Aussehen“ wählen, je Gerät (`data-modus="dunkel"`, `app/modus.js`). Beide gelten für alle Eltern-Seiten und Landingpages; Startseite (immer Frühling), Wichtel (Winternacht) und die Ansicht der Kinder ändern sich nicht. Die Plattform (Übersicht, Kopfzeile, Konto, Rechtliches) bleibt neutral (`data-thema="plattform"`): im Frühling Himmel und Weiß mit Sonnengelb auf dem Hauptknopf, dunkel Graphit (UNICORN-203). Farbe kommt dort nur vom Schatzweg-Ring und von den Kacheln. Kein Abenteuer gibt der Plattform seine Farben. |
| C1 | Jedes Abenteuer bringt seine eigene Farbwelt mit, in beiden Aussehen (C0). Frühling: Einhorn Flieder, Piraten Meer, Dino Wiese mit Bernstein, Ritter Rosé mit Drachenrot, je heller Grund, weiße Karten, Schrift in Tinte. Dunkelmodus und Ansicht der Kinder: (Einhorn Nachtviolett, Wichtel „Winternacht“: dunkel, Kerzengold, Bommel-Rot; Papier nur für Buchseiten und Briefe; Piraten Nachtmeer mit Türkis; Dino Urwald bei Nacht mit Bernstein; Ritter Burgstein-Blau mit Drachenrot). Die Farb-Namen sind überall gleich und kommen aus einer Quelle, `app/basis.css`: `--bg`, `--panel`, `--karte`, `--linie`, `--text`, `--leise`, `--akzent` (dazu `--akzent-tief`, `--gut`, `--achtung`, `--fehler`). Gilt auch für Landingpages: keine eigenen Farbwerte (MAR-85). |
| C2 | Text auf Hintergrund mindestens Kontrast 4,5 : 1, Hauptknopf ebenso, in beiden Aussehen (C0). |
| C3 | Eltern-Seiten und Landingpages ohne Serifen (`system-ui` oder Avenir). Buchschrift (Georgia) nur für Briefe, Geschichtentexte und die Kinder-Ansicht. |
| C4 | Knöpfe sind Pillen (`border-radius:999px`), mindestens 44 px hoch, Hauptknopf 48 px. |
| C5 | In jeder Knopfleiste unten höchstens zwei Knöpfe: ein gefüllter Hauptknopf und „Zurück“. Nebenwege als Textknopf darüber. |
| C6 | Karten mit 14 px Ecken und dünnem Rahmen. |
| C7 | Handy 390 px breit: nichts ragt seitlich heraus, kein seitliches Scrollen. |
| C8 | Bildsprache: eine gezeichnete Hauptfigur je Abenteuer, durchgehend gleich; Videos hochkant, ohne Untertitel. Der Trailer für Eltern (A10) hat statt Untertiteln kurze Texttafeln. |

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

## F. Material-Wege (Vorgabe Felix, 7.12., neu gefasst nach Felix' Entscheidung vom 23.12.)

| Nr. | Regel |
| --- | --- |
| F1 | Jede Schatzsuche hat dieselben fünf Wege. Mit Tablet: „Ganz digital“ (nichts kaufen, nichts basteln), „Alles selbst machen“ (nichts kaufen: alles wird gedruckt, gebastelt oder kommt von zu Hause), „Gemischt“ (je Station „Kaufen“, „Selbst machen“ oder „Digital“), „Alles kaufen“ (alles bestellt, nichts basteln). Ohne Tablet: „Auf Papier“ (ein Erwachsener liest vor, alle Blätter zum Ausdrucken, gilt für das ganze Abenteuer). Kreide-Kreise und Kreide-Striche gelten nicht als Basteln. |
| F2 | Geschichte, Aufgaben und Sprecher passen zum gewählten Weg: an digitalen Stationen kein Ding, das man anfassen müsste; bei „Ganz digital“ und „Alles kaufen“ keine Bastel-Anweisung; auf Papier kein Wort, das ein Tablet voraussetzt. „Selbst machen“ ändert nur, woher ein Ding kommt: Das selbst gemachte Ding hat im Spiel dieselbe Rolle wie das gekaufte, die Sprecher bleiben dieselben. |
| F3 | Die Wahl sieht in jedem Abenteuer gleich aus und steht an denselben Stellen (Assistent und Party-Seite): eine Liste mit den Gruppen „Ohne Tablet“ („Auf Papier“) und „Mit Tablet“ (Reihenfolge „Ganz digital“, „Alles selbst machen“, „Gemischt“, „Alles kaufen“). Jede Karte nennt Name, einen Satz, die Kosten für die eingestellte Kinderzahl und die Zeit fürs Vorbereiten. „Auf Papier“ ist vorgewählt (Felix, 28.12., UNICORN-486); beim Anlegen der Party stehen dafür zwei offene Karten da, „Auf Papier“ und „Mit Tablet“, die Zeilen „Material“ und „Liest vor“ kommen erst mit „Mit Tablet“. Dort ist „Gemischt“ vorgewählt (wie bei Wichtel). Bis zur Wahl zählt alles nach der Vorauswahl: Schritte im Fahrplan (7, mit Tablet 9) und Stationstexte im Planer (`planer.papier` in `tour.json`). Wo das Tablet erklärt wird, steht „ein Handy geht auch“. Wechsel später: Hinweis, was dazukommt und wegfällt. |
| F4 | Material, „Basteln und drucken“, Packliste und Fahrplan (A7) zeigen nur, was zum gewählten Weg gehört. Bei „Ganz digital“ gibt es keinen Schritt „Material besorgen“, auf Papier keinen Schritt für das Tablet. |
| F5 | Ein neues Thema geht erst öffentlich, wenn alle fünf Wege durchspielbar sind. Head of Product prüft jeden Weg einmal in Handy-Größe, „Auf Papier“ am gedruckten PDF. |
| F6 | Kosten und Zeit je Weg stehen an einer Stelle in den Daten des Abenteuers. Genaue Material-Beträge je Weg stehen nur dort, wo man beim Planen den Weg wählt (Karte der Wege). Startseite (A11), Steckbrief (A8), Landingpage und Trailer (A10) nennen fürs Material nur die grobe Spanne aus A8, aus denselben Daten gerundet. Bei „Auf Papier“ gibt es je eine Zeit für Farbdruck und für Schwarz-Weiß (mit Anmalen). Stehen Kosten mehrerer Schatzsuchen nebeneinander oder im Steckbrief, gelten sie für dieselbe Kinderzahl. |
| F7 | Papier-Blätter: (1) „Bitte einseitig drucken“ steht auf der Druckseite und unter „Ihr braucht“. (2) „Ihr braucht“ nennt alles, auch was Erwachsene zum Verstecken und Aufhängen brauchen. (3) Tabelle, Text und Stationskarte nennen jedes Blatt an derselben Station. (4) Jeder Vorlese-Block nennt, wer spricht. (5) Das Blatt mit dem Weg widerspricht der Geschichte nicht und verrät das Ziel nicht, wenn die Geschichte ein Zeichen dafür hat. (6) Eine Bildkarte heißt wie das, was man darauf sieht. (7) Was auf dem Tablet zu hören oder zu sehen ist und auf Papier fehlt, ersetzt ein Satz bei „Für euch“: Nebel und Sand sind Hände vor den Augen, wer „Hört ihr …“ vorliest, macht das Geräusch, was wegläuft, wird eingesteckt (UNICORN-496). (8) Draußen ist die große Karte für Erwachsene, die Kinder bekommen die Wegkarten; ohne Wegkarten (drinnen) bekommt ein Kind die Karte. (9) Urkunden: je Kind ein ganzes Blatt A4. |
| F8 | Listen zum Abhaken nennen nur, was man wirklich besorgen oder vorbereiten muss. Was in jedem Haushalt liegt (Schere, Stifte, Decke, Wasser) und „nichts aufbauen“ ist keine Aufgabe. Eine Liste zum Abhaken heißt auch so: Überschrift „Zum Abhaken“, eckige Kästchen, Stand „n von m“ (Auftrag Felix, 27.12., UNICORN-478). |

Hinweis zu F (23.12.): Felix hat am 22.12. den Weg ohne Tablet gewünscht (zuerst Einhorn, [UNICORN-349](https://fepu.atlassian.net/browse/UNICORN-349)) und am 23.12. entschieden: „Alles selbst machen“ kommt dazu, und alle Schatzsuchen bekommen dieselben Wege. Welcher Weg später Geld kostet, entscheidet Strategist in [STRAT-8](https://fepu.atlassian.net/browse/STRAT-8).

Geprüft von `tests/material-variante.test.cjs` (F1, F2) und `tests/material-weg.test.cjs` (B3, F3, F4), bisher für die drei Wege „Ganz digital“, „Gemischt“, „Alles kaufen“. Stand im Repo (23.12.): „Auf Papier“ gibt es nur beim Einhorn als Druckseite, „Alles selbst machen“ noch bei keiner Schatzsuche, die Karten nennen Kosten, keine Zeit. Bau: UNICORN-349, [UNICORN-359](https://fepu.atlassian.net/browse/UNICORN-359), [UNICORN-360](https://fepu.atlassian.net/browse/UNICORN-360), [UNICORN-361](https://fepu.atlassian.net/browse/UNICORN-361).

## G. Stand eines Abenteuers (Auftrag Felix, 23.12.)

| Nr. | Regel | Test |
| --- | --- | --- |
| G1 | Ein Stand, eine Quelle: Jedes Abenteuer ist in genau einer Stufe: „neu“, „läuft“, „Abschluss offen“ oder „geschafft“. Stufe, Stand-Zeile, Zählung („Schritt n von m“) und die Stelle von „Weiter“ rechnet je Abenteuer genau eine Funktion aus. Übersicht (Handy und Rechner), Eltern-Seite, Landingpage, die Startadresse schatzweg.de und Mails zeigen, was sie liefert. Dasselbe Abenteuer hat im selben Moment auf keiner Seite ein anderes Wort, eine andere Zahl oder einen anderen nächsten Schritt. Die Zahl der erledigten Schritte ist gleich der Zahl der Häkchen, auch ohne Route. | `tests/stand.test.cjs` (UNICORN-353). Im Repo: Stufe in `Stand` (`app/weitermachen.js`), ganzer Stand in `Party.stand` (`app/party.js`) und `WichtelKern.stand` (`app/wichtel-kern.js`) |
| G2 | Ende: Eine Schatzsuche ist zu Ende, wenn die Tour auf dem Gerät zu Ende gespielt ist, sonst zwei Stunden nach Beginn der Party. Wichtel ist zu Ende, wenn alle gewählten Geschichten gesehen sind. Ab dann gelten alle Schritte vor „Abschluss“ als erledigt, das Zeichen für den Fortschritt (Regenbogen, Bommel-Kette, Balken) ist ganz gefüllt, und keine Seite zählt mehr offene Schritte der Vorbereitung. | `tests/stand.test.cjs`: Party gestern mit 0 Haken, alle Bögen leuchten, nirgends „0 von“ |
| G3 | Nach dem Ende: Solange im „Abschluss“ etwas offen ist (Schatzsuche: das Danke an die Gäste), steht das Abenteuer bei den laufenden, mit „Schritt m von m · Abschluss“ und „Weiter: “ plus dem, was offen ist, höchstens 7 Tage. Danach ist es „geschafft“: eine Zeile unter „Geschafft“, unterhalb der Abenteuer, ohne Hauptknopf und ohne Fahrplan (A7 gilt für neue und laufende Abenteuer). Ein geschafftes Abenteuer gilt nicht als begonnen (A9): Es ist nie das Ziel von schatzweg.de, steht nie unter „Weitermachen“ und ändert keinen Knopf einer Landingpage. | `tests/stand.test.cjs`: Party vor 8 Tagen, Zeile unter „Geschafft“, Startadresse öffnet sie nicht, Landingpage mit normalem Hauptknopf |
| G4 | Kein Tag aus der Vergangenheit als „als Nächstes“ oder „weiter am“. Ist der geplante Tag vorbei, steht die Sache ohne Datum da. Ein Termin, der vorbei ist, heißt nie „nächste“. | `tests/stand.test.cjs`: Wichtel mit alten Tagen |
| G5 | Angemeldet oder nicht: Auf demselben Gerät zeigt jede Seite denselben Stand (A7, A9). Angemeldet steht oben rechts auf jeder Seite mit Kopfzeile der Kreis mit dem Anfangsbuchstaben, auch auf Landingpages. | offen: Landingpages bei Marketer (MAR-152) |

Im Repo (UNICORN-353): Schatzsuche „Abschluss offen“, bis „Danke-Link schicken“ getippt ist (`erledigt.danke` in der Party). Wichtel „Abschluss offen“ bis zum Feedback (`sj.wichtel.feedback`), höchstens 7 Tage nach dem Tag der letzten Geschichte (Finale). „wird am … gelöscht“ steht nur angemeldet, denn gelöscht wird auf dem Server.

## H. Eigene Handschrift je Abenteuer (Auftrag Felix, 23.12.)

| Nr. | Regel | Test |
| --- | --- | --- |
| H1 | Skelett: Aufbau, Schritte und Reihenfolge, Wörter, Schrift, Form und Größe der Knöpfe und die Kopfzeile sind in allen Abenteuern gleich (A, B, C3 bis C7, D, E, G). Kein Abenteuer bekommt eine eigene Schrift. | bestehende Tests zu A bis G |
| H2 | Handschrift: Jedes Abenteuer füllt dieselben Bausteine eigen: Farbwelt (C1), Hauptfigur mit Stimme, Gerät im Spiel, Zeichen für den Fortschritt, Töne für Ankunft, Zauber und Schluss, Feier, eine Bewegung, Schmuckform, Farben der Schritte, Kopf der Landingpage. Die Bausteine stehen je Thema in `tour.json` (wie `spiel.skalaForm`), Farbwerte in `basis.css`. | umgesetzt: UNICORN-354, UNICORN-355, UNICORN-356, UNICORN-362, UNICORN-363 |
| H3 | Was die Geschichte nennt, zeigen Bild und Ton. Heißt das Tablet Fernrohr, sieht es aus wie ein Fernrohr. Ist von Kartenfetzen die Rede, sieht man Kartenfetzen. | Sichtprüfung durch Head of Product je Thema vor dem Freischalten (wie F5) |
| H4 | Kein Abenteuer leiht sich einen Baustein eines anderen. Regenbogen, Spiegel und Horn-Skala gibt es nur beim Einhorn. Zeichen, Skala, Spiel und Papier zeigen dieselben Teile in denselben Farben und derselben Reihenfolge. | Playwright: bei keinem Thema außer Einhorn stehen Bögen, der Spiegel oder die Horn-Skala auf der Seite (UNICORN-374) |
| H5 | Töne laufen über denselben Weg wie die Stimme (auch bei Stummschalter zu hören, wenn die Stimme zu hören ist), sind auf dem Lautsprecher des Tablets zu hören und je Signal höchstens 3 Sekunden lang. Je Bildschirm bewegen sich höchstens zwei Dinge, „weniger Bewegung“ gilt weiter (E2). | offen (UNICORN-356) |
| H6 | Maß: Die Feier ist in jedem Abenteuer gleich lang und hat gleich viele Teile, eigen sind nur Form, Farben und Flugbahn. Die eine Bewegung liegt auf der Figur oder dem Gerät, nie auf Text oder Knöpfen. Die Schmuckform steht nur als Trenner über Abschnitten, im Kopf der Landingpage und in der Leiste des Trailers, nie auf Knöpfen und nie hinter Fließtext. „Als Nächstes“ bleibt in der Akzentfarbe des Abenteuers. | umgesetzt (UNICORN-362, UNICORN-363) |

Hinweis zu H (23.12.): Zum Bildstil, zu gemalten Rahmen und eingespielter Musik gibt es noch keine Entscheidung: Das kostet Geld oder neue Bilder.

Im Repo (UNICORN-354): Das Gerät steht in `tour.json` als `spiel.geraetForm`: `fernrohr` (Piraten), `lupe` (Dino), `buch` (Ritter). Ohne Angabe bleibt der Zauberspiegel (Einhorn). Gezeichnet wird es in `app/spiel.html` (`GERAET_FORMEN`), die Farben der Dinge (Messing, Tau, Holz, Leder, Pergament) stehen dort je Thema bei `html[data-thema]`, neben `--gold-a` und `--gold-b`.

## Prüfungen im Repo

Eine Zeile je Regel. „Sichtprüfung“ heißt: Head of Product prüft mit dem Auge, kein Test.

| Nr. | Geprüft von |
| --- | --- |
| A0 | `tests/klickwege.test.cjs`, `tests/wichtel-generalprobe.test.cjs` |
| A1 | `tests/abenteuer-regeln.test.cjs` |
| A2 | `tests/wichtel-schritte.test.cjs`, `tests/planer.test.cjs` |
| A3 | `tests/wichtel-landing.test.cjs`, `tests/landing.test.cjs`, `tests/startseite.test.cjs` (Knopf unter der Überschrift) |
| A4 | `tests/konto.test.cjs`, `tests/wichtel-konto.test.cjs` |
| A5 | `tests/kopf.test.cjs`, `tests/abenteuer-regeln.test.cjs`, `tests/zurueck-wege.test.cjs` (UNICORN-496) |
| A6 | `tests/wichtel-recht.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| A7 | `tests/fahrplan.test.cjs`, `tests/start-gross.test.cjs` (UNICORN-430) |
| A8 | `tests/steckbrief.test.cjs` (Landingpages ohne Steckbrief in `AUSNAHMEN`: MAR-145, MAR-146, HPM-12) |
| A9 | `tests/klickwege.test.cjs` (Punkt 1, 3, 4), `tests/zurueck-wege.test.cjs` (Punkt 4), `tests/startseite.test.cjs` (Menü, Punkt 3), `tests/weitermachen-uebersicht.test.cjs` (Punkt 2 und 6, UNICORN-347; offen: UNICORN-348, MAR-150) |
| A10 | `tests/trailer.test.cjs` (Länge, Tafeln in allen Schatzsuchen gleich, Zahlen aus dem Steckbrief), dazu Sichtprüfung |
| A11 | `tests/fast-lane.test.cjs` (zwei Wege), `tests/startseite.test.cjs` (Häuser gleich `index.json`, weiche Kosten passend zum Steckbrief, 390 × 664, Straße wischt, Saison, „Weiter“; MAR-176), `tests/startseite-saison.test.cjs` (Startadresse ohne Stand, mit Stand, mit geschaffter Party immer die Startseite, Seite von Marketer unverändert; UNICORN-440) |
| A13 | `tests/fast-lane.test.cjs`, `tests/klickzahl.test.cjs`, `tests/papier.test.cjs` |
| A14 | `tests/weitersagen.test.cjs` |
| A12 | `tests/seiten-ort.test.cjs` (Seiten unter `/<name>/`, alte Adresse `/app/landing` leitet mit Anhang auf `/einhorn/`; UNICORN-440), `tests/wichtel-landing.test.cjs` |
| B1 | `tests/text-regeln.test.cjs`, `tests/abenteuer-regeln.test.cjs`, `tests/preis-wort.test.cjs` (Preis-Wort; Landingpages Piraten, Dino, Ritter: MAR-153) |
| B2 | `tests/text-regeln.test.cjs`, `tests/abenteuer-regeln.test.cjs` |
| C0 | `tests/basis.test.cjs`, `tests/modus.test.cjs` (Umschalten, Kontrast auf allen Eltern-Seiten; UNICORN-491) |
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
| H1 | `tests/abenteuer-regeln.test.cjs`, `tests/stand.test.cjs`, `tests/basis.test.cjs` |
| H2 | `tests/abenteuer-regeln.test.cjs` (Gerät, UNICORN-354; Feier und Bewegung, UNICORN-362; Zeichen und Töne kommen mit UNICORN-355, UNICORN-356) |
| H3 | Sichtprüfung, `tests/aussenblick.test.cjs` (Fund ist zu sehen, Spur passt zur Lösung; UNICORN-455) |
| H4 | `tests/geraet-form.test.cjs`, `tests/abenteuer-regeln.test.cjs` (Spiegel; Bögen kommen mit UNICORN-355) |
| H5 | Sichtprüfung, bis die Töne gebaut sind (UNICORN-356) |
| H6 | `tests/feier.test.cjs` (Feier gleich lang, gleich viele Teile, Bewegung auf dem Gerät; UNICORN-362), `tests/schmuck.test.cjs` (Schmuckform und Farben der Schritte; UNICORN-363) |

## Seiten, für die die Regeln gelten

Eltern-Seiten, Landingpages und Plattform-Seiten stehen in `tests/abenteuer-regeln.test.cjs` in der Liste `SEITEN`. Ein neues Abenteuer trägt dort seine Seiten ein und in `ABENTEUER` seine drei Teile (A1). Schon im Bau (Status „bald“) steht es dort; fehlt die Landingpage noch, nennt `fehlt` das MAR-Ticket dafür. Nutzt es die Einhorn-Seiten mit `?thema=` (`thema: true`), laufen Planer, Party und Startklar mit seinem Thema durch dieselben Prüfungen. Seiten für Gäste, den Vorausgeher, den Druck und Weiterleitungen gehören nicht dazu.

Bekannte Abweichungen stehen im Test in der Liste `AUSNAHMEN`, jede mit Ticket-Schlüssel. Ist das Ticket erledigt, fliegt die Zeile raus.
