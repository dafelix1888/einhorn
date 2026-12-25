// Ort der Seiten (UNICORN-165, HPM-1, HPM-2 A12): Jedes Abenteuer hat seine Seite unter /<abenteuer>/.
// Einhorn liegt seit UNICORN-440 (MAR-176) als Datei unter /einhorn/. Die alte Adresse /app/landing(.html) leitet für immer (301)
// dorthin um, samt Anhang (?utm_…): Cloudflare hängt ihn an, solange das Ziel selbst keinen hat.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const W=path.join(__dirname,'..');
const regeln=fs.readFileSync(path.join(W,'_redirects'),'utf8').split('\n').map(z=>z.trim()).filter(z=>z && !z.startsWith('#')).map(z=>z.split(/\s+/));
ok(regeln.every(r=>r.length===3 && r[0].startsWith('/') && /^30[12]$/.test(r[2])), '_redirects: je Zeile Quelle, Ziel, 301 oder 302');
for(const q of ['/app/landing','/app/landing.html','/funkel']){
  const r=regeln.find(x=>x[0]===q);
  ok(r && r[1]==='/einhorn/' && r[2]==='301', q+' → /einhorn/ (301, für immer)');
}
ok(regeln.every(r=>!r[1].includes('?') && !r[1].includes('#')), 'Kein Ziel mit eigenem Anhang (sonst ginge ?utm_… verloren)');
ok(!regeln.some(r=>/^\/einhorn\/?$/.test(r[0])), '/einhorn/ leitet nicht mehr weiter');
ok(regeln.every(r=>!r[1].startsWith('/') || fs.existsSync(path.join(W, r[1].endsWith('/') ? r[1]+'index.html' : r[1]))), 'Jedes Ziel gibt es als Datei');
for(const a of ['einhorn','wichtel','piraten','dino','ritter']) ok(fs.existsSync(path.join(W,a,'index.html')), '/'+a+'/ liegt als eigene Seite da');
const e=fs.readFileSync(path.join(W,'einhorn','index.html'),'utf8');
ok(e.includes('<link rel="canonical" href="https://schatzweg.de/einhorn/">'), 'Einhorn-Seite: Canonical /einhorn/');
const sm=fs.readFileSync(path.join(W,'sitemap.xml'),'utf8');
ok(sm.includes('https://schatzweg.de/einhorn/</loc>') && !sm.includes('/app/landing'), 'Sitemap: /einhorn/ statt /app/landing.html');
ok(!/^_redirects$/m.test(fs.readFileSync(path.join(W,'.assetsignore'),'utf8')), '_redirects wird nicht ausgeschlossen');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
