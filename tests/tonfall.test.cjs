// Tonfall (UNICORN-165, HPM-1): Eltern werden in der App immer mit „ihr“ angesprochen, nie mit „du“.
// Ausgenommen: Landingpage und Themenseiten (Marketer), die Seite des Vorausgehers (spricht eine einzelne Person an)
// und alles, was Figuren sagen (steht in den Themen-Dateien, nicht hier). Kommentare im Code zählen nicht.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const APP=path.join(__dirname,'..','app');
const AUSNAHMEN=/^(landing\.html|vorausgeher\.html)$/;
const dateien=fs.readdirSync(APP).filter(n=>/\.(html|js)$/.test(n) && !AUSNAHMEN.test(n));
const ohneKommentare=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/<!--[\s\S]*?-->/g,'').split('\n').map(z=>z.replace(/(^|\s)\/\/\s.*$/,'')).join('\n');
const DU=/(^|[^\wäöüß\/])(du|Du|dein|deine|deinen|deinem|deiner|Dein|Deine|dich|dir)(?![\wäöüß\/])/;
// Befehle in der Du-Form, die schon einmal vorkamen
const BEFEHL=/(^|[>.:!?„'"] ?)(Tipp auf|Nimm|Lauf die|Lauf los|Leg fest|Wähle zuerst|Hör rein|Hör dir|Spiel die|Öffne dort|Öffne den|Melde dich|Trag den|Halte eine|Lauf sie)\b/;
const funde=[], befehle=[];
for(const n of dateien){
  ohneKommentare(fs.readFileSync(path.join(APP,n),'utf8')).split('\n').forEach((z,i)=>{
    if(DU.test(z)) funde.push(n+':'+(i+1)+' „'+z.match(DU)[2]+'“');
    if(BEFEHL.test(z)) befehle.push(n+':'+(i+1)+' „'+z.match(BEFEHL)[2]+'“');
  });
}
ok(dateien.length>20, 'Eltern-Seiten gefunden ('+dateien.length+')');
ok(!funde.length, 'Kein „du“ in den Eltern-Texten'+(funde.length?': '+funde.slice(0,8).join(', '):''));
ok(!befehle.length, 'Keine Befehle in der Du-Form'+(befehle.length?': '+befehle.slice(0,8).join(', '):''));
// Stichproben: die Stellen aus dem Ticket
const planer=fs.readFileSync(path.join(APP,'planer.html'),'utf8');
ok(/So bedient ihr die Karte/.test(planer) && /Tippt auf eine Station/.test(planer), 'Planer: „So bedient ihr die Karte“');
const party=fs.readFileSync(path.join(APP,'party.html'),'utf8');
ok((party.match(/Name und Alter stehen auf Einladung und Urkunden\./g)||[]).length===1, 'Assistent: Satz zu Name und Alter nur einmal');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
