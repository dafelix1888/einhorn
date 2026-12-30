// Einhorn Karussell 1 (UNICORN-395, MAR-151): 8 Bilder 1080 × 1350 liegen öffentlich unter app/themen/einhorn/posts/karussell-1/.
// Gebaut mit docs/posts/karussell-1/ (nimm.cjs, bau.cjs). Läuft ohne Browser.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const ORDNER=path.join(__dirname,'..','app','themen','einhorn','posts','karussell-1');
function masse(datei){
  const b=fs.readFileSync(datei); let i=2;
  while(i<b.length){
    if(b[i]!==0xFF){ i++; continue; }
    const m=b[i+1], len=b.readUInt16BE(i+2);
    if(m>=0xC0 && m<=0xCF && m!==0xC4 && m!==0xC8 && m!==0xCC) return [b.readUInt16BE(i+7), b.readUInt16BE(i+5)];
    i+=2+len;
  }
  return null;
}
for(let n=1;n<=8;n++){
  const d='bild-'+n+'.jpg', p=path.join(ORDNER,d);
  if(!fs.existsSync(p)){ ok(false, d+' fehlt'); continue; }
  const b=fs.readFileSync(p), m=masse(p);
  ok(b[0]===0xFF && b[1]===0xD8, d+' ist ein JPEG');
  ok(m && m[0]===1080 && m[1]===1350, d+' hat '+(m?m.join('x'):'?')+' (soll 1080x1350)');
  ok(b.length<400*1024, d+' ist kleiner als 400 KB');
}
ok(fs.readdirSync(ORDNER).length===8, 'nur die 8 Bilder im Ordner');
const html=fs.readFileSync(path.join(__dirname,'..','docs','posts','karussell-1','karussell.html'),'utf8');
ok(!/iPad|Schnitzeljagd|Gratis/.test(html), 'Bildtexte halten die Wortliste ein');
// UNICORN-481: nur gemalte Figuren (webp), keine alte Funkel als SVG, kein Fridolin
ok(!/figuren\/[a-z-]+\.svg/.test(html) && !/fridolin/i.test(html), 'Figuren nur gemalt (webp), kein Fridolin');
const nimm=fs.readFileSync(path.join(__dirname,'..','docs','posts','karussell-1','nimm.cjs'),'utf8');
ok(/#mirror-pic\{visibility:hidden/.test(nimm), 'Bild 6 ohne blasses Stationsbild hinter Funkel');
ok(/@schatzweg/.test(html) && /'\/8'/.test(html), 'jedes Bild trägt @schatzweg und die Zählung');
const sw=fs.readFileSync(path.join(__dirname,'..','app','sw.js'),'utf8');
ok(!/einhorn\/posts/.test(sw), 'Post-Bilder werden nicht im Service Worker vorgeladen');
if(fehler){ console.log(fehler+' Fehler'); process.exit(1); }
console.log('alles ok');
