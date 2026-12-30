# UNICORN-529: Falsche Angaben richten

Stand 29.12.2026, gebaut im Chat mit Felix, zusammen mit UNICORN-530 bis UNICORN-534 (Funde aus einem Durchgang als neuer Besucher auf schatzweg.de).

- **„Lieber drinnen“ ging verloren (`app/party.html`):** Der Entwurf der Party (`sj.entwurf.<thema>`, sessionStorage) merkt sich jetzt mit `v`, welche Spielart im Planer galt. Hat der Planer seitdem gewechselt, gilt seine Wahl. Wer auf der Party-Seite selbst wechselt, behält das.
- **Schnellstart drinnen (`app/planer.js`, `drinnenText`):** ohne Gerät, GPS und Adresse. Gilt für jeden Weg mit `?ziel` und für eine Party „Auf Papier“.
- **Partytag:** Den Schatz finden die Kinder an der letzten Station, zu Hause gibt es die Urkunden. Vorher stand dort „Zu Hause: Schatz verteilen“, das widersprach jeder Geschichte.
- **Seite des Abenteuers (`grobeWege` in `app/index.html`):** nur noch die grobe Spanne für 8 Kinder wie auf der Landingpage (HPM-2 F6). Mit Party stehen dort weiter die genauen Beträge für die eigene Kinderzahl.
- **Vorlesen (`app/vorlesen.html`):** `sj.vorlesen.<thema>` merkt sich mit `los`, wann Station 1 begann. Weniger als 20 Minuten bis zum Schluss: Die Seite fragt „Habt ihr schon gespielt?“. Gefragt wird nur, wo „Geschafft“ etwas schließen würde.
- **Adresse:** Findet die Suche nichts, versucht der Planer es ohne Hausnummer. Der Hinweis „Eure Hausnummer kennt die Karte nicht“ kommt auch, wenn die Suche von sich aus nur die Straße liefert. Der Rat „Schreibt den Ort dazu“ steht nur, wenn der Ort fehlt.
- **Ritter:** Landingpage und Katalog sagen „sechs Zutaten“ und dass die siebte ein Geheimnis ist. Der Trailer bleibt (UNICORN-528).

**Randfälle:** eigene Wahl auf der Party-Seite, neu geladen, Party mit Papier, Schluss neu geladen, „Noch einmal“, Party vor dem Partytag, Hausnummer gefunden, nur Straße gefunden, gar nichts gefunden (tests/neuling.test.cjs)
