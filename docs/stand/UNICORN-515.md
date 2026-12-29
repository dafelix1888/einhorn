# UNICORN-515: Trailer-Stimmen klingen nicht mehr beschleunigt (29.12.2026)

Felix: „das einzige ist jetzt noch die stimme, die etwas zu künstlich beschleunigt wirkt … die dauer und das was erzählt wird ist genau richtig“.

- **Ursache:** In Fassung 4 (UNICORN-507) waren die Aufnahmen beim Schneiden beschleunigt, im Schnitt um 9 bis 14 %, einzelne Sätze bis 28 %. Das Tempo sprang von Satz zu Satz, und zwischen den Sätzen lag nirgends Luft.
- **Neu aufgenommen:** gleiche Stimmen, gleicher Wortlaut, je Trailer eine durchgehende Aufnahme, von sich aus flott gesprochen. Hilft: Regie „speaking very quickly, words flowing together“ und wenige Ausrufezeichen, denn bei jedem dehnt die Stimme die letzte Silbe.
- **Schnitt (`ton.py plan`):** ein einziges Tempo je Trailer, höchstens ×1,05. Die Pausen der Aufnahme bleiben, an neuen Tafeln wird zuletzt gespart. Was ohne Pause gesprochen ist, bleibt ein Stück. Tafeln und „zack!“ liegen auf dem Schlag, der Rest im Raster von 1/8 Schlag.
- **Gleiche Länge:** 29,9 Sekunden, Ritter 29,0. Der Platz für die Pausen kommt aus dem Nachklang am Ende (`nachklang` im Drehbuch, 0,5 bis 0,8 statt 1,35 Sekunden) und aus minimal ruhigerer Musik (×1,02 bis ×1,03 statt ×1,05).
- **Test `trailer`:** fällt durch, wenn ein Trailer mehrere Tempi hat, schneller als ×1,05 ist oder zwischen den Tafeln keine Luft lässt.
- **Falle:** Passt ein neuer Text nicht, bricht `plan` ab. Dann flotter aufnehmen oder Text kürzen, nie im Schnitt beschleunigen.
- Die alten Aufnahmen `stimmen/trailer/fassung4/*-fragen.mp3` werden nicht mehr benutzt.
- **Kosten:** rund 2.900 Punkte bei ElevenLabs (sieben Aufnahmen; je zwei für Piraten, Einhorn und Ritter, weil der erste Durchgang zu lang war).
