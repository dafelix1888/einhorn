// Bilder der Piraten-Schatzsuche (UNICORN-262, UNICORN-265): gemalte Bilder aus themen/piraten/bilder/ (Figurenblatt: figurenblatt.md).
// Seit UNICORN-456 auch „keiner“ und die Schatzkiste zum Auftippen („truhe“). PIC[id](farbe) gibt ein SVG zurück.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var MEER='#7DD3FC', HOLZ='#A16207', GOLD='#F2B90F', PAPIER='#FDF3D7', TINTE='#334155', KRABBE='#F97316';
var ORT='themen/piraten/bilder/', FOTOS=['flasche','planke','spuren','kugel','krabbe','kniffel','karte','kiste','anker','fisch','krone','moewe','papagei','flossi','sandx','nebel','keiner','truhe-zu','truhe-offen'];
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
  // n von m Tipps sind getan. Mit jedem Tipp ruckelt die Kiste, aus dem Spalt leuchtet es heller und ein Goldtaler springt heraus. Beim letzten steht sie offen.
  truhe:function(n, m){ n=Math.max(0, n||0); m=m||5; if(n>m) n=m;
    var T=[[122,34],[60,44],[92,20],[150,52],[36,70],[108,46],[76,30]], o='', k, zu=n<m, w=zu && n ? (n%2 ? -2.5 : 2.5) : 0;
    for(k=0;k<n;k++){ var t=T[k%T.length]; o+='<g class="truhe-taler"><circle cx="'+t[0]+'" cy="'+t[1]+'" r="10" fill="#F6C944" stroke="#8A5A1E" stroke-width="2"/><circle cx="'+t[0]+'" cy="'+t[1]+'" r="6" fill="#FBE08A" stroke="#C98F1F" stroke-width="1.5"/></g>'; }
    return '<svg class="pic truhe'+(zu ? '' : ' offen')+'" viewBox="0 0 200 200" role="img" aria-label="Schatzkiste, '+(zu ? n+' von '+m+' Mal getippt' : 'offen')+'">'+
      teil(zu ? 'truhe-zu' : 'truhe-offen', 0, 0, 200).replace('<image ', w ? '<image transform="rotate('+w+' 100 156)" ' : '<image ')+
      (zu && n ? '<ellipse class="truhe-licht" cx="100" cy="98" rx="'+(56+n*5)+'" ry="'+(3+n*2)+'" fill="#FFE58A" opacity="'+(.35+.4*n/m).toFixed(2)+'"/>' : '')+o+'</svg>'; },
  // Station 3, „Zeichen im Nebel“ (UNICORN-264): je ein Schild wie in den Druckvorlagen
  anker:form('Zeichen Anker', foto('anker')),
  fisch:form('Zeichen Fisch', foto('fisch')),
  krone:form('Zeichen Krone', foto('krone')),
  // Station 4, „Wer war das?“ (UNICORN-264): drei Verdächtige und „keiner“
  moewe:form('Möwe Mampf', foto('moewe')),
  papagei:form('Papagei Plapper', foto('papagei')),
  flossi:form('Fisch Flossi', foto('flossi')),
  keiner:form('Keiner von denen', foto('keiner'))
};
var SPUR={};
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR, DATEIEN:FOTOS.map(function(n){ return ORT+n+'.webp'; }).concat(['themen/piraten/landschaft.webp', 'themen/piraten/figuren/kringel.webp', 'themen/piraten/figuren/kringel-mund.webp', 'themen/piraten/figuren/kringel-lider.webp'])};
// Alle Bilder gleich beim Öffnen holen: So liegen sie für unterwegs ohne Internet bereit (der Service Worker hebt sie auf).
if(typeof Image==='function') window.THEMA_BILDER.DATEIEN.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=n; });
})();
