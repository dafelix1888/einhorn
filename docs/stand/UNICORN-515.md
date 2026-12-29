# UNICORN-515: Trailer-Stimmen klingen nicht mehr beschleunigt (29.12.2026)

**Überholt in Teilen (UNICORN-517):** kein Zeitraffer mehr, auch nicht ×1,05, und neue Stimmen.

Felix: „das einzige ist jetzt noch die stimme, die etwas zu künstlich beschleunigt wirkt … die dauer und das was erzählt wird ist genau richtig“.

- **Ursache:** In Fassung 4 (UNICORN-507) waren die Aufnahmen beim Schneiden beschleunigt, im Schnitt um 9 bis 14 %, einzelne Sätze bis 28 %. Das Tempo sprang von Satz zu Satz, und zwischen den Sätzen lag nirgends Luft.
- **Neu aufgenommen:** gleiche Stimmen, gleicher Wortlaut, je Trailer eine durchgehende Aufnahme, von sich aus flott gesprochen. Hilft: Regie „speaking very quickly, words flowing together“ und wenige Ausrufezeichen, denn bei jedem dehnt die Stimme die letzte Silbe.
- **Schnitt (`ton.py plan`):** ein einziges Tempo je Trailer, höchstens ×1,05 (Einhorn ×1,02). Die Pausen bleiben dort, wo die Stimme sie gemacht hat; wird der Platz knapp, werden alle gleichmäßig kürzer. Was ohne Pause gesprochen ist, bleibt ein Stück. Tafeln und „zack!“ liegen auf dem Schlag, der Rest im Raster von 1/8 Schlag.
- **Gleiche Länge:** 29,9 Sekunden, Ritter 29,0. Der Platz für die Pausen kommt aus dem Nachklang am Ende (`nachklang` im Drehbuch, rund 0,5 statt 1,35 Sekunden) und aus minimal ruhigerer Musik (×1,02 statt ×1,05).
- **Grenze:** Der Text braucht flott gesprochen rund 27 Sekunden. Mehr Luft gibt es nur mit weniger Text oder mehr Länge. Am engsten ist Ritter (längster Text, kürzester Trailer).
- **Test `trailer`:** fällt durch, wenn ein Trailer mehrere Tempi hat, schneller als ×1,05 ist oder zwischen den Tafeln keine Luft lässt.
- **Falle:** Passt ein neuer Text nicht, bricht `plan` ab. Dann flotter aufnehmen oder Text kürzen, nie im Schnitt beschleunigen.
- Die alten Aufnahmen `stimmen/trailer/fassung4/*-fragen.mp3` werden nicht mehr benutzt.
- **Gegenhören:** Ein Modell mit Gehör schreibt jeden Trailer Wort für Wort richtig mit. Seine Note fürs Tempo schwankt bei fast gleicher Tonspur um zwei Punkte, sie taugt nur im Schnitt (alt 3,7, neu 5,0 von 10). Verlässlich sind Tempo und Pausen aus dem Drehbuch.
- **Randfälle:** Satz zu lang für den Platz, mehrere Tempi, keine Luft zwischen den Tafeln, Szene länger als 4,5 Sekunden, Text ragt aus dem Bild (`tests/trailer.test.cjs`)
- **Kosten:** rund 3.700 Punkte bei ElevenLabs laut Zähler des Kontos (74.152 auf 77.851 von 136.654): sieben Aufnahmen, je zwei für Piraten, Einhorn und Ritter, weil der erste Durchgang zu lang war, dazu elfmal Gegenhören.
