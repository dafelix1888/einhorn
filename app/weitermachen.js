// Stufe eines Abenteuers aus einer Quelle (UNICORN-353, HPM-2 G1 bis G4): window.Stand. Steht hier, weil Startadresse und
// Landingpages diese Datei schon laden; ohne Dateien, ohne tour.json. Den ganzen Stand (Zeile, Zählung, „Weiter“) bauen
// Party.stand (party.js) und WichtelKern.stand (wichtel-kern.js) darauf auf; alle Seiten zeigen nur, was diese liefern.
// Stufen: „laeuft“, „abschluss“ (nur Party: gefeiert, das Danke an die Gäste noch offen, höchstens 7 Tage), „geschafft“.
// Was durchgeklickt ist, schließt sich von selbst (UNICORN-495): Wichtel nach der letzten Geschichte, Schnellstart nach der letzten Station.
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
  // Danach Abschluss offen, bis das Danke an die Gäste verschickt ist (erledigt.danke) oder die Eltern ohne Danke abschließen
  // (abgeschlossen, UNICORN-495), höchstens 7 Tage nach der Party.
  // „Tour startet“ später als „Gäste kommen“ (bis 4 Stunden, wie Party.tourUhr): Die zwei Stunden zählen ab dem Tourstart (UNICORN-508).
  function minuten(s){ var t=/^(\d{2}):(\d{2})$/.exec(s||''); return t ? +t[1]*60+ +t[2] : null; }
  // Gespielt (UNICORN-508): am Partytag oder danach. Am Tag davor nur, bis der Partytag da ist (vorgezogen, sonst war es eine Probe).
  // Noch früher haben die Eltern nur durchgetippt, und nach einem neuen Datum gehört das alte Ende zur alten Feier.
  function gespielt(p, heute){
    if(!p.tourEnde) return false;
    var d=new Date(p.tourEnde); if(isNaN(d)) return true;
    var vor=tagNr(p.datum)-tagNr(heuteIso(d));
    return vor<=0 || (vor===1 && (heute<p.datum || !!p.abgeschlossen || !!(p.erledigt && p.erledigt.danke)));
  }
  function party(p, jetzt){
    jetzt=+(jetzt||Date.now());
    if(!p || !iso(p.datum)) return { stufe:'laeuft', ende:false };
    var von=minuten(p.start)!=null ? p.start : '15:00', warten=minuten(p.tourStart)==null ? 0 : minuten(p.tourStart)-minuten(von);
    var beginn=new Date(p.datum+'T'+von+':00').getTime()+(warten>0 && warten<=240 ? warten*6e4 : 0);
    var ende=gespielt(p, heuteIso(jetzt)) || jetzt>beginn+STUNDEN*36e5;
    if(!ende) return { stufe:'laeuft', ende:false };
    var danke=!!(p.erledigt && p.erledigt.danke), nach=tagNr(heuteIso(jetzt))-tagNr(p.datum);
    return { stufe: !danke && !p.abgeschlossen && nach<=TAGE ? 'abschluss' : 'geschafft', ende:true, danke:danke,
      gefeiert:'Gefeiert am '+lang(p.datum), loeschen:'wird am '+lang(plusIso(p.datum, LOESCHEN))+' gelöscht' };
  }
  // Schnellstart ohne Party (UNICORN-495): läuft, bis die letzte Station vorgelesen ist (vorlesen.html schreibt plan.geschafft), dann „geschafft“.
  // Ausdrucken geht immer, auch danach. Route ohne Schnellstart (Entwurf): null.
  function schnell(pl){
    if(!pl || pl.weg!=='schnell') return null;
    var ort='&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen'), r={ drucken:'papier.html?thema='+pl.thema+'&schnell=1'+ort, tour:'vorlesen.html?thema='+pl.thema+ort };
    if(pl.geschafft){ var d=new Date(pl.geschafft); r.stufe='geschafft'; r.ende=true; r.text='Gespielt'+(isNaN(d) ? '' : ' am '+lang(heuteIso(d))); r.weiter={text:'Ausdrucken', ziel:r.drucken}; }
    else { r.stufe='laeuft'; r.ende=false; r.titel=pl.gedruckt ? 'Tour starten' : 'Ausdrucken'; r.text='als Nächstes: '+r.titel; r.weiter={text:r.titel, ziel:pl.gedruckt ? r.tour : r.drucken}; }
    return r;
  }
  // ---------- Route ohne Party (UNICORN-545): ein Wort je Stand ----------
  // Menü der Startseite (Weitermachen.liste), Start, „Meine Abenteuer“ und „Alle Abenteuer“ nennen genau diesen Text. Titel und Ziel wie Party.nachRoute
  // (tests/neuling.test.cjs vergleicht beide). strasse und laenge stehen auf den Karten, damit man zwei Entwürfe unterscheiden kann.
  function laenge(m){ m=Math.round(+m||0); return m<1000 ? m+' m' : (Math.round(m/100)/10).toString().replace('.', ',')+' km'; }
  // Nur die Straße aus „Musterweg 1, 12345 Musterstadt“. Text aus einem Eingabefeld: Wer ihn zeigt, muss ihn maskieren.
  function strasse(pl){
    var a=typeof pl.adresse==='string' ? pl.adresse : ''; if(!a.trim() || a.trim()==='Mein Standort') return '';
    var t=a.split(',').map(function(x){ return x.replace(/\s+/g,' ').trim(); }).filter(function(x){ return x && !/^\d{5}(\s|$)/.test(x); });
    return t.filter(function(x){ return /\D\d+\s?[a-z]?$/i.test(x); })[0] || t[0] || a.trim();
  }
  function route(pl, id){
    if(!pl) return null;
    var th=id||pl.thema, innen=pl.variante==='c', sn=schnell(Object.assign({}, pl, {thema:th})), r;
    if(sn) r={ titel:sn.titel, ziel:sn.weiter.ziel };
    else if(pl.offen) r={ titel:'Papier oder Tablet', ziel:'papier.html?thema='+th+'&teil=route&ort='+(innen ? 'drinnen' : 'draussen') };   // von der Startseite (UNICORN-540)
    else if(pl.mitKarte && !pl.kartenDa && !innen) r={ titel:'Karten', ziel:'papier.html?thema='+th+'&teil=route' };   // UNICORN-478
    else r={ titel:'Party', ziel:'party.html?thema='+th };
    r.ende=!!(sn && sn.ende); r.text=r.ende ? sn.text : (innen ? 'Drinnen' : 'Route geplant')+' · als Nächstes: '+r.titel;
    r.strasse=innen ? '' : strasse(pl); r.laenge=!innen && +pl.strecke>0 ? laenge(pl.strecke)+' bis zum Ziel' : '';
    return r;
  }
  // Gewählte Geschichten: die Auswahl plus 1 und 8 (wie WichtelKern.auswahl). Ohne Auswahl alle acht.
  function nummern(wahl){
    var m={1:true,8:true}; ((wahl && wahl.nr) || [1,2,3,4,5,6,7,8]).forEach(function(n){ n=+n; if(n>=1 && n<=8) m[n]=true; });
    return Object.keys(m).map(Number);
  }
  // Wichtel (G2, G3): zu Ende, wenn alle gewählten Geschichten gesehen sind oder der Tag der letzten gewählten Geschichte
  // (Finale, Nr. 8) vorbei ist (UNICORN-454). Dann ist sie sofort geschafft (Felix, 28.12., UNICORN-495): Es gibt nichts mehr abzuhaken,
  // die Frage nach dem Feedback steht weiter auf der Wichtel-Seite. Offene Geschichten bleiben dort abspielbar.
  // finale: Tag der letzten Geschichte, wie der Zeitplan ihn rechnet (wichtelStand); ohne Angabe eigene[8], sonst letzter.
  function wichtel(wahl, gespielt, heute, finale){
    var g=(gespielt||[]).map(Number), nrs=nummern(wahl), n=nrs.filter(function(x){ return g.indexOf(x)>=0; }).length;
    var letzter=iso(finale) ? finale : wahl && wahl.eigene && iso(wahl.eigene[8]) ? wahl.eigene[8] : wahl && iso(wahl.letzter) ? wahl.letzter : null;
    var vorbei=!!letzter && iso(heute) && heute>letzter;
    if(n<nrs.length && !vorbei) return { stufe:'laeuft', ende:false, gesehen:n, von:nrs.length };
    return { stufe:'geschafft', ende:true, gesehen:n, von:nrs.length };
  }
  // ---------- Wichtel-Zeitplan und Stand (UNICORN-454, G1) ----------
  // Steht hier statt in wichtel-kern.js, damit die Startadresse (Seite von Marketer, lädt nur diese Datei) denselben Stand
  // zeigt wie die Übersicht. WichtelKern reicht diese Funktionen nur weiter.
  var WOCHE=['So','Mo','Di','Mi','Do','Fr','Sa'];
  function gueltig(s){ return iso(s) && !isNaN(tagNr(s)); }
  function abstand(a, b){ return tagNr(b)-tagNr(a); }
  function kurz(s){ var x=new Date(tagNr(s)*TAG); return WOCHE[x.getUTCDay()]+' '+x.getUTCDate()+'.'+(x.getUTCMonth()+1)+'.'; }
  // Vier Adventssonntage: der vierte ist der letzte Sonntag vor dem 25. Dezember.
  function advent(jahr){
    var w=new Date(tagNr(jahr+'-12-24')*TAG), vierter=plusIso(jahr+'-12-24', -w.getUTCDay());
    return [plusIso(vierter,-21), plusIso(vierter,-14), plusIso(vierter,-7), vierter];
  }
  // Nr. 1 und Nr. 8 sind immer dabei.
  function auswahl(nrs){ return nummern({nr:nrs||[]}).sort(function(a,b){ return a-b; }); }
  // Tage verteilen: gleichmäßig vom ersten bis zum letzten Tag, oder (Advent) erster Tag und dann die Adventssonntage.
  function tage(nrs, o){
    var n=nrs.length, erg={}, erster=o.erster, letzter=o.letzter;
    if(o.sonntage){
      var so=advent(+erster.slice(0,4)).filter(function(s){ return s>erster; });
      if(so.length>=n-1){ erg[nrs[0]]=erster; for(var i=1;i<n;i++) erg[nrs[i]]=so[so.length-(n-1)+i-1]; return erg; }
    }
    if(letzter<erster) letzter=erster;
    var span=abstand(erster, letzter);
    for(var j=0;j<n;j++) erg[nrs[j]] = n===1 ? erster : plusIso(erster, Math.round(j*span/(n-1)));
    return erg;
  }
  // Was heute und morgen dran ist (morgen = heute Abend aufbauen).
  function dran(zeilen, heute){
    var m=plusIso(heute, 1), r={ heute:null, morgen:null };
    zeilen.forEach(function(z){ if(z.datum===heute && !r.heute) r.heute=z; if(z.datum===m && !r.morgen) r.morgen=z; });
    return r;
  }
  // Welche Geschichte als Nächstes aufgebaut wird (Hauptknopf in „Vorbereiten“): morgen, sonst heute, sonst die nächste
  // noch nicht gespielte ab heute, sonst die erste nicht gespielte. Alles gespielt: null.
  function naechste(zeilen, heute, gespielt){
    var g=(gespielt||[]).map(Number), offen=zeilen.filter(function(z){ return g.indexOf(z.nr)<0; });
    if(!offen.length) return null;
    var d=dran(offen, heute);
    return d.morgen || d.heute || offen.filter(function(z){ return z.datum>=heute; })[0] || offen[0];
  }
  // Eltern-Ansicht (UNICORN-142). Gespielt = letztes Bild der Bildergeschichte geöffnet (sj.wichtel.gespielt, UNICORN-143).
  function fortschritt(zeilen, gespielt){
    var g=(gespielt||[]).map(Number), n=zeilen.filter(function(z){ return g.indexOf(z.nr)>=0; }).length, von=zeilen.length;
    return { gespielt:n, von:von, text:n+' von '+von+(von===1?' Bommel':' Bommeln'), fertig: von>0 && n===von };
  }
  // Begonnen (UNICORN-545): etwas gespielt, etwas gewählt oder weitergetippt. Nur geöffnet zählt nicht. Früher schrieb die Seite schon beim Öffnen
  // Schritt 1 mit der Vorauswahl (alle Geschichten, „Gemischt“, 1. bis 22. Dezember): So ein Stand gilt nicht, jede echte Wahl schon. „begonnen“ setzt wichtel.html.
  function vorauswahl(w){
    return (!w.paket || w.paket==='ganz') && (!w.nr || w.nr.length===8) && (!w.szenario || w.szenario==='gemischt') && !Object.keys(w.eigene||{}).length &&
      (!w.erster || /-12-01$/.test(w.erster)) && (!w.letzter || /-12-22$/.test(w.letzter));
  }
  function wichtelBegonnen(wahl, gespielt){
    if(Array.isArray(gespielt) && gespielt.length) return true;
    if(!wahl || typeof wahl!=='object') return false;
    var s=+wahl.schritt||0;
    return s>1 || (s===1 && !!wahl.begonnen) || !vorauswahl(wahl);
  }
  // Stand für Startadresse, Übersicht, Kachel und Weitermachen (UNICORN-183, UNICORN-353, UNICORN-454 G1 bis G4). Braucht nur
  // sj.wichtel und sj.wichtel.gespielt, keine Dateien. Noch nichts begonnen: null. Kein Tag aus der Vergangenheit (G4).
  function wichtelStand(wahl, gespielt, heute){
    var g=(gespielt||[]).map(Number).filter(function(n){ return n>=1 && n<=8; });
    var hatWahl=!!(wahl && wahl.nr && gueltig(wahl.erster) && gueltig(wahl.letzter));
    if(!wichtelBegonnen(wahl, g)) return null;
    var nrs=null, zeilen=null;
    if(hatWahl){
      nrs=auswahl(wahl.nr); var auto=tage(nrs, { erster:wahl.erster, letzter:wahl.letzter, sonntage: wahl.paket==='advent' });
      zeilen=nrs.map(function(nr){ var e=wahl.eigene && wahl.eigene[nr]; return { nr:nr, datum: gueltig(e)?e:auto[nr] }; });
    }
    var fin=zeilen ? zeilen[zeilen.length-1].datum : null;   // Finale (Nr. 8) steht immer am Ende
    var st=wichtel(hatWahl ? wahl : null, g, heute, fin);
    var weiter={text:'Weiter', ziel:'wichtel.html'};
    if(st.ende){
      return { stufe:st.stufe, ende:true, gespielt:st.gesehen, von:st.von, naechste:null, voll:true, weiter:{text:'Ansehen', ziel:'wichtel.html'},
        text:st.gesehen>=st.von ? 'Alle '+st.von+' Bommel an der Kette' : st.gesehen+' von '+st.von+' Bommeln an der Kette' };   // echte Zahl
    }
    if(!hatWahl){
      if(g.length) return { stufe:'laeuft', ende:false, gespielt:g.length, von:8, text:g.length+' von 8 Bommeln', weiter:weiter };
      return { stufe:'laeuft', ende:false, gespielt:0, von:8, text:'Begonnen · weiter mit der Auswahl', weiter:weiter };
    }
    var f=fortschritt(zeilen, g), n=naechste(zeilen, heute, g), alt=n && gueltig(heute) && n.datum<heute;
    var wann=n ? (alt ? 'als Nächstes Geschichte '+n.nr : 'weiter mit Geschichte '+n.nr+' am '+kurz(n.datum)) : '';
    var text=!f.gespielt && n ? (alt ? 'Geplant · als Nächstes Geschichte '+n.nr : 'Geplant · Geschichte '+n.nr+' am '+kurz(n.datum)) : f.text+(wann ? ' · '+wann : '');
    // „Weiter“ öffnet die Geschichte, die die Stand-Zeile nennt, in der Kinder-Ansicht (UNICORN-347, HPM-2 A9 Punkt 6)
    if(n) weiter={text:'Weiter: Geschichte '+n.nr+' ansehen', ziel:'wichtel-kind.html?nr='+n.nr};
    return { stufe:'laeuft', ende:false, gespielt:f.gespielt, von:f.von, text:text, naechste: n ? n.nr : null, nummern:nrs, weiter:weiter };
  }

  // Partytag (UNICORN-454, G1): wohin „Weiter“ am Partytag führt, für Party-Seite, Übersicht und Startadresse gleich.
  // Draußen ohne Route erst in den Planer, sonst „Auf Papier“ ins Vorlesen, sonst ins Spiel. papier kennt die Party-Seite
  // genau (aus tour.json); ohne Angabe gilt die Wahl der Party.
  function partytag(p, pl, papier){
    var t=p.thema, routeFehlt=p.ort!=='drinnen' && !(pl && pl.stationen && pl.stationen.length);
    if(papier==null) papier=p.material==='papier';
    if(routeFehlt) return { routeFehlt:true, papier:!!papier, text:'Weiter: Route planen, dann Tour starten', ziel:'planer.html?thema='+t };
    return { routeFehlt:false, papier:!!papier, text:'Tour starten', ziel:(papier ? 'vorlesen.html' : 'spiel.html')+'?thema='+t };
  }
  // Gemerkter Party-Stand (UNICORN-551, HPM-2 G1): Party.stand legt Zeile und Ziel beim Zeichnen in sj.stand.<thema> ab, mit einem
  // Fingerabdruck aller sj.*-Daten dieser Party. Die Startseite lädt weder party.js noch tour.json und liest nur ihn. Hat sich seitdem
  // etwas geändert (Plan, Haken, Gäste, Probe), passt der Abdruck nicht mehr und das Menü bleibt bei „Party geplant“.
  var GEMERKT='sj.stand.';
  function abdruck(thema){
    var s; try{ s=wurzel.localStorage; }catch(e){ s=null; } if(!s || typeof thema!=='string' || !thema) return null;
    var teile=[], h=5381, i, k, z;
    try{
      for(i=0;i<s.length;i++){ k=s.key(i)||''; if(k.indexOf('sj.')===0 && k.indexOf(GEMERKT)!==0 && k.split('.').indexOf(thema)>0) teile.push(k+'='+s.getItem(k)); }
    }catch(e){ return null; }
    z=teile.sort().join('\n'); for(i=0;i<z.length;i++) h=((h<<5)+h+z.charCodeAt(i))|0;
    return z.length+':'+(h>>>0).toString(36);
  }
  // name: wie die Party auf den Karten heißt („Lenas Einhorn-Party“, aus tour.json). Die Startseite kennt tour.json nicht und nannte sie
  // „Lenas Party: Funkels Regenbogen“ (UNICORN-556). Der Name gilt, solange das Kind so heißt, auch wenn der Stand schon älter ist.
  function kindVon(thema){ try{ var p=JSON.parse(wurzel.localStorage.getItem('sj.party.'+thema)||'null'); return p && p.kind && typeof p.kind.name==='string' ? p.kind.name : ''; }catch(e){ return ''; } }
  function standMerken(thema, st, name){
    if(!st || typeof st.text!=='string' || !st.weiter || typeof st.weiter.ziel!=='string') return;
    var a=abdruck(thema); if(!a) return;
    var m={ text:st.text, ziel:st.weiter.ziel, abdruck:a }; if(typeof name==='string' && name && kindVon(thema)){ m.name=name; m.kind=kindVon(thema); }
    try{ wurzel.localStorage.setItem(GEMERKT+thema, JSON.stringify(m)); }catch(e){}
  }
  function nameGemerkt(thema){
    var m=null; try{ m=JSON.parse(wurzel.localStorage.getItem(GEMERKT+thema)||'null'); }catch(e){ return ''; }
    return m && typeof m.name==='string' && m.name && m.name.length<=80 && typeof m.kind==='string' && m.kind && m.kind===kindVon(thema) ? m.name : '';
  }
  function standGemerkt(thema){
    var m=null; try{ m=JSON.parse(wurzel.localStorage.getItem(GEMERKT+thema)||'null'); }catch(e){ return null; }
    if(!m || typeof m.text!=='string' || !m.text || typeof m.ziel!=='string' || !/^[a-z-]+\.html(\?|#|$)/.test(m.ziel)) return null;
    return m.abdruck && m.abdruck===abdruck(thema) ? { text:m.text, ziel:m.ziel } : null;
  }
  var S={ standMerken:standMerken, standGemerkt:standGemerkt, nameGemerkt:nameGemerkt, abdruck:abdruck, party:party, schnell:schnell, route:route, wichtel:wichtel, wichtelBegonnen:wichtelBegonnen, partytag:partytag, wichtelStand:wichtelStand, advent:advent, auswahl:auswahl, tage:tage, dran:dran, naechste:naechste, fortschritt:fortschritt, kurz:kurz, STUNDEN:STUNDEN, TAGE:TAGE };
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
  function wichtel(){
    var w=lies('sj.wichtel'), g=lies('sj.wichtel.gespielt')||[];
    if(S() ? !S().wichtelBegonnen(w, g) : !(w && +w.schritt>0) && !(Array.isArray(g) && g.length)) return null;
    // Text und Ziel aus Stand.wichtelStand wie in der Übersicht (UNICORN-454, G1), auch auf der Startadresse ohne wichtel-kern.js.
    var text='Begonnen', adresse='wichtel.html', st=null;
    if(S()){ try{ st=S().wichtelStand(w, g, heute()); if(st && st.text) text=st.text; if(st && st.weiter && st.weiter.ziel) adresse=st.weiter.ziel; }catch(e){} }
    if(st && st.stufe==='geschafft') return null;
    return { id:'wichtel', titel:'Wichtel Bommi', text:text, adresse:adresse };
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
        else if(st.stufe!=='geschafft' && pa.datum===heute() && S()) mitParty.push({ id:id, text:'Heute ist Partytag', adresse:S().partytag(pa, pl).ziel });   // wie Party.stand (UNICORN-454)
        else if(st.stufe!=='geschafft'){
          // Derselbe Stand wie auf den Karten (UNICORN-551), wenn er seit dem letzten Zeichnen noch gilt; sonst ohne Zahl
          var g=S() && S().standGemerkt ? S().standGemerkt(id) : null;
          mitParty.push(g ? { id:id, text:g.text, adresse:g.ziel } : { id:id, text:'Party geplant', adresse:'party.html?thema='+id });
        }
      }
      // Drinnen hat keine Stationen auf der Karte und ist trotzdem begonnen (UNICORN-530): vorher fehlte der Entwurf im Menü und unter „Weitermachen“
      else if(pl && ((pl.stationen && pl.stationen.length>1) || pl.variante==='c')){
        // Text und Ziel aus Stand.route (UNICORN-545). Ein gespielter Schnellstart steht nicht mehr hier (UNICORN-495)
        var r=S() ? S().route(pl, id) : {text:'Route geplant', ziel:'party.html?thema='+id};
        if(!r.ende) mitRoute.push({ id:id, text:r.text, adresse:r.ziel });
      }
    });
    // Name der Party wie auf den Karten, wenn die Party-Seite ihn gemerkt hat (UNICORN-556). Ein eigenes Feld: „text“ lesen auch Landingpages und Marketer.
    mitParty.forEach(function(x){ var n=S() && S().nameGemerkt ? S().nameGemerkt(x.id) : ''; if(n) x.partyName=n; });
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
