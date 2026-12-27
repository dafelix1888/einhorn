// Professorin Knochenfeld, gemalt und sprechend (UNICORN-479). Baukasten: app/figur-gemalt.js, Bilder gerechnet mit tools/figur-mund/offen.py (siehe docs/stand/UNICORN-479.md).
import { figur } from '../../../figur-gemalt.js';
const ort = (d) => new URL(d, import.meta.url).href;
figur({
  bild: ort('knochenfeld.webp'),
  mund: { datei: ort('knochenfeld-mund.webp'), box: [282, 275, 347, 342], stufen: 7, lacht: true },
  lider: { datei: ort('knochenfeld-lider.webp'), box: [254, 203, 375, 251] }
});
