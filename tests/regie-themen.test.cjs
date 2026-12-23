// Regieanweisungen für Kringel, Knochenfeld und Dodo (UNICORN-387, Teil 4 von UNICORN-382): stimmen/regie-<thema>.json
// Ohne die Klammern muss jeder Text genau dem Satz im Spiel entsprechen. Sätze mit mehreren Stimmen: eine Liste, ein Text je Teil.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (d) => JSON.parse(fs.readFileSync(path.join(wurzel, d), 'utf8'));
const ohne = (t) => t.replace(/\[[^\]]+\] /g, '');
const tags = (t) => [].concat(t).join(' ').match(/\[[^\]]*\]/g) || [];
for (const [thema, figur] of [['piraten', 'kringel'], ['dino', 'knochenfeld'], ['ritter', 'dodo']]) {
  const regie = lies('stimmen/regie-' + thema + '.json');
  const teile = lies('stimmen/rollen-' + thema + '.json').teile || {};
  const liste = execFileSync('node', ['stimmen/erzeugen.mjs', '--thema', thema, '--liste'], { cwd: wurzel, encoding: 'utf8' });
  const saetze = {};
  for (const z of liste.split('\n')) { const m = z.match(/^(\S+)\s+(\S+)\s+(.*)$/); if (m && m[2] === figur) saetze[m[1]] = m[3]; }
  const pruefe = (text, l) => ok(!l.length, thema + ': ' + text + (l.length ? ': ' + l.join(', ') : ''));
  const alle = Object.keys(regie);
  ok(Object.keys(saetze).length > 20, thema + ': Sätze gelesen (' + Object.keys(saetze).length + ')');
  pruefe('jeder Satz hat eine Regie', Object.keys(saetze).filter((k) => !(k in regie)));
  pruefe('kein Eintrag ohne Satz', alle.filter((k) => !(k in saetze)));
  pruefe('ohne Klammern gleich dem Satz im Spiel', alle.filter((k) => teile[k]
    ? !Array.isArray(regie[k]) || JSON.stringify(regie[k].map(ohne)) !== JSON.stringify(teile[k].map((t) => t.text))
    : typeof regie[k] !== 'string' || ohne(regie[k]) !== saetze[k]));
  pruefe('ein oder zwei Anweisungen je Satz', alle.filter((k) => tags(regie[k]).length < 1 || tags(regie[k]).length > 2));
  pruefe('Anweisungen englisch und ohne Bindestrich', alle.filter((k) => tags(regie[k]).some((t) => !/^\[[a-z ]+\]$/.test(t))));
  // Gleicher Satz, gleiche Regie: sonst würde er zweimal aufgenommen und zweimal bezahlt.
  const nach = {};
  pruefe('gleicher Satz hat überall dieselbe Regie', alle.filter((k) => { const s = saetze[k]; if (teile[k]) return false; if (nach[s] && nach[s] !== regie[k]) return true; nach[s] = regie[k]; return false; }));
}
process.exit(fehler ? 1 : 0);
