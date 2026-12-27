// Dodo spricht mit Mortimer (UNICORN-392, Teil 9 von UNICORN-382): eleven_v4 mit Regie. Rupert behält seine Stimme (Wahl in UNICORN-388).
// Namens-Sätze und Ortsansagen der Ritter-Schatzsuche nehmen dieselbe Stimme und dasselbe Modell.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
const MORTIMER = 'oxnbzdXqVokeUrUyaExS';
const rollen = lies('stimmen/rollen-ritter.json');
const f = rollen.figuren.dodo;
ok(f.voice_id === MORTIMER && f.modell === 'eleven_v4' && f.regie === true, 'Dodo: Mortimer, eleven_v4, Regie an');
ok(rollen.figuren.rupert.voice_id === '89gcX1AeMGgcsN8ypHLu' && !rollen.figuren.rupert.regie, 'Rupert: heutige Stimme bleibt');
const ns = lies('app/themen/ritter/tour.json').namenSaetze;
ok(ns.stimme === f.voice_id && ns.modell === f.modell && JSON.stringify(ns.einstellungen) === JSON.stringify(f.einstellungen),
  'Namens-Sätze und Ortsansagen: gleiche Stimme, gleiches Modell, gleiche Einstellungen wie Dodo');
const neu = execFileSync('node', ['stimmen/erzeugen.mjs', '--thema', 'ritter', '--neu'], { cwd: wurzel, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
const zeilen = neu.split('\n').filter((z) => /^neu:/.test(z));
const fremd = zeilen.filter((z) => !/^neu:\s+\S+\s+(\S+\+)?dodo(\+\S+)?\s/.test(z));
ok(!fremd.length, 'Neu aufzunehmen sind nur Sätze mit Dodo (' + zeilen.length + ')' + (fremd.length ? ': ' + fremd.join(' | ') : ''));
process.exit(fehler ? 1 : 0);
