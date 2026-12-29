// Bilder der Drachen-Schatzsuche (UNICORN-279, UNICORN-286): gemalte Bilder aus themen/ritter/bilder/ (Figurenblatt: figurenblatt.md).
// Gezeichnet bleiben nur Zutaten, Seifenblasen und Flamme zum Tippen und der Ritter-Helm fürs Team-Foto. PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var TINTE='#1F2937', ROT='#DC2626', GLUT='#F97316', GOLD='#F2B90F', STEIN='#94A3B8';
var ORT='themen/ritter/bilder/', FOTOS=['dodo','graben','buchoffen','buchzu','sternkruemel','mondkruemel','sonnenkruemel','glut','flug','katze','topf','blasen','rupert','lachen','feuer','schatz','krume','dodostaunt','dodostrahlt','dodolacht','flamme','holz','helm'];
// Gemaltes Bild, quadratisch mit runden Ecken, damit es ganz ins runde Zauberbuch passt.
function teil(n, x, y, g){ var id='rk-'+n+'-'+g; return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" rx="'+Math.round(g*.14)+'"/></clipPath>'+
  '<image class="main" href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"/>'; }
function foto(n){ return function(){ return teil(n, 0, 0, 200); }; }
// Freigestellt, ohne Grund: Sternen-Krümel (krume) und Dodo mit drei Gesichtern (dodostaunt, dodostrahlt, dodolacht)
function frei(n, x, y, g){ return '<image href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'"/>'; }
// Gemalte Flamme, unten in der Mitte bei x, y; g=1 ist 58 hoch
function flamme(x, y, g){ var h=62*g, b=h*281/420; return '<image href="'+ORT+'flamme.webp" x="'+(x-b/2).toFixed(1)+'" y="'+(y-h).toFixed(1)+'" width="'+b.toFixed(1)+'" height="'+h.toFixed(1)+'"/>'; }
// Der gemalte Kessel, darin n Zutaten in der Reihenfolge der Stationen
function kessel(n){ var r=teil('topf', 0, 0, 200), f=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'], p=[[76,68],[102,62],[127,71],[121,93],[94,99],[69,88]];
  for(var i=0;i<n;i++) r+='<circle cx="'+p[i%6][0]+'" cy="'+p[i%6][1]+'" r="9" fill="'+f[i%6]+'" stroke="#7C4A21" stroke-width="1.5" opacity=".9"/>'; return r; }
var ZUTAT=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'];
var PIC={
  dodo:form('Dodo spuckt nur ein Rauchwölkchen', foto('dodo')),
  graben:form('Burggraben mit Fröschen', foto('graben')),
  kruemel:form('Drei Krümel: Mond, Sonne, Stern', function(){ return teil('mondkruemel',6,8,90)+teil('sonnenkruemel',104,8,90)+teil('sternkruemel',55,102,90); }),
  glut:form('Etwas Rotes mit Glut', foto('glut')),
  flug:form('Dodo fliegt und fängt den Wind', foto('flug')),
  katze:form('Die schlafende Burg-Katze', foto('katze')),
  kessel:form('Kessel mit sechs Zutaten', function(){ return kessel(6); }),
  blasen:form('Dodo spuckt Seifenblasen', foto('blasen')),
  rupert:form('Rupert: Die letzte Seite fehlt', foto('rupert')),
  lachen:form('Dodo lacht', foto('lachen')),
  feuer:form('Dodos Feuer brennt wieder', foto('feuer')),
  // Schluss, wenn es einen echten Schatz gibt (spiel.endeBild)
  schatz:form('Goldtaler unter einer Decke', foto('schatz')),
  // Station 3 „Ruperts Rezept“ (UNICORN-285): Das offene Buch zeigt die Zutat, `buchzu` liegt danach darüber (merken.decke).
  // Der Krümel im Buch ist aus demselben Bild ausgeschnitten wie der in der Auswahl.
  rezept:form('Ruperts Rezeptbuch, aufgeschlagen: ein Krümel mit Zacken', function(){ return teil('buchoffen', 0, 0, 200)+frei('krume', 113, 66, 60); }),
  buchzu:form('Ruperts Rezeptbuch, zugeklappt', foto('buchzu')),
  mondkruemel:form('Mond-Krümel', foto('mondkruemel')),
  sonnenkruemel:form('Sonnen-Krümel', foto('sonnenkruemel')),
  sternkruemel:form('Sternen-Krümel', foto('sternkruemel')),
  // Station 7 in „digital“ (UNICORN-285, Baustein „tippen“ mit eigenem Bild): n von m Tipps sind getan.
  // trank: Mit jedem Tipp kommt ein bunter Ring in den Trank, beim letzten steigen Funken auf.
  trank:function(n, m){ n=Math.max(0, n||0); m=m||6; if(n>m) n=m;
    var o='', k; for(k=0;k<n;k++) o+='<ellipse class="trank-ring" cx="100" cy="82" rx="'+(50-k*7.5)+'" ry="'+Math.max(3, 31-k*4.8).toFixed(1)+'" fill="'+ZUTAT[k%6]+'" opacity=".88"/>';
    if(n>=m) o+='<g fill="'+GOLD+'" stroke="#B45309" stroke-width="1.5"><circle cx="62" cy="30" r="5"/><circle cx="98" cy="18" r="6"/><circle cx="134" cy="28" r="5"/></g>';
    return '<svg class="pic trank'+(n>=m ? ' bunt' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Der Feuer-Trank, '+(n>=m ? 'ganz bunt' : n+' von '+m+' Mal gerührt')+'">'+
      teil('topf', 0, 0, 200)+o+'<path d="M122 86 L162 20" stroke="#A16207" stroke-width="9" stroke-linecap="round"/></svg>'; },
  // blasenweg: m Seifenblasen steigen auf, mit jedem Tipp platzt eine.
  blasenweg:function(n, m){ n=Math.max(0, n||0); m=Math.min(9, m||6); if(n>m) n=m;
    var P=[[44,62,15],[86,34,12],[130,44,14],[34,108,12],[70,92,13],[60,138,10],[160,40,9],[24,82,8],[102,64,9]], o='', k, b;
    for(k=0;k<m;k++){ b=P[k];
      o+= k<n ? '<g class="blase-weg" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"><path d="M'+(b[0]-b[2])+' '+b[1]+' h-5 M'+(b[0]+b[2])+' '+b[1]+' h5 M'+b[0]+' '+(b[1]-b[2])+' v-5 M'+b[0]+' '+(b[1]+b[2])+' v5"/></g>'
              : '<circle class="blase" cx="'+b[0]+'" cy="'+b[1]+'" r="'+b[2]+'" fill="#E0F2FE" stroke="#38BDF8" stroke-width="3"/>'; }
    return '<svg class="pic blasenweg'+(n>=m ? ' leer' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Seifenblasen, '+(n>=m ? 'alle gefangen' : 'noch '+(m-n)+' von '+m)+'">'+
      frei(n>=m ? 'dodolacht' : 'dodostaunt', 74, 72, 116)+o+'</svg>'; },
  // Dodos Feuer am Schluss der Fassung „digital“ (UNICORN-274, Baustein „bunt“): n von m Tipps sind getan.
  // Mit jedem Tipp wird die Flamme größer und ein Funke fliegt auf, beim letzten lacht Dodo.
  lagerfeuer:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var F=[[56,50],[32,74],[82,66],[46,32],[74,36],[30,50],[90,48]], o='', k, g=0.4+1.0*n/m;
    for(k=0;k<n;k++) o+='<circle class="funke" cx="'+F[k%F.length][0]+'" cy="'+F[k%F.length][1]+'" r="5" fill="'+GOLD+'" stroke="'+GLUT+'" stroke-width="2"/>';
    return '<svg class="pic lagerfeuer'+(n>=m ? ' gross' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Dodos Feuer, '+(n>=m ? 'groß und warm' : n+' von '+m+' Mal getippt')+'">'+
      frei(n>=m ? 'dodolacht' : 'dodostrahlt', 66, 46, 130)+
      '<image href="'+ORT+'holz.webp" x="20" y="142" width="72" height="36"/>'+
      '<g class="feuer-flamme">'+flamme(56, 157, g)+'</g>'+o+'</svg>'; }
};
// Ritter-Helm fürs Team-Foto (UNICORN-294): ohne Grund und ohne Visier, sitzt in der Kamera über den Köpfen, das Gesicht bleibt frei
PIC.helm=function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Ritter-Helm"><image href="'+ORT+'helm.webp" x="16" y="2" width="168" height="194"/></svg>'; };
window.THEMA_BILDER={PIC:PIC, SPUR:{}, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; }).concat(['themen/ritter/landschaft.webp', 'themen/ritter/figuren/dodo.webp', 'themen/ritter/figuren/dodo-mund.webp', 'themen/ritter/figuren/dodo-lider.webp', 'themen/ritter/figuren/rupert.webp', 'themen/ritter/figuren/rupert-mund.webp', 'themen/ritter/figuren/rupert-lider.webp'])};
// Alle Bilder gleich beim Öffnen holen: So liegen sie für unterwegs ohne Internet bereit (der Service Worker hebt sie auf).
if(typeof Image==='function') window.THEMA_BILDER.DATEIEN.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=n; });
})();
