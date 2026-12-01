// Actions-Minuten sparen (UNICORN-224, ADR-30): Tests laufen nur am Pull Request (und von Hand), ein neuer Push
// bricht den alten Lauf ab, Chromium kommt aus dem Zwischenspeicher. Ohne Netz: prüft nur die Dateien.
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const ohneKommentar=s=>s.replace(/^\s*#.*$/mg,'');

const tests=ohneKommentar(fs.readFileSync(path.join(R,'.github/workflows/tests.yml'),'utf8'));
ok(/^\s*pull_request:/m.test(tests), 'Tests laufen an jedem Pull Request');
ok(/workflow_dispatch:/.test(tests), 'Tests sind von Hand startbar');
ok(!/^\s*push:/m.test(tests), 'Kein doppelter Lauf bei Push auf main');
ok(/concurrency:\s*\n\s*group:\s*tests-\$\{\{ github\.event\.pull_request\.number/.test(tests), 'Ein Lauf je Pull Request');
ok(/cancel-in-progress:\s*\$\{\{ github\.event_name == 'pull_request' \}\}/.test(tests), 'Neuer Push bricht den alten Lauf ab');
ok(/actions\/cache@v4[\s\S]*ms-playwright/.test(tests), 'Chromium wird zwischengespeichert');
ok(/cache-hit/.test(tests) && /npx playwright install chromium/.test(tests), 'Chromium wird nur ohne Zwischenspeicher geladen');
ok(/run: node tests\/alle\.cjs/.test(tests), 'Die Tests laufen weiter über tests/alle.cjs');
// Sparhebel 6 und 7 (UNICORN-224, 30.11.): betroffene Tests wählen, auf Teile verteilen, nachts die volle Reihe.
ok(/node tests\/auswahl\.cjs \/tmp\/dateien\.json/.test(tests) && /pulls\/\$PR\/files/.test(tests), 'Pull Request: Tests nach geänderten Dateien wählen');
ok(/matrix:\s*\n\s*teil: \$\{\{ fromJSON\(needs\.auswahl\.outputs\.teile\) \}\}/.test(tests), 'Tests laufen in parallelen Teilen');
ok(/TEIL: \$\{\{ matrix\.teil \}\}\/\$\{\{ strategy\.job-total \}\}/.test(tests), 'Jeder Teil kennt seine Nummer');
ok(/^\s{2}browser:\s*\n[\s\S]*needs: \[auswahl, teil\][\s\S]*if: always\(\)/m.test(tests), 'Prüfung „browser“ bleibt als Zusammenfassung (Regel „main schützen“)');
ok(/fail-fast: false/.test(tests), 'Ein roter Teil bricht die anderen nicht ab');
ok(/schedule:\s*\n\s*- cron:/.test(tests) && /--since='26 hours ago'/.test(tests), 'Nachts volle Reihe, nur bei neuen Commits');
ok(/contents: read/.test(tests) && /pull-requests: read/.test(tests), 'tests.yml liest nur');

// Die Prüfung nach dem Merge übernimmt die Generalprobe nach jeder Veröffentlichung.
const probe=fs.readFileSync(path.join(R,'.github/workflows/generalprobe.yml'),'utf8');
ok(/workflow_run:\s*\n\s*workflows:\s*\[Cloudflare\]/.test(probe), 'Generalprobe läuft nach jeder Veröffentlichung');
const cf=fs.readFileSync(path.join(R,'.github/workflows/cloudflare.yml'),'utf8');
ok(/push:\s*\n\s*branches:\s*\[main\]/.test(cf), 'Veröffentlichung startet weiter bei Push auf main');
// UNICORN-239: Nach dem Auto-Merge startet der Bot Cloudflare, das löst workflow_run nicht aus.
ok(/actions:\s*write/.test(cf), 'Cloudflare darf die Generalprobe starten');
ok(/triggering_actor == 'github-actions\[bot\]'[\s\S]*gh workflow run generalprobe\.yml/.test(cf), 'Cloudflare startet die Generalprobe nach dem Auto-Merge');
ok(cf.lastIndexOf('gh workflow run generalprobe.yml') > cf.lastIndexOf('Live-Prüfung'), 'Generalprobe erst nach der Live-Prüfung');

// Gemergt wird weiter nur nach grünen Tests: ein abgebrochener Lauf mergt nie.
const mergen=fs.readFileSync(path.join(R,'.github/workflows/mergen.yml'),'utf8');
ok(/conclusion == 'success'/.test(mergen), 'Abgebrochene Läufe mergen nicht');

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
