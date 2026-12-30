// Konto selbst löschen (UNICORN-539): die Regeln, ohne Datenbank und ohne Netz. index.ts gibt die echte Umgebung dazu,
// tests/konto-loeschen.test.cjs eine nachgebaute.
//
// Gelöscht wird immer nur das Konto, dem die mitgeschickte Anmeldung gehört. Eine Kennung aus der Anfrage wird nie gelesen.
// Alles andere hängt in der Datenbank am Konto und geht mit (on delete cascade): Partys, Links, Antworten, Rückmeldungen, Namens-Sätze,
// Wichtel-Plan. Belege für Käufe bleiben ohne Konto stehen (on delete set null, § 147 AO).
(function(g){
  'use strict';
  function antwort(status, daten){ return {status:status, daten:daten}; }

  // anfrage: {roh, kopf(name)}
  // u.nutzer(jwt) → {id} (gültige Anmeldung) | {weg:true} (Anmeldung echt, Konto gibt es nicht mehr) | null (ungültig oder abgelaufen)
  // u.loeschen(id) → true, wenn das Konto danach weg ist; sonst wirft es
  async function bearbeiten(anfrage, u){
    var b; try{ b=JSON.parse(anfrage.roh||'{}'); }catch(e){ return antwort(400, {fehler:'Anfrage unlesbar'}); }
    if(!b || typeof b!=='object' || b.aktion!=='loeschen') return antwort(400, {fehler:'Unbekannte Aktion'});
    if(b.bestaetigt!==true) return antwort(400, {fehler:'Bitte bestätigen'});          // das Häkchen in der App
    var m=/^Bearer\s+(\S+)$/i.exec(String(anfrage.kopf('authorization')||''));
    var n=m ? await u.nutzer(m[1]) : null;
    if(n && n.weg===true) return antwort(200, {ok:true, schon:true});                    // zweiter Tipp oder schon auf einem anderen Gerät gelöscht
    if(!n || !n.id) return antwort(401, {fehler:'Bitte anmelden'});
    if((await u.loeschen(n.id))!==true) throw new Error('nicht gelöscht');
    return antwort(200, {ok:true});
  }

  g.KontoKern={bearbeiten:bearbeiten};
  if(typeof module!=='undefined' && module.exports) module.exports=g.KontoKern;
})(typeof globalThis!=='undefined' ? globalThis : this);
