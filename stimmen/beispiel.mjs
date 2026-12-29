// Hörprobe „… kennt Emma“ (UNICORN-54, für jede Schatzsuche seit UNICORN-514): Die Figur sagt die drei Namens-Sätze einmal mit einem Beispielnamen.
// Eltern hören damit vor dem Einsprechen, wie es klingt. Stimme, Modell und Einstellungen sind die der Namens-Sätze („namenSaetze“ in tour.json):
// Genau so klingt später der eigene Name. Erzeugt nur, wenn Text oder Stimme sich geändert haben (Fassung steht in namen-beispiel.json),
// sonst kostet der Lauf nichts. Und nur, wo „beispiel“: true unter „namenSaetze“ steht; danach richtet sich auch der Knopf in der App.
//
//   ELEVENLABS_API_KEY=… node stimmen/beispiel.mjs [--thema piraten]     (ohne Angabe Einhorn)
//   node stimmen/beispiel.mjs --thema piraten --neu     (nur zeigen, ob neu erzeugt würde, kostet nichts)
//   node stimmen/beispiel.mjs --thema piraten --pegel   (nur die Lautstärke der vorhandenen Aufnahme angleichen, kostet nichts)
// Am einfachsten: Ablauf „Stimmen erzeugen“ von Hand starten, Feld „thema“, auf dem Branch des Pull Requests.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const WURZEL = new URL('..', import.meta.url).pathname;
const NAME = 'Emma';                       // muss zu BEISPIEL in app/namen.js passen
const wo = process.argv.indexOf('--thema');
const THEMA = wo > 0 ? process.argv[wo + 1] || '' : 'einhorn';
if (!/^[a-z0-9-]+$/.test(THEMA)) { console.error('Fehler: --thema braucht einen Namen, z. B. --thema piraten'); process.exit(1); }
const ORDNER = `app/themen/${THEMA}/`, ZIEL = WURZEL + ORDNER + 'namen-beispiel.mp3', STAND = WURZEL + ORDNER + 'namen-beispiel.json';
if (!existsSync(WURZEL + ORDNER + 'tour.json')) { console.error(`Fehler: ${ORDNER}tour.json fehlt.`); process.exit(1); }

// Alle Hörproben gleich laut (UNICORN-514): Käpt’n Kringel kam 9 dB lauter aus der Aufnahme als Funkel. Spitzen bleiben unter −1 dB.
const PEGEL = -20;                         // LUFS, geprüft in tests/hoerprobe-emma.test.cjs
function lautheit() {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', ZIEL, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /"input_i" : "(-?[\d.]+)"/.exec(r.stderr || ''); return m ? Number(m[1]) : null;
}
function angleichen() {
  const ist = lautheit();
  if (ist === null) { console.log('Achtung: Lautstärke nicht angeglichen, ffmpeg fehlt oder scheitert.'); return; }
  if (Math.abs(ist - PEGEL) < 1) { console.log(`${THEMA}: Lautstärke passt (${ist} LUFS).`); return; }
  const kette = `volume=${(PEGEL - ist).toFixed(2)}dB,alimiter=limit=0.84:attack=3:release=60:level=false`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', ZIEL, '-af', kette, '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-f', 'mp3', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 1000) { console.log('Achtung: Lautstärke nicht angeglichen: ' + String(r.error || r.stderr || '').slice(0, 300)); return; }
  writeFileSync(ZIEL, r.stdout); console.log(`${THEMA}: Lautstärke ${ist} → ${lautheit()} LUFS.`);
}

const ns = JSON.parse(readFileSync(WURZEL + ORDNER + 'tour.json', 'utf8')).namenSaetze;
if (!ns || !ns.beispiel) { console.log(`${THEMA}: keine Hörprobe eingetragen („beispiel“ unter „namenSaetze“), nichts zu tun.`); process.exit(0); }
if (!ns.stimme || !ns.modell) { console.error(`Fehler: ${THEMA}: „stimme“ und „modell“ unter „namenSaetze“ fehlen.`); process.exit(1); }
if (process.argv.includes('--pegel')) { if (existsSync(ZIEL)) angleichen(); else console.log(`${THEMA}: noch keine Aufnahme.`); process.exit(0); }
const satz = (id) => ns.stellen.find((s) => s.id === id).varianten[0].split('{name}').join(NAME);
// Begrüßung, Geburtstagsgruß mit Alter, Abschied: so wie in der Tour, nur kürzer hintereinander
const text = [satz('gruss'), satz('schatz'), ns.alter.varianten[0].split('{alter}').join('Fünf'), satz('abschied')].join(' ');
const fassung = createHash('sha256').update(JSON.stringify([text, ns.stimme, ns.einstellungen, ns.modell])).digest('hex').slice(0, 16);

const alt = existsSync(STAND) ? JSON.parse(readFileSync(STAND, 'utf8')) : {};
if (alt.fassung === fassung && existsSync(ZIEL)) { console.log(`${THEMA}: Hörprobe aktuell, nichts zu tun.`); process.exit(0); }
console.log(`${THEMA}: Hörprobe neu (${text.length} Zeichen): ${text}`);
if (process.argv.includes('--neu')) process.exit(0);

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) { console.error('ELEVENLABS_API_KEY fehlt.'); process.exit(1); }
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ns.stimme}?output_format=mp3_44100_128`, {
  method: 'POST',
  headers: { 'xi-api-key': apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
  body: JSON.stringify({ text, model_id: ns.modell, voice_settings: ns.einstellungen || undefined }),
});
if (!r.ok) { console.error(`ElevenLabs lehnt ab: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`); process.exit(1); }
writeFileSync(ZIEL, Buffer.from(await r.arrayBuffer()));   // erst ablegen (die Aufnahme ist bezahlt), dann angleichen
writeFileSync(STAND, JSON.stringify({ fassung, name: NAME, text }, null, 1) + '\n');
angleichen();
console.log(`Hörprobe erzeugt: ${ORDNER}namen-beispiel.mp3`);
