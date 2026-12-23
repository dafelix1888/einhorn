// Bilder der Dino-Schatzsuche (UNICORN-278, UNICORN-283): gemalte Bilder aus themen/dino/bilder/ (Figurenblatt: figurenblatt.md).
// Gezeichnet bleiben nur „keiner“ und der Forscher-Hut fürs Team-Foto. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var FARN='#4D7C0F', BLATT='#84CC16', SAND='#FDE68A', ERDE='#A16207', SCHALE='#FDF3D7', TINTE='#1F2937', LAVA='#F97316';
var ORT='themen/dino/bilder/', FOTOS=['vitrine','schritte','riesig','zehen','winzig','sand','flatter','rumms','fips','lava','hecke','ei','pieps','farnblatt','dinoei'];
// Gemaltes Bild, quadratisch mit runden Ecken, damit es ganz in die runde Lupe passt.
function teil(n, x, y, g){ var id='dk-'+n+'-'+g; return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" rx="'+Math.round(g*.14)+'"/></clipPath>'+
  '<image class="main" href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"/>'; }
function foto(n){ return function(){ return teil(n, 0, 0, 200); }; }
// Freigestellte Teile fürs Nest: ein Farnblatt mit dem Stiel an (100, 170), dazu das Ei. Die Blätter legen sich abwechselnd links und rechts ums Ei,
// zuerst die seitlichen, damit man schon das erste Blatt gut sieht.
var WINKEL=[-52, 52, -26, 26, -80, 80, 0];
function nest(n){ var r='', i; for(i=Math.min(n, 7)-1;i>=0;i--) r+='<image class="farn" href="'+ORT+'farnblatt.webp" x="46" y="64" width="108" height="108" transform="rotate('+WINKEL[i]+' 100 170)"/>'; return r; }
function ei(){ return '<image class="main" href="'+ORT+'dinoei.webp" x="43" y="64" width="114" height="114"/>'; }
function herz(x, y){ return '<path class="herz" d="M'+x+' '+(y+9)+' C'+(x-17)+' '+(y-4)+' '+(x-8)+' '+(y-15)+' '+x+' '+(y-5)+' C'+(x+8)+' '+(y-15)+' '+(x+17)+' '+(y-4)+' '+x+' '+(y+9)+'Z" fill="#F87171" stroke="#B91C1C" stroke-width="2.5" stroke-linejoin="round"/>'; }
var PIC={
  vitrine:form('Leere Vitrine mit Riesen-Spur', foto('vitrine')),
  schritte:form('Riesen-Schritte', foto('schritte')),
  spuren:form('Drei Spuren: spitze Zehen, winzig, rund und riesig', function(){ return teil('zehen',6,8,90)+teil('winzig',104,8,90)+teil('riesig',55,102,90); }),
  verdaechtige:form('Drei Verdächtige: Flatter, Rumms und Fips', function(){ return teil('flatter',6,8,90)+teil('rumms',104,8,90)+teil('fips',55,102,90); }),
  lava:form('Lava mit Steinen', foto('lava')),
  ei:form('Das Dino-Ei im dünnen Nest', foto('ei')),
  // Ohne Zahl das fertige Nest. Mit Zahl (Baustein „tippen“ mit eigenem Bild, UNICORN-282): n von m Farnblättern liegen schon um das Ei.
  nest:function(n, m){ if(typeof n!=='number') return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Nest aus sieben Farnblättern">'+nest(7)+ei()+'</svg>';
    m=m||7; n=Math.max(0, Math.min(m, n));
    return '<svg class="pic nest-bau'+(n>=m ? ' fertig' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Nest, '+(n>=m ? 'alle '+m+' Farnblätter liegen' : n+' von '+m+' Farnblättern')+'">'+nest(n)+ei()+'</svg>'; },
  warm:form('Das Ei wird warm und wackelt', function(){ return nest(7)+'<g transform="rotate(-8 100 170)">'+ei()+'</g>'+
    '<path d="M36 52 q6 -12 0 -24 M164 52 q6 -12 0 -24 M100 34 q6 -12 0 -24" fill="none" stroke="'+LAVA+'" stroke-width="5" stroke-linecap="round"/>'; }),
  pieps:form('Pieps ist geschlüpft', foto('pieps')),
  // Station 3, „Welche Spur?“ (UNICORN-282): drei einzelne Spuren zum Antippen und der Sand, der darüber fegt
  zehen:form('Spur mit drei spitzen Zehen', foto('zehen')),
  winzig:form('Winzig kleine Spur', foto('winzig')),
  riesig:form('Runde, riesige Spur', foto('riesig')),
  sand:form('Sand', foto('sand')),
  // Station 4, „Wer war das?“ (UNICORN-282): drei Verdächtige und „keiner“
  flatter:form('Flugsaurier Flatter', foto('flatter')),
  rumms:form('Dreihorn Rumms', foto('rumms')),
  fips:form('Flitzer Fips', foto('fips')),
  keiner:form('Keiner von denen', function(){ return '<circle class="main" cx="100" cy="100" r="74" fill="'+SCHALE+'" stroke="'+ERDE+'" stroke-width="5"/>'+
    '<path d="M76 78 Q76 50 100 50 Q126 50 126 76 Q126 94 104 104 V122" fill="none" stroke="'+TINTE+'" stroke-width="14" stroke-linecap="round"/>'+
    '<circle cx="104" cy="148" r="9" fill="'+TINTE+'"/>'; }),
  // Station 6 in „digital“ (UNICORN-282): die Hecke, bevor das Ei in der Lupe auftaucht
  hecke:form('Hecke, aus der es piepst', foto('hecke')),
  // Druckvorlagen für „Alles selbst machen“ (UNICORN-370): ein Farnblatt und das Ei einzeln
  farnblatt:form('Farnblatt', foto('farnblatt')),
  dinoei:form('Dino-Ei', foto('dinoei')),
  // Pieps zuwinken am Schluss der Fassung „digital“ (UNICORN-274, Baustein „bunt“): n von m Tipps sind getan.
  // Mit jedem Tipp kommt ein warmes Herz zu Pieps ins Nest, beim letzten leuchtet das Nest warm.
  winken:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var H=[[38,62],[162,62],[62,30],[138,30],[100,20],[24,104],[176,104]], o='', k;
    for(k=0;k<n;k++) o+=herz(H[k%H.length][0], H[k%H.length][1]);
    return '<svg class="pic winken'+(n>=m ? ' warm' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Pieps im Nest, '+(n>=m ? 'ganz warm' : n+' von '+m+' Herzen')+'">'+teil('pieps', 0, 0, 200)+
      (n>=m ? '<rect class="winken-licht" width="200" height="200" rx="28" fill="'+SAND+'" opacity=".28"/>' : '')+o+'</svg>'; }
};
// Forscher-Hut fürs Team-Foto (UNICORN-294): ohne Grund, sitzt in der Kamera über den Köpfen
PIC.hut=function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Forscher-Hut">'+
  '<ellipse cx="100" cy="150" rx="92" ry="20" fill="#D9B36A" stroke="'+ERDE+'" stroke-width="5"/>'+
  '<path d="M44 148 C44 84 66 54 100 54 C134 54 156 84 156 148 Z" fill="#EBCB8B" stroke="'+ERDE+'" stroke-width="5" stroke-linejoin="round"/>'+
  '<path d="M45 128 H155 V148 H45 Z" fill="'+FARN+'"/><circle cx="100" cy="138" r="8" fill="'+SAND+'" stroke="'+ERDE+'" stroke-width="3"/>'+
  '<path d="M134 124 q8 -34 26 -44 q-2 28 -14 46Z" fill="'+BLATT+'" stroke="'+FARN+'" stroke-width="3" stroke-linejoin="round"/></svg>'; };
window.THEMA_BILDER={PIC:PIC, SPUR:{}, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; })};
// Alle Bilder gleich beim Öffnen holen: So liegen sie für unterwegs ohne Internet bereit (der Service Worker hebt sie auf).
if(typeof Image==='function') FOTOS.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=ORT+n+'.webp'; });
})();
