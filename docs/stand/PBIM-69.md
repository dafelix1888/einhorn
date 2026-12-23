# PBIM-69: Piraten, Übergangsstimme für Kringels Namens-Sätze

23. Dezember 2026, Lauf 19:24-e779db

- Der Besitzer hat Kringels ElevenLabs-Stimme abgeschaltet. Fertige Aufnahmen spielen weiter. Neue Namens-Sätze wären gescheitert: Eltern sehen dann eine Meldung, die Tour läuft ohne diese Sätze.
- `app/themen/piraten/tour.json` → `namenSaetze.stimme` nutzt die gleichnamige Stimme. In `stimmen/rollen-piraten.json` steht sie als `ersatz`; `voice_id` bleibt, sonst gelten alle Aufnahmen als neu und würden bezahlt neu erzeugt.
- Die neue Stimme wählt Felix in UNICORN-382. Dann `voice_id` ändern, `ersatz` löschen, neu aufnehmen.
- `tests/namen-thema.test.cjs` prüft, dass Namens-Sätze und `ersatz` zusammenpassen.
