# UNICORN-514: Hörprobe mit „Emma“ für Piraten, Dino und Ritter

Stand 29.12.2026, gebaut im Chat mit Felix („ja“), Folge von UNICORN-511.

- **Drei Aufnahmen:** Käpt’n Kringel, Professorin Knochenfeld und Drache Dodo sagen die drei Namens-Sätze mit „Emma“ (`app/themen/<thema>/namen-beispiel.mp3` und `.json`). Damit steht „▶ Hörprobe mit „Emma““ wieder bei allen vier Schatzsuchen (`namenSaetze.beispiel` in `tour.json`).
- **Dieselbe Stimme wie später:** `stimmen/beispiel.mjs` nimmt Stimme, Modell und Einstellungen aus `namenSaetze`, wie die Function `namen` beim eigenen Namen. Die Einhorn-Aufnahme ist dieselbe geblieben, die Fassung hat sich nicht geändert.
- **Gleich laut:** Alle vier Hörproben liegen bei −20 LUFS (`--pegel` gleicht nur an, kostet nichts). Kringel kam 9 dB lauter aus der Aufnahme als Funkel; Funkels Aufnahme ist jetzt knapp 4 dB lauter, sonst unverändert.
- **Ablauf „Stimmen erzeugen“:** macht die Hörprobe jetzt für das gewählte Thema mit, sichert sie und checkt sie ein. Kosten entstehen nur, wenn `beispiel` eingetragen ist und sich Text oder Stimme geändert haben. Ein Push auf main startet weiter nur das Einhorn.
- **Neue Schatzsuche (z. B. Detektiv):** `"beispiel": true` unter `namenSaetze` eintragen, pushen, „Stimmen erzeugen“ mit dem Thema auf dem Branch starten. Der Test hält fest, dass jede freigeschaltete Schatzsuche eine Hörprobe hat.
- **Geprüft:** Jedes Wort mitgeschrieben und mit dem Text verglichen, Anfang und Ende nicht abgeschnitten. Zusammen rund 1.000 Punkte ElevenLabs, davon gut ein Drittel fürs Mitschreiben.
- **Randfälle:** Thema ohne Eintrag, falscher oder leerer Name, fehlender Schlüssel, ffmpeg fehlt (die bezahlte Aufnahme bleibt), zweiter Lauf, Text oder Stimme später geändert, kein Netz, langer Name (`tests/hoerprobe-emma.test.cjs`, `tests/stimmen-thema.test.cjs`)
