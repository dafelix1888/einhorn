// Bilder des Prüf-Abenteuers (UNICORN-251): nur Platzhalter. Zeigt, was ein neues Thema mindestens liefert.
// PIC[id](farbe) gibt ein SVG zurück (Bild im Spiegel), SPUR[id] ein <g>-Stück. FORTSCHRITT ist freiwillig.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c||'#64748B')+'</svg>'; }; }
var PIC={
  kreis:form('Kreis', function(c){ return '<circle class="main" cx="100" cy="100" r="70" style="fill:'+c+'"/>'; }),
  stern:form('Stern', function(c){ return '<path class="main" style="fill:'+c+'" d="M100 20 L122 78 L184 78 L134 116 L152 178 L100 140 L48 178 L66 116 L16 78 L78 78Z"/>'; })
};
var SPUR={};
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR};
})();
