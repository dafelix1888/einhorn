// Welten der gedruckten Schatzkarte (UNICORN-434): je Geschichte Farben, Schrift, Bäume, Umland und Schmuck.
// Gezeichnet wird in schatzkarte-kern.js, hier steht nur, wie es in der Geschichte aussieht. Alle Maße in Millimetern (A3 quer).
//   SchatzWelten.holen(name)  → Welt; unbekannter Name: „pergament“
// Eine neue Schatzsuche nennt ihre Welt in themen/<thema>/papier.json („karte.welt“) oder in tour.json („karte.welt“).
// Zeichnungen sind eigene Vektoren; gemalte Figuren kommen freigestellt aus themen/<thema>/karte/ und figuren/.
(function(wurzel){
  'use strict';
  function r(z){ return Math.round(z*100)/100; }
  function g(x, y, s, innen, dreh){ return '<g transform="translate('+r(x)+' '+r(y)+')'+(dreh ? ' rotate('+r(dreh)+')' : '')+(s!==1 ? ' scale('+r(s)+')' : '')+'">'+innen+'</g>'; }
  function bildchen(datei, x, y, b, h, extra){ return '<image href="'+datei+'" x="'+r(x)+'" y="'+r(y)+'" width="'+r(b)+'" height="'+r(h)+'" preserveAspectRatio="xMidYMax meet"'+(extra||'')+'/>'; }

  // ---------- Bäume und Pflanzen: Fuß bei (0,0), etwa 6 mm hoch; F(farbe) macht sie in Schwarz-Weiß hell ----------
  function laub(a, b, c, ink){ return '<ellipse cx=".5" cy=".1" rx="2.3" ry=".7" fill="#3B2A14" opacity=".16"/><path d="M-.35 0 L-.25 -2 H.3 L.45 0Z" fill="#7A5230" stroke="'+ink+'" stroke-width=".14"/>'+
    '<path d="M0 -6.4 C1.5 -6.7 2.4 -5.6 2.1 -4.7 C3 -4.2 2.7 -2.6 1.5 -2.5 C1 -1.7 -.9 -1.7 -1.3 -2.4 C-2.7 -2.4 -3 -4.1 -2.1 -4.6 C-2.4 -5.7 -1.3 -6.7 0 -6.4Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".2" stroke-linejoin="round"/>'+
    '<path d="M-1.9 -4.4 C-1.7 -5.7 -.7 -6.1 .2 -5.9 C-.4 -5.2 -1 -4.7 -1.9 -4.4Z" fill="'+b+'"/><path d="M1.9 -4.2 C2.4 -3.4 2 -2.8 1.3 -2.7 C.8 -2.1 -.4 -2 -.9 -2.5 C.4 -2.7 1.5 -3.2 1.9 -4.2Z" fill="'+c+'"/>'; }
  function tanne(a, b, ink){ return '<ellipse cx=".4" cy=".1" rx="1.9" ry=".55" fill="#3B2A14" opacity=".16"/><path d="M-.3 0 V-1.2 H.3 V0Z" fill="#7A5230" stroke="'+ink+'" stroke-width=".14"/>'+
    '<path d="M0 -7 L1.2 -4.9 L.8 -5 L1.7 -3 L1.2 -3.1 L2.2 -1 C1 -.7 -1 -.7 -2.2 -1 L-1.2 -3.1 L-1.7 -3 L-.8 -5 L-1.2 -4.9Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".2" stroke-linejoin="round"/><path d="M0 -6.6 L.9 -4.9 L.5 -5 L1.4 -3 L.9 -3.1 L1.9 -1.1 C1.2 -.9 .6 -.9 .1 -.9Z" fill="'+b+'"/>'; }
  function busch(a, b, ink){ return '<ellipse cx=".3" cy=".05" rx="1.7" ry=".45" fill="#3B2A14" opacity=".15"/><path d="M-1.7 -.1 C-2.4 -1 -1.5 -1.9 -.9 -1.6 C-.6 -2.4 .7 -2.4 .9 -1.6 C1.7 -1.9 2.3 -.9 1.6 -.1 C.6 .15 -.7 .15 -1.7 -.1Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".18"/><path d="M-1.4 -.8 C-1.2 -1.4 -.7 -1.5 -.3 -1.3 C-.6 -.9 -1 -.8 -1.4 -.8Z" fill="'+b+'"/>'; }
  function palme(a, b, ink){ return '<ellipse cx=".9" cy=".1" rx="2.2" ry=".55" fill="#3B2A14" opacity=".17"/><path d="M-.45 0 C-.35 -2.2 -.1 -3.8 .8 -5.4 L1.25 -5.2 C.6 -3.7 .4 -2 .45 0Z" fill="#A9793F" stroke="'+ink+'" stroke-width=".16"/><path d="M-.3 -1.2 H.42 M-.22 -2.2 H.45 M-.05 -3.3 H.6 M.25 -4.3 H.85" stroke="'+ink+'" stroke-width=".12" fill="none"/>'+
    ['M1 -5.4 C-.4 -7 -2 -6.6 -2.8 -5 C-1.5 -5.7 -.2 -5.7 1 -5.4Z','M1 -5.4 C2.4 -7.1 4.2 -6.7 4.9 -5 C3.6 -5.8 2.3 -5.7 1 -5.4Z','M1 -5.4 C-.6 -5.6 -1.9 -4.6 -1.9 -3 C-1.1 -4.3 0 -4.9 1 -5.4Z','M1 -5.4 C2.6 -5.6 3.9 -4.6 4 -2.9 C3.2 -4.2 2.1 -4.9 1 -5.4Z','M1 -5.4 C.2 -7 .6 -8.2 1.8 -8.6 C1.3 -7.4 1.3 -6.4 1 -5.4Z'].map(function(d, i){ return '<path d="'+d+'" fill="'+(i%2 ? b : a)+'" stroke="'+ink+'" stroke-width=".18" stroke-linejoin="round"/>'; }).join('')+
    '<circle cx=".7" cy="-5" r=".32" fill="#7A4B1E"/><circle cx="1.35" cy="-4.95" r=".32" fill="#7A4B1E"/>'; }
  function farn(a, b, ink){ var o='<ellipse cx="0" cy=".1" rx="2.4" ry=".55" fill="#3B2A14" opacity=".15"/>'; [-68,-40,-14,14,40,68].forEach(function(w, i){ o+='<g transform="rotate('+w+')"><path d="M0 0 C-1.15 -1.6 -.95 -3.6 0 -5 C.95 -3.6 1.15 -1.6 0 0Z" fill="'+(i%2 ? a : b)+'" stroke="'+ink+'" stroke-width=".17"/><path d="M0 -.3 V-4.4 M0 -1.4 L-.6 -1.9 M0 -1.4 L.6 -1.9 M0 -2.4 L-.6 -2.9 M0 -2.4 L.6 -2.9 M0 -3.3 L-.4 -3.7 M0 -3.3 L.4 -3.7" stroke="'+ink+'" stroke-width=".12" fill="none" opacity=".7"/></g>'; }); return o; }
  function schachtel(a, b, ink){   // Urzeit-Baum mit Schirmen
    return '<ellipse cx=".5" cy=".1" rx="2.2" ry=".6" fill="#3B2A14" opacity=".16"/><path d="M-.45 0 C-.2 -2 -.25 -4 -.15 -6 H.3 C.35 -4 .3 -2 .6 0Z" fill="#8A5A33" stroke="'+ink+'" stroke-width=".16"/>'+
    '<path d="M-3 -3.4 C-2.4 -4.7 2.4 -4.7 3 -3.4 C1.5 -3 -1.5 -3 -3 -3.4Z" fill="'+b+'" stroke="'+ink+'" stroke-width=".2"/><path d="M-2.4 -5.2 C-1.8 -6.6 1.9 -6.6 2.5 -5.2 C1.2 -4.8 -1.2 -4.8 -2.4 -5.2Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".2"/><path d="M-1.6 -6.9 C-1 -8.1 1.2 -8.1 1.7 -6.9 C.8 -6.5 -.8 -6.5 -1.6 -6.9Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".2"/>'; }
  function zuckerbaum(a, b, ink){ return '<ellipse cx=".5" cy=".1" rx="2.1" ry=".6" fill="#3B2A14" opacity=".13"/><path d="M-.32 0 L-.22 -2.6 H.28 L.4 0Z" fill="#C99A72" stroke="'+ink+'" stroke-width=".14"/><circle cx="0" cy="-4.4" r="2.5" fill="'+a+'" stroke="'+ink+'" stroke-width=".2"/>'+
    '<path d="M-1.9 -4.9 A2.1 2.1 0 0 1 .4 -6.4 A3 3 0 0 0 -1.9 -4.9Z" fill="#fff" opacity=".75"/><circle cx=".9" cy="-3.6" r=".35" fill="'+b+'"/><circle cx="-.7" cy="-3.1" r=".3" fill="'+b+'"/><circle cx=".2" cy="-5" r=".28" fill="'+b+'"/><circle cx="1.5" cy="-5" r=".25" fill="'+b+'"/>'; }
  function pilz(ink){ return '<path d="M-.4 0 C-.5 -.8 -.4 -1.2 -.4 -1.5 H.4 C.4 -1.2 .5 -.8 .4 0Z" fill="#FFF7EA" stroke="'+ink+'" stroke-width=".15"/><path d="M-1.5 -1.4 C-1.4 -3.1 1.4 -3.1 1.5 -1.4 C.6 -1.1 -.6 -1.1 -1.5 -1.4Z" fill="#E8505B" stroke="'+ink+'" stroke-width=".17"/><circle cx="-.6" cy="-2" r=".25" fill="#fff"/><circle cx=".4" cy="-2.3" r=".22" fill="#fff"/><circle cx=".9" cy="-1.7" r=".18" fill="#fff"/>'; }
  function blume(c, ink){ return '<path d="M0 0 V-1.4" stroke="#5E9A4E" stroke-width=".22"/>'+[0,72,144,216,288].map(function(w){ return '<circle cx="'+r(Math.sin(w*Math.PI/180)*.55)+'" cy="'+r(-1.9-Math.cos(w*Math.PI/180)*.55)+'" r=".42" fill="'+c+'" stroke="'+ink+'" stroke-width=".08"/>'; }).join('')+'<circle cx="0" cy="-1.9" r=".34" fill="#F2B90F"/>'; }

  // ---------- Größere Zeichnungen fürs Umland ----------
  function wolke(s, f, ink, op){ return '<path transform="scale('+s+')" d="M-11 3 C-14.5 2 -14 -3 -10 -3 C-9.5 -8 -3 -9 -.5 -5.5 C2 -9 9 -7.5 9 -3 C13 -3.5 14.5 2 11 3 C5 4.3 -6 4.3 -11 3Z" fill="'+f+'" stroke="'+ink+'" stroke-width="'+r(.45/s)+'" opacity="'+(op||1)+'"/>'; }
  function stern(x, y, R, f, ink, dreh){ var d='', i; for(i=0;i<10;i++){ var w=(i*36-90+(dreh||0))*Math.PI/180, q=i%2 ? R*.45 : R; d+=(i?'L':'M')+r(x+Math.cos(w)*q)+' '+r(y+Math.sin(w)*q); } return '<path d="'+d+'Z" fill="'+f+'" stroke="'+(ink||'none')+'" stroke-width=".25" stroke-linejoin="round"/>'; }
  function funkeln(x, y, R, f){ return '<path d="M'+r(x)+' '+r(y-R)+' Q'+r(x)+' '+r(y)+' '+r(x+R)+' '+r(y)+' Q'+r(x)+' '+r(y)+' '+r(x)+' '+r(y+R)+' Q'+r(x)+' '+r(y)+' '+r(x-R)+' '+r(y)+' Q'+r(x)+' '+r(y)+' '+r(x)+' '+r(y-R)+'Z" fill="'+f+'"/>'; }
  function schiff(ink){ return '<path d="M-17 9 q4 -2.5 8 0 t8 0 t8 0 t8 0" fill="none" stroke="#5E9CB5" stroke-width=".7" stroke-linecap="round"/>'+
    '<path d="M-14 1 C-13 6.5 -10 8.5 -7 9 H8.5 C12 7.5 14 4 15 -1.5 L10 -.5 C10 1 9 1.5 7.5 1.5 H-9 C-10 1.5 -10.5 1 -10.5 0Z" fill="#9A6233" stroke="'+ink+'" stroke-width=".5" stroke-linejoin="round"/><path d="M-12.5 4 H12.6 M-10.7 6.6 H11" stroke="'+ink+'" stroke-width=".28" fill="none" opacity=".7"/>'+
    '<circle cx="-6" cy="4" r="0" /><path d="M-6 1.5 V-15 M4.5 1.5 V-19" stroke="'+ink+'" stroke-width=".8" stroke-linecap="round"/>'+
    '<path d="M-10.5 -12.5 C-6 -11.6 -4 -11.6 -1 -12.5 C.6 -9 .6 -5 -1 -1.5 C-4 -2.6 -7 -2.6 -10.5 -1.5 C-8.6 -5 -8.6 -9 -10.5 -12.500Z" fill="#FBF3DF" stroke="'+ink+'" stroke-width=".45" stroke-linejoin="round"/><path d="M-9.4 -9.4 C-6 -8.6 -3.5 -8.6 -.1 -9.4 M-9.3 -5 C-6 -5.8 -3.5 -5.8 0 -5" stroke="#C2410C" stroke-width="1.3" fill="none"/>'+
    '<path d="M-.5 -16.5 C3.5 -15.5 6 -15.5 10 -16.5 C12 -11.5 12 -6.5 10 -1.5 C6 -2.7 3.5 -2.7 -.5 -1.5 C1.6 -6.5 1.6 -11.5 -.5 -16.500Z" fill="#FBF3DF" stroke="'+ink+'" stroke-width=".45" stroke-linejoin="round"/><circle cx="5.6" cy="-9" r="2.4" fill="none" stroke="#C2410C" stroke-width="1"/>'+
    '<path d="M4.5 -19 C7 -20.5 8.5 -18 11 -19.3 L10.5 -16.9 C8.5 -16 7 -17.6 4.5 -16.900Z" fill="#0E7490" stroke="'+ink+'" stroke-width=".35" stroke-linejoin="round"/><path d="M15 -1.5 L20 -4.5" stroke="'+ink+'" stroke-width=".7" stroke-linecap="round"/>'; }
  function seeschlange(f, b, ink){ return '<path d="M-18 6 q3 -2 6 0 t6 0 t6 0 t6 0 t6 0 t6 0" fill="none" stroke="#5E9CB5" stroke-width=".6"/><path d="M-15 5 C-14.5 -2 -6.5 -2 -6 5 L-8.4 5 C-9 1.5 -12 1.5 -12.5 5Z M-3 5 C-2.5 -3.5 6.5 -3.5 7 5 L4.5 5 C4 .5 0 .5 -.5 5Z" fill="'+f+'" stroke="'+ink+'" stroke-width=".45" stroke-linejoin="round"/>'+
    '<path d="M10 5 C10.5 -1 10 -5 11.5 -8.5 C13 -11.5 18.5 -11 19.5 -7.5 C20 -5.5 17.5 -5 14.7 -5.2 C13.8 -2 13.7 1 13.6 5Z" fill="'+f+'" stroke="'+ink+'" stroke-width=".45" stroke-linejoin="round"/><circle cx="15" cy="-8.3" r=".85" fill="#fff" stroke="'+ink+'" stroke-width=".25"/><circle cx="15.2" cy="-8.2" r=".4" fill="'+ink+'"/><path d="M16.5 -6.3 C17.5 -5.9 18.3 -6 19 -6.6" stroke="'+ink+'" stroke-width=".35" fill="none" stroke-linecap="round"/><path d="M-12 .9 l1 -2 l1 1.6 M.8 -.8 l1 -2.2 l1.3 2" fill="'+b+'" stroke="'+ink+'" stroke-width=".3"/><path d="M-18.5 5 C-20 2 -21.5 2.5 -22.5 .5 C-21.5 4 -21.5 5 -18.5 5Z" fill="'+f+'" stroke="'+ink+'" stroke-width=".4"/>'; }
  function vulkan(ink){ return '<path d="M-3 -21 C-6 -24 -3 -27.5 0 -26 C0 -30.5 6.5 -31 7 -27 C11 -28 12 -23 8.5 -22 C6 -20.5 0 -20 -3 -21Z" fill="#D9CDBB" stroke="'+ink+'" stroke-width=".4"/><path d="M-20 0 C-13 -4 -8.5 -11 -5 -19 C-2 -17.5 3 -17.5 6 -19 C9.5 -11 14 -4 21 0Z" fill="#A0744D" stroke="'+ink+'" stroke-width=".55" stroke-linejoin="round"/>'+
    '<path d="M-5 -19 C-2 -17.5 3 -17.5 6 -19 L7.4 -15.8 C6 -14.5 5.7 -11 4.6 -11 C3.4 -11 3.6 -14.5 2.4 -14.5 C1 -14.5 1.5 -8 -.2 -8 C-1.8 -8 -1 -13 -2.6 -13.5 C-4 -14 -4 -12 -5 -12.3 C-6 -12.6 -6.6 -14.5 -6.7 -15.200Z" fill="#F0702A" stroke="'+ink+'" stroke-width=".35" stroke-linejoin="round"/><path d="M-12 -4 l3 -5 M-7 -3 l2 -5 M9 -4 l-2 -5 M14 -3 l-3 -5" stroke="'+ink+'" stroke-width=".35" opacity=".6" stroke-linecap="round"/><path d="M-3.5 -17.3 C-1 -16.4 2.5 -16.4 4.8 -17.3" stroke="#FFD166" stroke-width=".7" fill="none"/>'; }
  function burg(ink){
    function turm(x, b, h, dach){ var z=''; for(var i=0;i<4;i++) z+='<rect x="'+r(x-b/2-.6+i*(b+1.2-1.2)/3)+'" y="'+r(-h-2.6)+'" width="1.2" height="1.5" fill="#D8CBB2" stroke="'+ink+'" stroke-width=".25"/>'; return '<rect x="'+r(x-b/2)+'" y="'+(-h)+'" width="'+b+'" height="'+h+'" fill="#D8CBB2" stroke="'+ink+'" stroke-width=".4"/><rect x="'+r(x-b/2-.7)+'" y="'+r(-h-1.3)+'" width="'+r(b+1.4)+'" height="1.6" fill="#C6B798" stroke="'+ink+'" stroke-width=".35"/>'+z+(dach ? '<path d="M'+r(x-b/2-1.2)+' '+r(-h-1.2)+' L'+x+' '+r(-h-b-3.5)+' L'+r(x+b/2+1.2)+' '+r(-h-1.2)+'Z" fill="'+dach+'" stroke="'+ink+'" stroke-width=".4" stroke-linejoin="round"/><path d="M'+x+' '+r(-h-b-3.5)+' v-3.5" stroke="'+ink+'" stroke-width=".35"/><path d="M'+x+' '+r(-h-b-7)+' l4 1 l-4 1.200Z" fill="#F2B90F" stroke="'+ink+'" stroke-width=".25"/>' : '')+'<path d="M'+r(x-.6)+' '+r(-h*.62)+' v-1.8 a.6 .6 0 0 1 1.2 0 v1.800Z" fill="'+ink+'"/>'; }
    return '<path d="M-22 0 C-16 -4.5 16 -4.5 23 0 C14 3 -13 3 -22 0Z" fill="#B7BE83" stroke="'+ink+'" stroke-width=".35"/>'+turm(0, 7, 17, '#9F1239')+'<rect x="-11" y="-9.5" width="22" height="9" fill="#E4D8C1" stroke="'+ink+'" stroke-width=".4"/>'+[-11,-7.6,-4.2,-.8,2.6,6,9.3].map(function(x){ return '<rect x="'+x+'" y="-11" width="1.7" height="1.7" fill="#E4D8C1" stroke="'+ink+'" stroke-width=".28"/>'; }).join('')+
      '<path d="M-2.2 -.5 V-4 A2.2 2.2 0 0 1 2.2 -4 V-.5Z" fill="#7A4B1E" stroke="'+ink+'" stroke-width=".4"/><path d="M-1 -.5 V-5.8 M0 -.5 V-6.1 M1 -.5 V-5.8" stroke="'+ink+'" stroke-width=".2"/>'+turm(-13, 6, 12.5, '#1D4E89')+turm(13, 6, 12.5, '#1D4E89')+'<path d="M-8.5 -4.5 h2 M5.5 -6 h2 M-7 -7 h1.6 M7 -3 h1.5" stroke="'+ink+'" stroke-width=".25" opacity=".6"/>'; }
  function berg(ink, f){ return '<path d="M-9 0 L-2.5 -10.5 L.5 -7 L2.5 -9.5 L9.5 0 C4 1 -4 1 -9 0Z" fill="'+(f||'#CDBE9E')+'" stroke="'+ink+'" stroke-width=".45" stroke-linejoin="round"/><path d="M-2.5 -10.5 L.5 -7 L-.6 -5.2 L-1.7 -6.4 L-3 -4.6 L-4.2 -7.700Z" fill="#fff" opacity=".9"/><path d="M-1 -4 L.8 -1 M1.5 -6 L4 -1.5 M3 -7.5 L6.5 -1.5 M-3.5 -4 L-2 -1.2" stroke="'+ink+'" stroke-width=".28" fill="none" opacity=".6" stroke-linecap="round"/>'; }
  function welle(ink){ return '<path d="M-4 0 q2 -2.2 4 0 q2 -2.2 4 0" fill="none" stroke="'+ink+'" stroke-width=".5" stroke-linecap="round"/>'; }
  function blattgross(a, b, ink){   // großes Dschungel-Blatt: Stiel bei (0,0), Spitze nach oben, 40 mm lang
    var o='<path d="M0 0 C-13 -9 -13 -27 0 -40 C13 -27 13 -9 0 0Z" fill="'+a+'" stroke="'+ink+'" stroke-width=".5"/><path d="M0 0 C5 -10 5 -27 0 -40 C13 -27 13 -9 0 0Z" fill="'+b+'"/><path d="M0 0 V-37" stroke="'+ink+'" stroke-width=".5" fill="none"/>', i;
    for(i=1;i<8;i++) o+='<path d="M0 '+(-i*4.3)+' C-3 '+r(-i*4.3-2.5)+' -6 '+r(-i*4.3-3.5)+' '+r(-9.5+Math.abs(i-4)*.8)+' '+r(-i*4.3-3)+' M0 '+(-i*4.3)+' C3 '+r(-i*4.3-2.5)+' 6 '+r(-i*4.3-3.5)+' '+r(9.5-Math.abs(i-4)*.8)+' '+r(-i*4.3-3)+'" stroke="'+ink+'" stroke-width=".25" fill="none" opacity=".6"/>';
    return o; }
  function regenbogen(R, w, f){ return f.map(function(c, i){ var q=R-i*w; return '<path d="M'+r(-q)+' 0 A'+r(q)+' '+r(q)+' 0 0 1 '+r(q)+' 0" fill="none" stroke="'+c+'" stroke-width="'+r(w+.08)+'"/>'; }).join(''); }

  // ---------- Spuren auf dem Weg: zeigen nach rechts, etwa 3,6 mm lang ----------
  var SPUR={
    huf:function(c){ return '<path d="M-1.3 -1.350 C2.1 -1.9 2.1 1.9 -1.3 1.350" fill="none" stroke="'+c+'" stroke-width="1.050" stroke-linecap="round"/>'; },
    stiefel:function(c){ return '<path d="M2.2 0 C2.2 -1.050 .9 -1.250 -.1 -.95 C-.5 -.8 -.6 -.75 -.75 -.7 V.7 C-.6 .75 -.5 .8 -.1 .95 C.9 1.250 2.2 1.050 2.2 0Z M-1.050 -.72 C-2.3 -.85 -2.3 .85 -1.050 .72Z" fill="'+c+'"/>'; },
    dino:function(c){ return '<path d="M-1.5 0 C-1.5 -.8 -.7 -1 0 -.75 C.7 -1 1.3 -1.7 2 -1.8 C1.7 -1.1 1.3 -.6 .95 -.35 C1.6 -.3 2.4 -.15 2.7 0 C2.4 .15 1.6 .3 .95 .35 C1.3 .6 1.7 1.1 2 1.8 C1.3 1.7 .7 1 0 .75 C-.7 1 -1.5 .8 -1.5 0Z" fill="'+c+'"/>'; },
    kruemel:function(c){ return '<path d="M-1 -.5 L.2 -.9 L1.1 -.2 L.8 .8 L-.5 .9Z" fill="'+c+'"/><circle cx="1.9" cy=".7" r=".35" fill="'+c+'"/><circle cx="-1.7" cy=".5" r=".28" fill="'+c+'"/>'; }
  };

  // ---------- Rahmen: Streifen zwischen 6 und 13 mm vom Blattrand ----------
  function seil(B, H, z, c1, c2, ink){   // gedrehtes Seil
    var o='<rect x="9.5" y="9.5" width="'+(B-19)+'" height="'+(H-19)+'" rx="7" fill="none" stroke="'+ink+'" stroke-width="5"/><rect x="9.5" y="9.5" width="'+(B-19)+'" height="'+(H-19)+'" rx="7" fill="none" stroke="'+c1+'" stroke-width="4.2"/>', d='', i;
    function strich(x, y, w){ var a=(w+38)*Math.PI/180; d+='M'+r(x-Math.cos(a)*2.3)+' '+r(y-Math.sin(a)*2.3)+' Q'+r(x+Math.cos(a+1.2)*.7)+' '+r(y+Math.sin(a+1.2)*.7)+' '+r(x+Math.cos(a)*2.3)+' '+r(y+Math.sin(a)*2.3); }
    for(i=17;i<B-16;i+=3.3){ strich(i, 9.5, 0); strich(B-i, H-9.5, 180); }
    for(i=17;i<H-16;i+=3.3){ strich(B-9.5, i, 90); strich(9.5, H-i, 270); }
    return o+'<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width=".55" opacity=".75"/><rect x="8.3" y="8.3" width="'+(B-16.6)+'" height="'+(H-16.6)+'" rx="8" fill="none" stroke="'+c2+'" stroke-width=".7" opacity=".7"/>';
  }
  function knoten(x, y, c, ink){ return g(x, y, 1, '<circle r="6.4" fill="'+c+'" stroke="'+ink+'" stroke-width=".6"/><path d="M-4 -4 C1 -1 -1 1 4 4 M4 -4 C1 1 -1 -1 -4 4 M-5.8 0 C-2 -2 2 2 5.8 0" fill="none" stroke="'+ink+'" stroke-width=".55" opacity=".8"/>'); }

  var FARBIG=['#E5484D','#F2882B','#F5C518','#46A758','#3E8BE4','#8E5BD0'];
  var WELTEN={
    // ===== Funkel, das Einhorn: Insel aus Wolken im Morgenhimmel =====
    zauberwald:{
      schrift:'SW Berkshire', titelBreite:.53, ink:'#4A2B63', akzent:'#8E44C2', akzentHell:'#EBD9FA', banner:'#8E44C2', bannerRand:'#5E2A86', bannerSchrift:'#FFF7E8',
      grund:'#F7E9F4', grund2:'#D9CDF2', land:'#F4F4D8', gruen:'#CDEAB6', wald:'#BDE0B4', acker:'#F3E3B3', sand:'#F6E4B8', spiel:'#F9D3DD', sport:'#D5E8C1', wasser:'#A9D4F0', wasserTief:'#7DB8E2',
      strasse:'#FFFDF6', strassenRand:'#A98BB5', weg:'#A98BB5', wand:'#FFF6E6', wandDunkel:'#EBD8D9', daecher:['#F08CA8','#B28AE0','#7FBDE6','#F6B25E','#86CDA1','#F0D05A'],
      baeume:['zuckerRosa','zuckerMint','zuckerLila','laub','laub'], buesche:['pilz','blumeRosa','blumeBlau','busch'],
      spur:'huf', spurFarben:FARBIG, spurAbstand:6.2, wegFarbe:'#FFFFFF', wegRand:'#8E5BD0', ufer:'#FFFFFF', papier:.42, textur:'zauber',
      symbole:function(F, ink){ return {zuckerRosa:zuckerbaum(F('#F7B7CB'), F('#E8505B'), ink), zuckerMint:zuckerbaum(F('#AEE0C6'), F('#F5C518'), ink), zuckerLila:zuckerbaum(F('#CDB4F0'), F('#fff'), ink), laub:laub(F('#9CCB7B'), F('#CBE8A6'), F('#74AC5C'), ink), busch:busch(F('#A8D48A'), F('#D6EFBA'), ink), pilz:pilz(ink), blumeRosa:blume(F('#F08CA8'), ink), blumeBlau:blume(F('#7FBDE6'), ink)}; },
      umland:function(k){ var o='', F=k.F, i, z=k.zufall;
        o+=g(60, 76, 1, regenbogen(38, 3.1, FARBIG.map(F)), -8)+g(28, 78, 1, wolke(1.15, '#fff', k.ink), 0)+g(101, 70, 1, wolke(1, '#fff', k.ink), 0);
        [[24,30,1.6],[150,24,1.2],[292,30,1.7],[300,272,1.5],[22,150,1.4],[24,210,1.8],[312,58,1.2],[210,274,1.3],[130,276,1.6],[398,26,1.5],[322,276,1.2]].forEach(function(p){ o+=stern(p[0], p[1], p[2]*1.5, F('#FFE27A'), k.ink, p[0]*7); });
        for(i=0;i<46;i++){ var x=18+z()*384, y=18+z()*262; if(k.frei(x, y, 5)) o+=funkeln(x, y, .8+z()*1.5, i%3 ? '#fff' : F('#FFE27A')); }
        return o; },
      kueste:function(k){ var o='', p=k.inselRand(11), i; for(i=0;i<p.length;i++) o+='<circle cx="'+r(p[i][0])+'" cy="'+r(p[i][1]+1.5)+'" r="'+r(7+((i*7)%5)*.9)+'"/>'; return '<g fill="#CDB9E6" opacity=".55" transform="translate(1.5 3)">'+o+'</g><g fill="#fff" stroke="'+k.ink+'" stroke-width=".9">'+o+'</g><g fill="#fff">'+o+'</g>'; },
      rahmen:function(B, H, F, ink){ var o='<rect x="5.5" y="5.5" width="'+(B-11)+'" height="'+(H-11)+'" rx="9" fill="none" stroke="'+ink+'" stroke-width=".5"/>'; FARBIG.forEach(function(c, i){ var a=6.3+i*1.25; o+='<rect x="'+a+'" y="'+a+'" width="'+r(B-2*a)+'" height="'+r(H-2*a)+'" rx="'+r(8.5-i*1.1)+'" fill="none" stroke="'+F(c)+'" stroke-width="1.3"/>'; });
        o+='<rect x="13.3" y="13.3" width="'+r(B-26.6)+'" height="'+r(H-26.6)+'" rx="3" fill="none" stroke="'+ink+'" stroke-width=".5"/>';
        [[10,10],[B-10,10],[10,H-10],[B-10,H-10]].forEach(function(p, i){ o+=stern(p[0], p[1], 9, F('#FFD84D'), ink, i*9)+'<circle cx="'+(p[0]-2)+'" cy="'+(p[1]-.6)+'" r=".7" fill="'+ink+'"/><circle cx="'+(p[0]+2)+'" cy="'+(p[1]-.6)+'" r=".7" fill="'+ink+'"/><path d="M'+(p[0]-1.4)+' '+(p[1]+1.4)+' q1.4 1.5 2.8 0" fill="none" stroke="'+ink+'" stroke-width=".5" stroke-linecap="round"/>'; }); return o; }
    },
    // ===== Käpt’n Kringel: Pirateninsel in der See =====
    see:{
      schrift:'SW Pirata', titelBreite:.43, ink:'#3E2412', akzent:'#B3261E', akzentHell:'#F6DCC0', banner:'#B3261E', bannerRand:'#6F130E', bannerSchrift:'#FFF3D6',
      grund:'#BFDDD9', grund2:'#8FC0C4', land:'#F1DDA8', gruen:'#C9D292', wald:'#B5C680', acker:'#E9CE8A', sand:'#F7E7B9', spiel:'#EFC98F', sport:'#CBD396', wasser:'#8CC7CF', wasserTief:'#5BA3B0',
      strasse:'#FBF1D3', strassenRand:'#A57C46', weg:'#A57C46', wand:'#EBD2A0', wandDunkel:'#CFAE75', daecher:['#C96F3B','#B4552D','#D99A4E','#A8713C','#C24B32','#8C5A33'],
      baeume:['palme','palme','palme2','busch'], buesche:['busch','palme','busch'],
      spur:'stiefel', spurFarben:['#5B2F14'], spurAbstand:7, wegFarbe:'#F9EBC4', wegRand:'#B3261E', wegStrich:'5 3.4', ufer:'#FFF6D8', papier:.9,
      symbole:function(F, ink){ return {palme:palme(F('#6FA24B'), F('#8CBC5C'), ink), palme2:'<g transform="scale(-1.12 1.12)">'+palme(F('#7DAB4C'), F('#9AC466'), ink)+'</g>', busch:busch(F('#93B15C'), F('#BDD283'), ink)}; },
      umland:function(k){ var o='', i, z=k.zufall, x, y;
        o+=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(function(n){ var w=n*22.5*Math.PI/180; return '<path d="M48 236 L'+r(48+Math.cos(w)*600)+' '+r(236+Math.sin(w)*600)+'" stroke="'+k.ink+'" stroke-width=".18" opacity=".28"/>'; }).join('');
        for(i=0;i<120;i++){ x=20+z()*380; y=22+z()*254; if(k.frei(x, y, 5)) o+=g(x, y, .7+z()*.5, welle('#4F93A3')); }
        return o; },
      vorn:function(k){ return g(39, 41, .95, schiff(k.ink))+g(292, 38, .72, seeschlange(k.F('#6FA98C'), k.F('#C9DDA0'), k.ink))+bildchen(k.bild('flasche'), 15.5, 259, 30, 20); },
      kueste:function(k){ var p=k.inselPfad(0); return [[12,'#A9D6D6'],[8,'#C5E5DF'],[4.6,'#E3F1E2']].map(function(s){ return '<path d="'+p+'" fill="none" stroke="'+k.F(s[1])+'" stroke-width="'+(s[0]*2)+'" stroke-linejoin="round"/>'; }).join('')+'<path d="'+p+'" fill="none" stroke="'+k.ink+'" stroke-width="5.6" stroke-linejoin="round" opacity=".85"/><path d="'+p+'" fill="'+k.F('#F7E7B9')+'" stroke="'+k.F('#F7E7B9')+'" stroke-width="4.6" stroke-linejoin="round"/>'; },
      rahmen:function(B, H, F, ink){ return seil(B, H, 7, F('#D8AF6C'), F('#F3DDAE'), ink)+[[11,11],[B-11,11],[11,H-11],[B-11,H-11]].map(function(p){ return knoten(p[0], p[1], F('#D8AF6C'), ink); }).join(''); }
    },
    // ===== Professorin Knochenfeld: Urzeit-Insel =====
    urzeit:{
      schrift:'SW Ranchers', titelBreite:.45, ink:'#33301A', akzent:'#4D7C0F', akzentHell:'#E6EDC4', banner:'#4D7C0F', bannerRand:'#2C4A06', bannerSchrift:'#FFF6D8',
      grund:'#CFE3C4', grund2:'#9CC5A4', land:'#EFE2B4', gruen:'#C3D68B', wald:'#A7C273', acker:'#E3CB88', sand:'#F2E0AC', spiel:'#EBC588', sport:'#C6D88F', wasser:'#93CDBF', wasserTief:'#5FA998',
      strasse:'#FBF2D6', strassenRand:'#9B7A46', weg:'#9B7A46', wand:'#E7CFA0', wandDunkel:'#C8A970', daecher:['#A9793F','#8C6A34','#C08E4A','#7E8B3C','#B86F35','#96803A'],
      baeume:['schachtel','farn','palme','farn','schachtel'], buesche:['farn','busch','farn'],
      spur:'dino', spurFarben:['#6B3F16'], spurAbstand:7.4, wegFarbe:'#F8ECC6', wegRand:'#C2571A', ufer:'#F4EBC4', papier:.85,
      symbole:function(F, ink){ return {schachtel:schachtel(F('#7FA83F'), F('#5F8C33'), ink), farn:farn(F('#8FBF4B'), F('#6B9E3A'), ink), palme:palme(F('#6E9E3F'), F('#90B957'), ink), busch:busch(F('#8DAF4D'), F('#B9CF7C'), ink)}; },
      umland:function(k){ var o='', F=k.F, i, z=k.zufall, x, y;
        for(i=0;i<80;i++){ x=20+z()*380; y=22+z()*254; if(k.frei(x, y, 5)) o+=g(x, y, .6+z()*.5, welle('#5C9C86')); }
        return o; },
      vorn:function(k){ var o=g(41, 58, 1.12, vulkan(k.ink))+bildchen(k.bild('flatter'), 279, 20, 38, 30), F=k.F;
        [[14,284,34,1],[16,284,74,.86],[40,286,12,.8],[404,286,-30,.95],[406,284,-72,.8],[384,288,-8,.7]].forEach(function(b, i){ o+=g(b[0], b[1], b[3], blattgross(F(i%2 ? '#7FAE45' : '#5F9136'), F(i%2 ? '#6B9A38' : '#4E7C2C'), k.ink), b[2]); });
        return o; },
      kueste:function(k){ var p=k.inselPfad(0); return '<path d="'+p+'" fill="none" stroke="'+k.F('#B7DCC4')+'" stroke-width="20" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.F('#D5ECD0')+'" stroke-width="11" stroke-linejoin="round"/><g transform="translate(0 4.2)"><path d="'+p+'" fill="'+k.F('#8A6237')+'" stroke="'+k.ink+'" stroke-width="3.6" stroke-linejoin="round"/><path d="'+p+'" fill="'+k.F('#A9793F')+'" stroke="'+k.F('#A9793F')+'" stroke-width="2.4" stroke-linejoin="round"/></g><path d="'+p+'" fill="'+k.F('#C3D68B')+'" stroke="'+k.ink+'" stroke-width="3.4" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.F('#C3D68B')+'" stroke-width="2.4" stroke-linejoin="round"/>'; },
      rahmen:function(B, H, F, ink){   // Bambus, an den Ecken verschnürt
        function stab(x, y, l, quer){ var o='<rect x="0" y="-2.8" width="'+l+'" height="5.6" rx="2" fill="'+F('#C9B45A')+'" stroke="'+ink+'" stroke-width=".55"/><path d="M2 -1.3 H'+(l-2)+'" stroke="#fff" stroke-width=".8" opacity=".45"/>', i; for(i=26;i<l-12;i+=34) o+='<path d="M'+i+' -3 C'+(i+1.3)+' -1 '+(i+1.3)+' 1 '+i+' 3 M'+(i+1.6)+' -3 C'+(i+2.9)+' -1 '+(i+2.9)+' 1 '+(i+1.6)+' 3" fill="none" stroke="'+ink+'" stroke-width=".45"/>'; return '<g transform="translate('+x+' '+y+')'+(quer ? ' rotate(90)' : '')+'">'+o+'</g>'; }
        var o=stab(3, 9.5, B-6)+stab(3, H-9.5, B-6)+stab(9.5, 3, H-6, true)+stab(B-9.5, 3, H-6, true);
        [[9.5,9.5],[B-9.5,9.5],[9.5,H-9.5],[B-9.5,H-9.5]].forEach(function(p){ o+=g(p[0], p[1], 1, '<path d="M-4.5 -4.5 L4.5 4.5 M-3 -5.2 L5.2 3 M-5.2 -3 L3 5.2" stroke="'+ink+'" stroke-width="1.7" stroke-linecap="round"/><path d="M-4.5 -4.5 L4.5 4.5 M-3 -5.2 L5.2 3 M-5.2 -3 L3 5.2" stroke="'+F('#D9A55B')+'" stroke-width="1" stroke-linecap="round"/><path d="M4.5 -4.5 L-4.5 4.5 M3 -5.2 L-5.2 3 M5.2 -3 L-3 5.2" stroke="'+ink+'" stroke-width="1.7" stroke-linecap="round"/><path d="M4.5 -4.5 L-4.5 4.5 M3 -5.2 L-5.2 3 M5.2 -3 L-3 5.2" stroke="'+F('#E8BE7C')+'" stroke-width="1" stroke-linecap="round"/>'); });
        return o; }
    },
    // ===== Drache Dodo: Ritterland mit Burg und Bergen =====
    ritter:{
      schrift:'SW Almendra', titelBreite:.47, ink:'#3A2416', akzent:'#9F1239', akzentHell:'#F3D9D2', banner:'#9F1239', bannerRand:'#5E0A21', bannerSchrift:'#FFE9B0',
      grund:'#F0DFB6', grund2:'#DDC48E', land:'#F2E6C2', gruen:'#D0D79C', wald:'#B9C685', acker:'#EAD393', sand:'#F1DFAF', spiel:'#EBC79A', sport:'#CFD89E', wasser:'#9CC3D1', wasserTief:'#6C9FB3',
      strasse:'#FCF4DB', strassenRand:'#9C7446', weg:'#9C7446', wand:'#F4E6C8', wandDunkel:'#D3BC93', daecher:['#B4452F','#9E3B2B','#C45E38','#8E3F2F','#7A5C4B','#A94A3A'],
      baeume:['laub','tanne','laub2','tanne','laub'], buesche:['busch','laub2','busch'],
      spur:'huf', spurFarben:['#5B3518'], spurAbstand:6.4, wegFarbe:'#F9EFCF', wegRand:'#9F1239', wegStrich:'3.6 2.8', ufer:'#EFE6C6', papier:1,
      symbole:function(F, ink){ return {laub:laub(F('#8CA653'), F('#B7C97C'), F('#6C8840'), ink), laub2:laub(F('#A9A44B'), F('#CDC67A'), F('#87833A'), ink), tanne:tanne(F('#5F8049'), F('#48673A'), ink), busch:busch(F('#97AE5C'), F('#C2D08B'), ink)}; },
      umland:function(k){ var o='', F=k.F, z=k.zufall, p=[], i, y;
        for(i=0;i<70;i++){ y=26+z()*252; p.push([18+z()*384, y, z()]); }
        p.sort(function(a, b){ return a[1]-b[1]; });
        p.forEach(function(q){ if(!k.frei(q[0], q[1], 5)) return; o+=q[2]<.36 ? g(q[0], q[1], .75+q[2], berg(k.ink, F('#D6C59E'))) : g(q[0], q[1], .95, q[2]<.8 ? tanne(F('#7C935C'), F('#637C49'), k.ink) : laub(F('#9CAD62'), F('#C3CE8C'), F('#7D9150'), k.ink)); });
        return o; },
      vorn:function(k){ return g(41, 63, 1.02, burg(k.ink)); },
      kueste:function(k){ var p=k.inselPfad(0); return '<path d="'+p+'" fill="none" stroke="'+k.F('#FBF0D2')+'" stroke-width="13" stroke-linejoin="round" opacity=".9"/><path d="'+p+'" fill="none" stroke="'+k.ink+'" stroke-width="5" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.F('#CDBD9A')+'" stroke-width="4.2" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.ink+'" stroke-width="4.2" stroke-dasharray=".45 3.9" opacity=".7"/><path d="'+p+'" fill="none" stroke="'+k.F('#E6DABB')+'" stroke-width="1.7" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.ink+'" stroke-width="1.7" stroke-dasharray=".4 3.1" opacity=".55"/>'; },
      rahmen:function(B, H, F, ink){
        var o='<rect x="9.5" y="9.5" width="'+(B-19)+'" height="'+(H-19)+'" rx="1.5" fill="none" stroke="'+ink+'" stroke-width="7.4"/><rect x="9.5" y="9.5" width="'+(B-19)+'" height="'+(H-19)+'" rx="1.5" fill="none" stroke="'+F('#9F1239')+'" stroke-width="6.6"/><rect x="6.9" y="6.9" width="'+(B-13.8)+'" height="'+(H-13.8)+'" fill="none" stroke="'+F('#E9B949')+'" stroke-width=".8"/><rect x="12.1" y="12.1" width="'+(B-24.2)+'" height="'+(H-24.2)+'" fill="none" stroke="'+F('#E9B949')+'" stroke-width=".8"/>', d='', q='', i;
        function raute(x, y, s){ d+='M'+r(x-s)+' '+r(y)+' L'+r(x)+' '+r(y-s)+' L'+r(x+s)+' '+r(y)+' L'+r(x)+' '+r(y+s)+'Z '; }
        for(i=24;i<B-20;i+=(B-48)/36){ raute(i, 9.5, 1.5); raute(i, H-9.5, 1.5); q+='<circle cx="'+r(i+(B-48)/72)+'" cy="9.5" r=".5"/><circle cx="'+r(i+(B-48)/72)+'" cy="'+(H-9.5)+'" r=".5"/>'; }
        for(i=24;i<H-20;i+=(H-48)/24){ raute(9.5, i, 1.5); raute(B-9.5, i, 1.5); q+='<circle cy="'+r(i+(H-48)/48)+'" cx="9.5" r=".5"/><circle cy="'+r(i+(H-48)/48)+'" cx="'+(B-9.5)+'" r=".5"/>'; }
        o+='<path d="'+d+'" fill="'+F('#F2CF6B')+'"/><g fill="'+F('#F6E2A6')+'">'+q+'</g>';
        [[12,12],[B-12,12],[12,H-12],[B-12,H-12]].forEach(function(p, i){ o+=g(p[0], p[1], 1, '<path d="M0 -9.5 L8 -7 V1 C8 6 4 9 0 10.5 C-4 9 -8 6 -8 1 V-7Z" fill="'+F(i%3 ? '#1D4E89' : '#F2CF6B')+'" stroke="'+ink+'" stroke-width=".7" stroke-linejoin="round"/><path d="M0 -9.5 L8 -7 V1 C8 6 4 9 0 10.500Z" fill="'+F(i%3 ? '#F2CF6B' : '#9F1239')+'"/><path d="M0 -5.5 C-3.2 -1.5 -3.7 .5 -2.8 2.6 C-2 4.4 2 4.4 2.8 2.6 C3.7 .5 2.5 -1.3 1.5 -2.4 C1.2 -1 .8 -.4 .1 -.3 C.6 -2.2 .6 -4 0 -5.500Z" fill="'+F('#F0702A')+'" stroke="'+ink+'" stroke-width=".5" stroke-linejoin="round"/>'); });
        return o; }
    },
    // ===== Kommissarin Krümel: Stadtplan aus der Ermittler-Mappe =====
    stadtplan:{
      schrift:'SW Elite', titelBreite:.6, ink:'#33261D', akzent:'#1F5FA8', akzentHell:'#DCE8F4', banner:'#7A4B26', bannerRand:'#4A2B12', bannerSchrift:'#FFF3DA',
      grund:'#E9D9B8', grund2:'#CDB282', land:'#F6EFDC', gruen:'#CFDDAE', wald:'#B9CF98', acker:'#EBDDAE', sand:'#F2E5C0', spiel:'#F2D1A8', sport:'#CCDCAC', wasser:'#A5CBE0', wasserTief:'#74A6C6',
      strasse:'#FFFFFF', strassenRand:'#8D7A66', weg:'#8D7A66', wand:'#F0DFC6', wandDunkel:'#CDB594', daecher:['#C0563E','#A66A4A','#8F7A6B','#B98A4A','#7D8C99','#A84D3C'],
      baeume:['laub','laub2','laub'], buesche:['busch','laub','busch'],
      spur:'kruemel', spurFarben:['#8A5522'], spurAbstand:4.6, wegFarbe:'#FFF8E3', wegRand:'#C0392B', wegStrich:'4 2.6', ufer:'#E8F1F4', papier:.8,
      symbole:function(F, ink){ return {laub:laub(F('#8FB463'), F('#BBD48E'), F('#6E944A'), ink), laub2:laub(F('#A6B65A'), F('#CFD78C'), F('#83953F'), ink), busch:busch(F('#9DBB6C'), F('#C8DA9A'), ink)}; },
      umland:function(k){ var o='', i, F=k.F; for(i=18;i<285;i+=7) o+='<path d="M16 '+i+' H404" stroke="'+F('#B99B6B')+'" stroke-width=".18" opacity=".5"/>';
        return o; },
      vorn:function(k){ return bildchen(k.bild('dose'), 18, 24, 38, 26)+bildchen(k.bild('glitzi'), 282, 18, 31, 30); },
      kueste:function(k){ var p=k.inselPfad(0); return '<path d="'+p+'" fill="#3B2A14" opacity=".22" transform="translate(1.8 2.6)"/><path d="'+p+'" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="'+p+'" fill="none" stroke="'+k.ink+'" stroke-width=".5" stroke-dasharray="1.6 1.4" transform="translate(0 0)"/>'; },
      rahmen:function(B, H, F, ink){ var o='<rect x="6.5" y="6.5" width="'+(B-13)+'" height="'+(H-13)+'" fill="none" stroke="'+ink+'" stroke-width=".7"/><rect x="12.5" y="12.5" width="'+(B-25)+'" height="'+(H-25)+'" fill="none" stroke="'+ink+'" stroke-width=".7"/>', i, n=30, b=(B-25)/n, m=20, h=(H-25)/m, d='';
        for(i=0;i<n;i+=2) d+='M'+r(12.5+i*b)+' 8.8 h'+r(b)+' v2.6 h'+r(-b)+'Z M'+r(12.5+(i+1)*b)+' '+(H-11.4)+' h'+r(b)+' v2.6 h'+r(-b)+'Z ';
        for(i=0;i<m;i+=2) d+='M8.8 '+r(12.5+i*h)+' h2.6 v'+r(h)+' h-2.600Z M'+(B-11.4)+' '+r(12.5+(i+1)*h)+' h2.6 v'+r(h)+' h-2.600Z ';
        return o+'<path d="'+d+'" fill="'+F('#7A4B26')+'"/>'; }
    }
  };
  // Ohne eigene Welt: altes Pergament, passt zu jeder Geschichte
  WELTEN.pergament=Object.assign({}, WELTEN.stadtplan, {schrift:'SW Fondamento', titelBreite:.5, akzent:'#7A4B26', spur:'stiefel', spurFarben:['#5B3518'], spurAbstand:7,
    umland:function(k){ var o='', z=k.zufall, i, p=[]; for(i=0;i<60;i++) p.push([18+z()*384, 24+z()*256, z()]); p.sort(function(a, b){ return a[1]-b[1]; });
      p.forEach(function(q){ if(k.frei(q[0], q[1], 5)) o+=q[2]<.4 ? g(q[0], q[1], .8+q[2], berg(k.ink, k.F('#D8C8A2'))) : g(q[0], q[1], 1, tanne(k.F('#8FA06A'), k.F('#74875A'), k.ink)); }); return o; },
    kueste:function(k){ return WELTEN.see.kueste(k); }});


  // ===== Wichtel Bommi: Winterwald und Ringelsocken, für die Druckvorlagen der Wichtelgeschichten =====
  function schneetanne(ink, F){ return tanne(F('#4F8A5B'), F('#3C6F49'), ink)+'<path d="M0 -7 L.75 -5.7 C.4 -5.9 .1 -5.4 -.2 -5.7 C-.4 -5.5 -.6 -5.6 -.75 -5.7Z M-1.4 -3.7 C-.9 -4 -.6 -3.5 -.2 -3.8 C.2 -3.5 .7 -3.9 1.3 -3.8 L1.6 -3.1 C1 -3.3 .7 -2.8 .2 -3.1 C-.3 -2.8 -.9 -3.2 -1.6 -3.1Z M-1.9 -1.7 C-1.2 -2 -.8 -1.4 -.2 -1.8 C.4 -1.4 1.2 -1.9 1.9 -1.7 L2.2 -1 C1 -.7 -1 -.7 -2.2 -1Z" fill="#fff" stroke="'+ink+'" stroke-width=".1"/>'; }
  function zweig(l, F, beeren){   // Tannenzweig, Ansatz bei (0,0), zeigt nach rechts
    var o='<path d="M0 0 Q'+r(l*.5)+' -1 '+r(l)+' .4" fill="none" stroke="#7A5230" stroke-width=".7" stroke-linecap="round"/>', a='', b='', i, n=Math.round(l/1.05);
    for(i=1;i<=n;i++){ var x=i*l/n, y=-Math.sin(i/n*Math.PI)*.5+i/n*.3, q=3.4*(1-i/n*.55); (i%2 ? 0 : 1); a+='M'+r(x-.6)+' '+r(y)+' l'+r(q*.62)+' '+r(-q)+' '; b+='M'+r(x-.6)+' '+r(y)+' l'+r(q*.72)+' '+r(q*.9)+' '; }
    o+='<path d="'+a+'" stroke="'+F('#5B9A63')+'" stroke-width=".75" stroke-linecap="round" fill="none"/><path d="'+b+'" stroke="'+F('#3F7A4C')+'" stroke-width=".75" stroke-linecap="round" fill="none"/>';
    if(beeren) o+='<circle cx="1.2" cy="1.3" r="1.15" fill="'+F('#C8332B')+'"/><circle cx="2.9" cy="-.6" r="1.15" fill="'+F('#D9463C')+'"/><circle cx=".6" cy="-1" r="1.15" fill="'+F('#B32A22')+'"/><circle cx="2.6" cy="-.9" r=".3" fill="#fff"/><circle cx=".9" cy="1" r=".3" fill="#fff"/>';
    return o; }
  function bommel(R, F, ink){ var o='', i, d=''; for(i=0;i<22;i++){ var w=i*360/22*Math.PI/180, q=R*(i%2 ? 1.02 : .86); d+=(i?'L':'M')+r(Math.cos(w)*q)+' '+r(Math.sin(w)*q); } o='<path d="'+d+'Z" fill="#fff" stroke="'+ink+'" stroke-width="'+r(R*.09)+'" stroke-linejoin="round"/>';
    for(i=0;i<14;i++){ var v=i*137.5*Math.PI/180, z=R*.2+R*.55*((i*7)%10)/10; o+='<path d="M'+r(Math.cos(v)*z)+' '+r(Math.sin(v)*z)+' l'+r(Math.cos(v)*R*.2)+' '+r(Math.sin(v)*R*.2)+'" stroke="'+F('#D5CFC6')+'" stroke-width="'+r(R*.09)+'" stroke-linecap="round"/>'; } return o; }
  function wichtelhaus(ink, F, dach){ return '<path d="M-5.6 0 C-6.2 -4 -5.4 -7 -4.8 -9 H4.8 C5.4 -7 6.2 -4 5.6 0Z" fill="'+F('#FBEFD9')+'" stroke="'+ink+'" stroke-width=".45"/><path d="M4.4 -15.5 V-21.5 H7.4 V-13Z" fill="'+F('#B98A62')+'" stroke="'+ink+'" stroke-width=".4"/><path d="M4 -21.3 h3.9 c.4 -1.6 -4.3 -1.6 -3.9 0Z" fill="#fff" stroke="'+ink+'" stroke-width=".3"/>'+
    '<path d="M-10 -8.2 C-9.4 -16 -4 -19.8 0 -19.8 C4 -19.8 9.4 -16 10 -8.2 C5 -6.4 -5 -6.4 -10 -8.2Z" fill="'+F(dach)+'" stroke="'+ink+'" stroke-width=".5" stroke-linejoin="round"/><path d="M-7.7 -14 C-6 -18 -3 -19.8 0 -19.8 C3.2 -19.8 6 -18 7.6 -14.2 C6.3 -12.6 5.2 -14.6 3.8 -13.6 C2.4 -12.2 1 -14.8 -.6 -13.6 C-2.2 -12.2 -3.2 -14.6 -4.8 -13.6 C-6 -12.8 -7 -13.2 -7.7 -14Z" fill="#fff" stroke="'+ink+'" stroke-width=".35"/><circle cx="-5" cy="-10.4" r="1" fill="#fff"/><circle cx="1" cy="-10.2" r="1.2" fill="#fff"/><circle cx="6.3" cy="-10.4" r=".9" fill="#fff"/>'+
    '<path d="M-1.9 0 V-3.6 A1.9 1.9 0 0 1 1.9 -3.6 V0Z" fill="'+F('#B8322A')+'" stroke="'+ink+'" stroke-width=".4"/><circle cx="1" cy="-2" r=".28" fill="#F2CF6B"/><circle cx="-3.8" cy="-4.2" r="1.15" fill="'+F('#FFD766')+'" stroke="'+ink+'" stroke-width=".35"/><circle cx="3.9" cy="-4.2" r="1.15" fill="'+F('#FFD766')+'" stroke="'+ink+'" stroke-width=".35"/><path d="M-3.8 -5.3 V-3.100 M-4.9 -4.2 H-2.7 M3.9 -5.3 V-3.100 M2.8 -4.2 H5" stroke="'+ink+'" stroke-width=".25"/>'; }
  WELTEN.wichtel=Object.assign({}, WELTEN.pergament, {schrift:'SW Berkshire', titelBreite:.52, ink:'#3B2F25', akzent:'#A32A22', akzentHell:'#F8E4DC', banner:'#B8322A', bannerRand:'#7C1D17', bannerSchrift:'#FFF7E6',
    rahmen:function(B, H, F, ink){   // Ringelband wie Bommis Socken, in den Ecken Bommel mit Tannenzweigen
      var o='<path d="M6.5 6.5 H'+(B-6.5)+' V'+(H-6.5)+' H6.5Z M11.5 11.5 V'+(H-11.5)+' H'+(B-11.5)+' V11.5Z" fill="#fff" stroke="'+ink+'" stroke-width=".5" fill-rule="evenodd"/>', d='', i, n=Math.round((B-26)/8), s=(B-26)/n, m=Math.round((H-26)/8), t=(H-26)/m;
      for(i=0;i<n;i++) d+='M'+r(13+i*s)+' 6.9 h'+r(s*.5)+' l1.6 4.2 h'+r(-s*.5)+'Z M'+r(13+i*s)+' '+(H-6.9)+' h'+r(s*.5)+' l1.6 -4.2 h'+r(-s*.5)+'Z ';
      for(i=0;i<m;i++) d+='M6.9 '+r(13+i*t)+' v'+r(t*.5)+' l4.2 1.6 v'+r(-t*.5)+'Z M'+(B-6.9)+' '+r(13+i*t)+' v'+r(t*.5)+' l-4.2 1.6 v'+r(-t*.5)+'Z ';
      o+='<path d="'+d+'" fill="'+F('#C8332B')+'"/>';
      [[9,9,0],[B-9,9,90],[B-9,H-9,180],[9,H-9,270]].forEach(function(p){ o+=g(p[0], p[1], 1, g(1, -1, 1.15, zweig(17, F), 6)+g(-1, 1, 1.15, '<g transform="scale(1 -1)">'+zweig(17, F)+'</g>', 84)+g(3.5, 3.5, 1, zweig(12, F, true), 45), p[2])+g(p[0], p[1], 1, bommel(5.4, F, ink)); });
      return o; }});

  // ---------- Szenen: kleine Landschaft, 180 × 62 mm, Boden unten; für Stationskarten, Einladung und Urkunde ----------
  // k: {F, ink, bild(name), ohne: Datei der Figur, die schon daneben steht}; nr wechselt die Figur
  function huegel(d, f, ink){ return '<path d="'+d+'" fill="'+f+'" stroke="'+ink+'" stroke-width=".4" stroke-linejoin="round"/>'; }
  function reihe(l, sym){ return l.slice().sort(function(a, b){ return a[1]-b[1]; }).map(function(p){ return g(p[0], p[1], p[2], sym[p[3]]); }).join(''); }
  var SZENE={
    zauberwald:function(k, nr){ var F=k.F, s=WELTEN.zauberwald.symbole(F, k.ink), i=nr%3, o='';
      [[20,10,1.6],[52,5,1.1],[118,8,1.5],[160,14,1.2],[90,4,1]].forEach(function(p){ o+=stern(p[0], p[1], p[2]*1.5, F('#FFE27A'), k.ink, p[0]*5); });
      o+=g(i===1 ? 124 : 58, 50, 1, regenbogen(38, 3.2, FARBIG.map(F)))+g(150, 20, .62, wolke(1, '#fff', k.ink))+g(18, 24, .5, wolke(1, '#fff', k.ink));
      o+=huegel('M0 62 V48 C30 36 62 40 92 46 C124 52 150 38 180 44 V62Z', F('#CDEAB6'), k.ink)+g(i===1 ? 86 : 20, 51, .7, wolke(1, '#fff', k.ink))+g(i===1 ? 162 : 96, 52, .7, wolke(1, '#fff', k.ink));
      o+=reihe([[8,58,1.7,'zuckerRosa'],[34,59,1.25,'zuckerMint'],[112,59,1.35,'zuckerLila'],[130,56,1.8,'zuckerRosa'],[146,60,1.3,'laub'],[172,59,1.9,'zuckerMint'],[24,61,1.6,'pilz'],[122,61,1.7,'pilz'],[66,61,1.5,'blumeRosa'],[72,60,1.3,'blumeBlau'],[82,61,1.5,'blumeRosa'],[155,61,1.5,'blumeBlau']], s);
      return o; },
    see:function(k, nr){ var F=k.F, s=WELTEN.see.symbole(F, k.ink), o='', i, wer=[['moewe',26,28],['papagei',21,35],['flasche',34,22]][nr%3];
      o+=g(40, 34, 1.15, schiff(k.ink))+'<path d="M0 42 q6 -3 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V62 H0Z" fill="'+F('#9FD0D6')+'" stroke="'+k.ink+'" stroke-width=".4"/>';
      for(i=0;i<9;i++) o+=g(10+i*13, 50+(i%3)*3, .8, welle('#4F93A3'));
      o+=huegel('M84 62 C96 50 122 47 148 48 C162 48 172 50 180 52 V62Z', F('#F3DFA8'), k.ink)+reihe([[132,54,2.6,'palme'],[164,56,3,'palme2'],[148,58,1.6,'busch'],[174,60,1.5,'busch']], s)+bildchen(k.bild(wer[0]), 108-wer[1]/2, 61-wer[2], wer[1], wer[2]);
      return o; },
    urzeit:function(k, nr){ var F=k.F, s=WELTEN.urzeit.symbole(F, k.ink), wer=[['rumms',40,36.7],['fips',36,35],['flatter',42,33]][nr%3], o='';
      o+=g(34, 44, 1.25, vulkan(k.ink))+huegel('M0 62 V44 C24 36 60 40 92 44 C124 48 150 36 180 42 V62Z', F('#C9DC93'), k.ink);
      o+=reihe([[8,57,2.3,'schachtel'],[66,54,1.8,'schachtel'],[168,56,2.5,'schachtel'],[24,61,1.8,'farn'],[52,61,2,'farn'],[78,61,1.6,'farn'],[142,60,1.9,'farn'],[156,61,1.7,'palme'],[176,62,1.7,'farn']], s)+bildchen(k.bild(wer[0]), 112-wer[1]/2, (nr%3===2 ? 46 : 61)-wer[2], wer[1], wer[2]);
      return o; },
    ritter:function(k, nr){ var F=k.F, s=WELTEN.ritter.symbole(F, k.ink), wer=[['../figuren/rupert',36,36],['../figuren/dodo',42,42],['topf',30,27]][nr%3===1 && /dodo/.test(k.ohne||'') ? 2 : nr%3], o='';
      o+=g(78, 42, 1.5, berg(k.ink, F('#D6C59E')))+g(96, 42, 1.9, berg(k.ink, F('#CDBE9E')))+g(152, 42, 1.6, berg(k.ink, F('#D6C59E')));
      o+=huegel('M0 62 V46 C26 38 62 42 92 44 C126 48 150 38 180 43 V62Z', F('#CFDB9E'), k.ink)+g(36, 48, 1.35, burg(k.ink));
      o+=reihe([[6,58,1.7,'tanne'],[14,60,1.4,'tanne'],[70,58,1.7,'laub'],[80,60,1.4,'tanne'],[148,58,1.8,'tanne'],[158,60,1.5,'laub2'],[170,59,2,'tanne'],[177,61,1.5,'busch'],[92,61,1.5,'busch']], s)+bildchen(k.bild(wer[0]), 118-wer[1]/2, 61-wer[2], wer[1], wer[2]);
      return o; },
    stadtplan:function(k, nr){ var F=k.F, s=WELTEN.stadtplan.symbole(F, k.ink), wer=/kruemel/.test(k.ohne||'') && nr%3===0 ? ['dose',34,24] : [['schnuffel',30,34],['glitzi',34,33],['schleich',34,28]][nr%3], o='', d=['#C0563E','#A66A4A','#7D8C99','#B98A4A','#A84D3C','#8F7A6B'], i;
      for(i=0;i<6;i++){ var x=[4,24,42,62,142,160][i], h=[20,26,18,23,24,18][i]; o+='<path d="M'+x+' 54 V'+(54-h)+' H'+(x+16)+' V54Z" fill="'+F(i%2 ? '#F0DFC6' : '#E7D0AE')+'" stroke="'+k.ink+'" stroke-width=".4"/><path d="M'+(x-1.5)+' '+(54-h)+' L'+(x+8)+' '+(54-h-9)+' L'+(x+17.5)+' '+(54-h)+'Z" fill="'+F(d[i])+'" stroke="'+k.ink+'" stroke-width=".4" stroke-linejoin="round"/><path d="M'+(x+3)+' '+(54-h+5)+' h3 v4 h-3Z M'+(x+10)+' '+(54-h+5)+' h3 v4 h-3Z M'+(x+6.5)+' 54 v-6 h3.5 v6" fill="'+F('#A5CBE0')+'" stroke="'+k.ink+'" stroke-width=".35"/>'; }
      o+=huegel('M0 62 V54 H180 V62Z', F('#DCE6BF'), k.ink)+reihe([[86,59,1.8,'laub'],[138,60,1.7,'laub2'],[22,60,1.4,'busch'],[178,60,1.6,'laub']], s)+bildchen(k.bild(wer[0]), 112-wer[1]/2, 61-wer[2], wer[1], wer[2]);
      return o; }
  };
  SZENE.wichtel=function(k, nr){ var F=k.F, i=nr%3, o='', t=schneetanne(k.ink, F), flocken=[[12,14,.8],[30,6,.6],[49,18,.9],[66,8,.6],[84,16,.8],[101,5,.7],[122,13,.9],[139,6,.6],[156,17,.8],[172,9,.7],[22,27,.6],[92,28,.6],[166,28,.6]];
    flocken.forEach(function(p){ o+=funkeln(p[0], p[1], p[2]*1.7, F('#A9C6DC')); });
    o+=huegel('M0 62 V44 C24 34 52 36 84 42 C118 48 150 32 180 40 V62Z', F('#DCE9F3'), k.ink)+g(i===1 ? 134 : 60, 46, 1.05, wichtelhaus(k.ink, F, '#C8332B'))+g(i===1 ? 160 : 84, 48, .8, wichtelhaus(k.ink, F, i===2 ? '#4F8A5B' : '#D98A2B'));
    [[8,46,2.6],[24,44,2],[38,45,2.4],[104,49,2.2],[116,48,1.7],[i===1 ? 78 : 146,46,2.6],[i===1 ? 64 : 160,45,2],[174,46,2.7]].forEach(function(p){ o+=g(p[0], p[1], p[2], t); });
    o+=huegel('M0 62 V52 C30 46 60 50 92 54 C124 58 152 48 180 51 V62Z', F('#F7FBFE'), k.ink)+g(96, 60.5, 1.9, pilz(k.ink))+g(102, 61, 1.3, pilz(k.ink));
    if(!k.ohne) o+=bildchen(k.bild('bommi'), i===1 ? 26 : 112, 13, 24, 47.5);
    return o; };
  SZENE.pergament=function(k){ var F=k.F, s=WELTEN.stadtplan.symbole(F, k.ink); return [30,52,120,146].map(function(x, i){ return g(x, 44, 1.6+i%2*.5, berg(k.ink, F('#D8C8A2'))); }).join('')+huegel('M0 62 V46 C40 38 80 44 110 46 C140 48 160 42 180 44 V62Z', F('#DDE0B0'), k.ink)+reihe([[12,58,1.8,'laub'],[70,60,1.6,'laub2'],[96,59,1.8,'laub'],[168,59,1.9,'laub2'],[134,61,1.5,'busch']], s)+g(150, 60, .001, ''); };

  // Siegel mit Bändern (36 × 44) für Einladung und Urkunde: druckschmuck.js und papier-kern.js (UNICORN-496)
  function siegel(F, akzent, ink){
    var z='', i; for(i=0;i<20;i++){ var w=i*18*Math.PI/180; z+='<circle cx="'+(18+Math.cos(w)*14.2).toFixed(2)+'" cy="'+(17+Math.sin(w)*14.2).toFixed(2)+'" r="2.5"/>'; }
    return '<path d="M10 26 L5 42 L11.5 39.5 L15 44 L18 30Z M26 26 L31 42 L24.5 39.5 L21 44 L18 30Z" fill="'+F(akzent)+'" stroke="'+ink+'" stroke-width=".5" stroke-linejoin="round"/><g fill="'+F('#EFC04A')+'" stroke="'+ink+'" stroke-width=".5">'+z+'</g><circle cx="18" cy="17" r="14" fill="'+F('#F6D26B')+'"/><circle cx="18" cy="17" r="11.5" fill="'+F('#FBE49A')+'" stroke="'+ink+'" stroke-width=".4"/><circle cx="18" cy="17" r="10" fill="none" stroke="'+akzent+'" stroke-width=".5" stroke-dasharray=".1 1.4" stroke-linecap="round"/>'+stern(18, 17, 7.5, F(akzent), ink, 0);
  }
  var API={holen:function(n){ return WELTEN[n] || WELTEN.pergament; }, namen:Object.keys(WELTEN), SPUR:SPUR,
    szene:function(n, k, nr){ return (SZENE[n]||SZENE.pergament)(k, nr||0); }, teile:{siegel:siegel, stern:stern, funkeln:funkeln, wolke:wolke, regenbogen:regenbogen, schiff:schiff, burg:burg, vulkan:vulkan, berg:berg, palme:palme, blattgross:blattgross, laub:laub, tanne:tanne, busch:busch, farn:farn, welle:welle, zweig:zweig, bommel:bommel, wichtelhaus:wichtelhaus, schneetanne:schneetanne, seeschlange:seeschlange, seil:seil, knoten:knoten, g:g, FARBIG:FARBIG}};
  if(typeof module!=='undefined' && module.exports) module.exports=API; else wurzel.SchatzWelten=API;
})(this);
