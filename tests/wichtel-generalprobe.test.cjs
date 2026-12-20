// Generalprobe Wichtel (UNICORN-151): Prüflauf und Edge Function passen zusammen, der Lauf geht lokal bis zur Anmeldung durch.
// Gegen schatzweg.de läuft er im Workflow „Generalprobe“. Hier lokal ohne Ausweis: Anmeldung und was daran hängt sind „offen“.
const fs=require('fs'), path=require('path'), { execFileSync }=require('child_process');
const R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const wf=fs.readFileSync(path.join(R,'.github/workflows/generalprobe.yml'),'utf8');
const fn=fs.readFileSync(path.join(R,'server/functions/pruef-anmeldung/index.ts'),'utf8');
const sk=fs.readFileSync(path.join(__dirname,'generalprobe/wichtel.cjs'),'utf8');
ok(/id-token:\s*write/.test(wf), 'Workflow darf einen Ausweis holen (id-token: write)');
ok(fn.includes("'/.github/workflows/generalprobe.yml@refs/heads/main'"), 'Edge Function nimmt nur diesen Workflow auf main');
ok(fn.includes("PUBLIKUM = 'schatzweg-generalprobe'") && sk.includes('audience=schatzweg-generalprobe'), 'Ausweis-Publikum stimmt überein');
ok(/TESTKONTO = '[^']+'/.test(fn) && !/email:\s*body|req\.json\(\)\)\.email/.test(fn), 'Edge Function: nur das feste Testkonto, keine Adresse von außen');
ok(sk.includes("/auth/v1/otp**") && sk.includes('r.fulfill'), 'Prüflauf schickt keine echte Mail');
ok(sk.includes("/rest/v1/rpc/meinung_geben**"), 'Prüflauf schreibt kein echtes Feedback (keine Mail an Felix)');
ok(/abbestellen\.html\?t=' \+ z\.abmelde/.test(sk) && /!z\.erinnern && z\.abbestellt/.test(sk), 'Mail-Schritt: Abbestellen-Link schaltet das Häkchen aus');
ok(/FEEDBACK1_BIS = '\d{4}-\d\d-\d\d'/.test(sk) && sk.includes('termine: { 1: termin }') && sk.includes("/^https:\\/\\/schatzweg\\.de$/.test(BASIS)"), 'Mail-Probe (UNICORN-139): nur auf schatzweg.de, ein Termin, höchstens drei Mails');
ok(sk.indexOf("schritt('Mail-Probe")>sk.indexOf("schritt('Messung: Trailer"), 'Mail-Probe ist der letzte Schritt mit Konto');
ok(!/Server-Teil von UNICORN-139 noch nicht/.test(sk), 'Mail-Schritt ist kein Platzhalter mehr');
ok(sk.includes('route(/amazon\\.de/') && /amazon\.push\(r\.request\(\)\.url\(\)\); r\.fulfill/.test(sk), 'Amazon-Klick wird abgefangen, Amazon nie abgerufen (PBIM-33)');
ok(sk.includes("&f=' + FAMILIE_PROBE") && sk.includes("'wichtel_feedback_sent familie=' + FAMILIE_PROBE"), 'Feedback-Schritt öffnet den Link wie aus der Mail (mit f) und prüft familie (UNICORN-223)');
const aus=path.join(require('os').tmpdir(),'generalprobe-test');
try{ execFileSync(process.execPath,[path.join(__dirname,'generalprobe/wichtel.cjs')],{env:{...process.env, BASIS:process.env.BASIS||'http://localhost:8765', AUSGABE:aus, ACTIONS_ID_TOKEN_REQUEST_URL:'', ACTIONS_ID_TOKEN_REQUEST_TOKEN:''}, stdio:'inherit', timeout:200000}); }catch(e){}
const e=JSON.parse(fs.readFileSync(path.join(aus,'ergebnis.json'),'utf8'));
const st=n=>(e.find(x=>x.schritt.startsWith(n))||{}).stand;
for(const n of ['Landingpage','Auswahl und Zeitplan','Material besorgen','Geschichten 2 bis 8: alle Dateien','Geschichte 2 ohne Konto','Herunterladen','Feedback und Beitrags-Link','Messung: Trailer','Vorlesen:','Keine Skriptfehler']) ok(st(n)==='gruen', 'lokal grün: '+n);
const g1=e.find(x=>x.schritt.startsWith('Geschichte 1 ohne Konto'))||{};   // lokal fehlt m.js-Versand, das Video samt Messung muss aber laufen (UNICORN-140)
ok(g1.stand==='gruen' || !/Video/.test(g1.hinweis||g1.info||''), 'lokal: Video 1 spielt bis zum Ende, Start/Ende im Format video gemessen');
ok(st('Anmeldung')==='offen', 'ohne Ausweis: Anmeldung offen, nicht rot');
ok(st('Mails')==='offen', 'ohne Ausweis: Mails offen, nicht rot');
ok(st('Mail-Probe')==='offen', 'lokal: Mail-Probe offen, nicht rot');
ok(st('Landingpage: Trailer oben')==='gruen', 'lokal grün: Trailer oben und Vorschaubild (MAR-75, UNICORN-202)');
ok(['offen','gruen'].includes(st('Zurückfinden')), 'lokal: Zurückfinden nicht rot (UNICORN-204; offen, solange die Saison-Kachel fehlt)');
ok(['offen','gruen'].includes(st('Landingpage: „Kurz reinhören“')), 'lokal: „Kurz reinhören“ lädt Ton erst beim Tippen, nicht rot (UNICORN-206; Messung offen ohne m.js)');
ok(/pruefe\(gemessen, 'hoerprobe_played/.test(sk) && sk.includes('.test(BASIS) && !(await p.evaluate(() => !!window.marketer))'), 'Generalprobe: hoerprobe_played auf schatzweg.de Pflicht, nur lokal ohne m.js offen (UNICORN-206)');
ok(sk.indexOf("schritt('Landingpage: „Kurz reinhören“")>sk.indexOf("schritt('Landingpage: Trailer oben") && sk.indexOf("schritt('Landingpage: „Kurz reinhören“")<sk.indexOf("schritt('Landingpage: „Alle 8 Geschichten planen"), '„Kurz reinhören“ steht direkt nach dem Trailer-Schritt');
ok(['offen','gruen'].includes(st('Zurückfinden: /einhorn/')), 'lokal: /einhorn/ nicht rot (UNICORN-165; offen ohne Cloudflare-Weiterleitung)');
ok(/'\/einhorn\/', '\/einhorn'/.test(sk) && sk.includes('link[rel="canonical"][href="https://schatzweg.de/app/landing"]'), 'Generalprobe prüft /einhorn und /einhorn/ gegen die Einhorn-Landingpage (UNICORN-165)');
ok(sk.includes("/app/wichtel-feedback.html?m=1&pruefung=test'") && sk.includes("geteilt.replace('https://schatzweg.de', BASIS) + '&pruefung=test'") && sk.includes("W.mess.some(d => d.includes('wichtel_shared'))"), 'Weitersagen-Schritt: mit pruefung=test, wichtel_shared gesendet, geteilten Link aufgerufen (UNICORN-233)');
ok(['offen','gruen'].includes(st('Weitersagen')), 'lokal: Weitersagen nicht rot (Knopf, Link, Ereignis; Besuch offen ohne m.js)');
ok(!/goto\(BASIS \+ '\/wichtel\/'\)/.test(sk) && (sk.match(/'\/wichtel\/' \+ PRAXIS/g)||[]).length===3 && sk.includes("q + PRAXIS") && sk.includes("const PRAXIS = '?pruefung=praxis'"), 'Generalprobe ruft Landingpages nur mit ?pruefung=praxis auf (UNICORN-239, MAR-99)');
ok(/route\('https:\/\/' \+ MESSUNG \+ '\/functions\/v1\/track\*\*', r => r\.abort\(\)\)/.test(sk), 'Zurückfinden über schatzweg.de misst nicht (Start ohne Parameter, UNICORN-239)');
ok(!/goto\(BASIS \+ '\/app\/wichtel(-kind)?\.html(\?nr=\d+)?'\)/.test(sk) && sk.includes("u.searchParams.set('pruefung', 'praxis'); a.href = u.href;") && (sk.match(/'\/app\/wichtel\.html' \+ PRAXIS/g)||[]).length===4, 'Generalprobe öffnet Wichtel-App-Seiten nur mit pruefung, auch nach dem Knopf auf der Landingpage (UNICORN-239, MAR-99)');
ok(['offen','gruen'].includes(st('Landingpage Piraten: online und Besuch gemessen')), 'lokal: Piraten-Landingpage nicht rot (UNICORN-330; Messung offen ohne m.js)');
ok(['offen','gruen'].includes(st('Landingpage Drache: online und Besuch gemessen')), 'lokal: Drachen-Landingpage nicht rot (UNICORN-286; Messung offen ohne m.js)');
ok(sk.includes("pruefe(visits().length > 0, 'kein Besuch mit praxis gesendet')") && sk.includes('BASIS + pfad + PRAXIS'), 'Generalprobe: Besuch der Piraten-Landingpage auf schatzweg.de Pflicht, mit ?pruefung=praxis (UNICORN-330)');
ok(sk.includes("pruefe(a && a.status() === 200, 'Besuch nicht angenommen: '") && sk.indexOf('const antwort = G.p.waitForResponse') < sk.indexOf("await G.p.goto(BASIS + pfad + PRAXIS)"), 'Generalprobe wartet auf die Antwort 200, bevor der Browser zugeht (UNICORN-332)');
ok(/an: !!process\.env\.GITHUB_ACTIONS && BASIS === 'https:\/\/schatzweg\.de'/.test(sk), 'Hänger gehen nur im echten Lauf an die Tabelle „fehler“ (UNICORN-329)');
ok(e.length===27, '27 Schritte im Ergebnis');
console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
