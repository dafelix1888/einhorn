# UNICORN-506: Zwei Wege, ein roter Faden: „Ohne Tablet, ihr lest vor“ und „Mit Tablet, die Figur spricht“

Stand 28.12.2026, gebaut im Chat mit Felix (Bild vom Kopf der Startseite: „man weiß nicht, warum man welchen Weg gehen sollte“).

- **Die Marke:** `.weg-marke` in `app/basis.css`, `ohne` (Blatt) und `mit` (Tablet, das spricht). Das Zeichen ist eine Maske und nimmt die Farbe der Schrift. Dieselben Worte überall, die Frage dahinter ist „Wer erzählt?“.
- **Startseite:** Im Kopf stehen zwei gleich gebaute Türen (`.tuer`): Marke, Knopf, ein Satz „Gut, wenn ihr …“. Am Handy fehlte „ohne Tablet“ unter dem gelben Knopf vorher ganz. Die Abschnitte `#schnellstart` und `#party` beginnen mit derselben Marke und enden mit dem Weg hinüber (`.hinueber`).
- **Landingpages:** dieselben zwei Türen oben und am Schluss (`.wege-zwei`). Am Handy steht die Marke unter dem Knopf, weil der Hauptknopf dort auf den ersten Bildschirm muss (A8), am Rechner darüber. Der Hauptknopf heißt weiter „Route für eure Straße planen“, so steht es im letzten Bild der Trailer.
- **App:** Seite des Abenteuers (`tuerenHtml`), Übersicht (`fahrplan`) und Steckbrief (`ueb-spalte.js`) tragen die Marken. Wer schon eine Route für die ganze Party hat, sieht keine Wahl mehr. Am Handy steht auf der Seite des Abenteuers zuerst „Trailer ansehen“ und das Bild ist kleiner, damit Trailer und Hauptknopf ohne Scrollen zu sehen bleiben (UNICORN-417).
- **Schnellstart:** Die Zeile über den drei Schritten beginnt auf allen drei Seiten mit „Ohne Tablet“ (`Weg.schnell`).
- **Ganze Party:** Der Planer sagt, was nach der Route kommt (`#party-satz`). Beim Anlegen heißt die Frage „Wer erzählt?“, die zwei Karten tragen dieselben Zeichen.
- **Bild:** `start/party.webp` zeigt die Party jetzt mit Tablet („Gemischt“). Vorher stand unter „mit Tablet“ ein Bild mit „Auf Papier“. `tools/app-bilder.cjs` nimmt beide Fassungen auf, `app/landing/2-party.webp` bleibt auf Papier.
- **Messen:** neu `cta_clicked` mit `ziel` `party_wechsel` und `schnellstart_wechsel` (Weg hinüber auf der Startseite). Viele Wechsel heißen: Der Kopf ist noch nicht klar genug.
- **Vorwahl (Felix, 28.12., im Chat):** Eine neue Party beginnt mit „Mit Tablet“ und „Gemischt“ (`Party.materialVorwahl(tour, ohneTablet)`), vorher „Auf Papier“ (UNICORN-486). Damit sind es ohne Party 9 Schritte (`FAHRPLAN`). Wer beim Anlegen „Auf Papier“ tippt, sieht 7 (`FAHRPLAN_PAPIER`). Der Schnellstart und die Blätter zum Ausdrucken (`?ziel=…` im Planer) behalten die Stationstexte „Auf Papier“. Schon angelegte Partys bleiben, wie sie sind.
- **Test:** `zwei-wege` (neu); Vorwahl und Schrittzahl in `auf-papier`, `klickzahl`, `fahrplan`, `gesamtablauf`, `material-weg`, `fast-lane`, `piraten`.
- **Falle:** Marketer liefert `start/index.html` und die Landingpages aus eigenen Kopien (MAR-198). Kopf und Türen dort nachziehen, sonst sind sie bei der nächsten Lieferung weg.
