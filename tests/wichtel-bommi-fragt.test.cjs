// Bommi fragt (UNICORN-218): Schluss-Seite lädt ein statt Aufgaben zu geben.
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const G=JSON.parse(fs.readFileSync(path.join(R,'app/themen/wichtel/geschichten.json'),'utf8'));
const liste=Array.isArray(G)?G:(G.geschichten||Object.values(G));
ok(liste.length===8, '8 Geschichten');
liste.forEach(g=>{
  const m=g.mitmachen||'';
  ok(/\?/.test(m), 'Nr. '+g.nr+': Bommi fragt ('+m+')');
  ok(!/feg|aufräum|fertig bau/i.test(m), 'Nr. '+g.nr+': keine Pflicht-Arbeit');
});
const kind=fs.readFileSync(path.join(R,'app/wichtel-kind.html'),'utf8');
ok(kind.includes('<small>Bommi fragt</small>') && !kind.includes('Heute mitmachen'), 'Kinder-Ansicht: Überschrift „Bommi fragt“');
const reg=/\.mitmachen small \{[^}]*\}/.exec(kind); ok(reg && !/uppercase|letter-spacing/.test(reg[0]), '„Bommi fragt“ normal geschrieben');
ok(!/\.mitmachen \{[^}]*border-left/.test(kind), 'Kasten ohne Seitenbalken');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
