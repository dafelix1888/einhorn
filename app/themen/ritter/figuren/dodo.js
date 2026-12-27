// Dodo, gemalt und sprechend (UNICORN-479). Baukasten: app/figur-gemalt.js, Bilder gerechnet mit tools/figur-mund/offen.py (siehe docs/stand/UNICORN-479.md).
import { figur } from '../../../figur-gemalt.js';
const ort = (d) => new URL(d, import.meta.url).href;
figur({
  bild: ort('dodo.webp'),
  mund: { datei: ort('dodo-mund.webp'), box: [102, 148, 176, 222], stufen: 7 },
  lider: { datei: ort('dodo-lider.webp'), box: [159, 72, 254, 123] }
});
