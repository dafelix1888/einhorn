// Wichtel-Erinnerung (UNICORN-139): Titel und Aufbau je Geschichte für die Tabelle wichtel_texte in server/supabase.sql.
// Quelle ist app/themen/wichtel/geschichten.json (Aufbau wie in der Eltern-Ansicht: 3 Schritte plus Bommel-Schritt).
// Neu erzeugen nach Änderungen an den Geschichten: node stimmen/wichtel-mail-texte.cjs > /tmp/x.sql, Block in supabase.sql ersetzen.
// tests/wichtel-mails.test.cjs prüft, dass der Block zur JSON passt.
const path=require('path');
const G=require(path.join(__dirname,'../app/themen/wichtel/geschichten.json'));
const WK=require(path.join(__dirname,'../app/wichtel-kern.js'));
const q=s=>"'"+String(s).replace(/'/g,"''")+"'";
function block(){
  const zeilen=G.geschichten.map(g=>{
    const v=WK.vorbereitung({nr:g.nr, titel:g.titel, material:[]}, g);
    return '  ('+g.nr+', '+q(g.titel)+', '+q(JSON.stringify(v.aufbau))+'::jsonb)';
  });
  return '-- wichtel_texte:anfang (erzeugt mit stimmen/wichtel-mail-texte.cjs)\n'
    +'insert into public.wichtel_texte (nr, titel, aufbau) values\n'+zeilen.join(',\n')
    +'\non conflict (nr) do update set titel = excluded.titel, aufbau = excluded.aufbau;\n-- wichtel_texte:ende';
}
if(require.main===module) process.stdout.write(block()+'\n'); else module.exports={block};
