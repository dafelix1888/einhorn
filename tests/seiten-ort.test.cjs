// Ort der Seiten (UNICORN-165, HPM-1): Jedes Abenteuer hat seine Landingpage unter /<abenteuer>/.
// Wichtel liegt dort als Datei, Einhorn leitet per _redirects (Cloudflare) auf app/landing.html weiter.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const W=path.join(__dirname,'..');
const regeln=fs.readFileSync(path.join(W,'_redirects'),'utf8').split('\n').map(z=>z.trim()).filter(z=>z && !z.startsWith('#')).map(z=>z.split(/\s+/));
ok(regeln.every(r=>r.length===3 && r[0].startsWith('/') && /^30[12]$/.test(r[2])), '_redirects: je Zeile Quelle, Ziel, 301 oder 302');
for(const q of ['/einhorn','/einhorn/']){
  const r=regeln.find(x=>x[0]===q);
  ok(r && r[1]==='/app/landing.html', q+' → /app/landing.html');
}
ok(regeln.every(r=>!r[1].startsWith('/') || fs.existsSync(path.join(W, r[1]))), 'Jedes Ziel gibt es als Datei');
ok(!fs.existsSync(path.join(W,'einhorn')), 'Kein Ordner einhorn/, der die Weiterleitung verdeckt');
ok(fs.existsSync(path.join(W,'wichtel','index.html')), '/wichtel/ liegt als eigene Seite da');
ok(!/^_redirects$/m.test(fs.readFileSync(path.join(W,'.assetsignore'),'utf8')), '_redirects wird nicht ausgeschlossen');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
