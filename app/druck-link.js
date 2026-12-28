// Link zum Drucken (UNICORN-492): Der Schnellstart läuft meist am Handy, der Drucker hängt am Rechner. Der Link trägt die Route
// hinter dem „#“, sie geht damit an keinen Server. Drin sind Stationen, Weg und Kinderzahl (für die Urkunden, UNICORN-496), keine Adresse, keine Namen, keine Party.
//   DruckLink.adresse(plan, thema, basis) → papier.html?thema=…&schnell=1&ort=draussen#route=…
//   DruckLink.lesen(hash, thema)          → Route wie in sj.plan.<thema>, oder null
(function(root){
  'use strict';
  // Punkte als Abstände in Schritten von 1e-5 Grad (gut 1 m), je Zahl ein bis vier Zeichen: Eine ganze Route bleibt ein kurzer Link.
  var Z='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function zahl(n){ var v=n<0 ? -n*2-1 : n*2, s=''; do{ var r=v%32; v=(v-r)/32; s+=Z[r+(v ? 32 : 0)]; }while(v); return s; }
  function packen(l){ var a=0, b=0, s=''; (l||[]).forEach(function(p){ var x=Math.round(p[0]*1e5), y=Math.round(p[1]*1e5); s+=zahl(x-a)+zahl(y-b); a=x; b=y; }); return s; }
  function auspacken(s){
    var l=[], w=[], v=0, m=1, a=0, b=0;
    for(var i=0;i<s.length;i++){ var c=Z.indexOf(s[i]); if(c<0) return null; v+=(c%32)*m; if(c>=32){ m*=32; continue; } w.push(v%2 ? -(v+1)/2 : v/2); v=0; m=1; }
    if(m!==1 || w.length%2) return null;
    for(i=0;i<w.length;i+=2){ a+=w[i]; b+=w[i+1]; l.push([a/1e5, b/1e5]); }
    return l;
  }
  function gut(p){ return isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0])<=90 && Math.abs(p[1])<=180; }
  function text(o){ var b=new TextEncoder().encode(JSON.stringify(o)), s=''; for(var i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function zurueck(c){ var b=c.replace(/-/g,'+').replace(/_/g,'/'); while(b.length%4) b+='='; var x=atob(b), a=new Uint8Array(x.length); for(var i=0;i<x.length;i++) a[i]=x.charCodeAt(i); return JSON.parse(new TextDecoder().decode(a)); }

  function adresse(plan, thema, basis){
    var st=plan.stationen||[], u=new URL('papier.html', basis||location.href); u.search='?thema='+encodeURIComponent(thema)+'&schnell=1&ort=draussen';
    u.hash='route='+[packen(st.map(function(s){ return [+s.lat, +s.lng]; })), packen(plan.route), packen(plan.heimRoute),
      text({n:st.map(function(s){ return s.name||''; }), m:st.map(function(s){ return s.nachMeter==null ? null : Math.round(s.nachMeter); }), l:plan.luft||0, w:Math.round(+plan.strecke||0), k:Math.round(+plan.kinder||0)||undefined})].join('.');
    return u.toString();
  }
  // Alles aus dem Link ist Text von außen: nur Zahlen und kurze Ortsnamen kommen durch, sonst gibt es keine Route.
  function lesen(hash, thema){
    var t=/^#route=([\w-]*)\.([\w-]*)\.([\w-]*)\.([\w-]+)$/.exec(hash||''); if(!t) return null;
    try{
      var st=auspacken(t[1]), weg=auspacken(t[2]), heim=auspacken(t[3]), o=zurueck(t[4]);
      if(!st || !weg || !heim || st.length<2 || st.length>20 || weg.length>4000 || heim.length>4000 || !st.concat(weg, heim).every(gut)) return null;
      var n=Array.isArray(o.n) ? o.n : [], m=Array.isArray(o.m) ? o.m : [];
      var plan={format:1, thema:thema, variante:'a', mitKarte:1, weg:'schnell', strecke:+o.w||0, luft:o.l==='teils' || o.l==='ganz' ? o.l : !!o.l, stand:new Date().toISOString(),
        stationen:st.map(function(p, i){ var s={lat:p[0], lng:p[1], name:String(n[i]==null ? '' : n[i]).slice(0, 80)}; if(typeof m[i]==='number' && isFinite(m[i])) s.nachMeter=m[i]; return s; })};
      if(typeof o.k==='number' && o.k>=1 && o.k<=30) plan.kinder=Math.round(o.k);
      if(weg.length>1) plan.route=weg; if(heim.length>1) plan.heimRoute=heim;
      return plan;
    }catch(e){ return null; }
  }
  var D={adresse:adresse, lesen:lesen, packen:packen, auspacken:auspacken};
  if(typeof module!=='undefined' && module.exports) module.exports=D;
  root.DruckLink=D;
})(typeof window!=='undefined' ? window : globalThis);
