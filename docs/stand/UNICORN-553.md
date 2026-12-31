# UNICORN-553: Stationsnamen: „an der Straße des Friedens“ statt „am Straße des Friedens“

Stand 31.12.2026, gebaut im Chat mit Felix. Schließt an UNICORN-531 an.

- **Vorher:** `PlanerKern.praeposition` sah nur auf das Ende des Namens. Stand das Grundwort vorn, kam das falsche Geschlecht heraus: „Ecke am Straße des Friedens“, „am Allee der Kosmonauten“, „am Planstraße A“, „am Ringstraße Nord“. Dazu fehlten weibliche Grundwörter („am Obermühle“, „am Sternschanze“, „am Dorfstr.“), Namen in der Mehrzahl („am Wallanlagen“) und Namen mit „Zu“ („am Zu den Eichen“).
- **Jetzt (`grundwort` in `app/planer-kern.js`):** Zuerst wird das Grundwort gesucht: das erste bekannte Wort vor „des“, „der“, „am“, „im“ und Ähnlichem oder vor einem Zusatz wie „A“, „Nord“, „2“. Erst dann entscheidet die Liste über „am“, „an der“, „an den“ oder „im“.
- **Listen ergänzt:** `WEIBLICH` (Mühle, Kuhle, Siedlung, Kolonie, Stadt, Schanze, Weide, Landwehr, „Str.“ und andere), neu `MEHRZAHL` („an den Wallanlagen“, „zu den Kolonnaden“), `EIGENER_ORT` um „Zu“, „Ob“, „Oberhalb“, „Unterhalb“, `EIGENSCHAFT` um weitere gebeugte Wörter.
- **Unverändert:** Alle Namen aus UNICORN-531. Gespeicherte Routen behalten ihren Namen, bis sie neu geplant werden.

**Randfälle:** 39 Namen mit „an“ und „zu“, darunter Grundwort vorn, Mehrzahl, Abkürzung „Str.“, Zusatz hinten, Namen, die schon ein Verhältniswort tragen; die Namen aus UNICORN-531 bleiben (tests/neuling.test.cjs)
