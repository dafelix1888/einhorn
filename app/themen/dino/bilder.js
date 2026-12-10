// Bilder der Dino-Schatzsuche (UNICORN-278, Teil 1): einfache gezeichnete Platzhalter.
// Die richtigen Bilder kommen mit dem Teil-Ticket „Figurenblatt, Bilder und Stimmen“. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var FARN='#4D7C0F', BLATT='#84CC16', DINO='#65A30D', SAND='#FDE68A', ERDE='#A16207', SCHALE='#FDF3D7', TINTE='#1F2937', LAVA='#F97316', STEIN='#94A3B8', GLAS='#BAE6FD';
function spur(x, y, r){ return '<g fill="'+ERDE+'"><circle cx="'+x+'" cy="'+y+'" r="'+r+'"/><circle cx="'+(x-r*0.7)+'" cy="'+(y-r*1.25)+'" r="'+r*0.3+'"/><circle cx="'+x+'" cy="'+(y-r*1.45)+'" r="'+r*0.3+'"/><circle cx="'+(x+r*0.7)+'" cy="'+(y-r*1.25)+'" r="'+r*0.3+'"/></g>'; }
function ei(x, y, g){ return '<ellipse class="main" cx="'+x+'" cy="'+y+'" rx="'+34*g+'" ry="'+44*g+'" fill="'+SCHALE+'" stroke="'+ERDE+'" stroke-width="4"/><circle cx="'+(x-10*g)+'" cy="'+(y-10*g)+'" r="'+6*g+'" fill="'+BLATT+'"/><circle cx="'+(x+12*g)+'" cy="'+(y+8*g)+'" r="'+8*g+'" fill="'+BLATT+'"/><circle cx="'+(x-6*g)+'" cy="'+(y+22*g)+'" r="'+5*g+'" fill="'+BLATT+'"/>'; }
function blatt(x, y, w){ return '<g transform="rotate('+w+' '+x+' '+y+')"><path d="M'+x+' '+y+' q-16 -34 0 -64 q16 30 0 64Z" fill="'+BLATT+'" stroke="'+FARN+'" stroke-width="3"/><path d="M'+x+' '+y+' v-56" stroke="'+FARN+'" stroke-width="2.5"/></g>'; }
var WINKEL=[0, -25, 25, -50, 50, -75, 75];   // Blätter legen sich abwechselnd links und rechts ums Ei
function nest(n){ var r=''; for(var i=0;i<n;i++) r+='<g class="farn">'+blatt(100, 150, WINKEL[i%7])+'</g>'; return r; }
function boden(){ return '<rect width="200" height="200" rx="14" fill="'+SAND+'"/>'; }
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
  // Ohne Zahl das fertige Nest. Mit Zahl (Baustein „tippen“ mit eigenem Bild, UNICORN-282): n von m Farnblättern liegen schon um das Ei.
  nest:function(n, m){ if(typeof n!=='number') return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Nest aus sieben Farnblättern">'+nest(7)+ei(100, 118, 0.8)+'</svg>';
    m=m||7; n=Math.max(0, Math.min(m, n));
    return '<svg class="pic nest-bau'+(n>=m ? ' fertig' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Nest, '+(n>=m ? 'alle '+m+' Farnblätter liegen' : n+' von '+m+' Farnblättern')+'">'+nest(n)+ei(100, 118, 0.8)+'</svg>'; },
  warm:form('Das Ei wird warm und wackelt', function(){ return nest(7)+'<g transform="rotate(-8 100 118)">'+ei(100, 118, 0.8)+'</g>'+
    '<path d="M40 60 q6 -12 0 -24 M160 60 q6 -12 0 -24 M100 44 q6 -12 0 -24" fill="none" stroke="'+LAVA+'" stroke-width="5" stroke-linecap="round"/>'; }),
  pieps:form('Pieps ist geschlüpft', piepsBild),
  // Station 3, „Welche Spur?“ (UNICORN-282): drei einzelne Spuren zum Antippen und der Sand, der darüber fegt
  zehen:form('Spur mit drei spitzen Zehen', function(){ return boden()+'<path class="main" d="M100 150 L62 62 M100 150 L100 46 M100 150 L138 62" fill="none" stroke="'+ERDE+'" stroke-width="15" stroke-linecap="round"/><circle cx="100" cy="152" r="14" fill="'+ERDE+'"/>'; }),
  winzig:form('Winzig kleine Spur', function(){ return boden()+'<g class="main">'+spur(100, 112, 9)+'</g>'; }),
  riesig:form('Runde, riesige Spur', function(){ return boden()+'<g class="main">'+spur(100, 128, 46)+'</g>'; }),
  sand:form('Sand', function(){ return boden()+
    '<path d="M8 52 Q50 34 100 52 T192 52 M8 104 Q50 86 100 104 T192 104 M8 156 Q50 138 100 156 T192 156" fill="none" stroke="#EAB308" stroke-width="6" stroke-linecap="round" opacity=".55"/>'+
    '<g fill="'+ERDE+'" opacity=".45"><circle cx="38" cy="76" r="3"/><circle cx="150" cy="70" r="3"/><circle cx="96" cy="128" r="3"/><circle cx="58" cy="174" r="3"/><circle cx="164" cy="132" r="3"/><circle cx="120" cy="30" r="3"/></g>'; }),
  // Station 4, „Wer war das?“ (UNICORN-282): drei Verdächtige und „keiner“
  flatter:form('Flugsaurier Flatter', function(){ return '<path class="main" d="M16 92 L70 56 L100 82 L130 56 L184 92 L112 102 L100 140 L88 102Z" fill="#7C3AED" stroke="#4C1D95" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="M100 82 L124 70 L104 94Z" fill="'+LAVA+'"/><circle cx="98" cy="88" r="4" fill="#fff"/>'+
    '<path d="M128 146 Q146 132 164 146 Q146 160 128 146Z M162 146 L176 136 V156Z" fill="'+GLAS+'" stroke="'+TINTE+'" stroke-width="2.5"/>'; }),
  rumms:form('Dreihorn Rumms', function(){ return '<path d="M52 140 v26 M84 144 v24 M118 140 v26" stroke="#3F6212" stroke-width="12" stroke-linecap="round"/>'+
    '<ellipse class="main" cx="86" cy="118" rx="54" ry="32" fill="'+DINO+'"/><path d="M118 82 Q150 84 150 118 Q150 146 122 146Z" fill="#4D7C0F"/>'+
    '<path d="M146 104 L180 92 M148 120 L184 122 M136 90 L156 62" stroke="'+SCHALE+'" stroke-width="9" stroke-linecap="round"/><circle cx="134" cy="112" r="5" fill="'+TINTE+'"/>'; }),
  fips:form('Flitzer Fips', function(){ return '<path d="M92 132 v26 M108 132 v26" stroke="'+LAVA+'" stroke-width="6" stroke-linecap="round"/><path d="M78 118 L52 132" stroke="'+LAVA+'" stroke-width="7" stroke-linecap="round"/>'+
    '<ellipse class="main" cx="100" cy="116" rx="24" ry="16" fill="'+LAVA+'"/><circle cx="124" cy="98" r="12" fill="'+LAVA+'"/><circle cx="128" cy="95" r="3.5" fill="'+TINTE+'"/>'+
    '<path d="M40 100 h16 M34 114 h14 M44 86 h12" stroke="'+STEIN+'" stroke-width="4" stroke-linecap="round"/>'; }),
  keiner:form('Keiner von denen', function(){ return '<circle class="main" cx="100" cy="100" r="74" fill="'+SCHALE+'" stroke="'+ERDE+'" stroke-width="5"/>'+
    '<path d="M76 78 Q76 50 100 50 Q126 50 126 76 Q126 94 104 104 V122" fill="none" stroke="'+TINTE+'" stroke-width="14" stroke-linecap="round"/>'+
    '<circle cx="104" cy="148" r="9" fill="'+TINTE+'"/>'; }),
  // Station 6 in „digital“ (UNICORN-282): die Hecke, bevor das Ei in der Lupe auftaucht
  hecke:form('Hecke, aus der es piepst', function(){ return '<circle cx="54" cy="128" r="40" fill="'+FARN+'"/><circle cx="146" cy="128" r="40" fill="'+FARN+'"/><circle class="main" cx="100" cy="108" r="50" fill="'+DINO+'"/>'+
    '<rect x="14" y="140" width="172" height="34" rx="14" fill="'+FARN+'"/>'+
    '<path d="M150 50 q8 -8 16 0 M154 34 q12 -10 24 0" fill="none" stroke="'+SCHALE+'" stroke-width="4" stroke-linecap="round"/>'; }),
  // Pieps zuwinken am Schluss der Fassung „digital“ (UNICORN-274, Baustein „bunt“): n von m Tipps sind getan.
  // Mit jedem Tipp kommt ein warmes Herz zu Pieps ins Nest, beim letzten leuchtet das Nest warm.
  winken:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var H=[[44,74],[156,74],[66,40],[134,40],[100,26],[30,110],[170,110]], o='', k;
    for(k=0;k<n;k++) o+=herz(H[k%H.length][0], H[k%H.length][1]);
    return '<svg class="pic winken'+(n>=m ? ' warm' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Pieps im Nest, '+(n>=m ? 'ganz warm' : n+' von '+m+' Herzen')+'">'+
      (n>=m ? '<circle class="winken-licht" cx="100" cy="104" r="86" fill="'+SAND+'"/>' : '')+piepsBild()+
      '<path class="winken-arm" d="M126 104 q16 -6 18 -24" fill="none" stroke="'+BLATT+'" stroke-width="9" stroke-linecap="round"/>'+o+'</svg>'; }
};
// Forscher-Hut fürs Team-Foto (UNICORN-294): ohne Grund, sitzt in der Kamera über den Köpfen
PIC.hut=function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Forscher-Hut">'+
  '<ellipse cx="100" cy="150" rx="92" ry="20" fill="#D9B36A" stroke="'+ERDE+'" stroke-width="5"/>'+
  '<path d="M44 148 C44 84 66 54 100 54 C134 54 156 84 156 148 Z" fill="#EBCB8B" stroke="'+ERDE+'" stroke-width="5" stroke-linejoin="round"/>'+
  '<path d="M45 128 H155 V148 H45 Z" fill="'+FARN+'"/><circle cx="100" cy="138" r="8" fill="'+SAND+'" stroke="'+ERDE+'" stroke-width="3"/>'+
  '<path d="M134 124 q8 -34 26 -44 q-2 28 -14 46Z" fill="'+BLATT+'" stroke="'+FARN+'" stroke-width="3" stroke-linejoin="round"/></svg>'; };
window.THEMA_BILDER={PIC:PIC, SPUR:{}};
})();
