// Bilder der Piraten-Schatzsuche (UNICORN-262, Teil 1 von UNICORN-246): einfache gezeichnete Platzhalter.
// Werden in Teil 4 (UNICORN-265) durch die richtigen Bilder ersetzt. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var MEER='#7DD3FC', HOLZ='#A16207', GOLD='#F2B90F', PAPIER='#FDF3D7', TINTE='#334155', KRABBE='#F97316';
var SCHILD='<rect x="30" y="36" width="140" height="128" rx="12" fill="'+PAPIER+'" stroke="'+HOLZ+'" stroke-width="6"/>';   // Holzschild für die Zeichen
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
    '<rect x="92" y="98" width="16" height="22" rx="3" fill="'+GOLD+'"/><circle cx="70" cy="84" r="9" fill="'+GOLD+'"/><circle cx="130" cy="82" r="9" fill="'+GOLD+'"/>'; }),
  // Schatzkiste zum Auftippen am Schluss der Fassung „digital“ (UNICORN-288, Baustein „bunt“ aus UNICORN-274):
  // n von m Tipps sind getan. Mit jedem Tipp geht der Deckel weiter auf und ein Goldtaler springt heraus.
  truhe:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var T=[[122,66],[150,54],[98,46],[134,34],[166,82],[108,24],[156,22]], o='', k, w=Math.round(60*n/m);
    for(k=0;k<n;k++){ var t=T[k%T.length]; o+='<g class="truhe-taler"><circle cx="'+t[0]+'" cy="'+t[1]+'" r="10" fill="'+GOLD+'" stroke="'+HOLZ+'" stroke-width="3"/><circle cx="'+t[0]+'" cy="'+t[1]+'" r="4" fill="none" stroke="'+HOLZ+'" stroke-width="2"/></g>'; }
    return '<svg class="pic truhe'+(n>=m ? ' offen' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Schatzkiste, '+(n>=m ? 'offen' : n+' von '+m+' Mal getippt')+'">'+
      '<path d="M4 178 Q100 150 196 178 V192 H4Z" fill="#E7C98A"/>'+
      (n>0 ? '<ellipse cx="100" cy="94" rx="54" ry="'+(4+Math.round(10*n/m))+'" fill="'+GOLD+'"/>' : '')+
      '<g class="truhe-deckel" transform="rotate(-'+w+' 42 94)"><path d="M40 94 Q100 42 160 94Z" fill="'+HOLZ+'" stroke="#713F12" stroke-width="4" stroke-linejoin="round"/><path d="M100 68 V94" stroke="'+GOLD+'" stroke-width="8"/></g>'+
      '<rect class="main" x="40" y="94" width="120" height="72" rx="6" fill="'+HOLZ+'" stroke="#713F12" stroke-width="4"/>'+
      '<path d="M66 96 V164 M134 96 V164" stroke="#713F12" stroke-width="4"/><rect x="90" y="100" width="20" height="26" rx="4" fill="'+GOLD+'" stroke="#713F12" stroke-width="3"/>'+o+'</svg>'; },
  // Station 3, „Zeichen im Nebel“ (UNICORN-264): je ein Schild wie in den Druckvorlagen
  anker:form('Zeichen Anker', function(){ return SCHILD+'<g fill="none" stroke="'+TINTE+'" stroke-width="9" stroke-linecap="round">'+
    '<path d="M100 66 V146 M76 88 H124 M66 120 Q100 162 134 120"/><circle cx="100" cy="56" r="11"/></g>'; }),
  fisch:form('Zeichen Fisch', function(){ return SCHILD+'<path class="main" d="M56 106 Q96 62 136 106 Q96 150 56 106Z" fill="#0EA5E9"/>'+
    '<path d="M134 106 L160 84 V128Z" fill="#0EA5E9"/><circle cx="80" cy="100" r="5" fill="'+TINTE+'"/>'; }),
  krone:form('Zeichen Krone', function(){ return SCHILD+'<path class="main" d="M56 140 L64 80 L84 108 L100 70 L116 108 L136 80 L144 140Z" fill="'+GOLD+'" stroke="#A16207" stroke-width="4" stroke-linejoin="round"/>'+
    '<circle cx="64" cy="76" r="6" fill="'+GOLD+'"/><circle cx="100" cy="66" r="6" fill="'+GOLD+'"/><circle cx="136" cy="76" r="6" fill="'+GOLD+'"/>'; }),
  // Station 4, „Wer war das?“ (UNICORN-264): drei Verdächtige und „keiner“
  moewe:form('Möwe Mampf', function(){ return '<path d="M30 96 Q62 62 100 92 Q138 62 170 96 Q138 82 100 110 Q62 82 30 96Z" fill="#fff" stroke="#64748B" stroke-width="4" stroke-linejoin="round"/>'+
    '<ellipse class="main" cx="100" cy="116" rx="26" ry="20" fill="#fff" stroke="#64748B" stroke-width="4"/>'+
    '<path d="M118 116 L140 122 L118 126Z" fill="'+GOLD+'"/><circle cx="110" cy="110" r="4" fill="'+TINTE+'"/>'+
    '<path d="M60 160 h10 v28 h-10Z M74 156 h10 v32 h-10Z" fill="#FDE047" stroke="#CA8A04" stroke-width="2"/>'; }),
  papagei:form('Papagei Plapper', function(){ return '<path d="M90 150 Q70 186 82 196 Q96 176 104 152Z" fill="#2563EB"/>'+
    '<ellipse class="main" cx="100" cy="112" rx="34" ry="46" fill="#16A34A"/>'+
    '<circle cx="104" cy="72" r="28" fill="#DC2626"/><circle cx="112" cy="66" r="6" fill="#fff"/><circle cx="113" cy="66" r="3" fill="'+TINTE+'"/>'+
    '<path d="M124 74 Q146 80 132 98 Q126 86 120 84Z" fill="'+GOLD+'"/>'+
    '<path d="M146 50 q10 -8 20 0 M150 38 q14 -10 28 0" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-linecap="round"/>'; }),
  flossi:form('Fisch Flossi', function(){ return '<path d="M10 150 Q55 132 100 150 T190 150 V200 H10Z" fill="'+MEER+'"/>'+
    '<path class="main" d="M48 100 Q100 50 148 100 Q100 150 48 100Z" fill="#FB923C"/>'+
    '<path d="M146 100 L180 74 V126Z" fill="#FB923C"/><circle cx="76" cy="92" r="9" fill="#fff"/><circle cx="74" cy="92" r="4" fill="'+TINTE+'"/>'+
    '<path d="M60 112 Q70 118 80 112" fill="none" stroke="'+TINTE+'" stroke-width="3" stroke-linecap="round"/>'; }),
  keiner:form('Keiner von denen', function(){ return '<circle class="main" cx="100" cy="100" r="74" fill="'+PAPIER+'" stroke="'+HOLZ+'" stroke-width="5"/>'+
    '<path d="M76 78 Q76 50 100 50 Q126 50 126 76 Q126 94 104 104 V122" fill="none" stroke="'+TINTE+'" stroke-width="14" stroke-linecap="round"/>'+
    '<circle cx="104" cy="148" r="9" fill="'+TINTE+'"/>'; })
};
var SPUR={};
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR};
})();
