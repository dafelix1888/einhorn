// Kleines Stimmen-Paket je Thema für „Station 1 testen“ (UNICORN-512): nur die Sätze, die dabei zu hören sind, gut 300 KB statt 2,5 bis 4 MB.
// Bei schwachem Netz spricht damit gleich die Figur, nicht die Computerstimme. Die Aufnahmen kommen aus <thema>-basis.json, es kostet nichts.
//   stimmen/pakete/<thema>-start.json   gelesen von app/spiel.html (clipsVomServer, ?test=1)
// Läuft von selbst am Ende von erzeugen.mjs und aufteilen.mjs. Von Hand: node stimmen/start-paket.mjs [thema]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const ORDNER = new URL('./pakete/', import.meta.url);

// Ausprobiert wird ohne Material (testParty in app/tour-laden.js): Gibt es einen Satz eigens dafür („.digital“), gilt der.
export function startPaket(thema) {
  const alle = JSON.parse(readFileSync(new URL(thema + '-basis.json', ORDNER), 'utf8'));
  const clips = {};
  for (const k of ['start', 's0.a', 's0.b']) {
    const da = [k + '.digital', k].find((x) => alle.clips[x]);
    if (da) clips[da] = alle.clips[da];
  }
  const text = JSON.stringify({ version: alle.version, rate: alle.rate, clips });
  writeFileSync(new URL(thema + '-start.json', ORDNER), text);
  console.log(`${thema}-start.json: ${Object.keys(clips).join(', ')}, ${Math.round(text.length / 1024)} KB`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const eins = process.argv[2];
  const themen = eins ? [eins] : readdirSync(ORDNER).filter((n) => n.endsWith('-basis.json')).map((n) => n.replace('-basis.json', ''));
  themen.forEach(startPaket);
}
