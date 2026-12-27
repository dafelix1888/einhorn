// Bilder der Piraten-Schatzsuche (UNICORN-262, UNICORN-265): gemalte Bilder aus themen/piraten/bilder/ (Figurenblatt: figurenblatt.md).
// Gezeichnet bleiben nur „keiner“ und die Schatzkiste zum Auftippen („truhe“). PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var MEER='#7DD3FC', HOLZ='#A16207', GOLD='#F2B90F', PAPIER='#FDF3D7', TINTE='#334155', KRABBE='#F97316';
var ORT='themen/piraten/bilder/', FOTOS=['flasche','planke','spuren','kugel','krabbe','kniffel','karte','kiste','anker','fisch','krone','moewe','papagei','flossi','sandx','nebel'];
// Gemaltes Bild, quadratisch mit runden Ecken, damit es ganz ins runde Fernrohr passt.
function teil(n, x, y, g){ var id='pk-'+n+'-'+g; return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" rx="'+Math.round(g*.14)+'"/></clipPath>'+
  '<image class="main" href="'+ORT+n+'.webp" x="'+x+'" y="'+y+'" width="'+g+'" height="'+g+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"/>'; }
function foto(n){ return function(){ return teil(n, 0, 0, 200); }; }
var PIC={
  flasche:form('Flaschenpost', foto('flasche')),
  planke:form('Planke über dem Wasser', foto('planke')),
  zeichen:form('Drei Zeichen: Anker, Fisch, Krone', function(){ return teil('anker',6,8,90)+teil('fisch',104,8,90)+teil('krone',55,102,90); }),
  spuren:form('Krabbenspur am Strand', foto('spuren')),
  // Ein Schritt der Krabbe für den Weg im Fernrohr (tour.json „spuren“, UNICORN-455): je vier spitze Beine auf beiden Seiten
  krabbenschritt:form('Krabbenschritt', function(){ return '<path style="fill:var(--ink)" d="M58 78Q59 60 39 38Q43 68 58 78ZM86 78Q92 61 79 35Q75 64 86 78ZM114 78Q125 64 120 34Q107 61 114 78ZM142 78Q157 68 161 38Q140 60 142 78ZM58 122Q43 132 39 162Q59 140 58 122ZM86 122Q75 136 79 165Q92 139 86 122ZM114 122Q107 139 120 166Q125 136 114 122ZM142 122Q140 140 161 162Q157 132 142 122Z"/>'; }),
  kugel:form('Kanonenkugeln und Eimer', foto('kugel')),
  krabbe:form('Kniffel schläft', foto('krabbe')),
  kniffel:form('Kniffel, die Krabbe', foto('kniffel')),
  karte:form('Schatzkarte mit X', foto('karte')),
  kiste:form('Schatzkiste', foto('kiste')),
  // „Graben!“: Sand mit rotem X. Die Kiste kommt erst am Schluss (spiel.endeBild), wenn der Schatz gefunden ist (UNICORN-455)
  sandx:form('Sand mit rotem X und Schaufel', foto('sandx')),
  // Station 3: Nebel über dem gemerkten Zeichen (merken.decke)
  nebel:form('Nebel', foto('nebel')),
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
  anker:form('Zeichen Anker', foto('anker')),
  fisch:form('Zeichen Fisch', foto('fisch')),
  krone:form('Zeichen Krone', foto('krone')),
  // Station 4, „Wer war das?“ (UNICORN-264): drei Verdächtige und „keiner“
  moewe:form('Möwe Mampf', foto('moewe')),
  papagei:form('Papagei Plapper', foto('papagei')),
  flossi:form('Fisch Flossi', foto('flossi')),
  keiner:form('Keiner von denen', function(){ return '<circle class="main" cx="100" cy="100" r="74" fill="'+PAPIER+'" stroke="'+HOLZ+'" stroke-width="5"/>'+
    '<path d="M76 78 Q76 50 100 50 Q126 50 126 76 Q126 94 104 104 V122" fill="none" stroke="'+TINTE+'" stroke-width="14" stroke-linecap="round"/>'+
    '<circle cx="104" cy="148" r="9" fill="'+TINTE+'"/>'; })
};
var SPUR={};
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; })};
// Alle Bilder gleich beim Öffnen holen: So liegen sie für unterwegs ohne Internet bereit (der Service Worker hebt sie auf).
if(typeof Image==='function') FOTOS.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=ORT+n+'.webp'; });
})();
