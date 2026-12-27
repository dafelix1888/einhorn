// Wegkarten (UNICORN-438): an jeder Station eine neue Karte mit dem Weg zur nächsten, aus der geplanten Route.
// Oben der Ausschnitt der echten Umgebung, in Gehrichtung gedreht (links auf dem Papier ist links auf der Straße), unten der Weg in kurzen
// Schritten mit Pfeilen, dazu ein Satz der Hauptfigur und was unterwegs zu sehen ist. Die nächste Station bleibt ein Fragezeichen.
//   WegKarte.schritte(L, u, {schritt, strassen})  → {schritte: [{pfeil, t1, t2, m}], unterwegs: [{ort, seite, t}]}
//        L = SchatzKarte.etappe(plan, n, i), u = Umgebung in Millimetern (gibt der Zeichner mit) oder null
//   WegKarte.svg({plan, n, i, …})                 → {svg, schritte, unterwegs} oder null ohne Route; Maße A4 hochkant (210 × 297)
//        welt, stationen [{bild, voll}], figur {svg|datei}, sagt, satz, umgebung, strassen, sw, ordner, begleiter, kennung, ort, schritt
// Reine Rechnerei: läuft im Browser (window.WegKarte) und in Node (tests/wegkarte.test.cjs).
(function(wurzel){
  'use strict';
  var SK=typeof module!=='undefined' && module.exports ? require('./schatzkarte-kern.js') : wurzel.SchatzKarte;
  var RAD=Math.PI/180, esc=SK.esc, ZAHL=SK.ZAHL, TEXT="'Baloo 2','Trebuchet MS',Arial,sans-serif";
  function r(z){ return Math.round(z*100)/100; }
  function abst(a, b){ var x=a[0]-b[0], y=a[1]-b[1]; return Math.sqrt(x*x+y*y); }
  function richtung(a, b){ return Math.atan2(b[1]-a[1], b[0]-a[0]); }
  function drehung(w){ while(w>Math.PI) w-=2*Math.PI; while(w<=-Math.PI) w+=2*Math.PI; return w/RAD; }   // in Grad, plus = nach rechts

  // ---------- Weg in Abschnitte teilen ----------
  function gerade(P, tol){   // kleine Zacken glätten (Douglas-Peucker)
    if(P.length<3) return P.slice(); var a=P[0], b=P[P.length-1], l=abst(a, b), best=0, nr=0, i;
    for(i=1;i<P.length-1;i++){ var d=l<.01 ? abst(P[i], a) : Math.abs((b[0]-a[0])*(a[1]-P[i][1])-(a[0]-P[i][0])*(b[1]-a[1]))/l; if(d>best){ best=d; nr=i; } }
    return best<=tol ? [a, b] : gerade(P.slice(0, nr+1), tol).slice(0, -1).concat(gerade(P.slice(nr), tol)); }
  // Ergebnis: [{dreh (Grad am Anfang), kurve (Grad über den Abschnitt), m, P}]; Knicke unter 40 Grad sind kein Abbiegen
  function abschnitte(meter){
    var P=gerade(meter, 5), T=[], i;
    if(P.length>2 && abst(P[P.length-1], P[P.length-2])<10) P.pop();   // die letzten Schritte zur Seite zählen nicht als Abbiegen
    if(P.length>2 && abst(P[0], P[1])<8) P.shift();
    for(i=1;i<P.length;i++) T.push({w:richtung(P[i-1], P[i]), m:abst(P[i-1], P[i]), P:[P[i-1], P[i]]});
    for(i=1;i<T.length-1;i++) if(T[i].m<9){ T[i-1].m+=T[i].m/2; T[i+1].m+=T[i].m/2; T[i-1].P[1]=T[i+1].P[0]=T[i].P[0]; T.splice(i, 1); i--; }   // versetzte Kreuzung: einmal abbiegen, nicht zweimal
    var out=[]; T.forEach(function(t, i){ var d=i ? drehung(t.w-T[i-1].w) : 0; if(!i || Math.abs(d)>=40) out.push({dreh:d, kurve:0, m:t.m, P:t.P.slice()}); else { var o=out[out.length-1]; o.kurve+=d; o.m+=t.m; o.P.push(t.P[1]); } });
    return out;
  }

  // ---------- Was liegt am Weg ----------
  var RANG=['spielplatz','eis','kirche','brunnen','feuerwehr','bahnhof','kita','schule','laden','gasthaus'];
  var ZIEL={spielplatz:'zum Spielplatz', eis:'zur Eisdiele', kirche:'zur Kirche', brunnen:'zum Brunnen', feuerwehr:'zur Feuerwehr', bahnhof:'zum Bahnhof', kita:'zum Kindergarten', schule:'zur Schule', laden:'zum Laden', gasthaus:'zum Gasthaus'};
  var SEHEN={spielplatz:'{S} ist ein Spielplatz. Erst der Schatz, dann rutschen!', eis:'{S} gibt es Eis. Mmh! Trotzdem weiter.', kirche:'{S} steht eine Kirche. Wer sieht sie zuerst?', brunnen:'{S} plätschert ein Brunnen.', feuerwehr:'{S} wohnt die Feuerwehr. Tatü, tata!',
    bahnhof:'{S} ist der Bahnhof. Tschu, tschu!', kita:'{S} ist ein Kindergarten. Winkt mal!', schule:'{S} ist eine Schule.', laden:'{S} ist ein Laden.', gasthaus:'{S} ist ein Gasthaus. Riecht ihr etwas?',
    bruecke:'Es geht über eine Brücke: trapp, trapp, trapp!', bach:'Es geht über einen Bach. Hört ihr ihn plätschern?', wald:'Es geht durch den Wald. Was raschelt da?'};
  function ortName(n){   // Name aus der Karte: reiner Text, eine Zeile, höchstens rund 24 Zeichen (UNICORN-464)
    n=String(n||'').replace(/\s+/g, ' ').trim(); if(n.length<=24) return n;
    var k=n.slice(0, 24).replace(/\s+\S*$/, ''); return (k.length>=12 ? k : n.slice(0, 23))+'…'; }
  function zielMitName(o){   // „zum Gasthaus Zur Linde“; steckt die Art schon im Namen, nur „zum Gasthaus Linde“ statt doppelt
    var z=ZIEL[o.k]; if(!o.n) return z; var wort=z.replace(/^\S+ /, ''), art=z.split(' ')[0];
    return new RegExp('^'+wort+'\\b', 'i').test(o.n) ? art+' '+o.n : z+' '+o.n; }
  function zumStueck(p, P){   // kleinster Abstand zum Linienzug, Strecke bis dahin, Seite (plus = rechts)
    var best={d:Infinity, z:0, s:0}, l=0, i; for(i=1;i<P.length;i++){ var a=P[i-1], b=P[i], q=abst(a, b)||.01, t=Math.max(0, Math.min(1, ((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(q*q))), f=[a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t], d=abst(p, f);
      if(d<best.d) best={d:d, z:l+t*q, s:((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/(q*(abst(p, a)||.01)), quer:t>0 && t<1}; l+=q; } best.l=l; return best; }
  function kreuzt(P, Q){ for(var i=1;i<P.length;i++) for(var j=1;j<Q.length;j++){ var a=P[i-1], b=P[i], c=Q[j-1], d=Q[j], n=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]); if(Math.abs(n)<1e-9) continue; var t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/n, v=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/n; if(t>=0 && t<=1 && v>=0 && v<=1) return true; } return false; }
  function drin(R, p){ var o=false; R.forEach(function(P){ for(var i=0, j=P.length-1;i<P.length;j=i++){ var a=P[i], b=P[j]; if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) o=!o; } }); return o; }
  function strasse(P, namen){   // Name der Straße, auf der dieser Abschnitt läuft
    var a=P[0], b=P[1], l=abst(a, b)||1, w=richtung(a, b), best=null; [Math.min(12, l*.5), Math.min(28, l*.8)].forEach(function(z){ var p=[a[0]+(b[0]-a[0])*z/l, a[1]+(b[1]-a[1])*z/l];
      namen.forEach(function(n){ for(var i=1;i<n.p.length;i++){ var q=zumStueck(p, [n.p[i-1], n.p[i]]), dw=Math.abs(drehung(richtung(n.p[i-1], n.p[i])-w)); if(q.d<7 && (dw<25 || dw>155) && (!best || q.d<best.d)) best={d:q.d, n:n.n}; } }); });
    return best ? best.n : ''; }

  function runden(m){ return m<12 ? Math.max(3, Math.round(m)) : m<50 ? Math.round(m/5)*5 : Math.round(m/10)*10; }
  function schritte(L, u, o){
    o=o||{}; var ziel=L.nr+1, wort=o.schritt||'große Schritte', out=[], unterwegs=[];
    var ende={pfeil:'ziel', t1:'Station '+ziel, t2:o.letzte ? 'Der letzte Ort!' : 'Da wartet etwas!', nr:ziel};
    if(L.nah) return {schritte:[{pfeil:'umschauen', t1:'Schaut euch um!', t2:'Es ist gleich hier.', m:0}, ende], unterwegs:[]};
    if(!L.genau) return {schritte:[{pfeil:'spur', t1:'Den Spuren nach!', t2:'Folgt dem Weg auf der Karte.', m:runden(L.laenge)}, ende], unterwegs:[]};
    function m(P){ return P.map(function(p){ return [p[0]/L.s, p[1]/L.s]; }); }
    var weg=m(L.weg), T=abschnitte(weg), orte=[], namen=[], wasser=[], bach=[], wald=[];
    if(u){ orte=(u.orte||[]).filter(function(x){ return x.p && ZIEL[x.k]; }).map(function(x){ return {k:x.k, n:ortName(x.n), p:m([x.p])[0]}; }); namen=o.strassen===false ? [] : (u.namen||[]).filter(function(x){ return x.n && x.n.length<=26; }).map(function(x){ return {n:x.n, p:m(x.p)}; });
      wasser=(u.wasser||[]).map(function(R){ return R.map(m); }); bach=(u.bach||[]).filter(function(x){ return /^(river|canal|stream)$/.test(x.k); }).map(function(x){ return {k:x.k, p:m(x.p)}; }); wald=(u.wald||[]).map(function(R){ return R.map(m); }); }
    var benutzt={}, genannt={};   // genannt: welche Merkpunkte schon auf dieser Karte stehen (ohne Namen je Art nur einmal, UNICORN-464)
    T.forEach(function(t, i){
      var d=t.dreh, a=Math.abs(d), re=d>0, letzter=i===T.length-1, pfeil=!i ? 'gerade' : a>150 ? 'um' : a<58 ? (re ? 'halbrechts' : 'halblinks') : (re ? 'rechts' : 'links');
      var t1=!i ? 'Los geht’s!' : {um:'Umdrehen!', halbrechts:'Halb rechts', halblinks:'Halb links', rechts:'Nach rechts', links:'Nach links'}[pfeil], n=runden(t.m), t2;
      // Bis wohin? Ein Ort an der Ecke, sonst das Straßenschild der nächsten Straße, sonst Schritte zählen
      var ecke=letzter ? null : orte.filter(function(x){ var q=zumStueck(x.p, t.P); return q.d<22 && q.l-q.z<14 && !genannt[x.n ? 'n:'+x.n : x.k]; }).sort(function(x, y){ return RANG.indexOf(x.k)-RANG.indexOf(y.k); })[0];
      var zahl=Math.max(4, Math.round(t.m/.7/5)*5), hier=namen.length ? strasse(t.P, namen) : '', dann=!letzter && namen.length ? strasse(T[i+1].P, namen) : '';
      if(ecke){ t2='bis '+zielMitName(ecke); benutzt[ecke.k]=1; genannt[ecke.n ? 'n:'+ecke.n : ecke.k]=1; }
      else if(t.m<=26) t2=(letzter && i ? 'noch ' : '')+'etwa '+zahl+' '+wort;   // ein großer Kinderschritt ist rund 70 cm
      else if(dann && dann!==hier) t2='bis „'+dann+'“';
      else t2=(Math.abs(t.kurve)>45 ? 'um die Kurve, ' : i ? 'dann geradeaus, ' : 'immer geradeaus, ')+'etwa '+n+' Meter';
      out.push({pfeil:pfeil, t1:t1, t2:t2, m:n});
    });
    // Unterwegs: höchstens zwei Dinge, das Schönste zuerst
    var alles=[], lang=0; T.forEach(function(t){
      orte.forEach(function(x){ var q=zumStueck(x.p, t.P); if(q.quer && q.d<34 && q.d>4) alles.push({ort:x.k, z:lang+q.z, d:q.d, seite:q.s>0 ? 'Rechts' : 'Links'}); }); lang+=t.m; });
    if(wasser.some(function(R){ return R.some(function(P){ return kreuzt(weg, P.concat([P[0]])); }); }) || bach.some(function(b){ return b.k!=='stream' && kreuzt(weg, b.p); })) alles.push({ort:'bruecke', z:0, d:0}); else if(bach.some(function(b){ return kreuzt(weg, b.p); })) alles.push({ort:'bach', z:0, d:0});
    var imWald=0, proben=0; T.forEach(function(t){ for(var j=1;j<t.P.length;j++) for(var q=1;q<6;q++){ var p=[t.P[j-1][0]+(t.P[j][0]-t.P[j-1][0])*q/6, t.P[j-1][1]+(t.P[j][1]-t.P[j-1][1])*q/6]; proben++; if(wald.some(function(R){ return drin(R, p); })) imWald++; } }); if(proben && imWald/proben>.5) alles.push({ort:'wald', z:0, d:0});
    var rang=['bruecke','wald'].concat(RANG.slice(0, 1), ['bach'], RANG.slice(1)), gesehen={};
    alles.sort(function(a, b){ return rang.indexOf(a.ort)-rang.indexOf(b.ort) || a.d-b.d; }).forEach(function(x){ if(unterwegs.length>=2 || gesehen[x.ort] || benutzt[x.ort]) return; gesehen[x.ort]=1; unterwegs.push({ort:x.ort, seite:x.seite||'', z:x.z, t:SEHEN[x.ort].replace('{S}', x.seite||'')}); });
    unterwegs.sort(function(a, b){ return a.z-b.z; });
    if(out.length>5) out=out.slice(0, 4).concat([{pfeil:'spur', t1:'Und weiter', t2:'immer den Spuren nach', m:0}]);
    return {schritte:out.concat([ende]), unterwegs:unterwegs, abschnitte:T};
  }

  // ---------- Pfeile und kleine Bilder ----------
  function pfeil(art, k){   // Feld -10 … 10
    var f=k.sw ? '#fff' : k.W.akzent, st=' stroke="'+k.ink+'" stroke-width=".9" stroke-linejoin="round"', d;
    if(art==='gerade') d='M-2.3 9 V-1 H-6.5 L0 -9.5 L6.5 -1 H2.3 V9Z';
    else if(art==='links' || art==='rechts') d='M5.5 9 V-.5 C5.5 -4.3 3.5 -6 0 -6 H-1.5 V-10 L-9.5 -3.7 L-1.5 2.6 V-1.4 H0 C.7 -1.4 .9 -1 .9 -.3 V9Z';
    else if(art==='halblinks' || art==='halbrechts') d='M5 9.5 V3 C5 1.8 4.6 .9 3.7 0 L-1.3 -5 L1.5 -7.8 L-8 -9.2 L-6.6 .3 L-3.8 -2.5 L.4 1.7 V9.5Z';
    else if(art==='um') d='M7.5 9 V-2 C7.5 -7 4 -9.5 0 -9.5 C-4 -9.5 -7.2 -7 -7.2 -2 V1 H-10.5 L-5 9 L.5 1 H-2.8 V-2 C-2.8 -4.3 -1.6 -5.2 0 -5.2 C1.8 -5.2 3 -4.3 3 -2 V9Z';
    if(d) return '<path d="'+d+'" fill="'+f+'"'+st+(/rechts$/.test(art) ? ' transform="scale(-1 1)"' : '')+'/>';
    if(art==='umschauen') return '<path d="M-9.5 0 C-5 -7 5 -7 9.5 0 C5 7 -5 7 -9.5 0Z" fill="#fff"'+st+'/><circle r="3.9" fill="'+f+'"'+st+'/><circle r="1.6" fill="'+k.ink+'"/>';
    // Spuren
    var sp=k.Welten.SPUR[k.W.spur]||k.Welten.SPUR.stiefel, o=''; [[-3,7],[2,2.5],[-2,-2.5],[3,-7]].forEach(function(p, i){ o+='<g transform="translate('+p[0]+' '+p[1]+') rotate(-90) scale(1.5)">'+sp(k.sw ? k.ink : k.W.spurFarben[i%k.W.spurFarben.length])+'</g>'; }); return o;
  }
  function ortBild(art, k){   // Fuß bei (0,0), etwa 12 hoch
    var st=' stroke="'+k.ink+'" stroke-width=".4" stroke-linejoin="round" stroke-linecap="round"';
    if(art==='bruecke') return '<path d="M-9 0 q2 -1.5 4 0 t4 0 t4 0 t4 0 V2 H-9Z" fill="'+k.F(k.W.wasser)+'"'+st+'/><path d="M-9.5 -2.5 C-5 -8 5 -8 9.5 -2.5 L8 -1 C6.5 -2.6 5.5 -3.4 4 -4 V0 H-4 V-4 C-5.5 -3.4 -6.5 -2.6 -8 -1Z" fill="'+k.F('#C99A5E')+'"'+st+'/><path d="M-7 -4.6 V-7.5 M-3 -6.3 V-9.2 M3 -6.3 V-9.2 M7 -4.6 V-7.5 M-7 -7.5 C-4 -10 4 -10 7 -7.5" fill="none"'+st+'/>';
    if(art==='bach') return '<path d="M-8 -7 C-2 -9 0 -4 3 -4 S8 -6 9 -5 V0 C6 -1.5 4 1 1 1 S-4 -3.5 -8 -2Z" fill="'+k.F(k.W.wasser)+'"'+st+'/><path d="M-5 -4.8 q1.5 -1.2 3 0 M1 -1.5 q1.5 -1.2 3 0" fill="none"'+st+'/>';
    if(art==='wald'){ var S=k.W.symbole(k.F, k.ink), b=k.W.baeume; return '<g transform="translate(-4.5 0) scale(1.35)">'+S[b[0]]+'</g><g transform="translate(4.5 0) scale(1.3)">'+S[b[1%b.length]]+'</g><g transform="translate(0 1) scale(1.5)">'+S[b[2%b.length]]+'</g>'; }
    return '<g transform="scale(1.25)">'+SK.ortZeichen(art, k.F, k.ink)+'</g>';
  }
  function saetze(x, y, t, gr, breite, hoechstens, k, o){   // Text in Zeilen, mittig; wird kleiner, bis er passt
    o=o||{}; var g=gr, z; for(;;){ z=SK.umbrechen(t, Math.floor(breite/(g*(o.breit||.5))), 9); if(z.length<=hoechstens || g<gr*.62) break; g*=.95; } if(z.length===2 && hoechstens===2) z=zweizeilig(t, Math.floor(breite/(g*(o.breit||.5)))); z=z.slice(0, hoechstens);
    return z.map(function(l, i){ return '<text x="'+r(x)+'" y="'+r(y+i*g*1.2)+'" text-anchor="'+(o.links ? 'start' : 'middle')+'" font-family="'+(o.schrift||TEXT)+'" font-size="'+r(g)+'" font-weight="'+(o.fett||500)+'" fill="'+(o.farbe||k.ink)+'">'+esc(l)+'</text>'; }).join(''); }

  function zweizeilig(t, hoechstens){ var z=[t], b; for(b=Math.ceil(t.length/2);b<=hoechstens;b++){ z=SK.umbrechen(t, b, 9); if(z.length<=2) break; } return z.slice(0, 2); }   // zwei etwa gleich lange Zeilen

  // ---------- Karte ----------
  function svg(o){
    var L=SK.etappe(o.plan, o.n, o.i); if(!L) return null;
    var W=(typeof module!=='undefined' && module.exports ? require('./schatzkarte-welten.js') : wurzel.SchatzWelten), erg=null, nr=o.i+1, st=o.stationen||[], von=st[o.i]||{};
    var bild=SK.svg({etappe:L, plan:o.plan, umgebung:o.umgebung, welt:o.welt, kennung:o.kennung||'wk'+nr, titel:'Wegkarte '+nr, strassen:o.strassen, sw:o.sw, kreuz:false, ordner:o.ordner, begleiter:o.begleiter||[], nebenspur:o.nebenspur||'',
      stationen:[{bild:von.bild, voll:von.voll, haken:!von.bild, nr:nr}, {geheim:true, nr:nr+1}],
      schmuck:function(k, L, u){
        k.Welten=W; erg=schritte(L, u, {schritt:o.schritt, strassen:o.strassen, letzte:nr+1===o.n});
        var f=k.sw ? '#fff' : '#FFFBF0', hell=k.sw ? '#fff' : k.W.akzentHell, ak=k.sw ? k.ink : k.W.akzent, s='', q=.62, t='Wegkarte '+nr, gr=Math.min(13, 92/(t.length*k.W.titelBreite)), b=t.length*gr*k.W.titelBreite+20, id=(o.kennung||'wk'+nr)+'-t', y=15, h=16.5;
        // Titel, Kompass, Übersicht: Wo auf der ganzen Route sind wir?
        s+='<g transform="translate(105 '+y+') scale('+q+')">'+SK.band(0, 0, r(b/q), r(h/q), k)+'</g><path id="'+id+'" d="M'+r(105-b/2)+' '+r(y+h/2+gr*.33)+' Q105 '+r(y+h/2+gr*.33-3.7)+' '+r(105+b/2)+' '+r(y+h/2+gr*.33)+'" fill="none"/><text font-family="\''+k.W.schrift+'\','+SK.SCHRIFT+'" font-size="'+r(gr)+'" fill="'+(k.sw ? k.ink : k.W.bannerSchrift)+'"'+(k.sw ? '' : ' stroke="'+k.W.bannerRand+'" stroke-width=".6" stroke-linejoin="round" paint-order="stroke"')+'><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(t)+'</textPath></text>';
        s+='<g transform="translate(105 '+(y+h+5.5)+') scale(1)">'+SK.streifen(0, 0, 'Von Station '+nr+' zu Station '+(nr+1), 4.6, k, 'wk-unter')+'</g>';
        s+='<g transform="translate(27.5 29) scale(.62)">'+SK.kompass(0, 0, 13.5, L.nord, k)+'</g>'+uebersicht(o, L, k, 181.5, 29.5, 13);
        // Pergament mit dem Weg
        var rolle='M14.5 202 C40 199.5 170 204.5 195.5 201.5 V282.5 C160 285 50 280.5 14.5 283Z';
        s+='<path d="'+rolle+'" fill="#3B2A14" opacity=".18" transform="translate(1 1.5)"/><path d="'+rolle+'" fill="'+(k.sw ? '#fff' : '#FFF8E4')+'" stroke="'+k.ink+'" stroke-width=".7" stroke-linejoin="round"/>';
        // Hauptfigur mit Sprechblase
        s+=o.figur ? SK.figurSvg(o.figur, 18, 203.5, 25, 25, k.sw) : '';
        s+='<path d="M49 206.5 H189 a3 3 0 0 1 3 3 V225 a3 3 0 0 1 -3 3 H49 a3 3 0 0 1 -3 -3 V220 L41.5 218 L46 215.5 V209.5 a3 3 0 0 1 3 -3Z" fill="'+hell+'" stroke="'+ak+'" stroke-width=".6" stroke-linejoin="round"/>';
        var satz=o.satz||'', einer=satz.length<=43, zeilen=einer ? [satz] : zweizeilig(satz, 53);
        s+='<text x="51" y="212" font-family="'+TEXT+'" font-size="4" font-weight="700" fill="'+ak+'">'+esc(o.sagt||'')+'</text>'+zeilen.map(function(l, i){ return '<text class="wk-satz" x="51" y="'+r(einer ? 221 : 218.4+i*6)+'" font-family="'+TEXT+'" font-size="'+(einer ? 6.5 : 5.5)+'" font-weight="600" fill="'+k.ink+'">'+esc(l)+'</text>'; }).join('');
        // Unterwegs: was am Weg liegt, dazu ein Suchspiel mit dem, was sich auf der Karte versteckt hat
        var such=(o.begleiter||[]).filter(function(f){ return f.wen && k.dabei.indexOf(f)>-1; })[0], tipps=erg.unterwegs.slice(0, such ? 1 : 2); if(such) tipps.push({t:'Wer findet '+such.wen+' auf der Karte?', figur:such}); erg.tipps=tipps;
        // Schritte
        var Z=erg.schritte, c=Z.length, y0=230.5, hoehe=tipps.length ? 30 : 43;
        if(c<=4){ var bw=(177-(c-1)*5)/c, lang=Z.some(function(z){ return z.t2.length*4.4*.48>bw-3; }), eng=lang && tipps.length>0, luft=tipps.length ? 0 : 5;
          Z.forEach(function(z, i){ var x=16.5+i*(bw+5), ix=x+bw/2, yy=y0+luft; s+=kaestchen(x, y0, bw, hoehe, z, k)+(i<c-1 ? '<path d="M'+r(x+bw+.9)+' '+(y0+hoehe/2-2)+' l3.2 2 l-3.2 2Z" fill="'+ak+'"/>' : '')+'<g transform="translate('+r(ix)+' '+r(yy+(eng ? 7.8 : 10))+') scale('+(eng ? .62 : .8)+')">'+zeichen(z, k)+'</g>'+saetze(ix, yy+(eng ? 18.3 : 22.8), z.t1, 5.4, bw-4, 1, k, {fett:800, farbe:ak, breit:.55})+saetze(ix, yy+(eng ? 22.7 : 27.6), z.t2, 4.4, bw-3, 2, k, {breit:.48}); }); }
        else { var b2=(177-2*4)/3, h2=(hoehe-3)/2; Z.forEach(function(z, i){ var x=16.5+(i%3)*(b2+4), yy=y0+Math.floor(i/3)*(h2+3); s+=kaestchen(x, yy, b2, h2, z, k)+'<g transform="translate('+r(x+7.5)+' '+r(yy+h2/2)+') scale(.56)">'+zeichen(z, k)+'</g>'+saetze(x+15, yy+h2*.36, z.t1, 4.6, b2-16, 1, k, {fett:800, farbe:ak, links:true, breit:.55})+saetze(x+15, yy+h2*.36+4.1, z.t2, 3.6, b2-16, 2, k, {links:true, breit:.48}); }); }
        if(tipps.length){ var bu=tipps.length>1 ? 86 : 177; tipps.forEach(function(x, i){ var xx=16.5+i*(bu+5), z=x.t.length*4.3*.48<=bu-20 ? [x.t] : zweizeilig(x.t, Math.floor((bu-20)/(4.1*.48))); s+='<rect class="wk-tipp" x="'+xx+'" y="263" width="'+bu+'" height="12.5" rx="3" fill="'+f+'" stroke="'+(k.sw ? k.ink : '#CDB98E')+'" stroke-width=".45"/>'+(x.figur ? SK.figurSvg(x.figur, xx+2.5, 263.7, 13, 11.2, k.sw) : '<g transform="translate('+(xx+9)+' 273.6) scale(.8)">'+ortBild(x.ort, k)+'</g>')+z.map(function(l, j){ return '<text x="'+(xx+18)+'" y="'+r((z.length>1 ? 268.2 : 270.7)+j*4.9)+'" font-family="'+TEXT+'" font-size="'+(z.length>1 ? 4.1 : 4.3)+'" font-weight="600" fill="'+k.ink+'">'+esc(l)+'</text>'; }).join(''); }); }
        s+='<text class="wk-sicher" x="105" y="280.2" text-anchor="middle" font-family="'+TEXT+'" font-size="4" font-weight="800" fill="'+ak+'">An jeder Straße: stehen bleiben und an den Händen fassen!</text>';
        return s;
      }});
    return {svg:bild.svg, umgebung:bild.umgebung, schritte:erg.schritte, unterwegs:erg.unterwegs, tipps:erg.tipps, laenge:Math.round(L.laenge), nr:nr};
  }
  function zeichen(z, k){   // Pfeil oder das Fragezeichen der nächsten Station
    if(z.pfeil!=='ziel') return pfeil(z.pfeil, k);
    return '<circle r="9.4" fill="'+(k.sw ? '#fff' : k.W.akzent)+'" stroke="'+k.ink+'" stroke-width=".8"/><circle r="7.6" fill="'+(k.sw ? '#fff' : '#FFFBF0')+'" stroke="'+k.ink+'" stroke-width=".4"/><text y="4.6" text-anchor="middle" font-family="\''+k.W.schrift+'\','+TEXT+'" font-size="13.5" fill="'+(k.sw ? '#fff' : k.W.akzent)+'" stroke="'+k.ink+'" stroke-width=".4">?</text><circle cx="7.4" cy="-7" r="4" fill="'+(k.sw ? '#fff' : k.W.akzentHell)+'" stroke="'+k.ink+'" stroke-width=".6"/><text x="7.4" y="-5.1" text-anchor="middle" font-family="'+ZAHL+'" font-size="5.6" font-weight="800" fill="'+k.ink+'">'+z.nr+'</text>'; }
  function kaestchen(x, y, b, h, z, k){ var ziel=z.pfeil==='ziel'; return '<rect class="wk-schritt" data-pfeil="'+z.pfeil+'" x="'+r(x)+'" y="'+r(y)+'" width="'+r(b)+'" height="'+r(h)+'" rx="3.5" fill="'+(k.sw ? '#fff' : ziel ? k.W.akzentHell : '#FFFDF6')+'" stroke="'+(k.sw ? k.ink : k.W.akzent)+'" stroke-width="'+(ziel ? .9 : .6)+'"'+(ziel ? '' : ' stroke-dasharray="2.2 1.4"')+'/>'; }
  // Kleine Übersicht: die ganze Route als Linie, dieses Stück dick. So passen die sechs Karten zur großen Schatzkarte.
  function uebersicht(o, L, k, cx, cy, R){
    var S=(o.plan.stationen||[]).slice(0, o.n), P=(L.genau ? o.plan.route : []).map(function(p){ return L.mm(+p[0], +p[1]); }), Q=S.map(function(s){ return L.mm(+s.lat, +s.lng); }); if(P.length<2) P=Q;
    var x0=Infinity, x1=-Infinity, y0=Infinity, y1=-Infinity; P.concat(Q).forEach(function(p){ x0=Math.min(x0, p[0]); x1=Math.max(x1, p[0]); y0=Math.min(y0, p[1]); y1=Math.max(y1, p[1]); });
    var s=(R*1.45)/Math.max(1, Math.sqrt((x1-x0)*(x1-x0)+(y1-y0)*(y1-y0))), mx=(x0+x1)/2, my=(y0+y1)/2; function z(p){ return r(cx+(p[0]-mx)*s)+' '+r(cy+(p[1]-my)*s); } function zug(P){ return P.map(function(p, i){ return (i ? 'L' : 'M')+z(p); }).join(''); }
    return '<g class="wk-uebersicht"><circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="'+(k.sw ? '#fff' : '#FFF8E4')+'" stroke="'+k.ink+'" stroke-width=".7"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R-1.3)+'" fill="none" stroke="'+(k.sw ? k.ink : k.W.akzent)+'" stroke-width=".7"/><path d="'+zug(P)+'" fill="none" stroke="'+(k.sw ? '#999' : '#C9B78F')+'" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="'+zug(L.weg)+'" fill="none" stroke="'+(k.sw ? k.ink : k.W.akzent)+'" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'+
      Q.map(function(p, i){ var an=i===L.nr-1 || i===L.nr; return '<circle cx="'+z(p).replace(' ', '" cy="')+'" r="'+(an ? 1.5 : 1)+'" fill="'+(an ? (k.sw ? k.ink : k.W.akzent) : '#fff')+'" stroke="'+k.ink+'" stroke-width=".35"/>'; }).join('')+'</g>';
  }

  function moeglich(plan, n){ return !!SK.etappe(plan, n, 0); }   // gibt es eine Route mit genug Stationen?

  var API={moeglich:moeglich, schritte:schritte, abschnitte:abschnitte, svg:svg, SEHEN:SEHEN};
  if(typeof module!=='undefined' && module.exports) module.exports=API; else wurzel.WegKarte=API;
})(this);
