// Regieanweisungen für Funkel (UNICORN-386, Teil 3 von UNICORN-382): stimmen/regie-einhorn.json
// Ohne die Klammern muss jeder Text genau dem Satz im Spiel entsprechen. Höchstens zwei Anweisungen je Satz.
// Die Datei allein löst keine Aufnahme aus („0 Sätze neu“), solange erzeugen.mjs sie nicht liest (UNICORN-384).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const regie = JSON.parse(fs.readFileSync(path.join(wurzel, 'stimmen/regie-einhorn.json'), 'utf8'));
const liste = execFileSync('node', ['stimmen/erzeugen.mjs', '--liste'], { cwd: wurzel, encoding: 'utf8' });
const saetze = {};
for (const z of liste.split('\n')) {
  const m = z.match(/^(\S+)\s+funkel\s+(.*)$/);
  if (m) saetze[m[1]] = m[2].trim();
}
const ohne = (t) => t.replace(/\s*\[[^\]]+\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
const fehlt = Object.keys(saetze).filter((k) => !(k in regie));
ok(!fehlt.length, 'Jeder Satz von Funkel hat eine Regie (' + Object.keys(saetze).length + ' Sätze)' + (fehlt.length ? ': ' + fehlt.join(', ') : ''));
const fremd = Object.keys(regie).filter((k) => !(k in saetze));
ok(!fremd.length, 'Kein Eintrag ohne Satz von Funkel' + (fremd.length ? ': ' + fremd.join(', ') : ''));
const anders = Object.keys(regie).filter((k) => k in saetze && ohne(regie[k]) !== saetze[k].replace(/\s+/g, ' '));
ok(!anders.length, 'Ohne Klammern gleich dem Satz im Spiel' + (anders.length ? ': ' + anders.join(', ') : ''));
const viele = Object.keys(regie).filter((k) => (regie[k].match(/\[[^\]]+\]/g) || []).length > 2);
ok(!viele.length, 'Höchstens zwei Anweisungen je Satz' + (viele.length ? ': ' + viele.join(', ') : ''));
const deutsch = Object.keys(regie).filter((k) => (regie[k].match(/\[[^\]]+\]/g) || []).some((t) => /[äöüßÄÖÜ]/.test(t)));
ok(!deutsch.length, 'Anweisungen auf Englisch, damit sie nicht mitgesprochen werden' + (deutsch.length ? ': ' + deutsch.join(', ') : ''));
process.exit(fehler ? 1 : 0);
