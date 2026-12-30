// HPM-2 C1 (UNICORN-537, aus MAR-198): Startseite und die vier Landingpages tragen keine eigenen Farbwerte,
// weder im Stil der Seite noch in start/start.css oder in style-Angaben und stop-color der Zeichnungen.
// Farben stehen nur in app/basis.css. Dieselbe Prüfung macht Marketer an seinen Kopien (test_kopf.py, test_trailer_landing.py).
const fs=require('fs'), path=require('path');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const FARBE=/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|color-mix\(/ig;
const funde=t=>(t.match(FARBE)||[]);
for(const s of ['einhorn/index.html','piraten/index.html','dino/index.html','ritter/index.html','start/index.html','index.html']){
  const h=R(s);
  const stil=[...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const attr=[...h.matchAll(/\sstyle="([^"]*)"/g)].map(m=>m[1]).join(' ');
  const svg=[...h.matchAll(/\s(?:stop-color|fill|stroke)="(#[^"]*)"/g)].map(m=>m[1]);
  const a=funde(stil), b=funde(attr);
  ok(!a.length, s+': keine Farbwerte im Stil der Seite'+(a.length?' ('+a.slice(0,3).join(', ')+')':''));
  ok(!b.length && !svg.length, s+': keine Farbwerte in style-Angaben und Zeichnungen'+(b.length||svg.length?' ('+[...b,...svg].slice(0,3).join(', ')+')':''));
}
const c=funde(R('start/start.css'));
ok(!c.length, 'start/start.css: keine Farbwerte'+(c.length?' ('+c.slice(0,3).join(', ')+')':''));
// Was bleiben muss: die Werte stehen jetzt in basis.css, die Seite nutzt sie
const basis=R('app/basis.css'), css=R('start/start.css');
for(const v of ['--schatten','--maske','--weich','--glas-hell','--glut-2-weich','--glut-3-weich','--f-tief','--f-schein'])
  ok(new RegExp(v+'\\s*:').test(basis) && css.includes('var('+v+')'), v+': in basis.css gesetzt, in start.css benutzt');
ok(/--licht-1\s*:/.test(basis) && R('start/index.html').includes('stop-color:var(--licht-1)'), 'Lichtschein am Regenbogen: Farben aus basis.css');
ok(['einhorn','piraten','dino','ritter'].every(x=>R(x+'/index.html').includes('border-top:1px solid var(--rand)')), 'Leiste .bleib: Rand aus basis.css (--rand)');
console.log(f?f+' Fehler':'alles ok'); process.exit(f?1:0);
