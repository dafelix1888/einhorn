// Bilder der Detektiv-Schatzsuche (UNICORN-397): gemalte Bilder aus themen/detektiv/bilder/ (Figurenblatt: figurenblatt.md).
// Gezeichnet bleiben nur die Detektiv-Mütze fürs Team-Foto und das Schloss. PIC[id](farbe) gibt ein SVG zurück.
// Krümel am Kragen und der blaue Schlafanzug der Kommissarin sind schon auf dem ersten Bild zu sehen: Das ist die Spur zur Lösung.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var TINTE='#1F2937', TEIG='#D9954A', BLAU='#3B82F6', MANTEL='#A8623A', KARO='#7C3F1D', HAUT='#F6CFAE', DOSE='#DC5B45';
var STRICH=' fill="none" stroke-linecap="round" stroke-linejoin="round"';
var ORT='themen/detektiv/bilder/', FOTOS=['leer','spur','kruemelspur','abdruck','schnecke','welle','herz','beschlagen','samtpfote','glitzi','schleich','code','faden','gaehnt','dieb','staunt','lacht','dose','keks'];
// Gemaltes Bild, quadratisch mit runden Ecken, damit es ganz in die runde Lupe passt.
function teil(n, x, y, g){ var id='dt-'+n+'-'+x+'-'+y+'-'+g; return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" rx="'+Math.round(g*.14)+'"/></clipPath>'+
  '<image class="main" href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"/>'; }
function foto(n){ return function(){ return teil(n, 0, 0, 200); }; }
function keks(x, y, g){ return '<image class="keks" href="'+ORT+'keks.webp" x="'+(x-g/2)+'" y="'+(y-g/2)+'" width="'+g+'" height="'+g+'"/>'; }
function hand(x, y){ return '<g transform="translate('+x+' '+y+')" fill="'+HAUT+'" stroke="'+TINTE+'" stroke-width="3" stroke-linejoin="round"><path d="M-18 22 V-4 Q-18 -10 -13 -10 Q-9 -10 -9 -4 V-22 Q-9 -28 -4 -28 Q1 -28 1 -22 V-26 Q1 -32 6 -32 Q11 -32 11 -26 V-18 Q11 -23 16 -23 Q20 -23 20 -17 V14 Q20 32 1 32 Q-12 32 -18 22Z"/></g>'; }
function ganz(x, y, g, o){ return '<g transform="translate('+x+' '+y+') scale('+g+')">'+o+'</g>'; }
var PIC={
  leer:form('Kommissarin Krümel mit der leeren Keksdose', foto('leer')),
  // n = wie oft Schnuffel angetippt ist (antippen): Dann bellt er, zu sehen an den Strichen vor der Schnauze
  spur:form('Krümelspur, am Ende ein Keks. Dackel Schnuffel schnuppert', function(n){ return teil('spur', 0, 0, 200)+(n ? '<path class="wuff" d="M104 126 l14 -8 M106 140 h16 M104 154 l14 7" stroke="'+DOSE+'" stroke-width="5"'+STRICH+'/>' : ''); }),
  kruemelspur:form('Krümel', foto('kruemelspur')),
  // Detektiv-Mütze für das Team-Foto: ohne Grund, das Gesicht bleibt frei
  muetze:form('Detektiv-Mütze', function(){ return '<path class="main" d="M36 120 Q36 34 100 32 Q164 34 164 120Z" fill="'+MANTEL+'"/><path d="M68 40 Q58 80 62 120 M132 40 Q142 80 138 120 M42 80 H158" stroke="'+KARO+'" stroke-width="7" fill="none"/><circle cx="100" cy="32" r="10" fill="'+KARO+'"/><path d="M22 126 Q100 96 178 126 Q186 140 170 142 Q100 116 30 142 Q14 140 22 126Z" fill="'+KARO+'"/>'; }),
  abdruck:form('Fingerabdruck mit einer Schnecken-Linie in der Mitte', foto('abdruck')),
  schnecke:form('Abdruck mit einer Schnecke', foto('schnecke')),
  welle:form('Abdruck mit einer Welle', foto('welle')),
  herz:form('Abdruck mit einem Herz', foto('herz')),
  // Die beschlagene Lupe: liegt über dem Abdruck, bis die Kinder gewählt haben (merken.decke)
  beschlagen:form('Beschlagene Lupe', foto('beschlagen')),
  verdaechtige:form('Drei Verdächtige: Kater Samtpfote, Elster Glitzi und Schnecke Schleich', function(){ return teil('samtpfote',6,8,90)+teil('glitzi',104,8,90)+teil('schleich',55,102,90); }),
  samtpfote:form('Kater Samtpfote', foto('samtpfote')),
  glitzi:form('Elster Glitzi', foto('glitzi')),
  schleich:form('Schnecke Schleich', foto('schleich')),
  keiner:form('Keiner von denen', function(){ return teil('samtpfote',6,8,90)+teil('glitzi',104,8,90)+teil('schleich',55,102,90)+'<path class="main" d="M36 36 L164 164 M164 36 L36 164" stroke="'+DOSE+'" stroke-width="13"'+STRICH+'/>'; }),
  code:form('Geheimcode: klatschen, klatschen, stampfen', foto('code')),
  // Geheimcode in „digital“: oben der Code, unten das Schloss. Nach m Tipps springt es auf, je Tipp leuchtet ein Punkt.
  schloss:function(n, m){ n=Math.max(0, n||0); m=m||3; var auf=n>=m, p='', k;
    for(k=0;k<m;k++) p+='<circle cx="'+(100+(k-(m-1)/2)*20)+'" cy="158" r="7" fill="'+(k<n ? '#F2B90F' : '#fff')+'" stroke="'+TINTE+'" stroke-width="2.5"/>';
    return '<svg class="pic schloss'+(auf ? ' auf' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Klatschen, klatschen, stampfen. Das Schloss ist '+(auf ? 'offen' : 'zu')+'"><rect width="200" height="200" rx="14" fill="#FDF3D7"/>'+
      ganz(44, 50, .8, hand(0, 0))+ganz(100, 50, .8, hand(0, 0))+'<path d="M144 28 V46 Q144 64 158 64 H188 Q192 50 176 46 Q168 44 166 28Z" fill="'+BLAU+'" stroke="'+TINTE+'" stroke-width="3" stroke-linejoin="round"/>'+
      '<path d="'+(auf ? 'M126 122 V102 Q126 78 100 78 Q74 78 74 98 V102' : 'M74 122 V108 Q74 84 100 84 Q126 84 126 108 V122')+'" stroke="'+TINTE+'" stroke-width="11"'+STRICH+'/><rect class="main" x="58" y="118" width="84" height="64" rx="12" fill="#E0A030" stroke="'+TINTE+'" stroke-width="4"/>'+p+'</svg>'; },
  faden:form('Ein blauer Faden, am Ende ein Keks', foto('faden')),
  beweise:form('Vier Spuren: Krümel, Schnecken-Linie, blauer Faden und ein Gähnen', function(){ return teil('kruemelspur',6,6,90)+teil('schnecke',104,6,90)+teil('faden',6,104,90)+teil('gaehnt',104,104,90); }),
  // n = angetippt (tippen): Die Kommissarin staunt, zu sehen an den Strichen um sie herum
  dieb:form('Kommissarin Krümel ganz groß, mit Krümeln am Kragen und blauem Schlafanzug. Schnuffel stupst sie an', function(n){ return teil('dieb', 0, 0, 200)+(n ? '<path d="M30 40 l-12 -10 M24 64 h-15 M170 40 l12 -10 M176 64 h15" stroke="'+TEIG+'" stroke-width="6"'+STRICH+'/>' : ''); }),
  staunt:form('Kommissarin Krümel staunt', foto('staunt')),
  lacht:form('Kommissarin Krümel und Schnuffel lachen', foto('lacht')),
  // Die Keksdose am Schluss der Fassung „digital“ (Baustein „bunt“): n von m Keksen liegen auf der Dose, beim letzten ist sie voll.
  dose:function(n, m){ n=Math.max(0, n||0); m=m||7; if(n>m) n=m;
    var P=[[62,100],[98,100],[80,92],[66,76],[94,76],[80,62],[80,46]], o='', k;
    for(k=0;k<n;k++) o+=keks(P[k%P.length][0], P[k%P.length][1], 40);
    return '<svg class="pic dose'+(n>=m ? ' voll' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Keksdose, '+(n>=m ? 'alle Kekse sind wieder da' : n+' von '+m+' Keksen')+'">'+teil('dose', 0, 0, 200)+o+(n>=m ? '<path d="M24 60 l-8 -10 M20 84 h-13 M176 60 l8 -10 M180 84 h13" stroke="#F2B90F" stroke-width="6"'+STRICH+'/>' : '')+'</svg>'; }
};
window.THEMA_BILDER={PIC:PIC, SPUR:{}, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; })};
// Bilder vorladen, damit sie in der Lupe gleich da sind
if(typeof Image==='function') FOTOS.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=ORT+n+'.webp'; });
})();
