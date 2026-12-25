// Übersicht, Baustein „spalte“: Rechte Spalte („Eure nächste Tour“, „Eure Party“) (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'spalte-1':
    '/* rechte Spalte */\n'+
    '.jetzt{padding:16px}\n'+
    '.jetzt h2{font-size:1.05rem;margin:0 0 14px}\n'+
    '.jetzt .cover{width:100%;aspect-ratio:1;border-radius:8px;display:block}\n'+
    '.jetzt h3{font-size:1.5rem;margin:14px 0 2px}\n'+
    '.jetzt .unter{color:var(--leise);margin:0 0 14px}\n'+
    '.box{background:var(--karte);border-radius:10px;padding:14px;margin-top:12px}\n'+
    '.box h4{margin:0 0 10px;font-size:1rem}\n'+
    '.werte{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n'+
    '.werte div span{display:block;color:var(--leise);font-size:.8rem}\n'+
    '.werte div b{font-size:1.05rem}\n'+
    '.balken{height:6px;background:var(--hover);border-radius:3px;overflow:hidden;margin:8px 0 4px}\n'+
    '.balken i{display:block;height:100%;background:var(--gut)}\n'+
    '.knopfreihe{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
  'spalte-2':
    '.mobil-jetzt{display:none}\n'+
    '@media (max-width:1180px){ .mobil-jetzt{display:block} }\n'+
    '.jetzt .dran b{display:block;font-size:1.05rem}\n'+
    '.jetzt .dran a{color:var(--akzent);font-weight:800;text-decoration:none}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var countdown=U.countdown, dauerMin=U.dauerMin, esc=U.esc, geschafft=U.geschafft, hatTour=U.hatTour, km=U.km, lies=U.lies, party=U.party, partyName=U.partyName, plan=U.plan, standVon=U.standVon, thema=U.thema, verfuegbar=U.verfuegbar, ziel=U.ziel;
  // ---------- rechte Spalte: nächste Tour ----------
  function vorbereitung(t, p){
    var tour=U.TOUR[t.id]; if(!tour) return null;
    var v=(p && p.variante) || 'a', kinder=(p && p.kinder) || tour.kinder.standard;
    var haken=lies(tour.speicher+'.liste')||{}, n=0, fertig=0;   // gezählt wird nur, was die Tour wirklich braucht
    Party.vorbereitungsListe(tour, v, kinder).schluessel.forEach(function(k){ n++; if(haken[k]) fertig++; });   // nach Station (UNICORN-67)
    return {n:n, fertig:fertig};
  }
  function jetztHtml(){
    // Geschaffte Party (G3): rechts der Einstieg wie ohne Party. Abschluss offen: „Eure Party“, nie „Eure nächste Party“ (G4).
    var tp=U.THEMEN.filter(function(x){ return party(x.id) && U.TOUR[x.id] && !geschafft(x); })[0];
    if(tp){
      var pa=party(tp.id), st=standVon(tp), n=st.naechste, ab=st.stufe==='abschluss', erl=st.erledigt;
      return '<h2>'+(st.ende?'Eure Party':'Eure nächste Party')+'</h2><a href="party.html?thema='+tp.id+'"><img class="cover" src="'+tp.cover+'" alt=""></a><h3>'+esc(partyName(pa))+'</h3><p class="unter">'+esc(Party.datumText(Party.datum(pa)))+', '+esc(pa.start)+' Uhr · '+esc(countdown(pa))+'</p>'+
        '<div class="box dran"><h4>'+(n||ab?'Jetzt dran':'Alles vorbereitet')+'</h4>'+(ab?'<b>Danke an die Gäste</b><p class="unter" style="margin:4px 0 0">'+esc(st.text)+'</p>':n?'<b>'+esc(st.titel)+'</b><p class="unter" style="margin:4px 0 0">'+esc(n.kurz||n.text||'')+'</p>':'<p class="unter" style="margin:0">Am Partytag nur noch „Startklar“ öffnen.</p>')+
          (ab?'':'<div class="balken"><i style="width:'+Math.round(erl/st.von*100)+'%"></i></div><p class="unter" style="margin:0">'+erl+' von '+st.von+' Schritten erledigt</p>')+'</div>'+
        '<div class="knopfreihe"><a class="voll" href="'+esc(ab?st.weiter.ziel:'party.html?thema='+tp.id)+'">'+esc(ab?st.weiter.text:'Zur Party')+'</a>'+(st.ende?'':'<a class="pille" href="bereit.html?thema='+tp.id+'">Startklar</a>')+'</div>';
    }
    var t=U.THEMEN.filter(function(x){ return plan(x.id) && !party(x.id); })[0];
    if(!t){
      // Nie die Schatzsuche, die gerade geschafft ist (UNICORN-347): vorn steht, was die Familie noch nicht gespielt hat.
      var alle=U.THEMEN.filter(verfuegbar).filter(hatTour), neu=alle.filter(function(x){ return !geschafft(x); }), offen=neu.length ? neu : alle, hier=(location.hash.match(/^#\/abenteuer\/([a-z0-9-]+)/)||[])[1];
      var e=offen.filter(function(x){ return x.id===hier; })[0] || offen[0];   // auf der Detailseite das Abenteuer, das gerade offen ist (UNICORN-267)
      return '<h2>Eure nächste Tour</h2><img class="cover" src="'+e.cover+'" alt=""><h3>'+esc(e.titel)+'</h3><p class="unter">Noch nicht geplant</p>'+
        '<div class="box"><h4>So geht’s</h4><p class="unter" style="margin:0">Name, Datum und Kinderzahl eingeben, dann die Route ab eurer Haustür. In rund 15 Minuten steht der Plan.</p><div class="knopfreihe"><a class="voll" href="'+ziel(e.id)+'">Party planen</a></div></div>';
    }
    var p=plan(t.id), vb=vorbereitung(t,p), tour=U.TOUR[t.id]||{};
    var variante=(tour.varianten && tour.varianten[p.variante||'a'] || {}).name||'';
    return '<h2>Eure nächste Tour</h2><a href="#/abenteuer/'+t.id+'"><img class="cover" src="'+t.cover+'" alt=""></a><h3>'+esc(t.titel)+'</h3><p class="unter">'+esc(variante)+(p.adresse?' · ab '+esc(p.adresse):'')+'</p>'+
      '<div class="box"><h4>Tour</h4><div class="werte">'+
        (p.strecke?'<div><span>Bis zum Ziel</span><b>'+km(p.strecke)+'</b></div>':'<div><span>Ort</span><b>Drinnen</b></div>')+
        '<div><span>Dauer</span><b>ca. '+dauerMin(t,p)+' min</b></div>'+
        (p.heimweg!=null?'<div><span>'+(p.rundkurs?'Heimweg (Runde)':'Heimweg')+'</span><b>'+km(p.heimweg)+'</b></div>':'')+
        '<div><span>Kinder</span><b>'+(p.kinder||tour.kinder&&tour.kinder.standard||'–')+'</b></div>'+
      '</div></div>'+
      (vb?'<div class="box"><h4>Vorbereitung</h4><div class="balken"><i style="width:'+Math.round(vb.fertig/Math.max(1,vb.n)*100)+'%"></i></div><p class="unter" style="margin:0">'+vb.fertig+' von '+vb.n+' nötigen Dingen erledigt</p><div class="knopfreihe"><a class="pille" href="spiel.html?thema='+t.id+'#einrichten">Checkliste</a></div></div>':'')+
      '<div class="knopfreihe"><a class="voll" href="party.html?thema='+t.id+'">Weiter zur Party</a><a class="pille" href="planer.html?thema='+t.id+'">Route ändern</a></div>';
  }
  return {vorbereitung:vorbereitung, jetztHtml:jetztHtml};
});
