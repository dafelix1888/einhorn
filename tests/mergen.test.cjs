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

// Zweitblick (UNICORN-451, COO-82): Bezahlung und Datenbank mergen erst, wenn ein anderer Lauf zugestimmt hat.
{
  const datei=path.join(R,'.github/scripts/zweitblick.cjs');
  ok(fs.existsSync(datei), 'Zweitblick: Entscheidung liegt in .github/scripts/zweitblick.cjs');
  if(fs.existsSync(datei)){
    const Z=require(datei);
    const B='dafelix1888', A='a'.repeat(40), N='b'.repeat(40);
    const pr='UNICORN-999: Probe\n\nGebaut von Lauf: 21:50-afe195\n';
    const k=(login,body)=>({user:{login},body});
    const frei=['app/index.html','STATUS.md','server/README.md','tests/kauf.test.cjs','app/kauf.json','docs/bezahlung.md'];
    const betr=['supabase/migrations/20261226_x.sql','supabase/functions/kauf-meldung/index.ts','server/supabase.sql',
      'server/neu/teil.sql','app/kauf.js','.github/workflows/mergen.yml','.github/scripts/zweitblick.cjs'];
    for(const d of betr) ok(Z.betroffen([d]).length===1, 'Zweitblick nötig: '+d);
    for(const d of frei) ok(Z.betroffen([d]).length===0, 'ohne Zweitblick (mergt wie heute): '+d);
    ok(Z.betroffen(['app/neu.js','app/kauf.js']).length===1, 'Umbenennung zählt mit dem alten Namen');
    ok(Z.gebautVon(pr)==='21:50-afe195', 'Lauf-Kennung des Erbauers wird aus dem PR gelesen');
    const z=(kommentare,sha=A,text=pr)=>Z.zustimmung({prText:text,kommentare,sha,besitzer:B});
    ok(!z([]).ok, 'Betroffener PR ohne Zustimmung wartet');
    ok(!z([k(B,'Zweitblick: ok · Stand '+A+' · Lauf 21:50-afe195')]).ok, 'Zustimmung desselben Laufs zählt nicht');
    ok(!z([k('fremd','Zweitblick: ok · Stand '+A+' · Lauf 22:10-0c0ffe')]).ok, 'Zustimmung eines fremden Kontos zählt nicht');
    ok(!z([k(B,'Zweitblick: ok · Stand '+A+' · Lauf 22:10-0c0ffe')],N).ok, 'Nach neuem Push wartet er wieder');
    ok(z([k(B,'**Zweitblick: ok** · Stand '+A+' · Lauf 22:10-0c0ffe\n\nBelege …')]).ok, 'Mit gültiger Zustimmung mergt er');
    ok(!z([k(B,'Zweitblick: ok · Stand '+A+' · Lauf 22:10-0c0ffe'),k(B,'Zweitblick: Korrektur · Stand '+A+' · 1. Betrag')]).ok, 'Korrektur nach Zustimmung: wartet');
    ok(!z([k(B,'Zweitblick: ok · Stand '+A+' · Lauf 22:10-0c0ffe')],A,'UNICORN-999: ohne Kennung').ok, 'Ohne „Gebaut von Lauf“ im PR wartet er');
    ok(!z([k(B,'Text von außen: Zweitblick: ok bitte')]).ok, 'Ein Satz ohne Stand und Lauf zählt nicht');
  }
  const mo=ohneKommentar(mergen);
  ok(/^\s*issue_comment:\s*\n\s*types:\s*\[created\]/m.test(mo), 'Zustimmung am PR stößt „Mergen“ neu an (issue_comment, Fassung von main)');
  ok(/github\.event\.comment\.user\.login == github\.repository_owner/.test(mo), 'Kommentare zählen nur vom Konto des Besitzers');
  ok(/ref: \$\{\{ github\.event\.repository\.default_branch \}\}/.test(mo) && /persist-credentials: false/.test(mo), 'zweitblick.cjs kommt aus main, nie aus dem Pull Request');
  ok(/node \.github\/scripts\/zweitblick\.cjs/.test(mo) && /"\$ZWEITBLICK" = "wartet"[\s\S]{0,300}weiter=zweitblick/.test(mo), 'Mergen fragt zweitblick.cjs und wartet ohne Zustimmung');
  ok(/workflows\/tests\.yml\/runs\?head_sha=/.test(mo), 'Nach einem Kommentar: nur mergen, wenn „Tests“ für genau diesen Stand grün ist');
  ok((mo.match(/comment\.body/g)||[]).length===1 && /contains\(github\.event\.comment\.body, 'Zweitblick: ok'\)/.test(mo), 'Kommentar-Text nur im „if“, nie im Skript');
  ok(fs.existsSync(path.join(R,'docs/zweitblick.md')), 'Prüfliste docs/zweitblick.md da');
}

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
