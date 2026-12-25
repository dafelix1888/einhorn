# UNICORN-438: Wegkarten, an jeder Station eine neue Karte mit dem Weg zur nächsten

**25. Dezember, Auftrag Felix im Chat:** Teile der Gesamtkarte je Station, „so dass die kinder je station immer eine neue karte (auf
basis der geplanten route) haben die einen den weg zur nächsten station richtig schön spielerisch beschriebt“.

## Was es ist

- Sechs Wegkarten je Schatzsuche (Einhorn, Piraten, Dino, Ritter, Detektiv), Karte n liegt an Station n. Oben der Ausschnitt der echten
  Gegend, **in Gehrichtung gedreht**: Was auf dem Papier links ist, ist auch auf der Straße links. Kompass und eine kleine Übersicht der
  ganzen Route drehen sich mit. Die nächste Station ist immer ein Fragezeichen.
- Unten der Weg in kurzen Schritten mit Pfeilen („Los geht’s! bis zur Eisdiele“, „Nach links“), ein Satz der Hauptfigur, wie die Kinder
  laufen sollen, was am Weg liegt („Links ist ein Spielplatz“) und ein Suchspiel („Wer findet den Papagei auf der Karte?“).
- Auf jeder Karte: „An jeder Straße: stehen bleiben und an den Händen fassen!“ Wo der Weg eine Straße kreuzt, sagen wir nicht:
  Das wissen wir aus den Daten nicht sicher.

## Wege dorthin

- Party → Zum Ausdrucken → „Wegkarten“; Schatzkarte → „Welche Karte?“ → „Je Station eine“
  (`papier.html?thema=<id>&teil=karte&art=wege`). Zwei je Blatt (A5) oder eine je Blatt (A4), Farbe oder zum Ausmalen, Drucken oder PDF.
- Schatzsuche auf Papier: mit Route gehören drei Blätter Wegkarten dazu. Die Stationskarten sagen, wann welche dran ist, das Blatt für
  Erwachsene nennt sie beim Vorbereiten. Ohne Route, drinnen und für den Druckpartner (`format=partner`) bleibt alles wie vorher.

## Aufbau

- `app/wegkarte-kern.js` zerlegt die Etappe in Schritte und zeichnet das Drumherum. `SchatzKarte.etappe(plan, n, i)` in
  `app/schatzkarte-kern.js` schneidet die Etappe aus der Route (bei Hin- und Rückweg auf derselben Straße entscheidet `nachMeter`) und
  dreht sie. Gezeichnet wird mit demselben Zeichner wie die große Karte, nur mit anderen Maßen (`GROSS`, `TEIL`, `mitMassen`).
- Abbiegen ab 40 Grad, Zacken unter 5 m und versetzte Kreuzungen werden geglättet. Mehr als fünf Schritte: vier, dann „immer den Spuren nach“.
  Nur Luftlinie im Plan: kein Abbiegen, nur „Den Spuren nach!“.
- Texte: `papier.json` `karte.wege` `{schritt, sagt, saetze: [6], suche: [6 × {datei, b, h, wen}]}`.
- Neu in `umgebung.js`: Kindergarten (`kita`) ist nicht mehr dasselbe wie Schule.
- Drei kleine Bilder fürs Einhorn (`themen/einhorn/karte/`) sind selbst gezeichnet, alles andere war schon da.

## Bewusst nicht

- Keine Karte für den Heimweg und keine für drinnen.
- Der Druckpartner (Druckmappe) bekommt keine Wegkarten, damit sich Umfang und Preis dort nicht ändern.

## Tests

`tests/wegkarte.test.cjs`: Zerlegen der Route (auch Umdrehen, gleiche Stelle, Luftlinie, viele Ecken), richtige Seite der Orte, Texte ohne
Tablet und Verrat, Druck, PDF, Hinweise ohne Route und drinnen.
