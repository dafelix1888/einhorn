// Stufe eines Abenteuers aus einer Quelle (UNICORN-353, HPM-2 G1 bis G4): window.Stand. Steht hier, weil Startadresse und
// Landingpages diese Datei schon laden; ohne Dateien, ohne tour.json. Den ganzen Stand (Zeile, Zählung, „Weiter“) bauen
// Party.stand (party.js) und WichtelKern.stand (wichtel-kern.js) darauf auf; alle Seiten zeigen nur, was diese liefern.
// Stufen: „laeuft“, „abschluss“ (zu Ende, Danke bzw. Abschluss noch offen, höchstens 7 Tage), „geschafft“.
(function(wurzel){
  'use strict';
  var TAG=864e5, STUNDEN=2, TAGE=7, LOESCHEN=30;
  var MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  function iso(s){ return typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function tagNr(s){ var t=s.split('-'); return Math.round(Date.UTC(+t[0], +t[1]-1, +t[2])/TAG); }
  function heuteIso(jetzt){ var d=new Date(jetzt); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  function plusIso(s, n){ var d=new Date((tagNr(s)+n)*TAG); return d.toISOString().slice(0,10); }
  function lang(s){ var t=s.split('-'); return (+t[2])+'. '+MONATE[+t[1]-1]; }
  // Schatzsuche (G2): zu Ende, wenn die Tour auf diesem Gerät beendet ist (tourEnde), sonst zwei Stunden nach Beginn.
  // Danach Abschluss offen, bis das Danke an die Gäste verschickt ist (erledigt.danke), höchstens 7 Tage nach der Party.
  function party(p, jetzt){
    jetzt=+(jetzt||Date.now());
    if(!p || !iso(p.datum)) return { stufe:'laeuft', ende:false };
    var beginn=new Date(p.datum+'T'+(/^\d{2}:\d{2}$/.test(p.start||'') ? p.start : '15:00')+':00').getTime();
    var ende=!!p.tourEnde || jetzt>beginn+STUNDEN*36e5;
    if(!ende) return { stufe:'laeuft', ende:false };
    var danke=!!(p.erledigt && p.erledigt.danke), nach=tagNr(heuteIso(jetzt))-tagNr(p.datum);
    return { stufe: !danke && nach<=TAGE ? 'abschluss' : 'geschafft', ende:true, danke:danke,
      gefeiert:'Gefeiert am '+lang(p.datum), loeschen:'wird am '+lang(plusIso(p.datum, LOESCHEN))+' gelöscht' };
  }
  // Gewählte Geschichten: die Auswahl plus 1 und 8 (wie WichtelKern.auswahl). Ohne Auswahl alle acht.
  function nummern(wahl){
    var m={1:true,8:true}; ((wahl && wahl.nr) || [1,2,3,4,5,6,7,8]).forEach(function(n){ n=+n; if(n>=1 && n<=8) m[n]=true; });
    return Object.keys(m).map(Number);
  }
  // Wichtel (G2): zu Ende, wenn alle gewählten Geschichten gesehen sind. Abschluss offen bis zum Feedback (sj.wichtel.feedback),
  // höchstens 7 Tage nach dem Tag der letzten Geschichte (Finale, Nr. 8; liegt der Tag noch vorn, zählt er trotzdem).
  function wichtel(wahl, gespielt, feedback, heute){
    var g=(gespielt||[]).map(Number), nrs=nummern(wahl), n=nrs.filter(function(x){ return g.indexOf(x)>=0; }).length;
    if(n<nrs.length) return { stufe:'laeuft', ende:false, gesehen:n, von:nrs.length };
    var letzter=wahl && wahl.eigene && iso(wahl.eigene[8]) ? wahl.eigene[8] : wahl && iso(wahl.letzter) ? wahl.letzter : null;
    var frist=!letzter || !iso(heute) || tagNr(heute)-tagNr(letzter)<=TAGE;
    return { stufe: !feedback && frist ? 'abschluss' : 'geschafft', ende:true, gesehen:n, von:nrs.length };
  }
  var S={ party:party, wichtel:wichtel, STUNDEN:STUNDEN, TAGE:TAGE };
  if(typeof module!=='undefined' && module.exports) module.exports.Stand=S; else wurzel.Stand=S;
})(this);

// Weitermachen (UNICORN-346, HPM-2 A9): je Abenteuer merken, wann es zuletzt benutzt wurde, und für alle Seiten
// die letzte Stelle jedes begonnenen Abenteuers liefern, zuletzt Benutztes zuerst.
// Gemerkt wird beim Öffnen einer Eltern-Seite (Planer, Party, Wichtel) in sj.zuletzt: { <thema>: <Zeit in ms> }.
// Adressen sind relativ zu /app/. Startadresse, Übersicht und Landingpages nutzen liste() (UNICORN-347, MAR-150).
(function(wurzel){
  'use strict';
  var ZULETZT='sj.zuletzt';
  function speicher(){ try{ return wurzel.localStorage || null; }catch(e){ return null; } }
  function lies(k){ var s=speicher(); if(!s) return null; try{ return JSON.parse(s.getItem(k)||'null'); }catch(e){ return null; } }
  function gueltig(id){ return typeof id==='string' && /^[a-z0-9-]+$/.test(id); }
  function zeiten(){ var z=lies(ZULETZT); return z && typeof z==='object' && !Array.isArray(z) ? z : {}; }
  function merken(id, jetzt){
    if(!gueltig(id)) return;
    var s=speicher(); if(!s) return;
    var z=zeiten(); z[id]=+(jetzt||Date.now());
    try{ s.setItem(ZULETZT, JSON.stringify(z)); }catch(e){}
  }
  function heute(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  // Stufe aus stand.js (UNICORN-353, HPM-2 G3): Geschaffte Abenteuer stehen nicht in der Liste, Abschluss offen führt dorthin.
  function S(){ return wurzel.Stand || null; }
  // Wichtel begonnen: nach „Los geht's“ (Schritt > 0) oder schon etwas gespielt.
  function wichtel(){
    var w=lies('sj.wichtel'), g=lies('sj.wichtel.gespielt')||[], fb=!!lies('sj.wichtel.feedback');
    if(!(w && +w.schritt>0) && !(Array.isArray(g) && g.length)) return null;
    var text='Begonnen', W=wurzel.WichtelKern, st=null;
    if(W && W.stand){ try{ st=W.stand(w, g, heute(), fb); if(st && st.text) text=st.text; }catch(e){} }
    else if(S()){ try{ st=S().wichtel(w && w.nr && w.erster && w.letzter ? w : null, g, fb, heute()); }catch(e){} }
    if(st && st.stufe==='geschafft') return null;
    return { id:'wichtel', titel:'Wichtel Bommi', text:text, adresse:'wichtel.html' };
  }
  // Schatzsuchen: mit Party oder begonnener Route (mehr als eine Station) weiter auf der Party-Seite.
  // Party zu Ende, Danke noch offen: weiter zum Danke (#nach-der-party). Geschafft: nicht in der Liste.
  function schatzsuchen(){
    var s=speicher(), l=[], ids=[]; if(!s) return l;
    try{
      for(var i=0;i<s.length;i++){ var k=s.key(i), m=/^sj\.(party|plan)\.([a-z0-9-]+)$/.exec(k||''); if(m && ids.indexOf(m[2])<0) ids.push(m[2]); }
    }catch(e){ return l; }
    // Feste Reihenfolge wie bisher, wenn nichts gemerkt ist: erst Abenteuer mit Party, dann mit Route.
    var mitParty=[], mitRoute=[];
    ids.forEach(function(id){
      var pa=lies('sj.party.'+id), pl=lies('sj.plan.'+id);
      if(pa && pa.thema){
        var st=S() ? S().party(pa) : {stufe:'laeuft'};
        if(st.stufe==='abschluss') mitParty.push({ id:id, text:'Party gefeiert · als Nächstes: Danke an die Gäste', adresse:'party.html?thema='+id+'#nach-der-party' });
        else if(st.stufe!=='geschafft') mitParty.push({ id:id, text:pa.datum===heute() ? 'Heute ist Partytag' : 'Party geplant', adresse:'party.html?thema='+id });
      }
      else if(pl && pl.stationen && pl.stationen.length>1) mitRoute.push(pl.weg==='schnell' ? (pl.gedruckt ? { id:id, text:'Route geplant · als Nächstes: Tour starten', adresse:'vorlesen.html?thema='+id+'&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen') }   // Schnellstart (UNICORN-492)
          : { id:id, text:'Route geplant · als Nächstes: Ausdrucken', adresse:'papier.html?thema='+id+'&schnell=1&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen') })
        : pl.mitKarte && !pl.kartenDa && pl.variante!=='c' ? { id:id, text:'Route geplant · als Nächstes: Karten', adresse:'papier.html?thema='+id+'&teil=route' }   // wie Party.nachRoute (UNICORN-478)
        : { id:id, text:'Route geplant · als Nächstes: Party', adresse:'party.html?thema='+id });
    });
    return mitParty.concat(mitRoute);
  }
  // Alle begonnenen Abenteuer mit letzter Stelle, zuletzt Benutztes zuerst. Ohne gemerkte Zeit: Party, Route, Wichtel.
  function liste(){
    var z=zeiten(), l=schatzsuchen(), w=wichtel(); if(w) l.push(w);
    l.forEach(function(x, i){ x.zeit=+z[x.id]||0; x.rang=i; });
    l.sort(function(a,b){ return (b.zeit-a.zeit) || (a.rang-b.rang); });
    l.forEach(function(x){ delete x.rang; });
    return l;
  }
  function erstes(){ return liste()[0] || null; }
  // Beim Öffnen einer Eltern-Seite von selbst merken.
  function seite(){
    try{
      var p=wurzel.location && wurzel.location.pathname || '';
      if(/\/wichtel\.html$/.test(p)) return 'wichtel';
      if(/\/(planer|party)\.html$/.test(p)) return new URLSearchParams(wurzel.location.search).get('thema') || 'einhorn';
    }catch(e){}
    return null;
  }
  var WM={ merken:merken, liste:liste, erstes:erstes, seite:seite, ZULETZT:ZULETZT };
  if(typeof module!=='undefined' && module.exports){ WM.Stand=module.exports.Stand; module.exports=WM; }
  else {
    wurzel.Weitermachen=WM; var s=seite();
    if(s){
      // Wechsel zu einem anderen Abenteuer (UNICORN-350): zuletzt benutzt war ein anderes. Gemeldet nach dem Laden, wenn Konto.mkMelden da ist.
      var z=zeiten(), von=null, t=0; for(var k in z) if(gueltig(k) && +z[k]>t){ t=+z[k]; von=k; }
      merken(s);
      if(von && von!==s && wurzel.addEventListener) wurzel.addEventListener('load', function(){
        var K=wurzel.Konto; if(K && K.mkMelden) try{ K.mkMelden('abenteuer_gewechselt', {thema:s, von:von, nach:s}); }catch(e){}
      });
    }
  }
})(this);
