// UNICORN-230 (MAR-99): Lese-Messung auf den Vorstellungsseiten.
// m.js misst Lesetiefe, Abschnitte und Lesezeit nur mit data-lesen="an".
// Abschnitte brauchen ein eindeutiges data-abschnitt (klein, mit Bindestrich).
// Der Datenschutz-Text muss die Messung beschreiben.
const fs=require('fs'), path=require('path');
const wurzel=path.join(__dirname,'..');
let fehler=0;
function pruefe(ok, text){ console.log((ok?'ok   ':'FEHLER ')+text); if(!ok) fehler++; }

const seiten={
  'app/landing.html':['oben','so-gehts','figuren','material-wege','was-ihr-bekommt','vergleich','fragen','schluss'],
  'wichtel/index.html':['oben','wieder','so-gehts','geschichten','material','kostenlos','fragen','schluss','bis-dahin']
};
for(const [datei, soll] of Object.entries(seiten)){
  const s=fs.readFileSync(path.join(wurzel,datei),'utf8');
  const tag=(s.match(/<script[^>]*track\/m\.js[^>]*>/)||[''])[0];
  pruefe(/data-lesen="an"/.test(tag), datei+': m.js mit data-lesen="an"');
  pruefe(!/<section(?![^>]*data-abschnitt)/.test(s), datei+': jeder Abschnitt hat data-abschnitt');
  // Die Landingpage hat zwei Fassungen (A und B) mit denselben Abschnitten.
  const teile=datei==='app/landing.html' ? s.split('<main').slice(1) : [s];
  teile.forEach(function(t,i){
    const ist=[...t.matchAll(/data-abschnitt="([^"]+)"/g)].map(m=>m[1]);
    pruefe(JSON.stringify(ist)===JSON.stringify(soll), datei+(teile.length>1?' Fassung '+(i+1):'')+': Abschnitte in Lesereihenfolge ('+ist.join(', ')+')');
    pruefe(ist.every(n=>/^[a-z0-9-]+$/.test(n)), datei+': Namen klein und mit Bindestrich');
  });
}
const ds=fs.readFileSync(path.join(wurzel,'app/datenschutz.html'),'utf8');
pruefe(/wie weit ihr lest/.test(ds) && /Zufallszahl/.test(ds), 'Datenschutz beschreibt die Lese-Messung');

console.log(fehler?fehler+' Fehler':'alles ok');
process.exit(fehler?1:0);
