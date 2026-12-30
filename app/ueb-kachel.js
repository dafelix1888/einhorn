// Übersicht, Baustein „kachel“: Kachel eines Abenteuers und das Raster („Alle Abenteuer“) (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
// UNICORN-431: Maus darüber oder mit Tab ausgewählt zeigt die Kachel den Kurztext (`satz` in themen/index.json), „Trailer“
// und das Herz, über dem Bild, damit sich nichts verschiebt. In Ruhe steht unten links „▶ 0:44“ (Länge des Trailers) oder „Bald“,
// darunter „3 bis 6 Jahre, vorerst kostenlos“. Ein Klick öffnet rechts den Steckbrief (app/ueb-spalte.js), „Trailer“ öffnet ihn
// und spielt sofort. Die Kachel bleibt ein Link (href), damit sie ohne Skript und für Suchmaschinen ein Ziel hat.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'kachel-1':
    '.kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:22px 18px}\n'+
    '@media (max-width:520px){ .kacheln{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px} .inhalt{padding:16px} }',
  'kachel-2':
    '.kachel{position:relative;text-decoration:none;display:block;padding:10px;margin:-10px;border-radius:10px;min-width:0}\n'+
    '.kachel:hover,.kachel.gewaehlt{background:var(--karte)}\n'+
    '.kachel .bild{position:relative;aspect-ratio:1;border-radius:8px;overflow:hidden;box-shadow:0 8px 24px var(--schatten-f,rgba(0,0,0,.5))}\n'+
    '.kachel img{width:100%;height:100%;display:block}\n'+
    '.kachel.bald img{filter:saturate(.55) brightness(.7)}\n'+
    '.kachel h3{font-size:1.05rem;line-height:1.25;margin:12px 0 4px;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;hyphens:auto}\n'+
    '.kachel p{margin:0;color:var(--leise);font-size:.92rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n'+
    '/* Stand je Abenteuer (UNICORN-183): kommt sofort aus dem Gerät, deshalb springt nichts */\n'+
    '.kachel p.stand{color:var(--text);font-weight:600;margin-top:4px}\n'+
    '.k-weiter{display:block;width:100%;min-height:44px;margin:0;padding:4px 18px 4px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;position:relative}\n'+
    '.k-weiter::after{content:"";position:absolute;right:4px;top:50%;width:7px;height:7px;margin-top:-5px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg)}\n'+
    '/* In Ruhe (UNICORN-431): unten links „▶ 0:44“ oder „Bald“ */\n'+
    '.k-dauer{position:absolute;bottom:10px;left:10px;display:inline-flex;align-items:center;gap:6px;background:rgba(0,0,0,.65);backdrop-filter:blur(4px);color:#fff;border:0;border-radius:999px;padding:4px 10px;font:700 .78rem/1.2 var(--schrift);transition:opacity var(--dauer-mittel)}\n'+
    'button.k-dauer{cursor:pointer}\n'+
    '.k-dauer svg{width:12px;height:12px}\n'+
    '/* Maus darüber oder Tab: Kurztext, „Trailer“, Herz. Liegt über dem Bild, nichts verschiebt sich. */\n'+
    '.k-mehr{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;gap:10px;padding:12px;background:linear-gradient(to top,rgba(0,0,0,.88) 0,rgba(0,0,0,.7) 55%,rgba(0,0,0,0) 100%);color:#fff;opacity:0;pointer-events:none;transition:opacity var(--dauer-mittel)}\n'+
    '.k-mehr .k-satz{color:#fff;font-size:.9rem;line-height:1.35;-webkit-line-clamp:4}\n'+
    '.k-knoepfe{display:flex;gap:8px;align-items:center}\n'+
    '.k-trailer{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:999px;border:0;background:var(--akzent);color:var(--auf-akzent);font:700 .92rem/1 var(--schrift);cursor:pointer}\n'+
    '.k-trailer svg{width:14px;height:14px}\n'+
    '.k-herz{display:grid;place-items:center;width:44px;height:44px;border-radius:999px;border:0;background:rgba(255,255,255,.18);color:#fff;cursor:pointer;margin-left:auto}\n'+
    '.k-herz svg{width:22px;height:22px}\n'+
    '.k-herz[aria-pressed="true"] svg{fill:currentColor}\n'+
    '/* Begonnen: Papierkorb oben rechts im Bild (UNICORN-491), immer zu sehen, auch über dem Kurztext */\n'+
    '.kachel .bild .wm-weg{position:absolute;top:8px;right:8px;z-index:2;width:44px;height:44px;min-width:44px;min-height:44px;border:0;background:rgba(0,0,0,.65);color:#fff}\n'+
    '.kachel .bild .wm-weg:hover{background:rgba(0,0,0,.85);color:#fff}\n'+
    '@media (hover:hover){ .kachel:hover .k-mehr,.kachel:focus-visible .k-mehr,.kachel:focus-within .k-mehr{opacity:1;pointer-events:auto} .kachel:hover .k-dauer,.kachel:focus-visible .k-dauer,.kachel:focus-within .k-dauer{opacity:0} }\n'+
    '/* Handy ohne Maus: „▶ 0:44“ ist der Knopf für den Trailer, mindestens 44 px */\n'+
    '@media (hover:none){ .k-mehr{display:none} button.k-dauer{min-height:44px;min-width:44px;padding:0 14px;bottom:6px;left:6px;font-size:.88rem} }\n'+
    '@media (prefers-reduced-motion:reduce){ .k-mehr,.k-dauer{transition:none} }'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var PLAY=U.PLAY, esc=U.esc, merkliste=U.merkliste, onStand=U.onStand, stand=U.stand, verfuegbar=U.verfuegbar;
  var HERZ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.2 1.7-2 3.2-3.2 5.3-3.2 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>';
  // „0:44“ aus trailerSek in index.json
  function laenge(t){ var s=Math.round(+t.trailerSek||0); return s>0 ? Math.floor(s/60)+':'+('0'+(s%60)).slice(-2) : ''; }
  // Preis-Wort aus index.json mitten im Satz klein (HPM-2 B1): „3 bis 6 Jahre, vorerst kostenlos“
  function imSatz(p){ p=String(p||''); return p.charAt(0).toLowerCase()+p.slice(1); }
  function gemerkt(id){ return merkliste().indexOf(id)>=0; }
  function herz(t){ var an=gemerkt(t.id); return '<button type="button" class="k-herz" data-merken="'+t.id+'" aria-pressed="'+an+'" aria-label="'+(an?'Gemerkt: ':'Merken: ')+esc(t.titel)+'">'+HERZ+'</button>'; }
  // ---------- Startseite ----------
  function passt(t){
    if(U.filter==='draussen' || U.filter==='drinnen'){ if(t.orte.indexOf(U.filter)<0) return false; }
    else if(U.filter!=='alle'){ if(t.altersgruppen.indexOf(U.filter)<0) return false; }
    if(U.suche){ var s=(t.titel+' '+t.untertitel+' '+t.kurz+' '+t.held+' '+(t.suchworte||'')+' '+(U.TOUR[t.id]?U.TOUR[t.id].figuren.map(function(f){ return f.name; }).join(' '):'')).toLowerCase(); if(!U.suche.split(/\s+/).every(function(w){ return s.indexOf(w)>=0; })) return false; }   // jedes Wort zählt, auch verwandte aus „suchworte“ in index.json (UNICORN-540)
    return true;
  }
  // Begonnenes geht aus der Liste mit einem Tipp weiter (UNICORN-546, HPM-2 A9 Punkt 1): Die Stand-Zeile ist der Knopf zur letzten Stelle,
  // die übrige Kachel öffnet wie immer den Steckbrief. Geschafft oder nicht begonnen: keine Stelle, nur Text.
  function weiter(t){
    var s=U.standVon ? U.standVon(t) : null; if(s) return s.stufe!=='geschafft' && s.weiter ? s.weiter.ziel : '';
    var p=U.party && !U.party(t.id) && U.planOffen ? U.planOffen(t.id) : null; return p ? Stand.route(p, t.id).ziel : '';
  }
  function kachel(t){
    var frei=verfuegbar(t), st=frei ? stand(t) : '', l=frei && t.trailer ? laenge(t) : '', w=st ? weiter(t) : '';
    var ruhe=!frei ? '<span class="k-dauer bald">Bald</span>' :
      t.trailer ? '<button type="button" class="k-dauer" data-k-trailer="'+t.id+'" tabindex="-1" aria-label="Trailer ansehen: '+esc(t.titel)+(l?', '+l:'')+'">'+PLAY+(l?'<span>'+l+'</span>':'')+'</button>' : '';
    var mehr='<div class="k-mehr">'+(t.satz?'<p class="k-satz">'+esc(t.satz)+'</p>':'')+'<div class="k-knoepfe">'+
      (frei && t.trailer ? '<button type="button" class="k-trailer" data-k-trailer="'+t.id+'">'+PLAY+'<span>Trailer</span></button>' : '')+herz(t)+'</div></div>';
    var zeile=esc(t.alter)+(frei && t.preis ? ', '+esc(imSatz(t.preis)) : '');
    return '<a class="kachel'+(frei?'':' bald')+'" data-welt="'+t.id+'" data-kachel="'+t.id+'" href="'+(t.ziel && frei ? esc(t.ziel) : '#/abenteuer/'+t.id)+'" aria-haspopup="dialog"><div class="bild"><img src="'+t.cover+'" alt="" loading="lazy">'+ruhe+mehr+(st && U.papierkorb ? U.papierkorb(t) : '')+
      '</div><h3>'+esc(t.titel)+'</h3><p>'+zeile+'</p>'+(st ? '<p class="stand">'+(w ? '<button type="button" class="k-weiter" data-k-weiter="'+esc(w)+'">'+esc(st)+'</button>' : esc(st))+'</p>' : '')+(frei?onStand(t):'')+'</a>';
  }
  // Wahl nach Alter nur, wenn die spielbaren Schatzsuchen sich darin unterscheiden (UNICORN-538, UNICORN-540: heute alle für 3 bis 6 Jahre, also keine).
  // Wichtel zählt nicht mit, Angekündigtes auch nicht: Ein Filter, der nur „Bald“ zeigt, hilft niemandem.
  function altersWahl(){
    var da=U.THEMEN.filter(function(t){ return t.art!=='geschichten' && verfuegbar(t); }), l=['3-6','6-10'].filter(function(g){ return da.some(function(t){ return t.altersgruppen.indexOf(g)>=0; }); });
    return l.length>1 ? l : [];
  }
  // Filter über den Kacheln: [Wert, Wort]
  function filterWahl(){ return [['alle','Alle'],['draussen','Draußen'],['drinnen','Drinnen']].concat(altersWahl().map(function(g){ return [g, g.replace('-','–')+' Jahre']; })); }
  return {passt:passt, altersWahl:altersWahl, filterWahl:filterWahl, kachel:kachel, trailerLaenge:laenge, HERZ:HERZ};
});
