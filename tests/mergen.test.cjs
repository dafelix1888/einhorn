// Selbst-Merge abgesichert (UNICORN-160, IS-4, ADR-27): Gemergt wird nur in einem Ablauf, der immer in der Fassung
// von main läuft (workflow_run). Pull Requests, die geschützte Dateien ändern, bleiben für Felix liegen.
// Ohne Netz: prüft nur Dateien und die Liste der geschützten Pfade.
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const tests=fs.readFileSync(path.join(R,'.github/workflows/tests.yml'),'utf8');
const mergen=fs.readFileSync(path.join(R,'.github/workflows/mergen.yml'),'utf8');
const ohneKommentar=s=>s.replace(/^\s*#.*$/mg,'');

ok(!/contents:\s*write/.test(ohneKommentar(tests)), 'tests.yml hat keine Schreibrechte (läuft in der Fassung des Pull Requests)');
ok(!/pulls\/\$PR\/merge|\/merge"/.test(ohneKommentar(tests)), 'tests.yml mergt nicht selbst');
ok(/on:\s*\n\s*workflow_run:\s*\n\s*workflows:\s*\[Tests\]/.test(mergen), 'mergen.yml startet nach „Tests“ (workflow_run, Fassung von main)');
ok(!/^\s*pull_request(_target)?:/m.test(ohneKommentar(mergen)), 'mergen.yml läuft nie in der Fassung eines Pull Requests');
ok(/conclusion == 'success'/.test(mergen), 'Nur nach grünen Tests');
ok(/\$AUTOR" != "\$BESITZER"/.test(mergen) && /\$QUELLE" != "\$REPO"/.test(mergen), 'Nur vom Besitzer, nie aus einem Fork');
ok(/\$ENTWURF" != "false"/.test(mergen), 'Entwürfe bleiben liegen');
ok(/\$KOPF" != "\$SHA"/.test(mergen) && /-f sha="\$SHA"/.test(mergen), 'Nur genau der getestete Stand');
ok(!/\$\{\{[^}]*head_branch[^}]*\}\}/.test(mergen) && !/\$\{\{[^}]*\.title[^}]*\}\}/.test(mergen), 'Keine fremden Texte (Branch, Titel) direkt im Skript');
ok(/previous_filename/.test(mergen), 'Umbenennungen zählen mit dem alten Namen');
ok(/labels\[\]=felix/.test(mergen), 'Geschützte Änderung bekommt das Label „felix“');
ok(/gh workflow run cloudflare\.yml/.test(mergen), 'Veröffentlichung wird nach dem Merge angestoßen');

// Liste der geschützten Pfade aus mergen.yml ziehen und gegen Beispiele prüfen.
const m=mergen.match(/GESCHUETZT='([^']+)'/);
ok(!!m, 'Liste GESCHUETZT gefunden');
if(m){
  const re=new RegExp(m[1]);
  // ADR-31 (UNICORN-253): nur noch Abläufe und Test-Einstellungen geschützt
  const geschuetzt=['.github/workflows/tests.yml','.github/workflows/neu.yml','.github/CODEOWNERS',
    'tests/alle.cjs','tests/package.json','tests/package-lock.json','tests/playwright.config.cjs'];
  const frei=['server/supabase.sql','server/functions/pruef-anmeldung/index.ts','app/konto.js','app/wichtel-konto.js','app/datenschutz.html','app/impressum.html',
    'app/wichtel.html','app/index.html','app/sw.js','tests/wichtel-buch.test.cjs','STATUS.md','app/themen/wichtel/material.json',
    'app/konto.json','xapp/konto.js','docs/.github/x'];
  for(const p of geschuetzt) ok(re.test(p), 'geschützt: '+p);
  for(const p of frei) ok(!re.test(p), 'frei (mergt von selbst): '+p);
  // CODEOWNERS nennt dieselben Pfade
  const co=fs.readFileSync(path.join(R,'.github/CODEOWNERS'),'utf8');
  for(const p of ['/.github/','/tests/alle.cjs','/tests/package.json'])
    ok(co.includes(p+' ')||co.includes(p+'\t'), 'CODEOWNERS: '+p);
  for(const p of ['/server/','/app/konto.js','/app/datenschutz.html','/app/impressum.html'])
    ok(!co.includes(p+' ') && !co.includes(p+'\t'), 'CODEOWNERS ohne '+p+' (ADR-31)');
}

const such=fs.readFileSync(path.join(R,'.github/workflows/schluessel-suche.yml'),'utf8');
ok(/--redact/.test(such) && /fetch-depth: 0/.test(such), 'Schlüssel-Suche: ganzer Verlauf, Werte geschwärzt');
ok(/contents: read/.test(such) && !/write/.test(ohneKommentar(such)), 'Schlüssel-Suche: nur lesen');

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
