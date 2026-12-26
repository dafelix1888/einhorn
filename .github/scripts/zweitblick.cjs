// Zweitblick (UNICORN-451, COO-82): Pull Requests, die Bezahlung oder Datenbank anfassen, mergt „Mergen“ erst,
// wenn ein ANDERER Lauf zugestimmt hat. Diese Datei entscheidet nur; mergen.yml holt sie aus main (nie aus dem
// Pull Request) und ruft sie auf. Ohne Netz, ohne Schlüssel. Test: tests/mergen.test.cjs.
//
// Betroffen: supabase/migrations/, supabase/functions/, server/**.sql, app/kauf.js und der Merge-Ablauf selbst
// (mergen.yml und diese Datei), sonst ließe sich die Sperre im selben Zug ausbauen. Umbenennungen zählen mit altem
// und neuem Namen (die Liste der Dateien enthält beide).
//
// Zustimmung gilt nur, wenn alles stimmt:
//   - Kommentar am Pull Request vom Konto des Besitzers (das Repo ist öffentlich, andere Konten zählen nie),
//   - eine Zeile „Zweitblick: ok · Stand <SHA> · Lauf <Kennung>“ mit genau dem Stand, der gemergt werden soll
//     (ein neuer Push macht sie damit ungültig),
//   - die Kennung ist eine andere als „Gebaut von Lauf: <Kennung>“ im Text des Pull Requests,
//   - danach kam für denselben Stand keine „Zweitblick: Korrektur …“.
// Kennung wie in den Spielregeln: HH:MM-xxxxxx (z. B. 21:50-afe195).

const BETROFFEN = /^(supabase\/migrations\/|supabase\/functions\/|server\/.*\.sql$|app\/kauf\.js$|\.github\/workflows\/mergen\.yml$|\.github\/scripts\/zweitblick\.cjs$)/;
const KENNUNG = '\\d{2}:\\d{2}-[0-9a-f]{6}';
const GEBAUT = new RegExp('^\\s*\\**Gebaut von Lauf:?\\**:?\\s*`?(' + KENNUNG + ')`?', 'mi');
const OK = new RegExp('^\\s*\\**Zweitblick:\\**\\s*ok\\b[^\\n]*?Stand\\s+`?([0-9a-f]{40})`?[^\\n]*?Lauf\\s+`?(' + KENNUNG + ')`?', 'mi');
const KORREKTUR = new RegExp('^\\s*\\**Zweitblick:\\**\\s*Korrektur\\b[^\\n]*?Stand\\s+`?([0-9a-f]{40})`?', 'mi');

function betroffen(dateien) {
  return [...new Set((dateien || []).map(d => String(d).trim()).filter(d => d && BETROFFEN.test(d)))];
}

function gebautVon(prText) {
  const m = String(prText || '').match(GEBAUT);
  return m ? m[1] : null;
}

// kommentare: [{user:{login}, body}] in der Reihenfolge von GitHub (älteste zuerst).
function zustimmung({ prText, kommentare, sha, besitzer }) {
  const erbauer = gebautVon(prText);
  if (!erbauer) return { ok: false, grund: 'Im Pull Request fehlt die Zeile „Gebaut von Lauf: <Kennung>“.' };
  if (!/^[0-9a-f]{40}$/.test(String(sha || ''))) return { ok: false, grund: 'Kein gültiger Stand (SHA).' };
  let gilt = null, gruende = [];
  for (const k of kommentare || []) {
    const body = String((k && k.body) || '');
    const login = k && k.user && k.user.login;
    const ok = body.match(OK), korr = body.match(KORREKTUR);
    if (!ok && !korr) continue;
    if (login !== besitzer) { gruende.push('Zustimmung von einem fremden Konto zählt nicht.'); continue; }
    if (korr && korr[1] === sha) { gilt = null; gruende.push('Für diesen Stand gibt es eine Korrektur.'); continue; }
    if (!ok) continue;
    if (ok[1] !== sha) { gruende.push('Zustimmung gilt für einen älteren Stand.'); continue; }
    if (ok[2] === erbauer) { gruende.push('Zustimmung vom selben Lauf, der gebaut hat, zählt nicht.'); continue; }
    gilt = ok[2];
  }
  if (gilt) return { ok: true, lauf: gilt, erbauer, grund: 'Zweitblick ok von Lauf ' + gilt + ' (gebaut von ' + erbauer + ').' };
  return { ok: false, erbauer, grund: gruende.length ? gruende[gruende.length - 1] : 'Noch keine Zustimmung für diesen Stand.' };
}

// Aufruf aus mergen.yml: node zweitblick.cjs <dateien.txt> <pr.json> <kommentare.json> <sha> <besitzer>
// Schreibt „zweitblick=frei|ok|wartet“ und eine Zeile „grund“ auf stdout (für $GITHUB_OUTPUT).
if (require.main === module) {
  const fs = require('fs');
  const [dateienDatei, prDatei, kommentareDatei, sha, besitzer] = process.argv.slice(2);
  const dateien = fs.readFileSync(dateienDatei, 'utf8').split('\n');
  const treffer = betroffen(dateien);
  if (!treffer.length) { console.log('zweitblick=frei'); console.log('grund=Keine Datei für Bezahlung oder Datenbank.'); process.exit(0); }
  const pr = JSON.parse(fs.readFileSync(prDatei, 'utf8'));
  // gh api --paginate --slurp liefert eine Liste von Seiten; beides annehmen.
  let kommentare = JSON.parse(fs.readFileSync(kommentareDatei, 'utf8'));
  if (Array.isArray(kommentare) && kommentare.every(Array.isArray)) kommentare = kommentare.flat();
  const z = zustimmung({ prText: pr.body, kommentare, sha, besitzer });
  console.log('zweitblick=' + (z.ok ? 'ok' : 'wartet'));
  console.log('grund=' + z.grund.replace(/\n/g, ' '));
  console.log('treffer<<ENDE'); for (const t of treffer) console.log(t); console.log('ENDE');
}

module.exports = { betroffen, gebautVon, zustimmung, BETROFFEN };
