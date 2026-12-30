// Übersicht, Baustein „karte“: Karte eines begonnenen Abenteuers (Weitermachen), Produkt-Karte und Fahrplan (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'karte-1':
    '/* Fahrplan (UNICORN-287): Karte eines spielbaren Abenteuers mit seinen Schritten darunter. Jeder Schritt ist ein Direktlink. */\n'+
    '.fp-karte{background:var(--karte);border:1px solid var(--linie);border-radius:14px;margin:0 0 14px;min-width:0;overflow:hidden}\n'+
    '.fp-karte>.saison,.fp-karte>.produkt{border:0;border-radius:0;background:none;margin:0}\n'+
    '.fp-karte>.saison:hover,.fp-karte>.produkt:hover{background:var(--hover)}\n'+
    '.produkt{display:flex;gap:14px;align-items:center;text-decoration:none;color:var(--text);padding:12px;min-width:0}\n'+
    '.produkt img{width:84px;height:84px;object-fit:cover;border-radius:10px;flex:0 0 84px;display:block}\n'+
    '.produkt .s-text{min-width:0;flex:1}\n'+
    '.produkt b{display:block;font-size:1.15rem}\n'+
    '.produkt .s-zeile{display:block;color:var(--leise);font-size:.95rem;margin:2px 0 8px}\n'+
    '.produkt .s-stand{display:block;color:var(--text);font-weight:600;font-size:.95rem;margin:-4px 0 10px}\n'+
    '.produkt .on-stand{margin:-6px 0 10px}\n'+
    '.wm-kopf .on-stand{margin-top:2px}\n'+
    '.produkt .s-unten{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n'+
    '.produkt .s-knopf{background:var(--akzent);color:var(--auf-akzent);border-radius:999px;padding:7px 16px;font-weight:600;font-size:.92rem}\n'+
    '.produkt small{color:var(--leise);font-size:.8rem}\n'+
    '.fahrplan{border-top:1px solid var(--linie);padding:6px 8px}\n'+
    '.fp-karte.solo .fahrplan{border-top:0}\n'+
    '.fahrplan.kurz .fp{padding:0 7px 0 4px;gap:6px;font-size:.86rem}.fahrplan.kurz ol{gap:0}\n'+
    '.fahrplan .weg-marke{padding:0 10px;font-size:.92rem}.fahrplan p.weg-marke{padding-top:6px}\n'+
    '.fp-party{display:flex;align-items:center;min-height:44px;padding:0 10px;color:var(--akzent);font-size:.9rem;font-weight:700;text-decoration:none}\n'+
    '.fp-party:hover{text-decoration:underline;text-underline-offset:4px}\n'+
    '.fp-stand{margin:0;padding:4px 10px 0;color:var(--leise);font-size:.8rem;line-height:1.3}\n'+
    '.meine .fp-stand{padding-left:8px}\n'+
    '.meine .fp-stand{display:none}   /* steht schon oben in der Karte („Schritt 3 von 9“) */\n'+
    '.fahrplan ol{list-style:none;margin:0;padding:0;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}\n'+
    '.fahrplan ol::-webkit-scrollbar{display:none}\n'+
    '.fahrplan li{flex:0 0 auto}\n'+
    '.fp{position:relative;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px 0 9px;border-radius:999px;text-decoration:none;color:var(--leise);font-size:.9rem;font-weight:600;white-space:nowrap}\n'+
    'a.fp{transition:background-color var(--dauer-kurz),color var(--dauer-kurz)}\n'+
    'a.fp:hover{background:var(--hover);color:var(--text)}\n'+
    '.fp i{font-style:normal;flex:0 0 26px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-variant-numeric:tabular-nums;box-shadow:inset 0 0 0 1.5px var(--leise)}\n'+
    '.fp i svg{width:15px;height:15px}\n'+
    '.fp.fertig{color:var(--text)}\n'+
    '.fp.fertig i{background:var(--gut);color:var(--auf-gut);box-shadow:none}\n'+
    '.fp.dran{color:var(--text);background:var(--hover)}\n'+
    '.fp.dran i{background:var(--akzent);color:var(--auf-akzent);box-shadow:none}\n'+
    '.fp.spaeter i{box-shadow:none;border:1.5px dashed var(--leise)}\n'+
    '.fp .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n'+
    '.meine .fahrplan{border-top:0;padding:10px 0 0;margin:0 -6px}\n'+
    '.fp-karte a:focus-visible,.fahrplan a:focus-visible{outline-offset:-3px}\n'+
    '@media (min-width:641px){ .fp-stand{display:none} .fahrplan ol{flex-wrap:wrap;overflow:visible;gap:2px} .fp{padding:0 10px 0 6px;gap:6px;font-size:.87rem} .fp i{flex-basis:24px;width:24px;height:24px} }\n'+
    '.meine .fp.dran,.meine a.fp:hover{background:var(--mulde,rgba(0,0,0,.28))}',
  'karte-2':
    '.m-bogen{width:92px;height:auto;flex:0 0 auto;overflow:visible}\n'+
    '/* Regenbogen nur beim Einhorn (UNICORN-328), wie .bogen.eigen auf der Party-Seite */\n'+
    '.m-bogen.eigen path{stroke:var(--akzent)}\n'+
    '.m-bogen.eigen path:nth-child(even){stroke:var(--bogen-2,color-mix(in srgb,var(--akzent) 50%,var(--text)))}',
  'karte-3':
    '/* Weitermachen (UNICORN-347, HPM-2 A9, Muster HPM-11/HPM-14): je begonnenem Abenteuer eine Karte, zuletzt benutzt zuerst */\n'+
    '.wm{background:var(--karte);border:1px solid var(--linie);border-radius:var(--ecke-karte);padding:14px;margin:0 0 12px}\n'+
    '.wm-kopf{display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;min-height:44px}\n'+
    '.wm-kopf>img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:0 0 auto}\n'+
    '.wm-kopf .m-bogen{width:64px;height:auto}\n'+
    '.wm-kopf b{display:block;font-size:1.1rem;line-height:1.2}\n'+
    '.wm-kopf>span{min-width:0}\n'+
    '.wm-kopf>span>span{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.wm-kopf>span>.wm-stand{color:var(--text);font-weight:600;margin-top:2px}\n'+
    '.wm .knopf.breit{margin-top:12px;font-size:1.05rem;min-height:52px}\n'+
    '.wm .fahrplan{border-top:0;padding:10px 0 0;margin:0 -6px}\n'+
    '.wm .fp-stand{display:none}   /* steht schon in der Stand-Zeile */\n'+
    '.folge{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain;margin:12px -14px 0;padding:0 14px 2px;list-style:none}\n'+
    '.folge::-webkit-scrollbar{display:none}\n'+
    '.folge li{flex:0 0 auto}\n'+
    '.folge a{display:block;width:96px;white-space:nowrap;text-decoration:none;color:var(--text);font-size:.82rem;font-weight:600}\n'+
    '.folge .bild{position:relative;display:block;width:96px;height:96px;border-radius:12px;overflow:hidden;background:var(--hover);margin-bottom:4px}\n'+
    '.folge img{width:100%;height:100%;object-fit:cover;display:block}\n'+
    '.folge .spiel{position:absolute;right:6px;bottom:6px;width:32px;height:32px;border-radius:50%;background:var(--akzent);color:var(--auf-akzent);display:grid;place-items:center}\n'+
    '.folge .spiel svg{width:14px;height:14px}\n'+
    '.folge .gesehen .bild img{opacity:.55}\n'+
    '.folge .gesehen .spiel{background:var(--gut);color:var(--auf-gut)}\n'+
    '.folge .dran .bild{outline:3px solid var(--akzent);outline-offset:-3px}\n'+
    '.folge small{display:block;color:var(--leise);font-weight:400}\n'+
    '.kk-druck{flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px;color:var(--text);font-size:.9rem;font-weight:700;text-underline-offset:4px}\n'+
    '.wm-neben{display:inline-flex;align-items:center;min-height:44px;margin-top:4px;color:var(--leise);font-size:.9rem;font-weight:700;text-decoration:none}\n'+
    '/* Löschen (UNICORN-432, UNICORN-491): Papierkorb neben dem Hauptknopf, bei Entwürfen (Route ohne Party) und bei der eigenen Party */\n'+
    '.wm-reihe{display:flex;gap:8px;align-items:stretch;margin-top:12px}\n'+
    '.wm-reihe .knopf.breit{flex:1;min-width:0;margin-top:0}\n'+
    '.wm-weg{flex:0 0 52px;min-width:52px;min-height:52px;border-radius:999px;border:1.5px solid var(--linie);background:none;color:var(--leise);display:grid;place-items:center;cursor:pointer;padding:0;font:inherit}\n'+
    '.wm-weg:hover{background:var(--hover);color:var(--text)}\n'+
    '.wm-weg svg{width:20px;height:20px}\n'+
    // Am Handy rutschen Knopf und Papierkorb in eine zweite Zeile, sobald neben dem Titel keine 200 px frei sind (UNICORN-443): nichts überdeckt den Titel
    '.klein-karte{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--karte);border:1px solid var(--linie);border-radius:var(--ecke-karte);padding:10px;margin:0 0 10px;min-width:0}\n'+
    '.klein-karte>a.kk-kopf{display:flex;gap:12px;align-items:center;flex:1 1 200px;min-width:0;min-height:44px;text-decoration:none;color:inherit}\n'+
    '.klein-karte img{width:56px;height:56px;border-radius:10px;object-fit:cover;flex:0 0 auto}\n'+
    '.klein-karte b{display:block;line-height:1.2}\n'+
    '.klein-karte .kk-stand{display:block;color:var(--leise);font-size:.88rem}\n'+
    '.klein-karte .knopf{min-height:44px;flex:0 0 auto}\n'+
    '.klein-karte .wm-weg{flex-basis:44px;min-width:44px;min-height:44px}\n'+
    '.entwurf-weg{display:flex;align-items:center;gap:14px}\n'+
    '.entwurf-weg button{min-height:44px;padding:0 16px;border-radius:999px;border:0;background:var(--akzent);color:var(--auf-akzent);font:inherit;font-weight:700;cursor:pointer}\n'+
    '#party-weg{box-sizing:border-box;width:min(26rem,calc(100vw - 32px));margin:auto;padding:0;border:0;border-radius:18px;background:none;color:var(--text)}\n'+
    '#party-weg::backdrop{background:var(--schleier,rgba(8,5,16,.66))}\n'+
    '#party-weg .mb-frage{background:var(--karte);padding:18px;border-radius:18px}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var PLAY=U.PLAY, countdown=U.countdown, esc=U.esc, geschafft=U.geschafft, hatTour=U.hatTour, lies=U.lies, onStand=U.onStand, party=U.party, partyName=U.partyName, plan=U.plan, stand=U.stand, standVon=U.standVon, thema=U.thema, verfuegbar=U.verfuegbar, zeigen=U.zeigen, ziel=U.ziel;
  // ---------- Fahrplan (UNICORN-287) ----------
  // Die Schritte eines spielbaren Abenteuers als Leiste: Haken = erledigt, hervorgehoben = jetzt dran, jeder Schritt ein Direktlink.
  // Gleich für angemeldet und abgemeldet, der Stand kommt vom Gerät. Ohne Party sind die Party-Schritte nur Vorschau (kein Link).
  var HAKEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function schritte(t){
    if(t.id==='wichtel'){
      var w=lies('sj.wichtel')||{}, g=lies('sj.wichtel.gespielt')||[], s=Math.min(6, +w.schritt||0), st=standVon(t), alle=!!(st && st.ende);   // zu Ende: alle gewählten gesehen (G2), dann ist auch „Abschluss“ erledigt (UNICORN-495)
      var nr=(st && st.naechste) || 1, begonnen=s>0 || g.length>0;   // ohne Auswahl auf dem Gerät ist nur „Auswahl“ tippbar (HPM-8)
      return [['Auswahl','auswahl'],['Material-Weg','material-weg'],['Zeitplan','zeitplan'],['Material','material'],['Vorbereiten','vorbereiten'],['Geschichten','geschichte-'+nr]].map(function(x, i){
        var n=i+1; return {titel:x[0], link:begonnen || n===1 ? 'wichtel.html#'+x[1] : '', fertig:alle || (n<6 && n<s), dran:!alle && n===Math.max(1, s)};
      }).concat([{titel:'Abschluss', link:alle?'wichtel.html#vorbereiten':'', fertig:alle}]);   // Schluss-Karte steht oben in „Vorbereiten“ (UNICORN-220)
    }
    if(!hatTour(t) || !U.TOUR[t.id]) return [];
    var neu=geschafft(t), pa=neu ? null : party(t.id), pl=neu ? null : plan(t.id);   // geschafft: wie noch nicht gespielt (UNICORN-347)
    if(pa){
      var ps=Party.stand(pa, U.TOUR[t.id], pl), l=ps.aufgaben, n=ps.naechste, vorbei=ps.ende;   // zu Ende (G2): alle Schritte vor „Abschluss“ mit Haken
      // „Route“ und „Party“ zählen weiter mit, als erledigt: Die Zählung springt nach dem Anlegen der Party nicht zurück (UNICORN-290). Drinnen braucht es keine Route.
      // „Karten“ kommt aus den Schritten der Party, steht aber gleich nach der Route (UNICORN-478)
      var ka=l.filter(function(a){ return a.id==='karten'; }), rest=l.filter(function(a){ return a.id!=='karten'; });
      return [{titel:'Route', link:'planer.html?thema='+t.id, fertig:vorbei || !ps.routeFehlt, dran:!!ps.routeDran}]
        .concat(ka.map(function(a){ return {titel:Party.fahrplanName(a, pa), link:'party.html?thema='+t.id+'#s-karten', fertig:a.fertig, dran:a===n && !vorbei && !ps.routeDran}; }))
        .concat([{titel:'Party', link:'party.html?thema='+t.id, fertig:true}])
        .concat(rest.map(function(a){ return {titel:Party.fahrplanName(a, pa), link:'party.html?thema='+t.id+'#'+schrittAnker(a.id), fertig:a.fertig, dran:a===n && !vorbei && !ps.routeDran}; }))
        .concat([{titel:'Abschluss', link:vorbei?'party.html?thema='+t.id+'#nach-der-party':'', fertig:ps.stufe==='geschafft', dran:ps.stufe==='abschluss'}]);
    }
    // Ohne Party zeigt die Leiste den Schnellstart mit seinen drei Schritten (UNICORN-492). Wer die ganze Party plant (Route ohne „weg“), sieht deren Schritte.
    if(U.schnellDa && U.schnellDa(t) && (!pl || pl.weg==='schnell')){
      var ort=pl && pl.variante==='c' ? 'drinnen' : 'draussen', kurz=[{titel:'Route', link:'planer.html?thema='+t.id+'&ziel=karten', fertig:!!pl, dran:!pl},
        {titel:'Ausdrucken', link:pl ? 'papier.html?thema='+t.id+'&schnell=1&ort='+ort : '', fertig:!!(pl && pl.gedruckt), dran:!!pl && !pl.gedruckt},
        {titel:'Tour starten', link:pl ? 'vorlesen.html?thema='+t.id+'&ort='+ort : '', dran:!!(pl && pl.gedruckt)}];
      kurz.schnell=true; return kurz;
    }
    var nr=pl ? Party.nachRoute(t.id, pl) : null, mk=!!U.TOUR[t.id].druckkarte;
    return [{titel:'Route', link:'planer.html?thema='+t.id, fertig:!!pl, dran:!pl}]
      .concat(mk ? [{titel:'Karten', link:pl && pl.variante!=='c' ? 'papier.html?thema='+t.id+'&teil=route' : '', fertig:!!(pl && pl.kartenDa), dran:!!nr && (nr.titel==='Karten' || !!pl.offen)}] : [])
      .concat([{titel:'Party', link:pl?'party.html?thema='+t.id:'', dran:!!nr && nr.titel==='Party'}])
      .concat(Party.FAHRPLAN.slice(3).map(function(x){ return {titel:x}; }));
  }
  function fahrplan(t){
    var l=t ? schritte(t) : []; if(!l.length) return '';   // geschafft: Fahrplan wie ohne Party (UNICORN-347, A7)
    var dr=-1; l.forEach(function(x, i){ if(x.dran && dr<0) dr=i; });
    var wo=dr>=0 ? 'Schritt '+(dr+1)+' von '+l.length : l.every(function(x){ return x.fertig; }) ? 'Alle '+l.length+' Schritte erledigt' : '';   // am Handy sieht man nur zweieinhalb Schritte (HPM-8, A7)
    return '<nav class="fahrplan'+(l.schnell?' kurz':'')+'" data-welt="'+t.id+'" aria-label="Schritte: '+esc(t.titel)+'">'+(l.schnell?'<p class="weg-marke ohne">Ohne Tablet, ihr lest vor</p>':'')+(wo?'<p class="fp-stand">'+wo+'</p>':'')+'<ol>'+l.map(function(x, i){
      var kl='fp'+(x.fertig?' fertig':'')+(x.dran?' dran':''), innen='<i>'+(x.fertig?HAKEN:(i+1))+'</i>'+esc(x.titel);
      return '<li>'+(x.link ? '<a class="'+kl+'" href="'+esc(x.link)+'"'+(x.dran?' aria-current="step"':'')+'>'+innen+(x.fertig?'<span class="sr">, erledigt</span>':'')+'</a>'
        : '<span class="'+kl+' spaeter">'+innen+'<span class="sr">, kommt später</span></span>')+'</li>'; }).join('')+'</ol>'+(l.schnell ? '<a class="fp-party weg-marke mit" data-ganze-party href="'+esc(U.partyWeg(t.id))+'">Mit Tablet: ganze Party planen</a>' : '')+'</nav>';
  }
  // Karte mit Fahrplan darunter. Die Saison-Kachel bleibt, wie sie ist (a.saison), und bekommt nur den Rahmen und die Leiste.
  function mitFahrplan(karte, t){ var f=fahrplan(t); return karte && f ? '<div class="fp-karte">'+karte+f+'</div>' : karte; }
  // Schatzsuchen am Rechner: gleiche Karte wie die Saison (Bild, Titel, Stand, ein Hauptknopf zum nächsten Schritt)
  function produktHtml(t){
    var pa=party(t.id), pl=plan(t.id), st=stand(t), ps=standVon(t), weg=ps && ps.stufe==='geschafft';
    if(weg){ pa=null; pl=null; ps=null; }   // geschafft: die Karte sieht aus wie bei allen anderen (UNICORN-347, A7); die Party steht unter „Geschafft“
    var knopf=ps ? ps.weiter.text : pl ? 'Weiter: '+Party.nachRoute(t.id, pl).text : 'Route planen', wohin=ps ? ps.weiter.ziel : weg ? 'planer.html?thema='+t.id : ziel(t.id);
    return mitFahrplan('<a class="produkt" data-welt="'+t.id+'" href="'+esc(wohin)+'"><img src="'+t.cover+'" alt=""><span class="s-text"><b>'+esc(pa?partyName(pa):t.titel)+'</b>'+
      '<span class="s-zeile">'+esc(pa ? Party.datumText(Party.datum(pa))+' · '+countdown(pa) : t.untertitel)+'</span>'+(st?'<span class="s-stand">'+esc(st)+'</span>':'')+onStand(t)+
      '<span class="s-unten"><span class="s-knopf">'+knopf+'</span><small>'+esc((t.preis?t.preis+' · ':'')+'für '+t.alter)+'</small></span></span></a>', t);
  }
  // Auf dem Handy rollt die Leiste seitlich: den Schritt, der dran ist, ins Bild holen (ohne die Seite zu bewegen)
  function fahrplanStellen(){ [].forEach.call(document.querySelectorAll('.fahrplan ol, .folge'), function(ol){ var d=ol.querySelector('.dran'); if(d && ol.scrollWidth>ol.clientWidth) ol.scrollLeft=Math.max(0, d.offsetLeft-ol.offsetLeft-12); }); }
  // ---------- Weitermachen (UNICORN-347, HPM-2 A9) ----------
  // Je begonnenem Abenteuer eine Karte, zuletzt Benutztes zuerst (Reihenfolge aus Weitermachen.liste, wie die Startadresse).
  // Stand-Zeile und „Weiter“ kommen aus Party.stand bzw. WichtelKern.stand (G1), geschaffte Abenteuer stehen unter „Geschafft“ (G3).
  function begonnen(){
    var WM=window.Weitermachen, l=[]; if(!WM) return [];
    try{ l=WM.liste(); }catch(e){ return []; }
    var r=[]; l.forEach(function(x){ var t=thema(x.id);
      if(t && verfuegbar(t) && r.indexOf(t)<0 && !geschafft(t) && (t.id==='wichtel' ? standVon(t) : hatTour(t) && U.TOUR[t.id])) r.push(t); });
    return r;
  }
  function wichtelBild(n){ return n===1 ? 'themen/wichtel/muster/g1-bild1.jpg' : 'themen/wichtel/g'+n+'/g'+n+'-bild1.jpg'; }
  function wmWichtel(t, unten){   // unten: Werkzeuge auf „Meine Abenteuer“ (ueb-meine.js, UNICORN-520)
    var st=standVon(t), g=(lies('sj.wichtel.gespielt')||[]).map(Number), nrs=st.nummern || [];
    var folge=nrs.length ? '<ol class="folge" aria-label="Eure Geschichten">'+nrs.map(function(n){
      var gs=g.indexOf(n)>=0, dr=n===st.naechste, k=gs?'gesehen':dr?'dran':'';
      return '<li class="'+k+'"><a href="wichtel-kind.html?nr='+n+'" aria-label="Geschichte '+n+(gs?', schon gesehen':dr?', als Nächstes':'')+', abspielen">'+
        '<span class="bild"><img src="'+wichtelBild(n)+'" alt="" loading="lazy"><span class="spiel">'+(gs?HAKEN:PLAY)+'</span></span>Geschichte '+n+
        '<small>'+(gs?'gesehen':dr?'als Nächstes':'noch offen')+'</small></a></li>'; }).join('')+'</ol>' : '';
    return '<section class="wm" data-welt="wichtel" aria-label="'+esc(t.titel)+' weitermachen">'+
      '<a class="wm-kopf" href="wichtel.html"><img src="'+t.cover+'" alt=""><span><b>'+esc(t.titel)+'</b><span class="wm-stand">'+esc(st.text)+'</span>'+onStand(t)+'</span></a>'+
      '<a class="knopf breit" data-welt="wichtel" href="'+esc(st.weiter.ziel)+'">'+esc(st.weiter.text)+'</a>'+folge+fahrplan(t)+   // Fahrplan bleibt (A7)
      '<a class="wm-neben" href="wichtel.html">Plan und Material ansehen</a>'+(unten||'')+'</section>';
  }
  function wmSchatzsuche(t, handy, unten){
    var pa=party(t.id), st=pa ? standVon(t) : null, kopf, knopf, neben='', gt=gaesteStand(t.id), ziel0='party.html?thema='+t.id;
    if(pa && st){
      kopf=miniBogen(st.aufgaben, t.id)+'<span><b>'+esc(partyName(pa))+'</b><span>'+esc(Party.datumText(Party.datum(pa))+' · '+pa.start+' Uhr · '+countdown(pa))+'</span>'+
        '<span class="wm-stand">'+esc(st.text)+'</span><span'+(handy?' id="m-gaeste"':'')+(gt?'':' hidden')+'>'+esc(gt)+'</span>'+onStand(t)+'</span>';
      knopf={text:st.weiter.text, ziel:st.weiter.ziel};
    } else {
      var ew=entwurf(t);   // Entwurf (UNICORN-432): eigene Zeile, Knopf „Party anlegen“, daneben der Papierkorb
      kopf='<img src="'+t.cover+'" alt=""><span><b>'+esc(t.titel)+'</b><span class="wm-stand">'+esc(ew ? entwurfText(ew) : stand(t))+'</span>'+onStand(t)+'</span>';
      var nr=Party.nachRoute(t.id); knopf={text:ew ? nr.text : 'Weiter: '+nr.text, ziel:nr.ziel, weg:!!ew};
      var sn=schnellStand(t); if(sn) ziel0=sn.drucken;   // Schnellstart: der Kopf führt zu den Blättern, nie zu „Party anlegen“ (A13, UNICORN-495)
      if(sn && ew && ew.gedruckt && !unten) neben='<a class="wm-neben" href="'+esc(sn.drucken)+'">Noch einmal ausdrucken</a>';
      else if(U.schnellDa && U.schnellDa(t) && !sn) neben='<a class="wm-neben" href="'+esc(U.schnellZiel(t.id))+'">Oder ohne Tablet: ausdrucken und losgehen</a>';
    }
    var haupt='<a class="knopf breit m-weiter" data-welt="'+t.id+'" href="'+esc(knopf.ziel)+'">'+esc(knopf.text)+'</a>';
    return '<section class="wm" data-welt="'+t.id+'" aria-label="'+esc(pa ? partyName(pa) : t.titel)+' weitermachen">'+
      '<a class="wm-kopf" href="'+esc(ziel0)+'">'+kopf+'</a>'+
      (knopf.weg || eigeneParty(t) ? '<div class="wm-reihe">'+haupt+papierkorb(t)+'</div>' : haupt)+neben+fahrplan(t)+(unten||'')+'</section>';
  }
  function weitermachenHtml(l, handy){
    return l.length ? '<section class="weitermachen" aria-label="Weitermachen"><h2>Weitermachen</h2>'+l.map(function(t){ return t.id==='wichtel' ? wmWichtel(t) : wmSchatzsuche(t, handy); }).join('')+'</section>' : '';
  }
  // Handy-Start (UNICORN-28). Mit Party: „Eure Party“ als Hauptblock (Status, Regenbogen, Gäste, weiter planen),
  // das Abenteuer kompakt darunter, dann „Bald auf Schatzweg“. Ohne Party ist das spielbare Abenteuer groß der Einstieg.
  var BOGENFARBEN=[1,2,3,4,5,6,7].map(function(n){ return 'var(--schritt-'+n+')'; });   // wie auf der Party-Seite
  // Andere Schatzsuchen zeigen ihr eigenes Zeichen (UNICORN-355): dieselbe Zeichnung wie auf der Party-Seite.
  function miniBogen(l, id){
    var form=window.Party && Party.zeichenForm ? Party.zeichenForm(U.TOUR[id]) : '';
    if(form) return Party.zeichen(form, l.map(function(a){ return {an:!!a.fertig}; }), 'm-bogen m-zeichen');
    return '<svg class="m-bogen'+(id==='einhorn'?'':' eigen')+'" viewBox="0 0 160 88" aria-hidden="true">'+l.map(function(a, i){ var r=78-i*8;
      return '<path d="M'+(80-r)+' 84A'+r+' '+r+' 0 0 1 '+(80+r)+' 84" fill="none" stroke-width="6.5" stroke-linecap="round" style="stroke:'+BOGENFARBEN[i%7]+'" opacity="'+(a.fertig?1:.18)+'"/>'; }).join('')+'</svg>';
  }
  function schrittAnker(id){ return {einladen:'einladung', bestellen:'einkauf'}[id] || 's-'+id; }
  function gaesteStand(id){ var g=window.Konto && Konto.gaesteGemerkt ? Konto.gaesteGemerkt(id) : null; return g ? Konto.gaesteKurz(g) : ''; }
  // ---------- Entwurf löschen (UNICORN-432) ----------
  // Entwurf = Route (sj.plan.<thema> mit mehr als einer Station), aber keine Party. Liegt nur auf dem Gerät: ein Tipp löscht sofort,
  // 8 Sekunden lang steht unten „Entwurf gelöscht.“ mit „Rückgängig“ (Party.planZurueck legt Route und Checkliste genau so zurück).
  var MUELL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';
  function entwurf(t){
    if(!t || t.id==='wichtel' || party(t.id)) return null;   // nie bei einer Party, auch nicht bei einer fremden
    var pl=plan(t.id); return pl && ((pl.stationen && pl.stationen.length>1) || pl.variante==='c') ? pl : null;   // drinnen gibt es keine Stationen auf der Karte (UNICORN-530)
  }
  function laenge(m){ m=Math.round(+m||0); return m<1000 ? m+' m' : (Math.round(m/100)/10).toString().replace('.', ',')+' km'; }
  // Ein Schnellstart ist kein Entwurf (UNICORN-495): Er heißt überall „Schnellstart“.
  function entwurfText(pl){ var w=pl && pl.weg==='schnell' ? 'Schnellstart' : 'Entwurf'; return pl && pl.variante==='c' ? w+', drinnen' : pl && +pl.strecke>0 ? w+', '+laenge(pl.strecke)+' bis zum Ziel' : w+', Route geplant'; }
  function schnellStand(t){ return !party(t.id) && window.Stand && Stand.schnell ? Stand.schnell(plan(t.id)) : null; }
  // Eigene Party (UNICORN-491, Felix 28.12.: „auf dieser Ansicht direkt löschen“): Papierkorb wie beim Entwurf, aber mit derselben Rückfrage
  // wie auf der Party-Seite (Konto.loeschFrageHtml, Häkchen „Route als Entwurf behalten“). Nie bei einer fremden Party.
  function eigeneParty(t){ var pa=t && t.id!=='wichtel' ? party(t.id) : null; return pa && !pa.fremd && window.Konto && Konto.loeschFrageHtml && Konto.loeschAusFrage ? pa : null; }
  function muellParty(t){ return '<button type="button" class="wm-weg" data-party-weg="'+t.id+'" aria-label="Party löschen: '+esc(partyName(party(t.id)))+'">'+MUELL+'</button>'; }
  function papierkorb(t){ return entwurf(t) ? muell(t) : eigeneParty(t) ? muellParty(t) : ''; }
  function partyFrage(id){
    var t=thema(id); if(!eigeneParty(t)) return;
    var name=partyName(party(id)), d=document.getElementById('party-weg');
    if(!d){ d=document.createElement('dialog'); d.id='party-weg'; document.body.appendChild(d); }
    d.innerHTML=Konto.loeschFrageHtml(name);
    d.onclick=function(ev){ var b=ev.target.closest('[data-mb]');
      if(ev.target===d || (b && b.getAttribute('data-mb')==='behalten')){ d.close(); return; }
      if(b && b.getAttribute('data-mb')==='weg') Konto.loeschAusFrage(d, id, U.TOUR[id]).then(function(ok){ if(!ok) return;
        if(!plan(id)) zuletztSetzen(id, null);   // auch die Route ist weg: schatzweg.de führt nicht mehr dorthin
        d.close(); neuZeigen(); var m=meldung(); clearTimeout(entwurfLoeschen.t); m.innerHTML='<span>'+esc(name)+' gelöscht.</span>'; m.hidden=false;
        entwurfLoeschen.t=setTimeout(function(){ m.hidden=true; m.innerHTML=''; }, 5000); }); };
    if(d.showModal) d.showModal(); else d.setAttribute('open','');
    try{ d.querySelector('[data-mb="behalten"]').focus(); }catch(e){}
  }
  function muell(t){ return '<button type="button" class="wm-weg" data-entwurf-weg="'+t.id+'" aria-label="'+((plan(t.id)||{}).weg==='schnell' ? 'Schnellstart' : 'Entwurf')+' löschen: '+esc(t.titel)+'">'+MUELL+'</button>'; }
  function neuZeigen(){ try{ window.dispatchEvent(new CustomEvent('konto', {detail:{art:'entwurf-geloescht'}})); }catch(e){} }
  function zuletztSetzen(id, wert){
    try{ var z=JSON.parse(localStorage.getItem('sj.zuletzt')||'{}')||{}; if(wert==null) delete z[id]; else z[id]=wert; localStorage.setItem('sj.zuletzt', JSON.stringify(z)); }catch(e){}
  }
  function meldung(){
    var e=document.getElementById('entwurf-toast');
    if(!e){ e=document.createElement('div'); e.id='entwurf-toast'; e.className='toast entwurf-weg'; e.setAttribute('role','status'); e.setAttribute('aria-live','polite'); e.hidden=true; document.body.appendChild(e); }
    return e;
  }
  function entwurfLoeschen(id){
    var t=thema(id); if(!entwurf(t) || !window.Party || !Party.planLoeschen) return false;
    var tour=U.TOUR[id], wort=(plan(id)||{}).weg==='schnell' ? 'Schnellstart' : 'Entwurf', z=null; try{ z=(JSON.parse(localStorage.getItem('sj.zuletzt')||'{}')||{})[id]; }catch(e){}
    var was=Party.planLoeschen(id, tour); zuletztSetzen(id, null);   // schatzweg.de führt dann nicht mehr dorthin
    neuZeigen();
    var m=meldung(); clearTimeout(entwurfLoeschen.t);
    m.innerHTML='<span>'+wort+' gelöscht.</span><button type="button" data-entwurf-zurueck>Rückgängig</button>'; m.hidden=false;
    m.querySelector('button').onclick=function(){
      clearTimeout(entwurfLoeschen.t); Party.planZurueck(id, was); if(z!=null) zuletztSetzen(id, z); m.hidden=true; m.innerHTML=''; neuZeigen();
      var b=document.querySelector('[data-entwurf-weg="'+id+'"]'); if(b) try{ b.focus(); }catch(e){}
    };
    try{ m.querySelector('button').focus(); }catch(e){}   // Tastatur: gleich auf „Rückgängig“
    entwurfLoeschen.t=setTimeout(function(){ m.hidden=true; m.innerHTML=''; }, 8000);
    return true;
  }
  if(!window.__entwurfWeg){ window.__entwurfWeg=true;
    document.addEventListener('click', function(ev){ var b=ev.target.closest && ev.target.closest('[data-entwurf-weg]'); if(b){ ev.preventDefault(); entwurfLoeschen(b.getAttribute('data-entwurf-weg')); return; }
      b=ev.target.closest && ev.target.closest('[data-party-weg]'); if(b){ ev.preventDefault(); partyFrage(b.getAttribute('data-party-weg')); } });
  }
  // Kleine Karte für jedes begonnene Abenteuer (UNICORN-432, für „Meine Abenteuer“ und „Auch angefangen“): Bild, Titel, eine Zeile Stand,
  // ein Knopf, bei Entwürfen dazu der Papierkorb. thema: id oder Thema-Objekt. unten: Werkzeuge auf „Meine Abenteuer“ (UNICORN-520), über die ganze Breite.
  function klein(th, unten){
    var t=typeof th==='string' ? thema(th) : th; if(!t) return '';
    var pa=party(t.id), pl=entwurf(t), st=standVon(t), sn=schnellStand(t), zeile, knopf, wohin, druck='';
    if(pl){ var nr=Party.nachRoute(t.id, pl); zeile=entwurfText(pl); knopf=nr.text; wohin=nr.ziel;
      if(sn && pl.gedruckt && !unten) druck='<a class="kk-druck" href="'+esc(sn.drucken)+'" aria-label="'+esc(t.titel)+': noch einmal ausdrucken">Ausdrucken</a>'; }   // schon gedruckt: Der Knopf startet die Tour, die Blätter bleiben einen Tipp weit weg
    else if(st && st.weiter){ zeile=st.text||stand(t)||''; knopf=st.weiter.text; wohin=st.weiter.ziel; }
    else { zeile=stand(t)||t.untertitel||''; knopf='Ansehen'; wohin=ziel(t.id); }
    var titel=pa && t.id!=='wichtel' ? partyName(pa) : t.titel;
    return '<div class="klein-karte" data-welt="'+t.id+'"><a class="kk-kopf" href="'+esc(wohin)+'"><img src="'+t.cover+'" alt=""><span><b>'+esc(titel)+'</b><span class="kk-stand">'+esc(zeile)+'</span></span></a>'+
      druck+'<a class="knopf" data-welt="'+t.id+'" href="'+esc(wohin)+'">'+esc(knopf)+'</a>'+papierkorb(t)+(unten||'')+'</div>';
  }
  if(window.Karte==null) window.Karte={}; window.Karte.klein=klein; window.Karte.entwurf=entwurf; window.Karte.entwurfLoeschen=entwurfLoeschen; window.Karte.papierkorb=papierkorb;
  return {klein:klein, papierkorb:papierkorb, entwurf:entwurf, entwurfLoeschen:entwurfLoeschen, schritte:schritte, fahrplan:fahrplan, mitFahrplan:mitFahrplan, produktHtml:produktHtml, fahrplanStellen:fahrplanStellen, begonnen:begonnen, wichtelBild:wichtelBild, wmWichtel:wmWichtel, wmSchatzsuche:wmSchatzsuche, weitermachenHtml:weitermachenHtml, miniBogen:miniBogen, schrittAnker:schrittAnker, gaesteStand:gaesteStand, HAKEN:HAKEN, BOGENFARBEN:BOGENFARBEN};
});
