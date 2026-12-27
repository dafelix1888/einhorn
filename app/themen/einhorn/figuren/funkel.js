// Funkel, gemalt und sprechend (UNICORN-456). Baukasten: app/figur-gemalt.js, Bilder gerechnet mit tools/figur-mund/bau.py (siehe docs/stand/UNICORN-456.md).
import { figur } from '../../../figur-gemalt.js';
const ort = (d) => new URL(d, import.meta.url).href;
figur({
  bild: ort('funkel.webp'),
  mund: { datei: ort('funkel-mund.webp'), box: [130, 434, 297, 538], stufen: 7 },
  lider: { datei: ort('funkel-lider.webp'), box: [122, 225, 378, 368] }
});
