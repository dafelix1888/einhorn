// Anpassen mit Leitplanken: Kern, der rechnet und prüft (UNICORN-13). Noch von keiner Seite geladen.
// Läuft ohne Browser, damit App und Server später dieselben Grenzen prüfen (wie namen-kern.js, ADR-28).
//
//  * Ein Wunsch der Eltern = eine Neuerzeugung. Ein Paket hat PAKET Neuerzeugungen.
//  * Je Wunsch: höchstens WUNSCH_LAENGE Zeichen Eingabe, MAX_STATIONEN Stationen, MAX_FIGUREN Figuren,
//    MAX_ZEICHEN neu gesprochene Zeichen. Je Party höchstens MAX_BONUS Bonus-Stationen.
//  * Geändert werden nur gesprochene Sätze (FELDER). Reihenfolge, Rätsel, Utensilien und
//    Sicherheitshinweise bleiben fest: Alles andere in der Tour fasst „anwenden“ nicht an.
//  * Vor dem Vertonen sind FREI_KORREKTUREN Korrekturen am Text frei.
//
// Eine Änderung sieht so aus (kommt später von der KI, hier nur geprüft):
//   {saetze:[{station:1, feld:'say', text:'…', figur:'funkel'}], bonus:[{titel:'…', text:'…', figur:'funkel'}]}
(function(g){
  'use strict';
  var PAKET=3, WUNSCH_LAENGE=500, MAX_STATIONEN=3, MAX_FIGUREN=2, MAX_ZEICHEN=2000, MAX_BONUS=2, FREI_KORREKTUREN=2;
  var FELDER=['seek','say','say2','after'];   // gesprochene Sätze einer Station
  var PLATZ=/\{[a-zäöü]+\}/gi;

  function sauber(s){ return String(s==null?'':s).normalize('NFC').trim().replace(/\s+/g,' '); }
  function platzhalter(s){ return (String(s||'').match(PLATZ)||[]).slice().sort().join(','); }

  // Leer = in Ordnung, sonst ein Satz für die Eltern.
  function pruefeWunsch(s){
    s=sauber(s);
    if(!s) return 'Bitte schreibt, was ihr ändern möchtet.';
    if(s.length>WUNSCH_LAENGE) return 'Bitte kürzer: höchstens '+WUNSCH_LAENGE+' Zeichen, so lang wie eine kurze Nachricht.';
    return '';
  }

  // Stand eines Pakets: {neu: genutzte Neuerzeugungen, bonus: Bonus-Stationen der Party, korrekturen: am laufenden Wunsch}
  function uebrig(stand){ return Math.max(0, PAKET-Math.max(0, (stand&&stand.neu)||0)); }
  function bonusUebrig(stand){ return Math.max(0, MAX_BONUS-Math.max(0, (stand&&stand.bonus)||0)); }
  function korrekturenUebrig(stand){ return Math.max(0, FREI_KORREKTUREN-Math.max(0, (stand&&stand.korrekturen)||0)); }

  // Umfang einer Änderung: welche Stationen, welche Figuren, wie viele gesprochene Zeichen, wie viele Bonus-Stationen.
  function umfang(aenderung){
    var a=aenderung||{}, st={}, fi={}, z=0, s=a.saetze||[], b=a.bonus||[];
    for(var i=0;i<s.length;i++){ st[s[i].station]=1; if(s[i].figur) fi[s[i].figur]=1; z+=sauber(s[i].text).length; }
    for(var j=0;j<b.length;j++){ if(b[j].figur) fi[b[j].figur]=1; z+=sauber(b[j].text).length; }
    return {stationen:Object.keys(st).length, figuren:Object.keys(fi).length, zeichen:z, bonus:b.length};
  }

  // Prüft eine Änderung gegen Tour und Stand. fehler ist leer, wenn alles innerhalb der Leitplanken liegt.
  function pruefeAenderung(tour, aenderung, stand){
    var a=aenderung||{}, s=a.saetze||[], b=a.bonus||[], f=[], u=umfang(a), gesehen={};
    var stationen=(tour&&tour.stationen)||[], figuren=((tour&&tour.figuren)||[]).map(function(x){ return x.id; });
    function fehl(t){ if(f.indexOf(t)<0) f.push(t); }
    if(!s.length && !b.length) fehl('Es wurde nichts geändert.');
    if(uebrig(stand)<1) fehl('Das Paket ist aufgebraucht.');
    for(var i=0;i<s.length;i++){
      var x=s[i], st=stationen[x.station], text=sauber(x.text), ort=x.station+'.'+x.feld;
      if(!st || Math.floor(x.station)!==x.station){ fehl('Diese Station gibt es nicht.'); continue; }
      if(FELDER.indexOf(x.feld)<0){ fehl('Rätsel, Reihenfolge, Material und Sicherheitshinweise bleiben, wie sie sind.'); continue; }
      if(typeof st[x.feld]!=='string' || !st[x.feld]){ fehl('An dieser Stelle wird nichts gesprochen.'); continue; }
      if(gesehen[ort]) fehl('Ein Satz wurde doppelt geändert.');
      gesehen[ort]=1;
      if(!text) fehl('Ein Satz ist leer.');
      if(platzhalter(text)!==platzhalter(st[x.feld])) fehl('Ein Platzhalter im Satz fehlt oder ist neu.');
      if(x.figur && figuren.indexOf(x.figur)<0) fehl('Diese Figur gibt es in der Geschichte nicht.');
    }
    for(var j=0;j<b.length;j++){
      if(!sauber(b[j].titel) || !sauber(b[j].text)) fehl('Eine Bonus-Station braucht einen Namen und einen Text.');
      if(PLATZ.test(String(b[j].text||''))) fehl('Ein Platzhalter im Satz fehlt oder ist neu.');
      PLATZ.lastIndex=0;
      if(b[j].figur && figuren.indexOf(b[j].figur)<0) fehl('Diese Figur gibt es in der Geschichte nicht.');
    }
    if(u.stationen>MAX_STATIONEN) fehl('Höchstens '+MAX_STATIONEN+' Stationen je Wunsch.');
    if(u.figuren>MAX_FIGUREN) fehl('Höchstens '+MAX_FIGUREN+' Figuren je Wunsch.');
    if(u.zeichen>MAX_ZEICHEN) fehl('Höchstens '+MAX_ZEICHEN+' gesprochene Zeichen je Wunsch.');
    if(u.bonus>bonusUebrig(stand)) fehl('Höchstens '+MAX_BONUS+' Bonus-Stationen je Party.');
    return {ok:!f.length, fehler:f, umfang:u};
  }

  // Für die Prüfung durch die Eltern: je geändertem Satz alt und neu nebeneinander.
  function unterschiede(tour, aenderung){
    var s=(aenderung&&aenderung.saetze)||[], b=(aenderung&&aenderung.bonus)||[], l=[];
    for(var i=0;i<s.length;i++){
      var st=tour.stationen[s[i].station]||{};
      l.push({station:s[i].station, titel:st.title||st.name||'', feld:s[i].feld, alt:st[s[i].feld]||'', neu:sauber(s[i].text)});
    }
    for(var j=0;j<b.length;j++) l.push({bonus:true, titel:sauber(b[j].titel), feld:'say', alt:'', neu:sauber(b[j].text)});
    return l;
  }

  // Gibt eine Kopie der Tour mit den neuen Sätzen zurück. Bonus-Stationen stehen daneben in „bonus“,
  // die Liste der Stationen und ihre Reihenfolge bleiben unberührt. Ohne gültige Prüfung: null.
  function anwenden(tour, aenderung, stand){
    if(!pruefeAenderung(tour, aenderung, stand).ok) return null;
    var neu=JSON.parse(JSON.stringify(tour)), s=aenderung.saetze||[], b=aenderung.bonus||[];
    for(var i=0;i<s.length;i++) neu.stationen[s[i].station][s[i].feld]=sauber(s[i].text);
    if(b.length) neu.bonus=(neu.bonus||[]).concat(b.map(function(x){ return {titel:sauber(x.titel), text:sauber(x.text), figur:x.figur||null}; }));
    return neu;
  }

  // Stand nach einem vertonten Wunsch: eine Neuerzeugung weniger, Korrekturen wieder frei.
  function verbuchen(stand, aenderung){
    var st=stand||{};
    return {neu:((st.neu)||0)+1, bonus:((st.bonus)||0)+(((aenderung&&aenderung.bonus)||[]).length), korrekturen:0};
  }

  // Kostenseite (Vorgabe Strategist in UNICORN-13): Was kostet ein Wunsch, was bleibt vom Paket?
  // Alle Sätze kommen von außen (STRAT-8), hier steht kein Preis. Beträge in Euro.
  //   p = {jeZeichen: Vertonung je gesprochenem Zeichen, kiJeAnfrage: KI-Text je Anfrage}
  function kostenWunsch(zeichen, korrekturen, p){
    var z=Math.min(Math.max(0, zeichen||0), MAX_ZEICHEN), k=Math.min(Math.max(0, korrekturen||0), FREI_KORREKTUREN);
    return z*p.jeZeichen + (1+k)*p.kiJeAnfrage;
  }
  //   q = p + {preis: brutto, mwst: z. B. 0.19, gebuehrAnteil, gebuehrFest: Bezahlanbieter}
  // Rechnet den teuersten Fall: alle Wünsche voll ausgeschöpft, jede freie Korrektur genutzt.
  function marge(q){
    var netto=q.preis/(1+(q.mwst||0)), gebuehr=q.preis*(q.gebuehrAnteil||0)+(q.gebuehrFest||0);
    var kosten=PAKET*kostenWunsch(MAX_ZEICHEN, FREI_KORREKTUREN, q);
    return {netto:netto, gebuehr:gebuehr, kosten:kosten, bleibt:netto-gebuehr-kosten, anteil:(netto-gebuehr-kosten)/netto};
  }

  g.AnpassenKern={PAKET:PAKET, WUNSCH_LAENGE:WUNSCH_LAENGE, MAX_STATIONEN:MAX_STATIONEN, MAX_FIGUREN:MAX_FIGUREN, MAX_ZEICHEN:MAX_ZEICHEN,
    MAX_BONUS:MAX_BONUS, FREI_KORREKTUREN:FREI_KORREKTUREN, FELDER:FELDER, sauber:sauber, pruefeWunsch:pruefeWunsch, uebrig:uebrig,
    bonusUebrig:bonusUebrig, korrekturenUebrig:korrekturenUebrig, umfang:umfang, pruefeAenderung:pruefeAenderung,
    unterschiede:unterschiede, anwenden:anwenden, verbuchen:verbuchen, kostenWunsch:kostenWunsch, marge:marge};
})(typeof globalThis!=='undefined' ? globalThis : this);
