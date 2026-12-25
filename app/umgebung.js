// Echte Umgebung für die gedruckte Schatzkarte (UNICORN-434): Häuser, Straßen, Wasser, Wald und Orte rund um die Route.
// Quelle: Vektorkacheln von OpenFreeMap (Daten © OpenStreetMap, Schema OpenMapTiles), immer über den eigenen Karten-Worker
// (/kachel/14/x/y in worker/karte.js, dort auch der Zwischenspeicher). Nie direkt, siehe Datenschutzerklärung, Abschnitt 3.
//   Umgebung.laden({s,w,n,o}, kartenUrl)      → Promise mit dem Format unten
//   Umgebung.ausKacheln([{x,y,buf}], {s,w,n,o}) → dasselbe ohne Netz (Tests)
// Format: {v, b:[s,w,n,o], haus:[[ring]], wasser, wald, gruen, acker, sand, spiel, sport, ufer:[linie], bach:[{k,p,n}], wege:[{k,p}],
//   bahn:[linie], namen:[{n,k,p}], orte:[{k,p,n}]}; ring und linie: [Δlat, Δlng, Δlat, Δlng, …] in 1e-6 Grad ab (s, w).
(function(wurzel){
  'use strict';
  var Z=14, HOECHSTENS=12;

  // ---------- Protobuf und Vektorkachel (MVT) lesen ----------
  function felder(buf){
    var i=0, aus=[], n=buf.length;
    function varint(){ var r=0, s=1, b; do{ b=buf[i++]; r+=(b&0x7f)*s; s*=128; }while(b&0x80); return r; }
    while(i<n){ var k=varint(), nr=Math.floor(k/8), typ=k&7, l;
      if(typ===0) aus.push([nr, varint()]); else if(typ===2){ l=varint(); aus.push([nr, buf.subarray(i, i+l)]); i+=l; } else if(typ===1){ aus.push([nr, null]); i+=8; } else if(typ===5){ aus.push([nr, null]); i+=4; } else throw new Error('Kachel unlesbar'); }
    return aus;
  }
  function zahlen(b){ var out=[], i=0; while(i<b.length){ var r=0, s=1, x; do{ x=b[i++]; r+=(x&0x7f)*s; s*=128; }while(x&0x80); out.push(r); } return out; }
  function zz(n){ return n%2 ? -(n+1)/2 : n/2; }
  var DEK=typeof TextDecoder!=='undefined' ? new TextDecoder() : null;
  function wort(b){ return DEK.decode(b); }
  function kachel(buf, brauche){   // → {ebene: [{typ, p, teile:[[x,y],…], a}]}
    var aus={};
    felder(buf).forEach(function(f){
      if(f[0]!==3) return;
      var name='', a=4096, keys=[], werte=[], roh=[];
      felder(f[1]).forEach(function(g){ if(g[0]===1) name=wort(g[1]); else if(g[0]===3) keys.push(wort(g[1])); else if(g[0]===5) a=g[1]; else if(g[0]===2) roh.push(g[1]);
        else if(g[0]===4){ var v=null; felder(g[1]).forEach(function(w){ v=w[0]===1 ? wort(w[1]) : w[0]===6 ? zz(w[1]) : w[1]; }); werte.push(v); } });
      if(!brauche[name]) return;
      aus[name]=(aus[name]||[]).concat(roh.map(function(r){
        var typ=0, tags=[], geo=[], p={}, teile=[], x=0, y=0, akt=null, j, k;
        felder(r).forEach(function(g){ if(g[0]===2) tags=zahlen(g[1]); else if(g[0]===3) typ=g[1]; else if(g[0]===4) geo=zahlen(g[1]); });
        for(j=0;j+1<tags.length;j+=2) p[keys[tags[j]]]=werte[tags[j+1]];
        for(j=0;j<geo.length;){ var c=geo[j++], cmd=c&7, anz=c>>3; if(cmd===7) continue; for(k=0;k<anz;k++){ x+=zz(geo[j++]); y+=zz(geo[j++]); if(cmd===1){ akt=[]; teile.push(akt); } akt.push([x, y]); } }
        return {typ:typ, p:p, teile:teile, a:a};
      }));
    });
    return aus;
  }

  // ---------- Was ist was (OpenMapTiles) ----------
  var WEG={motorway:'gross', trunk:'gross', primary:'gross', secondary:'gross', tertiary:'strasse', minor:'strasse', busway:'strasse', service:'klein', track:'feld', path:'fuss'};
  var SPORT=/^(pitch|stadium|track)$/;
  function ortArt(p){
    var c=p.class||'', s=p.subclass||'';
    if(c==='place_of_worship') return 'kirche';
    if(s==='kindergarten') return 'kita';
    if(c==='school' || c==='college' || s==='school') return 'schule';
    if(s==='playground' || c==='playground') return 'spielplatz';
    if(c==='ice_cream' || s==='ice_cream') return 'eis';
    if(s==='fountain') return 'brunnen';
    if(c==='railway') return s==='tram_stop' ? '' : 'bahnhof';
    if(s==='fire_station' || c==='fire_station') return 'feuerwehr';
    if(s==='bakery' || c==='bakery' || c==='grocery') return 'laden';
    if(c==='cafe' || c==='restaurant' || c==='beer' || c==='fast_food') return 'gasthaus';
    return '';
  }
  var BRAUCHE={building:1, water:1, waterway:1, landcover:1, landuse:1, park:1, transportation:1, transportation_name:1, poi:1};

  function nr(lat, lng){ var n=Math.pow(2, Z), r=lat*Math.PI/180; return {x:Math.floor((lng+180)/360*n), y:Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)}; }
  function kacheln(b){ var a=nr(b.n, b.w), e=nr(b.s, b.o), l=[], x, y; for(x=a.x;x<=e.x;x++) for(y=a.y;y<=e.y;y++) l.push({x:x, y:y}); return l; }

  // Linie auf die eigene Kachel kürzen: Kacheln enthalten einen Rand der Nachbarn, sonst lägen Wege dort doppelt
  function stutzen(t, a){
    var aus=[], akt=[], i;
    for(i=1;i<t.length;i++){
      var p=t[i-1], q=t[i], dx=q[0]-p[0], dy=q[1]-p[1], s=0, e=1, weg=false;
      [[-dx,p[0]],[dx,a-p[0]],[-dy,p[1]],[dy,a-p[1]]].forEach(function(g){ if(g[0]===0){ if(g[1]<0) weg=true; } else { var r=g[1]/g[0]; if(g[0]<0) s=Math.max(s, r); else e=Math.min(e, r); } });
      if(weg || s>e){ if(akt.length>1) aus.push(akt); akt=[]; continue; }
      var v=s>0 ? [p[0]+dx*s, p[1]+dy*s] : p, z=e<1 ? [p[0]+dx*e, p[1]+dy*e] : q;
      if(!akt.length || s>0){ if(akt.length>1) aus.push(akt); akt=[v]; }
      akt.push(z);
      if(e<1){ aus.push(akt); akt=[]; }
    }
    if(akt.length>1) aus.push(akt);
    return aus;
  }

  function ausKacheln(liste, b){
    var u={v:1, b:[b.s, b.w, b.n, b.o], haus:[], wasser:[], ufer:[], bach:[], wald:[], gruen:[], acker:[], sand:[], spiel:[], sport:[], wege:[], bahn:[], orte:[], namen:[]}, gesehen={};
    var hoch=(b.n-b.s)*1e6, breit=(b.o-b.w)*1e6, rand=300;
    liste.forEach(function(k){
      if(!k || !k.buf) return;
      var e=kachel(k.buf, BRAUCHE);
      function grad(p, a){ var n=Math.pow(2, Z)*a, gx=k.x*a+p[0], gy=k.y*a+p[1]; return [Math.round((Math.atan(Math.sinh(Math.PI*(1-2*gy/n)))*180/Math.PI-b.s)*1e6), Math.round((gx/n*360-180-b.w)*1e6)]; }
      function flach(P, a){ var o=[], i, g; for(i=0;i<P.length;i++){ g=grad(P[i], a); o.push(g[0], g[1]); } return o; }
      function trifft(F){ var y0=Infinity, y1=-Infinity, x0=Infinity, x1=-Infinity, i; for(i=0;i<F.length;i+=2){ y0=Math.min(y0,F[i]); y1=Math.max(y1,F[i]); x0=Math.min(x0,F[i+1]); x1=Math.max(x1,F[i+1]); } return y1>-rand && y0<hoch+rand && x1>-rand && x0<breit+rand; }
      function flaeche(art, f){ if(f.typ!==3) return; var R=f.teile.filter(function(t){ return t.length>2; }).map(function(t){ return flach(t, f.a); }); if(R.length && R.some(trifft)) u[art].push(R); }
      function strich(f, tun){ if(f.typ!==2) return; f.teile.forEach(function(t){ stutzen(t, f.a).forEach(function(q){ var F=flach(q, f.a); if(trifft(F)) tun(F); }); }); }
      (e.building||[]).forEach(function(f){   // jeder Außenring ein Haus (mehrere Häuser können in einem Merkmal stecken), Innenhöfe gehören zum Ring davor
        if(f.typ!==3) return; var R=[], last=null;
        f.teile.forEach(function(t){ if(t.length<3) return; var A=0, i; for(i=0;i<t.length;i++){ var p=t[i], q=t[(i+1)%t.length]; A+=p[0]*q[1]-q[0]*p[1]; } if(A>0 || !last){ last=[t]; R.push(last); } else last.push(t); });
        R.forEach(function(h){ var mx=0, my=0; h[0].forEach(function(p){ mx+=p[0]/h[0].length; my+=p[1]/h[0].length; }); if(mx<0 || my<0 || mx>=f.a || my>=f.a) return;   // steht in der Nachbarkachel
          var F=h.map(function(t){ return flach(t, f.a); }); if(trifft(F[0])) u.haus.push(F); });
      });
      (e.water||[]).forEach(function(f){ if(f.p.brunnel==='tunnel') return; flaeche('wasser', f);
        // Uferlinie ohne die Schnittkanten am Kachelrand
        f.teile.forEach(function(t){ var akt=[], i; function ab(){ stutzen(akt, f.a).forEach(function(q){ var F=flach(q, f.a); if(trifft(F)) u.ufer.push(F); }); akt=[]; }
          for(i=0;i<=t.length;i++){ var p=t[i%t.length], q=t[(i+1)%t.length]; if(!akt.length) akt.push(p); if(i===t.length) break;
            var kante=(p[0]===q[0] && (p[0]<=0 || p[0]>=f.a)) || (p[1]===q[1] && (p[1]<=0 || p[1]>=f.a)); if(kante){ ab(); } else akt.push(q); }
          ab(); }); });
      (e.waterway||[]).forEach(function(f){ if(f.p.brunnel==='tunnel') return; strich(f, function(F){ u.bach.push({k:f.p.class||'stream', p:F, n:f.p['name:latin']||f.p.name||''}); }); });
      (e.landcover||[]).forEach(function(f){ var c=f.p.class, art=c==='wood' ? 'wald' : c==='farmland' ? 'acker' : c==='sand' ? 'sand' : c==='grass' || c==='wetland' ? 'gruen' : ''; if(art) flaeche(art, f); });
      (e.park||[]).forEach(function(f){ if(f.p.class==='park') flaeche('gruen', f); });
      (e.landuse||[]).forEach(function(f){ var c=f.p.class||''; if(c==='playground') flaeche('spiel', f); else if(SPORT.test(c)) flaeche('sport', f); else if(c==='cemetery') flaeche('gruen', f); });
      (e.transportation||[]).forEach(function(f){
        var p=f.p, c=String(p.class||'').replace(/_construction$/, '#');
        if(p.brunnel==='tunnel' || /#/.test(c)) return;
        if(c==='rail' || c==='transit'){ if(!p.service) strich(f, function(F){ u.bahn.push(F); }); return; }
        var art=c==='path' && p.subclass==='steps' ? 'treppe' : WEG[c]; if(!art || (p.service && /^(parking_aisle|drive-through)$/.test(p.service))) return;
        strich(f, function(F){ u.wege.push({k:art, p:F}); });
      });
      (e.transportation_name||[]).forEach(function(f){ var n=f.p.name, art=WEG[f.p.class]; if(!n || !art) return; strich(f, function(F){ u.namen.push({n:String(n), k:art, p:F}); }); });
      (e.poi||[]).forEach(function(f){ var a=ortArt(f.p); if(!a || f.typ!==1 || !f.teile[0]) return; var g=grad(f.teile[0][0], f.a), n=String(f.p.name||''), s=a+n+Math.round(g[0]/200)+','+Math.round(g[1]/200);
        if(gesehen[s] || g[0]<0 || g[1]<0 || g[0]>hoch || g[1]>breit) return; gesehen[s]=1; u.orte.push({k:a, p:g, n:n}); });
    });
    return u;
  }

  var gemerkt={};
  function laden(b, url){
    var l=kacheln(b), schl=JSON.stringify(b);
    if(!url) return Promise.reject(new Error('Kein Kartendienst'));
    if(!l.length || l.length>HOECHSTENS) return Promise.reject(new Error('Gegend zu groß'));
    if(gemerkt[schl]) return gemerkt[schl];
    function hole(k, rest){ var ac=typeof AbortController!=='undefined' ? new AbortController() : null, t=setTimeout(function(){ if(ac) ac.abort(); }, 20000);
      return fetch(url.replace(/\/$/, '')+'/kachel/'+Z+'/'+k.x+'/'+k.y, ac ? {signal:ac.signal} : {}).then(function(r){ if(r.status===204) return null; if(!r.ok) throw new Error('HTTP '+r.status); return r.arrayBuffer(); })
        .then(function(buf){ clearTimeout(t); return buf && buf.byteLength ? {x:k.x, y:k.y, buf:new Uint8Array(buf)} : null; }, function(e){ clearTimeout(t); if(rest>0) return hole(k, rest-1); throw e; }); }
    gemerkt[schl]=Promise.all(l.map(function(k){ return hole(k, 1); })).then(function(t){ var u=ausKacheln(t, b); if(!u.wege.length) throw new Error('Keine Umgebung gefunden'); return u; });
    gemerkt[schl]['catch'](function(){ delete gemerkt[schl]; });
    return gemerkt[schl];
  }

  var API={laden:laden, ausKacheln:ausKacheln, kacheln:kacheln, kachel:kachel};
  if(typeof module!=='undefined' && module.exports) module.exports=API; else wurzel.Umgebung=API;
})(this);
