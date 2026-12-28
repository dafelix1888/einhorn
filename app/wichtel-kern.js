// Wichtel Bommi (UNICORN-141): Auswahl, Material-Weg und eigener Zeitplan. Ohne Bildschirm, damit Tests es direkt prüfen.
// Daten kommen aus themen/wichtel/material.json und themen/wichtel/geschichten.json. Datum immer als "JJJJ-MM-TT".
(function(wurzel){
  'use strict';
  var TAG=86400000;
  function d(iso){ var t=iso.split('-'); return new Date(Date.UTC(+t[0], +t[1]-1, +t[2])); }
  function iso(dt){ return dt.toISOString().slice(0,10); }
  function plus(s, n){ return iso(new Date(d(s).getTime()+n*TAG)); }
  function gueltig(s){ return typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d(s)); }

  // Saison: bis Heiligabend dieses Jahr, danach das nächste.
  function saison(heute){ var j=+heute.slice(0,4); return heute.slice(5)>'12-24' ? j+1 : j; }

  function paket(material, name){ var p=material.pakete[name]; return p ? p.nr.slice() : []; }
  // Welches Paket passt genau zur Auswahl (sonst null = eigene Auswahl).
  function welchesPaket(material, nrs){
    var s=nrs.slice().sort(function(a,b){return a-b;}).join(',');
    for(var k in material.pakete) if(material.pakete[k].nr.join(',')===s) return k;
    return null;
  }
  // Was je Geschichte gekauft und was gebastelt wird.
  function kaufListe(material, szenario){
    if(szenario==='kaufen') return material.artikel.map(function(a){ return a.id; });
    return (material.szenarien[szenario] && material.szenarien[szenario].kauf) || [];
  }

  // Der ganze Plan. wahl = {nr:[...], szenario, erster, letzter, sonntage, eigene:{nr:datum}}
  function plan(material, geschichten, wahl, heute){
    var nrs=auswahl(wahl.nr), szen=material.szenarien[wahl.szenario] ? wahl.szenario : 'gemischt';
    var auto=tage(nrs, wahl), kauf=kaufListe(material, szen), vorher=material.bestellen_tage_vorher||4;
    var titel={}; (geschichten.geschichten||geschichten).forEach(function(g){ titel[g.nr]=g; });
    var zeilen=nrs.map(function(nr){
      var e=wahl.eigene && wahl.eigene[nr];
      return { nr:nr, titel:titel[nr]?titel[nr].titel:'Geschichte '+nr, wert:titel[nr]?titel[nr].wert:'', datum: gueltig(e)?e:auto[nr], eigen: gueltig(e), kaufen:[], basteln:[], material:[] };
    }).sort(function(a,b){ return a.datum<b.datum?-1:a.datum>b.datum?1:a.nr-b.nr; });
    var summe=0, offen=0;
    zeilen.forEach(function(z, i){
      material.artikel.forEach(function(a){
        if(!(a.nr===z.nr || (a.nr==='alle' && i===0))) return;
        if(a.aus){ var ausGekauft=kauf.indexOf(a.aus)>=0; z.basteln.push(ausGekauft ? a.name+' bereitlegen' : a.selbst); z.material.push({ id:a.id, name:a.name, gekauft:ausGekauft, selbst:a.selbst, vorlage:a.vorlage||null }); return; }
        if(kauf.indexOf(a.id)>=0){ z.kaufen.push(a); if(a.preis==null) offen++; else summe+=a.preis; }
        else z.basteln.push(a.selbst);
        z.material.push({ id:a.id, name:a.name, gekauft:kauf.indexOf(a.id)>=0, selbst:a.selbst, extra:!!a.extra, vorlage:a.vorlage||null });
      });
      z.basteln.push('Brief von Oma Mooswinkel ausdrucken');
      z.bestellenBis = z.kaufen.length ? plus(z.datum, -vorher) : null;
      z.bastelnBis = plus(z.datum, -1);
      z.knapp = !!(z.bestellenBis && heute && z.bestellenBis<heute);
      z.vorbei = !!(heute && z.datum<heute);
    });
    return { zeilen:zeilen, szenario:szen, summe:Math.round(summe*100)/100, ohnePreis:offen };
  }

  // Dateien einer Geschichte (UNICORN-143). Geschichte 1 liegt noch im Muster-Ordner, die übrigen kommen nach themen/wichtel/g<nr>/ (UNICORN-138).
  var ORDNER={1:'themen/wichtel/muster/'};
  function medien(nr){
    nr=+nr; var o=ORDNER[nr]||('themen/wichtel/g'+nr+'/'), b=[];
    for(var i=1;i<=5;i++) b.push({ bild:o+'g'+nr+'-bild'+i+'.jpg', ton:o+'g'+nr+'-bild'+i+'.mp3' });
    // aufbau: Beispiel-Bild „So könnte es aussehen“ für die Eltern (UNICORN-219), nur wenn geschichten.json `aufbauBild` hat.
    return { video:o+'g'+nr+'-video.mp4', bilder:b, aufbau:o+'g'+nr+'-aufbau.jpg', ersatz:'themen/wichtel/einstieg.jpg' };
  }

  // Welche Geschichte ist heute dran: ?nr= gewinnt, sonst die letzte im Zeitplan, deren Tag erreicht ist, sonst die erste.
  function heutige(zeilen, heute, wunsch){
    wunsch=+wunsch; if(wunsch>=1 && wunsch<=8) return wunsch;
    if(!zeilen || !zeilen.length) return 1;
    var nr=zeilen[0].nr; zeilen.forEach(function(z){ if(z.datum<=heute) nr=z.nr; });
    return nr;
  }

  // Material besorgen (UNICORN-137): Kauf-Artikel einmal je Artikel mit Link und frühestem Bestelltag, Basteln je Geschichte.
  function link(a){
    var u=a.asin ? 'https://www.amazon.de/dp/'+a.asin : 'https://www.amazon.de/s?k='+encodeURIComponent(a.suche||a.name).replace(/%20/g,'+');
    var pa=wurzel.Partner || (typeof module!=='undefined' && typeof require==='function' ? require('./partner.js') : null);   // Partner-ID (UNICORN-11), leer = aus
    return pa ? pa.link(u) : u;
  }
  // Basteln je Geschichte (UNICORN-179): `was` wie bisher als Text, dazu `statt` = gekaufte Teile dieser Geschichte mit Ersatz
  // zum Selbermachen (Ziel des Sprungs „Selbst machen“) und `vorlagen` = Seiten der Druckvorlagen für selbst gemachte Teile.
  function einkauf(p){
    var nach={}, kaufen=[], basteln=[];
    p.zeilen.forEach(function(z){
      z.kaufen.forEach(function(a){
        var e=nach[a.id];
        if(!e){ e=nach[a.id]={ id:a.id, name:a.name, preis:a.preis, geschaetzt:!!a.geschaetzt, link:link(a), selbst:a.selbst, extra:!!a.extra, vorlage:a.vorlage||null, nr:[], bis:z.bestellenBis }; kaufen.push(e); }
        e.nr.push(z.nr); if(z.bestellenBis<e.bis) e.bis=z.bestellenBis;
      });
      var statt=z.kaufen.map(function(a){ return { id:a.id, name:a.name, selbst:a.selbst, vorlage:a.vorlage||null }; });
      var vorlagen=(z.material||[]).filter(function(m){ return !m.gekauft && m.vorlage; }).map(function(m){ return { id:m.id, seite:m.vorlage }; });
      basteln.push({ nr:z.nr, titel:z.titel, bis:z.bastelnBis, was:z.basteln.slice(), statt:statt, vorlagen:vorlagen });
    });
    kaufen.sort(function(a,b){ return a.bis<b.bis?-1:a.bis>b.bis?1:0; });
    return { kaufen:kaufen, basteln:basteln, summe:p.summe, ohnePreis:p.ohnePreis };
  }

  // Material-Weg auf einen Blick (UNICORN-179): Kosten, Aufwand (Teile zum Basteln, ohne die Briefe) und frühester Bestelltag.
  // wahl wie bei plan(), mit dem Weg, der verglichen werden soll.
  function wegWerte(material, geschichten, wahl, heute){
    var p=plan(material, geschichten, wahl, heute), e=einkauf(p), basteln=0;
    p.zeilen.forEach(function(z){ z.material.forEach(function(m){ if(!m.gekauft) basteln++; }); });
    var bis=e.kaufen.length ? e.kaufen[0].bis : null;
    return { szenario:p.szenario, summe:p.summe, ohnePreis:p.ohnePreis, kaufen:e.kaufen.length, basteln:basteln, bis:bis, knapp:!!(bis && heute && bis<heute) };
  }
  // Was sich beim Wechsel ändert, in Zahlen (Vorbild: Spielart.wechsel). Liefert Sätze, leer wenn alt und neu gleich sind.
  function wegWechsel(alt, neu){
    if(!alt || !neu || alt.szenario===neu.szenario) return [];
    var l=[], dk=neu.kaufen-alt.kaufen, db=neu.basteln-alt.basteln, ds=Math.round((neu.summe-alt.summe)*100)/100;
    function teile(n){ return n+(n===1?' Teil':' Teile'); }
    if(dk<0) l.push(teile(-dk)+' weniger bestellen'+(neu.kaufen?'':', also gar nichts mehr')+(ds<0?', ca. '+euro(-ds)+' weniger':''));
    if(dk>0) l.push(teile(dk)+' mehr bestellen'+(ds>0?', ca. '+euro(ds)+' mehr':''));
    if(db>0) l.push(teile(db)+' mehr basteln');
    if(db<0) l.push(teile(-db)+' weniger basteln'+(neu.basteln?'':', nur noch die Briefe drucken'));
    // Bestelltag schon vorbei (knapp): kein Datum aus der Vergangenheit, sondern „heute“ (Felix 29.11.).
    if(neu.bis && neu.knapp) l.push('Bestelltag schon vorbei: am besten heute bestellen');
    else if(neu.bis && neu.bis!==alt.bis) l.push('Bestellen bis '+kurz(neu.bis)+(alt.bis && !alt.knapp?' statt '+kurz(alt.bis):''));
    else if(neu.bis && neu.bis===alt.bis) l.push('Bestellen bis bleibt '+kurz(neu.bis));
    return l;
  }

  // Vorbereitungs-Seite einer Geschichte: Aufbau in drei Schritten plus fester Bommel-Schritt, Material zum gewählten Weg, Mitmach-Aufgabe, Brief.
  function vorbereitung(zeile, g){
    g=g||{};
    var farbe=g.bommel ? g.bommel+'en ' : '';
    var aufbau=(g.aufbau||[]).slice(0,3);
    // Häkchen-Liste „Startklar für morgen?“ (UNICORN-197): kurze Zeile je Schritt, der ganze Satz hinter „Genauer“.
    // Den Bommel-Schritt gibt es nur, wenn kein Schritt den Bommel schon nennt.
    var liste=aufbau.map(function(a, i){ return { kurz:(g.kurz||[])[i]||a, lang:a }; });
    var bommelDa=aufbau.some(function(a){ return /bommel/i.test(a); });
    aufbau.push('Zum Schluss: einen '+farbe+'Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da.');
    if(!bommelDa) liste.push({ kurz:'Bommel dazulegen', lang:aufbau[aufbau.length-1] });
    return { nr:zeile.nr, titel:zeile.titel, datum:zeile.datum, bastelnBis:zeile.bastelnBis, aufbau:aufbau, liste:liste,
      material:zeile.material.slice(), mitmachen:g.mitmachen||'', brief:g.brief||'', bommel:g.bommel||'' };
  }

  // Alle Geschichten immer erreichbar (UNICORN-297): die Geschichten, die nicht im Zeitplan stehen, nach Nummer.
  // Ohne Tag und ohne Bestellung: Material steht als „selbst gemacht“ da, bis die Geschichte in den Zeitplan kommt.
  function weitere(material, geschichten, wahl){
    var drin=auswahl(wahl.nr), o={}; for(var k in wahl) o[k]=wahl[k];
    o.nr=[1,2,3,4,5,6,7,8]; o.eigene={};
    return plan(material, geschichten, o, null).zeilen.filter(function(z){ return drin.indexOf(z.nr)<0; }).map(function(z){
      z.geplant=false; z.datum=null; z.eigen=false; z.bestellenBis=null; z.bastelnBis=null; z.kaufen=[]; z.knapp=false; z.vorbei=false;
      z.material.forEach(function(m){ m.gekauft=false; });
      return z;
    }).sort(function(a,b){ return a.nr-b.nr; });
  }
  // Eine weitere Geschichte in den Zeitplan nehmen (UNICORN-297). Die Tage der anderen bleiben, wie sie sind.
  // Die neue bekommt den ersten freien Tag ab morgen, nach Geschichte 1 und vor Geschichte 8 (Finale).
  // Ist dazwischen nichts frei: der Tag vor dem Finale. Ist das Finale schon vorbei: morgen.
  // Liefert { nr:[…], eigene:{…}, datum } oder null (Wahl unvollständig, Nr. schon drin oder ungültig).
  function dazunehmen(wahl, nr, heute){
    nr=+nr; var t=termine(wahl);
    if(!t || !(nr>=1 && nr<=8) || t[nr] || !gueltig(heute)) return null;
    var eigene={}, belegt={};
    Object.keys(t).forEach(function(k){ eigene[k]=t[k]; belegt[t[k]]=true; });
    var start=plus(heute, 1), ende=t[8], tag=null;
    if(t[1]>=start) start=plus(t[1], 1);
    for(var x=start; x<ende; x=plus(x, 1)) if(!belegt[x]){ tag=x; break; }
    if(!tag) tag = start<ende ? plus(ende, -1) : start;
    eigene[nr]=tag;
    return { nr:auswahl(wahl.nr.concat([nr])), eigene:eigene, datum:tag };
  }

  // Termine je Geschichte für das Konto (UNICORN-139): Der Server schickt am Vorabend die Erinnerung und rechnet selbst nicht.
  // wahl wie in sj.wichtel. Liefert { "2":"2026-12-05", … } oder null, wenn die Wahl unvollständig ist.
  function termine(wahl){
    if(!wahl || !wahl.nr || !gueltig(wahl.erster) || !gueltig(wahl.letzter)) return null;
    var nrs=auswahl(wahl.nr), auto=tage(nrs, { erster:wahl.erster, letzter:wahl.letzter, sonntage: wahl.paket==='advent' }), t={};
    nrs.forEach(function(nr){ var e=wahl.eigene && wahl.eigene[nr]; t[nr]=gueltig(e) ? e : auto[nr]; });
    return t;
  }

  // Konto ab Geschichte 2 (UNICORN-144): Geschichte 1 ist geschenkt, ab Nr. 2 braucht es die Anmeldung.
  function braucheKonto(nr){ return +nr>=2; }
  // Abgleich Gerät ↔ Konto. lokal und server.daten: { wahl, gespielt:[Nr.], zeit:ms der letzten Änderung }.
  // Die neuere Wahl gewinnt (ohne Wahl auf dem Gerät immer die vom Konto), gespielte Geschichten werden vereinigt.
  // hochladen = das Ergebnis weicht vom Konto ab.
  function abgleich(lokal, server){
    lokal=lokal||{}; var s=(server&&server.daten)||null;
    var lw=lokal.wahl&&lokal.wahl.nr ? lokal.wahl : null, sw=s&&s.wahl&&s.wahl.nr ? s.wahl : null;
    var vomKonto=!!sw && (!lw || (+s.zeit||0)>(+lokal.zeit||0));
    var gesp=[]; (lokal.gespielt||[]).concat(s&&s.gespielt||[]).forEach(function(n){ n=+n; if(n>=1 && n<=8 && gesp.indexOf(n)<0) gesp.push(n); });
    gesp.sort(function(a,b){ return a-b; });
    var daten={ wahl: vomKonto ? sw : lw, gespielt:gesp, zeit: vomKonto ? +s.zeit||0 : +lokal.zeit||0 };
    // Messung (UNICORN-140): Familien-Kennung und Prüf-Markierung gehören zum Konto; was im Konto steht, gilt.
    var fam=(s&&s.familie)||lokal.familie||null, pr=(s&&s.pruefung)||lokal.pruefung||null;
    if(fam) daten.familie=fam; if(pr) daten.pruefung=pr;
    if(!daten.wahl && !gesp.length && !fam) return { daten:daten, hochladen:false, vomKonto:false };
    var gleich=!!s && JSON.stringify({w:s.wahl||null, g:(s.gespielt||[]).slice().sort(function(a,b){ return a-b; }), z:+s.zeit||0, f:s.familie||null, p:s.pruefung||null})===JSON.stringify({w:daten.wahl||null, g:gesp, z:daten.zeit, f:fam, p:pr});
    return { daten:daten, hochladen:!gleich, vomKonto:vomKonto };
  }

  // Zeitplan und Stand stehen in weitermachen.js (Stand, UNICORN-454): eine Stelle rechnet, Startadresse und Übersicht zeigen
  // dasselbe. Hier nur weitergereicht; die Seiten laden weitermachen.js vor oder neben dieser Datei.
  function K(){ var S=wurzel.Stand || (typeof require==='function' ? require('./weitermachen.js').Stand : null); if(!S) throw new Error('weitermachen.js fehlt'); return S; }
  function kurz(s){ return K().kurz(s); }
  function advent(jahr){ return K().advent(jahr); }
  function auswahl(nrs){ return K().auswahl(nrs); }
  function tage(nrs, o){ return K().tage(nrs, o); }
  function dran(zeilen, heute){ return K().dran(zeilen, heute); }
  function naechste(zeilen, heute, gespielt){ return K().naechste(zeilen, heute, gespielt); }
  function fortschritt(zeilen, gespielt){ return K().fortschritt(zeilen, gespielt); }
  function stand(wahl, gespielt, heute, feedback){ return K().wichtelStand(wahl, gespielt, heute, feedback); }

  function euro(x){ return x.toFixed(2).replace('.',',').replace(',00','')+' €'; }
  function etwa(x){ return 'etwa '+Math.max(1, Math.round(x))+' €'; }   // glatter Betrag für Summen, wie auf der Landingpage (UNICORN-217)

  var WK={ saison:saison, advent:advent, paket:paket, welchesPaket:welchesPaket, auswahl:auswahl, tage:tage, plan:plan, kurz:kurz, plus:plus, euro:euro, etwa:etwa, gueltig:gueltig, medien:medien, heutige:heutige, einkauf:einkauf, link:link, fortschritt:fortschritt, dran:dran, vorbereitung:vorbereitung, braucheKonto:braucheKonto, abgleich:abgleich, termine:termine,
    wegWerte:wegWerte, wegWechsel:wegWechsel, naechste:naechste, stand:stand, weitere:weitere, dazunehmen:dazunehmen };
  if(typeof module!=='undefined' && module.exports) module.exports=WK; else wurzel.WichtelKern=WK;
})(this);
