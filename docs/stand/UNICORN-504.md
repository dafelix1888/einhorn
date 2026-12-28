# UNICORN-504: Die Route beginnt auf der Straße vor der Haustür (28.12.2026)

- **Ursache:** Der Planer hängte Start, Ziel und verschobene Stationen an den nächsten Kartenpunkt. Eine gerade Straße hat nur an den Ecken Punkte. Wohnt man in der Mitte, war das Ende eines Gartenwegs bei den Nachbarn näher, und die Linie lief quer über Grundstücke (Planer, Schatzkarte und Wegkarten zeigen dieselbe Route).
- **Jetzt:** `naechsteStelle` in `app/planer-kern.js` sucht die nächste Stelle auf dem Weg, `aufWeg` teilt dort die Kante. Weniger als 5 m neben einer Ecke gilt die Ecke. `ganzMachen` nimmt die Teilungen zurück: Die `ids` aus `routeDurch` gelten nur bis zum nächsten Aufruf.
- **Nur für den Start** (`haustuer:true`): Die Straße aus der Adresse gewinnt, solange sie höchstens 40 m weiter weg ist als ein anderer Weg. Kurze Stichwege ohne Namen (bis 60 m, Sackgasse) zählen 60 m weiter weg.
- **Ziel:** Die Route geht bis zur Bank, nicht nur bis zur nächsten Ecke.
- **Gespeicherte Routen:** Beim Öffnen des Planers legt `anfangRichten` die Route neu durch dieselben Stationen, wenn ihr Anfang mehr als 25 m daneben liegt. Der Schnellstart steht dann wieder bei „Ausdrucken“. Gespielte Touren bleiben, wie sie sind.
- **Test:** `tests/start-am-weg.test.cjs` (erfundene Gegend), auf dem alten Stand rot.
