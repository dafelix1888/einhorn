# UNICORN-446: Kürzerer Weg von der Startseite bis zum Start der Tour

**25. Dezember, Auftrag Felix im Chat:** Analyse „wie viele klicks und schritte ich benötige von der anmeldung bis zum start der tour“,
danach „ok setze synchron für alle geschichten deine optimierungspotentiale um“.

Vorher 17 Tipps auf dem kürzesten Weg, jetzt 9, in Einhorn, Piraten, Dino und Ritter gleich. Gemessen von `tests/klickzahl.test.cjs`
(höchstens 10, spielt den ganzen Weg am Handy durch): Haus → Route planen → Draußen → Adresse → Route übernehmen → Plan erstellen →
Gerät starten → Gerät aufwecken → Code schicken. Dazu 6 Eingaben (Adresse, Name, Alter, Datum, E-Mail, Code).

## Was sich geändert hat

1. **Planer:** Nach „Draußen“ steht die Adresse gleich da, bereit zum Tippen. Ein Tipp auf den Vorschlag (oder „Mein Standort“) plant sofort.
   Form, Richtung und Länge liegen eingeklappt unter „Strecke“; wer sie aufklappt, tippt selbst auf „Route planen“. Den Material-Weg fragt
   nur noch die Party (alte Routen mit `plan.material` bringen ihre Wahl weiter mit). Der Tipp zum Verschieben steht fest im Blatt.
2. **Party anlegen und ändern:** eine Seite statt vier. Oben Name, Alter, Datum, Kinder. Darunter Zeilen mit dem voreingestellten Wert
   (Uhrzeit, Spielart, Material, Erwachsene, Liest vor, Aufwand), ein Tipp klappt sie auf. Fehlt ein Feld, steht der Satz darunter.
   Entwurf (`sj.entwurf.<thema>`) wird bei jeder Eingabe gemerkt; „Party ändern“ ist ein Schritt im Verlauf (`#aendern`).
3. **Partytag:** `Party.stand().heute` (party.js) sagt, was zuerst kommt: „<Gerät> starten“, daneben „Startklar prüfen“, Offenes nur als Satz.
   Gilt für Party-Seite, Übersicht, Karten und die Zeile „Weiter“ der Startseite. „Auf Papier“: „Blätter öffnen“. Draußen ohne Route: erst die Route.
4. **Tablet-Link:** führt zuerst zu „Startklar“ (`Party.tabletZiel`), „starten“ ist dort immer im Blick. Läuft die Tour schon oder ist
   am Partytag alles geprüft, geht derselbe Link gleich ins Spiel. Alte Links bleiben gültig. Vor dem Partytag gibt es dort auch die Generalprobe.
5. **Anmelden:** „Anmelden“ auf der Startseite öffnet das Fenster direkt (`/app/#anmelden`). Nach dem Code vor dem ersten Start läuft die
   Tour von selbst los, ohne zweiten Tipp.

## Für Marketer

`party_teil_fertig` kommt nur noch mit `name` „wer“ (alles ausgefüllt) und „fertig“ (angelegt). „wo“ und „erz“ gibt es nicht mehr, im
Trichter bleiben die Schritte 12 und 13 deshalb leer (MAR-Ticket). `route_planned`, `party_created`, `activated` unverändert.
