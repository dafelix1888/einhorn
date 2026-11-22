// Wichtel Bommi (UNICORN-145): schreibt app/themen/wichtel/dateien.json mit Größe und Stand (sha256, 12 Zeichen) jeder Datei,
// die „Alles herunterladen“ aufs Gerät holt. Nach jedem neuen oder getauschten Bild, Ton, Video oder PDF neu laufen lassen:
//   node stimmen/wichtel-dateien.cjs
// Der Test tests/wichtel-laden.test.cjs meldet, wenn die Datei nicht mehr stimmt.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const APP=path.join(__dirname,'..','app');
const WK=require(path.join(APP,'wichtel-kern.js')), WL=require(path.join(APP,'wichtel-laden.js'));

function erzeugen(){
  const dateien={};
  for(const x of WL.liste([1,2,3,4,5,6,7,8], WK, null)){
    if(x.seite) continue;
    const p=path.join(APP, x.u); if(!fs.existsSync(p)) continue;
    const b=fs.readFileSync(p);
    dateien[x.u]=[b.length, crypto.createHash('sha256').update(b).digest('hex').slice(0,12)];
  }
  return JSON.stringify({ hinweis:'Erzeugt mit node stimmen/wichtel-dateien.cjs (UNICORN-145). Nicht von Hand ändern.', dateien }, null, 1)+'\n';
}
module.exports={ erzeugen, ziel:path.join(APP,'themen','wichtel','dateien.json') };
if(require.main===module){ fs.writeFileSync(module.exports.ziel, erzeugen()); console.log('geschrieben: app/themen/wichtel/dateien.json'); }
