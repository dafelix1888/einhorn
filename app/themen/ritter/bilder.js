// Bilder der Drachen-Schatzsuche (UNICORN-279, Teil 1): einfache gezeichnete Platzhalter.
// Die richtigen Bilder kommen mit dem Teil-Ticket „Figurenblatt, Bilder und Stimmen“. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var DRACHE='#65A30D', BAUCH='#FDE047', TINTE='#1F2937', ROT='#DC2626', GLUT='#F97316', GOLD='#F2B90F', STEIN='#94A3B8', WASSER='#7DD3FC', TOPF='#475569', NACHT='#312E81', PAPIER='#FDF3D7';
// Dodo: mund „zu“, „lach“ oder „feuer“
function dodo(mund){ return '<ellipse cx="100" cy="132" rx="52" ry="46" fill="'+DRACHE+'"/><ellipse cx="100" cy="142" rx="30" ry="30" fill="'+BAUCH+'"/>'+
  '<circle class="main" cx="100" cy="70" r="36" fill="'+DRACHE+'"/><path d="M76 40 L84 22 L92 40Z M108 40 L116 22 L124 40Z" fill="'+DRACHE+'"/>'+
  '<path d="M48 112 L26 96 L40 124Z M152 112 L174 96 L160 124Z" fill="#4D7C0F"/>'+
  '<circle cx="87" cy="64" r="7" fill="#fff"/><circle cx="113" cy="64" r="7" fill="#fff"/><circle cx="88" cy="65" r="3.5" fill="'+TINTE+'"/><circle cx="114" cy="65" r="3.5" fill="'+TINTE+'"/>'+
  (mund==='lach' ? '<path d="M84 82 Q100 102 116 82Z" fill="'+TINTE+'"/>' : mund==='feuer' ? '<ellipse cx="100" cy="86" rx="9" ry="7" fill="'+TINTE+'"/>' : '<path d="M88 86 Q100 80 112 86" fill="none" stroke="'+TINTE+'" stroke-width="3.5" stroke-linecap="round"/>'); }
function flamme(x, y, g){ return '<path d="M'+x+' '+y+' q'+(-22*g)+' '+(-26*g)+' 0 '+(-58*g)+' q'+(8*g)+' '+(18*g)+' '+(14*g)+' '+(10*g)+' q'+(14*g)+' '+(24*g)+' '+(-14*g)+' '+(48*g)+'Z" fill="'+GLUT+'"/><path d="M'+x+' '+y+' q'+(-9*g)+' '+(-12*g)+' 0 '+(-28*g)+' q'+(9*g)+' '+(14*g)+' 0 '+(28*g)+'Z" fill="'+GOLD+'"/>'; }
function kessel(n){ var r='<path class="main" d="M48 104 H152 Q156 172 100 174 Q44 172 48 104Z" fill="'+TOPF+'"/><rect x="40" y="94" width="120" height="14" rx="7" fill="'+TINTE+'"/>', f=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'];   // Reihenfolge wie tour.zutaten: gelb, blau, lila, rot, grün, orange (UNICORN-284)
  for(var i=0;i<n;i++) r+='<circle cx="'+(60+i*16)+'" cy="'+(78-(i%2)*14)+'" r="8" fill="'+f[i%6]+'"/>'; return r; }
function blasen(){ var r='', p=[[40,60,14],[78,36,10],[124,52,16],[160,84,11],[60,104,9],[150,30,8]]; p.forEach(function(b){ r+='<circle cx="'+b[0]+'" cy="'+b[1]+'" r="'+b[2]+'" fill="#E0F2FE" stroke="#38BDF8" stroke-width="3"/>'; }); return r; }
function stern(x, y, r){ var d=''; for(var i=0;i<10;i++){ var w=Math.PI*i/5-Math.PI/2, q=i%2?r*0.45:r; d+=(i?'L':'M')+(x+q*Math.cos(w)).toFixed(1)+' '+(y+q*Math.sin(w)).toFixed(1); } return '<path class="main" d="'+d+'Z" fill="'+GOLD+'"/>'; }
// Ruperts Rezept (UNICORN-285): drei Krümel einzeln, das offene und das zugeklappte Rezeptbuch.
var LEDER='#7C2D12', ZUTAT=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'];
function grund(){ return '<rect width="200" height="200" rx="14" fill="'+NACHT+'"/>'; }
function mond(x, y, k){ return '<g transform="translate('+x+' '+y+') scale('+k+')"><path class="main" d="M-6 -30 a30 30 0 1 0 26 50 a24 24 0 1 1 -26 -50Z" fill="'+PAPIER+'"/></g>'; }
function sonne(x, y, k){ var d=''; for(var i=0;i<8;i++){ var w=Math.PI*i/4; d+='M'+(26*Math.cos(w)).toFixed(1)+' '+(26*Math.sin(w)).toFixed(1)+'L'+(36*Math.cos(w)).toFixed(1)+' '+(36*Math.sin(w)).toFixed(1); }
  return '<g transform="translate('+x+' '+y+') scale('+k+')"><path d="'+d+'" stroke="'+GLUT+'" stroke-width="6" stroke-linecap="round"/><circle class="main" r="19" fill="'+GLUT+'"/></g>'; }
var PIC={
  dodo:form('Dodo spuckt nur ein Rauchwölkchen', function(){ return dodo('zu')+'<g fill="#CBD5E1"><circle cx="150" cy="60" r="10"/><circle cx="164" cy="48" r="8"/><circle cx="174" cy="36" r="6"/></g>'; }),
  graben:form('Burggraben mit Fröschen', function(){ return '<rect width="200" height="200" rx="14" fill="#BBF7D0"/><rect x="0" y="76" width="200" height="56" fill="'+WASSER+'"/>'+
    '<path d="M0 76 H200 M0 132 H200" stroke="#fff" stroke-width="5" stroke-dasharray="14 8"/><ellipse class="main" cx="60" cy="104" rx="14" ry="9" fill="#16A34A"/><circle cx="53" cy="96" r="4" fill="#16A34A"/><circle cx="67" cy="96" r="4" fill="#16A34A"/>'+
    '<path d="M100 170 Q130 30 160 40" fill="none" stroke="'+TINTE+'" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 10"/>'; }),
  kruemel:form('Drei Krümel: Mond, Sonne, Stern', function(){ return '<rect width="200" height="200" rx="14" fill="'+NACHT+'"/><path d="M56 40 a26 26 0 1 0 14 48 a20 20 0 1 1 -14 -48Z" fill="'+PAPIER+'"/>'+
    '<circle cx="150" cy="62" r="18" fill="'+GLUT+'"/><g stroke="'+GLUT+'" stroke-width="5" stroke-linecap="round"><path d="M150 32 v-8 M150 100 v-8 M120 62 h-8 M188 62 h-8 M129 41 l-6 -6 M171 41 l6 -6 M129 83 l-6 6 M171 83 l6 6"/></g>'+stern(100, 142, 34); }),
  glut:form('Etwas Rotes mit Glut', function(){ return '<path d="M100 200 V110" stroke="#16A34A" stroke-width="8"/><g class="main" fill="'+ROT+'"><circle cx="100" cy="80" r="20"/><circle cx="72" cy="96" r="18"/><circle cx="128" cy="96" r="18"/><circle cx="84" cy="124" r="18"/><circle cx="116" cy="124" r="18"/></g><circle cx="100" cy="104" r="14" fill="'+GOLD+'"/>'+flamme(160, 70, 0.5)+flamme(40, 60, 0.4); }),
  flug:form('Dodo fliegt und fängt den Wind', function(){ return '<g transform="translate(20 30) scale(0.8)">'+dodo('lach')+'</g><g fill="none" stroke="'+WASSER+'" stroke-width="6" stroke-linecap="round"><path d="M20 40 q30 -16 60 0 M120 30 q30 -16 60 0 M30 180 q40 -14 80 0 M110 166 q30 -12 70 4"/></g>'; }),
  katze:form('Die schlafende Burg-Katze', function(){ return '<ellipse cx="104" cy="134" rx="66" ry="38" fill="'+STEIN+'"/><circle class="main" cx="62" cy="116" r="28" fill="'+STEIN+'"/><path d="M42 100 L44 76 L60 92Z M68 90 L84 74 L86 98Z" fill="'+STEIN+'"/>'+
    '<path d="M48 116 q7 6 14 0 M66 116 q7 6 14 0" fill="none" stroke="'+TINTE+'" stroke-width="3.5" stroke-linecap="round"/><path d="M126 62 h14 l-14 14 h14 M150 42 h10 l-10 10 h10" fill="none" stroke="'+TINTE+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'; }),
  kessel:form('Kessel mit sechs Zutaten', function(){ return kessel(6); }),
  blasen:form('Dodo spuckt Seifenblasen', function(){ return '<g transform="translate(30 70) scale(0.65)">'+dodo('feuer')+'</g>'+blasen(); }),
  rupert:form('Rupert: Die letzte Seite fehlt', function(){ return '<path class="main" d="M30 60 H96 V160 H30Z" fill="'+PAPIER+'" stroke="'+TINTE+'" stroke-width="4"/><path d="M104 60 H170 V160 H104Z" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-dasharray="8 8"/>'+
    '<path d="M42 82 h42 M42 100 h42 M42 118 h30" stroke="'+TINTE+'" stroke-width="5" stroke-linecap="round"/><path d="M126 96 Q126 78 138 78 Q150 78 150 92 Q150 102 138 108 V118" fill="none" stroke="'+ROT+'" stroke-width="8" stroke-linecap="round"/><circle cx="138" cy="136" r="6" fill="'+ROT+'"/>'; }),
  lachen:form('Dodo lacht', function(){ return dodo('lach')+'<g fill="none" stroke="'+GOLD+'" stroke-width="5" stroke-linecap="round"><path d="M30 50 l-12 -8 M26 76 h-14 M170 50 l12 -8 M174 76 h14"/></g>'; }),
  feuer:form('Dodos Feuer brennt wieder', function(){ return '<g transform="translate(-10 40) scale(0.75)">'+dodo('feuer')+'</g>'+flamme(150, 120, 1.1); }),
  // Station 3 „Ruperts Rezept“ (UNICORN-285): Das offene Buch zeigt die Zutat, `buchzu` liegt danach darüber (merken.decke).
  rezept:form('Ruperts Rezeptbuch, aufgeschlagen: ein Krümel mit Zacken', function(){ return '<path d="M20 52 H98 V158 H20Z M102 52 H180 V158 H102Z" fill="'+PAPIER+'" stroke="'+TINTE+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="M34 76 h50 M34 94 h50 M34 112 h36 M34 130 h44" stroke="'+TINTE+'" stroke-width="5" stroke-linecap="round" opacity=".55"/>'+stern(141, 106, 30); }),
  buchzu:form('Ruperts Rezeptbuch, zugeklappt', function(){ return '<rect x="16" y="46" width="168" height="118" rx="8" fill="'+LEDER+'" stroke="'+TINTE+'" stroke-width="4"/><path d="M34 46 V164" stroke="'+TINTE+'" stroke-width="4"/>'+
    '<rect x="50" y="62" width="112" height="86" rx="5" fill="none" stroke="'+GOLD+'" stroke-width="3"/><g transform="translate(106 132) scale(0.6)">'+flamme(0, 0, 1)+'</g>'+
    '<rect class="main" x="174" y="94" width="18" height="22" rx="4" fill="'+GOLD+'" stroke="'+TINTE+'" stroke-width="3"/>'; }),
  mondkruemel:form('Mond-Krümel', function(){ return grund()+mond(100, 100, 2); }),
  sonnenkruemel:form('Sonnen-Krümel', function(){ return grund()+sonne(100, 100, 2); }),
  sternkruemel:form('Sternen-Krümel', function(){ return grund()+stern(100, 104, 62); }),
  // Station 7 in „digital“ (UNICORN-285, Baustein „tippen“ mit eigenem Bild): n von m Tipps sind getan.
  // trank: Mit jedem Tipp kommt ein bunter Ring in den Trank, beim letzten steigen Funken auf.
  trank:function(n, m){ n=Math.max(0, n||0); m=m||6; if(n>m) n=m;
    var o='', k; for(k=0;k<n;k++) o+='<ellipse class="trank-ring" cx="100" cy="100" rx="'+(54-k*8)+'" ry="'+Math.max(2, 15-k*2.4).toFixed(1)+'" fill="'+ZUTAT[k%6]+'"/>';
    if(n>=m) o+='<g fill="'+GOLD+'"><circle cx="66" cy="62" r="5"/><circle cx="100" cy="44" r="6"/><circle cx="136" cy="60" r="5"/></g>';
    return '<svg class="pic trank'+(n>=m ? ' bunt' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Der Feuer-Trank, '+(n>=m ? 'ganz bunt' : n+' von '+m+' Mal gerührt')+'">'+
      '<path class="main" d="M42 100 H158 Q162 176 100 178 Q38 176 42 100Z" fill="'+TOPF+'"/><ellipse cx="100" cy="100" rx="60" ry="18" fill="'+TINTE+'"/><ellipse cx="100" cy="100" rx="54" ry="15" fill="'+STEIN+'"/>'+o+
      '<path d="M128 98 L160 34" stroke="#A16207" stroke-width="9" stroke-linecap="round"/></svg>'; },
  // blasenweg: m Seifenblasen steigen auf, mit jedem Tipp platzt eine.
  blasenweg:function(n, m){ n=Math.max(0, n||0); m=Math.min(9, m||6); if(n>m) n=m;
    var P=[[44,62,15],[84,36,12],[128,54,17],[164,88,12],[62,108,11],[150,28,10],[108,90,12],[30,104,9],[176,52,9]], o='', k, b;
    for(k=0;k<m;k++){ b=P[k];
      o+= k<n ? '<g class="blase-weg" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"><path d="M'+(b[0]-b[2])+' '+b[1]+' h-5 M'+(b[0]+b[2])+' '+b[1]+' h5 M'+b[0]+' '+(b[1]-b[2])+' v-5 M'+b[0]+' '+(b[1]+b[2])+' v5"/></g>'
              : '<circle class="blase" cx="'+b[0]+'" cy="'+b[1]+'" r="'+b[2]+'" fill="#E0F2FE" stroke="#38BDF8" stroke-width="3"/>'; }
    return '<svg class="pic blasenweg'+(n>=m ? ' leer' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Seifenblasen, '+(n>=m ? 'alle gefangen' : 'noch '+(m-n)+' von '+m)+'">'+
      '<g transform="translate(34 84) scale(0.6)">'+dodo(n>=m ? 'lach' : 'feuer')+'</g>'+o+'</svg>'; },
  // Dodos Feuer am Schluss der Fassung „digital“ (UNICORN-274, Baustein „bunt“): n von m Tipps sind getan.
  // Mit jedem Tipp wird die Flamme größer und ein Funke fliegt auf, beim letzten lacht Dodo.
  lagerfeuer:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var F=[[142,50],[166,74],[118,70],[154,32],[128,36],[170,50],[112,48]], o='', k, g=0.4+1.0*n/m;
    for(k=0;k<n;k++) o+='<circle class="funke" cx="'+F[k%F.length][0]+'" cy="'+F[k%F.length][1]+'" r="5" fill="'+GOLD+'" stroke="'+GLUT+'" stroke-width="2"/>';
    return '<svg class="pic lagerfeuer'+(n>=m ? ' gross' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Dodos Feuer, '+(n>=m ? 'groß und warm' : n+' von '+m+' Mal getippt')+'">'+
      '<g transform="translate(-6 50) scale(0.66)">'+dodo(n>=m ? 'lach' : 'feuer')+'</g>'+
      '<path d="M114 168 L170 156 M114 156 L170 168" stroke="#713F12" stroke-width="9" stroke-linecap="round"/>'+
      '<g class="feuer-flamme">'+flamme(142, 160, g)+'</g>'+o+'</svg>'; }
};
// Ritter-Helm fürs Team-Foto (UNICORN-294): ohne Grund und ohne Visier, sitzt in der Kamera über den Köpfen, das Gesicht bleibt frei
PIC.helm=function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Ritter-Helm">'+
  '<path d="M100 62 C92 30 112 14 140 18 C124 28 120 44 112 62 Z" fill="'+ROT+'" stroke="'+TINTE+'" stroke-width="4" stroke-linejoin="round"/>'+
  '<path d="M40 156 C40 92 64 58 100 58 C136 58 160 92 160 156 Z" fill="'+STEIN+'" stroke="'+TINTE+'" stroke-width="5" stroke-linejoin="round"/>'+
  '<path d="M100 60 V150" stroke="'+TINTE+'" stroke-width="4" opacity=".45"/>'+
  '<rect x="30" y="146" width="140" height="22" rx="11" fill="'+GOLD+'" stroke="'+TINTE+'" stroke-width="5"/>'+
  '<circle cx="62" cy="157" r="4" fill="'+TINTE+'"/><circle cx="100" cy="157" r="4" fill="'+TINTE+'"/><circle cx="138" cy="157" r="4" fill="'+TINTE+'"/></svg>'; };
window.THEMA_BILDER={PIC:PIC, SPUR:{}};
})();
