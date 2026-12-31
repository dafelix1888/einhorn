// Übersicht, Baustein „spalte“: Rechte Spalte = Steckbrief (UNICORN-431). jetztHtml („Eure nächste Tour“, „Eure Party“) steht nur noch
// unter der Mitte (.mobil-jetzt), nicht mehr rechts (UNICORN-428, UNICORN-431).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'spalte-1':
    '/* rechte Spalte */\n'+
    '.jetzt{padding:16px}\n'+
    '.jetzt h2{font-size:1.05rem;margin:0 0 14px}\n'+
    '/* „Eure nächste Tour“ und „Eure Party“ stehen unter der Mitte (.mobil-jetzt): kleines Bild neben Titel und Stand. Ohne eigene Regel war das Bild 600 px breit (UNICORN-511). */\n'+
    '.mj-kopf{display:flex;align-items:center;gap:14px;min-width:0}\n'+
    '.mj-kopf .cover{flex:0 0 auto;width:104px;height:104px;object-fit:cover;border-radius:12px;display:block}\n'+
    '.mj-kopf>div{min-width:0;overflow-wrap:anywhere}\n'+
    '.mj-kopf h3{font-size:1.35rem;line-height:1.15;margin:0 0 4px}\n'+
    '.mobil-jetzt .unter{color:var(--leise);margin:0}\n'+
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
    '.mobil-jetzt .dran b{display:block;font-size:1.05rem}\n'+
    '/* Steckbrief (UNICORN-431): rechte Spalte, beim Laden zu; die Mitte nutzt den Platz. Am Handy ein Blatt von unten. */\n'+
    '/* zu = .raster.ohne-jetzt (Stil in index.html, UNICORN-429), offen = .mit-steckbrief */\n'+
    '.jetzt.sb{padding:0;display:flex;flex-direction:column;overflow:hidden;position:relative}\n'+
    '.sb-inhalt{flex:1;min-height:0;overflow:auto;padding:16px 16px 8px}\n'+
    '.sb-zu{position:absolute;top:24px;right:24px;z-index:2;width:44px;height:44px;border-radius:999px;border:0;background:rgba(0,0,0,.6);color:#fff;font:700 22px/1 var(--schrift);display:grid;place-items:center;cursor:pointer}\n'+
    '.sb-medien{position:relative;border-radius:8px;overflow:hidden;background:#000}\n'+
    '.sb-medien img{width:100%;aspect-ratio:1;display:block;object-fit:cover}\n'+
    '.sb-medien video{width:100%;aspect-ratio:9/16;display:block;object-fit:contain;background:#000}\n'+
    '.sb-spielen{position:absolute;left:12px;bottom:12px;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:var(--akzent);color:var(--auf-akzent);font:700 1rem/1 var(--schrift);cursor:pointer;box-shadow:0 8px 16px var(--schatten-f,rgba(0,0,0,.4))}\n'+
    '.sb-spielen svg{width:16px;height:16px}\n'+
    '.jetzt .sb-titel{font-size:1.5rem;margin:14px 0 6px;outline:none}\n'+
    '.sb-geschichte{margin:0 0 12px;color:var(--leise);line-height:1.45}\n'+
    '.sb-zeilen{margin:0 0 14px;display:grid;grid-template-columns:auto 1fr;gap:8px 12px;background:var(--karte);border-radius:10px;padding:12px 14px}\n'+
    '.sb-zeilen dt{font-weight:700}\n'+
    '.sb-zeilen dd{margin:0;color:var(--text);min-height:1.4em}\n'+
    '.sb-figuren h4{margin:4px 0 8px;font-size:1rem}\n'+
    '.sb-figuren .figurreihe{display:flex;flex-wrap:wrap;gap:10px}\n'+
    '.sb-schnell{display:block;margin:4px 0 6px;padding:12px 14px;border-radius:14px;border:1.5px solid var(--linie);background:var(--karte);color:var(--text);text-decoration:none}.sb-schnell span{display:block;margin-top:4px;color:var(--leise);font-size:.92rem;line-height:1.4}.sb-schnell u{color:var(--akzent);font-weight:700;text-underline-offset:3px}.sb-ohne{border-color:transparent;padding:4px 0 0;background:none}.sb-selbst{margin:8px 0 6px;color:var(--leise);font-size:.92rem;line-height:1.4}\n'+
    '.sb-mehr{display:inline-flex;align-items:center;min-height:44px;color:var(--akzent);font-weight:700;text-decoration:none}\n'+
    '.sb-fuss{display:flex;gap:10px;align-items:center;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--linie);background:var(--panel)}\n'+
    '.sb-fuss .voll{flex:1;min-height:48px;display:inline-flex;align-items:center;justify-content:center;text-align:center}\n'+
    '.sb-herz{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:999px;border:1.5px solid var(--linie);background:transparent;color:var(--text);cursor:pointer}\n'+
    '.sb-herz svg{width:22px;height:22px}\n'+
    '.sb-bald{margin:10px 0 0;color:var(--leise);font-size:.95rem;line-height:1.4}\n'+
    '.sb-herz[aria-pressed="true"] svg{fill:currentColor}\n'+
    '.sb-schleier{display:none}\n'+
    '@media (max-width:1180px){\n'+
    '  .raster.mit-steckbrief .jetzt{display:flex;position:fixed;z-index:51;top:8px;right:8px;bottom:8px;width:min(380px,calc(100vw - 16px));box-shadow:0 12px 40px var(--schatten-f,rgba(0,0,0,.6))}\n'+
    '  .raster.mit-steckbrief~.sb-schleier,.mit-steckbrief .sb-schleier{display:block;position:fixed;inset:0;z-index:50;background:var(--schleier,rgba(0,0,0,.55))}\n'+
    '}\n'+
    '@media (max-width:820px){\n'+
    '  .raster.mit-steckbrief .jetzt{top:auto;left:0;right:0;bottom:0;width:auto;max-height:92dvh;border-radius:16px 16px 0 0;animation:sb-hoch var(--dauer-mittel) ease-out}\n'+
    '  .sb-medien img{aspect-ratio:16/10}\n'+
    '}\n'+
    '@keyframes sb-hoch{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}\n'+
    '@media (prefers-reduced-motion:reduce){ .raster.mit-steckbrief .jetzt{animation:none} }'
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
  // Kopf des Blocks: Bild (führt ans Ziel, wenn es eines gibt), Titel und eine Zeile darunter
  function kopfZeile(t, titel, unter, ziel){
    var b='<img class="cover" src="'+t.cover+'" alt="" width="104" height="104" loading="lazy">';
    return '<div class="mj-kopf">'+(ziel ? '<a href="'+ziel+'" aria-label="'+esc(titel)+'">'+b+'</a>' : b)+'<div><h3>'+esc(titel)+'</h3><p class="unter">'+unter+'</p></div></div>';
  }
  function jetztHtml(){
    // Geschaffte Party (G3): rechts der Einstieg wie ohne Party. Abschluss offen: „Eure Party“, nie „Eure nächste Party“ (G4).
    // Auf der Seite eines Abenteuers geht es um dessen Route (UNICORN-530): vorher stand unter dem Dino „Eure nächste Tour: Funkels Regenbogen“.
    // Eine Party zu einem anderen Abenteuer steht nur noch bei denen, die erst kommen: Dort gibt es nichts Eigenes zu planen.
    var seite=thema((location.hash.match(/^#\/abenteuer\/([a-z0-9-]+)/)||[])[1]), nur=function(x){ return !seite || x.id===seite.id; };
    var eigenes=!!seite && (verfuegbar(seite) || !!(party(seite.id) || U.planOffen(seite.id)));
    var tp=U.THEMEN.filter(function(x){ return (!eigenes || nur(x)) && party(x.id) && U.TOUR[x.id] && !geschafft(x); })[0];
    if(tp){
      var pa=party(tp.id), st=standVon(tp), n=st.naechste, ab=st.stufe==='abschluss', erl=st.erledigt;
      return '<h2>'+(st.ende?'Eure Party':'Eure nächste Party')+'</h2>'+kopfZeile(tp, partyName(pa), esc(Party.datumText(Party.datum(pa)))+', '+esc(pa.start)+' Uhr · '+esc(countdown(pa)), 'party.html?thema='+tp.id)+
        '<div class="box dran"><h4>'+(n||ab||st.heute?'Jetzt dran':'Alles vorbereitet')+'</h4>'+(ab?'<b>Danke an die Gäste</b><p class="unter" style="margin:4px 0 0">'+esc(st.text)+'</p>':st.heute?'<b>'+esc(st.titel)+'</b><p class="unter" style="margin:4px 0 0">'+esc(st.text)+'</p>':n?'<b>'+esc(st.titel)+'</b><p class="unter" style="margin:4px 0 0">'+esc(n.kurz||n.text||'')+'</p>':'<p class="unter" style="margin:0">Am Partytag nur noch „Startklar“ öffnen.</p>')+
          (ab?'':'<div class="balken"><i style="width:'+Math.round(erl/st.von*100)+'%"></i></div><p class="unter" style="margin:0">'+erl+' von '+st.von+' Schritten erledigt</p>')+'</div>'+
        '<div class="knopfreihe"><a class="voll" href="'+esc(ab||st.heute?st.weiter.ziel:'party.html?thema='+tp.id)+'">'+esc(ab||st.heute?st.weiter.text:'Zur Party')+'</a>'+(st.ende?'':st.heute?'<a class="pille" href="party.html?thema='+tp.id+'">Zur Party</a>':'<a class="pille" href="bereit.html?thema='+tp.id+'">Startklar</a>')+'</div>';
    }
    var t=U.THEMEN.filter(function(x){ return nur(x) && U.planOffen(x.id) && !party(x.id); })[0];
    if(!t){
      // Nie die Schatzsuche, die gerade geschafft ist (UNICORN-347): vorn steht, was die Familie noch nicht gespielt hat.
      var alle=U.THEMEN.filter(verfuegbar).filter(hatTour), neu=alle.filter(function(x){ return !geschafft(x); }), offen=neu.length ? neu : alle, hier=(location.hash.match(/^#\/abenteuer\/([a-z0-9-]+)/)||[])[1];
      if(hier && thema(hier) && !verfuegbar(thema(hier))) return '';   // Seite eines Abenteuers, das erst kommt: kein Vorschlag für ein anderes (UNICORN-511)
      var e=offen.filter(function(x){ return x.id===hier; })[0] || offen[0];   // auf der Detailseite das Abenteuer, das gerade offen ist (UNICORN-267)
      return '<h2>Eure nächste Tour</h2>'+kopfZeile(e, e.titel, 'Noch nicht geplant')+
        '<div class="box"><h4>So geht’s</h4><p class="unter" style="margin:0">Adresse eintippen, alles ausdrucken, losgehen. Wer mag, macht daraus die ganze Party mit Einladungen'+((plan(e.id)||{}).variante==='c' ? '' : ', GPS')+' und Tablet.</p><div class="knopfreihe"><a class="voll" href="'+ziel(e.id)+'">Route planen</a></div></div>';
    }
    var p=plan(t.id), tour=U.TOUR[t.id]||{}, schnell=p.weg==='schnell';   // Schnellstart: ohne Tablet, ohne Einkauf, also keine Checkliste und keine Kinderzahl, nach der niemand gefragt hat (UNICORN-511)
    var vb=schnell ? null : vorbereitung(t,p);
    var variante=(tour.varianten && tour.varianten[p.variante||'a'] || {}).name||'';
    return '<h2>Eure nächste Tour</h2>'+kopfZeile(t, t.titel, esc(variante)+(p.adresse?' · ab '+esc(p.adresse):''), '#/abenteuer/'+t.id)+
      '<div class="box"><h4>Tour</h4><div class="werte">'+
        (p.strecke?'<div><span>Bis zum Ziel</span><b>'+km(p.strecke)+'</b></div>':'<div><span>Ort</span><b>Drinnen</b></div>')+
        '<div><span>Dauer</span><b>etwa '+dauerMin(t,p)+' Min.</b></div>'+
        (p.heimweg!=null?'<div><span>'+(p.rundkurs?'Heimweg (Runde)':'Heimweg')+'</span><b>'+km(p.heimweg)+'</b></div>':'')+
        (schnell?'':'<div><span>Kinder</span><b>'+(p.kinder||tour.kinder&&tour.kinder.standard||'–')+'</b></div>')+
      '</div></div>'+
      (vb?'<div class="box"><h4>Vorbereitung</h4><div class="balken"><i style="width:'+Math.round(vb.fertig/Math.max(1,vb.n)*100)+'%"></i></div><p class="unter" style="margin:0">'+vb.fertig+' von '+vb.n+' nötigen Dingen erledigt</p><div class="knopfreihe"><a class="pille" href="spiel.html?thema='+t.id+'#einrichten">Checkliste</a></div></div>':'')+
      '<div class="knopfreihe">'+(seite ? '' : '<a class="voll" href="'+(party(t.id)?'party.html?thema='+t.id:Party.nachRoute(t.id).ziel)+'">'+(party(t.id)?'Weiter zur Party':'Weiter: '+Party.nachRoute(t.id).text)+'</a>')+'<a class="pille" href="planer.html?thema='+t.id+'">Route ändern</a></div>';
  }
  // ---------- Steckbrief (UNICORN-431) ----------
  // Rechte Spalte: beim Laden zu. Klick auf eine Kachel öffnet sie, „Trailer“ öffnet sie und spielt sofort. ×, Esc und die
  // Zurück-Taste schließen sie; sie bleibt zu, bis die nächste Kachel geklickt wird, auch beim Wechsel der Seite (#/…).
  // Zahlen und Kosten-Zeile aus app/steckbrief.js wie auf der Landingpage; Material nur als grobe Spanne (HPM-2 A8, Fassung 12).
  // Das Video entsteht erst beim Tippen (vorher kein Laden). Messen: trailer_started, _progress, _completed mit ort kachel|steckbrief.
  var esc2=esc, SB={offen:false, id:null, eintrag:false, von:null, video:null, gemeldet:{}, ort:null}, ZEILEN={}, geladen={};
  var X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true" width="20" height="20"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  function raster(){ return document.querySelector('.raster'); }
  function feld(){ return U['$']('jetzt'); }
  function skript(src){
    if(geladen[src]) return geladen[src];
    return geladen[src]=new Promise(function(ja, nein){ var s=document.createElement('script'); s.src=src; s.onload=ja; s.onerror=nein; document.head.appendChild(s); });
  }
  function imSatz(p){ p=String(p||''); return p.charAt(0).toLowerCase()+p.slice(1); }
  function zeilenHolen(t){
    if(ZEILEN[t.id]) return Promise.resolve(ZEILEN[t.id]);
    if(!U.verfuegbar(t)) return Promise.resolve(ZEILEN[t.id]={fuer:esc2(t.alter), dauer:'etwa '+t.minuten+' Minuten'+(t.stationen?', '+t.stationen+' Stationen':''), aufwand:'', kosten:''});   // „Kosten: Kommt bald“ war keine Antwort (UNICORN-557): Dass sie erst kommt, steht in einem eigenen Satz (.sb-bald)
    return skript('steckbrief.js').then(function(){
      if(t.art==='geschichten'){
        var basis='themen/'+t.id+'/';
        return Promise.all([U.j(basis+'material.json'), U.j(basis+'geschichten.json')]).then(function(x){
          var s=Steckbrief.wichtel(window.WichtelKern, x[0], x[1], t); return ZEILEN[t.id]=s.zeilen; });
      }
      var tour=U.TOUR[t.id]; if(!tour) return null;
      var s=Steckbrief.schatzsuche(Party, tour, t); return ZEILEN[t.id]=s.zeilen;
    });
  }
  function hauptknopf(t){
    if(!U.verfuegbar(t)) return window.Bescheid && Bescheid.an() ? '<button type="button" class="voll" data-sb-bescheid>Bescheid geben</button>' : '';
    var st=U.standVon(t);
    if(st && st.weiter && st.stufe!=='geschafft') return '<a class="voll" data-welt="'+t.id+'" href="'+esc2(st.weiter.ziel)+'">'+esc2(st.weiter.text)+'</a>';
    if(t.art==='geschichten') return '<a class="voll" href="'+esc2(U.zielLink(t))+'">Los geht’s</a>';
    return '<a class="voll" href="'+esc2(U.ziel(t.id))+'">'+(U.party(t.id)?'Weiter zur Party':U.planOffen(t.id)?'Weiter: '+Party.nachRoute(t.id).text:'Route planen')+'</a>';
  }
  function herz(t){ var an=U.merkliste().indexOf(t.id)>=0; return '<button type="button" class="sb-herz" data-merken="'+t.id+'" aria-pressed="'+an+'" aria-label="'+(an?'Gemerkt':'Merken')+'">'+(U.HERZ||'♥')+'</button>'; }
  function html(t){
    var figs=U.figuren().filter(function(f){ return f.themen.indexOf(t)>=0; }), frei=U.verfuegbar(t);
    var pl=U.plan(t.id), gewaehlt=!!pl && pl.weg!=='schnell' && !pl.offen;   // Route der ganzen Party: Der Weg ist gewählt (UNICORN-506)
    var namen={fuer:'Für', dauer:'Dauer', aufwand:'Aufwand', kosten:'Kosten'};
    return '<button type="button" class="sb-zu" data-sb-zu aria-label="Steckbrief schließen">'+X+'</button>'+
      '<div class="sb-inhalt" data-welt="'+t.id+'"><div class="sb-medien" data-sb-medien><img src="'+esc2(t.cover)+'" alt="">'+
        (frei && t.trailer ? '<button type="button" class="sb-spielen" data-sb-trailer>'+U.PLAY+'<span>Trailer ansehen</span></button>' : '')+'</div>'+
      '<h2 class="sb-titel" tabindex="-1">'+esc2(t.titel)+'</h2><p class="sb-geschichte">'+esc2(t.kurz)+'</p>'+
      '<dl class="sb-zeilen" data-steckbrief>'+['fuer','dauer','aufwand','kosten'].map(function(z){ return '<dt>'+namen[z]+'</dt><dd data-zeile="'+z+'"></dd>'; }).join('')+'</dl>'+
      (frei ? '' : '<p class="sb-bald"><b>Kommt bald.</b> Mit dem Herz merkt ihr sie euch, dann steht sie unter „Meine Abenteuer“.</p>')+
      (figs.length ? '<div class="sb-figuren"><h4>Figuren</h4>'+U.figurReihe(figs)+'</div>' : '')+
      (U.schnellDa && U.schnellDa(t) ? (gewaehlt ? '' : '<div class="sb-schnell sb-ohne"><b class="weg-marke ohne">Ohne Tablet, ihr lest vor</b><span>Route planen, ausdrucken, losgehen. Ohne Einkauf, ohne Anmeldung.</span></div>')+
        '<a class="sb-schnell" data-ganze-party href="'+esc2(U.partyWeg(t.id))+'"><b class="weg-marke mit">Mit Tablet, die Figur spricht</b><span><u>Ganze Party planen</u>, '+U.partyGaben(t.id)+'.</span></a><p class="sb-selbst">'+U.SELBST+'</p>' : '')+
      '<a class="sb-mehr" href="#/abenteuer/'+t.id+'">Mehr zur Geschichte</a><div data-sb-bescheid-hier></div></div>'+
      '<div class="sb-fuss">'+hauptknopf(t)+herz(t)+'</div>';
  }
  function track(n, p){ p.thema=SB.id; p.ort=SB.ort||'steckbrief'; if(window.marketer && window.marketer.track){ try{ window.marketer.track(n, p); }catch(e){} } }
  function spielen(ort){
    var t=U.thema(SB.id), m=feld().querySelector('[data-sb-medien]'); if(!t || !t.trailer || !m) return;
    SB.ort=ort;
    if(!SB.video){
      var v=document.createElement('video'); v.setAttribute('playsinline',''); v.controls=true; v.preload='auto';
      v.setAttribute('aria-label', 'Trailer: '+t.held+' stellt sich vor'); if(t.trailerBild) v.poster=t.trailerBild;
      v.addEventListener('play', function(){ if(v.currentTime<0.5){ SB.gemeldet={}; track('trailer_started', {}); } });
      v.addEventListener('timeupdate', function(){ var d=v.duration; if(!d || !isFinite(d)) return; [25,50,75].forEach(function(s){ if(v.currentTime/d*100>=s && !SB.gemeldet[s]){ SB.gemeldet[s]=true; track('trailer_progress', {prozent:s}); } }); });
      v.addEventListener('ended', function(){ track('trailer_completed', {}); var k=feld().querySelector('.sb-fuss .voll'); if(k) try{ k.focus(); }catch(e){} });
      v.src=t.trailer; m.innerHTML=''; m.appendChild(v); SB.video=v;
    }
    var p=SB.video.play(); if(p && p['catch']) p['catch'](function(){});
  }
  function anhalten(){ if(SB.video){ try{ SB.video.pause(); }catch(e){} } SB.video=null; }
  function zeilenFuellen(t){
    zeilenHolen(t).then(function(z){ if(!z || !SB.offen || SB.id!==t.id) return;
      [].forEach.call(feld().querySelectorAll('[data-zeile]'), function(d){ var w=z[d.getAttribute('data-zeile')]; d.textContent=w||''; d.previousSibling.hidden=d.hidden=!w; });
    })['catch'](function(){});
  }
  function oeffnen(id, o){
    var t=U.thema(id); if(!t) return; o=o||{};
    if(SB.id!==id || !SB.offen){ anhalten(); SB.id=id; var f=feld(); f.className='flaeche jetzt sb'; f.setAttribute('aria-label', 'Steckbrief: '+t.titel); f.innerHTML=html(t); zeilenFuellen(t); }
    SB.von=o.von||null;
    if(!SB.offen){ SB.offen=true; raster().classList.add('mit-steckbrief'); raster().classList.remove('ohne-jetzt'); SB.adresse=location.href; try{ history.pushState({steckbrief:id}, ''); SB.eintrag=true; }catch(e){} }
    [].forEach.call(document.querySelectorAll('.kachel.gewaehlt'), function(k){ k.classList.remove('gewaehlt'); });
    [].forEach.call(document.querySelectorAll('.kachel[data-kachel="'+id+'"]'), function(k){ k.classList.add('gewaehlt'); });
    if(o.spielen) spielen(o.spielen);
    else { var h=feld().querySelector('.sb-titel'); if(h) try{ h.focus({preventScroll:true}); }catch(e){} }
  }
  // still: nur zumachen (Zurück-Taste); sonst auch den Eintrag im Verlauf zurücknehmen
  function schliessen(still){
    if(!SB.offen) return;
    var id=SB.id; anhalten(); SB.offen=false; raster().classList.remove('mit-steckbrief'); raster().classList.add('ohne-jetzt'); feld().innerHTML=''; SB.id=null;
    [].forEach.call(document.querySelectorAll('.kachel.gewaehlt'), function(k){ k.classList.remove('gewaehlt'); });
    if(!still && SB.eintrag && history.state && history.state.steckbrief){ SB.eintrag=false; SB.zurueck=true; history.back(); }
    SB.eintrag=false;
    var k=document.querySelector('#haupt .kachel[data-kachel="'+id+'"]') || SB.von; if(k && k.isConnected) try{ k.focus({preventScroll:true}); }catch(e){}
  }
  // Nach jedem Zeichnen der Übersicht (index.html, zeigen): Herz und Hauptknopf auffrischen, ein laufendes Video bleibt
  function zeichnen(){
    if(!SB.offen) return;
    var t=U.thema(SB.id), fuss=feld().querySelector('.sb-fuss'); if(!t || !fuss) return;
    fuss.innerHTML=hauptknopf(t)+herz(t);
    [].forEach.call(document.querySelectorAll('.kachel[data-kachel="'+SB.id+'"]'), function(k){ k.classList.add('gewaehlt'); });
  }
  (function(){
    var r=raster(), f=feld(); if(!r || !f) return;
    f.innerHTML=''; f.setAttribute('aria-label', 'Steckbrief');
    var s=document.createElement('div'); s.className='sb-schleier'; s.setAttribute('data-sb-zu',''); r.appendChild(s);
    document.addEventListener('click', function(e){
      var el=e.target; if(!el || !el.closest) return;
      var b=el.closest('[data-k-trailer]'); if(b){ e.preventDefault(); e.stopPropagation(); oeffnen(b.getAttribute('data-k-trailer'), {von:b.closest('.kachel'), spielen:'kachel'}); return; }
      var w=el.closest('[data-k-weiter]'); if(w){ e.preventDefault(); e.stopPropagation(); location.href=w.getAttribute('data-k-weiter'); return; }   // letzte Stelle (UNICORN-546)
      var k=el.closest('a.kachel[data-kachel]');
      if(k){
        if(el.closest('[data-merken],[data-entwurf-weg],[data-party-weg]')){ e.preventDefault(); return; }   // Herz: merkt index.html (Klick-Weiche), die Kachel bleibt stehen
        if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // neuer Tab: Link wie bisher
        e.preventDefault(); e.stopPropagation(); oeffnen(k.getAttribute('data-kachel'), {von:k}); return;
      }
      if(el.closest('[data-sb-zu]')){ e.preventDefault(); schliessen(); return; }
      if(el.closest('[data-sb-trailer]')){ e.preventDefault(); spielen('steckbrief'); return; }
      if(el.closest('[data-sb-bescheid]')){ var h=feld().querySelector('[data-sb-bescheid-hier]'); if(h && window.Bescheid) h.innerHTML=Bescheid.karte('steckbrief'); return; }
    }, true);
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && SB.offen){ var tf=document.getElementById('trailer-fenster'); if(tf && !tf.hidden) return; e.preventDefault(); schliessen(); } });
    // Zurück-Taste: derselbe Ort, nur der Eintrag des Steckbriefs fällt weg. Ein Wechsel der Adresse (#/…) feuert auch popstate, schließt aber nicht.
    addEventListener('popstate', function(){ if(SB.zurueck){ SB.zurueck=false; return; } if(!SB.offen) return; SB.eintrag=false; if(location.href===SB.adresse && !(history.state && history.state.steckbrief)) schliessen(true); });
    addEventListener('hashchange', function(){ SB.eintrag=false; });
    skript('bescheid.js')['catch'](function(){});
  })();
  window.UebSpalte={oeffnen:oeffnen, schliessen:schliessen, zeichnen:zeichnen, offen:function(){ return SB.offen ? SB.id : null; }};
  return {vorbereitung:vorbereitung, jetztHtml:jetztHtml, steckbriefZeichnen:zeichnen};
});
