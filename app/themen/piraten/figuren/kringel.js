// Käpt’n Kringel, gemalt und sprechend (UNICORN-479). Baukasten: app/figur-gemalt.js, Bilder gerechnet mit tools/figur-mund/offen.py (siehe docs/stand/UNICORN-479.md).
import { figur } from '../../../figur-gemalt.js';
const ort = (d) => new URL(d, import.meta.url).href;
figur({
  bild: ort('kringel.webp'),
  mund: { datei: ort('kringel-mund.webp'), box: [253, 312, 346, 395], stufen: 7, lacht: true, ruhe: 2 },
  lider: { datei: ort('kringel-lider.webp'), box: [212, 193, 384, 256] }
});
