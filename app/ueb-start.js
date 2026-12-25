// Übersicht, Baustein „start“: Startseite am Rechner und am Handy (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'start-1':
    '/* Start */\n'+
    '.inhalt{padding:20px 24px 40px}\n'+
    '.gruss{font-size:1.9rem;font-weight:800;margin:4px 0 14px}\n'+
    '.nur-hier{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--raum-3);margin:0 0 18px}\n'+
    '.nur-hier span{flex:1 1 240px;min-width:0;color:var(--leise)} .nur-hier b{display:block;color:var(--text)}\n'+
    '.handy .nur-hier{margin:0}\n'+
    'h2.abschnitt{font-size:1.45rem;margin:30px 0 14px}',
  'start-2':
    '/* Produkt der Saison vorn (UNICORN-146): kommt aus themen/index.json „saison“, ohne Eintrag keine Kachel */\n'+
    '.saison{display:flex;gap:14px;align-items:center;text-decoration:none;color:var(--text);background:var(--karte);border:1px solid var(--linie);border-radius:14px;padding:12px;margin:0 0 20px;min-width:0}\n'+
    '.saison:hover{background:var(--hover)}\n'+
    '.saison img{width:84px;height:112px;object-fit:cover;object-position:50% 30%;border-radius:10px;flex:0 0 84px;display:block}\n'+
    '.saison .s-text{min-width:0;flex:1}\n'+
    '.saison .on-stand{margin:-6px 0 10px}\n'+
    '.saison b{display:block;font-size:1.15rem}\n'+
    '.saison .s-zeile{display:block;color:var(--leise);font-size:.95rem;margin:2px 0 8px}\n'+
    '.saison .s-stand{display:block;color:var(--text);font-weight:600;font-size:.95rem;margin:-4px 0 10px}\n'+
    '.saison .s-unten{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n'+
    '.saison .s-knopf{background:var(--akzent);color:var(--auf-akzent);border-radius:999px;padding:7px 16px;font-weight:600;font-size:.92rem}\n'+
    '.saison small{color:var(--leise);font-size:.8rem}',
  'start-3':
    '/* Handy-Start: eigene Party zuerst, dann das spielbare Abenteuer groß */\n'+
    '.handy{display:none}\n'+
    '@media (max-width:640px){\n'+
    '  .inhalt:not(.sucht) .handy{display:flex;flex-direction:column;gap:18px}\n'+
    '  .inhalt:not(.sucht) .desk{display:none}\n'+
    '}\n'+
    '.meine{background:radial-gradient(130% 90% at 50% 0,color-mix(in srgb,var(--akzent) 28%,transparent),transparent 70%),linear-gradient(130deg,var(--schein,#2B2147),var(--schein-tief,#1F1929));border-radius:22px;padding:14px 16px 16px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--akzent) 22%,transparent)}\n'+
    '.meine:not([data-welt="einhorn"]){--leise:color-mix(in srgb,var(--text) 80%,var(--rand))}   /* Nebentext bleibt auf dem farbigen Schein lesbar (C2) */\n'+
    '.m-oben{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}\n'+
    '.m-oben h2{margin:0;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--leise)}\n'+
    '.m-status{background:color-mix(in srgb,var(--akzent) 20%,transparent);color:var(--text);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800;white-space:nowrap}\n'+
    '.m-status.gut{background:var(--gut);color:var(--auf-gut)}\n'+
    '.m-kopf{display:flex;gap:14px;align-items:center;text-decoration:none;color:inherit}',
  'start-4':
    '.weitermachen>h2,.noch-mehr>h2{font-size:1.15rem;margin:0 0 12px}',
  'start-5':
    '.neu{display:flex;align-items:center;gap:12px;background:var(--karte);border:1px solid var(--linie);border-radius:var(--ecke-karte);padding:10px 12px 10px 10px;margin:0 0 10px}\n'+
    '.noch-mehr .neu>a.neu-text{flex:1 1 auto;display:flex;align-items:center;gap:12px;min-width:0;min-height:44px;text-decoration:none;color:inherit}\n'+
    '.noch-mehr .neu img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:0 0 auto;filter:none}\n'+
    '.neu b{display:block;font-size:1rem}\n'+
    '.noch-mehr .neu b{white-space:normal;overflow:visible;line-height:1.25;overflow-wrap:break-word}   /* ganzer Name, zweizeilig (UNICORN-380) */\n'+
    '.neu-text>span>span{display:block;color:var(--leise);font-size:.85rem;line-height:1.3}\n'+
    '.noch-mehr .neu .knopf{flex:0 0 auto}\n'+
    '.desk .weitermachen{margin:0 0 18px}\n'+
    '.g-zeile{display:flex;align-items:center;gap:12px;min-height:44px;padding:8px 10px;margin:0 0 8px;border-radius:14px;background:var(--karte);border:1px solid var(--linie);color:inherit;text-decoration:none}\n'+
    '.g-zeile .m-bogen{width:56px;height:31px;flex:none;margin:0;color:var(--leise)}\n'+
    '.g-zeile b{display:block;color:var(--text)}.g-zeile span span{display:block;color:var(--leise);font-size:.88rem}\n'+
    '.m-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}\n'+
    '.m-chips span{background:rgba(0,0,0,.28);border-radius:999px;padding:4px 11px;font-size:.84rem;color:var(--text-weich,#D9D2E8);white-space:nowrap}\n'+
    '.m-kopf b{display:block;font-size:1.3rem;line-height:1.15;margin-bottom:3px}\n'+
    '.meine .unter0{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.m-weiter{display:flex;align-items:center;justify-content:center;min-height:52px;font-size:1.05rem;margin-top:14px}\n'+
    '.meine .dran0{margin-top:10px;background:rgba(0,0,0,.25);border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:.92rem;min-height:48px;text-decoration:none;color:inherit}\n'+
    '.meine .dran0 em{font-style:normal;color:var(--leise)}\n'+
    '.meine .dran0 svg{width:20px;height:20px;color:var(--akzent);flex:0 0 auto}\n'+
    '.kompakt{display:flex;align-items:center;gap:10px;background:var(--karte);border-radius:16px;padding:10px 12px 10px 10px}\n'+
    '.reihe-bald .kompakt a{flex:1;display:flex;align-items:center;gap:12px;min-width:0;text-decoration:none;color:inherit}\n'+
    '.reihe-bald .kompakt img{width:72px;height:72px;border-radius:12px;filter:none;flex:0 0 auto}\n'+
    '.reihe-bald .kompakt b{display:block;font-size:1.02rem;margin:0;white-space:normal;color:var(--text)}\n'+
    '.reihe-bald .kompakt span span{display:block;color:var(--leise);font-size:.84rem;line-height:1.3}\n'+
    '.kompakt .probeknopf{border-color:var(--leise);color:var(--text)}\n'+
    '.bald-unter{margin:-6px 0 12px;color:var(--leise);font-size:.9rem}\n'+
    '.meinung-karte{margin:26px 0 6px;padding:18px 16px;border-radius:20px;background:var(--karte);text-align:center}\n'+
    '.meinung-karte b{display:block;font-size:1.1rem}\n'+
    '.meinung-karte span{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.mk-sterne{display:flex;justify-content:center;gap:2px;margin:8px 0 6px}\n'+
    '.mk-sterne button{width:52px;height:52px;padding:5px;border:0;background:none;color:color-mix(in srgb,var(--leise) 35%,var(--karte));border-radius:14px;cursor:pointer;transition:transform var(--dauer-kurz),color var(--dauer-kurz)}\n'+
    '.mk-sterne button.an{color:#FFD166}\n'+
    '.mk-sterne button:hover,.mk-sterne button:focus-visible{color:#FFE3A1}\n'+
    '.mk-sterne button:active{transform:scale(1.15)}\n'+
    '.mk-sterne svg{display:block;width:100%;height:100%}\n'+
    '.desk .meinung-karte{max-width:420px}\n'+
    '.buehne{border-radius:18px;overflow:hidden;background:linear-gradient(180deg,var(--farbe,#7C5BD6),#2A2140)}\n'+
    '.buehne .b-oben{display:flex;gap:14px;align-items:center;padding:14px 14px 0}\n'+
    '.buehne .b-oben > a{flex:0 0 auto}\n'+
    '.buehne .b-oben img{width:112px;height:112px;border-radius:14px;object-fit:cover;display:block}\n'+
    '.buehne .b-text{min-width:0}\n'+
    '.buehne .b-unten{padding:12px 14px 14px}\n'+
    '.start-k{font-size:1.15rem;margin:4px 0 -8px}.start-k span{color:var(--leise);font-size:.85rem;font-weight:400;margin-left:6px}\n'+
    '.buehne .frei{background:var(--gut);color:var(--auf-gut);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800}\n'+
    '.buehne .frei.vorerst{background:transparent;color:var(--text);box-shadow:inset 0 0 0 1.5px var(--gut)}\n'+
    '.buehne h1{font-size:1.35rem;line-height:1.1;margin:6px 0 4px}\n'+
    '.buehne p{margin:0;color:#E2DAF2;font-size:.92rem;line-height:1.35}\n'+
    '.buehne .knoepfe{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n'+
    '.buehne .voll{min-height:48px;display:inline-flex;align-items:center}\n'+
    '.probeknopf{width:48px;height:48px;border-radius:50%;border:1.5px solid #E2DAF2;background:none;display:grid;place-items:center;flex:0 0 auto}\n'+
    '.probeknopf svg{width:20px;height:20px}',
  'start-6':
    '.buehne .klein0{color:#E2DAF2;font-size:.85rem}\n'+
    '.reihe-bald h2{font-size:1.15rem;margin:6px 0 12px}\n'+
    '.reihe-bald .band{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x mandatory}\n'+
    '.reihe-bald a{flex:0 0 130px;text-decoration:none;scroll-snap-align:start}\n'+
    '.reihe-bald img{width:130px;height:130px;border-radius:10px;display:block;filter:saturate(.6) brightness(.75)}\n'+
    '.reihe-bald b{display:block;font-size:.9rem;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.reihe-bald span{color:var(--leise);font-size:.8rem}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], BOGENFARBEN=U.BOGENFARBEN, PLAY=U.PLAY, begonnen=U.begonnen, esc=U.esc, fahrplan=U.fahrplan, fahrplanStellen=U.fahrplanStellen, figurReihe=U.figurReihe, figuren=U.figuren, geschafft=U.geschafft, hatTour=U.hatTour, jetztHtml=U.jetztHtml, kachel=U.kachel, leerHtml=U.leerHtml, lies=U.lies, miniBogen=U.miniBogen, mitFahrplan=U.mitFahrplan, onStand=U.onStand, party=U.party, partyName=U.partyName, passt=U.passt, preisKlasse=U.preisKlasse, probeName=U.probeName, produktHtml=U.produktHtml, sichtbar=U.sichtbar, stand=U.stand, standVon=U.standVon, thema=U.thema, verfuegbar=U.verfuegbar, weitermachenHtml=U.weitermachenHtml, zeigen=U.zeigen, ziel=U.ziel;
  function saisonKarte(){ var x=U.SAISON, tw=x && x.welt && thema(x.welt); return mitFahrplan(saisonHtml(), tw && verfuegbar(tw) ? tw : null); }
  // Noch nicht begonnen: eine Zeile je Abenteuer (Bild, Titel, eine Zeile, ein Knopf). Geschaffte stehen nur unter „Geschafft“.
  function neuZeile(t){
    var knopf=t.ziel ? 'Ansehen' : 'Party planen', wohin=(U.SAISON && U.SAISON.welt===t.id && U.SAISON.ziel) || t.ziel || 'planer.html?thema='+t.id;   // in der Saison auf die Landingpage wie die Saison-Kachel
    return '<div class="neu" data-welt="'+t.id+'"><a class="neu-text" href="#/abenteuer/'+t.id+'"><img src="'+t.cover+'" alt="" loading="lazy"><span style="min-width:0"><b>'+esc(t.titel)+'</b>'+
      '<span>'+esc(t.alter)+(t.preis?' · '+esc(t.preis):'')+'</span>'+onStand(t)+'</span></a>'+
      '<a class="knopf klein" data-welt="'+t.id+'" href="'+esc(wohin)+'" aria-label="'+esc(t.titel)+': '+knopf+'">'+knopf+'</a></div>';
  }
  function nochMehrHtml(wm){
    var l=U.THEMEN.filter(function(t){ return verfuegbar(t) && wm.indexOf(t)<0 && !geschafft(t); }); if(!l.length) return '';
    return '<section class="reihe-bald noch-mehr" aria-label="Abenteuer"><h2>'+(wm.length?'Noch mehr Abenteuer':'Jetzt spielbar')+'</h2>'+l.map(neuZeile).join('')+'</section>';
  }
  // Das Abenteuer der Saison-Kachel steht nicht noch einmal im Katalog, solange die Saison läuft (UNICORN-183, COO 25.11.).
  // Beim Suchen ist die Saison-Kachel weg, dann steht es wieder in der Liste.
  function inSaison(t){ return !!(U.SAISON && !U.suche && U.SAISON.welt===t.id); }
  function saisonHtml(){
    var x=U.SAISON; if(!x || U.suche) return '';
    var tw=x.welt && thema(x.welt), st=tw && verfuegbar(tw) ? stand(tw) : '';   // Stand aus der Katalog-Kachel wandert hierher
    // Schon begonnen (Stand mit Schritt > 0)? Dann direkt auf die eigene Seite statt in die Werbung (UNICORN-204)
    var ziel=x.ziel; if(x.zielMitStand && x.stand && !(tw && geschafft(tw))){ try{ var w=JSON.parse(localStorage.getItem(x.stand)); if(w && +w.schritt>0) ziel=x.zielMitStand; }catch(e){} }
    var drin=ziel!==x.ziel;   // schon begonnen: Knopf „Weiter“ statt „Ansehen“
    return '<a class="saison"'+(x.welt?' data-welt="'+esc(x.welt)+'"':'')+' href="'+esc(ziel)+'">'+(x.bild?'<img src="'+esc(x.bild)+'" alt="">':'')+
      '<span class="s-text"><b>'+esc(x.titel)+'</b><span class="s-zeile">'+esc(x.zeile||'')+'</span>'+
      (st?'<span class="s-stand">'+esc(st)+'</span>':'')+(tw && verfuegbar(tw) ? onStand(tw) : '')+
      '<span class="s-unten"><span class="s-knopf">'+esc(drin?'Weiter':(x.knopf||'Ansehen'))+'</span>'+(x.klein?'<small>'+esc(x.klein)+'</small>':'')+'</span></span></a>';
  }
  function startZeigen(){
    var h=new Date().getHours(), gruss=h<11?'Guten Morgen':h<18?'Hallo':'Guten Abend';
    var wm=U.suche ? [] : begonnen();   // „Weitermachen“ oben, auch am Rechner (UNICORN-347); diese stehen nicht noch einmal darunter
    var spielbar=U.THEMEN.filter(function(t){ return verfuegbar(t) && hatTour(t) && sichtbar(t) && !inSaison(t) && wm.indexOf(t)<0; });   // je Schatzsuche eine Karte mit Fahrplan (UNICORN-287)
    var l=U.THEMEN.filter(passt).filter(function(t){ return !inSaison(t); }), da=l.filter(verfuegbar), bald=l.filter(function(t){ return !verfuegbar(t); });
    var chips=[['alle','Alle'],['draussen','Draußen'],['drinnen','Drinnen'],['3-6','3–6 Jahre'],['6-10','6–10 Jahre']];
    $('haupt').innerHTML='<div class="inhalt'+(U.suche?' sucht':'')+'">'+handyHtml()+'<div class="desk">'+
      '<p class="gruss">'+gruss+'</p>'+geraetHinweis()+weitermachenHtml(wm)+(U.SAISON && wm.indexOf(thema(U.SAISON.welt))>=0 ? '' : saisonKarte())+
      (!U.suche ? spielbar.map(produktHtml).join('')+geschafftHtml() : '')+
      (l.length?'<h2 class="abschnitt">Alle Abenteuer</h2>':'')+
      '<div class="chips" style="margin:0 0 18px">'+chips.map(function(c){ return '<button class="chip" data-f="'+c[0]+'" aria-pressed="'+(U.filter===c[0])+'">'+c[1]+'</button>'; }).join('')+'</div>'+
      (l.length?'<div class="kacheln">'+da.concat(bald).map(kachel).join('')+'</div>':'')+
      (!l.length?leerHtml('suche-weg', 'Nichts gefunden', U.suche ? 'Zu „'+$('suche').value.trim()+'“ gibt es noch kein Abenteuer.' : 'Zu diesem Filter gibt es noch kein Abenteuer.', 'Alle Abenteuer zeigen'):'')+
      (!U.suche && U.filter==='alle'?'<h2 class="abschnitt">Charaktere</h2>'+figurReihe(figuren()):'')+
      '<div class="mobil-jetzt" style="margin-top:30px">'+jetztHtml()+'</div>'+
      (!U.suche?meinungKarte():'')+
    '</div></div>';
    fahrplanStellen();
  }
  // Abgemeldet, aber Eigenes auf dem Gerät (UNICORN-296): sagen, wo es liegt, und das Sichern anbieten.
  function geraetHinweis(){
    if(!window.Konto || !Konto.nurHier || !Konto.nurHier()) return '';
    return '<div class="hinweis nur-hier" role="note"><span><b>Nur auf diesem Gerät</b> Ihr seid nicht angemeldet. Was ihr hier seht, liegt nur in diesem Browser.</span>'+
      '<button type="button" class="knopf klein leer" data-nur-hier>Anmelden und sichern</button></div>';
  }
  function handyHtml(){
    var h=geraetHinweis(), wm=begonnen(), gl=U.THEMEN.filter(function(x){ return verfuegbar(x) && geschafft(x); });
    // Begonnen oder geschafft (UNICORN-347, Muster HPM-14): oben „Weitermachen“, dann was noch nicht gespielt ist, dann „Geschafft“.
    if(wm.length || gl.length) return '<div class="handy">'+h+weitermachenHtml(wm, true)+nochMehrHtml(wm)+geschafftHtml()+baldUndFiguren()+'</div>';
    // Nichts begonnen, nichts geschafft: Startseite wie bisher (Zustand „leer“)
    h+=saisonKarte();   // ganz vorn
    var t=U.THEMEN.filter(verfuegbar).filter(hatTour)[0];
    if(t){
      // kompakt (UNICORN-128): nimmt nicht mehr den ganzen Bildschirm ein; „Jetzt spielbar · 1 Abenteuer“ und „Bald“ direkt darunter zeigen, dass es das eine ist
      var anzahl=U.THEMEN.filter(verfuegbar).filter(function(x){ return !inSaison(x); }).length;   // Saison-Abenteuer steht oben in der Saison-Kachel, zählt hier nicht (UNICORN-214)
      h+='<h2 class="start-k">Jetzt spielbar'+(anzahl>1?' <span>'+anzahl+' Abenteuer</span>':'')+'</h2>'+
        '<section class="buehne" data-welt="'+t.id+'" style="--farbe:'+esc(t.farbe||'#7C5BD6')+'"><div class="b-oben"><a href="#/abenteuer/'+t.id+'" aria-label="'+esc(t.titel)+': mehr erfahren"><img src="'+t.cover+'" alt=""></a><div class="b-text">'+
        (t.preis?'<span class="frei'+(preisKlasse(t)===' vorerst'?' vorerst':'')+'">'+esc(t.preis)+'</span>':'')+'<h1>'+esc(t.titel)+'</h1><p>'+esc(t.untertitel)+'. '+esc(t.alter)+', '+(t.orte.indexOf('draussen')>=0?'ab eurer Haustür.':'in der Wohnung.')+'</p></div></div>'+
        '<div class="b-unten"><div class="knoepfe"><a class="voll" href="'+ziel(t.id)+'">Party planen</a>'+
        (t.trailer||t.hoerprobe?'<button type="button" class="probeknopf" data-probe="'+t.id+'" aria-label="'+probeName(t)+'">'+PLAY+'</button><span class="klein0">'+(t.trailer?'Trailer, '+(t.trailerSek||40):'Hörprobe, '+(t.hoerprobeSek||21))+' Sek.</span>':'')+'</div></div></section>'+
        '<div class="fp-karte solo">'+fahrplan(t)+'</div>';
    }
    // Weitere spielbare Abenteuer (Wichtel, UNICORN-183) kompakt darunter, mit Stand; ein Tipp führt hinein.
    var weitere=U.THEMEN.filter(function(x){ return verfuegbar(x) && x!==t && !inSaison(x); });
    if(weitere.length) h+='<section class="reihe-bald" aria-label="Weitere Abenteuer"><h2>Auch spielbar</h2>'+weitere.map(function(x){ var st=stand(x);
      return '<div class="kompakt" data-welt="'+x.id+'" style="margin-bottom:10px"><a href="'+esc(x.ziel||'#/abenteuer/'+x.id)+'"><img src="'+x.cover+'" alt=""><span style="min-width:0"><b>'+esc(x.titel)+'</b><span>'+esc(x.untertitel)+'</span><span class="'+(st?'stand':'')+'">'+esc(st||(x.alter+' · '+(x.preis||'')))+'</span>'+onStand(x)+'</span></a></div>'; }).join('')+'</section>';
    h+=geschafftHtml();
    return '<div class="handy">'+h+baldUndFiguren()+'</div>';   // „Bald“ immer direkt unter dem spielbaren Abenteuer (UNICORN-128)
  }
  function baldUndFiguren(){
    var bald=U.THEMEN.filter(function(x){ return !verfuegbar(x); });
    var baldHtml=bald.length ? '<section class="reihe-bald"><h2>Bald auf Schatzweg</h2><p class="bald-unter">'+bald.length+' weitere Abenteuer sind in Arbeit. Tippt drauf und schaut, was kommt.</p><div class="band">'+bald.map(function(x){
      return '<a href="#/abenteuer/'+x.id+'"><img src="'+x.cover+'" alt="" loading="lazy"><b>'+esc(x.titel)+'</b><span>'+esc(x.alter)+'</span></a>';
    }).join('')+'</div></section>' : '';
    return baldHtml+'<section class="reihe-bald"><h2>Charaktere</h2>'+figurReihe(figuren())+'</section>'+meinungKarte();
  }
  // „Geschafft“ (UNICORN-353, HPM-2 G3): je geschafftem Abenteuer eine Zeile unter den Abenteuern, Zeichen ganz gefüllt,
  // ein Tipp öffnet die Eltern-Seite. Kein Hauptknopf, kein Fahrplan.
  function geschafftHtml(){
    var l=U.THEMEN.filter(function(t){ return verfuegbar(t) && geschafft(t); }); if(!l.length) return '';
    return '<section class="reihe-bald geschafft" aria-label="Geschafft"><h2>Geschafft</h2>'+l.map(function(t){
      var st=standVon(t), pa=t.id==='wichtel' ? null : party(t.id), zeichen;
      if(pa) zeichen=miniBogen(st.aufgaben, t.id);
      else { zeichen='<svg class="m-bogen" viewBox="0 0 160 88" aria-hidden="true"><path d="M8 20Q80 70 152 20" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/>';
        for(var i=0;i<st.von;i++){ var x=16+i*(128/Math.max(1,st.von-1)), y=20+25*(1-Math.pow((x-80)/72,2)); zeichen+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="11" style="fill:'+BOGENFARBEN[i%6]+'"/>'; }
        zeichen+='</svg>'; }
      return '<a class="g-zeile" data-welt="'+t.id+'" href="'+esc(st.weiter.ziel)+'">'+zeichen+'<span style="min-width:0"><b>'+esc(pa ? partyName(pa) : t.titel)+'</b><span>'+esc(st.text)+'</span></span></a>';
    }).join('')+'</section>';
  }
  // Feedback zur App (UNICORN-30): Tipp auf einen Stern öffnet das Fenster mit dieser Wahl
  var STERN='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  function meinungKarte(){
    if(!window.Konto || !Konto.meinung || !Konto.aktiv()) return '';
    var alt=lies('sj.meinung'), n=alt && alt.sterne || 0, h='';
    for(var i=1;i<=5;i++) h+='<button type="button" data-meinung="'+i+'" class="'+(i<=n?'an':'')+'" aria-label="'+i+(i===1?' Stern':' Sterne')+' geben">'+STERN+'</button>';
    return '<section class="meinung-karte" aria-label="Feedback"><b>'+(alt?'Danke für euer Feedback!':'Wie gefällt euch Schatzweg?')+'</b><div class="mk-sterne">'+h+'</div>'+
      '<span>'+(alt?'Noch ein Wunsch? Tippt auf einen Stern.':'Tippt auf einen Stern und sagt uns, was ihr euch wünscht.')+'</span></section>';
  }
  return {neuZeile:neuZeile, nochMehrHtml:nochMehrHtml, inSaison:inSaison, saisonHtml:saisonHtml, saisonKarte:saisonKarte, startZeigen:startZeigen, geraetHinweis:geraetHinweis, handyHtml:handyHtml, baldUndFiguren:baldUndFiguren, geschafftHtml:geschafftHtml, meinungKarte:meinungKarte, STERN:STERN};
});
