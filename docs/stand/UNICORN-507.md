# UNICORN-507: Trailer schneller, mit Musik, animiert und auf den Takt geschnitten

Stand 28.12.2026, gebaut im Chat mit Felix („kannst du die trailer noch catchier, etwas schneller, mehr salesy, schneiden und aufnehmen? die sind aktuell etwas schläfrig“).

- **Vorher:** sechs Standtafeln mit langsamer Fahrt, 42 bis 43 Sekunden, keine Musik, jede Figur stellt sich zuerst vor.
- **Jetzt:** rund 30 Sekunden (Einhorn, Piraten, Dino 29,9 s, Ritter 29,0 s), 16 bis 17 Szenen. Die Figur ruft sofort („Hilfe!“, „Potz Kringel!“, „Donnerknochen!“, „Achtung, Feuer!“), danach Frage und Antwort: „Der Schatz? Mein Regenbogen!“, „Mit Tablet? Dann spreche ich!“, „Ohne Tablet? Dann lest ihr vor!“, „Material? Null Euro!“. Reihenfolge, Überschriften und Zahlen der sechs Tafeln bleiben (HPM-2 A10, UNICORN-491, UNICORN-496), die zwei Wege tragen die Zeichen aus UNICORN-506.
- **Aufnahmen:** dieselben Stimmen (Emilia, Rufus, Lisa, Mortimer), je Figur eine Aufnahme und eine kurze mit den drei Fragen. Dazu je Schatzsuche eine Musik und zwölf Geräusche. Alles in `stimmen/trailer/fassung4/`, der Wortlaut mit Regie im Drehbuch daneben.
- **Bauen:** `node stimmen/trailer.cjs <id>` (rund 70 Sekunden, kostet nichts). `--probe <ordner> 0.5` macht nur Bilder. Ablauf im Kopf der Datei:
  - `trailer-bau/aufnahme.cjs` nimmt Planer, Spiel und Karten aus der echten App auf, in der erfundenen Stadt aus `docs/posts/reel-1-4/stadt.cjs`. Stadtkarte und Schatzkarte liegen deckungsgleich, deshalb kann die eine vor den Augen zur anderen werden.
  - `trailer-bau/buehne.html` mit `szenen.js` und `bausteine.js` zeichnet jedes Bild zur Zeit t. `seek(t)` ist fest, gleiche Zeit gibt gleiches Bild.
  - `trailer-bau/ton.py` schneidet die Stimme auf den Takt, mischt Musik und Geräusche und misst nach.
- **Neu aufnehmen:** Text und Regie im Drehbuch ändern, Datei ablegen, „von“ und „bis“ jeder Phrase an die Pausen setzen, dann `python3 stimmen/trailer-bau/ton.py plan <id>`. Das legt die Tafeln und „zack!“ auf ganze Schläge und den Rest auf Viertel und verteilt die Pausen (ein Tempo je Trailer, höchstens ×1,05, UNICORN-515).
- **Falle:** Die Wortzeiten von ElevenLabs liegen 0,05 bis 0,3 Sekunden zu spät, am stärksten beim ersten Wort nach einer Pause. Wer danach schneidet, verliert Anlaute („…dresse eintippen“, „Tablet?“ statt „Mit Tablet?“). Kanten immer am Spektrogramm oder am Pegel prüfen.
- **Gegenhören:** Ein Modell, das hören und sehen kann (LLM-Knoten im ElevenLabs-Flow, rund 31 Punkte je Trailer), hat den fertigen Trailer mitgeschrieben und genau diese Anlaute vermisst. Lohnt sich nach jedem neuen Schnitt.
- **Grenzen im Bau:** nichts steht länger als 1,2 s still, höchstens drei Blitze je Sekunde (WCAG 2.3.1), Tonspitze unter −1 dB, höchstens 6 MB. Ist etwas darüber, landet das Video nicht in der App.
- **Tests:** `trailer` neu geschrieben (Drehbuch, Zahlen, Länge, Tempo, Messwerte und die Bühne im Browser: jeder Text aus den Daten, keiner ragt hinaus, nichts vom Einhorn bei den anderen). `steckbrief-kachel` und Startseite zeigen 0:30 und 0:29.
- **Fassung B** mit Druckmappe ist unverändert im alten, ruhigen Look (`stimmen/trailer-b.cjs`). Wenn verkauft wird (UNICORN-416), als Fassung 4 nachbauen.
- **Nicht dabei:** Wichtel (Saison vorbei, hat schon Musik und schnelle Schnitte).
- **Falle:** Marketer liefert `start/index.html` aus einer eigenen Kopie (MAR-198): Dort die neue Länge „Trailer 0:30“ und „0:29“ mitnehmen.
- **Falle:** Rechte an der Musik (ElevenLabs, Creator-Tarif): online und auch geschäftlich erlaubt, nicht für Film, TV und Radio. Für bezahlte Anzeigen vorher die Bedingungen lesen, dazu gibt es widersprüchliche Angaben.
