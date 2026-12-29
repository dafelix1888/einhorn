# UNICORN-510: Randfälle gehören zu jeder Änderung

Stand 29.12.2026, gebaut im Chat mit Felix („Erkenntnisse so ablegen, dass wir die Fehler nicht wieder einbauen und immer an Tests denken“).

- **Liste:** `docs/randfaelle.md` mit elf Fragen, je mit Test und, wo es einen gab, dem echten Fehler. Dazu der Ablauf (nachstellen, Test rot, Korrektur, grün) und Fallen beim Testen.
- **Prüfung:** `tests/randfaelle.test.cjs` läuft im Grundcheck (`tests/auswahl.cjs`) an jedem PR. Eine neue Datei in `docs/stand/` ohne Zeile „Randfälle“ macht den PR rot, ein genannter Test muss im Repo liegen. Die 93 Dateien von vorher sind ausgenommen (`ALT`), auch UNICORN-507, dessen PR schon offen war.
- **Warum an dieser Stelle:** Alle 27 letzten Änderungen am Code hatten eine Datei in `docs/stand/`, also fragt die Prüfung dort. Sie sieht nur, dass jemand über Randfälle nachgedacht hat, nicht, ob der Test gut ist.
- **Wissen:** [KM-51](https://fepu.atlassian.net/browse/KM-51), verlinkt aus KM-2.
- **Randfälle:** Zeile fehlt, leer, ohne Test, „keine“ ohne Grund, Test gibt es nicht (`tests/randfaelle.test.cjs`)
