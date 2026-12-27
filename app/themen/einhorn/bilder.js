// Bilder der Einhorn-Stationen im Spiegel (UNICORN-247, Teil 1 von UNICORN-16).
// tour-laden.js lädt diese Datei vor dem Start, spiel.html übernimmt window.THEMA_BILDER als PIC und SPUR.
// Ein neues Thema legt eine eigene bilder.js an: PIC[id](farbe) gibt ein SVG zurück, SPUR[id] ein <g>-Stück.
// Farben als CSS-Variablen der Engine: css('--rot') = var(--rot).
(function(){
'use strict';
var PIC={}, SPUR={};
function css(v){ return 'var('+v+')'; }
function strahlen(){ var s=''; for(var k=0;k<12;k++) s+='<rect x="94" y="10" width="12" height="30" rx="6" transform="rotate('+(k*30)+' 100 100)"/>'; return s; }
Object.assign(PIC, {
  erdbeere:function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Erdbeere">'+
    '<path class="main" style="fill:'+c+'" d="M100 64 C150 40 182 88 164 126 C150 156 120 182 100 188 C80 182 50 156 36 126 C18 88 50 40 100 64Z"/>'+
    '<g fill="#FFF3B0"><ellipse cx="76" cy="100" rx="4" ry="6"/><ellipse cx="124" cy="100" rx="4" ry="6"/><ellipse cx="100" cy="116" rx="4" ry="6"/><ellipse cx="66" cy="128" rx="4" ry="6"/><ellipse cx="134" cy="128" rx="4" ry="6"/><ellipse cx="86" cy="144" rx="4" ry="6"/><ellipse cx="114" cy="144" rx="4" ry="6"/><ellipse cx="100" cy="166" rx="4" ry="6"/></g>'+
    '<path fill="#2E8B3D" stroke="#2E8B3D" stroke-width="8" stroke-linejoin="round" d="M100 66 L62 46 L88 46 L100 18 L112 46 L138 46Z"/></svg>'; },
  // Schluss mit echtem Schatz (spiel.endeBild, UNICORN-455): der Bau ist bunt. So steht neben der Funkel am Rand keine zweite im Spiegel.
  baubunt:function(){ return PIC.bau(7, 7); },
  // Fridolins Bau zum Bunt-Tippen (UNICORN-274): n von m Streifen sind schon bunt, der Rest ist grau.
  bau:function(n, m){ n=n||0; m=m||7;
    var F=['--rot','--orange','--gelb','--hellgruen','--tuerkis','--blau','--indigo'], o='', k, r;
    for(k=0;k<m;k++){ r=92-k*(64/m); o+='<path class="bau-teil'+(k<n ? ' bunt' : '')+'" style="fill:'+(k<n ? css(F[k%F.length]) : (k%2 ? '#B9B6C2' : '#A7A3B3'))+'" d="M'+(100-r)+' 176 A'+r+' '+r+' 0 0 1 '+(100+r)+' 176Z"/>'; }
    return '<svg class="pic bau" viewBox="0 0 200 200" role="img" aria-label="Fridolins Bau, '+n+' von '+m+' Streifen sind bunt">'+o+
      '<path fill="#3A3048" d="M76 176 A24 26 0 0 1 124 176Z"/><rect x="4" y="174" width="192" height="10" rx="5" fill="'+(n>=m ? '#2E8B3D' : '#8E8A99')+'"/>'+
      (n>=m ? '<g fill="#F2B90F"><circle cx="36" cy="52" r="5"/><circle cx="166" cy="60" r="4"/><circle cx="100" cy="30" r="6"/><circle cx="62" cy="34" r="3.5"/><circle cx="140" cy="36" r="3.5"/></g>' : '')+'</svg>'; },
  sonne:function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Sonne">'+
    '<g class="main" style="fill:'+c+'"><circle cx="100" cy="100" r="46"/>'+strahlen()+'</g>'+
    '<circle class="inkfill" cx="84" cy="92" r="5.5"/><circle class="inkfill" cx="116" cy="92" r="5.5"/><path class="inkline" d="M82 110 Q100 128 118 110"/></svg>'; },
  frosch:function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Frosch">'+
    '<g class="main" style="fill:'+c+'"><ellipse cx="100" cy="124" rx="70" ry="52"/><circle cx="64" cy="74" r="27"/><circle cx="136" cy="74" r="27"/></g>'+
    '<circle cx="64" cy="72" r="16" fill="#fff"/><circle cx="136" cy="72" r="16" fill="#fff"/><circle class="inkfill" cx="67" cy="74" r="7.5"/><circle class="inkfill" cx="133" cy="74" r="7.5"/>'+
    '<circle class="inkfill" cx="92" cy="110" r="2.6"/><circle class="inkfill" cx="108" cy="110" r="2.6"/><path class="inkline" d="M60 130 Q100 164 140 130"/></svg>'; },
  fuchs:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Fuchs Fridolin mit Einhorn-Horn">'+
    '<path fill="#E9772B" stroke="#E9772B" stroke-width="8" stroke-linejoin="round" d="M40 78 L50 30 L86 66Z M160 78 L150 30 L114 66Z"/>'+
    '<path fill="#3A2A22" d="M54 62 L56 44 L70 60Z M146 62 L144 44 L130 60Z"/>'+
    '<path fill="#E9772B" stroke="#E9772B" stroke-width="8" stroke-linejoin="round" d="M36 78 Q100 52 164 78 L100 184Z"/>'+
    '<path fill="#fff" d="M38 84 L100 184 L82 122Z M162 84 L100 184 L118 122Z"/>'+
    '<circle class="inkfill" cx="78" cy="104" r="7"/><circle class="inkfill" cx="122" cy="104" r="7"/><circle class="inkfill" cx="100" cy="180" r="9"/>'+
    '<path style="fill:'+css('--gold-a')+';stroke:'+css('--gold-b')+'" stroke-width="3" stroke-linejoin="round" d="M100 4 L88 66 L112 66Z"/>'+
    '<path fill="none" style="stroke:'+css('--gold-b')+'" stroke-width="3" stroke-linecap="round" d="M96 28 L104 34 M93 44 L107 52"/></svg>'; },
  moehre:function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Möhre">'+
    '<path fill="#2E8B3D" stroke="#2E8B3D" stroke-width="7" stroke-linejoin="round" d="M100 58 L78 18 L96 38 L100 10 L104 38 L122 18Z"/>'+
    '<path class="main" style="fill:'+c+'" d="M64 66 Q100 44 136 66 C134 112 118 160 100 192 C82 160 66 112 64 66Z"/>'+
    '<path fill="none" stroke="rgba(36,26,61,.28)" stroke-width="4" stroke-linecap="round" d="M78 90 H98 M104 118 H124 M86 144 H102"/></svg>'; },
  elefant:function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Elefant">'+
    '<g class="main" style="fill:'+c+'"><circle cx="42" cy="88" r="36"/><circle cx="158" cy="88" r="36"/><circle cx="100" cy="94" r="50"/></g>'+
    '<path d="M100 128 Q96 172 118 180" style="fill:none;stroke:'+c+'" stroke-width="26" stroke-linecap="round"/>'+
    '<circle cx="42" cy="88" r="20" fill="rgba(255,255,255,.38)"/><circle cx="158" cy="88" r="20" fill="rgba(255,255,255,.38)"/>'+
    '<circle class="inkfill" cx="82" cy="88" r="6.5"/><circle class="inkfill" cx="118" cy="88" r="6.5"/></svg>'; },
  kuh:function(){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="Kuh">'+
    '<defs><pattern id="karo" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#fff"/><rect width="14" height="14" style="fill:'+css('--rot')+'"/><rect x="14" y="14" width="14" height="14" style="fill:'+css('--rot')+'"/></pattern></defs>'+
    '<path d="M74 46 Q66 26 82 22 M126 46 Q134 26 118 22" fill="none" style="stroke:'+css('--gold-b')+'" stroke-width="8" stroke-linecap="round"/>'+
    '<ellipse cx="44" cy="72" rx="24" ry="13" transform="rotate(-24 44 72)" fill="url(#karo)" style="stroke:'+css('--ink')+'" stroke-width="3"/>'+
    '<ellipse cx="156" cy="72" rx="24" ry="13" transform="rotate(24 156 72)" fill="url(#karo)" style="stroke:'+css('--ink')+'" stroke-width="3"/>'+
    '<path d="M60 80 Q60 42 100 42 Q140 42 140 80 L134 142 Q132 152 100 152 Q68 152 66 142Z" fill="url(#karo)" style="stroke:'+css('--ink')+'" stroke-width="3" stroke-linejoin="round"/>'+
    '<ellipse cx="100" cy="152" rx="42" ry="29" fill="#F9D9E8" style="stroke:'+css('--ink')+'" stroke-width="3"/><ellipse class="inkfill" cx="86" cy="152" rx="5" ry="7"/><ellipse class="inkfill" cx="114" cy="152" rx="5" ry="7"/>'+
    '<circle class="inkfill" cx="82" cy="92" r="7"/><circle class="inkfill" cx="118" cy="92" r="7"/></svg>'; },
  einhorn:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Funkel zeigt mit dem Horn zum Ziel">'+
    '<circle cx="58" cy="86" r="17" style="fill:'+css('--rot')+'"/><circle cx="50" cy="110" r="16" style="fill:'+css('--gelb')+'"/><circle cx="50" cy="134" r="15" style="fill:'+css('--gruen')+'"/><circle cx="56" cy="156" r="13" style="fill:'+css('--blau')+'"/>'+
    '<path d="M66 78 L60 38 L90 64Z M134 78 L140 38 L110 64Z" fill="#fff" style="stroke:'+css('--ink')+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="M70 66 L67 50 L80 62Z M130 66 L133 50 L120 62Z" fill="#F4B6D2"/>'+
    '<path d="M100 2 L87 62 L113 62Z" style="fill:'+css('--gold-a')+';stroke:'+css('--gold-b')+'" stroke-width="3.5" stroke-linejoin="round"/>'+
    '<path d="M96 24 L104 30 M93 40 L108 48" fill="none" style="stroke:'+css('--gold-b')+'" stroke-width="3" stroke-linecap="round"/>'+
    '<path d="M62 84 Q62 58 100 58 Q138 58 138 84 L132 150 Q130 190 100 190 Q70 190 68 150Z" fill="#fff" style="stroke:'+css('--ink')+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<circle cx="88" cy="70" r="13" style="fill:'+css('--lila')+'"/><circle cx="108" cy="72" r="10" style="fill:'+css('--lila')+'"/>'+
    '<ellipse cx="100" cy="162" rx="27" ry="22" fill="#F9D9E8"/><ellipse class="inkfill" cx="90" cy="162" rx="3.5" ry="5"/><ellipse class="inkfill" cx="110" cy="162" rx="3.5" ry="5"/>'+
    '<circle class="inkfill" cx="82" cy="112" r="8"/><circle class="inkfill" cx="118" cy="112" r="8"/><circle cx="85" cy="109" r="2.6" fill="#fff"/><circle cx="121" cy="109" r="2.6" fill="#fff"/>'+
    '<circle cx="74" cy="132" r="7" fill="#F4B6D2" opacity=".7"/><circle cx="126" cy="132" r="7" fill="#F4B6D2" opacity=".7"/></svg>'; },
  horn:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Funkels Horn">'+
    '<path style="fill:'+css('--gold-a')+';stroke:'+css('--gold-b')+'" stroke-width="5" stroke-linejoin="round" d="M104 18 L64 176 Q100 192 136 176Z"/>'+
    '<path fill="none" style="stroke:'+css('--gold-b')+'" stroke-width="5" stroke-linecap="round" d="M96 62 L113 72 M88 96 L120 110 M79 130 L127 148"/>'+
    stern(44,58,16,'--lila')+stern(160,84,13,'--blau')+stern(38,138,11,'--rot')+stern(166,150,9,'--gruen')+'</svg>'; },
  hufe:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Hufspuren"><g fill="none" style="stroke:'+css('--ink')+'" stroke-width="16" stroke-linecap="round">'+
    '<path d="M42 62 C34 100 46 124 66 124 C86 124 98 100 90 62"/><path d="M112 96 C104 134 116 158 136 158 C156 158 168 134 160 96"/></g></svg>'; },
  pfote:function(){ return '<svg viewBox="0 0 200 200" role="img" aria-label="Kleine Pfote">'+SPUR.fuchs.replace('<g>','<g style="fill:'+css('--ink')+'">')+'</svg>'; }
});
function stern(x,y,s,farbe){
  return '<path style="fill:'+css(farbe)+'" d="M'+x+' '+(y-s)+' Q'+x+' '+y+' '+(x+s)+' '+y+' Q'+x+' '+y+' '+x+' '+(y+s)+' Q'+x+' '+y+' '+(x-s)+' '+y+' Q'+x+' '+y+' '+x+' '+(y-s)+'Z"/>';
}
Object.assign(SPUR, {
  fuchs:'<g><ellipse cx="100" cy="132" rx="34" ry="28"/><ellipse cx="56" cy="92" rx="13" ry="18" transform="rotate(-22 56 92)"/><ellipse cx="86" cy="66" rx="13" ry="19" transform="rotate(-6 86 66)"/><ellipse cx="114" cy="66" rx="13" ry="19" transform="rotate(6 114 66)"/><ellipse cx="144" cy="92" rx="13" ry="18" transform="rotate(22 144 92)"/></g>',
  ente:'<g><path d="M100 172 L48 66 Q76 84 100 48 Q124 84 152 66Z"/></g>',
  hase:'<g><ellipse cx="76" cy="76" rx="15" ry="44" transform="rotate(-8 76 76)"/><ellipse cx="124" cy="76" rx="15" ry="44" transform="rotate(8 124 76)"/><circle cx="86" cy="150" r="13"/><circle cx="116" cy="172" r="13"/></g>'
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
window.THEMA_BILDER={PIC:PIC, SPUR:SPUR, FORTSCHRITT:FORTSCHRITT, FOTO_OBEN:FOTO_OBEN};
})();
