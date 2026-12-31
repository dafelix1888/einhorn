// Übersicht, Baustein „meine“: Seite „Meine Abenteuer“ (#/meine, UNICORN-429).
// Der eine Ort für alles, was begonnen, entworfen, gemerkt oder geschafft ist (Felix, 29.12., UNICORN-520). Vorher standen Ausdrucken, Links
// und Löschen unter „Einstellungen“. Drei Abschnitte in dieser Reihenfolge: „Angefangen“ (Party, Schnellstart oder Wichtel mit
// Fortschritt und einem Hauptknopf, danach die Entwürfe: Route ohne Party; bis UNICORN-530 „Läuft“ und „Entwürfe“), „Gemerkt“, „Geschafft“. Leere Abschnitte fehlen, gibt es gar nichts: ein Satz.
// Jedes Abenteuer steht hier genau einmal. Stand, Zählung und „Weiter“ kommen aus Party.stand und WichtelKern.stand (G1):
// Laufendes nimmt dieselben Karten wie „Weitermachen“ (wmSchatzsuche, wmWichtel aus ueb-karte.js), dazu unten die Werkzeuge (werkzeuge):
// „Ausdrucken“ und „Links teilen“ klappen ein Fach auf, je Karte ist höchstens eins offen. Löschen ist der Papierkorb der Karte.
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei nach ueb-start.js.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'meine-1':
    '.ma section{margin:0 0 28px}\n'+
    '.ma h2{font-size:1.15rem;margin:0 0 10px}\n'+
    '/* Am Rechner zwei Karten nebeneinander. Jede bleibt so hoch wie ihr Inhalt, damit ein offenes Fach die Nachbarin nicht streckt */\n'+
    '.ma .m-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,460px),1fr));gap:14px;align-items:start}\n'+
    '.ma .m-liste>*{margin:0;min-width:0}\n'+
    '.ma .nur-hier{max-width:none}\n'+
    '.ma .m-zeile{display:flex;align-items:center;gap:10px;border-radius:var(--ecke-karte);border:1px solid var(--linie);background:var(--karte);padding:4px 10px 4px 4px}\n'+
    '.ma .m-zeile .zeile{flex:1;min-width:0;padding:6px}\n'+
    '.ma .m-zeile .zeile:hover{background:none}\n'+
    '.ma .m-zeile .zeile img{width:56px;height:56px;border-radius:10px}\n'+
    '.ma .zeile b,.ma .zeile span{white-space:normal}\n'+
    '.ma .m-nichts{color:var(--leise);font-size:1.05rem;margin:0 0 16px}\n'+
    '.ma .m-ruhe{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:0 0 26px}.ma .m-ruhe .m-nichts{margin:0}\n'+
    '/* Werkzeuge einer Karte */\n'+
    '.ma-wz{flex:1 1 100%;min-width:0}.wm .ma-wz{margin-top:12px}\n'+
    '.ma-reihe{display:flex;flex-wrap:wrap;gap:8px}\n'+
    '.ma-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1.5px solid var(--linie);border-radius:999px;background:none;color:var(--text);font:inherit;font-size:.92rem;font-weight:700;text-decoration:none;cursor:pointer}\n'+
    '.ma-chip:hover,.ma-chip[aria-expanded=true]{background:var(--hover)}\n'+
    '.ma-chip svg{width:18px;height:18px;flex:0 0 auto}.ma-chip .pf{width:14px;height:14px;color:var(--leise);transform:rotate(90deg);transition:transform var(--dauer-kurz)}.ma-chip[aria-expanded=true] .pf{transform:rotate(-90deg)}\n'+
    '@media (max-width:520px){.ma-chip{padding:0 11px;gap:6px;font-size:.88rem}}\n'+
    '.ma-fach{margin:10px 0 0;padding:4px 12px;border-radius:12px;background:var(--hover)}\n'+
    '.ma-fach>*+*{border-top:1px solid var(--linie)}\n'+
    '.ma-ziel{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:8px 0;color:var(--text);text-decoration:none}\n'+
    '.ma-ziel>span,.ma-link p{min-width:0}.ma-fach b{display:block;color:var(--text)}.ma-fach small{display:block;color:var(--leise);font-size:.88rem;line-height:1.35}\n'+
    'a.ma-ziel:hover b{text-decoration:underline;text-underline-offset:4px}.ma-ziel .pf{width:18px;height:18px;flex:0 0 auto;color:var(--leise)}\n'+
    '.ma-link{padding:10px 0}.ma-link-zeile{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ma-link p{flex:1 1 11rem;margin:0}\n'+
    '.ma-mehr{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:999px;border:0;background:none;color:var(--leise);cursor:pointer}.ma-mehr[aria-expanded=true]{background:var(--karte);color:var(--text)}\n'+
    '.ma-neu{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 0}.ma-neu small{flex:1 1 11rem}\n'+
    '.ma-sichern{padding:10px 0 12px}.ma-sichern p{margin:0 0 10px;line-height:1.4}\n'+
    '.ma-ok{margin:0;padding:10px 0;color:var(--gut);font-weight:600}.ma-ok:empty{display:none}\n'+
    '.ma-notiz{margin:10px 0 0;color:var(--leise);font-size:.88rem;line-height:1.4}.ma-notiz+.knopf{margin-top:10px}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], esc=U.esc, party=U.party, plan=U.plan, partyName=U.partyName, merkliste=U.merkliste, verfuegbar=U.verfuegbar, hatTour=U.hatTour, geschafft=U.geschafft;
  function svg(p, k){ return '<svg'+(k ? ' class="'+k+'"' : '')+' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; }
  var PFEIL=svg('<path d="m9 5 7 7-7 7"/>', 'pf'), PUNKTE='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    AUGE=svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'), DRUCKER=svg('<path d="M7 9V3.5h10V9M7 17H4.5V9.5h15V17H17"/><path d="M7 14h10v6.5H7z"/>'), KETTE=svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>');
  // ---------- Werkzeuge einer Karte: „Ausdrucken“, „Links teilen“, ein Satz, wo es liegt (UNICORN-520) ----------
  var LINKS=[['gast','Gast-Eltern','Sehen Zeit und Ort und sagen zu. Die Route bleibt geheim.','Einladung teilen'],
    ['vorausgeher','Vorausgeher','Sieht Route und Stationen zum Aufbauen.','Link teilen'],
    ['spiel','Tablet','Öffnet die ganze Tour für den Partytag.','Link teilen']];
  var auf={}, mehr={};   // auf[thema]: offenes Fach, mehr['thema.rolle']: „⋯“ offen. Bleibt, wenn die Seite neu zeichnet.
  function konto(){ return window.Konto && Konto.aktiv && Konto.aktiv() ? Konto : null; }
  function angemeldet(){ var K=konto(); return !!(K && K.sitzung()); }
  function gesichert(p){ return !!(angemeldet() && p.server && p.server.id); }
  function ziel(name, unter, wohin, extra){ return '<a class="ma-ziel"'+(extra||'')+' href="'+esc(wohin)+'"><span><b>'+esc(name)+'</b><small>'+esc(unter)+'</small></span>'+PFEIL+'</a>'; }
  // Was es zu einer Party zu drucken gibt. Auf Papier alle Blätter, mit Tablet die Karten der Route, dazu immer Einladung und Urkunden.
  function druckZiele(p){
    var th=p.thema, pl=plan(th), l='';
    if(p.material==='papier') l+=ziel('Alle Blätter', 'Karten, Stationskarten zum Vorlesen, Fundstücke', 'papier.html?thema='+th);
    else if(p.ort!=='drinnen' && pl && (pl.stationen||[]).length) l+=ziel('Schatzkarte und Wegkarten', 'Mit eurer Route', 'papier.html?thema='+th+'&teil=route');
    return l+ziel('Einladung und Urkunden', 'Mit den Namen aus eurer Party', 'druck.html?thema='+th);
  }
  function linkZeilen(p){
    var th=p.thema, g=gesichert(p);
    if(konto() && !g) return '<div class="ma-sichern"><p>Zum Teilen legt ihr die Party erst in euer Konto.</p><button type="button" class="knopf klein" data-konto="anmelden">'+(angemeldet() ? 'Party sichern' : 'Anmelden und sichern')+'</button></div>';
    return LINKS.filter(function(z){ return !(z[0]==='spiel' && p.material==='papier'); }).map(function(z, i){   // auf Papier gibt es kein Tablet
      var offen=g && !!mehr[th+'.'+z[0]];
      return '<div class="ma-link"><div class="ma-link-zeile"><p><b>'+z[1]+'</b><small>'+z[2]+'</small></p><button type="button" class="knopf klein'+(i ? ' leer' : '')+'" data-ma-teilen="'+z[0]+'">'+z[3]+'</button>'+
        (g ? '<button type="button" class="ma-mehr" data-ma-mehr="'+z[0]+'" aria-expanded="'+offen+'" aria-label="Mehr zum Link für '+z[1]+'">'+PUNKTE+'</button>' : '')+'</div>'+
        (offen ? '<div class="ma-neu"><small>Link in falsche Hände geraten? Ein neuer Link sperrt den alten.</small><button type="button" class="knopf klein leer" data-konto-neu="'+z[0]+'">Neuer Link</button></div>' : '')+'</div>'; }).join('')+
      '<p class="ma-ok" role="status" data-ma-ok></p>';
  }
  // Knopf und Fach dazu. faecher: [[id, Wort, Zeichen, Inhalt, Adresse]]; mit Adresse ist der Knopf ein Link und hat kein Fach.
  function kasten(id, faecher, notiz){
    if(!faecher.length && !notiz) return '';   // sonst bliebe unten ein leerer Streifen
    return '<div class="ma-wz" data-ma="'+id+'" data-konto-thema="'+id+'">'+(faecher.length ? '<div class="ma-reihe">'+faecher.map(function(f){
      return f[4] ? '<a class="ma-chip" data-ma-'+f[0]+' href="'+esc(f[4])+'">'+f[2]+f[1]+'</a>' :
        '<button type="button" class="ma-chip" data-ma-auf="'+f[0]+'" aria-expanded="'+(auf[id]===f[0])+'" aria-controls="ma-'+id+'-'+f[0]+'">'+f[2]+f[1]+PFEIL+'</button>'; }).join('')+'</div>' : '')+
      faecher.map(function(f){ return f[4] ? '' : '<div class="ma-fach" id="ma-'+id+'-'+f[0]+'" data-ma-fach="'+f[0]+'"'+(auf[id]===f[0] ? '' : ' hidden')+'>'+f[3]+'</div>'; }).join('')+(notiz||'')+'</div>';
  }
  function satz(t){ return t ? '<p class="ma-notiz">'+t+'</p>' : ''; }
  // Geschafft: „Ansehen“ steht als erstes Werkzeug da, statt eines Hauptknopfs (G3)
  function werkzeuge(t){
    var id=t.id, fertig=geschafft(t) ? [['ansehen','Ansehen',AUGE,'',U.standVon(t).weiter.ziel]] : [], pa=id==='wichtel' ? null : party(id), pl=id==='wichtel' ? null : plan(id);
    if(id==='wichtel') return kasten(id, fertig.concat([['druck','Ausdrucken',DRUCKER, ziel('Druckvorlagen für alle Geschichten','Als PDF','themen/wichtel/druckvorlagen.pdf',' target="_blank" rel="noopener"')+ziel('Euer Zeitplan','Dort auf „Plan ausdrucken“ tippen','wichtel.html#zeitplan')]]),
      satz(angemeldet() ? 'Euer Wichtel-Plan liegt im Konto, am 31. Januar löschen wir ihn von selbst.' : ''));
    if(pa && pa.fremd) return kasten(id, [], satz('Über einen Link geöffnet. Ansehen und spielen geht, speichern und Links teilen kann nur, wer die Party angelegt hat.')+   // PBIM-24: nie als „eure“ zeigen
      ((window.Party && Party.eigeneGesichert && Party.eigeneGesichert(id)) || angemeldet() ? '<button type="button" class="knopf klein leer" data-konto="eigene">Meine eigene Party öffnen</button>' : ''));
    if(pa){
      var vorbei=!!(window.Stand && Stand.party(pa).ende), l=fertig.concat([['druck','Ausdrucken',DRUCKER, druckZiele(pa)]]), d=Party.datum(pa);
      if(!vorbei) l.push(['links','Links teilen',KETTE, linkZeilen(pa)]);   // nach der Party braucht niemand mehr einen Link, das Danke steht auf der Party-Seite
      return kasten(id, l, satz(gesichert(pa) && d && !isNaN(d) ? 'Am '+new Date(d.getTime()+30*864e5).toLocaleDateString('de-DE', {day:'numeric', month:'long'})+' löschen wir diese Party von selbst.' : angemeldet() ? 'Liegt nur auf diesem Gerät.' : ''));
    }
    if(!pl || !(pl.variante==='c' || (pl.stationen||[]).length>1)) return '';
    var sn=window.Stand && Stand.schnell ? Stand.schnell(pl) : null, druck=sn ? sn.drucken : 'papier.html?thema='+id+(pl.variante==='c' ? '&schnell=1&ort=drinnen' : '&teil=route');
    var haupt=sn ? (sn.ende ? '' : sn.weiter.ziel) : Party.nachRoute(id, pl).ziel;   // Führt der Hauptknopf schon dorthin, gibt es keinen zweiten (UNICORN-530)
    var offen=!sn && !!pl.offen;   // „Papier oder Tablet“ ist noch offen (UNICORN-540): Gedruckt wird erst nach dieser Frage, ihre Seite ist auch die zum Drucken (UNICORN-545)
    return kasten(id, offen || haupt===druck ? [] : [['druck','Ausdrucken',DRUCKER,'',druck]], satz(angemeldet() ? 'Liegt nur auf diesem Gerät.' : ''));
  }
  function linkTeilen(id, rolle, box){
    var p=party(id); if(!p || p.fremd) return;
    var pl=Party.plan(id), ok=box.querySelector('[data-ma-ok]'), link=rolle==='gast' ? Party.einladungsLink(p, pl) : rolle==='vorausgeher' ? Party.vorausgeherLink(p, pl) : Party.spielLink(p, pl);   // nur lesen, nie erzeugen
    if(!link){ if(ok) ok.textContent='Der Link fehlt noch. Bitte die Seite neu laden.'; return; }
    if(navigator.share){ navigator.share({title:(rolle==='gast' ? 'Einladung: ' : rolle==='vorausgeher' ? 'Aufbau: ' : 'Tour: ')+partyName(p), url:link})['catch'](function(){}); return; }
    function fertig(){ if(ok) ok.textContent=rolle==='gast' ? 'Einladungslink kopiert. In die Eltern-Gruppe schicken.' : 'Link kopiert. Jetzt weiterschicken.'; }
    try{ navigator.clipboard.writeText(link).then(fertig, function(){ prompt('Link kopieren:', link); }); }catch(x){ prompt('Link kopieren:', link); }
  }
  document.addEventListener('click', function(ev){
    var box=ev.target.closest && ev.target.closest('.ma-wz'), b; if(!box) return; var id=box.getAttribute('data-ma');
    if(b=ev.target.closest('[data-ma-auf]')){
      auf[id]=auf[id]===b.getAttribute('data-ma-auf') ? '' : b.getAttribute('data-ma-auf');
      [].forEach.call(box.querySelectorAll('[data-ma-auf]'), function(k){ k.setAttribute('aria-expanded', String(k.getAttribute('data-ma-auf')===auf[id])); });
      [].forEach.call(box.querySelectorAll('[data-ma-fach]'), function(f){ f.hidden=f.getAttribute('data-ma-fach')!==auf[id]; });
      return;
    }
    if(b=ev.target.closest('[data-ma-teilen]')){ linkTeilen(id, b.getAttribute('data-ma-teilen'), box); return; }
    if(b=ev.target.closest('[data-ma-mehr]')){ var r=b.getAttribute('data-ma-mehr'); mehr[id+'.'+r]=!mehr[id+'.'+r]; box.querySelector('[data-ma-fach="links"]').innerHTML=linkZeilen(party(id)); fokus(id, r); }
  });
  function fokus(id, rolle){ var k=document.querySelector('.ma-wz[data-ma="'+id+'"] [data-ma-mehr="'+rolle+'"]'); if(k) try{ k.focus({preventScroll:true}); }catch(e){} }
  // „Neuer Link“ ist gemacht: index.html hat die Seite schon neu gezeichnet, das Fach ist noch offen
  window.addEventListener('konto', function(ev){
    var d=ev.detail||{}; if(d.art!=='neuer-link') return;
    var ok=document.querySelector('.ma-wz[data-ma="'+d.thema+'"] [data-ma-ok]'); if(ok){ ok.textContent='Neuer Link gemacht. Der alte geht nicht mehr.'; fokus(d.thema, d.rolle); }
  });
  // In einem anderen Tab geändert (Party gelöscht, Route geplant): neu zeichnen, solange kein Fenster offen ist. Mehrere Schlüssel auf einmal: einmal.
  var uhr=0;
  window.addEventListener('storage', function(ev){
    if(ev.key && !/^sj\.(party|plan|wichtel|merkliste|konto$)/.test(ev.key)) return;
    clearTimeout(uhr); uhr=setTimeout(function(){ if(U.menueSeite()==='meine' && U.THEMEN.length && !document.querySelector('dialog[open]')) meineZeigen(); }, 150);
  });
  // ---------- Seite ----------
  function abschnitt(titel, l, kl){ return l.length ? '<section'+(kl ? ' class="'+kl+'"' : '')+' aria-label="'+titel+'"><h2>'+titel+'</h2><div class="m-liste">'+l.join('')+'</div></section>' : ''; }
  // Was in welchen Abschnitt gehört. Ein Abenteuer kommt genau einmal vor: Laufendes vor Entwurf vor Geschafft vor Gemerkt.
  function gruppen(){
    var laeuft=U.begonnen().filter(function(t){ return t.id==='wichtel' || !!party(t.id) || (plan(t.id)||{}).weg==='schnell'; }), schon=laeuft.slice();
    var entwuerfe=U.THEMEN.filter(function(t){ return verfuegbar(t) && hatTour(t) && U.planOffen(t.id) && !party(t.id) && schon.indexOf(t)<0; });
    // Entwürfe wie auf dem Start: zuletzt benutzt zuerst (UNICORN-570). Vorher standen sie hier in der Reihenfolge des Katalogs, auf dem Start nach der Zeit.
    var folge=U.begonnen().map(function(t){ return t.id; }), rang=function(t){ var i=folge.indexOf(t.id); return i<0 ? folge.length : i; };
    entwuerfe.sort(function(a, b){ return rang(a)-rang(b); }); schon=schon.concat(entwuerfe);
    var fertig=U.THEMEN.filter(function(t){ return verfuegbar(t) && geschafft(t) && schon.indexOf(t)<0; }); schon=schon.concat(fertig);
    var ml=merkliste(), gemerkt=U.THEMEN.filter(function(t){ return ml.indexOf(t.id)>=0 && schon.indexOf(t)<0; });
    return {laeuft:laeuft, entwuerfe:entwuerfe, gemerkt:gemerkt, geschafft:fertig};
  }
  // Geschafft: Zeile und Ziel aus dem Stand (G1), kein Hauptknopf (G3). Schnellstart führt zu den Blättern (UNICORN-495)
  function fertigKarte(t){
    var pa=t.id==='wichtel' ? null : party(t.id), st=U.standVon(t), wann=pa && window.Stand ? Stand.party(pa).gefeiert : '', wohin=st.weiter.ziel, name=pa ? partyName(pa) : t.titel;
    return '<div class="klein-karte" data-welt="'+t.id+'"><a class="kk-kopf" href="'+esc(wohin)+'"><img src="'+t.cover+'" alt="" loading="lazy"><span><b>'+esc(name)+'</b><span class="kk-stand">'+esc(pa ? wann||'gefeiert' : st.text)+'</span></span></a>'+U.papierkorb(t)+werkzeuge(t)+'</div>';
  }
  function gemerktZeile(t){
    return '<div class="m-zeile" data-welt="'+t.id+'"><a class="zeile" href="#/abenteuer/'+t.id+'"><img src="'+t.cover+'" alt="" loading="lazy"><div class="txt"><b>'+esc(t.titel)+'</b><span>'+esc(t.alter+(verfuegbar(t) ? (t.preis ? ' · '+t.preis : '') : ' · bald verfügbar'))+'</span></div></a></div>';
  }
  function meineZeigen(){
    var g=gruppen(), h=U.geraetHinweis ? U.geraetHinweis() : '';   // abgemeldet: einmal oben, dass alles nur hier liegt und was davon ins Konto kommt
    if(!g.laeuft.length && !g.entwuerfe.length) h+=g.geschafft.length ? '<div class="m-ruhe"><p class="m-nichts">Gerade läuft nichts.</p><a class="pille voll" href="#/alle">Nächstes Abenteuer aussuchen</a></div>' : '';
    // Ein Wort für alles Begonnene (UNICORN-530). Entwürfe als kleine Karte aus ueb-karte.js (UNICORN-441): Stand-Zeile, Straße und Länge (UNICORN-545),
    // ein Knopf und der Papierkorb wie überall
    h+=abschnitt('Angefangen', g.laeuft.map(function(t){ var w=werkzeuge(t); return t.id==='wichtel' ? U.wmWichtel(t, w) : U.wmSchatzsuche(t, false, w); }).concat(g.entwuerfe.map(function(t){ return U.klein(t, werkzeuge(t)); })), 'm-laeuft');
    h+=abschnitt('Gemerkt', g.gemerkt.map(gemerktZeile));
    h+=abschnitt('Geschafft', g.geschafft.map(fertigKarte));
    if(!h) h='<p class="m-nichts">Noch nichts angefangen. Eure Partys stehen hier, sobald ihr eine plant: zum Ausdrucken, Teilen und Löschen.</p><a class="pille voll" href="#/alle">Abenteuer aussuchen</a>'+
      (konto() && !angemeldet() ? '<p class="ma-notiz">Schon eine Party auf einem anderen Gerät? Meldet euch an, dann holen wir sie hierher.</p><button type="button" class="knopf klein leer" data-konto="anmelden" data-konto-thema="einhorn">Anmelden</button>' : '');
    $('haupt').innerHTML='<div class="seite-m ma"><h1>Meine Abenteuer</h1>'+h+'</div>';
    if(U.fahrplanStellen) U.fahrplanStellen();
  }
  return {meineZeigen:meineZeigen, meineGruppen:gruppen};
});
