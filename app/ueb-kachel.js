// Übersicht, Baustein „kachel“: Kachel eines Abenteuers und das Raster („Alle Abenteuer“) (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'kachel-1':
    '.kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:22px 18px}\n'+
    '@media (max-width:520px){ .kacheln{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px} .inhalt{padding:16px} }',
  'kachel-2':
    '.kachel{position:relative;text-decoration:none;display:block;padding:10px;margin:-10px;border-radius:10px;min-width:0}\n'+
    '.kachel:hover{background:var(--karte)}\n'+
    '.kachel .bild{position:relative;aspect-ratio:1;border-radius:8px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.5)}\n'+
    '.kachel img{width:100%;height:100%;display:block}\n'+
    '.kachel.bald img{filter:saturate(.55) brightness(.7)}\n'+
    '.kachel h3{font-size:1.05rem;margin:12px 0 4px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.kachel p{margin:0;color:var(--leise);font-size:.92rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n'+
    '/* Stand je Abenteuer (UNICORN-183): kommt sofort aus dem Gerät, deshalb springt nichts */\n'+
    '.kachel p.stand{color:var(--text);font-weight:600;margin-top:4px}\n'+
    '.kompakt .stand{color:var(--text)!important;font-weight:600}\n'+
    '.marke-oben{position:absolute;bottom:10px;left:10px;background:rgba(0,0,0,.65);backdrop-filter:blur(4px);border-radius:999px;padding:4px 10px;font-size:.78rem;font-weight:700}\n'+
    '.marke-oben.frei{background:var(--gut);color:var(--auf-gut)}\n'+
    '.marke-oben.vorerst{box-shadow:inset 0 0 0 1.5px var(--gut)}   /* „Vorerst kostenlos“: dieselbe Form ohne grüne Füllung (UNICORN-358, HPM-2 B1) */\n'+
    '.spielknopf{position:absolute;right:10px;bottom:10px;width:52px;height:52px;border-radius:50%;background:var(--akzent);color:var(--auf-akzent);border:0;display:grid;place-items:center;box-shadow:0 8px 16px rgba(0,0,0,.4);opacity:0;transform:translateY(8px);transition:all var(--dauer-mittel)}\n'+
    '.kachel:hover .spielknopf,.kachel:focus-visible .spielknopf{opacity:1;transform:none}\n'+
    '@media (hover:none){ .spielknopf{opacity:1;transform:none;width:44px;height:44px} }\n'+
    '.spielknopf svg{width:22px;height:22px}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var PLAY=U.PLAY, esc=U.esc, figuren=U.figuren, onStand=U.onStand, ortText=U.ortText, preisKlasse=U.preisKlasse, stand=U.stand, verfuegbar=U.verfuegbar, ziel=U.ziel;
  // ---------- Startseite ----------
  function passt(t){
    if(U.filter==='draussen' || U.filter==='drinnen'){ if(t.orte.indexOf(U.filter)<0) return false; }
    else if(U.filter!=='alle'){ if(t.altersgruppen.indexOf(U.filter)<0) return false; }
    if(U.suche){ var s=(t.titel+' '+t.untertitel+' '+t.kurz+' '+t.held+' '+(U.TOUR[t.id]?U.TOUR[t.id].figuren.map(function(f){ return f.name; }).join(' '):'')).toLowerCase(); if(s.indexOf(U.suche)<0) return false; }
    return true;
  }
  function kachel(t){
    var frei=verfuegbar(t);
    var st=frei ? stand(t) : '';
    return '<a class="kachel'+(frei?'':' bald')+'" data-welt="'+t.id+'" href="'+(t.ziel && frei ? esc(t.ziel) : '#/abenteuer/'+t.id)+'"><div class="bild"><img src="'+t.cover+'" alt="" loading="lazy">'+
      '<span class="marke-oben'+(frei?preisKlasse(t):'')+'">'+(frei?esc(t.preis||'Verfügbar'):'Bald')+'</span>'+
      (frei?'<button class="spielknopf" data-los="'+t.id+'" aria-label="'+esc(t.titel)+' starten">'+PLAY+'</button>':'')+
      '</div><h3>'+esc(t.titel)+'</h3><p>'+esc(t.alter)+' · '+esc(ortText(t))+'</p>'+(st?'<p class="stand">'+esc(st)+'</p>':'')+(frei?onStand(t):'')+'</a>';
  }
  return {passt:passt, kachel:kachel};
});
