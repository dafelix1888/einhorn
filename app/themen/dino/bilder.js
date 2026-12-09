// Bilder der Dino-Schatzsuche (UNICORN-278, Teil 1): einfache gezeichnete Platzhalter.
// Die richtigen Bilder kommen mit dem Teil-Ticket „Figurenblatt, Bilder und Stimmen“. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var FARN='#4D7C0F', BLATT='#84CC16', DINO='#65A30D', SAND='#FDE68A', ERDE='#A16207', SCHALE='#FDF3D7', TINTE='#1F2937', LAVA='#F97316', STEIN='#94A3B8', GLAS='#BAE6FD';
function spur(x, y, r){ return '<g fill="'+ERDE+'"><circle cx="'+x+'" cy="'+y+'" r="'+r+'"/><circle cx="'+(x-r*0.7)+'" cy="'+(y-r*1.25)+'" r="'+r*0.3+'"/><circle cx="'+x+'" cy="'+(y-r*1.45)+'" r="'+r*0.3+'"/><circle cx="'+(x+r*0.7)+'" cy="'+(y-r*1.25)+'" r="'+r*0.3+'"/></g>'; }
function ei(x, y, g){ return '<ellipse class="main" cx="'+x+'" cy="'+y+'" rx="'+34*g+'" ry="'+44*g+'" fill="'+SCHALE+'" stroke="'+ERDE+'" stroke-width="4"/><circle cx="'+(x-10*g)+'" cy="'+(y-10*g)+'" r="'+6*g+'" fill="'+BLATT+'"/><circle cx="'+(x+12*g)+'" cy="'+(y+8*g)+'" r="'+8*g+'" fill="'+BLATT+'"/><circle cx="'+(x-6*g)+'" cy="'+(y+22*g)+'" r="'+5*g+'" fill="'+BLATT+'"/>'; }
function blatt(x, y, w){ return '<g transform="rotate('+w+' '+x+' '+y+')"><path d="M'+x+' '+y+' q-16 -34 0 -64 q16 30 0 64Z" fill="'+BLATT+'" stroke="'+FARN+'" stroke-width="3"/><path d="M'+x+' '+y+' v-56" stroke="'+FARN+'" stroke-width="2.5"/></g>'; }
function nest(n){ var r=''; for(var i=0;i<n;i++) r+=blatt(100, 150, -75+i*25); return r; }
function piepsBild(){ return nest(7)+'<path d="M64 132 L78 118 L90 132 L100 116 L110 132 L122 118 L136 132 Q136 168 100 168 Q64 168 64 132Z" fill="'+SCHALE+'" stroke="'+ERDE+'" stroke-width="4"/>'+
    '<circle class="main" cx="100" cy="98" r="28" fill="'+BLATT+'"/><circle cx="90" cy="94" r="6" fill="#fff"/><circle cx="110" cy="94" r="6" fill="#fff"/><circle cx="91" cy="95" r="3" fill="'+TINTE+'"/><circle cx="111" cy="95" r="3" fill="'+TINTE+'"/>'+
    '<path d="M92 108 Q100 115 108 108" fill="none" stroke="'+TINTE+'" stroke-width="3" stroke-linecap="round"/>'; }
function herz(x, y){ return '<path class="herz" d="M'+x+' '+(y+9)+' C'+(x-17)+' '+(y-4)+' '+(x-8)+' '+(y-15)+' '+x+' '+(y-5)+' C'+(x+8)+' '+(y-15)+' '+(x+17)+' '+(y-4)+' '+x+' '+(y+9)+'Z" fill="#F87171" stroke="#B91C1C" stroke-width="2.5" stroke-linejoin="round"/>'; }
var PIC={
  vitrine:form('Leere Vitrine mit Riesen-Spur', function(){ return '<rect x="50" y="24" width="100" height="92" rx="8" fill="'+GLAS+'" stroke="'+TINTE+'" stroke-width="5"/>'+
    '<rect x="40" y="112" width="120" height="16" rx="4" fill="'+ERDE+'"/><path d="M82 100 q18 10 36 0" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 7"/>'+spur(100, 170, 20); }),
  schritte:form('Riesen-Schritte', function(){ return '<rect y="60" width="200" height="140" fill="'+SAND+'"/>'+spur(40, 170, 16)+spur(96, 132, 14)+spur(150, 98, 12); }),
  spuren:form('Drei Spuren: spitze Zehen, winzig, rund und riesig', function(){ return '<rect width="200" height="200" rx="14" fill="'+SAND+'"/>'+
    '<path d="M36 120 L24 70 M36 120 L36 62 M36 120 L50 70" fill="none" stroke="'+ERDE+'" stroke-width="9" stroke-linecap="round"/>'+
    spur(96, 112, 7)+'<g class="main">'+spur(152, 124, 26)+'</g>'; }),
  verdaechtige:form('Drei Verdächtige: Flatter, Rumms und Fips', function(){ return '<path d="M14 70 L44 50 L60 64 L76 50 L106 70 L66 76 L60 96 L54 76Z" fill="#7C3AED"/>'+
    '<ellipse class="main" cx="76" cy="150" rx="46" ry="26" fill="'+DINO+'"/><path d="M116 140 L150 128 M118 150 L154 150 M112 132 L138 110" stroke="'+SCHALE+'" stroke-width="7" stroke-linecap="round"/>'+
    '<ellipse cx="164" cy="80" rx="16" ry="11" fill="'+LAVA+'"/><circle cx="178" cy="70" r="8" fill="'+LAVA+'"/><path d="M158 90 v12 M170 90 v12" stroke="'+LAVA+'" stroke-width="4" stroke-linecap="round"/>'; }),
  lava:form('Lava mit Steinen', function(){ return '<rect width="200" height="200" rx="14" fill="'+LAVA+'"/><path d="M0 60 Q50 44 100 60 T200 60" fill="none" stroke="#FDBA74" stroke-width="6"/><path d="M0 150 Q50 134 100 150 T200 150" fill="none" stroke="#FDBA74" stroke-width="6"/>'+
    '<ellipse class="main" cx="44" cy="150" rx="26" ry="16" fill="'+STEIN+'"/><ellipse cx="102" cy="104" rx="26" ry="16" fill="'+STEIN+'"/><ellipse cx="158" cy="58" rx="26" ry="16" fill="'+STEIN+'"/>'; }),
  ei:form('Das Dino-Ei im dünnen Nest', function(){ return blatt(100, 168, -70)+blatt(100, 168, 70)+ei(100, 112, 1)+
    '<path d="M150 60 q8 -8 16 0 M154 44 q12 -10 24 0" fill="none" stroke="'+TINTE+'" stroke-width="4" stroke-linecap="round"/>'; }),
  nest:form('Nest aus sieben Farnblättern', function(){ return nest(7)+ei(100, 118, 0.8); }),
  warm:form('Das Ei wird warm und wackelt', function(){ return nest(7)+'<g transform="rotate(-8 100 118)">'+ei(100, 118, 0.8)+'</g>'+
    '<path d="M40 60 q6 -12 0 -24 M160 60 q6 -12 0 -24 M100 44 q6 -12 0 -24" fill="none" stroke="'+LAVA+'" stroke-width="5" stroke-linecap="round"/>'; }),
  pieps:form('Pieps ist geschlüpft', piepsBild),
  // Pieps zuwinken am Schluss der Fassung „digital“ (UNICORN-274, Baustein „bunt“): n von m Tipps sind getan.
  // Mit jedem Tipp kommt ein warmes Herz zu Pieps ins Nest, beim letzten leuchtet das Nest warm.
  winken:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var H=[[44,74],[156,74],[66,40],[134,40],[100,26],[30,110],[170,110]], o='', k;
    for(k=0;k<n;k++) o+=herz(H[k%H.length][0], H[k%H.length][1]);
    return '<svg class="pic winken'+(n>=m ? ' warm' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Pieps im Nest, '+(n>=m ? 'ganz warm' : n+' von '+m+' Herzen')+'">'+
      (n>=m ? '<circle class="winken-licht" cx="100" cy="104" r="86" fill="'+SAND+'"/>' : '')+piepsBild()+
      '<path class="winken-arm" d="M126 104 q16 -6 18 -24" fill="none" stroke="'+BLATT+'" stroke-width="9" stroke-linecap="round"/>'+o+'</svg>'; }
};
window.THEMA_BILDER={PIC:PIC, SPUR:{}};
})();
