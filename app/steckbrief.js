// Steckbrief je Abenteuer (UNICORN-344, HPM-2 A8): für wen, wie lange, wie viel Arbeit für die Eltern, was es kostet.
// Eine Quelle: Die Zahlen kommen aus denselben Daten und Rechnungen wie der Plan der App, nicht aus einer zweiten Liste.
//   Schatzsuche: Alter und Preis aus app/themen/index.json, Kinderzahl aus tour.kinder, Dauer aus tour.dauer und index.json,
//     Vorbereiten = Summe der Minuten je Schritt aus Party.aufgaben() (a.min, dieselben Werte wie „ca. 10 Min.“ im Plan), über Party.wegZahlen für jeden Weg der Wahl,
//     einmal die Strecke ablaufen und alles verstecken aus Party.ablaufen() (UNICORN-491: steht immer für sich, nie in „vorbereiten“),
//     Material aus Party.materialWege(): niedrigster bis höchster Preis über alle
//     Wege, drinnen und draußen. Minuten und Material gelten in jeder Schatzsuche für dieselbe Kinderzahl KINDER (UNICORN-375),
//     damit man zwei Schatzsuchen vergleichen kann. Die Karten der Wahl rechnen weiter mit der Kinderzahl der Party.
//   Wichtel: Geschichten und Material aus geschichten.json und material.json über WichtelKern.wegWerte().
//   Planen: Messwert im Block `steckbrief` der Daten (planenMin), sonst nirgends erfasst.
// Im Browser: window.Steckbrief, in Node: require('./steckbrief.js'). Die Landingpage zeigt die vier Zeilen mit
// data-steckbrief und data-zeile="fuer|dauer|aufwand|kosten"; tests/steckbrief.test.cjs vergleicht ihre Zahlen mit diesen.
(function(wurzel){
  'use strict';
  var KINDER=8;   // eine Kinderzahl für alle Schatzsuchen, nur hier (UNICORN-375, HPM-2 A8, A11)
  var ORTE=['drinnen','draussen'];
  function euro(x){ return Math.round(x)+' €'; }
  function spanne(a, b, e){ return a===b ? a+e : a+' bis '+b+e; }
  function min(l){ return Math.min.apply(null, l); }
  function max(l){ return Math.max.apply(null, l); }
  function alterVon(t){ var m=String(t||'').match(/(\d+)\s*bis\s*(\d+)/); return m ? [+m[1], +m[2]] : null; }

  // Party: window.Party; tour: tour.json; eintrag: der Eintrag aus app/themen/index.json
  function schatzsuche(Party, tour, eintrag){
    var sb=tour.steckbrief||{}, k=tour.kinder||{}, kinder=KINDER, d=tour.dauer||{};
    var vorbereiten={}, alle=[], mitTablet=[], papier=null, ablaufen=Party.ablaufen({ort:'draussen'}, null, tour);
    // Vorbereiten je Weg aus Party.wegZahlen, derselben Stelle wie die Karten der Wahl (HPM-2 F6, UNICORN-359): alle Wege, auch „Alles selbst machen“ und „Auf Papier“
    ORTE.forEach(function(o){
      var z=Party.wegZahlen({thema:eintrag.id, ort:o, kinder:kinder, datum:'2027-06-12', uhrzeit:'15:00'}, tour);
      Object.keys(z).forEach(function(w){ vorbereiten[w]=vorbereiten[w]||{}; vorbereiten[w][o]=z[w].min.slice(); alle.push(z[w].min[0], z[w].min[1]); if(w!=='papier') mitTablet.push(z[w].min[0], z[w].min[1]); });
    });
    // Vorausgewählt ist „Auf Papier“ (HPM-2 F3, UNICORN-486): Der Steckbrief nennt zuerst diese Minuten, danach die Spanne mit Tablet
    // (eigene Kopie der Tour: papierMerken setzt ein Kennzeichen, das hier nicht nach außen wirken soll)
    if(eintrag.papier && Party.papierMerken){
      var tp=Party.papierMerken(Object.assign({}, tour), eintrag), pv=[];
      ORTE.forEach(function(o){ var p={thema:eintrag.id, ort:o, kinder:kinder, datum:'2027-06-12', uhrzeit:'15:00'}, z=Party.wegZahlen(p, tp).papier; if(!z) return;
        vorbereiten.papier=vorbereiten.papier||{}; vorbereiten.papier[o]=z.min.slice(); pv=pv.concat(z.min); });
      if(pv.length) papier={vorbereiten:[min(pv), max(pv)]};   // [farbig gedruckt, schwarz-weiß mit Anmalen]
    }
    var wege={}, summen=[];
    ORTE.forEach(function(o){ Party.materialWege({thema:eintrag.id, ort:o, kinder:kinder}, tour).forEach(function(w){ var x=Math.round(w.summe); summen.push(x); wege[w.id]=Math.max(wege[w.id]||0, x); }); });
    var matVon=min(summen), matBis=max(summen);
    var alter=alterVon(eintrag.alter), planen=sb.planenMin||3, vVon=min(alle), vBis=max(alle);
    var minuten=d.minuten||eintrag.minuten, stationen=(tour.stationen||[]).length||eintrag.stationen;
    var s={id:eintrag.id, art:'schatzsuche',
      fuer:{alter:alter, kinder:[k.min, k.max]},
      dauer:{minuten:minuten, stationen:stationen},
      aufwand:{planenMin:planen, vorbereitenMin:vorbereiten, vorbereiten:[vVon, vBis], ablaufenMin:ablaufen, papier:papier, mitTablet:[min(mitTablet), max(mitTablet)]},
      kosten:{app:eintrag.preis||'', material:wege, spanne:[matVon, matBis], grob:grob([matVon, matBis]), kinder:kinder}};
    s.zeilen={
      fuer:(alter ? alter[0]+' bis '+alter[1]+' Jahre' : eintrag.alter)+', '+k.min+' bis '+k.max+' Kinder',
      dauer:minuten+' Min. plus Heimweg, '+stationen+' Stationen',
      // Zwei Zeiten nebeneinander (Felix 28.12., UNICORN-491): am Tisch vorbereiten, einmal ablaufen und verstecken. Genannt wird der farbige Druck,
      // Schwarz-Weiß mit Anmalen und die übrigen Wege stehen an den Karten der Wege (F6).
      aufwand:'etwa '+planen+' Min. planen, '+(papier ? papier.vorbereiten[0]+' Min.' : spanne(vVon, vBis, ' Min.'))+' vorbereiten, '+ablaufen+' Min. ablaufen und verstecken'+
        (papier ? '. Auf Papier in Farbe. Mit Tablet ab '+min(mitTablet)+' Min.' : ''),
      kosten:kostenZeile(eintrag.preis, [matVon, matBis], kinder, 'machen', eintrag.preisSatz)};
    return s;
  }

  // WK: WichtelKern; material: material.json; geschichten: geschichten.json; eintrag: Eintrag aus index.json
  // Preis-Wort aus index.json mitten im Satz klein: „App kostenlos“, „App vorerst kostenlos“ (UNICORN-358, HPM-2 B1)
  function imSatz(p){ p=String(p||''); return p.charAt(0).toLowerCase()+p.slice(1); }
  // Material nur als grobe, weiche Spanne (HPM-2 A8, F6, Fassung 12; UNICORN-439): unten auf volle 10 € ab, oben auf volle
  // 10 € auf, damit die Spanne die Zahlen aus den Daten abdeckt. Genaue Beträge je Weg nur beim Planen (Karte der Wege).
  function grob(sp){ return [Math.floor(sp[0]/10)*10, Math.ceil(sp[1]/10)*10]; }
  // satz: bei „Vorerst kostenlos“ der Satz zum späteren Preis aus index.json (`preisSatz`, UNICORN-500, HPM-2 B1) statt des Preis-Worts
  function kostenZeile(preis, sp, kinder, wie, satz){
    var g=grob(sp);
    return (satz ? String(satz) : 'App '+imSatz(preis)+'.')+' Material ab '+g[0]+' €, wer wirklich alles kaufen will, bis rund '+g[1]+' €'+(kinder ? ' für '+kinder+' Kinder' : '')+'. Vieles ist optional und lässt sich leicht selbst '+wie+'.';
  }

  function wichtel(WK, material, geschichten, eintrag){
    var sb=geschichten.steckbrief||{}, alle=WK.paket(material, 'ganz'), wenig=WK.paket(material, 'klein');
    var wege={}; Object.keys(material.szenarien).forEach(function(z){ wege[z]=Math.round(WK.wegWerte(material, geschichten, {nr:alle, szenario:z, erster:'2027-12-01', letzter:'2027-12-24'}, null).summe); });
    var werte=Object.keys(wege).map(function(z){ return wege[z]; }), matVon=min(werte), matBis=max(werte);
    var alter=alterVon(eintrag.alter), planen=sb.planenMin||2, jeG=sb.aufbauMinJeGeschichte||2;
    var s={id:eintrag.id, art:'geschichten',
      fuer:{alter:alter, kinder:null},
      dauer:{geschichten:[wenig.length, alle.length], minutenJeGeschichte:eintrag.minuten},
      aufwand:{planenMin:planen, aufbauMinJeGeschichte:jeG},
      kosten:{app:eintrag.preis||'', material:wege, spanne:[matVon, matBis], grob:grob([matVon, matBis])}};
    s.zeilen={
      fuer:'Kinder von '+(alter ? alter[0]+' bis '+alter[1]+' Jahren' : eintrag.alter),
      dauer:wenig.length+' bis '+alle.length+' Geschichten, je etwa '+eintrag.minuten+' Minuten',
      aufwand:'etwa '+planen+' Min. planen, je Geschichte etwa '+jeG+' Min. aufbauen',
      kosten:kostenZeile(eintrag.preis, [matVon, matBis], null, 'basteln')};
    return s;
  }

  // Zahlen aus einem Text, in Reihenfolge („3 bis 6 Jahre, 3 bis 30 Kinder“ → [3, 6, 3, 30])
  function zahlen(t){ return (String(t||'').replace(/(\d)\.(\d{3})/g, '$1$2').match(/\d+(?:,\d+)?/g)||[]).map(function(z){ return +z.replace(',', '.'); }); }

  var S={KINDER:KINDER, schatzsuche:schatzsuche, wichtel:wichtel, zahlen:zahlen, euro:euro, grob:grob, ZEILEN:['fuer','dauer','aufwand','kosten']};
  if(typeof module!=='undefined' && module.exports) module.exports=S; else wurzel.Steckbrief=S;
})(this);
