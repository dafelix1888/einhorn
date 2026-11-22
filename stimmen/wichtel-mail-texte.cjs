// Wichtel-Erinnerung (UNICORN-139): Titel und Aufbau je Geschichte für die Tabelle wichtel_texte in server/supabase.sql.
// Quelle ist app/themen/wichtel/geschichten.json (Aufbau wie in der Eltern-Ansicht: 3 Schritte plus Bommel-Schritt).
// Neu erzeugen nach Änderungen an den Geschichten: node stimmen/wichtel-mail-texte.cjs > /tmp/x.sql, Block in supabase.sql ersetzen.
// tests/wichtel-mails.test.cjs prüft, dass der Block zur JSON passt.
// material: „Leg heute Abend bereit: …“ (Text von Marketer, MAR-74 4.4). Der Server weiß nicht, ob gekauft oder gebastelt
// wurde, deshalb beides: Name ohne Klammer und „oder“ der Selbstmach-Weg. Extras (freiwillig) bleiben weg.
function material(nr){
  const teile=M.artikel.filter(a=>a.nr===nr && !a.extra)
    .map(a=>a.name.replace(/\s*\([^)]*\)/g,'').trim()+(a.selbst ? ' (oder: '+a.selbst.replace(/^Normale /,'normale ')+')' : ''));
  teile.push('Brief von Oma Mooswinkel (ausgedruckt)');
  return teile.length>1 ? teile.slice(0,-1).join(', ')+' und '+teile[teile.length-1] : teile[0];
}
const path=require('path');
const G=require(path.join(__dirname,'../app/themen/wichtel/geschichten.json'));
const WK=require(path.join(__dirname,'../app/wichtel-kern.js'));
const M=require(path.join(__dirname,'../app/themen/wichtel/material.json'));
const q=s=>"'"+String(s).replace(/'/g,"''")+"'";
function block(){
  const zeilen=G.geschichten.map(g=>{
    const v=WK.vorbereitung({nr:g.nr, titel:g.titel, material:[]}, g);
    return '  ('+g.nr+', '+q(g.titel)+', '+q(JSON.stringify(v.aufbau))+'::jsonb, '+q(material(g.nr))+')';
  });
  return '-- wichtel_texte:anfang (erzeugt mit stimmen/wichtel-mail-texte.cjs)\n'
    +'insert into public.wichtel_texte (nr, titel, aufbau, material) values\n'+zeilen.join(',\n')
    +'\non conflict (nr) do update set titel = excluded.titel, aufbau = excluded.aufbau, material = excluded.material;\n-- wichtel_texte:ende';
}
if(require.main===module) process.stdout.write(block()+'\n'); else module.exports={block, material};
