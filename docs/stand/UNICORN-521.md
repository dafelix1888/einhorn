# UNICORN-521: Erklärvideos mit den Stimmen der Trailer (29.12.2026)

Felix, auf die Frage, ob die neuen Stimmen aus UNICORN-517 auch in die Erklärvideos sollen: „Erklärvideos umstellen“. Eltern sehen das Erklärvideo kurz nach dem Trailer, dort soll dieselbe Figur gleich klingen.

- **Neu aufgenommen:** Schnellstart und ganze Party für Einhorn (Livia), Piraten (Frederick) und Dino (Elinor), gleicher Wortlaut. „Ganz digital“ nutzt wie bisher die Party-Aufnahme. Der Ritter bleibt, Mortimer spricht dort schon.
- **Länge:** richtet sich nach der Stimme, die Pausen sind fast genau die der Aufnahme. Dadurch bis zu drei Sekunden kürzer, die Sekunden im Katalog (`app/themen/index.json`, Feld `erklaer`) sind angepasst.
- **`ton.py plan`:** Die Grenze von 4,5 Sekunden für „Mit Tablet“ gilt nur noch im Trailer. Im Erklärvideo besteht der Teil aus mehreren Szenen, dort hätte sie einen ruhig gesprochenen Satz abgelehnt.
- **Regie:** „[lively] [talking quickly and naturally, like chatting with friends]“. „speaking very quickly“ war fürs Erklären zu schnell.
- **In der App** sprechen Funkel, Kringel und die Professorin weiter mit Emilia, Rufus und Lisa.

**Randfälle:** Länge im Katalog stimmt nicht, Wortlaut weicht ab, „Ganz digital“ sagt etwas von Packliste oder Vorausgeher (tests/erklaer.test.cjs)
