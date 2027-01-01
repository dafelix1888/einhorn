# UNICORN-93: Preise und Lieferbarkeit monatlich prüfen

## Januar 2027

- Felix hat die Prüfliste Dezember 2026 am 1. Dezember mit „Passt“ beantwortet: keine Abweichung bei Nr. 1 bis 21.
- Geändert: `preisStand` in `app/themen/einhorn/tour.json` von 2026-11-04 auf 2026-12-01; `preisStand` in `app/themen/wichtel/material.json` neu mit 2026-12-01. Sonst nichts (Preise, Texte, Links, Artikelnummern bleiben).
- Sichtbar: „Amazon-Preise vom 1.12.2026“ in der Übersicht und in der Party beim Einhorn; Prüfliste zeigt beim Wichtel jetzt „Stand 2026-12-01“.
- Offen: Nr. 13 (Bommel) und Nr. 14 (Papier 160 g) haben weiter keinen gewählten Artikel; Frage steht in der Prüfliste Januar 2027.

**Randfälle:** Datum im erlaubten Format (JJJJ-MM-TT), Fingerabdruck unverändert (`tests/preis-pruefung.test.cjs`), kein Test hängt am alten Datum, material.json bleibt gültiges JSON, Datumsanzeige `new Date('2026-12-01')` ergibt 1.12.2026.
