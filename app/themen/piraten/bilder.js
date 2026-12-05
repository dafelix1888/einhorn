// Bilder der Piraten-Schatzsuche (UNICORN-262, Teil 1 von UNICORN-246): einfache gezeichnete Platzhalter.
// Werden in Teil 4 (UNICORN-265) durch die richtigen Bilder ersetzt. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var MEER='#7DD3FC', HOLZ='#A16207', GOLD='#F2B90F', PAPIER='#FDF3D7', TINTE='#334155', KRABBE='#F97316';
var PIC={
  flasche:form('Flaschenpost', function(){ return '<path d="M10 160 Q55 140 100 160 T190 160 V200 H10Z" fill="'+MEER+'"/>'+
    '<g transform="rotate(-25 100 110)"><rect class="main" x="60" y="80" width="90" height="50" rx="22" fill="#A7F3D0" stroke="#047857" stroke-width="4"/>'+
    '<rect x="146" y="94" width="22" height="22" rx="4" fill="'+HOLZ+'"/><rect x="74" y="92" width="52" height="26" rx="4" fill="'+PAPIER+'" stroke="'+HOLZ+'" stroke-width="2"/></g>'; }),
  planke:form('Planke über dem Wasser', function(){ return '<rect y="110" width="200" height="90" fill="'+MEER+'"/>'+
    '<rect class="main" x="20" y="92" width="160" height="22" rx="6" fill="'+HOLZ+'"/>'+
    '<path d="M40 150 l12 -22 l12 22Z M140 170 l12 -22 l12 22Z" fill="#64748B"/>'; }),
  zeichen:form('Drei Zeichen: Anker, Fisch, Krone', function(){ return '<g fill="none" stroke="'+TINTE+'" stroke-width="7" stroke-linecap="round">'+
    '<path d="M45 40 V100 M28 58 H62 M22 84 Q45 112 68 84"/><circle cx="45" cy="32" r="8"/></g>'+
    '<path d="M110 70 Q135 45 160 70 Q135 95 110 70Z M160 70 L178 56 V84Z" fill="#0EA5E9"/>'+
    '<path class="main" d="M60 170 L66 130 L84 150 L100 125 L116 150 L134 130 L140 170Z" fill="'+GOLD+'"/>'; }),
  spuren:form('Seitliche Spuren', function(){ var r=''; for(var i=0;i<5;i++){ var x=30+i*34, y=i%2?120:90; r+='<g fill="'+KRABBE+'"><ellipse cx="'+x+'" cy="'+y+'" rx="7" ry="4"/><ellipse cx="'+x+'" cy="'+(y+14)+'" rx="7" ry="4"/></g>'; } return r+'<path d="M30 160 H170 M160 150 L172 160 L160 170" fill="none" stroke="'+TINTE+'" stroke-width="5" stroke-linecap="round"/>'; }),
  kugel:form('Kanonenkugeln und Eimer', function(){ return '<path class="main" d="M60 110 H140 L130 180 H70Z" fill="#94A3B8" stroke="'+TINTE+'" stroke-width="4"/>'+
    '<circle cx="80" cy="70" r="16" fill="'+TINTE+'"/><circle cx="118" cy="50" r="16" fill="'+TINTE+'"/><circle cx="104" cy="92" r="14" fill="'+TINTE+'"/>'; }),
  krabbe:form('Kniffel, die Krabbe', function(){ return '<ellipse class="main" cx="100" cy="120" rx="52" ry="36" fill="'+KRABBE+'"/>'+
    '<path d="M54 104 Q30 80 40 56 M146 104 Q170 80 160 56" fill="none" stroke="'+KRABBE+'" stroke-width="10" stroke-linecap="round"/>'+
    '<path d="M28 56 L40 40 L52 56Z M148 56 L160 40 L172 56Z" fill="'+KRABBE+'"/>'+
    '<circle cx="84" cy="98" r="9" fill="#fff"/><circle cx="116" cy="98" r="9" fill="#fff"/><circle cx="84" cy="98" r="4" fill="'+TINTE+'"/><circle cx="116" cy="98" r="4" fill="'+TINTE+'"/>'+
    '<path d="M86 128 Q100 138 114 128" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-linecap="round"/>'; }),
  karte:form('Schatzkarte mit X', function(){ return '<path class="main" d="M30 40 L170 34 L164 166 L36 170Z" fill="'+PAPIER+'" stroke="'+HOLZ+'" stroke-width="4"/>'+
    '<path d="M50 140 Q80 100 100 120 T140 80" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-dasharray="8 8"/>'+
    '<path d="M130 62 L152 84 M152 62 L130 84" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>'; }),
  kiste:form('Schatzkiste', function(){ return '<path d="M40 90 Q100 40 160 90Z" fill="'+HOLZ+'"/>'+
    '<rect class="main" x="40" y="90" width="120" height="70" rx="6" fill="'+HOLZ+'" stroke="#713F12" stroke-width="4"/>'+
    '<rect x="92" y="98" width="16" height="22" rx="3" fill="'+GOLD+'"/><circle cx="70" cy="84" r="9" fill="'+GOLD+'"/><circle cx="130" cy="82" r="9" fill="'+GOLD+'"/>'; })
};
var SPUR={};
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR};
})();
