// Gedruckte Schatzkarte in A3 quer (UNICORN-434): die echte Umgebung der geplanten Route, gezeichnet in der Welt der Geschichte.
// Häuser, Straßen, Wasser, Wald und Wiesen kommen aus app/umgebung.js (über den Karten-Worker, Daten © OpenStreetMap), der Weg und die
// Stationen aus dem Planer. Reine Rechnerei ohne Netz: läuft im Browser (window.SchatzKarte) und in Node (tests/schatzkarte.test.cjs).
//   SchatzKarte.ausschnitt(plan, n)  → {s, w, n, o} in Grad: diese Gegend braucht die Karte (null: keine brauchbare Route)
//   SchatzKarte.svg({...})           → {svg, art:'route'|'muster'}; alle Maße in Millimetern (viewBox 0 0 420 297)
//     kennung      Vorsilbe für ids (mehrere Karten auf einer Seite)
//     welt         Name aus schatzkarte-welten.js
//     titel, unter, liste, fuer, heimweg, start, ziel, platz   Texte
//     stationen    [{titel, ort, bild}]  bild = fertiges <svg viewBox="0 0 200 200">…</svg>
//     plan, umgebung   Route aus dem Planer, Antwort von /umgebung; fehlt die Route, entsteht eine erfundene Landschaft
//     strassen     true: Straßennamen auf die Karte;  sw: hell zum Anmalen;  kreuz: false = kein X am Ziel
//     ordner       'themen/piraten/', figur {datei|svg, b, h}, begleiter [{datei, b, h}]
(function(wurzel){
  'use strict';
  var Welten=typeof module!=='undefined' && module.exports ? require('./schatzkarte-welten.js') : wurzel.SchatzWelten;
  var B=420, H=297, RAD=Math.PI/180;
  var INSEL={x:166, y:164, a:147, b:113, n:4.4};           // Land: weiche Form, darin die echte Umgebung
  var FELD={x:44, y:78, b:244, h:176};                     // hier liegen alle Stationen
  var LISTE={x:321, y:67, b:76};
  // Zwei Zeichnungen, ein Zeichner: die große Karte (A3 quer) und die Wegkarte je Station (UNICORN-438, A4 hochkant, wegkarte-kern.js).
  // g: um wie viel Wege, Spuren, Bäume und Schilder größer sind;  smax: höchstens so viele Millimeter je Meter;  grenze: hier stehen die Stationsbilder
  var GROSS={B:B, H:H, insel:INSEL, feld:FELD, g:1, smax:.62, grenze:[30, 58, 306, 270]}, TEIL={B:210, H:297, insel:{x:105, y:121, a:88, b:76, n:4.4}, feld:{x:40, y:74, b:130, h:100}, g:1.3, smax:1.15, grenze:[33, 64, 177, 184]}, M=GROSS;
  function mitMassen(m, tun){ var alt=M; function setze(q){ M=q; B=q.B; H=q.H; INSEL=q.insel; FELD=q.feld; } setze(m); try{ return tun(); } finally{ setze(alt); } }
  var SCHRIFT="'SW Fondamento','Trebuchet MS',Georgia,serif", ZAHL="'Baloo 2','Trebuchet MS',Arial,sans-serif";

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function r(z){ return Math.round(z*100)/100; }
  function r1(z){ return Math.round(z*10)/10; }
  function klemm(z, a, b){ return Math.max(a, Math.min(b, z)); }
  function zufall(s){ return function(){ s|=0; s=s+0x6D2B79F5|0; var t=Math.imul(s^s>>>15, 1|s); t=t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function hash(x, y){ var h=Math.imul(Math.round(x*97)^Math.imul(Math.round(y*89), 2654435761), 1597334677); return ((h^h>>>15)>>>0)/4294967296; }
  function linie(P){ var d='', i; for(i=0;i<P.length;i++) d+=(i?'L':'M')+r(P[i][0])+' '+r(P[i][1]); return d; }
  function abst(a, b){ var x=a[0]-b[0], y=a[1]-b[1]; return Math.sqrt(x*x+y*y); }
  function mischen(hex, anteil, ziel){ var m=/^#?([0-9a-f]{6})$/i.exec(hex||''); if(!m) return hex; var n=parseInt(m[1],16), z=parseInt((ziel||'ffffff'),16); return '#'+[16,8,0].map(function(v){ var a=(n>>v)&255, b=(z>>v)&255, c=Math.round(a+(b-a)*anteil).toString(16); return c.length<2 ? '0'+c : c; }).join(''); }

  // ---------- Lage: Grad → Millimeter ----------
  function gut(p){ return p && p[0]!=null && p[1]!=null && isFinite(+p[0]) && isFinite(+p[1]); }
  function lage(plan, n){
    if(!plan || !Array.isArray(plan.stationen) || plan.stationen.length<n || n<2) return null;
    var st=plan.stationen.slice(0, n).map(function(s){ return [s && s.lat, s && s.lng]; });
    if(!st.every(gut)) return null;
    st=st.map(function(p){ return [+p[0], +p[1]]; });
    function rein(l){ return Array.isArray(l) ? l.filter(gut).map(function(p){ return [+p[0], +p[1]]; }) : []; }
    var route=rein(plan.route), heim=rein(plan.heimRoute); if(route.length<2) route=st;
    var lat0=st[0][0], lng0=st[0][1], kx=111320*Math.cos(lat0*RAD), ky=110540;
    function meter(p){ return [(p[1]-lng0)*kx, -(p[0]-lat0)*ky]; }
    function grenzen(P){ var g=[Infinity, Infinity, -Infinity, -Infinity]; P.forEach(function(p){ g[0]=Math.min(g[0],p[0]); g[1]=Math.min(g[1],p[1]); g[2]=Math.max(g[2],p[0]); g[3]=Math.max(g[3],p[1]); }); return g; }
    var alles=route.concat(st, heim).map(meter), g=grenzen(alles), bw=g[2]-g[0], bh=g[3]-g[1];
    if(!(Math.max(bw, bh)>=40)) return null;                                              // alles auf einem Fleck
    function passt(x, y){ return Math.min(FELD.b/Math.max(x, 1), FELD.h/Math.max(y, 1)); }
    var gedreht=passt(bh, bw)>passt(bw, bh)*1.25;                                         // hochkant: Norden zeigt nach links, dafür wird alles größer
    function drehen(p){ return gedreht ? [p[1], -p[0]] : p; }
    g=grenzen(alles.map(drehen)); bw=g[2]-g[0]; bh=g[3]-g[1];
    var s=Math.min(passt(bw, bh), M.smax);                                                  // höchstens etwa 1:1600, sonst sieht man zu wenig Umgebung
    var ox=FELD.x+FELD.b/2-(g[0]+g[2])/2*s, oy=FELD.y+FELD.h/2-(g[1]+g[3])/2*s;
    function mm(lat, lng){ var p=drehen(meter([lat, lng])); return [ox+p[0]*s, oy+p[1]*s]; }
    function zurueck(x, y){ var p=[(x-ox)/s, (y-oy)/s]; if(gedreht) p=[-p[1], p[0]]; return [lat0-p[1]/ky, lng0+p[0]/kx]; }
    function l(P){ return P.map(function(p){ return mm(p[0], p[1]); }); }
    var W=l(route), S=l(st); if(abst(W[0], S[0])>.6) W.unshift(S[0]); if(abst(W[W.length-1], S[n-1])>.6) W.push(S[n-1]);
    return {mm:mm, zurueck:zurueck, s:s, nord:gedreht ? -90 : 0, weg:W, stationen:S, heim:heim.length>1 ? l(heim) : null};
  }
  // ---------- Etappe von Station i zu i+1 (i ab 0): der Teil der Route dazwischen, in Gehrichtung gedreht (oben ist vorn) ----------
  // Ergebnis wie lage(), dazu meter: [[x, y]] in Metern (gedreht), laenge und genau (false: nur Luftlinie, keine Abzweige nennen)
  function etappe(plan, n, i){
    if(!plan || !Array.isArray(plan.stationen) || plan.stationen.length<n || i<0 || i+1>=n) return null;
    var st=plan.stationen.slice(0, n); if(!st.every(function(q){ return q && gut([q.lat, q.lng]); })) return null;
    var lat0=+st[i].lat, lng0=+st[i].lng, kx=111320*Math.cos(lat0*RAD), ky=110540;
    function meter(p){ return [(p[1]-lng0)*kx, -(p[0]-lat0)*ky]; }
    var S=st.map(function(q){ return meter([+q.lat, +q.lng]); }), R=(Array.isArray(plan.route) ? plan.route.filter(gut) : []).map(function(p){ return meter([+p[0], +p[1]]); }), genau=R.length>1 && !plan.luft;
    if(!genau) R=S.slice();
    // Wo auf der Route liegt welche Station? Der Reihe nach, bei mehreren Stellen (Hin- und Rückweg) die mit der passenden Strecke („nachMeter“)
    var L=[0], j; for(j=1;j<R.length;j++) L.push(L[j-1]+abst(R[j-1], R[j]));
    function stelle(p, ab, soll){ var K=[], min=Infinity; for(var j=1;j<R.length;j++){ if(L[j]<ab-.01) continue; var a=R[j-1], b=R[j], l=L[j]-L[j-1], t=l ? klemm(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(l*l), 0, 1) : 0, z=Math.max(ab, L[j-1]+t*l); t=l ? (z-L[j-1])/l : 0;
        var q=[a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t], d=abst(q, p); K.push({z:z, d:d}); min=Math.min(min, d); }
      K=K.filter(function(x){ return x.d<=min+8; }); if(!K.length) return ab; return K.reduce(function(m, x){ return soll==null ? m : Math.abs(x.z-soll)<Math.abs(m.z-soll) ? x : m; }).z; }
    var pos=[], ab=0; for(j=0;j<=i+1;j++){ ab=genau ? stelle(S[j], ab, st[j].nachMeter) : L[j]; pos.push(ab); }
    function punkt(z){ for(var j=1;j<R.length;j++) if(L[j]>=z){ var l=L[j]-L[j-1], t=l ? (z-L[j-1])/l : 0; return [R[j-1][0]+(R[j][0]-R[j-1][0])*t, R[j-1][1]+(R[j][1]-R[j-1][1])*t]; } return R[R.length-1]; }
    var P=[S[i], punkt(pos[i])]; for(j=0;j<R.length;j++) if(L[j]>pos[i]+.5 && L[j]<pos[i+1]-.5) P.push(R[j]); P.push(punkt(pos[i+1]), S[i+1]);
    P=P.filter(function(p, j){ return !j || j===P.length-1 || abst(p, P[j-1])>1; }); if(P.length>2 && abst(P[P.length-1], P[P.length-2])<=1) P.splice(P.length-2, 1);
    var laenge=0; for(j=1;j<P.length;j++) laenge+=abst(P[j-1], P[j]); var nah=laenge<8; if(P.length<2) P=[S[i], S[i+1]];   // nah: zwei Stationen am selben Fleck
    // Oben ist, wohin die ersten Schritte gehen
    var vor=P[P.length-1], weit=Math.min(18, laenge*.4), lauf=0; for(j=1;j<P.length;j++){ var st1=abst(P[j-1], P[j]); if(lauf+st1>=weit){ var an=st1 ? (weit-lauf)/st1 : 0; vor=[P[j-1][0]+(P[j][0]-P[j-1][0])*an, P[j-1][1]+(P[j][1]-P[j-1][1])*an]; break; } lauf+=st1; }
    var w=nah ? 0 : -Math.PI/2-Math.atan2(vor[1]-P[0][1], vor[0]-P[0][0]), c=Math.cos(w), si=Math.sin(w);
    function drehen(p){ return [p[0]*c-p[1]*si, p[0]*si+p[1]*c]; }
    var Q=P.map(drehen), x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity; Q.forEach(function(p){ x0=Math.min(x0, p[0]); x1=Math.max(x1, p[0]); y0=Math.min(y0, p[1]); y1=Math.max(y1, p[1]); });
    return mitMassen(TEIL, function(){
      var s=Math.min(FELD.b/Math.max(1, x1-x0), FELD.h/Math.max(1, y1-y0), M.smax), ox=FELD.x+FELD.b/2-(x0+x1)/2*s, oy=FELD.y+FELD.h/2-(y0+y1)/2*s;
      function auf(p){ return [ox+p[0]*s, oy+p[1]*s]; }
      return {mm:function(lat, lng){ return auf(drehen(meter([lat, lng]))); }, zurueck:function(x, y){ var a=(x-ox)/s, b=(y-oy)/s, mx=a*c+b*si, my=-a*si+b*c; return [lat0-my/ky, lng0+mx/kx]; },
        s:s, nord:w/RAD, weg:Q.map(auf), stationen:[auf(Q[0]), auf(Q[Q.length-1])], heim:null, meter:Q, laenge:laenge, genau:genau, nah:nah, nr:i+1};
    });
  }
  function ausschnitt(plan, n){
    var L=lage(plan, n); if(!L) return null;
    var e=[[INSEL.x-INSEL.a-6, INSEL.y-INSEL.b-6], [INSEL.x+INSEL.a+6, INSEL.y-INSEL.b-6], [INSEL.x-INSEL.a-6, INSEL.y+INSEL.b+6], [INSEL.x+INSEL.a+6, INSEL.y+INSEL.b+6]].map(function(p){ return L.zurueck(p[0], p[1]); });
    for(var t=0;t<n-1;t++){ var E=etappe(plan, n, t); if(E) [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){ e.push(E.zurueck(TEIL.insel.x+q[0]*(TEIL.insel.a+4), TEIL.insel.y+q[1]*(TEIL.insel.b+4))); }); }   // die Wegkarten brauchen am Rand etwas mehr Gegend
    function m(i, f){ return Math[f].apply(null, e.map(function(p){ return p[i]; })); }
    function rund(z, f){ return Math[f](z*2000)/2000; }                                   // auf 0,0005 Grad gerundet: gleiche Gegend, gleiche Antwort aus dem Speicher
    return {s:rund(m(0,'min'),'floor'), w:rund(m(1,'min'),'floor'), n:rund(m(0,'max'),'ceil'), o:rund(m(1,'max'),'ceil')};
  }

  // ---------- Land: weiche Form um das Feld ----------
  function inselForm(seed){
    var z=zufall(seed), ph=[z()*6.28, z()*6.28, z()*6.28], N=140, P=[];
    for(var i=0;i<N;i++){ var w=i/N*2*Math.PI, c=Math.cos(w), s=Math.sin(w), q=Math.pow(Math.pow(Math.abs(c), INSEL.n)+Math.pow(Math.abs(s), INSEL.n), -1/INSEL.n);
      q*=1+0.016*Math.sin(3*w+ph[0])+0.014*Math.sin(7*w+ph[1])+0.009*Math.sin(13*w+ph[2]);
      P.push([INSEL.x+INSEL.a*c*q, INSEL.y+INSEL.b*s*q]); }
    return P;
  }
  function rundPfad(P){   // geschlossene weiche Kurve durch die Punkte
    var n=P.length, d='M'+r((P[n-1][0]+P[0][0])/2)+' '+r((P[n-1][1]+P[0][1])/2);
    for(var i=0;i<n;i++){ var q=P[(i+1)%n]; d+='Q'+r(P[i][0])+' '+r(P[i][1])+' '+r((P[i][0]+q[0])/2)+' '+r((P[i][1]+q[1])/2); }
    return d+'Z';
  }
  function drin(P, x, y){ var o=false; for(var i=0, j=P.length-1;i<P.length;j=i++){ var a=P[i], b=P[j]; if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) o=!o; } return o; }

  // ---------- Raster: was ist wo (1 mm je Feld) ----------
  function Raster(){ this.f=new Uint8Array(B*H); }
  Raster.prototype={
    setze:function(x, y, w){ if(x>=0 && y>=0 && x<B && y<H) this.f[(y|0)*B+(x|0)]|=w; },
    ist:function(x, y, w){ return x>=0 && y>=0 && x<B && y<H ? (this.f[(y|0)*B+(x|0)]&w)!==0 : false; },
    kreis:function(cx, cy, R, w){ for(var y=Math.floor(cy-R);y<=cy+R;y++) for(var x=Math.floor(cx-R);x<=cx+R;x++) if((x+.5-cx)*(x+.5-cx)+(y+.5-cy)*(y+.5-cy)<=R*R+.4) this.setze(x, y, w); },
    strich:function(P, R, w){ for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=abst(a, b), n=Math.max(1, Math.ceil(l/.9)); if((a[0]<-20&&b[0]<-20)||(a[0]>B+20&&b[0]>B+20)||(a[1]<-20&&b[1]<-20)||(a[1]>H+20&&b[1]>H+20)) continue; for(var k=0;k<=n;k++) this.kreis(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n, R, w); } },
    flaeche:function(ringe, w){   // gerade-ungerade gefüllt
      var y0=H, y1=0, i, j, y; ringe.forEach(function(R){ R.forEach(function(p){ y0=Math.min(y0, p[1]); y1=Math.max(y1, p[1]); }); });
      for(y=Math.max(0, Math.floor(y0));y<=Math.min(H-1, y1);y++){ var X=[], m=y+.5;
        for(i=0;i<ringe.length;i++){ var R=ringe[i]; for(j=0;j<R.length;j++){ var a=R[j], b=R[(j+1)%R.length]; if((a[1]>m)!==(b[1]>m)) X.push(a[0]+(m-a[1])*(b[0]-a[0])/(b[1]-a[1])); } }
        X.sort(function(p, q){ return p-q; });
        for(i=0;i+1<X.length;i+=2) for(j=Math.max(0, Math.ceil(X[i]-.5));j<=Math.min(B-1, X[i+1]-.5);j++) this.f[y*B+j]|=w; } },
    zahl:function(cx, cy, R, w){ var n=0, g=0; for(var y=Math.floor(cy-R);y<=cy+R;y++) for(var x=Math.floor(cx-R);x<=cx+R;x++) if((x-cx)*(x-cx)+(y-cy)*(y-cy)<=R*R){ g++; if(this.ist(x, y, w)) n++; } return n/Math.max(1, g); }
  };
  var HAUS=1, WEG=2, WASSER=4, WALD=8, GRUEN=16, FREI=32, ROUTE=64, OBEN=128;   // FREI: gesperrt für Bäume, OBEN: Stationen und Schilder

  // ---------- Umgebung aus dem Worker: Abstände zur Ecke in 1e-6 Grad → Millimeter ----------
  function inMm(u, L){
    var s0=u.b[0], w0=u.b[1];
    function pt(f){ var P=[], i; for(i=0;i+1<f.length;i+=2) P.push(L.mm(s0+f[i]/1e6, w0+f[i+1]/1e6)); return P; }
    function fl(l){ return (l||[]).map(function(R){ return R.map(pt); }); }
    var o={s:L.s};
    ['haus','wasser','wald','gruen','acker','sand','spiel','sport'].forEach(function(k){ o[k]=fl(u[k]); });
    o.ufer=(u.ufer||[]).map(pt); o.bahn=(u.bahn||[]).map(pt);
    o.bach=(u.bach||[]).map(function(x){ return {k:x.k, n:x.n, p:pt(x.p)}; });
    o.wege=(u.wege||[]).map(function(x){ return {k:x.k, p:pt(x.p)}; });
    o.namen=(u.namen||[]).map(function(x){ return {k:x.k, n:x.n, p:pt(x.p)}; });
    o.orte=(u.orte||[]).map(function(x){ return {k:x.k, n:x.n, p:pt(x.p)[0]}; });
    return o;
  }

  // ---------- Ohne Route (drinnen, noch nichts geplant): geschwungener Weg und eine erfundene Landschaft ----------
  function weich(P, teile){ var out=[], i, t; function k(a, b, c, d, u){ return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u); }
    for(i=0;i<P.length-1;i++){ var p0=P[Math.max(0, i-1)], p1=P[i], p2=P[i+1], p3=P[Math.min(P.length-1, i+2)]; for(t=0;t<teile;t++) out.push([k(p0[0],p1[0],p2[0],p3[0],t/teile), k(p0[1],p1[1],p2[1],p3[1],t/teile)]); }
    out.push(P[P.length-1]); return out; }
  function klecks(x, y, a, b, z){ var P=[], n=14, ph=z()*6; for(var i=0;i<n;i++){ var w=i/n*2*Math.PI, q=.86+.14*Math.sin(3*w+ph)+.1*(z()-.5); P.push([x+Math.cos(w)*a*q, y+Math.sin(w)*b*q]); } return weich(P.concat([P[0]]), 5); }
  function erfunden(n, z){
    var S=[], i, u;
    for(i=0;i<n;i++) S.push([FELD.x+FELD.b*(.05+.9*i/Math.max(1, n-1)), FELD.y+FELD.h*(.5+(i%2 ? -1 : 1)*(.24+.09*((i*5)%3)))]);
    var weg=weich(S, 16);
    u={s:.5, haus:[], wasser:[[klecks(236, 236, 30, 17, z)]], wald:[[klecks(66, 118, 34, 24, z)], [klecks(262, 92, 34, 20, z)], [klecks(128, 252, 40, 14, z)]], gruen:[[klecks(150, 120, 34, 18, z)], [klecks(196, 222, 26, 18, z)], [klecks(80, 210, 26, 16, z)]], acker:[], sand:[], spiel:[], sport:[], ufer:[], bahn:[],
      bach:[{k:'river', p:weich([[236, 236], [212, 196], [222, 150], [206, 104], [214, 40]], 12)}], wege:[{k:'strasse', p:weg}], namen:[], orte:[]};
    u.ufer=[u.wasser[0][0]];
    [[104,60,90,120],[176,40,150,140],[96,280,126,196],[290,180,240,170],[24,170,74,176]].forEach(function(q){ u.wege.push({k:'fuss', p:weich([[q[0],q[1]],[(q[0]+q[2])/2+8,(q[1]+q[3])/2-6],[q[2],q[3]]], 10)}); });
    for(i=6;i<weg.length-4;i+=5){ var a=weg[i-1], b=weg[i+1], w=Math.atan2(b[1]-a[1], b[0]-a[0]), seite=z()<.5 ? 1 : -1, d=8+z()*4, cx=weg[i][0]-Math.sin(w)*d*seite, cy=weg[i][1]+Math.cos(w)*d*seite, l=3+z()*2, h=2.2+z();
      u.haus.push([[[-l,-h],[l,-h],[l,h],[-l,h]].map(function(p){ return [cx+p[0]*Math.cos(w)-p[1]*Math.sin(w), cy+p[0]*Math.sin(w)+p[1]*Math.cos(w)]; })]); }
    return {lage:{weg:weg, stationen:S, heim:null, nord:null, s:null, muster:true}, u:u};
  }

  // ---------- Häuser: echte Grundrisse, schräg von oben, kleine mit Satteldach ----------
  function kasten(P){   // kleinstes gedrehtes Rechteck um den Grundriss
    var best=null; for(var i=0;i<P.length;i++){ var a=P[i], b=P[(i+1)%P.length], l=abst(a, b); if(l<.05) continue; var c=(b[0]-a[0])/l, s=(b[1]-a[1])/l, u0=Infinity, u1=-Infinity, v0=Infinity, v1=-Infinity;
      P.forEach(function(p){ var u=p[0]*c+p[1]*s, v=-p[0]*s+p[1]*c; u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v); });
      var f=(u1-u0)*(v1-v0); if(!best || f<best.f) best={f:f, c:c, s:s, u0:u0, u1:u1, v0:v0, v1:v1}; }
    return best; }
  function groesse(P){ var f=0; for(var i=0;i<P.length;i++){ var a=P[i], b=P[(i+1)%P.length]; f+=a[0]*b[1]-b[0]*a[1]; } return f/2; }
  function poly(P){ return linie(P)+'Z'; }
  function haus(ringe, s, W, F, ink){
    var P=ringe[0]; if(!P || P.length<3) return null; if(abst(P[0], P[P.length-1])<.02) P=P.slice(0, -1); if(P.length<3) return null;
    var A=groesse(P), fl=Math.abs(A); if(fl<.5) return null; if(A<0) P=P.slice().reverse();
    var K=kasten(P); if(!K) return null;
    var kurz=Math.min(K.u1-K.u0, K.v1-K.v0), x=0, y=0; P.forEach(function(p){ x+=p[0]; y+=p[1]; }); x/=P.length; y/=P.length;
    var dach=W.daecher[Math.floor(hash(x, y)*W.daecher.length)%W.daecher.length], hell=F(mischen(dach, .18)), dunkel=F(mischen(dach, .2, '000000')), mitte=F(dach), wand=F(W.wand), wandD=F(W.wandDunkel);
    var h=klemm(3.4*s, .55, 2.3)*(fl/(s*s)>900 ? 1.25 : 1), strich=r(klemm(kurz*.055, .1, .24)), o='';
    function f(Q, farbe){ return '<path d="'+poly(Q)+'" fill="'+farbe+'"/>'; }
    if(fl/K.f>.8 && ringe.length===1 && fl/(s*s)<650){                                   // Haus mit Satteldach
      var laengs=(K.u1-K.u0)>=(K.v1-K.v0), ec=[[K.u0,K.v0],[K.u1,K.v0],[K.u1,K.v1],[K.u0,K.v1]].map(function(q){ return [q[0]*K.c-q[1]*K.s, q[0]*K.s+q[1]*K.c]; });
      if(!laengs) ec=[ec[1],ec[2],ec[3],ec[0]];                                           // Kanten 0-1 und 2-3 sind die langen
      var T=ec.map(function(p){ return [p[0], p[1]-h]; }), rh=klemm(kurz*.5, .5, 2.6), m1=[(T[0][0]+T[3][0])/2, (T[0][1]+T[3][1])/2-rh], m2=[(T[1][0]+T[2][0])/2, (T[1][1]+T[2][1])/2-rh];
      var walm=.12; m1=[m1[0]+(m2[0]-m1[0])*walm, m1[1]+(m2[1]-m1[1])*walm]; m2=[m2[0]+(m1[0]-m2[0])*walm, m2[1]+(m1[1]-m2[1])*walm];
      var teile=[];
      [0,1,2,3].forEach(function(i){ var a=ec[i], b=ec[(i+1)%4], nx=(b[1]-a[1]), ny=-(b[0]-a[0]); if(ny<-.02){ return; } if(ny<=0) return; teile.push({y:Math.max(a[1], b[1])-50, d:f([a, b, T[(i+1)%4], T[i]], nx>0 ? wandD : wand)});
        var lang=abst(a, b); if(lang>2.6){ var n=Math.min(4, Math.floor(lang/1.7)), q='', j; for(j=1;j<=n;j++){ var t=j/(n+1); q+='M'+r(a[0]+(b[0]-a[0])*t)+' '+r(a[1]+(b[1]-a[1])*t-h*.32)+'v'+r(-h*.38); } teile.push({y:Math.max(a[1], b[1])-49.9, d:'<path d="'+q+'" stroke="'+ink+'" stroke-width="'+r(klemm(h*.26, .16, .5))+'" opacity=".62"/>'}); } });
      [[[T[0],T[1],m2,m1]], [[T[2],T[3],m1,m2]], [[T[1],T[2],m2]], [[T[3],T[0],m1]]].forEach(function(q){ var Q=q[0], cy=0, cx=0; Q.forEach(function(p){ cy+=p[1]; cx+=p[0]; }); cy/=Q.length; cx/=Q.length; var my=(m1[1]+m2[1])/2, mx=(m1[0]+m2[0])/2; teile.push({y:cy, d:f(Q, cy<my ? dunkel : cx>mx+.3 ? mitte : hell)}); });
      teile.sort(function(a, b){ return a.y-b.y; });
      o='<g stroke="'+ink+'" stroke-width="'+strich+'" stroke-linejoin="round">'+teile.map(function(t){ return t.d; }).join('')+'</g>';
    } else {                                                                             // große und verwinkelte Gebäude: flaches Dach
      var mauer='', dachP=ringe.map(function(R){ return poly(R.map(function(p){ return [p[0], p[1]-h]; })); }).join('');
      for(var i=0;i<P.length;i++){ var a=P[i], b=P[(i+1)%P.length]; if(-(b[0]-a[0])>.02) mauer+='<path d="'+poly([a, b, [b[0],b[1]-h], [a[0],a[1]-h]])+'" fill="'+((b[1]-a[1])>0 ? wandD : wand)+'"/>'; }
      o='<g stroke="'+ink+'" stroke-width="'+strich+'" stroke-linejoin="round">'+mauer+'<path d="'+dachP+'" fill="'+mitte+'" fill-rule="evenodd"/>'+(kurz>2.4 ? '<path d="'+poly(P.map(function(p){ var q=klemm(.5/Math.max(.5, abst(p, [x, y])), 0, .3); return [p[0]+(x-p[0])*q, p[1]+(y-p[1])*q-h]; }))+'" fill="none" stroke-width="'+r(strich*.7)+'" opacity=".55"/>' : '')+'</g>';
    }
    return {x:x, y:Math.max.apply(null, P.map(function(p){ return p[1]; })), svg:o, ring:P, h:h};
  }

  // ---------- Orte: kleine Zeichen, Fuß bei (0,0) ----------
  function ortZeichen(k, F, ink){
    var st=' stroke="'+ink+'" stroke-width=".28" stroke-linejoin="round" stroke-linecap="round"';
    if(k==='kirche') return '<path d="M-1 0 V-4.2 L2.8 -5.6 L6.4 -4.2 V0Z" fill="'+F('#F3E4C6')+'"'+st+'/><path d="M-1.4 -4 L2.8 -6.8 L6.8 -4Z" fill="'+F('#A9482F')+'"'+st+'/><path d="M-4 0 V-7.5 H-.4 V0Z" fill="'+F('#FBF0D8')+'"'+st+'/><path d="M-4.6 -7.5 L-2.2 -13 L.2 -7.500Z" fill="'+F('#5C6F86')+'"'+st+'/><path d="M-2.2 -13 V-15.2 M-3.1 -14.4 H-1.3" fill="none"'+st+'/><circle cx="-2.2" cy="-5.8" r=".85" fill="#fff"'+st+'/><path d="M-3 0 V-1.6 A.8 .8 0 0 1 -1.4 -1.6 V0Z M2.3 -1.5 V-2.8 M4.2 -1.5 V-2.8" fill="'+ink+'"'+st+'/>';
    if(k==='schule' || k==='kita') return '<path d="M-5 0 V-4.5 H5 V0Z" fill="'+F('#F3D9A8')+'"'+st+'/><path d="M-5.6 -4.5 L-4 -6.8 H4 L5.6 -4.500Z" fill="'+F('#B4532F')+'"'+st+'/><path d="M-1.3 -6.8 V-8.6 H1.3 V-6.800Z" fill="'+F('#F3D9A8')+'"'+st+'/><path d="M-1.7 -8.6 L0 -10.3 L1.7 -8.600Z" fill="'+F('#B4532F')+'"'+st+'/><circle cy="-7.7" r=".5" fill="#fff"'+st+'/><path d="M-.7 0 V-2 H.7 V0 M-3.8 -1.6 V-3 M-2.4 -1.6 V-3 M2.4 -1.6 V-3 M3.8 -1.6 V-3" fill="none" stroke="'+ink+'" stroke-width=".5"/>';
    if(k==='spielplatz') return '<path d="M-5 0 L-3 -6 L-1 0 M3 0 L5 -6 L7 0 M-3 -6 H5" fill="none" stroke="'+F('#C0392B')+'" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 -6 L-.9 -1.8 M2.2 -6 L1.3 -1.8" stroke="'+ink+'" stroke-width=".25"/><path d="M-1.2 -1.7 H1.6" stroke="'+F('#2B6FE0')+'" stroke-width=".8" stroke-linecap="round"/>';
    if(k==='eis') return '<path d="M-1.9 -4 L0 0 L1.9 -4Z" fill="'+F('#E0A458')+'"'+st+'/><circle cx="-1" cy="-4.9" r="1.5" fill="'+F('#F5A3B7')+'"'+st+'/><circle cx="1.1" cy="-4.9" r="1.5" fill="'+F('#FFF3C9')+'"'+st+'/><circle cx=".1" cy="-6.6" r="1.5" fill="'+F('#A7DDBF')+'"'+st+'/>';
    if(k==='gasthaus') return '<path d="M-4 0 V-3.8 H4 V0Z" fill="'+F('#F6E3BF')+'"'+st+'/><path d="M-4.6 -3.8 L0 -7.3 L4.6 -3.800Z" fill="'+F('#8A5A33')+'"'+st+'/><path d="M-.7 0 V-2.2 H.7 V0Z" fill="'+ink+'"/><path d="M4.2 -4 h2.3 M5.7 -4 v.8" fill="none"'+st+'/><rect x="4.7" y="-3.2" width="2" height="1.7" rx=".3" fill="'+F('#F2B90F')+'"'+st+'/>';
    if(k==='brunnen') return '<ellipse cy="-.8" rx="3.4" ry="1.2" fill="'+F('#BFD9E4')+'"'+st+'/><path d="M-3.4 -.8 V.6 A3.4 1.2 0 0 0 3.4 .6 V-.8 A3.4 1.2 0 0 1 -3.4 -.8Z" fill="'+F('#CFC4AE')+'"'+st+'/><path d="M0 -.8 V-4 M0 -4 C-1.2 -5.4 -2.2 -4 -2.2 -2 M0 -4 C1.2 -5.4 2.2 -4 2.2 -2" fill="none" stroke="'+F('#4F93A3')+'" stroke-width=".45" stroke-linecap="round"/>';
    if(k==='bahnhof') return '<path d="M-4.5 -1 V-4.8 H1.5 V-6.2 H4.5 V-1Z" fill="'+F('#3E6F9E')+'"'+st+'/><path d="M-4.5 -4.8 V-7.2 H-3 V-4.8" fill="'+F('#3E6F9E')+'"'+st+'/><circle cx="-2.9" cy="-.9" r=".95" fill="#fff"'+st+'/><circle cx="0" cy="-.9" r=".95" fill="#fff"'+st+'/><circle cx="2.9" cy="-.9" r=".95" fill="#fff"'+st+'/><rect x="2" y="-5.5" width="1.8" height="1.5" fill="#fff"'+st+'/>';
    if(k==='laden') return '<path d="M-3.6 0 V-3.4 H3.6 V0Z" fill="'+F('#F6E3BF')+'"'+st+'/><path d="M-4.2 -3.4 L-3.4 -5.6 H3.4 L4.2 -3.4 C3.5 -2.5 2.5 -2.5 1.7 -3.4 C1 -2.5 -1 -2.5 -1.7 -3.4 C-2.5 -2.5 -3.5 -2.5 -4.2 -3.400Z" fill="'+F('#D9534F')+'"'+st+'/><path d="M-2.6 -.8 h2.4 v-1.2 h-2.400Z M1 0 V-2.2 H2.6 V0" fill="none"'+st+'/>';
    if(k==='feuerwehr') return '<path d="M-4.5 -1 V-4.2 H1.2 V-5.4 H4 L5 -3 V-1Z" fill="'+F('#D8342B')+'"'+st+'/><path d="M-4.2 -5.2 H1 M-4.2 -4.5 H1" fill="none"'+st+'/><rect x="2" y="-4.7" width="1.7" height="1.5" fill="#fff"'+st+'/><circle cx="-2.6" cy="-.9" r=".95" fill="#fff"'+st+'/><circle cx="2.9" cy="-.9" r=".95" fill="#fff"'+st+'/>';
    return '';
  }

  // ---------- Straßennamen: Stücke gleichen Namens verbinden, die geradeste Stelle suchen ----------
  function verbinden(teile){
    var L=teile.map(function(t){ return t.slice(); }).filter(function(t){ return t.length>1; }), geaendert=true;
    while(geaendert){ geaendert=false; for(var i=0;i<L.length && !geaendert;i++) for(var j=i+1;j<L.length;j++){ var a=L[i], b=L[j], e=.12;
      if(abst(a[a.length-1], b[0])<e) L[i]=a.concat(b.slice(1)); else if(abst(a[a.length-1], b[b.length-1])<e) L[i]=a.concat(b.slice().reverse().slice(1)); else if(abst(a[0], b[b.length-1])<e) L[i]=b.concat(a.slice(1)); else if(abst(a[0], b[0])<e) L[i]=b.slice().reverse().concat(a.slice(1)); else continue;
      L.splice(j, 1); geaendert=true; break; } }
    return L; }
  function teilen(P, d){ var out=[P[0].slice()], rest=d; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=abst(a, b), t=0; while(l-t>=rest){ t+=rest; out.push([a[0]+(b[0]-a[0])*t/l, a[1]+(b[1]-a[1])*t/l]); rest=d; } rest-=l-t; } return out; }
  function namenSetzen(u, k){
    var nach={}, out='', belegt=k.schilder, nr=0;
    u.namen.forEach(function(x){ if(!x.n || x.n.length>34) return; (nach[x.n]=nach[x.n]||{k:x.k, t:[]}).t.push(x.p); });
    Object.keys(nach).map(function(n){ var e=nach[n], L=verbinden(e.t), lang=0; L.forEach(function(l){ for(var i=1;i<l.length;i++) if(k.imLand(l[i][0], l[i][1], -3)) lang+=abst(l[i-1], l[i]); }); return {n:n, k:e.k, L:L, lang:lang}; })
      .sort(function(a, b){ return b.lang-a.lang; }).slice(0, 60).forEach(function(e){
        var gr=e.k==='gross' ? 4 : e.k==='strasse' ? 3.5 : 3.05, breite=e.n.length*gr*.47+2, best=null, d=1.5, n=Math.ceil(breite/d);
        e.L.forEach(function(l){ var Q=teilen(l, d); for(var i=0;i+n<Q.length;i+=2){ var ok=true, kr=0, j, w0=Math.atan2(Q[i+n][1]-Q[i][1], Q[i+n][0]-Q[i][0]), tr=0;
          for(j=i;j<=i+n;j++){ if(!k.imLand(Q[j][0], Q[j][1], -4)){ ok=false; break; } if(k.raster.ist(Q[j][0], Q[j][1], OBEN)){ ok=false; break; } if(k.raster.ist(Q[j][0], Q[j][1], ROUTE)) tr++;
            if(belegt.some(function(b){ return abst(b, Q[j])<4.2; })){ ok=false; break; }
            if(j>i+1){ var w=Math.abs(Math.atan2(Q[j][1]-Q[j-2][1], Q[j][0]-Q[j-2][0])-w0); if(w>Math.PI) w=2*Math.PI-w; kr=Math.max(kr, w); } }
          if(!ok || kr>.75) continue; var wert=kr*3+tr*.28+Math.abs(Math.sin(w0))*.3; if(!best || wert<best.w) best={w:wert, p:Q.slice(i, i+n+1), auf:tr>n*.25}; } });
        if(!best) return;
        var P=best.p, a=P[0], z=P[P.length-1]; if(a[0]>z[0]+.5 || (Math.abs(a[0]-z[0])<=.5 && a[1]<z[1])) P=P.slice().reverse();
        P.forEach(function(p){ belegt.push(p); });
        var id=k.kennung+'-n'+(++nr), G=P.filter(function(p, i){ return i%3===0 || i===P.length-1; });
        out+='<path id="'+id+'" d="'+linie(G)+'" fill="none"/><text font-family="'+SCHRIFT+'" font-size="'+gr+'" fill="'+k.ink+'" stroke="'+(k.sw ? '#fff' : k.F(k.W.strasse))+'" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke" dy="'+r(gr*.3+(best.auf ? 4.8 : 0))+'"><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(e.n)+'</textPath></text>';
      });
    return out;
  }

  // ---------- Stationen: Bild im Kreis, die Spitze zeigt auf den genauen Ort ----------
  var BLASE=10.2, STIEL=17.5;
  function blasenSetzen(S, weg, k){
    var G=M.grenze.map(function(z){ return z/M.g; });
    var ort=S.map(function(){ return null; }), i, a, lauf, Wp=teilen(weg, 3);
    function kosten(i, c){ var w=0; Wp.forEach(function(p){ var d=abst(p, c); if(d<BLASE+2.5) w+=1.6*(1-d/(BLASE+3))+.35; });
      S.forEach(function(p, j){ var d=abst(p, c); if(j!==i && d<BLASE+3.5) w+=16; });
      ort.forEach(function(q, j){ if(q && j!==i){ var d=abst(q, c); if(d<BLASE*2+2.5) w+=(BLASE*2+4-d)*3; } });
      if(!k.imLand(c[0], c[1], BLASE*.55)) w+=14; if(c[1]<G[1]) w+=(G[1]-c[1])*1.5; if(c[0]>G[2]) w+=(c[0]-G[2])*2; if(c[0]<G[0]) w+=(G[0]-c[0])*2; if(c[1]>G[3]) w+=(c[1]-G[3])*2;
      return w; }
    for(lauf=0;lauf<4;lauf++) for(i=0;i<S.length;i++){ var best=null; for(a=0;a<24;a++) [STIEL, STIEL+6].forEach(function(st, q){ var w=a*15*RAD, c=[S[i][0]+Math.cos(w)*st, S[i][1]+Math.sin(w)*st], ko=kosten(i, c)+(1+Math.sin(w))*.55+q*1.2; if(!best || ko<best.k) best={k:ko, c:c}; }); ort[i]=best.c; }
    return ort;
  }
  function blase(i, S, c, st, k, letzte){
    var p=S[i], w=Math.atan2(p[1]-c[1], p[0]-c[0]), R=BLASE, id=k.kennung+'-b'+i, o='', q=.42;
    var a1=[c[0]+Math.cos(w-q)*R*.98, c[1]+Math.sin(w-q)*R*.98], a2=[c[0]+Math.cos(w+q)*R*.98, c[1]+Math.sin(w+q)*R*.98], sp=[p[0]-Math.cos(w)*1.2, p[1]-Math.sin(w)*1.2];
    var ring=k.F(k.W.akzent), nx=c[0]-R*.76, ny=c[1]-R*.72;
    if(Math.cos(w)<-.3 && Math.sin(w)<-.2) nx=c[0]+R*.76;                                 // Zahl nie auf dem Stiel
    o+='<g class="pp-halt" data-nr="'+(st.nr||i+1)+'"><ellipse cx="'+r(c[0]+1.4)+'" cy="'+r(c[1]+2)+'" rx="'+(R+1.2)+'" ry="'+(R+1.2)+'" fill="#3B2A14" opacity=".18"/>';
    o+='<path d="'+poly([a1, sp, a2])+'" fill="'+ring+'" stroke="'+k.ink+'" stroke-width=".55" stroke-linejoin="round"/><circle cx="'+r(c[0])+'" cy="'+r(c[1])+'" r="'+(R+1.15)+'" fill="'+ring+'" stroke="'+k.ink+'" stroke-width=".55"/><circle cx="'+r(c[0])+'" cy="'+r(c[1])+'" r="'+(R-.35)+'" fill="'+(k.sw ? '#fff' : '#FFFBF0')+'" stroke="'+k.ink+'" stroke-width=".35"/>';
    if(st.geheim) o+='<text x="'+r(c[0])+'" y="'+r(c[1]+5.6)+'" text-anchor="middle" font-family="\''+k.W.schrift+'\','+SCHRIFT+'" font-size="17" fill="'+(k.sw ? '#fff' : k.W.akzent)+'" stroke="'+k.ink+'" stroke-width=".45">?</text>';
    else if(st.haken) o+='<path d="M'+r(c[0]-5)+' '+r(c[1]+.3)+' l3.6 4 l6.8 -8.5" fill="none" stroke="'+k.ink+'" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M'+r(c[0]-5)+' '+r(c[1]+.3)+' l3.6 4 l6.8 -8.5" fill="none" stroke="'+(k.sw ? '#fff' : k.W.akzent)+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    else if(st.bild){ var gr=(R-.6)*2*(st.voll ? 1 : .78); o+='<clipPath id="'+id+'"><circle cx="'+r(c[0])+'" cy="'+r(c[1])+'" r="'+(R-.55)+'"/></clipPath><g clip-path="url(#'+id+')"'+(k.sw ? ' opacity=".5"' : '')+'>'+st.bild.replace('<svg ', '<svg x="'+r(c[0]-gr/2)+'" y="'+r(c[1]-gr/2)+'" width="'+r(gr)+'" height="'+r(gr)+'" ')+'</g>'; }
    o+='<circle cx="'+r(nx)+'" cy="'+r(ny)+'" r="4.5" fill="'+(k.sw ? '#fff' : k.W.akzentHell)+'" stroke="'+k.ink+'" stroke-width=".6"/><text x="'+r(nx)+'" y="'+r(ny+2.15)+'" text-anchor="middle" font-family="'+ZAHL+'" font-size="6.2" font-weight="800" fill="'+k.ink+'">'+(st.nr||i+1)+'</text></g>';
    return o;
  }

  // ---------- Schilder: Titelband, Liste, Kompass ----------
  function band(cx, y, b, h, k){
    var f=k.F(k.W.banner), d=k.F(k.W.bannerRand), ink=k.ink, x0=cx-b/2, x1=cx+b/2, u=7, sch=k.sw ? '#fff' : f;
    return '<g stroke="'+ink+'" stroke-width=".7" stroke-linejoin="round"><path d="M'+(x0-15)+' '+(y+u)+' H'+(x0+8)+' V'+(y+h+u)+' H'+(x0-15)+' L'+(x0-8)+' '+(y+h/2+u)+'Z M'+(x1+15)+' '+(y+u)+' H'+(x1-8)+' V'+(y+h+u)+' H'+(x1+15)+' L'+(x1+8)+' '+(y+h/2+u)+'Z" fill="'+sch+'"/>'+
      '<path d="M'+x0+' '+(y+h)+' L'+(x0+8)+' '+(y+h+u)+' V'+(y+h)+'Z M'+x1+' '+(y+h)+' L'+(x1-8)+' '+(y+h+u)+' V'+(y+h)+'Z" fill="'+d+'"/>'+
      '<path d="M'+x0+' '+y+' Q'+cx+' '+(y-6)+' '+x1+' '+y+' V'+(y+h)+' Q'+cx+' '+(y+h-6)+' '+x0+' '+(y+h)+'Z" fill="'+sch+'"/></g><path d="M'+(x0+2.5)+' '+(y+2.2)+' Q'+cx+' '+(y-3.7)+' '+(x1-2.5)+' '+(y+2.2)+' M'+(x0+2.5)+' '+(y+h-2.2)+' Q'+cx+' '+(y+h-8.1)+' '+(x1-2.5)+' '+(y+h-2.2)+'" fill="none" stroke="'+(k.sw ? ink : k.W.bannerSchrift)+'" stroke-width=".45" opacity=".75"/>';
  }
  function streifen(cx, y, t, gr, k, klasse){   // kleiner Papierstreifen mit einem Satz
    var g=Math.min(gr, 150/(t.length*.46)), b=t.length*g*.46+12;
    return '<g class="'+klasse+'"><path d="M'+r(cx-b/2)+' '+y+' q-2.5 3.5 0 7 H'+r(cx+b/2)+' q2.5 -3.5 0 -7Z" fill="'+(k.sw ? '#fff' : '#FFF9EA')+'" stroke="'+k.ink+'" stroke-width=".45"/><text x="'+cx+'" y="'+r(y+3.5+g*.32)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="'+r(g)+'" fill="'+k.ink+'">'+esc(t)+'</text></g>'; }
  function titel(o, k){
    var W=k.W, t=o.titel||'Schatzkarte', gr=Math.min(19, 150/(t.length*W.titelBreite)), b=Math.max(96, t.length*gr*W.titelBreite+18), cx=166, y=17.5, h=21, id=k.kennung+'-t';
    var s=band(cx, y, b, h, k)+'<path id="'+id+'" d="M'+r(cx-b/2)+' '+r(y+h/2+gr*.34)+' Q'+cx+' '+r(y+h/2+gr*.34-6)+' '+r(cx+b/2)+' '+r(y+h/2+gr*.34)+'" fill="none"/><text font-family="\''+W.schrift+'\','+SCHRIFT+'" font-size="'+r(gr)+'" fill="'+(k.sw ? k.ink : W.bannerSchrift)+'"'+(k.sw ? '' : ' stroke="'+W.bannerRand+'" stroke-width=".9" paint-order="stroke" stroke-linejoin="round"')+'><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(t)+'</textPath></text>';
    if(o.unter){ s+=streifen(cx, y+h+7.5, o.unter, 4.8, k, 'sk-unter'); }
    return s;
  }
  function umbrechen(t, max, hoechstens){ var out=[], z=''; String(t||'').split(/\s+/).forEach(function(w){ if(!z) z=w; else if((z+' '+w).length<=max) z+=' '+w; else { out.push(z); z=w; } }); if(z) out.push(z); if(out.length>hoechstens){ out=out.slice(0, hoechstens); out[hoechstens-1]=out[hoechstens-1].slice(0, max-2)+' …'; } return out; }
  function rundeStrecke(m){ var p=Math.pow(10, Math.floor(Math.log(m)/Math.LN10)), q=m/p; return (q>=5 ? 5 : q>=2 ? 2 : 1)*p; }
  function rolle(x, y, b, h, k){   // Pergament-Rolle
    var ink=k.ink, f=k.sw ? '#fff' : '#FFF8E4', g=k.sw ? '#fff' : '#E8D3A2';
    return '<path d="M'+(x+3)+' '+(y+4)+' h'+b+' v'+h+' h-'+b+'Z" fill="#3B2A14" opacity=".2"/><path d="M'+x+' '+y+' C'+(x-1.2)+' '+(y+h*.3)+' '+(x+1.4)+' '+(y+h*.6)+' '+x+' '+(y+h)+' H'+(x+b)+' C'+(x+b+1.2)+' '+(y+h*.7)+' '+(x+b-1.4)+' '+(y+h*.35)+' '+(x+b)+' '+y+'Z" fill="'+f+'" stroke="'+ink+'" stroke-width=".6"/>'+
      [y, y+h].map(function(v){ return '<rect x="'+(x-4)+'" y="'+(v-4)+'" width="'+(b+8)+'" height="8" rx="4" fill="'+g+'" stroke="'+ink+'" stroke-width=".6"/><path d="M'+(x-1)+' '+(v-1.3)+' H'+(x+b+1)+'" stroke="#fff" stroke-width=".9" opacity=".6"/><circle cx="'+(x-3)+'" cy="'+v+'" r="3.1" fill="'+f+'" stroke="'+ink+'" stroke-width=".5"/><circle cx="'+(x-3)+'" cy="'+v+'" r="1.3" fill="none" stroke="'+ink+'" stroke-width=".4"/><circle cx="'+(x+b+3)+'" cy="'+v+'" r="3.1" fill="'+f+'" stroke="'+ink+'" stroke-width=".5"/><circle cx="'+(x+b+3)+'" cy="'+v+'" r="1.3" fill="none" stroke="'+ink+'" stroke-width=".4"/>'; }).join('');
  }
  function liste(o, k, L){
    var S=o.stationen, n=S.length, x=LISTE.x, y=LISTE.y, b=LISTE.b, schritt=Math.min(16.4, 116/n), fuss=L.muster ? 6 : (L.heim ? 24 : 19), h=17+n*schritt+fuss, s=rolle(x, y, b, h, k), W=k.W;
    s+='<text x="'+(x+b/2)+'" y="'+(y+12.5)+'" text-anchor="middle" font-family="\''+W.schrift+'\','+SCHRIFT+'" font-size="'+r(Math.min(8, (b-12)/((o.liste||'').length*W.titelBreite)))+'" fill="'+(k.sw ? k.ink : W.akzent)+'">'+esc(o.liste||'')+'</text>';
    S.forEach(function(st, i){
      var yy=y+17+(i+.5)*schritt, za=String(st.titel||''), gz=Math.min(5, (b-19)/(Math.max(1, za.length)*.47)), zb=umbrechen(st.ort, 33, L.muster ? 1 : 2), hoch=1+zb.length+(L.muster ? .9 : 0), y0=yy-(hoch-1)*2;
      s+='<circle cx="'+(x+8)+'" cy="'+r(yy)+'" r="4.7" fill="'+(k.sw ? '#fff' : W.akzentHell)+'" stroke="'+(k.sw ? k.ink : W.akzent)+'" stroke-width="1"/><text x="'+(x+8)+'" y="'+r(yy+2.2)+'" text-anchor="middle" font-family="'+ZAHL+'" font-size="6.4" font-weight="800" fill="'+k.ink+'">'+(i+1)+'</text>'+
        '<text class="sk-name" x="'+(x+15.5)+'" y="'+r(y0+1.3)+'" font-family="'+SCHRIFT+'" font-size="'+r(gz)+'" fill="'+k.ink+'" stroke="'+k.ink+'" stroke-width=".12">'+esc(za)+'</text>'+
        zb.map(function(t, j){ return '<text class="sk-ort" x="'+(x+15.5)+'" y="'+r(y0+5.7+j*3.9)+'" font-family="'+SCHRIFT+'" font-size="3.7" fill="'+k.ink+'" opacity=".82">'+esc(t)+'</text>'; }).join('')+
        (L.muster ? '<text x="'+(x+15.5)+'" y="'+r(y0+10)+'" font-family="'+SCHRIFT+'" font-size="3.5" fill="'+k.ink+'" opacity=".7">'+esc(o.platz||'')+'</text><path class="pp-zeile" d="M'+(x+33)+' '+r(y0+10.4)+' H'+(x+b-5)+'" stroke="'+k.ink+'" stroke-width=".35" stroke-dasharray=".1 1.3" stroke-linecap="round"/>' : '');
    });
    if(!L.muster){
      var yf=y+17+n*schritt+3, m=rundeStrecke(52/L.s), l=m*L.s, xm=x+(b-l)/2, i;
      s+='<path d="M'+(x+8)+' '+yf+' H'+(x+b-8)+'" stroke="'+k.ink+'" stroke-width=".3" stroke-dasharray="1.2 1"/>';
      for(i=0;i<4;i++) s+='<rect x="'+r(xm+i*l/4)+'" y="'+(yf+4)+'" width="'+r(l/4)+'" height="1.8" fill="'+(i%2 ? '#fff' : k.F(W.akzent))+'" stroke="'+k.ink+'" stroke-width=".35"/>';
      s+='<text class="pp-massstab" x="'+(x+b/2)+'" y="'+(yf+10)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.7" fill="'+k.ink+'">'+m+' Meter, das sind '+(m*2)+' Kinderschritte</text>';
      if(L.heim) s+='<text x="'+(x+b/2)+'" y="'+(yf+15)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.7" fill="'+k.ink+'" opacity=".85">'+esc(o.heimweg||'')+'</text>';
    }
    return {svg:s, unten:y+h+4};
  }
  function kompass(x, y, R, nord, k){
    var o='<g class="'+(nord==null ? 'pp-schmuck' : 'pp-nord')+'" transform="translate('+x+' '+y+')"><circle r="'+(R+2.5)+'" fill="'+(k.sw ? '#fff' : '#FFF8E4')+'" stroke="'+k.ink+'" stroke-width=".7"/><circle r="'+(R+1)+'" fill="none" stroke="'+k.F(k.W.akzent)+'" stroke-width=".9"/><circle r="'+(R*.62)+'" fill="none" stroke="'+k.ink+'" stroke-width=".25" stroke-dasharray=".8 .8"/><g transform="rotate('+(nord||0)+')">', i;
    for(i=0;i<16;i++) o+='<path transform="rotate('+(i*22.5)+')" d="M0 '+(-R-.2)+' v1.5" stroke="'+k.ink+'" stroke-width=".35"/>';
    [45,135,225,315].forEach(function(w){ o+='<g transform="rotate('+w+')"><path d="M0 '+(-R*.66)+' L'+(R*.14)+' '+(-R*.14)+' L0 0Z" fill="'+k.ink+'"/><path d="M0 '+(-R*.66)+' L'+(-R*.14)+' '+(-R*.14)+' L0 0Z" fill="#fff" stroke="'+k.ink+'" stroke-width=".25"/></g>'; });
    [0,90,180,270].forEach(function(w){ o+='<g transform="rotate('+w+')"><path d="M0 '+(-R*.92)+' L'+(R*.19)+' '+(-R*.19)+' L0 0Z" fill="'+k.F(w ? k.W.akzent : '#D62828')+'" stroke="'+k.ink+'" stroke-width=".3"/><path d="M0 '+(-R*.92)+' L'+(-R*.19)+' '+(-R*.19)+' L0 0Z" fill="'+(k.sw ? '#fff' : k.W.akzentHell)+'" stroke="'+k.ink+'" stroke-width=".3"/></g>'; });
    o+='<circle r="1.5" fill="#fff" stroke="'+k.ink+'" stroke-width=".35"/></g>';
    if(nord!=null) [['N',0],['O',90],['S',180],['W',270]].forEach(function(b){ var w=(b[1]+(nord||0)-90)*RAD, q=R+6; o+='<text x="'+r(Math.cos(w)*q)+'" y="'+r(Math.sin(w)*q+2)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="'+(b[1] ? 5 : 7.5)+'" fill="'+k.ink+'" stroke="'+(k.sw ? '#fff' : k.W.grund)+'" stroke-width="1.2" paint-order="stroke">'+b[0]+'</text>'; });
    return o+'</g>';
  }
  function figurSvg(f, x, y, b, h, blassIn){ if(!f) return ''; if(blassIn) return '<g opacity=".45">'+figurSvg(f, x, y, b, h)+'</g>'; if(f.svg) return f.svg.replace('<svg ', '<svg x="'+r(x)+'" y="'+r(y)+'" width="'+r(b)+'" height="'+r(h)+'" '); return '<image href="'+esc(f.datei)+'" x="'+r(x)+'" y="'+r(y)+'" width="'+r(b)+'" height="'+r(h)+'" preserveAspectRatio="xMidYMax meet"/>'; }

  // ---------- Alles zusammen ----------
  // o.etappe (Ergebnis von etappe()): nur dieses Stück, hochkant, ohne Titel und Liste; o.schmuck(k, L, u) zeichnet, was dazugehört (wegkarte-kern.js)
  function svg(o){ return o.etappe ? mitMassen(TEIL, function(){ return zeichnen(o); }) : zeichnen(o); }
  function zeichnen(o){
    var teil=!!o.etappe, G=M.g, X0=teil ? INSEL.x-INSEL.a-2 : 16, X1=teil ? INSEL.x+INSEL.a+2 : 318, Y0=teil ? INSEL.y-INSEL.b-2 : 52, Y1=teil ? INSEL.y+INSEL.b+3 : 282;
    var W=Welten.holen(o.welt), sw=!!o.sw, kennung=o.kennung||'sk', n=(o.stationen||[]).length;
    function F(c){ return sw ? '#FFFFFF' : c; }
    var ink=sw ? '#2B2B2B' : W.ink, L=teil ? o.etappe : o.plan ? lage(o.plan, n) : null, u, seed=7+Math.round((teil ? L.nr*31+(L.laenge*10)%997 : L ? (Math.abs(o.plan.stationen[0].lat)*1e4)%997 : 3)), z=zufall(seed);
    if(L) u=o.umgebung && o.umgebung.b ? inMm(o.umgebung, L) : null;
    else { var e=erfunden(n, z); L=e.lage; u=e.u; }
    var echt=!L.muster, s=u ? u.s : (L.s||.5);
    var form=inselForm(seed), pfadLand=rundPfad(form), raster=new Raster();
    // Abstand zum Rand: aus der Formel, schnell genug für tausende Bäume; pad > 0 = weiter innen
    function imLand(x, y, pad){ var a=INSEL.a-(pad||0), b=INSEL.b-(pad||0), dx=(x-INSEL.x), dy=(y-INSEL.y), w=Math.atan2(dy/b, dx/a), q=form[((Math.round(Math.atan2(dy/INSEL.b, dx/INSEL.a)/(2*Math.PI)*form.length))%form.length+form.length)%form.length], R=abst(q, [INSEL.x, INSEL.y]), d=Math.sqrt(dx*dx+dy*dy); return d<=R-(pad||0)*1.05 || w!==w; }
    var k={F:F, W:W, ink:ink, sw:sw, kennung:kennung, zufall:z, raster:raster, schilder:[], imLand:imLand, inselPfad:function(){ return pfadLand; }, inselRand:function(d){ return teilen(form.concat([form[0]]), d).slice(0, -1); }, bild:function(name){ return (o.ordner||'')+'karte/'+name+'.webp'; }};
    k.frei=teil ? function(x, y, R){ return !imLand(x, y, R) && x>14+R && x<B-14-R && y>40+R && y<203-R; } : function(x, y, R){ return !imLand(x, y, R) && !(x>LISTE.x-10-R && y>LISTE.y-10-R) && !(Math.abs(x-361)<25+R && y<64+R) && !(x>52-R && x<282+R && y<46+R); };
    function hell(t){ return sw ? t.replace(/fill="#[0-9A-Fa-f]{3,6}"/g, function(m){ return m.toLowerCase()==='fill="'+ink.toLowerCase()+'"' ? m : 'fill="#fff"'; }).replace(/stroke="(#[0-9A-Fa-f]{6})"/g, 'stroke="'+ink+'"').replace(/<image /g, '<image opacity=".45" ') : t; }
    var out='', defs='', sym=W.symbole(F, ink);

    defs+='<clipPath id="'+kennung+'-land"><path d="'+pfadLand+'"/></clipPath><radialGradient id="'+kennung+'-grund" cx=".42" cy=".45" r=".75"><stop offset="0" stop-color="'+F(W.grund)+'"/><stop offset="1" stop-color="'+F(W.grund2)+'"/></radialGradient>';
    if(!sw) defs+='<pattern id="'+kennung+'-aqua" width="96" height="96" patternUnits="userSpaceOnUse"><image href="pergament/aquarell.webp" width="96.2" height="96.2" preserveAspectRatio="none"/></pattern>';
    defs+='<pattern id="'+kennung+'-furche" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><path d="M0 1.6 H3.2" stroke="'+(sw ? '#999' : mischen(W.acker, .22, '5A3A10'))+'" stroke-width=".45"/></pattern><pattern id="'+kennung+'-halm" width="6" height="5" patternUnits="userSpaceOnUse"><path d="M1 3 l.4 -1.3 M1.7 3 l.1 -1.5 M4.3 5 l.4 -1.2 M4.9 5 l.1 -1.4" stroke="'+(sw ? '#999' : mischen(W.gruen, .34, '3E5A1E'))+'" stroke-width=".2" stroke-linecap="round" fill="none"/></pattern>';
    Object.keys(sym).forEach(function(n){ defs+='<g id="'+kennung+'-'+n+'">'+sym[n]+'</g>'; });

    // Grund, Umland und Küste
    out+='<rect width="'+B+'" height="'+H+'" fill="'+(sw ? '#fff' : 'url(#'+kennung+'-grund)')+'"/>'+(sw ? '' : '<rect width="'+B+'" height="'+H+'" fill="url(#'+kennung+'-aqua)" opacity=".55"/>');
    if(teil){ defs+='<clipPath id="'+kennung+'-innen"><rect x="10.5" y="10.5" width="189" height="276"/></clipPath>'; out+=(sw ? '' : '<g clip-path="url(#'+kennung+'-innen)">'+W.umland(k)+'</g>')+(sw ? W.kueste(k).replace(/(fill|stroke)="(#[0-9A-Fa-f]{3,6})"/g, function(m, art, f){ return f.toLowerCase()===ink.toLowerCase() ? m : art+'="'+(art==='fill' ? '#fff' : '#E6E6E6')+'"'; }) : W.kueste(k)); }   // zum Ausmalen bleibt das Umland frei
    else out+=hell(W.umland(k))+W.kueste(k);
    out+='<path d="'+pfadLand+'" fill="'+F(W.land)+'"/>';

    // Flächen, Wasser, Wege
    var land='', w, i;
    // jede Fläche als eigener Pfad: Kacheln überlappen sich am Rand, in einem gemeinsamen Pfad würden sich doppelte Flächen dort auslöschen
    function flaechen(l, farbe, extra){ if(!l || !l.length) return ''; return '<g fill="'+farbe+'" fill-rule="evenodd"'+(extra||'')+'>'+l.map(function(R){ return '<path d="'+R.map(poly).join('')+'"/>'; }).join('')+'</g>'; }
    var BREITE={gross:[11,2.7,6], strasse:[7.5,2.1,4.6], klein:[4.5,1.25,2.8], feld:[3,.85,1.5], fuss:[2.4,.75,1.35], treppe:[2.4,.9,1.4]};
    function breite(a){ var b=BREITE[a]||BREITE.fuss; return klemm(b[0]*s, b[1], b[2]*G); }
    if(u){
      land+=flaechen(u.acker, F(W.acker))+flaechen(u.acker, 'url(#'+kennung+'-furche)')+flaechen(u.gruen, F(W.gruen))+flaechen(u.gruen, 'url(#'+kennung+'-halm)')+flaechen(u.sand, F(W.sand))+flaechen(u.wald, F(W.wald))+flaechen(u.sport, F(W.sport), ' stroke="'+ink+'" stroke-width=".25" stroke-dasharray="1.2 .8"')+flaechen(u.spiel, F(W.spiel), ' stroke="'+ink+'" stroke-width=".25" stroke-dasharray=".4 .8" stroke-linecap="round"');
      if(!sw) land+='<rect width="'+B+'" height="'+H+'" fill="url(#'+kennung+'-aqua)" opacity=".8"/>';
      // Wasser: dunkler Rand, nach innen heller, kleine Wellen
      var ufer=u.ufer.map(linie).join(''), wd=u.wasser.length>0;
      // Bäche zuerst: Die Mittellinie eines Flusses verschwindet unter seiner Wasserfläche
      var bach={}; u.bach.forEach(function(b){ var q=b.k==='river' ? klemm(9*s, 2.2, 7) : b.k==='canal' ? klemm(7*s, 1.8, 5) : klemm(2.6*s, .8, 1.9); q=r(q); (bach[q]=bach[q]||[]).push(b.p); raster.strich(b.p, q/2+.6, WASSER); });
      Object.keys(bach).forEach(function(q){ var d=bach[q].map(linie).join(''); land+='<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="'+r(+q+.5)+'" stroke-linejoin="round" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="'+F(W.wasser)+'" stroke-width="'+q+'" stroke-linejoin="round" stroke-linecap="round"/>'; });
      if(wd){ defs+='<clipPath id="'+kennung+'-wasser">'+u.wasser.map(function(R){ return '<path d="'+R.map(poly).join('')+'" clip-rule="evenodd"/>'; }).join('')+'</clipPath>';
        land+=flaechen(u.wasser, F(W.wasser))+'<g clip-path="url(#'+kennung+'-wasser)" fill="none" stroke-linejoin="round"><path d="'+ufer+'" stroke="'+F(W.wasserTief)+'" stroke-width="4.2" opacity=".5"/><path d="'+ufer+'" stroke="'+F(W.wasserTief)+'" stroke-width="2" opacity=".7"/></g><path d="'+ufer+'" fill="none" stroke="'+ink+'" stroke-width=".4" stroke-linejoin="round"/>'; }
      raster.kreis(0, 0, 0, 0);
      u.wasser.forEach(function(R){ raster.flaeche(R, WASSER); }); u.wald.forEach(function(R){ raster.flaeche(R, WALD); }); u.gruen.concat(u.spiel).forEach(function(R){ raster.flaeche(R, GRUEN); }); u.acker.concat(u.sport).forEach(function(R){ raster.flaeche(R, FREI); });
      for(i=0;i<240;i++){ var wx=X0+4+z()*(X1-X0-8), wy=Y0+z()*(Y1-Y0-4); if(raster.zahl(wx, wy, 3.4, WASSER)>.97 && imLand(wx, wy, 4)){ land+='<path d="M'+r(wx-2)+' '+r(wy)+' q1 -1.1 2 0 q1 -1.1 2 0" fill="none" stroke="'+(sw ? ink : mischen(W.wasserTief, .25, '1F4A5A'))+'" stroke-width=".35" stroke-linecap="round"/>'; } }
      // Wege: erst alle Ränder, dann alle Flächen, so laufen Kreuzungen ineinander
      var nach={}; u.wege.forEach(function(x){ (nach[x.k]=nach[x.k]||[]).push(x.p); raster.strich(x.p, breite(x.k)/2+.9, WEG); });
      ['fuss','treppe','feld'].forEach(function(a){ if(!nach[a]) return; var d=nach[a].map(linie).join(''), b=breite(a); land+='<path d="'+d+'" fill="none" stroke="'+F(W.strasse)+'" stroke-width="'+r(b)+'" stroke-linejoin="round" stroke-linecap="round"'+(sw ? '' : ' opacity=".9"')+'/><path d="'+d+'" fill="none" stroke="'+(sw ? '#777' : W.strassenRand)+'" stroke-width="'+(a==='treppe' ? r(b) : a==='feld' ? .5 : .42)+'" stroke-dasharray="'+(a==='treppe' ? '.35 .55' : a==='feld' ? '2.6 1.2' : '.1 1.3')+'" stroke-linecap="'+(a==='treppe' ? 'butt' : 'round')+'" stroke-linejoin="round"/>'; });
      ['klein','strasse','gross'].forEach(function(a){ if(nach[a]) land+='<path d="'+nach[a].map(linie).join('')+'" fill="none" stroke="'+(sw ? ink : mischen(W.strassenRand, .2, '3A2410'))+'" stroke-width="'+r(breite(a)+.75)+'" stroke-linejoin="round" stroke-linecap="round"/>'; });
      ['klein','strasse','gross'].forEach(function(a){ if(nach[a]) land+='<path d="'+nach[a].map(linie).join('')+'" fill="none" stroke="'+(a==='gross' && !sw ? mischen(W.strasse, .35, 'F5D98C') : F(W.strasse))+'" stroke-width="'+r(breite(a))+'" stroke-linejoin="round" stroke-linecap="round"/>'; });
      if(u.bahn.length){ var bd=u.bahn.map(linie).join(''); land+='<path d="'+bd+'" fill="none" stroke="'+ink+'" stroke-width="1.7" stroke-dasharray=".4 1.5"/><path d="'+bd+'" fill="none" stroke="'+ink+'" stroke-width=".9"/><path d="'+bd+'" fill="none" stroke="#fff" stroke-width=".45"/>'; u.bahn.forEach(function(b){ raster.strich(b, 1.6, WEG); }); }
    }
    out+='<g clip-path="url(#'+kennung+'-land)">'+land+'</g>';

    // Stationen zuerst setzen, damit Bäume und Namen ihnen ausweichen
    function kleiner(p){ return [p[0]/G, p[1]/G]; }
    var ort=blasenSetzen(L.stationen.map(kleiner), L.weg.map(kleiner), {imLand:function(x, y, pad){ return imLand(x*G, y*G, (pad||0)*G); }}).map(function(p){ return [p[0]*G, p[1]*G]; });
    ort.forEach(function(c, i){ raster.kreis(c[0], c[1], (BLASE+2)*G, OBEN); raster.strich([c, L.stationen[i]], 1.5, OBEN); raster.kreis(L.stationen[i][0], L.stationen[i][1], 3.5*G, OBEN); });
    raster.strich(L.weg, 2.6*G, ROUTE); if(L.heim) raster.strich(L.heim, 1.4, ROUTE);
    (teil ? [] : [[60, 18, 272, 52]]).forEach(function(q){ for(var y=q[1];y<q[3];y++) for(var x=q[0];x<q[2];x++) raster.setze(x, y, OBEN); });

    // Häuser und Bäume von hinten nach vorn
    var dinge=[], heim=L.stationen[0];
    if(u){
      u.haus.forEach(function(R){ var p=R[0] && R[0][0]; if(!p || p[0]<X0-8 || p[0]>X1+8 || p[1]<Y0-12 || p[1]>Y1+6) return; var hh=haus(R, s, W, F, ink); if(!hh || !imLand(hh.x, hh.y-1.5, 6)) return; raster.flaeche(R, HAUS); dinge.push(hh); });
      u.orte.sort(function(a, b){ return (a.k==='kirche' ? 0 : a.k==='spielplatz' ? 1 : 2)-(b.k==='kirche' ? 0 : b.k==='spielplatz' ? 1 : 2); });
      var ortN=0, gesetzt=[]; k.zeigt=[]; (teil ? u.orte.filter(function(p){ return p.p; }).map(function(p){ return {p:p, d:L.weg.reduce(function(m, q){ return Math.min(m, abst(q, p.p)); }, 1e9)}; }).sort(function(a, b){ return a.d-b.d; }).map(function(x){ return x.p; }) : u.orte).forEach(function(p){ if(!p.p || ortN>22 || !imLand(p.p[0], p.p[1], 7)) return; var z2=ortZeichen(p.k, F, ink); if(!z2 || raster.zahl(p.p[0], p.p[1]-3, 4, OBEN)>.05 || gesetzt.some(function(q){ return abst(q, p.p)<13*G; })) return; ortN++; gesetzt.push(p.p); k.zeigt.push(p);
        dinge.push({x:p.p[0], y:p.p[1]+3, svg:'<g class="sk-ortzeichen" data-ort="'+p.k+'" transform="translate('+r(p.p[0])+' '+r(p.p[1]+2.5)+') scale('+r(1.08*G)+')">'+z2+'</g>', ortName:o.strassen!==false && p.n && p.n.length<=30 ? p : null}); raster.kreis(p.p[0], p.p[1]-2, 5.5*G, FREI|HAUS); k.schilder.push([p.p[0], p.p[1]-2]); });
      // Bäume: dicht im Wald, locker in Parks, einzelne Büsche in Gärten
      var DICHT=HAUS|WEG|WASSER|FREI|OBEN|ROUTE, sn=0;
      function baum(x, y, namen, gr){ var nm=namen[Math.floor(z()*namen.length)%namen.length]; dinge.push({x:x, y:y, svg:'<use href="#'+kennung+'-'+nm+'" transform="translate('+r(x)+' '+r(y)+') scale('+r(gr*G)+')"/>'}); sn++; }
      var zeile=0; for(var y=Y0;y<Y1;y+=4.1*G){ zeile++; for(var x=X0+(zeile%2)*2.4*G;x<X1;x+=4.8*G){ var bx=x+(z()-.5)*2.6, by=y+(z()-.5)*2; if(!imLand(bx, by, 3)) continue;
        if(raster.ist(bx, by, WALD)){ if(raster.zahl(bx, by-.5, 1.3, DICHT)>.02) continue; baum(bx, by, W.baeume, .8+z()*.35); }
        else if(raster.ist(bx, by, GRUEN)){ if(z()<.2 && raster.zahl(bx, by-.5, 1.8, DICHT)<.02) baum(bx, by, z()<.6 ? W.baeume : W.buesche, .75+z()*.35); }
        else if(z()<.17 && raster.zahl(bx, by-.5, 1.9, DICHT)<.02) baum(bx, by, z()<.35 ? W.baeume : W.buesche, .62+z()*.35); } }
    }
    dinge.sort(function(a, b){ return a.y-b.y; });
    out+=dinge.map(function(d){ return d.svg; }).join('');

    // Der Weg: heller Pfad mit Rand, darauf die Spuren; gepunktet der Heimweg
    var wd2=linie(L.weg);
    if(L.heim) out+='<path class="sk-heimweg" d="'+linie(L.heim)+'" fill="none" stroke="'+(sw ? '#fff' : W.wegFarbe)+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="'+linie(L.heim)+'" fill="none" stroke="'+ink+'" stroke-width="1" stroke-dasharray=".1 2.7" stroke-linecap="round"/>';
    out+='<path d="'+wd2+'" fill="none" stroke="'+(sw ? ink : W.wegRand)+'" stroke-width="'+r(5.4*G)+'" stroke-linecap="round" stroke-linejoin="round"'+(W.wegStrich ? ' stroke-dasharray="'+W.wegStrich+'" stroke-linecap="butt"' : ' opacity=".9"')+'/><path class="sk-weg" d="'+wd2+'" fill="none" stroke="'+(sw ? '#fff' : W.wegFarbe)+'" stroke-width="'+r(4.3*G)+'" stroke-linecap="round" stroke-linejoin="round"/>';
    var spur=Welten.SPUR[W.spur]||Welten.SPUR.stiefel, spurName={huf:'pp-huf', stiefel:'pp-fuss-spur', dino:'pp-rund-spur'}[W.spur]||'pp-spur', sp='';
    teilen(L.weg, W.spurAbstand*G/2).forEach(function(p, i, A){ if(i%2===0 || i>=A.length-1) return; var q=A[i+1]||A[i], v=A[i-1], ww=Math.atan2(q[1]-v[1], q[0]-v[0]), nr=(i-1)/2, seite=(nr%2 ? .85 : -.85)*G; if(L.stationen.some(function(t){ return abst(t, p)<2.4*G; })) return;
      sp+='<g class="'+spurName+'" transform="translate('+r(p[0]-Math.sin(ww)*seite)+' '+r(p[1]+Math.cos(ww)*seite)+') rotate('+r1(ww/RAD)+') scale('+r(.88*G)+')">'+spur(sw ? ink : W.spurFarben[nr%W.spurFarben.length])+'</g>';
      if(o.nebenspur && nr%4===1){ var nb=[p[0]-Math.sin(ww)*4.4*G, p[1]+Math.cos(ww)*4.4*G]; sp+='<g class="pp-pfote" transform="translate('+r(nb[0])+' '+r(nb[1])+') rotate('+r1(ww/RAD+90)+') scale(.021) translate(-100 -110)" fill="'+ink+'" opacity=".8">'+o.nebenspur+'</g>'; } });
    out+=sp;

    // Straßennamen und Namen der Orte
    if(u && o.strassen!==false) out+='<g class="sk-strassen">'+namenSetzen(u, k)+'</g>'+dinge.filter(function(d){ return d.ortName; }).map(function(d){ var p=d.ortName, bb=p.n.length*2.9*.47, x=klemm(p.p[0], X0+8+bb/2, X1-12-bb/2), y=p.p[1]+2.5+4.1*G; for(var q=x-bb/2;q<x+bb/2;q+=2) if(raster.ist(q, y-1, OBEN) || k.schilder.some(function(b){ return Math.abs(b[0]-q)<2 && Math.abs(b[1]-(y-1))<2.6; })) return ''; for(q=x-bb/2;q<x+bb/2;q+=2) k.schilder.push([q, y-1]); return '<text class="sk-ortname" x="'+r(x)+'" y="'+r(y)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="2.9" fill="'+ink+'" stroke="'+(sw ? '#fff' : W.strasse)+'" stroke-width="1" stroke-linejoin="round" paint-order="stroke">'+esc(p.n)+'</text>'; }).join('');

    // Begleiter der Geschichte dort, wo Platz ist
    k.dabei=[]; (o.begleiter||[]).slice(0, 3).forEach(function(f, nr){ var hb=f.b*.5, hh=f.h*.5, R=Math.max(hb, hh)*.92, best=null, gute=[]; for(var y=Y0+10+f.h;y<Y1-12;y+=4) for(var x=X0+18;x<X1-20;x+=4){ var cy=y-hh; if(!imLand(x, cy, R*.75) || !imLand(x, y, 4)) continue; if(raster.zahl(x, cy, R+1.5, OBEN|ROUTE)>.001) continue; var ko=raster.zahl(x, cy, R, HAUS)*2.2+raster.zahl(x, cy, R, WEG)*1.1+raster.zahl(x, cy, R, FREI)*.1; if(ko>.75) continue; var q={k:ko, x:x, y:y}; if(teil && L.weg.every(function(w){ return abst(w, [x, cy])>R+14; })) gute.push(q); if(!best || ko<best.k) best=q; }
      if(gute.length){ var min=Math.min.apply(null, gute.map(function(q){ return q.k; })); gute=gute.filter(function(q){ return q.k<=min+.1; }); best=gute[Math.floor(z()*gute.length)]; }   // Suchspiel: jedes Mal woanders versteckt
      if(!best) return; k.dabei.push(f); raster.kreis(best.x, best.y-hh, R+8, OBEN); out+='<g class="sk-begleiter">'+(sw ? '' : '<ellipse cx="'+best.x+'" cy="'+(best.y-hh)+'" rx="'+r(hb*1.08)+'" ry="'+r(hh*1.06)+'" fill="'+W.land+'" opacity=".62"/>')+figurSvg(f, best.x-hb, best.y-f.h, f.b, f.h, sw)+'</g>'; });

    // Ziel mit Kreuz, Start mit Fahne, dann die Stationen
    var zl=L.stationen[n-1];
    if(o.kreuz!==false) out+='<g class="sk-kreuz" transform="translate('+r(zl[0])+' '+r(zl[1])+')" fill="none" stroke-linecap="round"><path d="M-4.8 -4.3 C-1.5 -1.5 2 1.5 5 4.6 M4.9 -4.7 C1.5 -1.5 -1.8 1.8 -4.7 4.6" stroke="#fff" stroke-width="4"/><path d="M-4.8 -4.3 C-1.5 -1.5 2 1.5 5 4.6 M4.9 -4.7 C1.5 -1.5 -1.8 1.8 -4.7 4.6" stroke="'+(sw ? ink : '#E23A3F')+'" stroke-width="2.5"/></g>';
    else out+='<circle cx="'+r(zl[0])+'" cy="'+r(zl[1])+'" r="'+r(2.3*G)+'" fill="'+F(W.akzent)+'" stroke="'+ink+'" stroke-width=".5"/>';
    L.stationen.forEach(function(p, i){ if(i && i<n-1) out+='<circle cx="'+r(p[0])+'" cy="'+r(p[1])+'" r="2.1" fill="'+F(W.akzent)+'" stroke="'+(sw ? ink : '#fff')+'" stroke-width=".7"/>'; });
    if(teil && L.nr>1) out+='<circle cx="'+r(heim[0])+'" cy="'+r(heim[1])+'" r="'+r(2.3*G)+'" fill="'+F(W.akzent)+'" stroke="'+(sw ? ink : '#fff')+'" stroke-width=".8"/>';
    else out+='<g class="sk-start" transform="translate('+r(heim[0])+' '+r(heim[1])+')"><circle r="3.3" fill="'+(sw ? '#fff' : '#FFF8E4')+'" stroke="'+ink+'" stroke-width=".55"/><path d="M-1.9 .1 L0 -1.8 L1.9 .1 M-1.3 -.2 V1.7 H1.3 V-.2" fill="none" stroke="'+F(W.akzent)+'" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/></g>';
    if(G!==1) out+='<g transform="scale('+G+')">';
    var klein=L.stationen.map(kleiner), ortK=ort.map(kleiner); L.stationen.map(function(p, i){ return i; }).sort(function(a, b){ return ort[a][1]-ort[b][1]; }).forEach(function(i){ out+=blase(i, klein, ortK[i], o.stationen[i], k); });
    if(G!==1) out+='</g>';

    if(W.vorn && !teil) out+=hell(W.vorn(k));

    // Papier darüber: Flecken, Falten, dunkle Ränder
    if(!sw && teil) out+='<g transform="translate('+B+' 0) rotate(90)"><image class="sk-papier" href="pergament/papier.webp" width="'+H+'" height="'+B+'" preserveAspectRatio="none" opacity="'+(W.papier||.9)+'"/></g>';
    else if(!sw) out+='<image class="sk-papier" href="pergament/papier.webp" width="'+B+'" height="'+H+'" preserveAspectRatio="none" opacity="'+(W.papier||.9)+'"/>';

    // Rahmen und Schilder
    if(teil){
      out+='<g transform="scale(.7071)">'+W.rahmen(297, 420, F, ink)+'</g>'+(o.schmuck ? o.schmuck(k, L, u) : '');
      if(u) out+='<text class="sk-quelle" x="105" y="286.6" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.4" fill="'+ink+'" stroke="'+(sw ? '#fff' : W.grund)+'" stroke-width=".7" paint-order="stroke">Kartendaten © OpenStreetMap-Mitwirkende, ODbL, openstreetmap.org/copyright · © OpenMapTiles · OpenFreeMap · schatzweg.de</text>';
      return {svg:'<svg class="sk-karte" viewBox="0 0 '+B+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(o.titel||'Wegkarte')+'"><defs>'+defs+'</defs>'+out+'</svg>', art:'route', umgebung:!!u, haeuser:u ? dinge.length : 0};
    }
    out+=W.rahmen(B, H, F, ink)+titel(o, k);
    var li=liste(o, k, L); out+=li.svg;
    out+=kompass(359, 38, 13.5, L.nord, k);   // ohne Route nur Schmuck, ohne Himmelsrichtungen
    var f=o.figur; if(f){ var platz=281-li.unten, unten=f.buendig ? 284.5 : f.wolke ? 279 : 282, fh=Math.min(f.h, Math.max(40, platz+6+(unten-282))), fb=f.b*fh/f.h, unter=sw || f.buendig ? '' : f.wolke ? '<g transform="translate(359 280)">'+Welten.teile.wolke(1.9, '#fff', ink)+'</g>' : '<ellipse cx="359" cy="280" rx="'+r(fb*.42)+'" ry="3" fill="#3B2A14" opacity=".2"/>'; out+='<g class="sk-figur">'+(f.wolke ? '' : unter)+figurSvg(f, 359-fb/2, unten-fh, fb, fh, sw)+(f.wolke ? unter : '')+'</g>'; }
    if(o.fuer) out+=streifen(166, 273.5, o.fuer, 5, k, 'sk-fuer');
    if(echt && u) out+='<text class="sk-quelle" x="19" y="281" font-family="Arial,sans-serif" font-size="2" fill="'+ink+'" stroke="'+(sw ? '#fff' : W.grund)+'" stroke-width=".8" paint-order="stroke">Kartendaten © OpenStreetMap-Mitwirkende, ODbL, openstreetmap.org/copyright · © OpenMapTiles · OpenFreeMap</text>';
    out+='<text x="'+(B-18)+'" y="281" text-anchor="end" font-family="Arial,sans-serif" font-size="2.2" fill="'+ink+'">schatzweg.de</text>';
    return {svg:'<svg class="sk-karte" viewBox="0 0 '+B+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(o.titel||'Schatzkarte')+'"><defs>'+defs+'</defs>'+out+'</svg>', art:echt ? 'route' : 'muster', umgebung:!!(echt && u), haeuser:u ? dinge.length : 0};
  }


  // ---------- Schatzinsel (A4 hochkant): die Karte, die die Kinder aus Fetzen zusammenlegen; ohne Text, das X liegt unten rechts ----------
  function schatzinsel(o){
    var W=Welten.holen('see'), sw=!!o.sw, T=Welten.teile, id=o.kennung||'ins', ink=sw ? '#2B2B2B' : W.ink; function F(c){ return sw ? '#FFFFFF' : c; }
    var z=zufall(11), g=T.g, sym=W.symbole(F, ink), P=[], i, w, out='';
    [[42,66],[70,44],[108,50],[146,42],[172,64],[178,100],[166,134],[182,170],[178,214],[186,252],[150,270],[112,258],[72,268],[40,252],[28,214],[36,176],[26,136],[32,98]].forEach(function(p){ P.push(p); });
    var land=rundPfad(P), weg=weich([[52,72],[84,66],[112,86],[150,78],[158,112],[118,132],[74,128],[50,152],[66,184],[108,188],[138,206],[120,234],[146,250],[166,244]], 10);
    out+='<rect width="210" height="297" fill="'+(sw ? '#fff' : 'url(#'+id+'-g)')+'"/>'+(sw ? '' : '<rect width="210" height="297" fill="url(#'+id+'-a)" opacity=".6"/>');
    for(i=0;i<70;i++){ var x=14+z()*182, y=16+z()*266; if(!drin(P, x, y) && !P.some(function(p){ return abst(p, [x, y])<9; })) out+=g(x, y, .75, T.welle('#4F93A3')); }
    [[20,'#A9D6D6'],[12,'#C5E5DF'],[6,'#E3F1E2']].forEach(function(s){ out+='<path d="'+land+'" fill="none" stroke="'+F(s[1])+'" stroke-width="'+s[0]+'" stroke-linejoin="round"/>'; });
    out+='<path d="'+land+'" fill="'+F('#F1DDA8')+'" stroke="'+ink+'" stroke-width="1"/><path d="'+land+'" fill="none" stroke="'+F('#F9EDC6')+'" stroke-width="3.4" transform="translate(4.2 5.9) scale(.96)"/>';
    // Wald, See, Berge, Hütte
    [[128,104,22,13],[54,212,20,20],[150,158,18,14]].forEach(function(q){ out+='<path d="'+poly(klecks(q[0], q[1], q[2], q[3], z))+'" fill="'+F('#C6D38C')+'"/>'; });
    var see=poly(klecks(92, 160, 19, 11, z)); out+='<path d="'+see+'" fill="'+F('#8CC7CF')+'" stroke="'+ink+'" stroke-width=".7"/>'+g(88, 160, .7, T.welle('#3F8494'))+g(98, 164, .6, T.welle('#3F8494'));
    [[132,150,1.3],[146,146,1.7],[160,152,1.2],[78,98,1.1],[66,102,.9]].forEach(function(q){ out+=g(q[0], q[1], q[2], T.berg(ink, F('#CDBE9E'))); });
    out+=g(92, 226, 1.5, '<path d="M-6 0 V-5 H6 V0Z" fill="'+F('#E4C48E')+'" stroke="'+ink+'" stroke-width=".4"/><path d="M-8 -5 L0 -11 L8 -5Z" fill="'+F('#C96F3B')+'" stroke="'+ink+'" stroke-width=".4" stroke-linejoin="round"/><path d="M-1.4 0 V-3.4 H1.4 V0Z" fill="'+(sw ? '#fff' : ink)+'" stroke="'+ink+'" stroke-width=".3"/>');
    // Weg mit Spuren und das X
    out+='<path d="'+linie(weg)+'" fill="none" stroke="'+(sw ? '#fff' : '#FBF1D3')+'" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="'+linie(weg)+'" fill="none" stroke="'+(sw ? ink : '#B3261E')+'" stroke-width="1.9" stroke-dasharray="5 3.6" stroke-linecap="butt" stroke-linejoin="round"/>';
    var B2=[]; for(i=0;i<520 && B2.length<86;i++){ var bx=30+z()*152, by=52+z()*212; if(!drin(P, bx, by) || !drin(P, bx, by-8) || weg.some(function(p){ return abst(p, [bx, by-2])<8; }) || abst([92,160],[bx,by])<22 || abst([92,220],[bx,by])<15 || abst([148,146],[bx,by])<17 || abst([72,96],[bx,by])<13 || B2.some(function(q){ return abst(q, [bx, by])<6.5; })) continue; B2.push([bx, by, z()]); }
    B2.sort(function(a, b){ return a[1]-b[1]; }).forEach(function(q){ out+=g(q[0], q[1], q[2]<.62 ? 1.5+q[2]*.5 : 1.3, sym[q[2]<.35 ? 'palme' : q[2]<.62 ? 'palme2' : 'busch']); });
    out+='<g fill="none" stroke-linecap="round"><path d="M160 236 C165 241 170 247 176 253 M176 236 C170 242 165 247 159 253" stroke="#fff" stroke-width="7"/><path d="M160 236 C165 241 170 247 176 253 M176 236 C170 242 165 247 159 253" stroke="'+(sw ? ink : '#DC2626')+'" stroke-width="4.4"/></g>';
    var rand=g(30, 38, .82, T.schiff(ink))+g(28, 283-6, .72, T.seeschlange(F('#6FA98C'), F('#C9DDA0'), ink))+kompass(182, 34, 10, null, {F:F, W:W, ink:ink, sw:sw});
    out+=sw ? rand.replace(/fill="#(?!2B2B2B)[0-9A-Fa-f]{3,6}"/g, 'fill="#fff"') : rand;
    if(!sw) out+='<g transform="translate(210 0) rotate(90)"><image href="'+(o.pfad||'')+'pergament/papier.webp" width="297" height="210" preserveAspectRatio="none" opacity=".85"/></g>';
    out+='<g transform="scale(.7071)">'+W.rahmen(297, 420, F, ink)+'</g>';
    return '<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schatzkarte mit Insel, Weg und X"><defs><radialGradient id="'+id+'-g" cx=".45" cy=".45" r=".8"><stop offset="0" stop-color="'+F(W.grund)+'"/><stop offset="1" stop-color="'+F(W.grund2)+'"/></radialGradient>'+(sw ? '' : '<pattern id="'+id+'-a" width="96" height="96" patternUnits="userSpaceOnUse"><image href="'+(o.pfad||'')+'pergament/aquarell.webp" width="96.2" height="96.2" preserveAspectRatio="none"/></pattern>')+'</defs>'+out+'</svg>';
  }

  var API={etappe:etappe, kompass:kompass, umbrechen:umbrechen, streifen:streifen, figurSvg:figurSvg, ortZeichen:ortZeichen, esc:esc, SCHRIFT:SCHRIFT, ZAHL:ZAHL, schatzinsel:schatzinsel, band:band, rolle:rolle, poly:poly, svg:svg, ausschnitt:ausschnitt, lage:lage, B:B, H:H, FELD:FELD};
  if(typeof module!=='undefined' && module.exports) module.exports=API; else wurzel.SchatzKarte=API;
})(this);
