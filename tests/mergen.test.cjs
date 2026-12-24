// Selbst-Merge abgesichert (UNICORN-160, IS-4, ADR-27): Gemergt wird nur in einem Ablauf, der immer in der Fassung
// von main läuft (workflow_run). Seit ADR-32 (UNICORN-253) mergen auch Änderungen an Abläufen und Test-Einstellungen
// von selbst: mit eigenem Schlüssel (MERGE_TOKEN_EINHORN) und Vermerk „geänderte Abläufe: …“. Ohne Schlüssel mergt Felix.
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
ok(/labels\[\]=felix/.test(mergen), 'Ohne Schlüssel: Änderung an Abläufen bekommt das Label „felix“');
// ADR-32 (UNICORN-253): Abläufe mergen von selbst, mit eigenem Schlüssel und Vermerk
ok(/HAT_SCHLUESSEL: \$\{\{ secrets\.MERGE_TOKEN_EINHORN != '' \}\}/.test(mergen) && /"\$HAT_SCHLUESSEL" != "true"[\s\S]{0,160}weiter=felix/.test(mergen), 'Fehlt MERGE_TOKEN_EINHORN, mergt Felix');
ok(/GH_TOKEN: \$\{\{ steps\.pruefen\.outputs\.ablaeufe == 'ja' && secrets\.MERGE_TOKEN_EINHORN \|\| github\.token \}\}/.test(mergen), 'MERGE_TOKEN_EINHORN nur, wenn Abläufe geändert sind');
ok((ohneKommentar(mergen).match(/secrets\.MERGE_TOKEN_EINHORN/g)||[]).length===2, 'MERGE_TOKEN_EINHORN steht nur an zwei Stellen (Prüfung, Merge)');
ok(/echo "geänderte Abläufe: /.test(mergen) && /getan == 'ja' && steps\.pruefen\.outputs\.ablaeufe == 'ja'/.test(mergen), 'Vermerk „geänderte Abläufe: …“ im Pull Request (für Security)');
ok(/getan=felix/.test(mergen) && /steps\.merge\.outputs\.getan == 'felix'/.test(mergen), 'Klappt der Merge mit MERGE_TOKEN_EINHORN nicht, geht der Pull Request an Felix');
ok(!/MERGE_TOKEN_EINHORN/.test(ohneKommentar(tests)), 'tests.yml kennt MERGE_TOKEN_EINHORN nicht');
ok(/gh workflow run cloudflare\.yml/.test(mergen), 'Veröffentlichung wird nach dem Merge angestoßen');

// Liste der geschützten Pfade aus mergen.yml ziehen und gegen Beispiele prüfen.
const m=mergen.match(/GESCHUETZT='([^']+)'/);
ok(!!m, 'Liste GESCHUETZT gefunden');
if(m){
  const re=new RegExp(m[1]);
  // Diese Pfade zählen als „Abläufe“: Merge mit MERGE_TOKEN_EINHORN und Vermerk (ADR-32). Alles andere mergt wie bisher.
  const geschuetzt=['.github/workflows/tests.yml','.github/workflows/neu.yml','.github/CODEOWNERS',
    'tests/alle.cjs','tests/package.json','tests/package-lock.json','tests/playwright.config.cjs'];
  const frei=['server/supabase.sql','supabase/functions/pruef-anmeldung/index.ts','app/konto.js','app/wichtel-konto.js','app/datenschutz.html','app/impressum.html',
    'app/wichtel.html','app/index.html','app/sw.js','tests/wichtel-buch.test.cjs','STATUS.md','app/themen/wichtel/material.json',
    'app/konto.json','xapp/konto.js','docs/.github/x'];
  for(const p of geschuetzt) ok(re.test(p), 'Abläufe (eigener Schlüssel, Vermerk): '+p);
  for(const p of frei) ok(!re.test(p), 'frei (mergt von selbst): '+p);
  // CODEOWNERS ohne Einträge (ADR-32): sonst verlangt „main schützen“ ein Review, das der Job nicht geben kann
  const co=fs.readFileSync(path.join(R,'.github/CODEOWNERS'),'utf8');
  ok(co.split('\n').every(z=>!z.trim()||z.trim().startsWith('#')), 'CODEOWNERS hat keine Einträge mehr (ADR-32)');
}

const such=fs.readFileSync(path.join(R,'.github/workflows/schluessel-suche.yml'),'utf8');
ok(/--redact/.test(such) && /fetch-depth: 0/.test(such), 'Schlüssel-Suche: ganzer Verlauf, Werte geschwärzt');
ok(/contents: read/.test(such) && !/write/.test(ohneKommentar(such)), 'Schlüssel-Suche: nur lesen');
{
  const aus=fs.readFileSync(path.join(R,'.gitleaks.toml'),'utf8');
  ok(/useDefault = true/.test(aus) && (aus.match(/'''/g)||[]).length===4 && !/^\s*(paths|commits|stopwords)/m.test(aus), 'Schlüssel-Suche: Ausnahmen nur für zwei öffentliche Kennungen');
}

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
