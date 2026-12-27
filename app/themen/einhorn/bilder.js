// Bilder der Einhorn-Stationen im Spiegel (UNICORN-247, Teil 1 von UNICORN-16).
// tour-laden.js lädt diese Datei vor dem Start, spiel.html übernimmt window.THEMA_BILDER als PIC und SPUR.
// Ein neues Thema legt eine eigene bilder.js an: PIC[id](farbe) gibt ein SVG zurück, SPUR[id] ein <g>-Stück.
// Farben als CSS-Variablen der Engine: css('--rot') = var(--rot).
(function(){
'use strict';
var PIC={}, SPUR={};
function css(v){ return 'var('+v+')'; }
// Gemalte Bilder (UNICORN-456) aus themen/einhorn/bilder/, wie bei Piraten, Dino und Ritter. Quadratisch mit runden Ecken, damit sie den Spiegel füllen.
var ORT='themen/einhorn/bilder/', FOTOS=['erdbeere','erdbeere-blau','sonne','sonne-gruen','frosch','frosch-lila','moehre','elefant','kuh','fuchs','horn','einhorn','hufe','spur-fuchs','spur-ente','spur-hase','bau-bunt','bau-grau'], nr=0;
function teil(n, mehr){ var id='eh-'+n+'-'+(++nr); return '<clipPath id="'+id+'"><rect width="200" height="200" rx="28"/></clipPath><image class="main" href="'+ORT+n+'.webp" width="200" height="200" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+id+')"'+(mehr||'')+'/>'; }
function bild(name, n){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+teil(n)+'</svg>'; }
function ist(c, farbe){ return String(c||'').indexOf(farbe)>=0; }
// Fridolins Bau: sieben Streifen, außen nach innen. Maße der gemalten Bögen: Mitte unten (99,154), Halbachsen waagrecht und senkrecht.
var BAU=[[82,115.5],[72.6,103.5],[63.4,92.8],[54.4,82],[45.2,70.6],[35.2,59.6],[25.8,49.4],[16.6,39.5]], BX=99, BY=154;
function halb(a){ return 'M'+(BX-a[0])+' '+BY+' A'+a[0]+' '+a[1]+' 0 0 1 '+(BX+a[0])+' '+BY; }
Object.assign(PIC, {
  // Farbe falsch und richtig: Die falsche Fassung ist dasselbe Bild, nur umgefärbt
  erdbeere:function(c){ return bild('Erdbeere', ist(c,'blau') ? 'erdbeere-blau' : 'erdbeere'); },
  sonne:function(c){ return bild('Sonne', ist(c,'gruen') ? 'sonne-gruen' : 'sonne'); },
  frosch:function(c){ return bild('Frosch', ist(c,'lila') ? 'frosch-lila' : 'frosch'); },
  // Quatschbilder an Station 4: Es gibt sie nur in der falschen Farbe
  moehre:function(){ return bild('Möhre', 'moehre'); },
  elefant:function(){ return bild('Elefant', 'elefant'); },
  kuh:function(){ return bild('Kuh', 'kuh'); },
  fuchs:function(){ return bild('Fuchs Fridolin mit Einhorn-Horn', 'fuchs'); },
  einhorn:function(){ return bild('Funkel, das Einhorn', 'einhorn'); },
  // Funkel ohne Grund: für den Rahmen vom Gruppenfoto, den Kompass und zu Hause
  figur:function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Funkel, das Einhorn"><image href="themen/einhorn/figuren/funkel.webp" width="200" height="200"/></svg>'; },
  horn:function(){ return bild('Funkels Horn', 'horn'); },
  // Horn ohne Grund, zum Ausschneiden (papier.json „selbst“)
  hornfrei:function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Funkels Horn"><image href="'+ORT+'horn-frei.webp" x="44.1" y="5" width="111.9" height="190"/></svg>'; },
  hufe:function(){ return bild('Hufspuren', 'hufe'); },
  pfote:function(){ return bild('Kleine Pfote', 'spur-fuchs'); },
  // Kleine Stempel für den Weg im Spiegel (Spuren unterwegs), ohne Grund
  hufstempel:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Hufspuren"><path d="M62 168 V96 A38 44 0 0 1 138 96 V168" fill="none" stroke="#5A3F2B" stroke-width="26" stroke-linecap="round"/></svg>'; },
  pfotenstempel:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Kleine Pfote"><g fill="#5A3F2B"><path d="M100 100 C126 100 146 124 146 142 C146 160 128 166 100 160 C72 166 54 160 54 142 C54 124 74 100 100 100Z"/><ellipse cx="50" cy="92" rx="14" ry="20" transform="rotate(-24 50 92)"/><ellipse cx="82" cy="62" rx="15" ry="22" transform="rotate(-6 82 62)"/><ellipse cx="118" cy="62" rx="15" ry="22" transform="rotate(6 118 62)"/><ellipse cx="150" cy="92" rx="14" ry="20" transform="rotate(24 150 92)"/></g></svg>'; },
  // Schluss mit echtem Schatz (spiel.endeBild, UNICORN-455): der Bau ist bunt
  baubunt:function(){ return PIC.bau(7, 7); },
  // Der Bau als Ausmalbild auf Papier: nur Linien und helle Flächen, damit man mit Stiften darüber malen kann (papier.json „malblatt“)
  bauausmalen:function(){ var o='', k, r; for(k=0;k<7;k++){ r=92-k*(64/7); o+='<path class="bau-teil" d="M'+(100-r).toFixed(1)+' 176 A'+r.toFixed(1)+' '+r.toFixed(1)+' 0 0 1 '+(100+r).toFixed(1)+' 176Z" fill="'+(k%2 ? '#FBFAFC' : '#F3F0F6')+'" stroke="#6B4A36" stroke-width="1.1" stroke-linejoin="round"/>'; }
    return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Fridolins Bau zum Ausmalen">'+o+'<path fill="#5A4036" d="M76 176 A24 26 0 0 1 124 176Z"/><path d="M4 178 Q100 173 196 178" fill="none" stroke="#6B4A36" stroke-width="3" stroke-linecap="round"/></svg>'; },
  // Fridolins Bau zum Bunt-Tippen (UNICORN-274): n von m Streifen sind schon bunt, der Rest ist grau. Das bunte Bild liegt über dem grauen, je Streifen ein Ausschnitt.
  bau:function(n, m){ n=Math.max(0, n||0); m=m||7; var o='', k, id=++nr;
    for(k=0;k<m;k++) o+='<clipPath id="bau-'+id+'-'+k+'"><path clip-rule="evenodd" d="'+halb(BAU[Math.min(k,6)])+'Z '+halb(BAU[Math.min(k+1,7)])+'Z"/></clipPath><image class="bau-teil'+(k<n ? ' bunt' : '')+'" href="'+ORT+'bau-bunt.webp" width="200" height="200" clip-path="url(#bau-'+id+'-'+k+')"'+(k<n ? '' : ' visibility="hidden"')+'/>';
    return '<svg class="pic bau" viewBox="0 0 200 200" role="img" aria-label="Fridolins Bau, '+n+' von '+m+' Streifen sind bunt">'+(n>=m ? teil('bau-bunt')+o : teil('bau-grau')+o)+
      (n>=m ? '<g fill="#F2B90F"><circle cx="36" cy="40" r="5"/><circle cx="166" cy="44" r="4"/><circle cx="100" cy="20" r="6"/><circle cx="62" cy="24" r="3.5"/><circle cx="140" cy="26" r="3.5"/></g>' : '')+'</svg>'; }
});
// Drei Spuren zum Vergleichen an Station 5: gemalt im Sand
Object.assign(SPUR, {
  fuchs:'<g>'+teil('spur-fuchs')+'</g>',
  ente:'<g>'+teil('spur-ente')+'</g>',
  hase:'<g>'+teil('spur-hase')+'</g>'
});
// Fortschritt (UNICORN-248, Teil 2 von UNICORN-16): was gesammelt wird und wie es aussieht.
// Die Engine kennt nur funde (Reihenfolge), farbe (CSS-Variable je Fund), svg(found, such, cls) und die Texte.
// Beim Einhorn: fünf Farben, jede Farbe sind zwei benachbarte Holzbögen, der innerste ist der volle Kern.
var FUNDE=['rot','gelb','gruen','blau','lila'];           // außen nach innen
var PAARE={rot:['--rot','--rotorange'], gelb:['--orange','--gelb'], gruen:['--hellgruen','--gruen'], blau:['--tuerkis','--blau'], lila:['--indigo','--kern']};
var FORTSCHRITT={
  funde:FUNDE,
  farbe:{rot:'--rot',gelb:'--gelb',gruen:'--gruen',blau:'--blau',lila:'--indigo'},
  svg:function(found, such, cls){
    found=found||{};
    var out='<svg class="'+(cls||'bogen')+'" viewBox="0 0 300 165" role="img" aria-label="Funkels Regenbogen"><title>Funkels Regenbogen</title>', n=0;
    FUNDE.forEach(function(a){
      PAARE[a].forEach(function(farbe){
        var kern=n===9, r=kern ? 14 : 137-n*13, c='arc '+a+(kern?' kern':'')+(found[a]?' da':'')+(such===a&&!found[a]?' such':'');
        out+='<path class="'+c+'" style="--c:'+css(farbe)+'" d="M'+(150-r)+' 152 A'+r+' '+r+' 0 0 1 '+(150+r)+' 152"/>';
        n++;
      });
    });
    return out+'</svg>';
  },
  wort:/Regenbogen|Bögen|Bogen/,                        // bei diesem Wort in der Erzählung schwebt der Fortschritt ein
  text:{
    kopf:function(n, m){ return 'Regenbogen: '+n+' von '+m+' Bögen gefunden'; },
    schweben:function(n, m){ return n>=m ? '<b>Alle '+m+' Farben sind zurück!</b>' : '<b>'+n+' von '+m+' Farben</b> sind zurück. Noch '+(m-n)+'.'; },
    ganz:'Der Regenbogen ist ganz!'
  }
};
// Schmuck oben im Foto-Rahmen (UNICORN-256): neun Bögen, an der kürzeren Seite bemessen. farbe(v) liest eine CSS-Variable.
function FOTO_OBEN(w, h, farbe){
  var m=Math.min(w,h), r0=m*0.26, cx=w/2, cy=m*0.30, sw=r0*0.075, out='';
  ['--rot','--rotorange','--orange','--gelb','--hellgruen','--gruen','--tuerkis','--blau','--indigo'].forEach(function(f,i){ var r=r0-i*sw*1.15; out+='<path d="M'+(cx-r)+' '+cy+' A'+r+' '+r+' 0 0 1 '+(cx+r)+' '+cy+'" fill="none" stroke="'+farbe(f)+'" stroke-width="'+sw+'" stroke-linecap="round"/>'; });
  return out;
}
// Für unterwegs ohne Internet: Stationsbilder, Landschaft, Funkel und die sechs Erzähler mit ihren Mund- und Lidstufen
var FIG='themen/einhorn/figuren/', DATEIEN=FOTOS.map(function(n){ return ORT+n+'.webp'; }).concat(['themen/einhorn/landschaft.webp', FIG+'funkel.webp', FIG+'funkel-mund.webp', FIG+'funkel-lider.webp']);
['kakapups','rudi','alfonso','bruno','charly','dagobert'].forEach(function(n){ DATEIEN.push(FIG+n+'.webp', FIG+n+'-mund.webp', FIG+n+'-lider.webp'); });
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR, FORTSCHRITT:FORTSCHRITT, FOTO_OBEN:FOTO_OBEN, DATEIEN:DATEIEN};
// Alle Bilder gleich beim Öffnen holen: So liegen sie für unterwegs ohne Internet bereit (der Service Worker hebt sie auf).
if(typeof Image==='function') DATEIEN.forEach(function(n){ var b=new Image(); b.decoding='async'; b.src=n; });
})();
