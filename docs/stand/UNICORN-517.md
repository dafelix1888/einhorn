# UNICORN-517: Trailer mit menschlicheren Stimmen und ohne hohles Hallen (29.12.2026)

Felix: „etwas bessere stimmen, die nicht so wie computergenerierte stimmen wirken … die länge der trailer darf sich aber nicht verändern … des weiteren hört man bei den stimmen so ein hohles hallen im hintergrund“.

- **Ursache Hall:** der Zeitraffer im Schnitt (`rubberband` in `ton.py`, ×1,02 bis ×1,05). Er verwischt die Stimme, in der Fachliteratur heißt das „phasiness“ und wird als Hall und fehlende Nähe beschrieben. Gemessen am Verhältnis von Sprachrhythmus zu Nachklang (höher = trockener), alle bei ×1,05: Dino 18,1 vor und 10,1 nach dem Zeitraffer, Einhorn 11,0 und 6,9, Ritter 8,3 und 6,4, Piraten 6,8 und 6,0.
- **Schnitt:** gar kein Zeitraffer mehr, `tempo` ist überall 1. Der Verdichter arbeitet nur noch halb so stark, sonst hebt er den Ausklang der Sätze an. `plan` lässt die Figur zuerst zwischen den Tafeln Luft holen (Summe je Trailer 0,6 bis 1,0 Sekunden), den Rest teilen sich die übrigen Pausen. Damit ist die Stimme nach dem Schnitt so trocken wie die Aufnahme (Piraten 7,0 und 7,1, Dino 8,8 und 8,9). Die Zahl taugt nur für dieselbe Stimme, nicht zum Vergleich zweier Stimmen.
- **Stimmen (alle ElevenLabs, eleven_v4):** Funkel spricht jetzt Livia, Kringel Frederick, Professorin Knochenfeld Elinor. Dodo behält Mortimer, dort war kein neuer Kandidat stabil besser. Gesucht unter rund 200 deutschen Stimmen, 29 kostenlose Hörproben gemessen, 19 Stimmen mit dem echten Text aufgenommen (die vier bisherigen und 15 neue).
- **Regie:** ruhiger und mit Gefühl („happy, warm, natural“, „lively“) statt „bubbling over with energy, words flowing together“. Auch das zählt: Mortimer mit alter Regie lag im Blindhören auf Platz 4 und 5 von 5, mit neuer davor.
- **Gleich geblieben:** Wortlaut, Länge (29,9 Sekunden, Ritter 29,0), Bilder, Musik, Geräusche.
- **Nur im Trailer:** In der App sprechen Funkel, Kringel und die Professorin weiter mit Emilia, Rufus und Lisa.
- **Neu aufnehmen, was hilft:** Der gesprochene Text darf ohne Pausen höchstens rund 27 Sekunden dauern (Ritter 26). „[speaking very quickly] [happy, warm, natural]“ und die Tempo-Marke noch zweimal im Text bringt das, ohne gehetzt zu klingen.
- **Falle:** Die Wortzeiten von ElevenLabs lagen bei „losgehen“ und „Material?“ bis zu 0,7 Sekunden daneben. Kanten an den Stillen im Pegel setzen, nie an den Wortzeiten.
- **Blindhören:** Ein Modell mit Gehör hat die Aufnahmen ohne Namen verglichen, jede Gruppe in zwei Reihenfolgen. Eine absichtlich verhallte Probe landete beide Male hinten. Die Noten schwanken um zwei Punkte und bevorzugen die erste Aufnahme, sie taugen nur im Schnitt.
- **Test `trailer`:** fällt durch, wenn eine Phrase ein anderes Tempo als 1 hat oder `ton.py` die Stimme wieder dehnt oder staucht.
- **Randfälle:** Satz zu lang für den Platz (`plan` bricht ab), Zeitraffer kommt zurück, keine Luft zwischen den Tafeln, „Pfff“ mit zwei Pustern, Szene länger als 4,5 Sekunden (`tests/trailer.test.cjs`)
