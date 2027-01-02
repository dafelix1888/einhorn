// Tourplaner: Adresse, Richtung und Strecke rein, fertige Stationen raus.
// Daten: Nominatim (Adresse), Overpass (Wege und Orte), Open-Meteo (Höhen) – alle frei und ohne Schlüssel.
// Ansicht: erst die Eingabe, danach Karte über den ganzen Bildschirm mit Bereich „Euer Weg“ unten.
(function(){
  'use strict';
  var NOMINATIM='https://nominatim.openstreetmap.org/search';
  var PHOTON='https://photon.komoot.io/api/';      // Suche beim Tippen (OpenStreetMap-Daten); Nominatim erlaubt keine Vorschläge beim Tippen
  var OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
  var ELEVATION='https://api.open-meteo.com/v1/elevation';
  // Karten-Worker (config.json „kartenUrl“): merkt sich Antworten und probiert mehrere Server. Fällt er aus, direkt wie bisher.
  var KARTE=null, kartenBereit=fetch('config.json').then(function(r){ return r.json(); }).then(function(c){ if(c && c.kartenUrl) KARTE=c.kartenUrl.replace(/\/$/,''); })['catch'](function(){});
  function alsJson(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }
  function ueberKarte(pfad, init, direkt, ms){
    return kartenBereit.then(function(){
      if(!KARTE) return direkt();
      return mitZeitlimit(fetch(KARTE+pfad, init||{}), ms||20000, 'Karte').then(alsJson)['catch'](function(){ return direkt(); });
    });
  }
  var RICHTUNGEN=['NW','N','NO','W','egal','O','SW','S','SO'];
  var WINKEL={N:0,NO:45,O:90,SO:135,S:180,SW:225,W:270,NW:315};
  var FARBEN=['#9050C8','#E23A3F','#F28C1B','#B8860B','#C2410C','#3A9D4B','#2B6FE0','#DB2777','#0E9F9F'];
  var HAUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>';

  var q=new URLSearchParams(location.search), thema=(q.get('thema')||'einhorn').replace(/[^a-z0-9-]/gi,'');
  // Wohin nach der Route (UNICORN-457, UNICORN-478)? Ein Ausgang, das Ziel hängt davon ab, woher ihr kommt:
  //   ohne ?ziel      zuerst eure Route als Karte (papier.html?teil=route), von dort weiter zur Party
  //   ?ziel=karten    Schnellstart: Route planen, alles ausdrucken, Tour starten. Ohne Tablet, ohne Party
  //   ?ziel=papier    zurück zu „Schatzsuche auf Papier“, ?ziel=wege zurück zu den Wegkarten
  //   ?ziel=wahl      von der Startseite (UNICORN-540): erst die Route, danach fragt papier.html?teil=route „Ohne Tablet“ oder „Mit Tablet“.
  //                   Liegt schon eine Party auf dem Gerät, ist nichts mehr offen, dann wie ohne ?ziel
  var ZIEL=/^(karten|wege|papier)$/.test(q.get('ziel')||'') ? q.get('ziel') : '', SCHNELL=ZIEL==='karten';
  function wahlOffen(){ return q.get('ziel')==='wahl' && !(window.Party && Party.lesen(thema)); }
  function weiterAdresse(){
    var t=encodeURIComponent(thema), innen=!draussen(), papier='papier.html?thema='+t;
    if(SCHNELL) return papier+'&schnell=1&ort='+(innen ? 'drinnen' : 'draussen');
    if(ZIEL==='wege') return papier+'&teil=karte&art=wege&ort=draussen';
    if(ZIEL==='papier') return papier+'&ort='+(innen ? 'drinnen' : 'draussen');
    if(wahlOffen()) return papier+'&teil=route&ort='+(innen ? 'drinnen' : 'draussen');
    return !innen && tour && tour.druckkarte ? papier+'&teil=route' : 'party.html?thema='+t;
  }
  // route_planned (Schnittstelle zu Marketer): „Route übernehmen“ meldet wie bisher jedes Mal. Der Schnellstart meldet nur,
  // wenn in dieser Sitzung noch nichts gemeldet ist, damit niemand doppelt zählt, der erst druckt und dann die Party anlegt.
  function routeMelden(immer){
    var k='sj.gemeldet.route.'+thema, schon=false;
    try{ schon=sessionStorage.getItem(k)==='1'; sessionStorage.setItem(k, '1'); }catch(e){}
    if((immer || !schon) && window.marketer) window.marketer.track('route_planned', SCHNELL ? {thema:thema, weg:'schnell'} : {thema:thema});
  }
  var PLAN_KEY='sj.plan.'+thema;
  var tour=null, plan=null, party=null, partyDa=null, osmCache=null, versuch=0, ohneNummer=false, karte=null, ebenen=null, netzLaedt=false, gewaehlt=0;
  var wahl={variante:null, rundkurs:false, richtung:'egal', distanz:500, kinder:10, start:null, adresse:''};

  function $(id){ return document.getElementById(id); }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function toast(t){ var e=$('toast'); e.textContent=t; e.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(function(){ e.hidden=true; }, 3500); }
  function kartenAnsicht(){ return !$('ergebnis').hidden; }
  function status(t, fehler){
    var s=kartenAnsicht() ? $('sheet-status') : $('status');
    s.textContent=t||''; s.className=(kartenAnsicht()?'sheet-status':'status')+(fehler?' fehler':'');
    if(kartenAnsicht()) s.hidden=!t;
  }
  // Sätze für Eltern zeigen wir, rohe Meldungen (HTTP …, Programmfehler) gehen nur an fehler.js (UNICORN-182)
  function fehlerText(e){
    var m=String(e && e.message || e || '');
    if(window.Zustand && Zustand.ohneNetz(e)) return 'Ohne Internet geht das gerade nicht. Prüft die Verbindung und tippt dann noch einmal auf „Route planen“.';
    if(!m || /HTTP|Error|undefined|null|is not|JSON|Unexpected|\(/.test(m)){ if(window.Zustand) Zustand.melden(e, 'planer.js'); return 'Das hat gerade nicht geklappt. Tippt bitte noch einmal auf „Route planen“.'; }
    return m;
  }
  // Ungefähre Dauer in Worten: „55 Min.“, „1 Std.“, „1 Std. 30“. Ab einer Stunde auf zehn Minuten gerundet, „1 Std. 5“ läse sich wie anderthalb.
  function zeit(min){ if(min<58) return Math.round(min/5)*5+' Min.'; min=Math.round(min/10)*10; return Math.floor(min/60)+' Std.'+(min%60 ? ' '+min%60 : ''); }
  function draussen(){ return !!(tour.varianten[wahl.variante]||{}).draussen; }
  function km(m){ m=Math.round(m||0); return m>=1000 ? (m/1000).toFixed(1).replace('.',',')+' km' : m+' m'; }
  // Ohne Herkunft: im Schnellstart zur Auswahl der Geschichte (nie zur Party, UNICORN-496), sonst mit Party zur Party,
  // ohne zur Übersicht, nie auf eine Landingpage, von der man nicht kam (UNICORN-346, HPM-2 A9 Punkt 4).
  function zurueckZiel(){ return SCHNELL || wahlOffen() ? Weg.start : window.Party && Party.lesen(thema) ? 'party.html?thema='+encodeURIComponent(thema) : './'; }

  // ---------- Netz ----------
  function mitZeitlimit(p, ms, text){ return Promise.race([p, new Promise(function(_,nein){ setTimeout(function(){ nein(new Error(text)); }, ms); })]); }
  // ---------- Vorschläge beim Tippen ----------
  var vorschlagListe=[], vorschlagAktiv=-1, vorschlagTimer=null, vorschlagNr=0, vorschlagQuelle='';
  function vorschlagHinweis(t){ var e=$('start-info'); if(t || e.dataset.hinweis){ e.textContent=t; if(t) e.dataset.hinweis='1'; else delete e.dataset.hinweis; } }
  function vorschlagText(p){
    var strasse=p.street ? p.street+(p.housenumber?' '+p.housenumber:'') : '';
    var titel=p.name && p.name!==p.street ? p.name+(strasse?', '+strasse:'') : (strasse||p.name||'');
    var ort=[p.postcode, p.city||p.town||p.village||p.district||p.locality].filter(Boolean).join(' ');
    var zusatz=[p.city&&p.district&&p.district!==p.city?p.district:null, ort, p.country&&p.countrycode!=='DE'?p.country:null].filter(Boolean).join(', ');
    return {titel:titel||ort, zusatz:titel?zusatz:(p.state||''), voll:[titel, ort].filter(Boolean).join(', ')};
  }
  function vorschlagen(text){
    clearTimeout(vorschlagTimer); text=text.trim();
    if(text.length<3 || text==='Mein Standort'){ vorschlaegeZu(); return; }
    vorschlagTimer=setTimeout(function(){
      var nr=++vorschlagNr, nah=wahl.start || (plan && plan.start) || {lat:51.2, lng:10.4};   // Vorschläge in der Nähe zuerst, sonst Mitte Deutschlands
      ueberKarte('/suche?q='+encodeURIComponent(text)+'&lat='+nah.lat.toFixed(2)+'&lon='+nah.lng.toFixed(2), null, function(){
        return fetch(PHOTON+'?q='+encodeURIComponent(text)+'&lang=de&limit=6&lat='+nah.lat.toFixed(3)+'&lon='+nah.lng.toFixed(3)).then(alsJson); }, 6000)
        .then(function(j){
          if(nr!==vorschlagNr) return;                 // eine spätere Eingabe war schneller
          vorschlagQuelle=j.quelle==='openplz' ? 'Vorschläge: OpenPLZ API (ODbL)' : 'Vorschläge: Photon, Daten © OpenStreetMap'; vorschlagHinweis('');
          var gesehen={};
          vorschlagListe=(j.features||[]).map(function(f){ var t=vorschlagText(f.properties||{}); if(f.geometry){ t.lat=f.geometry.coordinates[1]; t.lng=f.geometry.coordinates[0]; } return t; })   // Ersatz-Verzeichnis ohne Koordinaten (UNICORN-447)
            .filter(function(t){ if(!t.titel || gesehen[t.voll]) return false; gesehen[t.voll]=1; return true; }).slice(0,5);
          vorschlagAktiv=-1; vorschlaegeZeichnen();
        })['catch'](function(){ if(nr!==vorschlagNr) return; vorschlaegeZu(); vorschlagHinweis('Vorschläge gehen gerade nicht. Schreibt Straße, Hausnummer und Ort aus und tippt auf „Route planen“.'); });
    }, 250);
  }
  function vorschlaegeZeichnen(){
    var ul=$('vorschlaege');
    if(!vorschlagListe.length){ vorschlaegeZu(); return; }
    ul.innerHTML=vorschlagListe.map(function(v,i){ return '<li role="option" id="vs-'+i+'" data-i="'+i+'" aria-selected="'+(i===vorschlagAktiv)+'"><b>'+esc(v.titel)+'</b>'+(v.zusatz?'<span>'+esc(v.zusatz)+'</span>':'')+'</li>'; }).join('')+
      '<li class="quelle" aria-hidden="true">'+vorschlagQuelle+'</li>';
    ul.hidden=false; $('adresse').setAttribute('aria-expanded','true');
    if(vorschlagAktiv>=0) $('adresse').setAttribute('aria-activedescendant','vs-'+vorschlagAktiv); else $('adresse').removeAttribute('aria-activedescendant');
  }
  function vorschlaegeZu(){ var ul=$('vorschlaege'); if(ul){ ul.hidden=true; ul.innerHTML=''; } vorschlagListe=[]; vorschlagAktiv=-1; $('adresse').setAttribute('aria-expanded','false'); $('adresse').removeAttribute('aria-activedescendant'); }
  function vorschlagWaehlen(i){
    var v=vorschlagListe[i]; if(!v) return;
    var da=typeof v.lat==='number';
    wahl.start=da ? {lat:v.lat, lng:v.lng} : null; wahl.adresse=da ? v.voll : ''; $('adresse').value=v.voll;
    $('start-info').textContent=da ? 'Startpunkt gesetzt: '+v.voll : '';               // ohne Koordinaten sucht „Route planen“ die Adresse
    vorschlaegeZu(); status(''); gleichPlanen();
  }
  // Start gewählt (Vorschlag oder Standort): gleich planen (UNICORN-446). Wer gerade Form, Richtung oder Länge einstellt, tippt selbst auf „Route planen“.
  function gleichPlanen(){
    if($('sek-strecke').open){ if(wahl.start) vorladen(); return; }
    try{ $('adresse').blur(); }catch(e){}                                            // Tastatur zu, dann ist zu sehen, dass geplant wird
    planenKlick();
  }

  function adresseSuchen(text){
    return ueberKarte('/adresse?q='+encodeURIComponent(text), null, function(){
        return fetch(NOMINATIM+'?format=jsonv2&limit=1&accept-language=de&q='+encodeURIComponent(text)).then(function(r){ if(!r.ok) throw new Error('Adresssuche: HTTP '+r.status); return r.json(); }); })
      .then(function(l){ return l.length ? {lat:+l[0].lat, lng:+l[0].lon, name:l[0].display_name} : null; });
  }
  // Hausnummer in der Eingabe: „Marktplatz 1, Musterstadt“ → „Marktplatz, Musterstadt“. Ohne Hausnummer (oder nur eine Postleitzahl): null (UNICORN-529)
  var NUMMER=/^([^,]*?[^\d\s,])\s+(\d{1,4}(?:\s?[a-z])?(?:\s?[-\/]\s?\d{1,4}(?:\s?[a-z])?)?)(?=\s*(?:,|$|\d{5}\b))/i;
  function hausnummer(text){ var m=NUMMER.exec(text); return m ? {nummer:m[2].replace(/\s/g,'').toLowerCase(), ohne:(m[1]+text.slice(m[0].length)).trim()} : null; }
  // Kennt die Suche die Hausnummer nicht, startet die Route in der Straße, und das steht dabei (ohneNummer). Findet sie nichts, passt der Rat zur Eingabe.
  function startFinden(text){
    var h=hausnummer(text);
    return adresseSuchen(text).then(function(a){ return a || !h ? a : adresseSuchen(h.ohne); }).then(function(a){
      if(!a) throw new Error(/,|\b\d{5}\b/.test(text) ? 'Diese Adresse finden wir nicht. Ist alles richtig geschrieben? Sonst nehmt eine Straße in der Nähe.' : 'Diese Adresse finden wir nicht. Schreibt den Ort dazu, z. B. „Musterweg 3, Hamburg“.');
      a.ohneNummer=!!h && !(a.name||'').toLowerCase().split(',').slice(0,3).some(function(x){ return (' '+x.trim().replace(/(\d)\s+(?=[a-z]$)/, '$1')).slice(-h.nummer.length-1)===' '+h.nummer; });
      return a;
    });
  }
  // Gleiche Abfrage nur einmal stellen: Vorladen beim Wählen der Adresse und „Route planen“ teilen sich die Antwort (UNICORN-7)
  var overpassLaeuft={};
  function overpass(abfrage){
    if(overpassLaeuft[abfrage]) return overpassLaeuft[abfrage];
    var p=overpassHolen(abfrage); overpassLaeuft[abfrage]=p;
    p['catch'](function(){ delete overpassLaeuft[abfrage]; });
    return p;
  }
  function overpassHolen(abfrage){
    var i=0;
    function versuchen(){
      return mitZeitlimit(fetch(OVERPASS[i], {method:'POST', body:'data='+encodeURIComponent(abfrage), headers:{'Content-Type':'application/x-www-form-urlencoded'}}), 45000, 'Kartendienst antwortet nicht')
        .then(function(r){ if(!r.ok) throw new Error('Kartendienst: HTTP '+r.status); return r.json(); })
        ['catch'](function(e){ if(++i<OVERPASS.length) return versuchen(); throw new Error('Die Kartendienste sind gerade überlastet. Bitte in einer Minute noch einmal auf „Route planen“ tippen.'); });
    }
    // Worker zuerst (Cache, mehrere Server). Antwortet er nach GEDULD ms nicht oder scheitert, fragt der Browser zusätzlich direkt:
    // overpass-api.de begrenzt je IP-Adresse, vom Handy der Eltern klappt es oft besser als von den geteilten Cloudflare-Adressen.
    // Die erste gültige Antwort gewinnt; der Worker rechnet im Hintergrund weiter und füllt seinen Cache (UNICORN-7, Praxistest 3).
    var GEDULD=window.KARTE_GEDULD||20000;
    var UEBERLAST='Die Kartendienste sind gerade überlastet. Bitte in einer Minute noch einmal auf „Route planen“ tippen.';
    return new Promise(function(ja, nein){
      var fertig=false, offen=0, direktLaeuft=false;
      function gut(x){ if(!fertig){ fertig=true; ja(x); } }
      function weg(){ offen--; if(!direktLaeuft) direkt(); else if(offen<=0 && !fertig){ fertig=true; nein(new Error(UEBERLAST)); } }
      function direkt(){ if(direktLaeuft || fertig) return; direktLaeuft=true; offen++; versuchen().then(gut, weg); }
      kartenBereit.then(function(){
        if(!KARTE){ direkt(); return; }
        offen++;
        mitZeitlimit(fetch(KARTE+'/overpass', {method:'POST', body:'data='+encodeURIComponent(abfrage), headers:{'Content-Type':'application/x-www-form-urlencoded'}}), 95000, 'Karte').then(alsJson).then(gut, weg);
        setTimeout(direkt, GEDULD);
      });
    });
  }
  function umkreis(distanz, rundkurs){ return Math.min(2500, distanz*(rundkurs?0.6:1.0)+150); }   // Stationen liegen höchstens ~Distanz vom Start
  function vorladen(){ if(!wahl.start || !draussen()) return; overpass(PlanerKern.overpassAbfrage(wahl.start.lat, wahl.start.lng, umkreis(wahl.distanz, wahl.rundkurs)))['catch'](function(){}); }
  function hoehen(punkte){                       // Open-Meteo: bis zu 100 Punkte je Anfrage
    var teile=[]; for(var i=0;i<punkte.length;i+=100) teile.push(punkte.slice(i,i+100));
    return Promise.all(teile.map(function(t){
      var q='?latitude='+t.map(function(p){ return p.lat.toFixed(5); }).join(',')+'&longitude='+t.map(function(p){ return p.lng.toFixed(5); }).join(',');
      return ueberKarte('/hoehe'+q, null, function(){ return fetch(ELEVATION+q).then(function(r){ if(!r.ok) throw new Error('Höhen: HTTP '+r.status); return r.json(); }); }).then(function(j){ return j.elevation; });
    })).then(function(l){ return [].concat.apply([], l); });
  }

  // ---------- Eingabe ----------
  var HIMMEL={N:'Norden',NO:'Nordosten',O:'Osten',SO:'Südosten',S:'Süden',SW:'Südwesten',W:'Westen',NW:'Nordwesten'};
  function richtungKnopf(r){
    if(r==='egal') return '<span class="r-egal">egal</span>';
    return '<b>'+r+'</b><svg class="r-pfeil" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate('+WINKEL[r]+'deg)"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  }
  // Den Material-Weg fragt die Party (UNICORN-446). Bis dahin zeigen die Stationstexte den vorgewählten Weg mit Tablet, im Schnellstart und
  // für die Blätter zum Ausdrucken (?ziel) den Weg „Auf Papier“ (UNICORN-316, UNICORN-486, UNICORN-506);
  // Routen von vorher bringen ihre Wahl noch mit (plan.material), die Party übernimmt sie.
  function materialVorab(){ return wahl.material || (window.Party && Party.materialVorwahl && Party.materialVorwahl(tour, !!ZIEL) || undefined); }
  function materialParty(){ return {thema:thema, kinder:wahl.kinder, ort:Spielart.ort(wahl.variante), ausdrucke:!Spielart.hinweise(wahl.variante), einkauf:{}, erledigt:{}, material:materialVorab()}; }
  function planerText(i){ return window.Party && Party.planerText ? Party.planerText(party||materialParty(), tour, i) : (tour.stationen[i]||{}).planer||{}; }
  // Draußen oder Drinnen (UNICORN-47): Draußen ist vorgewählt, daneben ein Knopf für die andere Spielart. Eine Zeile, damit die Adresse gleich darunter steht (UNICORN-478).
  function spielartZeichnen(){
    var o=draussen() ? 'drinnen' : 'draussen';
    $('variante-titel').hidden=true; $('variante-kurz').hidden=true;
    $('variante').innerHTML='<div class="wahl-zeile"><span>Ihr spielt</span><b>'+esc(Spielart.name(tour, wahl.variante))+'</b><button type="button" class="textknopf" id="spielart-aendern" data-spielart="'+o+'">'+(o==='drinnen' ? 'Lieber drinnen' : 'Lieber draußen')+'</button></div>';
  }
  // Drinnen ohne Tablet (Schnellstart, Blätter, Party „Auf Papier“) gibt es weder Gerät noch GPS noch eine Adresse (UNICORN-529)
  function drinnenText(innen){
    var papier=!!ZIEL || !!(party && window.Party && Party.material && Party.material(party, tour)==='papier'), z=$('ziel-satz');
    if($('wahl-satz')) $('wahl-satz').textContent=(innen ? 'Zu Hause ist jeder Raum eine Station. Gleich wählt ihr: ' : 'Zuerst eure Route. Danach wählt ihr: ')+'Ihr lest selbst vor, oder '+Party.figur(tour)+' spricht auf dem Tablet.';
    $('drinnen-tablet').hidden=papier; $('drinnen-papier').hidden=!papier;
    if(z) z.textContent=innen ? 'Alles ausdrucken, Räume aussuchen, losgehen. Ihr lest vor, die Kinder ziehen von Raum zu Raum.' : 'Adresse eintippen, alles ausdrucken, losgehen. Ihr lest vor, die Kinder folgen den Karten.';
  }
  function segZeichnen(){
    spielartZeichnen();
    $('richtung').innerHTML=RICHTUNGEN.map(function(r){ return '<button type="button" data-r="'+r+'" aria-pressed="'+(wahl.richtung===r)+'" aria-label="'+(r==='egal'?'Richtung egal':'Richtung '+HIMMEL[r])+'">'+richtungKnopf(r)+'</button>'; }).join('');
    $('richtung-text').textContent=wahl.richtung==='egal' ? 'Egal, wo es die schönsten Orte gibt' : 'Richtung '+HIMMEL[wahl.richtung];
    $('form').innerHTML=[[false,'Hin und zurück'],[true,'Rundkurs']].map(function(f){ return '<button type="button" data-f="'+f[0]+'" aria-pressed="'+(wahl.rundkurs===f[0])+'">'+f[1]+'</button>'; }).join('');
    $('form-kurz').textContent=wahl.rundkurs ? 'Zurück möglichst über andere Wege.' : 'Zurück auf dem kürzesten Weg, meist derselbe.';
    var d=$('distanz'), f=wahl.rundkurs?2:1; d.min=tour.strecke.min*f; d.max=tour.strecke.max*f;
    $('distanz-label').textContent=wahl.rundkurs ? 'Ganze Runde' : 'Bis zum Ziel';
    $('distanz-hinweis').textContent=laengenRat();
    d.value=wahl.distanz; $('distanz-wert').textContent=km(wahl.distanz); streckeKurz();
    $('kinder').textContent=wahl.kinder;
    var innen=!draussen() || (party && party.ort==='drinnen'), offen=!wahl.variante && !party;   // ohne Wahl geht es nicht weiter
    drinnenText(innen);
    $('draussen').hidden=innen || offen; $('drinnen').hidden=!innen || offen || wahlOffen(); $('sek-kinder').hidden=true; $('planen').hidden=offen;
    $('planen').textContent=innen ? (SCHNELL ? 'Weiter: ausdrucken' : wahlOffen() ? 'Weiter' : 'Weiter zur Party') : 'Route planen';
  }
  // Rat zur Länge (UNICORN-531): passt zur Voreinstellung der Schatzsuche. Über 500 m steht dabei, dass Dreijährige weniger schaffen (UNICORN-538: alle sind für 3 bis 6 Jahre).
  function laengenRat(){
    var f=wahl.rundkurs ? 2 : 1, std=tour.strecke.standard;
    return std>500 ? 'Ab 4 Jahren gehen gut '+km(std*f)+'. Mit Kleineren lieber '+km(500*f)+'.' : 'Kleine Kinder schaffen gut '+km(500*f)+'.';
  }
  // Die eingestellte Länge ist der Weg bis zum Ziel, beim Rundkurs die ganze Runde. Ohne diese Worte klang „Hin und zurück · 500 m“ nach allem zusammen (UNICORN-531).
  // Darunter der ganze Weg mit Heimweg und die Dauer für beides (UNICORN-543): Aus „800 m, rund 60 Minuten“ wurden sonst 1,6 km und anderthalb Stunden.
  function streckeKurz(){
    var ganz=wahl.distanz*(wahl.rundkurs ? 1 : 2);
    $('strecke-kurz').textContent=(wahl.rundkurs ? 'Rundkurs' : 'Hin und zurück')+' · '+km(wahl.distanz)+(wahl.rundkurs ? ' ganze Runde' : ' bis zum Ziel')+' · '+(wahl.richtung==='egal' ? 'Richtung egal' : 'nach '+HIMMEL[wahl.richtung]);
    $('strecke-ganz').textContent='Mit Heimweg '+(wahl.rundkurs ? '' : km(ganz)+' · ')+'etwa '+zeit(PlanerKern.dauer(tour, ganz).gesamt);
  }
  function zeigeEingabe(){
    var warKarte=kartenAnsicht();
    $('ergebnis').hidden=true; $('eingabe').hidden=false; document.body.classList.remove('mit-karte');
    if(warKarte && window.Bewegung) Bewegung.wechsel(function(){ return $('eingabe'); }, 'zurueck');   // ein Schritt zurück (UNICORN-178)
    $('zur-route').hidden=!(plan && plan.stationen && plan.stationen.length);
    if(warKarte) $('sek-strecke').open=true;     // von der Karte zurück („Start und Strecke ändern“): Form, Richtung und Länge liegen offen
    status(''); window.scrollTo(0,0);
  }

  // ---------- Zurück-Taste (UNICORN-178): Eingabe und Karte sind je ein Schritt im Verlauf ----------
  // history.state={planer:'eingabe'|'karte', vorher:<Ansicht davor oder null>, tiefe:<eigene Einträge>}.
  // Wechsel durch Tippen: gehe(). Steht die Ziel-Ansicht direkt davor im Verlauf, geht es dorthin zurück, sonst neuer Eintrag.
  // Die Zurück-Taste (popstate) zeigt die Ansicht aus dem Eintrag. „Zurück“ oben macht dasselbe: genau einen Schritt, von der ersten
  // Ansicht aus dorthin, woher man kam (UNICORN-496; vorher sprang es von der Karte über die Adresse hinweg aus dem Planer).
  function ansicht(){ return kartenAnsicht() ? 'karte' : 'eingabe'; }
  function zustand(){ var s=history.state; return s && (s.planer==='eingabe' || s.planer==='karte') ? s : null; }
  function zeigen(v){ if(v==='karte' && plan && plan.stationen && plan.stationen.length){ if(!kartenAnsicht()) ergebnisZeigen(); } else if(kartenAnsicht()) zeigeEingabe(); }
  function gehe(v){
    var s=zustand(), jetzt=ansicht();
    if(s && s.vorher===v && s.planer===jetzt){ history.back(); return; }   // popstate zeigt die Ansicht
    try{ history.pushState({planer:v, vorher:jetzt, tiefe:((s&&s.tiefe)||0)+1}, '', location.href); }catch(e){}
    zeigen(v);
  }
  function verlassen(){
    var s=zustand(), n=((s&&s.tiefe)||0)+1;
    if(history.length>n && window.Weg && Weg.vonSeite()){ history.go(-n); return; }
    location.href=zurueckZiel();
  }
  function einenSchritt(e){ var s=zustand(); e.preventDefault(); if(s && s.vorher && s.tiefe>0){ history.back(); return; } verlassen(); }
  window.addEventListener('popstate', function(){
    if(frageFertig) frageZu(false);              // Zurück-Taste bei offener Frage: alte Route behalten (UNICORN-543)
    else if(history.state && history.state.frage){ history.back(); return; }                // „Vorwärts“ auf eine Frage, die es nicht mehr gibt
    var s=zustand(); if(s && tour) zeigen(s.planer);
  });
  ['zurueck-eingabe','zurueck-karte'].forEach(function(id){ $(id).href=zurueckZiel(); $(id).addEventListener('click', einenSchritt); });   // sofort, nicht erst wenn die Tour geladen ist: Wer schnell zurücktippt, landete sonst in der Übersicht

  // ---------- Speichern und Link ----------
  function planCode(p){                          // kompakt für den Link: ohne Route und Höhenprofil
    var k={format:1, thema:p.thema, stand:p.stand, variante:p.variante, kinder:p.kinder, stationen:(p.stationen||[]).map(function(s){ return {lat:s.lat, lng:s.lng, name:s.name, an:s.an, zu:s.zu}; })};
    var bytes=new TextEncoder().encode(JSON.stringify(k)), s=''; for(var i=0;i<bytes.length;i++) s+=String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function spielLink(p){ var u=new URL('spiel.html', location.href); u.searchParams.set('thema', thema); u.searchParams.set('plan', planCode(p)); return u.toString(); }
  function speichern(wieder){   // wieder: eine frühere Route kommt zurück und bleibt, wie sie war (gedruckt, Schnellstart)
    plan.stand=new Date().toISOString(); plan.variante=wahl.variante; plan.kinder=wahl.kinder;
    if(tour.druckkarte && draussen()) plan.mitKarte=1; else delete plan.mitKarte;       // danach zuerst die Karten zeigen (UNICORN-478, Party.nachRoute)
    if(!wieder){
      if(SCHNELL && !partyDa) plan.weg='schnell'; else if(!ZIEL) delete plan.weg;         // Schnellstart: später dort weitermachen, nicht bei der Party (UNICORN-492)
      if(wahlOffen()) plan.offen=1; else delete plan.offen;                                   // Papier oder Tablet ist noch nicht gewählt (UNICORN-540)
      delete plan.gedruckt; delete plan.geschafft;                                            // neue Route: Der Schnellstart beginnt wieder bei „Ausdrucken“ (UNICORN-495)
    }
    if(wahl.material && !partyDa) plan.material=wahl.material;                       // die Party übernimmt die Wahl (UNICORN-276)
    try{ localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); }catch(e){}
    if(window.Konto) Konto.merken(thema);           // angemeldet: Route geschützt mitspeichern
  }

  // ---------- Kennzahlen: Strecke, Dauer, Heimweg ----------
  var netz=null, marker=[], linie=null, heimLinie=null, rechenWunsch=null;
  function kennzahlenZeigen(strecke, heim, luft){   // luft: 'ganz' = nur Luftlinie, 'teils' = ein Stück davon Luftlinie
    var d=PlanerKern.dauer(tour, strecke||0), zusatz=luft==='teils' ? 'teils Luftlinie' : luft ? 'Luftlinie' : '';
    $('k-kurz').textContent=km(strecke)+(zusatz?' '+zusatz:'')+' bis zum Ziel · etwa '+d.gesamt+' Min.';
    // Der ganze Weg samt Heimweg, Strecke und Dauer zusammen, ohne Ausklappen (UNICORN-531, UNICORN-543). Der Heimweg allein steht unter „Alle Stationen“.
    var ganz=(strecke||0)+(heim||0);
    $('k-heimweg').textContent=heim!=null ? (plan && plan.rundkurs ? 'Ganze Runde ' : 'Mit Heimweg ')+km(ganz)+' · etwa '+zeit(PlanerKern.dauer(tour, ganz).gesamt) : '';
    $('k-strecke').textContent=km(strecke)+(zusatz?' ('+zusatz+')':'');
    $('k-dauer').textContent='etwa '+d.gesamt+' Min.';
    $('k-dauer-teile').textContent=d.gehen+' gehen + '+d.stationen+' Stationen';
    $('k-heim-titel').textContent=plan && plan.rundkurs ? 'Heimweg (Runde)' : 'Heimweg';
    $('k-heim').textContent=heim!=null ? km(heim) : '–';
    var g=plan && plan.rundkurs && plan.heimGleich!=null && !luft ? (plan.heimGleich<=10 ? ' · eigener Weg' : ' · '+plan.heimGleich+' % wie hin') : '';
    $('k-heim-min').textContent=heim!=null ? 'etwa '+Math.round(heim/((tour.dauer||{}).meterProMinute||35))+' Min.'+g : '';
  }
  // Stück für Stück: zwischen zwei Stationen den Fußweg, wenn beide im geladenen Wegenetz liegen, sonst Luftlinie.
  // Greift, wenn das Netz noch fehlt oder eine Station weit außerhalb liegt (UNICORN-46: sonst blieb die alte Länge stehen).
  function stueckweise(punkte){
    var route=[[punkte[0].lat, punkte[0].lng]], nach=[0], luftTeile=0, wegTeile=0;
    function teil(a, b){
      var r=netz ? PlanerKern.routeDurch(netz, [a,b]) : null;
      if(r){ wegTeile++; return {m:r.strecke, w:[[a.lat,a.lng]].concat(r.route, [[b.lat,b.lng]])}; }
      luftTeile++; return {m:PlanerKern.meter(a,b), w:[[a.lat,a.lng],[b.lat,b.lng]]};
    }
    for(var i=1;i<punkte.length;i++){ var t=teil(punkte[i-1], punkte[i]); nach.push(nach[i-1]+t.m); route=route.concat(t.w.slice(1)); }
    var h=punkte.length>1 ? teil(punkte[punkte.length-1], punkte[0]) : {m:0, w:[]};
    return {strecke:Math.round(nach[nach.length-1]), nach:nach.map(Math.round), heim:Math.round(h.m),
            route:netz ? route : null, heimRoute:netz && plan.rundkurs ? h.w : null, heimGleich:null,
            luft:!luftTeile ? false : wegTeile ? 'teils' : 'ganz'};
  }
  function haustuer(){ return {lat:plan.stationen[0].lat, lng:plan.stationen[0].lng, haustuer:true, adresse:plan.adresse}; }   // Start der Route: die eigene Straße, kein Gartenweg (UNICORN-504)
  function neuRechnen(){                         // Route durch die aktuellen Stationen (auch die gerade gezogene)
    var punkte=plan.stationen.map(function(s,i){ if(!i) return haustuer(); var m=marker[i]; if(m && m._ziehen){ var p=m.getLatLng(); return {lat:p.lat, lng:p.lng}; } return {lat:s.lat, lng:s.lng}; });
    var r=netz ? PlanerKern.routeDurch(netz, punkte) : null;
    if(!r) return stueckweise(punkte);
    var rw=PlanerKern.rueckweg(netz, r.ids, plan.rundkurs);
    r.heim=rw ? rw.laenge : null; r.heimRoute=rw ? rw.route : null; r.heimGleich=rw ? Math.round(rw.gleich*100) : null; r.luft=false;
    return r;
  }
  function streckeUebernehmen(r){                // Ergebnis von stueckweise() in den Plan
    plan.strecke=r.strecke; plan.heimweg=r.heim; plan.luft=r.luft||false;
    if(r.route){ plan.route=r.route; plan.heimRoute=r.heimRoute; plan.heimGleich=null; }
  }
  function liveAktualisieren(){                  // beim Ziehen: höchstens einmal pro Bild neu rechnen
    if(rechenWunsch) return;
    rechenWunsch=requestAnimationFrame(function(){
      rechenWunsch=null;
      var r=neuRechnen(); if(!r) return;
      if(r.route && linie) linie.setLatLngs(r.route);
      if(heimLinie){ if(r.heimRoute) heimLinie.setLatLngs(r.heimRoute); plan.heimGleich=r.heimGleich; }
      kennzahlenZeigen(r.strecke, r.heim, r.luft);
      marker.forEach(function(m,i){ if(m._ziehen) m.setTooltipContent((i+1)+' · nach '+km(r.nach[i])); });
    });
  }
  // ---------- Rückgängig (UNICORN-512): Eine gezogene oder vor Ort gesetzte Station lässt sich zurücknehmen, auch mehrere nacheinander ----------
  var zuletzt=[];
  function merkeStand(i){ zuletzt.push({i:i, plan:JSON.stringify(plan)}); if(zuletzt.length>10) zuletzt.shift(); rueckZeigen(); }
  // Im Blatt steht an dieser Stelle immer genau eine Zeile: „Rückgängig“, sonst der Satz zur Länge (UNICORN-554), sonst der Tipp zum Ziehen.
  // Eine Zeile mehr schöbe das Blatt bei 390 × 664 über die Mitte, die Karte wäre dann kleiner als die halbe Seite (tests/fast-lane.test.cjs).
  function rueckZeigen(){ var l=zuletzt[zuletzt.length-1], lh=l ? '' : laengeHinweis(), le=$('laenge-hinweis'); $('rueck-zeile').hidden=!l; if(le){ le.textContent=lh; le.hidden=!lh; } $('zieh-tipp').hidden=!!l || !!lh; if(l){ $('rueck-text').textContent=l.route ? 'Neue Route.' : 'Station '+(l.i+1)+' verschoben.'; $('rueckgaengig').textContent=l.route ? 'Vorige Route zurückholen' : 'Rückgängig'; } }
  // Eine neue Route ersetzt die alte erst einmal nur auf dem Bildschirm: „Vorige Route zurückholen“ bringt sie samt verschobenen Stationen wieder,
  // auch nach einer neuen Adresse und auch, ob sie schon gedruckt ist (UNICORN-530). Älteres Verschieben gehört zur alten Route und fällt weg.
  function merkeRoute(alt, haken){ zuletzt=zuletzt.filter(function(x){ return x.route; }); if(alt) zuletzt.push({route:true, i:0, plan:alt, haken:haken}); if(zuletzt.length>10) zuletzt.shift(); rueckZeigen(); }
  function wahlAusPlan(){ wahl.start=plan.start||wahl.start; wahl.adresse=plan.adresse||''; $('adresse').value=wahl.adresse; wahl.rundkurs=!!plan.rundkurs; if(plan.distanz) wahl.distanz=plan.distanz; if(plan.richtung) wahl.richtung=plan.richtung; }
  function vorigeRoute(l){
    var weg=plan.start; vorOrtStopp(); vorOrtStatus(''); plan=JSON.parse(l.plan); gewaehlt=0;
    wahlAusPlan();
    if(!weg || !plan.start || weg.lat!==plan.start.lat || weg.lng!==plan.start.lng){ osmCache=null; netz=null; }   // andere Gegend: Wegenetz neu holen
    speichern(true); kartenHakenZurueck(l.haken); segZeichnen(); startTextZeigen(); listeZeichnen(); kartenZeichnen(true); kennzahlenZeigen(plan.strecke, plan.heimweg, plan.luft); rueckZeigen();
    if(!netz) netzNachladen();
    toast('Die vorige Route ist wieder da · '+km(plan.strecke)+' bis zum Ziel.');
  }
  function rueckgaengig(){
    var l=zuletzt.pop(); if(!l) return;
    if(l.route){ vorigeRoute(l); return; }
    vorOrtStopp(); vorOrtStatus(''); plan=JSON.parse(l.plan); gewaehlt=l.i;
    speichern(); listeZeichnen(); kartenZeichnen(false); rueckZeigen();
    toast('Station '+(l.i+1)+' ist wieder an ihrem Platz · '+km(plan.strecke)+' bis zum Ziel'); insBild(l.i);
  }
  function nachZiehen(i){                        // losgelassen: auf den Weg setzen, Namen, Strecke, Höhen übernehmen
    merkeStand(i);
    var r=neuRechnen(), s=plan.stationen[i];
    if(r && r.knoten){
      var k=r.knoten[i], o=PlanerKern.ortAm(netz, k.id);
      s.lat=k.lat; s.lng=k.lng;
      s.name=(tour.stationen[i].name||'Station')+(o.strasse?' '+o.an:''); s.an=ansageFrei(i)?o.an:null; s.zu=ansageFrei(i)?o.zu:null;
      plan.route=r.route; plan.strecke=r.strecke; plan.heimweg=r.heim; plan.heimRoute=r.heimRoute; plan.heimGleich=r.heimGleich; plan.luft=false;
    } else {
      var p=marker[i].getLatLng(); s.lat=+p.lat.toFixed(6); s.lng=+p.lng.toFixed(6);
      if(r) streckeUebernehmen(r);
    }
    s.gefunden=true; s.hinweis='von Hand gesetzt'; s.verschoben=true;
    if(r) plan.stationen.forEach(function(x,j){ x.nachMeter=r.nach[j]; });
    gewaehlt=i; speichern(); listeZeichnen(); kartenZeichnen(false);
    toast(plan.luft==='teils' ? 'Station '+(i+1)+' liegt außerhalb der Karte. Strecke dort als Luftlinie: '+km(plan.strecke)+' bis zum Ziel' : 'Station '+(i+1)+' verschoben · '+km(plan.strecke)+' bis zum Ziel · etwa '+PlanerKern.dauer(tour, plan.strecke).gesamt+' Min.');
    if(r && r.route) hoehenNeu();
  }
  // ---------- Vor Ort setzen: Station auf den echten Standort legen (Generalprobe) ----------
  // Wartet, bis das GPS genau ist (3 Messungen ≤ 12 m, Mittelwert), höchstens 25 s; danach die beste Messung mit Rückfrage.
  var vorOrt=null;
  function vorOrtStopp(){ if(vorOrt){ try{ navigator.geolocation.clearWatch(vorOrt.w); }catch(e){} clearTimeout(vorOrt.t); vorOrt=null; } }
  function vorOrtStatus(text, warn){ var e=$('vor-ort-status'); if(e){ e.hidden=!text; e.textContent=text||''; e.className='vor-ort-status'+(warn?' warn':''); } }
  function vorOrtStart(i){
    if(!navigator.geolocation){ toast('Dieses Gerät kann den Standort nicht bestimmen.'); return; }
    vorOrtStopp();
    var gut=[], beste=null;
    vorOrt={i:i, w:null, t:null};
    $('hier-setzen').disabled=true; $('hier-setzen').textContent='GPS sucht …';
    vorOrtStatus('Bitte kurz stehen bleiben. Das GPS wird genauer …');
    function fertig(lat, lng, acc){ vorOrtStopp(); vorOrtSetzen(i, lat, lng, acc); }
    vorOrt.w=navigator.geolocation.watchPosition(function(p){
      var c=p.coords; if(!vorOrt) return;
      if(!beste || c.accuracy<beste.acc) beste={lat:c.latitude, lng:c.longitude, acc:c.accuracy};
      vorOrtStatus('GPS-Genauigkeit gerade ±'+Math.round(c.accuracy)+' m'+(c.accuracy>12?' · noch warten …':' · gleich fertig'));
      if(c.accuracy<=12){ gut.push(c); if(gut.length>=3){ var n=gut.slice(-3); fertig(n.reduce(function(s,x){ return s+x.latitude; },0)/3, n.reduce(function(s,x){ return s+x.longitude; },0)/3, Math.max.apply(null, n.map(function(x){ return x.accuracy; }))); } }
      else gut=[];
    }, function(err){
      if(!(err && err.code===1)) return;              // kurz kein Signal: weiter warten, die 25 s regeln den Rest
      vorOrtStopp(); zeichneVorOrtKnopf();
      vorOrtStatus('Standort nicht erlaubt. In den Einstellungen des Browsers den Standort für schatzweg.de erlauben.', true);
    }, {enableHighAccuracy:true, maximumAge:0});
    vorOrt.t=setTimeout(function(){
      if(!vorOrt) return;
      var b=beste; vorOrtStopp(); zeichneVorOrtKnopf();
      if(!b){ vorOrtStatus('Kein GPS-Signal. Unter freiem Himmel nochmal versuchen.', true); return; }
      if(b.acc>25 && !confirm('Das GPS ist gerade ungenau (±'+Math.round(b.acc)+' m). Trotzdem hier setzen?')){ vorOrtStatus('Nicht gesetzt. Ein paar Schritte ins Freie gehen und nochmal versuchen.', true); return; }
      vorOrtSetzen(i, b.lat, b.lng, b.acc);
    }, 25000);
  }
  var WEIT=150;                                  // Meter: So weit weg steht niemand, der die Station vor Ort setzt, eher zu Hause auf dem Sofa (UNICORN-512)
  function vorOrtSetzen(i, lat, lng, acc){
    var s=plan.stationen[i]; if(!s) return;
    var weg=PlanerKern.meter({lat:lat, lng:lng}, s);
    if(weg>WEIT && !confirm('Ihr seid gerade '+km(weg)+' von Station '+(i+1)+' weg. Soll die Station wirklich hierher?')){
      zeichneVorOrtKnopf(); vorOrtStatus('Nicht gesetzt. Geht zur Station und tippt dort noch einmal.', true); return;
    }
    merkeStand(i);
    if(marker[i]){ marker[i].setLatLng([lat,lng]); marker[i]._ziehen=true; }
    var r=neuRechnen(); if(marker[i]) marker[i]._ziehen=false;
    if(r && r.knoten){
      var k=r.knoten[i], o=PlanerKern.ortAm(netz, k.id);
      s.name=(tour.stationen[i].name||'Station')+(o.strasse?' '+o.an:''); s.an=ansageFrei(i)?o.an:null; s.zu=ansageFrei(i)?o.zu:null;
      plan.route=r.route; plan.strecke=r.strecke; plan.heimweg=r.heim; plan.heimRoute=r.heimRoute; plan.heimGleich=r.heimGleich; plan.luft=false;
    } else if(r) streckeUebernehmen(r);
    s.lat=+lat.toFixed(6); s.lng=+lng.toFixed(6);              // genau der Standort, nicht auf den Weg geschoben: so löst das GPS im Spiel hier aus
    s.gefunden=true; s.verschoben=true; s.vorOrt=Math.round(acc); s.hinweis='vor Ort gesetzt (±'+Math.round(acc)+' m)';
    if(r) plan.stationen.forEach(function(x,j){ x.nachMeter=r.nach[j]; });
    var weiter=i+1<plan.stationen.length ? i+1 : i;
    gewaehlt=weiter; speichern(); listeZeichnen(); kartenZeichnen(false);
    vorOrtStatus('Station '+(i+1)+' sitzt jetzt genau hier (±'+Math.round(acc)+' m).'+(weiter!==i?' Weiter zu Station '+(weiter+1)+'.':' Das war die letzte Station.'));
    toast(plan.luft==='teils' ? 'Station '+(i+1)+' gesetzt. Sie liegt außerhalb der Karte, Strecke dort als Luftlinie.' : 'Station '+(i+1)+' vor Ort gesetzt');
    insBild(i);
    if(r && r.route) hoehenNeu();
  }
  function zeichneVorOrtKnopf(){
    var b=$('hier-setzen'); if(!b) return;
    var i=gewaehlt; b.hidden=!(i>0) || SCHNELL; b.disabled=false;   // Schnellstart: ohne Tablet misst niemand den Abstand, Ziehen reicht (UNICORN-512)
    b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg> Station '+(i+1)+' hier setzen';
  }
  function hoehenNeu(){                          // Höhenprofil zur neuen Route nachladen
    var route=plan.route, m=[0];
    for(var i=1;i<route.length;i++) m.push(m[i-1]+PlanerKern.meter({lat:route[i-1][0],lng:route[i-1][1]},{lat:route[i][0],lng:route[i][1]}));
    var schritt=Math.max(15, m[m.length-1]/40), idx=[], weiter=0;
    m.forEach(function(x,i){ if(x>=weiter || i===m.length-1){ idx.push(i); weiter=x+schritt; } });
    var punkte=idx.map(function(i){ return {lat:route[i][0], lng:route[i][1]}; }), stand=plan.stand;
    hoehen(punkte.concat(plan.stationen)).then(function(h){
      if(plan.stand!==stand) return;
      plan.hoehenProfil=idx.map(function(i,k){ return {m:Math.round(m[i]), h:h[k]}; });
      plan.stationen.forEach(function(s,j){ s.hoehe=Math.round(h[idx.length+j]); });
      speichern(); listeZeichnen();
    })['catch'](function(){});
  }

  // ---------- Station wählen ----------
  function ersatz(i, s){ return i>0 && !s.gefunden; }
  // Braucht Platz zum Werfen, Hüpfen oder Laufen und liegt an einer Ecke (UNICORN-543): wofür, z. B. „zum Werfen“. Von Hand gesetzt gilt: Das passt so.
  function zuEng(i, s){ return i>0 && !s.platz && !s.verschoben ? PlanerKern.brauchtPlatz(tour.stationen[i]) : ''; }
  // Von Hand gesetzt: Die Ortsansage („Der Zaun beginnt an der …“) nur, wo sie nicht von einem bestimmten Ding abhängt (UNICORN-48)
  function ansageFrei(i){ var t=((tour.stationen[i]||{}).ort||{}).typ; return t==='weg' || t==='strassenquerung'; }
  function farbe(i){ return FARBEN[i%FARBEN.length]; }
  // Flache Strecke (UNICORN-554): höchstens 2 m Unterschied. Dann sagen „Höhe 10 bis 10 m“ und „10 m hoch“ an jeder Station nichts.
  function flach(){
    var h=(plan && plan.hoehenProfil && plan.hoehenProfil.length>1 ? plan.hoehenProfil.map(function(x){ return x.h; }) : ((plan && plan.stationen)||[]).map(function(x){ return x.hoehe; })).filter(function(x){ return typeof x==='number'; });
    return h.length<2 || Math.max.apply(null,h)-Math.min.apply(null,h)<=2;
  }
  function stationTitel(i){ var t=tour.stationen[i]||{}; return t.title||(t.steps&&t.steps[0]&&t.steps[0].title)||t.name||'Station'; }
  function stationZeigen(){
    var st=plan.stationen; if(!st.length) return;
    if(gewaehlt>=st.length) gewaehlt=0;
    var s=st[gewaehlt], t=tour.stationen[gewaehlt]||{}, i=gewaehlt, eng=zuEng(i,s), text;
    if(i===0) text='Start an der Haustür.';
    else if(ersatz(i,s)) text='<span class="leise">Einfacher Wegpunkt.</span> Passt so.'+(planerText(i).ort ? ' Wer mag, zieht die Station an eine Stelle, die besser passt.' : ' Gesucht war: '+esc(t.wo||'')+'. Wer mag, zieht die Station dorthin.');   // „Passt gut“ nennt den Ort schon (UNICORN-554)
    else if(eng) text='<span class="leise">Braucht Platz '+esc(eng)+'.</span> Liegt '+(s.hinweis==='Ecke' ? 'an einer Ecke' : 'direkt am Weg')+': Zieht sie auf eine Wiese oder einen Platz.';
    else text='<span class="ok">'+esc(s.hinweis||'passt')+'</span> · '+esc(s.name)+' · nach '+km(s.nachMeter)+(s.hoehe!=null && !flach()?' · Höhe '+s.hoehe+' m':'');
    $('st-titel').textContent='Station '+(i+1)+': '+stationTitel(i);
    var pl=planerText(i);                 // kurz, was dort passiert und welcher Ort passt (UNICORN-64)
    $('st-text').innerHTML=text+(pl.was?'<span class="st-was">'+esc(pl.was)+'</span>':'')+(pl.ort && !eng?'<span class="st-ort"><b>Passt gut:</b> '+esc(pl.ort)+'</span>':'')+
      // Versteck in der Karte der gewählten Station (UNICORN-86): ob ein Ort als Versteck taugt, ist der Grund zu verschieben
      (pl.versteck?'<span class="st-versteck"><b>Versteckt:</b> '+esc(pl.versteck)+'. Liegt hier bis zu einer Stunde allein, sucht eine Stelle abseits vom Weg.</span>':'');
    $('station').className='station'+(ersatz(i,s)?' ersatz':'');
    marker.forEach(function(m,j){ var e=m.getElement(); if(e) e.classList.toggle('gewaehlt', j===i); m.setZIndexOffset(j===i?1000:0); });
    Array.prototype.forEach.call($('liste').querySelectorAll('button[data-i]'), function(b){ b.setAttribute('aria-current', String(+b.getAttribute('data-i')===i)); });
    if(!vorOrt) zeichneVorOrtKnopf();
  }
  function waehle(i){
    if(vorOrt && vorOrt.i!==i){ vorOrtStopp(); vorOrtStatus(''); }
    gewaehlt=i; document.body.classList.remove('nur-weg'); stationZeigen(); insBild(i);
  }
  // Das Blatt wächst mit dem Text der Station: Die Karte rückt so weit, dass die Station im freien Teil liegt (UNICORN-512; vorher lag sie darunter)
  function insBild(i){
    var rand=kartenRand(), t=$('toast'); if(!t.hidden) rand.paddingTopLeft[1]=Math.max(rand.paddingTopLeft[1], t.getBoundingClientRect().bottom+25);   // steht oben gerade eine Meldung, dann darunter
    try{ if(karte && karte._loaded && marker[i]) karte.panInside(marker[i].getLatLng(), rand); }catch(e){}
  }

  // ---------- Liste, Karte, Profil ----------
  // Der Planer nimmt ein Ziel zwischen 60 und 145 Prozent der eingestellten Länge: Eine Bank schlägt die genaue Länge (planer-kern.js, zielKandidaten).
  // Weicht die Route um ein Fünftel und mindestens 100 m ab, steht das mit beiden Zahlen da (UNICORN-554; vorher 800 m eingestellt, 494 m bekommen, ohne ein Wort).
  // Wer selbst eine Station verschoben hat, kennt den Grund: dann steht nichts da.
  function laengeHinweis(){
    if(!plan) return '';
    var soll=+plan.distanz||0, ist=plan.rundkurs ? (plan.heimweg!=null ? plan.strecke+plan.heimweg : 0) : plan.strecke, st=plan.stationen||[];
    if(!soll || !ist || plan.luft || st.some(function(s){ return s.verschoben; }) || Math.abs(ist-soll)<Math.max(100, soll*0.2)) return '';
    var letzte=st[st.length-1]||{}, rat=(ist<soll ? 'Länger' : 'Kürzer')+'? „Andere Route“';
    // Höchstens zwei Zeilen bei 390 und 360 px (gemessen), so hoch wie der Tipp zum Ziehen, an dessen Stelle der Satz steht.
    return letzte.gefunden && !plan.rundkurs ? km(ist)+' statt '+km(soll)+': Dort liegt ein guter Platz für den Schluss. '+rat+'.'
      : km(ist)+' statt der eingestellten '+km(soll)+'. '+rat+' zeigt die nächste.';
  }
  function listeZeichnen(){
    rueckZeigen();   // Satz zur Länge oder Tipp zum Ziehen, passend zur Route, die jetzt da steht
    var st=plan.stationen, fehlt=st.filter(function(s,i){ return ersatz(i,s); }).length, eng=[]; st.forEach(function(s,i){ if(zuEng(i,s)) eng.push(i+1); });
    var platz=eng.length ? eng.length+(fehlt ? '' : ' davon')+(eng.length>1 ? ' brauchen' : ' braucht')+' mehr Platz (Station '+eng.join(' und ')+').' : '';
    $('zusammenfassung').textContent=(plan.rundkurs && plan.heimweg!=null ? 'Rundkurs, '+km(plan.strecke+plan.heimweg)+' insgesamt. ' : '')+st.length+' Stationen'+(fehlt?', '+fehlt+' davon an einem einfachen Wegpunkt (gestrichelt). Das passt auch so.'+(platz ? ' '+platz : ''):platz ? ', '+platz : ', alle Orte passen zur Geschichte.');
    $('liste').innerHTML=st.map(function(s,i){
      var e=ersatz(i,s);
      var pl=planerText(i);
      return '<li><button type="button" data-i="'+i+'" class="'+(e?'ersatz':'')+'"><i style="background:'+farbe(i)+'">'+(i===0?HAUS:i+1)+'</i><span><b>'+esc(stationTitel(i))+'</b>'+
        '<small>'+(i===0?'Start':(e?'Einfacher Wegpunkt':zuEng(i,s)?'Braucht mehr Platz':esc(s.name))+' · nach '+km(s.nachMeter))+'</small>'+
        (pl.was?'<small class="li-info">'+esc(pl.was)+'</small>':'')+(pl.ort?'<small class="li-info"><b>Passt gut:</b> '+esc(pl.ort)+'</small>':'')+(pl.versteck?'<small class="li-info"><b>Versteckt:</b> '+esc(pl.versteck)+'</small>':'')+
        '</span></button></li>';
    }).join('');
    profilZeichnen();
    kennzahlenZeigen(plan.strecke, plan.heimweg, plan.luft);
    stationZeigen();
  }
  function markerIcon(i, s){
    return L.divIcon({className:'pin'+(ersatz(i,s)?' ersatz':'')+(i===gewaehlt?' gewaehlt':''), html:'<span style="background:'+farbe(i)+'">'+(i===0?HAUS:i+1)+'</span>', iconSize:[44,44], iconAnchor:[22,22], tooltipAnchor:[0,-22]});
  }
  function einpassen(){
    var st=plan.stationen; if(!karte || !st.length) return;
    karte.invalidateSize();
    var pkt=st.map(function(s){ return [s.lat,s.lng]; }).concat(plan.route||[]);
    karte.fitBounds(L.latLngBounds(pkt), Object.assign(kartenRand(), {maxZoom:18}));
  }
  // ---------- Menü (Sheet) herunterziehen: Karte groß ansehen (UNICORN-46) ----------
  function sheetKlein(){ return $('sheet').classList.contains('klein'); }
  function sheetVersatz(){ var sh=$('sheet'), k=$('sheet-kopf'); return Math.max(0, sh.offsetHeight-(k.offsetTop+k.offsetHeight+16)); }
  function sheetSichtbar(){ var sh=$('sheet'); return sheetKlein() ? sh.offsetHeight-sheetVersatz() : sh.offsetHeight; }
  // Am Rechner steht das Blatt links neben der Karte (UNICORN-457, stil.css): Die Route passt sich dem freien Teil rechts an, nicht dem oberen.
  var SEITLICH='(min-width:900px) and (min-height:560px)';
  function seitlich(){ return !!(window.matchMedia && window.matchMedia(SEITLICH).matches); }
  function kartenRand(){ return seitlich() ? {paddingTopLeft:[$('sheet').offsetWidth+46, 90], paddingBottomRight:[30, 30]} : {paddingTopLeft:[30,90], paddingBottomRight:[30, sheetSichtbar()+30]}; }
  function sheetSetzen(klein){
    var sh=$('sheet'); if(klein===sheetKlein() && !sh.style.transform) return;
    if(klein) sh.scrollTop=0;
    sh.style.setProperty('--versatz', sheetVersatz()+'px');
    sh.style.transform=''; sh.classList.toggle('klein', klein);
    $('griff').setAttribute('aria-expanded', String(!klein));
    $('griff').setAttribute('aria-label', klein ? 'Menü wieder aufklappen' : 'Menü kleiner machen, Karte groß zeigen');
    setTimeout(einpassen, 270);
  }
  function sheetZiehenEinrichten(){
    var sh=$('sheet'), zug=null, klickSperre=false;
    function start(y, ziel){ if(seitlich()) return; zug={y0:y, d:0, an:false, ausKopf:!!ziel.closest('.griff,.sheet-kopf'), klein:sheetKlein()}; }   // neben der Karte gibt es nichts wegzuziehen
    function bewegen(y){
      if(!zug) return false;
      var d=y-zug.y0;
      if(!zug.an){
        if(Math.abs(d)<8) return false;
        // Ziehen am Griff oder Kopf, im kleinen Zustand überall, sonst nur nach unten, wenn der Inhalt oben ist
        if(zug.ausKopf || zug.klein || (d>0 && sh.scrollTop<=0)){ zug.an=true; zug.y0=y; d=0; zug.max=sheetVersatz(); sh.classList.add('zieht'); }
        else { zug=null; return false; }
      }
      zug.d=d;
      sh.style.transform='translateY('+Math.max(0, Math.min(zug.max, (zug.klein?zug.max:0)+d))+'px)';
      return true;
    }
    function ende(){
      if(!zug) return; var z=zug; zug=null; sh.classList.remove('zieht');
      if(!z.an) return;
      klickSperre=true; setTimeout(function(){ klickSperre=false; }, 350);
      sheetSetzen(z.klein ? z.d>-40 : z.d>60);
    }
    sh.addEventListener('touchstart', function(e){ if(e.touches.length===1) start(e.touches[0].clientY, e.target); }, {passive:true});
    sh.addEventListener('touchmove', function(e){ if(zug && bewegen(e.touches[0].clientY)) e.preventDefault(); }, {passive:false});
    sh.addEventListener('touchend', ende); sh.addEventListener('touchcancel', ende);
    sh.addEventListener('mousedown', function(e){ if(e.button===0 && e.target.closest('.griff,.sheet-kopf')) start(e.clientY, e.target); });
    window.addEventListener('mousemove', function(e){ if(zug) bewegen(e.clientY); });
    window.addEventListener('mouseup', ende);
    sh.addEventListener('click', function(e){
      if(klickSperre){ e.preventDefault(); e.stopPropagation(); return; }
      if(sheetKlein()){ e.preventDefault(); e.stopPropagation(); sheetSetzen(false); return; }   // klein: Tippen klappt wieder auf
      if(e.target.closest('.griff')) sheetSetzen(true);
    }, true);
    var warSeitlich=seitlich();
    window.addEventListener('resize', function(){
      if(sheetKlein()) sh.style.setProperty('--versatz', sheetVersatz()+'px');
      if(seitlich()!==warSeitlich){ warSeitlich=seitlich(); if(warSeitlich && sheetKlein()) sheetSetzen(false); if(kartenAnsicht()) setTimeout(einpassen, 120); }   // Fenster über die Grenze gezogen: Route neu einpassen
    });
  }
  function kartenZeichnen(neuEinpassen){
    var st=plan.stationen;
    if(!karte){
      karte=L.map('karte',{zoomControl:false, tap:false});
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19, className:'kachel-dunkel', attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(karte);
      karte.attributionControl.setPrefix(false);
      ebenen=L.layerGroup().addTo(karte);
    }
    ebenen.clearLayers(); marker=[];
    heimLinie=plan.heimRoute ? L.polyline(plan.heimRoute,{color:farbwert('--linie-heim','#4ADE80'), weight:4, opacity:.8, dashArray:'2 9', lineCap:'round'}).addTo(ebenen) : null;
    linie=L.polyline(plan.route||st.map(function(s){ return [s.lat,s.lng]; }),{color:farbwert('--linie-weg','#A78BFA'), weight:5, opacity:.95, dashArray:plan.route?null:'6 8', lineCap:'round'}).addTo(ebenen);
    st.forEach(function(s,i){
      var m=L.marker([s.lat,s.lng],{icon:markerIcon(i,s), draggable:i>0, autoPan:true, title:'Station '+(i+1)+': '+stationTitel(i), keyboard:true, zIndexOffset:i===gewaehlt?1000:0}).addTo(ebenen);
      m.bindTooltip((i+1)+' · '+s.name, {direction:'top'});
      m.on('click', function(){ waehle(i); if(sheetKlein()) sheetSetzen(false); });
      m.on('dragstart', function(){ m._ziehen=true; gewaehlt=i; stationZeigen(); m.openTooltip(); $('sheet-kopf').classList.add('zieht'); });
      m.on('drag', liveAktualisieren);
      m.on('dragend', function(){ $('sheet-kopf').classList.remove('zieht'); nachZiehen(i); m._ziehen=false; });
      marker.push(m);
    });
    stationZeigen();
    if(neuEinpassen) setTimeout(einpassen, 50);
  }
  // Linien auf der Karte zeichnet Leaflet, nicht CSS: Farbwert je Aussehen aus basis.css (UNICORN-491), dunkel der Ersatzwert
  function farbwert(name, ersatz){ try{ return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || ersatz; }catch(e){ return ersatz; } }
  function profilZeichnen(){
    var svg=$('profil'), p=plan.hoehenProfil;
    if(!p || p.length<2 || flach()){ svg.innerHTML=''; svg.style.display='none'; return; }
    svg.style.display='';
    var maxM=p[p.length-1].m||1, hs=p.map(function(x){ return x.h; }), lo=Math.min.apply(null,hs), hi=Math.max.apply(null,hs), sp=Math.max(6, hi-lo);
    function x(m){ return m/maxM*600; } function y(h){ return 110-(h-lo)/sp*80; }
    var d='M0,120 '+p.map(function(e){ return 'L'+x(e.m).toFixed(1)+','+y(e.h).toFixed(1); }).join(' ')+' L600,120 Z';
    var marken=plan.stationen.map(function(s,i){ if(s.nachMeter==null||s.hoehe==null) return ''; return '<circle cx="'+x(s.nachMeter).toFixed(1)+'" cy="'+y(s.hoehe).toFixed(1)+'" r="5" fill="'+farbe(i)+'" vector-effect="non-scaling-stroke"/>'; }).join('');
    svg.innerHTML='<path d="'+d+'" style="fill:color-mix(in srgb,var(--linie-weg,#A78BFA) 18%,transparent);stroke:var(--linie-weg,#A78BFA)" stroke-width="2" vector-effect="non-scaling-stroke"/>'+marken+
      '<text x="10" y="20" font-size="15" style="fill:var(--leise)">Höhe '+Math.round(lo)+' bis '+Math.round(hi)+' m</text>';
  }
  function startTextZeigen(){
    var form=plan.rundkurs?'Rundkurs':'Hin und zurück', ab=plan.adresse||'eure Haustür';   // Richtung zuerst, damit sie auf dem Handy nicht abgeschnitten wird
    $('start-text').textContent=HIMMEL[plan.richtung] ? 'Richtung '+HIMMEL[plan.richtung]+' · '+form+' · ab '+ab : 'Ab: '+ab+' · '+form;
  }
  // Routen von früher begannen manchmal am Gartenweg der Nachbarn (UNICORN-504): Route neu durch dieselben Stationen legen.
  // Erst ab 25 m daneben: Wegen ein paar Metern muss niemand neu drucken.
  // Genauso, wenn die Route oder der Heimweg einen unnötigen Umweg macht, ab 100 m (UNICORN-518).
  function wegRichten(){
    if(!plan.route || !plan.route.length || plan.luft || plan.geschafft || !(plan.stationen && plan.stationen.length>1)) return false;   // schon gespielt: nichts mehr ändern
    var soll=PlanerKern.routeDurch(netz, [haustuer()]), ist={lat:plan.route[0][0], lng:plan.route[0][1]};
    var r=neuRechnen(); if(!soll || !r.knoten) return false;
    var kuerzer=plan.strecke-r.strecke>=100 || (plan.heimweg!=null && r.heim!=null && plan.heimweg-r.heim>=100 && r.strecke-plan.strecke<100);
    if(PlanerKern.meter(soll.knoten[0], ist)<=25 && !kuerzer) return false;
    plan.route=r.route; plan.strecke=r.strecke; plan.heimweg=r.heim; plan.heimRoute=r.heimRoute; plan.heimGleich=r.heimGleich;
    plan.stationen.forEach(function(x,j){ x.nachMeter=r.nach[j]; });
    return true;
  }
  function heimNachrechnen(){ var r=neuRechnen(); if(r && !r.luft){ plan.heimweg=r.heim; plan.heimRoute=r.heimRoute; plan.heimGleich=r.heimGleich; } }
  function ergebnisZeigen(){
    var warEingabe=!kartenAnsicht();
    $('eingabe').hidden=true; $('ergebnis').hidden=false; document.body.classList.add('mit-karte');
    if(warEingabe && ergebnisZeigen.schon!=null && window.Bewegung) Bewegung.wechsel(function(){ return $('ergebnis'); }, 'blenden');   // Karte blendet ein, nichts wandert (UNICORN-178)
    if(plan.heimweg==null && netz) heimNachrechnen();
    var erstesErsatz=-1; plan.stationen.forEach(function(s,i){ if(erstesErsatz<0 && ersatz(i,s)) erstesErsatz=i; });
    plan.stationen.some(function(s,i){ if(zuEng(i,s)){ erstesErsatz=i; return true; } });   // zuerst die, an der etwas zu tun ist (UNICORN-543)
    if(gewaehlt>=plan.stationen.length) gewaehlt=0;
    if(erstesErsatz>=0 && !ergebnisZeigen.schon) gewaehlt=erstesErsatz;
    ergebnisZeigen.schon=true;
    if(sheetKlein()) sheetSetzen(false);
    startTextZeigen(); listeZeichnen(); kartenZeichnen(true);
  }
  function fussOrdnen(){ $('speichern').textContent={karten:'Weiter: ausdrucken', wege:'Zu den Wegkarten'}[ZIEL]||'Route übernehmen'; }
  function netzNachladen(){                      // gespeicherte Tour: Wegenetz im Hintergrund holen, damit Verschieben live rechnet
    if(netz || !plan || !plan.start) return;
    var radius=umkreis(plan.distanz||wahl.distanz, plan.rundkurs);
    netzLaedt=true;
    overpass(PlanerKern.overpassAbfrage(plan.start.lat, plan.start.lng, radius)).then(function(osm){
      osmCache={osm:osm, start:plan.start, distanz:plan.distanz||wahl.distanz, radius:radius}; wahl.start=plan.start;
      netz=PlanerKern.netzBauen(osm, {lat:plan.start.lat, lng:plan.start.lng, radius:radius});
      if(wegRichten()){ speichern(); listeZeichnen(); kartenZeichnen(false); hoehenNeu(); }
      else if(plan.heimweg==null || (plan.rundkurs && !plan.heimRoute)){ heimNachrechnen(); speichern(); kartenZeichnen(false); }
      kennzahlenZeigen(plan.strecke, plan.heimweg, plan.luft);
    })['catch'](function(){}).then(function(){ netzLaedt=false; });
  }

  // ---------- Erst fragen, dann ersetzen (UNICORN-543) ----------
  // Gehört die gespeicherte Route schon zu einer Party oder zu einem begonnenen Schnellstart (Weg gewählt, Karten gesehen oder gedruckt), fragt der Planer
  // vor der ersten neuen Route. „frisch“ steht in einer Route, bis sie übernommen ist: Wer noch aussucht, wird nichts gefragt. Gelesen wird, was
  // gespeichert ist, nicht was die Seite noch weiß: Druckseite, Party und andere Tabs schreiben dort hinein.
  var gefragt=false, frage=null, frageFertig=null;
  function gespeichert(){ var x=null; try{ x=localStorage.getItem(PLAN_KEY); var p=JSON.parse(x); return p && p.stationen && p.stationen.length>1 ? {text:x, plan:p} : null; }catch(e){ return null; } }
  function eigeneParty(){ return window.Party && Party.lesen(thema) || null; }
  function begonnen(p){ return !!(eigeneParty() || p.kartenDa || p.gedruckt || p.geschafft || (p.weg && !p.frisch)); }
  function fragen(neueAdresse, los){
    if(frageFertig) return;                       // sie steht schon da
    var g=gespeichert(); if(gefragt || !g || !begonnen(g.plan)){ los(); return; }
    if(!frage){
      frage=document.createElement('dialog'); frage.className='pl-frage'; frage.setAttribute('aria-labelledby','pl-frage-t'); document.body.appendChild(frage);
      frage.addEventListener('click', function(ev){ var b=ev.target.closest('[data-pl]'); if(b || ev.target===frage) frageZu(!!b && b.getAttribute('data-pl')==='neu'); });
      frage.addEventListener('close', function(){ frageZu(false); });                       // Escape
    }
    frage.innerHTML='<h2 id="pl-frage-t">Neue Route nehmen?</h2>'+frageText(g.plan, neueAdresse)+
      '<div class="knoepfe"><button type="button" class="knopf leer" data-pl="alt">Alte behalten</button><button type="button" class="knopf" data-pl="neu">Neue Route nehmen</button></div>';
    frageFertig=function(ja){ if(ja){ gefragt=true; los(); return; } wahlAusPlan(); $('start-info').textContent=''; segZeichnen(); status(''); toast('Eure Route bleibt, wie sie ist.'); };
    try{ history.pushState(Object.assign({}, history.state, {frage:1, tiefe:((history.state||{}).tiefe||0)+1}), '', location.href); }catch(e){}   // eigener Schritt: Die Zurück-Taste schließt nur die Frage
    if(frage.showModal) frage.showModal(); else frage.setAttribute('open','');
    frage.querySelector('[data-pl="alt"]').focus();
  }
  function frageZu(ja){                          // Knopf, Tipp daneben, Escape oder Zurück-Taste
    var f=frageFertig; if(!f) return; frageFertig=null;
    if(frage.close) frage.close(); else frage.removeAttribute('open');
    if(!(history.state && history.state.frage)){ f(ja); return; }
    window.addEventListener('popstate', function(){ f(ja); }, {once:true}); history.back();   // erst weiter, wenn der Verlauf wieder stimmt
  }
  // Was sich ändert: Treffpunkt und Abholzeit kommen aus der Route, solange niemand sie selbst eingetragen hat
  function frageText(alt, neueAdresse){
    var p=eigeneParty(), e=(p && p.erledigt)||{}, papier=!!p && Party.material(p, tour)==='papier', l=[], k='';
    l.push('Sie ersetzt '+(p ? 'die Route für '+(p.kind && p.kind.name ? Party.genitiv(p.kind.name)+' Party' : 'eure Party') : 'eure jetzige Route')+'.');
    if(p && p.fremd) l.push('Das gilt nur auf diesem Gerät.');
    else if(p){
      var treff=!p.treffpunkt && p.ort!=='drinnen', ab=!p.abholen;
      k=treff && ab ? (neueAdresse ? 'In der Einladung ändern sich dann Treffpunkt und Abholzeit.' : 'In der Einladung ändert sich dann die Abholzeit, bei einer neuen Adresse auch der Treffpunkt.')
        : treff ? 'In der Einladung ändert sich bei einer neuen Adresse der Treffpunkt. Die Abholzeit habt ihr selbst eingetragen, sie bleibt.'
        : ab ? 'In der Einladung ändert sich dann die Abholzeit. Der Treffpunkt bleibt.'
        : 'Treffpunkt und Abholzeit in der Einladung bleiben, wie ihr sie eingetragen habt.';
      if((treff || ab) && (e.einladen || e['schritt.einladen'])) k+=' Sie ist schon raus: Sagt den Gästen Bescheid.';
      l.push(k);
    }
    if(alt.gedruckt || (papier && (e.drucken || e['schritt.karten']))) l.push('Eure gedruckten Karten passen dann nicht mehr. Ihr druckt sie neu.');
    else if(alt.kartenDa || alt.weg || e.karten || e.drucken) l.push('Habt ihr schon Karten gedruckt, druckt ihr sie neu.');
    return l.map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('');
  }
  // „Eure Karten“ gehört zur alten Route: nach einer neuen wieder offen, auf Papier auch das Drucken und Ausschneiden.
  // Gibt zurück, was abgehakt war. „Vorige Route zurückholen“ legt es wieder hin.
  function kartenHakenWeg(){
    var p=eigeneParty(), e=(p && p.erledigt)||{}, papier=!!p && Party.material(p, tour)==='papier', war={};
    var l=['karten','schritt.karten'].concat(papier ? ['drucken','basteln'] : []);
    if(!p || p.fremd || !(l.some(function(x){ return e[x]; }) || e.drucken || e['schritt.basteln'])) return null;   // Gedrucktes zählte in party.js auch als „Karten angesehen“
    l.forEach(function(x){ war[x]=e[x]; e[x]=false; }); Party.speichern(p); return war;
  }
  function kartenHakenZurueck(war){
    var p=war && eigeneParty(); if(!p || p.fremd) return; p.erledigt=p.erledigt||{};
    Object.keys(war).forEach(function(x){ if(war[x]===undefined) delete p.erledigt[x]; else p.erledigt[x]=war[x]; }); Party.speichern(p);
  }

  // ---------- Planen ----------
  // Steht die Adresse da, stimmt die Meldung nicht mehr (UNICORN-554): Sie verschwindet beim Tippen. Andere Meldungen bleiben stehen.
  var ADRESSE_FEHLT='Bitte eine Startadresse eingeben oder den Standort-Knopf tippen.';
  function adresseDa(){ if($('status').textContent===ADRESSE_FEHLT && $('adresse').value.trim()) status(''); }
  function planenKlick(){
    if(!draussen() || (party && party.ort==='drinnen')){   // drinnen: nur Variante und Kinder merken
      if(!(plan && plan.stationen && plan.stationen.length)) plan={format:1, thema:thema, stationen:[], strecke:0};   // eine geplante Route bleibt für draußen liegen
      speichern(); location.href=weiterAdresse(); return;
    }
    var text=$('adresse').value.trim();
    if(!wahl.start && !text){ status(ADRESSE_FEHLT, true); return; }
    fragen(!!plan && text!==(plan.adresse||''), function(){ streckePlanen(text); });
  }
  function streckePlanen(text){
    $('planen').disabled=true; versuch=0; ohneNummer=false;
    var startHolen = (wahl.start && (!text || text===wahl.adresse)) ? Promise.resolve(wahl.start) : (status('Adresse wird gesucht …'), startFinden(text).then(function(a){ wahl.start={lat:a.lat,lng:a.lng}; wahl.adresse=text; ohneNummer=a.ohneNummer; $('start-info').textContent=a.name; return wahl.start; }));
    startHolen.then(function(start){
      if(osmCache && osmCache.start===start && umkreis(wahl.distanz, wahl.rundkurs)<=osmCache.radius) return rechnen();   // gleiche Gegend: Daten wiederverwenden
      status('Wege, Bänke, Zäune und Kreuzungen werden geladen …');
      var geduld=setTimeout(function(){ status('Die Kartendienste sind gerade gut besucht. Noch einen Moment, das kann bis zu einer Minute dauern …'); geduld=setTimeout(function(){ status('Fast geschafft, die Karte sucht noch Wege in eurer Gegend …'); }, 30000); }, 12000);
      var radius=umkreis(wahl.distanz, wahl.rundkurs);
      return overpass(PlanerKern.overpassAbfrage(start.lat, start.lng, radius)).then(function(osm){ clearTimeout(geduld); osmCache={osm:osm, start:start, distanz:wahl.distanz, radius:radius}; netz=null; return rechnen(); }, function(e){ clearTimeout(geduld); throw e; });
    })['catch'](function(e){ status(fehlerText(e), true); })
    .then(function(){ $('planen').disabled=false; });
  }
  function rechnen(){
    status('Die Route wird geplant …');
    var vorher=gewaehlt;
    return PlanerKern.planen(osmCache.osm, {start:osmCache.start, radius:osmCache.radius, richtung:wahl.richtung, distanz:wahl.distanz, adresse:wahl.adresse, rundkurs:wahl.rundkurs, stationen:tour.stationen, hoehen:hoehen, versuch:versuch})
      .then(function(r){
        netz=r.netz;
        var g=gespeichert(), alt=g ? g.text : plan && plan.stationen && plan.stationen.length>1 ? JSON.stringify(plan) : null, war=g ? g.plan : plan||{};
        plan={format:1, thema:thema, adresse:wahl.adresse, start:osmCache.start, richtung:wahl.richtung, distanz:wahl.distanz, rundkurs:wahl.rundkurs,
              strecke:r.strecke, stationen:r.stationen, route:r.route, hoehenProfil:r.hoehenProfil, varianten:r.varianten,
              heimweg:r.heimweg, heimRoute:r.heimRoute, heimGleich:r.heimGleich, frisch:1};
        ['erz','erzSelbst','erzStand'].forEach(function(x){ if(war[x]!=null) plan[x]=war[x]; });   // wer erzählt, hängt nicht an der Route
        speichern(); merkeRoute(alt, kartenHakenWeg()); if(eigeneParty()) gefragt=true; status('');   // erste Route neben einer Party: Wer weiter aussucht, wird nicht gefragt. Ohne Party reicht „frisch“
        ergebnisZeigen.schon=false; gewaehlt=vorher; if(kartenAnsicht()) ergebnisZeigen(); else gehe('karte');   // von der Eingabe: neuer Schritt im Verlauf
        toast((r.varianten>1?'Route '+(r.versuch+1)+' von '+r.varianten+'. ':'')+(ohneNummer ? 'Eure Hausnummer kennt die Karte nicht, wir starten in der Straße. Passt das nicht, tippt oben auf die Adresse.' : (r.varianten>1 ? '' : 'Eure Route steht. ')+'Gefällt sie euch?'));
        ohneNummer=false;
      })['catch'](function(e){ status(fehlerText(e), true); });
  }

  function verbinden(){
    $('variante').addEventListener('click', function(e){
      var b=e.target.closest('button[data-spielart]'); if(!b) return;
      var o=b.getAttribute('data-spielart'); wahl.variante=Spielart.aus(o, wahl.variante==='b'); segZeichnen();
      if(o==='draussen'){ if(wahl.start) vorladen(); else { window.scrollTo(0,0); $('adresse').focus({preventScroll:true}); } }   // gleich tippen können
      else planenKlick();                          // drinnen gibt es hier nichts einzustellen: gleich zur Party (UNICORN-447)
    });
    $('form').addEventListener('click', function(e){ var b=e.target.closest('button[data-f]'); if(!b) return; var neu=b.getAttribute('data-f')==='true'; if(neu!==wahl.rundkurs){ wahl.distanz=Math.round(wahl.distanz*(neu?2:0.5)/50)*50; } wahl.rundkurs=neu; segZeichnen(); });
    $('richtung').addEventListener('click', function(e){ var b=e.target.closest('button[data-r]'); if(!b) return; wahl.richtung=b.getAttribute('data-r'); segZeichnen(); });
    $('distanz').addEventListener('input', function(){ wahl.distanz=+this.value; $('distanz-wert').textContent=km(wahl.distanz); streckeKurz(); });
    $('k-minus').addEventListener('click', function(){ wahl.kinder=Math.max(tour.kinder.min, wahl.kinder-1); segZeichnen(); });
    $('k-plus').addEventListener('click', function(){ wahl.kinder=Math.min(tour.kinder.max, wahl.kinder+1); segZeichnen(); });
    $('adresse').addEventListener('input', function(){ if(this.value.trim()!==wahl.adresse){ wahl.start=null; $('start-info').textContent=''; } adresseDa(); vorschlagen(this.value); });
    // Bei langsamem Netz steht schon etwas im Feld, bevor die Seite zuhört: dann gleich vorschlagen (UNICORN-478)
    if(document.activeElement===$('adresse') && $('adresse').value.trim()) vorschlagen($('adresse').value);
    $('adresse').addEventListener('keydown', function(e){
      var l=vorschlagListe;
      if(e.key==='Enter' && vorschlagAktiv<0 && this.value.trim()){ e.preventDefault(); vorschlaegeZu(); $('adresse').blur(); planenKlick(); return; }   // „Los“ auf der Tastatur
      if($('vorschlaege').hidden || !l.length) return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); vorschlagAktiv=(vorschlagAktiv+(e.key==='ArrowDown'?1:-1)+l.length)%l.length; vorschlaegeZeichnen(); }
      else if(e.key==='Enter' && vorschlagAktiv>=0){ e.preventDefault(); vorschlagWaehlen(vorschlagAktiv); }
      else if(e.key==='Escape'){ vorschlaegeZu(); }
    });
    $('adresse').addEventListener('blur', function(){ setTimeout(vorschlaegeZu, 200); });
    $('vorschlaege').addEventListener('mousedown', function(e){ e.preventDefault(); });   // Tippen auf einen Vorschlag schließt die Liste nicht vorher
    $('vorschlaege').addEventListener('click', function(e){ var li=e.target.closest('li[data-i]'); if(li) vorschlagWaehlen(+li.getAttribute('data-i')); });
    $('hier').addEventListener('click', function(){
      if(!navigator.geolocation){ toast('Dieses Gerät kann den Standort nicht bestimmen.'); return; }
      status('Standort wird bestimmt …');
      navigator.geolocation.getCurrentPosition(function(p){
        wahl.start={lat:p.coords.latitude, lng:p.coords.longitude}; wahl.adresse='Mein Standort'; $('adresse').value='Mein Standort';
        $('start-info').textContent='Genauigkeit etwa '+Math.round(p.coords.accuracy)+' m'; status(''); gleichPlanen();
      }, function(){ status('Standort nicht erlaubt. Bitte die Adresse eintippen.', true); }, {enableHighAccuracy:true, timeout:15000});
    });
    $('hier-setzen').addEventListener('click', function(){ vorOrtStart(gewaehlt); });
    $('rueckgaengig').addEventListener('click', rueckgaengig);
    sheetZiehenEinrichten();
    $('planen').addEventListener('click', planenKlick);
    $('zur-route').addEventListener('click', function(){ gehe('karte'); });
    $('start-pille').addEventListener('click', function(){ gehe('eingabe'); });
    $('aendern').addEventListener('click', function(){ gehe('eingabe'); });
    $('liste').addEventListener('click', function(e){ var b=e.target.closest('button[data-i]'); if(b) waehle(+b.getAttribute('data-i')); });
    $('anders').addEventListener('click', function(){
      if(!osmCache){ if(netzLaedt) toast('Die Wege laden noch. Gleich nochmal tippen.'); else gehe('eingabe'); return; }
      var b=this;
      fragen(false, function(){
        b.disabled=true; b.textContent='Moment …'; versuch++;
        rechnen().then(function(){ b.disabled=false; b.textContent='Andere Route'; });
      });
    });
    $('speichern').addEventListener('click', function(){ delete plan.frisch; gefragt=false; speichern(); routeMelden(!SCHNELL); location.href=weiterAdresse(); });
    if(window.Konto && Konto.aktiv()) $('teilen').hidden=true;   // geteilt wird geschützt über die Party-Seite
    $('teilen').addEventListener('click', function(){
      speichern(); var link=spielLink(plan);
      if(navigator.share){ navigator.share({title:tour.titel, text:'Unsere Schatzsuche', url:link})['catch'](function(){}); return; }
      try{ navigator.clipboard.writeText(link).then(function(){ toast('Link kopiert. Auf dem Tablet öffnen, dann ist die Tour dort.'); }, function(){ prompt('Link kopieren:', link); }); }catch(e){ prompt('Link kopieren:', link); }
    });
  }

  // Katalog dazu (UNICORN-349): „Auf Papier“ gibt es nur bei Themen mit „papier“ im Katalog. Fehlt er, bleibt es bei den Wegen mit Tablet.
  var katalog=fetch('themen/index.json').then(function(r){ return r.ok ? r.json() : null; })['catch'](function(){ return null; });
  fetch('themen/'+thema+'/tour.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(t){
    return katalog.then(function(k){
    if(window.Party && Party.papierMerken) Party.papierMerken(t, ((k && k.themen)||[]).filter(function(x){ return x.id===thema; })[0]); return t; });
  }).then(function(t){
    tour=t; document.title='Route planen · '+t.titel;
    // Gerät des Themas statt „Spiegel“ (UNICORN-289): „im Fernrohr“, „in der Lupe“, „das Zauberbuch“
    if(window.Party && Party.geraet) Array.prototype.forEach.call(document.querySelectorAll('[data-geraet]'), function(el){
      var der=Party.geraet(t, 'der');
      el.textContent=el.getAttribute('data-geraet')==='im' ? (der.split(' ')[0]==='die' ? 'in der ' : 'im ')+Party.geraet(t, 'kurz') : der;
    });
    $('untertitel').textContent=t.titel;
    wahl.distanz=t.strecke.standard; wahl.kinder=t.kinder.standard;
    try{ plan=JSON.parse(localStorage.getItem(PLAN_KEY)||'null'); }catch(e){ plan=null; }
    if(plan){
      wahl.variante=plan.variante||wahl.variante; wahl.kinder=plan.kinder||wahl.kinder; wahl.material=plan.material||wahl.material;
      if(plan.distanz) wahl.distanz=plan.distanz;
      wahl.rundkurs=!!plan.rundkurs;
      if(plan.richtung) wahl.richtung=plan.richtung;
      if(plan.start){ wahl.start=plan.start; wahl.adresse=plan.adresse||''; $('adresse').value=wahl.adresse; }
    }
    partyDa=window.Party && Party.lesen(thema); party=SCHNELL ? null : partyDa; fussOrdnen();   // Schnellstart: ohne Party, auch wenn eine auf dem Gerät liegt (UNICORN-496)
    if(SCHNELL && partyDa && !plan) wahl.kinder=partyDa.kinder||wahl.kinder;
    if(party){                                   // Party gibt Variante und Kinder vor, der Planer kümmert sich nur um die Route
      wahl.variante=Party.variante(party); wahl.kinder=party.kinder;
      $('sek-variante').hidden=true; $('sek-kinder').hidden=true;
      if(party.kind && party.kind.name) $('titel').firstChild.textContent='Route für '+party.kind.name;
    }
    // Draußen ist vorgewählt (UNICORN-478): Das Adressfeld steht gleich da, die Spielart ist eine Zeile mit „ändern“. Wegkarten gibt es nur für draußen.
    if(!party && (!wahl.variante || ZIEL==='wege')) wahl.variante=Spielart.aus('draussen', false);
    // ?ort=drinnen oder ?ort=draussen (UNICORN-460, Regen-Seite MAR-190): Die Adresse wählt die Spielart vor, auch gegen die letzte Wahl.
    // Eine Party gibt die Spielart vor, die Wegkarten gibt es nur draußen: dann zählt die Adresse nicht.
    if(!party && ZIEL!=='wege' && /^(drinnen|draussen)$/.test(q.get('ort')||'')) wahl.variante=Spielart.aus(q.get('ort'), wahl.variante==='b');
    if(ZIEL==='wege') $('sek-variante').hidden=true;
    if(SCHNELL) $('tipp-geraet').hidden=true;    // kein Tablet, kein GPS: der Rat zum Gerät passt hier nicht (UNICORN-512)
    // Papier oder Tablet ist noch offen (UNICORN-554): Der Rat gilt nur, falls es das Tablet wird. Vorher stand dort „das bei der Tour der Spiegel ist“.
    else if(wahlOffen()) $('tipp-geraet').textContent='Spielt ihr später mit Tablet, nehmt zum Setzen der Punkte dasselbe Gerät wie bei der Tour. Jedes Gerät misst etwas anders, so öffnen die Stationen genauer.';
    if(!party && window.Weg && Weg.pfad){        // Wegweiser nur auf dem ersten Weg (UNICORN-54)
      $('wegweiser').innerHTML=Weg.pfad('route');
      if(SCHNELL) document.body.classList.add('nur-weg');   // Schnellstart: erst die Karte mit eurem Weg, die Stationskarte kommt beim Antippen (UNICORN-492)
      if(SCHNELL) $('wegweiser').innerHTML=Weg.schnell(1)+'<p class="feld-hinweis" id="ziel-satz">Adresse eintippen, alles ausdrucken, losgehen. Ihr lest vor, die Kinder folgen den Karten.</p>';
      else if(wahlOffen()) $('wegweiser').innerHTML='<p class="feld-hinweis" id="wahl-satz"></p>';
      else if(!ZIEL) $('wegweiser').innerHTML+='<p class="feld-hinweis" id="party-satz">Zuerst eure Route. Danach ladet ihr Gäste ein'+(Party.materialVorwahl(tour, true)==='papier' ? ' und wählt, wer erzählt: '+Party.figur(tour)+' auf dem Tablet oder ihr selbst' : '')+'.</p>';   // roter Faden der ganzen Party (UNICORN-506)
    }
    segZeichnen(); verbinden();
    if(history.state && history.state.frage) history.back();                               // neu geladen, während die Frage offen war (UNICORN-543)
    var s=zustand();                             // neu geladen oder aus dem Zurück-Speicher: Ansicht aus dem Verlauf
    if(!s) try{ history.replaceState({planer:plan && plan.stationen && plan.stationen.length ? 'karte' : 'eingabe', vorher:null, tiefe:0}, '', location.href); }catch(e){}
    if(plan && plan.stationen && plan.stationen.length && (!s || s.planer==='karte')){ ergebnisZeigen(); netzNachladen(); }
  })['catch'](function(e){ Zustand.melden(e, 'planer.js'); status(Zustand.ohneNetz(e) ? 'Ohne Internet geht das gerade nicht. Prüft die Verbindung und ladet die Seite neu.' : 'Die Tour lässt sich gerade nicht öffnen. Ladet die Seite bitte neu.', true); });
})();
