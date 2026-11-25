// Actions-Minuten (UNICORN-213): Der Zähl-Ablauf läuft täglich, ist von Hand startbar, schreibt nie nach main
// und rechnet Jobs auf volle Minuten aufgerundet. Ohne Netz: prüft nur Dateien und die Rechnung.
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const wf=fs.readFileSync(path.join(R,'.github/workflows/actions-minuten.yml'),'utf8');
ok(/schedule:\s*\n\s*- cron:/.test(wf), 'Läuft täglich');
ok(/workflow_dispatch:/.test(wf), 'Von Hand startbar');
ok(/push -q origin messung/.test(wf) && !/origin main|branch main|:main\b/.test(wf), 'Schreibt nur in den Branch „messung“, nie nach main');
ok(!/on:\s*\n\s*push/.test(wf), 'Startet nicht bei Push');
ok(/\$\{\{ github\.repository \}\}/.test(wf) && !/dafelix1888|einhorn\b/.test(wf.replace(/^#.*$/mg,'')), 'Kein fester Repo-Name, läuft unverändert in anderen Repos');

const js=fs.readFileSync(path.join(R,'tools/actions-minuten.cjs'),'utf8');
ok(/Math\.ceil\(ms\/60000\)/.test(js), 'Jobs auf volle Minuten aufgerundet');
ok(/created=\$\{t\}/.test(js), 'Tag für Tag abgefragt (GitHub liefert je Abfrage höchstens 1.000 Läufe)');
ok(/GITHUB_REPOSITORY/.test(js), 'Repo aus dem Kontext');

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
