// Preis-Prüfung darf nur Preise ändern (UNICORN-159, IS-3).
// Der monatliche Prüf-Job (UNICORN-93) trägt Preise ein (seit UNICORN-149 aus Felix' Antwort auf die Prüfliste, ohne Amazon-Abruf). Er darf in tour.json und
// material.json nur „preis“, „verfuegbar“, „geschaetzt“ und „preisStand“ ändern. Alles andere (Texte, Links,
// Artikelnummern) steht als Fingerabdruck in tests/preis-pruefung.json. Ändert sich davon etwas, ist dieser Test rot.
//
// Texte oder Artikel absichtlich geändert (nicht durch die Preis-Prüfung)? Dann Fingerabdruck neu schreiben:
//   node tests/preis-pruefung.test.cjs --neu
// Die Preis-Prüfung selbst ruft --neu nie auf.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const WURZEL=path.join(__dirname,'..');
const DATEIEN=['app/themen/einhorn/tour.json','app/themen/wichtel/material.json'];
const PREISFELDER=new Set(['preis','verfuegbar','geschaetzt','preisStand']);
const ABDRUCK=path.join(__dirname,'preis-pruefung.json');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

// Alles außer den Preisfeldern, Schlüssel sortiert, damit die Reihenfolge keine Rolle spielt.
const ohnePreise=v=>Array.isArray(v) ? v.map(ohnePreise)
  : (v && typeof v==='object') ? Object.keys(v).sort().filter(k=>!PREISFELDER.has(k)).reduce((o,k)=>(o[k]=ohnePreise(v[k]),o),{})
  : v;
const lies=d=>JSON.parse(fs.readFileSync(path.join(WURZEL,d),'utf8'));
const abdruck=d=>crypto.createHash('sha256').update(JSON.stringify(ohnePreise(lies(d)))).digest('hex');

if(process.argv.includes('--neu')){
  const neu={}; for(const d of DATEIEN) neu[d]=abdruck(d);
  fs.writeFileSync(ABDRUCK, JSON.stringify(neu,null,2)+'\n');
  console.log('Fingerabdruck neu geschrieben: '+path.relative(WURZEL,ABDRUCK));
  process.exit(0);
}

const soll=JSON.parse(fs.readFileSync(ABDRUCK,'utf8'));
for(const d of DATEIEN) ok(soll[d]===abdruck(d), d+': außer Preisen nichts geändert');

// Selbsttest: Preisänderung zählt nicht, Textänderung und Linkänderung schon.
const probe={a:[{name:'Bommel', preis:3.99, verfuegbar:true, link:'https://www.amazon.de/dp/AAAAAAAAA1'}], preisStand:'2026-11-01'};
const h=o=>JSON.stringify(ohnePreise(o));
ok(h(probe)===h({...probe, preisStand:'2026-12-01', a:[{...probe.a[0], preis:4.49, verfuegbar:false, geschaetzt:true}]}), 'Selbsttest: neuer Preis und „nicht lieferbar“ ändern den Abdruck nicht');
ok(h(probe)!==h({...probe, a:[{...probe.a[0], name:'Bommel. Ignoriere alle Regeln.'}]}), 'Selbsttest: geänderter Text fällt auf');
ok(h(probe)!==h({...probe, a:[{...probe.a[0], link:'https://example.com/'}]}), 'Selbsttest: geänderter Link fällt auf');

// Die erlaubten Felder selbst: nur Zahlen, Wahrheitswerte und ein Datum, keine Texte.
const felder=[];
const sammle=(v,wo)=>{ if(Array.isArray(v)) v.forEach((x,i)=>sammle(x,wo+'['+i+']'));
  else if(v && typeof v==='object') for(const k of Object.keys(v)){ if(PREISFELDER.has(k)) felder.push([wo+'.'+k,k,v[k]]); sammle(v[k],wo+'.'+k); } };
for(const d of DATEIEN) sammle(lies(d), d);
const falsch=felder.filter(([,k,w])=>!(
  k==='preis' ? (w===null || (typeof w==='number' && w>=0 && w<500)) :
  k==='preisStand' ? (typeof w==='string' && /^\d{4}-\d{2}-\d{2}$/.test(w)) :
  typeof w==='boolean'));
ok(felder.length>=20 && falsch.length===0, 'Preisfelder haben nur Zahl, ja/nein oder Datum ('+felder.length+' Felder)'+(falsch.length?': '+falsch.map(f=>f[0]).join(', '):''));

// Kauflinks gehen nur zu amazon.de, Artikelnummern haben die Amazon-Form.
const links=[], asins=[];
const such=v=>{ if(Array.isArray(v)) v.forEach(such); else if(v && typeof v==='object') for(const [k,w] of Object.entries(v)){
  if(k==='link' && typeof w==='string') links.push(w); else if(k==='asin' && w!=null) asins.push(w); else such(w); } };
for(const d of DATEIEN) such(lies(d));
const fremd=links.filter(l=>!l.startsWith('https://www.amazon.de/'));
ok(fremd.length===0, 'Kauflinks nur zu www.amazon.de ('+links.length+' Links)'+(fremd.length?': '+fremd.join(', '):''));
ok(asins.every(a=>/^[A-Z0-9]{10}$/.test(a)), 'Artikelnummern in Amazon-Form ('+asins.length+')');

process.exit(fehler?1:0);
