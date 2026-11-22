// Wichtel Bommi, Rand im Video (UNICORN-138, Abnahme UNICORN-158): In den Videos der Geschichten, die schon randlos
// geschnitten sind (stimmen/wichtel-randlos.py), zeigt kein Bild oben oder unten einen hellen Buchseiten-Rand.
// Prüft jede halbe Sekunde ein verkleinertes Bild. Braucht ffmpeg; fehlt es, wird der Test übersprungen.
const { execFileSync } = require('child_process'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const APP=path.join(__dirname,'..','app');
const RANDLOS=[3,4,5,6,8];
// Abschnitte mit gemaltem, weichem Papier-Hintergrund (kein Buchseiten-Rand): dort ist der Ausschnitt von Hand
// gesetzt (UNICORN-138, Lauf 08:13), Papier oben ist gewollt. Ab dieser Sekunde nicht prüfen.
const WEICH_AB={4:19.5, 5:11.5, 6:19.5};
try{ execFileSync('ffmpeg',['-version'],{stdio:'ignore'}); }
catch(e){ console.log('übersprungen: ffmpeg fehlt'); process.exit(0); }

const W=90, H=160;
// Papier: hell, wenig Farbe, rot >= blau (Schnee ist bläulich und zählt nicht)
const papier=(b,i)=>{ const r=b[i],g=b[i+1],bl=b[i+2], mn=Math.min(r,g,bl), mx=Math.max(r,g,bl); return mn>195 && mx-mn<40 && r>=bl; };
const zeileRand=(b,y)=>{ let n=0; for(let x=0;x<W;x++) if(papier(b,(y*W+x)*3)) n++; return n/W>0.6; };
for(const nr of RANDLOS){
  const datei=path.join(APP,'themen','wichtel','g'+nr,'g'+nr+'-video.mp4');
  const roh=execFileSync('ffmpeg',['-loglevel','error','-i',datei,'-vf','fps=2,scale='+W+':'+H,'-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:64*1024*1024});
  const n=roh.length/(W*H*3); const mitRand=[];
  for(let k=0;k<n;k++){
    const b=roh.subarray(k*W*H*3,(k+1)*W*H*3);
    if(k/2<(WEICH_AB[nr]??999) && (zeileRand(b,1)||zeileRand(b,H-2))) mitRand.push((k/2).toFixed(1)+' s');
  }
  ok(n>60, 'Geschichte '+nr+': Video gelesen ('+n+' Bilder)');
  ok(mitRand.length===0, 'Geschichte '+nr+': kein heller Rand oben oder unten'+(mitRand.length?' (bei '+mitRand.join(', ')+')':''));
}
process.exit(fehler?1:0);
