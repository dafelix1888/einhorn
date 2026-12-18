// Bilder der Detektiv-Schatzsuche (UNICORN-333, Teil 1): einfache gezeichnete Platzhalter.
// Die richtigen Bilder kommen mit UNICORN-336. PIC[id](farbe) gibt ein SVG zurück.
// Krümel am Kragen und der blaue Schlafanzug der Kommissarin sind schon auf dem ersten Bild zu sehen: Das ist die Spur zur Lösung.
(function(){
'use strict';
function form(name, inhalt){ return function(c){ return '<svg class="pic" viewBox="0 0 200 200" role="img" aria-label="'+name+'">'+inhalt(c)+'</svg>'; }; }
var TINTE='#1F2937', TEIG='#D9954A', SCHOKO='#6B3A12', BLAU='#3B82F6', MANTEL='#A8623A', KARO='#7C3F1D', HAUT='#F6CFAE', HAAR='#5B3416', DACKEL='#8A4B20', OHR='#5F3013', GLAS='#E0F2FE', GRUND='#FDF3D7', DOSE='#DC5B45', RAND='#8F2F20';
var STRICH=' fill="none" stroke-linecap="round" stroke-linejoin="round"';
function keks(x, y, r){ var f=function(a, b, g){ return '<circle cx="'+(x+a*r)+'" cy="'+(y+b*r)+'" r="'+r*g+'"/>'; };
  return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+TEIG+'" stroke="'+SCHOKO+'" stroke-width="'+Math.max(1.5, r*0.12)+'"/><g fill="'+SCHOKO+'">'+f(-0.35,-0.3,0.17)+f(0.35,-0.15,0.15)+f(-0.1,0.4,0.17)+'</g>'; }
function kruemel(l){ return '<g fill="'+TEIG+'" stroke="'+SCHOKO+'" stroke-width="1.5">'+l.map(function(p){ return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[2]||4)+'"/>'; }).join('')+'</g>'; }
// Die Kommissarin, Kopf bei (0,0): Haare auf einer Seite platt, karierter Mantel, blauer Schlafanzug, Krümel am Kragen
function kommissarin(x, y, g, mund, augen){
  return '<g transform="translate('+x+' '+y+') scale('+g+')">'+
    '<path d="M-46 84 Q-48 34 0 32 Q48 34 46 84Z" fill="'+MANTEL+'"/><path d="M-32 44 V84 M32 44 V84 M-46 64 H-16 M16 64 H46" stroke="'+KARO+'" stroke-width="4"/>'+
    '<path d="M-17 33 L0 84 L17 33Z" fill="'+BLAU+'"/><circle cx="0" cy="54" r="3" fill="#fff"/><circle cx="0" cy="68" r="3" fill="#fff"/>'+
    '<path d="M-38 4 Q-44 -40 0 -40 Q36 -40 37 4Z" fill="'+HAAR+'"/><path d="M-30 -30 L-46 -44 L-38 -24 L-52 -26 L-40 -10Z" fill="'+HAAR+'"/>'+
    '<circle r="33" cy="4" fill="'+HAUT+'"/><path d="M-32 -4 Q-20 -28 4 -24 Q26 -22 32 -4 Q20 -12 0 -12 Q-20 -12 -32 -4Z" fill="'+HAAR+'"/>'+
    (augen==='zu' ? '<path d="M-17 4 q5 5 10 0 M7 4 q5 5 10 0" stroke="'+TINTE+'" stroke-width="3.5"'+STRICH+'/>' : '<circle cx="-12" cy="4" r="'+(augen==='weit'?6:4.5)+'" fill="'+TINTE+'"/><circle cx="12" cy="4" r="'+(augen==='weit'?6:4.5)+'" fill="'+TINTE+'"/><circle cx="-10.5" cy="2" r="1.7" fill="#fff"/><circle cx="13.5" cy="2" r="1.7" fill="#fff"/>')+
    (mund==='o' ? '<ellipse cx="0" cy="21" rx="6" ry="7" fill="'+TINTE+'"/>' : mund==='lacht' ? '<path d="M-15 15 Q0 36 15 15Z" fill="'+TINTE+'"/>' : '<path d="M-10 18 Q0 26 10 18" stroke="'+TINTE+'" stroke-width="3.5"'+STRICH+'/>')+
    kruemel([[-18,40,3.5],[-8,44,3],[13,41,3.5],[20,47,3]])+'</g>'; }
// Dackel Schnuffel, Kopf mit zu großer Mütze
function schnuffel(x, y, g){
  return '<g transform="translate('+x+' '+y+') scale('+g+')"><ellipse cx="-26" cy="4" rx="11" ry="24" fill="'+OHR+'"/><circle r="26" fill="'+DACKEL+'"/><ellipse cx="18" cy="12" rx="24" ry="13" fill="'+DACKEL+'"/><circle cx="40" cy="7" r="6" fill="'+TINTE+'"/>'+
    '<circle cx="4" cy="-4" r="4.5" fill="'+TINTE+'"/><circle cx="5.5" cy="-5.5" r="1.6" fill="#fff"/><path d="M10 20 Q20 26 30 20" stroke="'+TINTE+'" stroke-width="3"'+STRICH+'/>'+
    '<path d="M-30 -14 Q-28 -46 2 -44 Q30 -42 30 -14Z" fill="'+MANTEL+'"/><path d="M-36 -12 H44" stroke="'+KARO+'" stroke-width="8" stroke-linecap="round"/>'+kruemel([[32,16,3]])+'</g>'; }
function schnecke(x, y, g, f){ return '<path transform="translate('+x+' '+y+') scale('+g+')" d="M2 2 q-5 -8 4 -10 q13 0 12 13 q-2 17 -19 16 q-21 -3 -20 -25 q4 -26 31 -25 q31 5 29 37" stroke="'+f+'" stroke-width="6"'+STRICH+'/>'; }
function offeneDose(inhalt){ return '<ellipse cx="100" cy="98" rx="58" ry="17" fill="'+RAND+'"/>'+inhalt+'<path d="M42 98 V164 Q42 182 100 182 Q158 182 158 164 V98 Q158 115 100 115 Q42 115 42 98Z" fill="'+DOSE+'" stroke="'+RAND+'" stroke-width="4"/>'+keks(100, 150, 17); }
function hand(x, y){ return '<g transform="translate('+x+' '+y+')" fill="'+HAUT+'" stroke="'+TINTE+'" stroke-width="3" stroke-linejoin="round"><path d="M-18 22 V-4 Q-18 -10 -13 -10 Q-9 -10 -9 -4 V-22 Q-9 -28 -4 -28 Q1 -28 1 -22 V-26 Q1 -32 6 -32 Q11 -32 11 -26 V-18 Q11 -23 16 -23 Q20 -23 20 -17 V14 Q20 32 1 32 Q-12 32 -18 22Z"/></g>'; }
var PIC={
  leer:form('Kommissarin Krümel mit der leeren Keksdose', function(){ return kommissarin(74, 62, 1.15, 'o')+
    '<g transform="translate(88 78) scale(.62)">'+'<ellipse cx="100" cy="98" rx="58" ry="17" fill="'+RAND+'"/><path class="main" d="M42 98 V164 Q42 182 100 182 Q158 182 158 164 V98 Q158 115 100 115 Q42 115 42 98Z" fill="'+DOSE+'" stroke="'+RAND+'" stroke-width="5"/>'+'</g>'+kruemel([[40,184,5],[62,190,4],[92,186,5],[118,194,4]]); }),
  spur:form('Krümelspur, am Ende ein Keks', function(){ return '<rect width="200" height="200" rx="14" fill="'+GRUND+'"/><path d="M20 200 Q60 130 110 120 T176 30 L200 60 V200Z" fill="#EAD9AE"/>'+
    kruemel([[46,182,8],[64,160,7],[86,144,7],[110,132,6],[132,114,6],[146,92,5],[156,72,5]])+'<g class="main">'+keks(166, 42, 17)+'</g>'+schnuffel(46, 76, 0.95); }),
  abdruck:form('Fingerabdruck mit einer Schnecken-Linie in der Mitte', function(){ return '<rect width="200" height="200" rx="14" fill="'+GRUND+'"/><path d="M130 136 L170 178" stroke="'+TINTE+'" stroke-width="18" stroke-linecap="round"/><circle cx="90" cy="92" r="70" fill="'+GLAS+'" stroke="'+TINTE+'" stroke-width="9"/>'+
    '<g stroke="'+SCHOKO+'" stroke-width="6"'+STRICH+'><path d="M46 118 Q36 48 90 40 Q144 46 134 118"/><path d="M62 138 Q90 154 118 138"/></g><g class="main">'+schnecke(89, 95, 0.95, SCHOKO)+'</g>'; }),
  verdaechtige:form('Drei Verdächtige: Kater Samtpfote, Elster Glitzi und Schnecke Schleich', function(){ return '<rect width="200" height="200" rx="14" fill="'+GRUND+'"/>'+
    '<g fill="#94A3B8"><path d="M26 44 L32 16 L50 34 H68 L86 16 L92 44Z"/><circle cx="59" cy="58" r="35"/></g><circle cx="47" cy="54" r="5" fill="'+TINTE+'"/><circle cx="71" cy="54" r="5" fill="'+TINTE+'"/><path d="M50 70 Q55 76 59 70 Q63 76 68 70 M26 64 H12 M92 64 H106" stroke="'+TINTE+'" stroke-width="3"'+STRICH+'/>'+
    '<path d="M122 66 Q118 30 152 30 Q176 34 172 62 L194 92 L158 92 Q126 92 122 66Z" fill="'+TINTE+'"/><path d="M132 72 Q146 92 166 78 Q156 58 132 72Z" fill="#fff"/><path d="M124 48 L104 54 L124 60Z" fill="#F2B90F"/><circle cx="140" cy="46" r="5" fill="#fff"/><circle cx="139" cy="46" r="2.5" fill="'+TINTE+'"/>'+
    '<path d="M36 178 Q30 166 44 164 H132 Q146 160 146 134 Q148 122 158 124 Q170 128 166 146 Q160 182 130 182 H50 Q40 182 36 178Z" fill="#84A860"/><path d="M152 126 L146 108 M162 126 L168 108" stroke="#84A860" stroke-width="5"'+STRICH+'/><circle cx="158" cy="138" r="4" fill="'+TINTE+'"/><circle class="main" cx="92" cy="142" r="34" fill="'+TEIG+'"/>'+schnecke(91, 143, 0.75, SCHOKO); }),
  code:form('Geheimcode: klatschen, klatschen, stampfen', function(){ var blitz=function(x){ return '<path d="M'+(x-22)+' 46 l-6 -10 M'+x+' 40 v-13 M'+(x+22)+' 46 l6 -10" stroke="'+DOSE+'" stroke-width="5"'+STRICH+'/>'; };
    return '<rect width="200" height="200" rx="14" fill="'+GRUND+'"/>'+blitz(52)+blitz(142)+hand(52, 84)+hand(142, 84)+
    '<path class="main" d="M78 132 V158 Q78 178 94 178 H138 Q144 160 122 156 Q110 154 108 132Z" fill="'+BLAU+'" stroke="'+TINTE+'" stroke-width="3" stroke-linejoin="round"/><path d="M58 186 h14 M150 186 h-4 M60 172 l-10 -6 M154 172 l10 -6" stroke="'+DOSE+'" stroke-width="5"'+STRICH+'/>'; }),
  faden:form('Ein blauer Faden, am Ende ein Keks', function(){ return '<rect width="200" height="200" rx="14" fill="'+GRUND+'"/><path class="main" d="M20 172 Q60 120 84 152 T140 150 Q176 128 132 108 Q88 92 116 66 Q132 52 150 50" stroke="'+BLAU+'" stroke-width="8"'+STRICH+'/>'+keks(164, 44, 18)+schnuffel(52, 66, 0.9); }),
  beweise:form('Vier Spuren: Krümel, Schnecken-Linie, blauer Faden und ein Gähnen', function(){ var feld=function(x, y){ return '<rect x="'+x+'" y="'+y+'" width="90" height="90" rx="12" fill="'+GRUND+'" stroke="'+TINTE+'" stroke-width="3"/>'; };
    return feld(6, 6)+feld(104, 6)+feld(6, 104)+feld(104, 104)+kruemel([[32,40,8],[54,32,6],[66,54,9],[42,66,7],[28,62,5],[72,74,5]])+schnecke(148, 54, 0.9, SCHOKO)+
    '<path d="M20 170 Q36 124 52 152 T84 128" stroke="'+BLAU+'" stroke-width="7"'+STRICH+'/><circle cx="149" cy="149" r="30" fill="'+HAUT+'"/><path d="M130 142 q6 5 12 0 M156 142 q6 5 12 0" stroke="'+TINTE+'" stroke-width="3.5"'+STRICH+'/><ellipse class="main" cx="149" cy="162" rx="9" ry="11" fill="'+TINTE+'"/>'; }),
  dieb:form('Kommissarin Krümel ganz groß, mit Krümeln am Kragen und blauem Schlafanzug. Schnuffel stupst sie an', function(){ return kommissarin(112, 84, 1.45, '')+'<g transform="translate(182 136)"><path d="M-12 26 V0 H-16 Q-20 -24 -8 -26 Q0 -26 -2 -8 H8 Q14 10 6 26Z" fill="'+HAUT+'" stroke="'+TINTE+'" stroke-width="2.5"/></g>'+schnuffel(34, 162, 0.8); }),
  staunt:form('Kommissarin Krümel staunt', function(){ return kommissarin(100, 84, 1.4, 'o', 'weit')+'<path d="M28 40 l-12 -10 M22 62 h-15 M172 40 l12 -10 M178 62 h15" stroke="'+TEIG+'" stroke-width="6"'+STRICH+'/>'; }),
  lacht:form('Kommissarin Krümel und Schnuffel lachen', function(){ return kommissarin(82, 78, 1.3, 'lacht', 'zu')+schnuffel(152, 146, 0.95); }),
  // Die Keksdose am Schluss der Fassung „digital“ (Baustein „bunt“): n von m Keksen liegen in der Dose, beim letzten ist sie voll.
  dose:function(n, m){ n=Math.max(0, n||0); m=m||7; if(n>m) n=m;
    var P=[[66,92],[134,92],[100,90],[82,72],[118,72],[100,54],[136,66]], o='', k;
    for(k=0;k<n;k++) o+='<g class="keks">'+keks(P[k%P.length][0], P[k%P.length][1], 19)+'</g>';
    return '<svg class="pic dose'+(n>=m ? ' voll' : '')+'" viewBox="0 0 200 200" role="img" aria-label="Keksdose, '+(n>=m ? 'alle Kekse sind wieder da' : n+' von '+m+' Keksen')+'">'+offeneDose(o)+(n>=m ? '<path d="M24 60 l-8 -10 M20 84 h-13 M176 60 l8 -10 M180 84 h13" stroke="#F2B90F" stroke-width="6"'+STRICH+'/>' : '')+'</svg>'; }
};
window.THEMA_BILDER={PIC:PIC, SPUR:{}};
})();
