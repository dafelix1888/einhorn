// Bilder der Detektiv-Schatzsuche (UNICORN-397): gemalte Bilder aus themen/detektiv/bilder/ (Figurenblatt: figurenblatt.md).
// Gezeichnet bleibt nur die Detektiv-Mütze fürs Team-Foto. Das Schloss (Station 5, „digital“) ist seit UNICORN-336 gemalt: schloss-zu, schloss-auf. PIC[id](farbe) gibt ein SVG zurück.
// Krümel am Kragen und der blaue Schlafanzug der Kommissarin sind schon auf dem ersten Bild zu sehen: Das ist die Spur zur Lösung.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var TINTE='#1F2937', TEIG='#D9954A', MANTEL='#A8623A', KARO='#7C3F1D', DOSE='#DC5B45';
var STRICH=' fill="none" stroke-linecap="round" stroke-linejoin="round"';
var ORT='themen/detektiv/bilder/', FOTOS=['leer','spur','kruemelspur','abdruck','schnecke','welle','herz','beschlagen','samtpfote','glitzi','schleich','code','faden','gaehnt','dieb','staunt','lacht','dose','keks','schloss-zu','schloss-auf'];
// Gemaltes Bild, quadratisch mit runden Ecken, damit es ganz in die runde Lupe passt.
function teil(n, x, y, g){ var id='dt-'+n+'-'+x+'-'+y+'-'+g; return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" rx="'+Math.round(g*.14)+'"/></clipPath>'+
  '<image class="main" href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"/>'; }
function foto(n){ return function(){ return teil(n, 0, 0, 200); }; }
function keks(x, y, g){ return '<image class="keks" href="'+ORT+'keks.webp" x="'+(x-g/2)+'" y="'+(y-g/2)+'" width="'+g+'" height="'+g+'"/>'; }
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
  // Geheimcode in „digital“: oben der Code, unten das gemalte Schloss. Nach m Tipps springt es auf, je Tipp leuchtet ein Punkt.
  schloss:function(n, m){ n=Math.max(0, n||0); m=m||3; var auf=n>=m, p='', k;
    for(k=0;k<m;k++) p+='<circle cx="'+(100+(k-(m-1)/2)*20)+'" cy="188" r="7" fill="'+(k<n ? '#F2B90F' : '#fff')+'" stroke="'+TINTE+'" stroke-width="2.5"/>';
    return '<svg class="pic schloss'+(auf ? ' auf' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Klatschen, klatschen, stampfen. Das Schloss ist '+(auf ? 'offen' : 'zu')+'"><rect width="200" height="200" rx="14" fill="#FDEECF"/>'+
      teil('code', 58, 0, 84)+teil(auf ? 'schloss-auf' : 'schloss-zu', 46, 72, 108)+p+'</svg>'; },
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
window.THEMA_BILDER={PIC:PIC, SPUR:{}, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; }).concat(['themen/detektiv/landschaft.webp', 'themen/detektiv/figuren/schnuffel.svg'])};
// Bilder vorladen, damit sie in der Lupe gleich da sind
if(typeof Image==='function') FOTOS.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=ORT+n+'.webp'; });
})();
