// Live-Prüfung (UNICORN-132): die Prüfliste aus dem Repo ist vollständig und zeigt nur auf Dateien, die es gibt.
// Die Prüfung selbst (tests/live-pruefung.cjs) läuft nach jeder Veröffentlichung gegen schatzweg.de.
const fs=require('fs'), path=require('path'); const R=path.join(__dirname,'..');
const {pruefliste, pfadNorm}=require('./live-pruefung.cjs');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const da=p=>fs.existsSync(path.join(R, p.endsWith('/') ? p+'index.html' : p));

const L=pruefliste();
ok(L.seiten.includes('/') && L.seiten.includes('/app/wichtel.html') && L.seiten.includes('/app/landing.html'), 'Start, Wichtel und Landingpage werden geprüft');
ok(L.seiten.includes('/wichtel/'), 'Wichtel-Landingpage aus der Sitemap wird geprüft');
ok(L.seiten.length>=25, L.seiten.length+' Seiten in der Prüfliste');
const fehlt=L.seiten.filter(s=>!da(s));
ok(!fehlt.length, 'alle geprüften Seiten gibt es im Repo'+(fehlt.length?': '+fehlt.join(', '):''));
ok(L.weiter.length>=2 && L.weiter.some(w=>w.von==='/app/landing.html' && w.nach==='/einhorn/'), L.weiter.length+' Weiterleitungen aus _redirects');
const falsch=L.weiter.filter(w=>!da(w.nach));
ok(!falsch.length, 'alle Weiterleitungen zeigen auf eine Datei im Repo'+(falsch.length?': '+falsch.map(w=>w.nach).join(', '):''));
ok(L.bilder.some(b=>b.bild==='/app/landing/teilen.jpg') && L.bilder.some(b=>b.bild==='/wichtel/teilen.jpg'), 'Vorschaubilder von Landingpage und Wichtel dabei');
const ohne=L.bilder.filter(b=>!da(b.bild));
ok(!ohne.length, 'alle Vorschaubilder gibt es im Repo'+(ohne.length?': '+ohne.map(b=>b.bild).join(', '):''));
// Cloudflare (auto-trailing-slash) liefert ohne .html und ohne index aus
ok(pfadNorm('/app/landing.html')==='/app/landing' && pfadNorm('/app/landing')==='/app/landing', 'pfadNorm: .html egal');
ok(pfadNorm('/wichtel/')==='/wichtel' && pfadNorm('/wichtel/index.html')==='/wichtel' && pfadNorm('/')==='/', 'pfadNorm: index und Schrägstrich egal');
ok(pfadNorm('/app/wichtel.html?p=1#x')==='/app/wichtel', 'pfadNorm: ohne Parameter');
// meldet Fehler wie die App (anonym, fehler_melden) und nur mit MELDEN=1
const quelle=fs.readFileSync(path.join(__dirname,'live-pruefung.cjs'),'utf8');
const haenger=fs.readFileSync(path.join(__dirname,'haenger.cjs'),'utf8');
ok(/rpc\/fehler_melden/.test(haenger) && /if\(process\.env\.MELDEN==='1'\) await H\.melden\(/.test(quelle) && /an:process\.env\.MELDEN==='1'/.test(quelle) && (quelle.match(/H\.melden\(/g)||[]).length===1, 'Fehler und Hänger gehen nur mit MELDEN=1 an fehler_melden');
process.exit(fehler?1:0);
