// Planer-Kern: aus OpenStreetMap-Daten (Overpass) und Höhendaten eine Schnitzeljagd-Route bauen.
// Reine Rechnerei ohne Netz und ohne Oberfläche, damit sie sich auch ohne Karte testen lässt.
// Die Stationen eines Themas sagen über ort.typ, was sie brauchen:
//   start            die eingegebene Adresse
//   weg              irgendein Wegpunkt, gern eine Ecke
//   strassenquerung  Zebrastreifen, Ampel oder eine Stelle, an der ein Fußweg eine Straße kreuzt
//   zaun             Zaun, Hecke oder Mauer direkt am Weg
//   kreuzung         Wegkreuzung (mindestens drei Richtungen)
//   huegel_unten     tiefste Stelle vor dem Anstieg zum Ziel
//   bank             Parkbank (mit ort.oben: möglichst erhöht), sonst Spielplatz, Park, Aussichtspunkt
//   spielplatz       Spielplatz, sonst Park, sonst Bank
(function(root){
  'use strict';
  var RAD=Math.PI/180;
  function meter(a,b){ var dl=(b.lat-a.lat)*RAD, dn=(b.lng-a.lng)*RAD, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(dn/2)*Math.sin(dn/2); return 2*6371000*Math.asin(Math.min(1,Math.sqrt(x))); }
  function peilung(a,b){ var y=Math.sin((b.lng-a.lng)*RAD)*Math.cos(b.lat*RAD), x=Math.cos(a.lat*RAD)*Math.sin(b.lat*RAD)-Math.sin(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.cos((b.lng-a.lng)*RAD); return (Math.atan2(y,x)/RAD+360)%360; }
  function winkelDiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }
  var RICHTUNG={N:0, NO:45, O:90, SO:135, S:180, SW:225, W:270, NW:315};

  var FUSS=/^(footway|path|pedestrian|track|steps|bridleway|cycleway|living_street)$/;
  var STRASSE=/^(residential|service|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link|living_street)$/;
  var GROSS=/^(primary|primary_link|secondary|secondary_link|trunk)$/;

  // Einfahrten, Parkgassen und Durchfahrten: oft das kurze Stück zwischen Straßenende und Fußweg (UNICORN-518)
  var EINFAHRT=/^(parking_aisle|driveway|drive-through)$/;
  function darfGehen(t){                       // Schild für Fußgänger schlägt „Durchfahrt verboten“ (access=no, foot=yes: Weg mit Pollern)
    if(/^(no|private)$/.test(t.foot||'')) return false;
    return !/^(no|private)$/.test(t.access||'') || /^(yes|designated|permissive|official)$/.test(t.foot||'');
  }

  // ---------- Overpass-Abfrage ----------
  // Einfahrten und gesperrte Wege kommen mit, netzBauen() entscheidet. Dieselben Wege liefern Postpass und OpenFreeMap (worker/karte.js).
  function overpassAbfrage(lat, lng, radius){
    var a='(around:'+Math.round(radius)+','+lat.toFixed(6)+','+lng.toFixed(6)+')';
    return '[out:json][timeout:25][maxsize:67108864];('+
      'way'+a+'[highway~"^(footway|path|pedestrian|track|steps|bridleway|cycleway|living_street|residential|service|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link)$"]["foot"!~"^(no|private)$"];'+
      ')->.w;.w out body geom;'+
      '(node'+a+'[highway~"^(crossing|traffic_signals)$"];node'+a+'[amenity=bench];node'+a+'[leisure=playground];node'+a+'[natural=peak];node'+a+'[tourism=viewpoint];)->.n;.n out body;'+
      '(way'+a+'[barrier~"^(fence|hedge|wall|retaining_wall|city_wall)$"];way'+a+'[waterway~"^(stream|river|canal|ditch|drain)$"]["tunnel"!~"."];)->.z;.z out body geom;'+
      '(way'+a+'[leisure~"^(park|playground)$"];way'+a+'[natural=wood];way'+a+'[landuse~"^(forest|meadow|grass|recreation_ground)$"];)->.f;.f out tags center;'+
      'node'+a+'[natural=tree];out skel qt 3000;';
  }

  // ---------- Wegenetz ----------
  // kreis: {lat, lng, radius} der Abfrage. Wege reichen darüber hinaus, Zäune und Mauern dort fehlen in den Daten.
  function netzBauen(osm, kreis){
    var netz={knoten:{}, nachbarn:{}, wegeAnKnoten:{}, kanten:[], geteilt:[]}, knoten=netz.knoten, wegeAnKnoten=netz.wegeAnKnoten, wege=[];
    var baenke=[], spielplaetze=[], gipfel=[], querungen={}, zaeune=[], flaechen=[], baeume=[], sperren=[];
    function k(id, lat, lng){ if(!knoten[id]) knoten[id]={id:id, lat:lat, lng:lng}; return knoten[id]; }
    (osm.elements||[]).forEach(function(e){
      var t=e.tags||{};
      if(e.type==='way' && t.highway && e.nodes && e.geometry && e.nodes.length===e.geometry.length){
        if(!darfGehen(t)) return;
        var hw=t.highway, fuss=FUSS.test(hw), f=fuss?0.9:GROSS.test(hw)?(t.sidewalk==='no'?3:1.6):1.1;
        if(hw==='steps') f=1.8;
        if(hw==='track' && t.tracktype && /grade[45]/.test(t.tracktype)) f=1.3;
        var einfahrt=hw==='service' && EINFAHRT.test(t.service||''), hof=einfahrt && !t.name && !t.foot;   // hof: könnte jemandem gehören, nur wenn es viel spart
        if(hof) f=2;
        var weg={id:e.id, name:t.name||null, highway:hw, fuss:fuss, strasse:STRASSE.test(hw)&&!fuss&&!hof, einfahrt:einfahrt, hof:hof, ebene:!!((t.bridge && t.bridge!=='no') || (t.tunnel && t.tunnel!=='no') || +t.layer), querung:t.footway==='crossing'||t.cycleway==='crossing', enden:[e.nodes[0], e.nodes[e.nodes.length-1]], laenge:0};
        wege.push(weg);
        for(var i=0;i<e.nodes.length;i++){
          k(e.nodes[i], e.geometry[i].lat, e.geometry[i].lon);
          (wegeAnKnoten[e.nodes[i]]=wegeAnKnoten[e.nodes[i]]||[]).push(weg);
          if(i>0 && e.nodes[i]!==e.nodes[i-1]){ var m=meter(knoten[e.nodes[i-1]], knoten[e.nodes[i]]); weg.laenge+=m; verbinden(netz, e.nodes[i-1], e.nodes[i], m*f, weg); }
        }
        if(weg.querung) e.nodes.forEach(function(id){ querungen[id]=querungen[id]||'Fußgängerüberweg'; });
      } else if(e.type==='way' && (t.barrier || t.waterway) && e.geometry){
        var sperre={art:t.barrier||t.waterway, punkte:e.geometry.map(function(g){ return {lat:g.lat, lng:g.lon}; })};
        sperren.push(sperre); if(/^(fence|hedge|wall)$/.test(t.barrier||'')) zaeune.push(sperre);
      } else if(e.type==='way' && e.center){
        flaechen.push({lat:e.center.lat, lng:e.center.lon, name:t.name||null, art:t.leisure||t.natural||t.landuse});
      } else if(e.type==='node'){
        var p={lat:e.lat, lng:e.lon, id:e.id, tags:t};
        if(t.amenity==='bench') baenke.push(p);
        else if(t.leisure==='playground') spielplaetze.push(p);
        else if(t.natural==='peak' || t.tourism==='viewpoint') gipfel.push(p);
        else if(t.highway==='crossing' || t.highway==='traffic_signals') querungen[e.id]=t.highway==='traffic_signals'?'Ampel':(t.crossing==='zebra'||t.crossing_ref==='zebra'?'Zebrastreifen':'Fußgängerüberweg');
        else if(t.natural==='tree') baeume.push(p);
      }
    });
    // Spielplätze, die nur als Fläche eingetragen sind
    flaechen.forEach(function(f){ if(f.art==='playground') spielplaetze.push({lat:f.lat, lng:f.lng, tags:{name:f.name}}); });
    if(!/OpenFreeMap/.test(osm.generator||'')) lueckenSchliessen(netz, sperren, kreis);   // diese Ersatzquelle kennt keine Zäune und Mauern
    aufraeumen(netz);
    // Kurze Stichwege ohne Namen, meist zu einer Haustür: Dort beginnt keine Route. Ein Stichweg darf aus mehreren Stücken bestehen.
    for(var runde=0;runde<3;runde++) wege.forEach(function(w){
      if(w.stich || w.name || w.laenge>60 || !(w.fuss || w.highway==='service')) return;
      w.stich=w.enden.some(function(id){ return wegeAnKnoten[id] && wegeAnKnoten[id].every(function(x){ return x===w || x.stich; }); });
    });
    netz.baenke=baenke; netz.spielplaetze=spielplaetze; netz.gipfel=gipfel; netz.querungen=querungen; netz.zaeune=zaeune; netz.flaechen=flaechen; netz.baeume=baeume;
    return netz;
  }
  // Kleine Lücken (UNICORN-518): Ein Weg endet neben dem nächsten, in der Karte ohne gemeinsamen Punkt (Radweg neben Gehweg,
  // Straßenende neben dem Bürgersteig). Zu Fuß ein Schritt, für die Rechnung ein Umweg um den Block. Nicht an Hauszugängen,
  // nicht an Brücken und Tunneln, nicht über Zaun, Hecke, Mauer oder Bach.
  var LUECKE=4;                                // Meter
  function lueckenSchliessen(netz, sperren, kreis){
    var enden=Object.keys(netz.nachbarn).filter(function(id){ var l=netz.nachbarn[id], w=l[0].weg;
      return l.every(function(e){ return e.n===l[0].n; }) && w.highway!=='service' && !w.ebene && (w.name || w.laenge>60) && (!kreis || meter(kreis, netz.knoten[id])<kreis.radius-LUECKE); });
    var von=[], bis=[];                        // Breitengrade je Kante, damit nicht jedes Ende jede Kante nachrechnet
    function grenzen(e){ var a=netz.knoten[e.a].lat, b=netz.knoten[e.b].lat, zu=e.weg.highway==='service' || e.weg.ebene; von.push(zu ? Infinity : Math.min(a,b)); bis.push(Math.max(a,b)); }
    netz.kanten.forEach(grenzen);
    enden.forEach(function(id){
      var p=netz.knoten[id], kx=Math.cos(p.lat*RAD)*111195, ky=111195, rand=LUECKE/ky, best=null;
      for(var i=0;i<von.length;i++){
        if(von[i]-rand>p.lat || bis[i]+rand<p.lat) continue;
        var k=netz.kanten[i], a=netz.knoten[k.a], b=netz.knoten[k.b]; if(String(k.a)===id || String(k.b)===id) continue;
        var ax=(a.lng-p.lng)*kx, ay=(a.lat-p.lat)*ky, dx=(b.lng-a.lng)*kx, dy=(b.lat-a.lat)*ky, l=dx*dx+dy*dy;
        var t=l ? Math.max(0, Math.min(1, -(ax*dx+ay*dy)/l)) : 0, d=Math.sqrt(Math.pow(ax+t*dx,2)+Math.pow(ay+t*dy,2));
        if(d<=LUECKE && (!best || d<best.d)) best={i:i, t:t, d:d};
      }
      if(!best) return;
      var e=netz.kanten[best.i], A=netz.knoten[e.a], B=netz.knoten[e.b], z={lat:A.lat+(B.lat-A.lat)*best.t, lng:A.lng+(B.lng-A.lng)*best.t};
      if(sperren.some(function(s){ for(var i=1;i<s.punkte.length;i++) if(kreuzt(p, z, s.punkte[i-1], s.punkte[i])) return true; return false; })) return;
      var v=best.t<=0 ? e.a : best.t>=1 ? e.b : 'luecke'+id;
      if(v!==e.a && v!==e.b){                  // mitten auf dem Stück: dort teilen, diesmal für immer
        z.id=v; netz.knoten[v]=z; netz.wegeAnKnoten[v]=[e.weg]; netz.kanten[best.i]=null; von[best.i]=Infinity;
        netz.nachbarn[e.a]=netz.nachbarn[e.a].filter(function(x){ return x!==e.hin; }); netz.nachbarn[e.b]=netz.nachbarn[e.b].filter(function(x){ return x!==e.her; });
        verbinden(netz, e.a, v, e.d*best.t, e.weg); verbinden(netz, v, e.b, e.d*(1-best.t), e.weg);
        netz.kanten.slice(-2).forEach(grenzen);
      }
      if(!netz.nachbarn[id].some(function(x){ return x.n===v; })){ verbinden(netz, id, v, Math.max(best.d, .1), netz.nachbarn[id][0].weg); grenzen(netz.kanten[netz.kanten.length-1]); }
    });
    netz.kanten=netz.kanten.filter(Boolean);
  }
  function kreuzt(p, q, a, b){                 // schneiden sich die Strecken p–q und a–b?
    function seite(u, v, w){ return (v.lng-u.lng)*(w.lat-u.lat)-(v.lat-u.lat)*(w.lng-u.lng); }
    return seite(p,q,a)*seite(p,q,b)<=0 && seite(a,b,p)*seite(a,b,q)<=0;
  }
  // Was nirgendwohin führt, stört nur (UNICORN-518): Einfahrten, die an einem Haus enden, und kleine Inseln ohne Anschluss
  // (Wege um einen Sportplatz). Durchgehende Einfahrten bleiben, sie verbinden Straßenende und Fußweg.
  var INSEL=300;                               // Meter: kürzere Inseln fallen weg, die größte zusammenhängende Gegend nie
  function aufraeumen(netz){
    var nb=netz.nachbarn, weg={}, offen=Object.keys(nb);
    while(offen.length){                       // vom Ende her abtragen, bis zur nächsten Abzweigung
      var u=offen.pop(), l=nb[u]; if(!l || !l.length || !l.every(function(e){ return e.weg.einfahrt && e.n===l[0].n; })) continue;
      var v=l[0].n; delete nb[u]; weg[u]=1; nb[v]=nb[v].filter(function(e){ return String(e.n)!==u; });
      if(nb[v].length) offen.push(String(v)); else { delete nb[v]; weg[v]=1; }
    }
    var teile=[], gesehen={};
    Object.keys(nb).forEach(function(s){
      if(gesehen[s]) return;
      var t={ids:[], m:0}, stapel=[s]; gesehen[s]=1;
      while(stapel.length){ var x=stapel.pop(); t.ids.push(x); nb[x].forEach(function(e){ t.m+=meter(netz.knoten[x], netz.knoten[e.n])/2; if(!gesehen[e.n]){ gesehen[e.n]=1; stapel.push(String(e.n)); } }); }
      teile.push(t);
    });
    var gross=Math.max.apply(null, teile.map(function(t){ return t.m; }).concat(0));
    teile.forEach(function(t){ if(t.m<INSEL && t.m<gross) t.ids.forEach(function(x){ delete nb[x]; weg[x]=1; }); });
    if(!Object.keys(weg).length) return;
    netz.kanten=netz.kanten.filter(function(e){ return !weg[e.a] && !weg[e.b]; });
    Object.keys(weg).forEach(function(x){ delete netz.knoten[x]; delete netz.wegeAnKnoten[x]; });
    Object.keys(nb).forEach(function(x){ netz.wegeAnKnoten[x]=netz.wegeAnKnoten[x].filter(function(w){ return !w.einfahrt || nb[x].some(function(e){ return e.weg===w; }); }); });
  }
  function verbinden(netz, a, b, d, weg){
    var e={a:a, b:b, d:d, weg:weg, hin:{n:b,d:d,weg:weg}, her:{n:a,d:d,weg:weg}};
    (netz.nachbarn[a]=netz.nachbarn[a]||[]).push(e.hin); (netz.nachbarn[b]=netz.nachbarn[b]||[]).push(e.her); netz.kanten.push(e);
  }

  // ---------- Die nächste Stelle auf einem Weg (UNICORN-504) ----------
  // Nicht der nächste Kartenpunkt: Eine gerade Straße hat nur an den Ecken Punkte. Wohnt man in der Mitte, war das Ende
  // eines Gartenwegs bei den Nachbarn näher als die nächste Ecke, und die Route lief quer über die Grundstücke.
  // p.haustuer: Start der Route. Die Straße aus der Adresse (p.adresse) gewinnt vor einem Weg hinter dem Haus, Stichwege zählen kaum.
  // dist: nur Wege, die von dort erreichbar sind (aus dijkstra)
  function naechsteStelle(netz, p, max, dist){
    var kx=Math.cos(p.lat*RAD)*111195, ky=111195, best=null, adresse=p.haustuer && p.adresse ? strassenwort(p.adresse) : '';
    netz.kanten.forEach(function(e, i){
      if(!e || (dist && dist[e.a]===undefined && dist[e.b]===undefined)) return;
      var a=netz.knoten[e.a], b=netz.knoten[e.b], ax=(a.lng-p.lng)*kx, ay=(a.lat-p.lat)*ky, dx=(b.lng-a.lng)*kx, dy=(b.lat-a.lat)*ky, l=dx*dx+dy*dy;
      var t=l ? Math.max(0, Math.min(1, -(ax*dx+ay*dy)/l)) : 0, x=ax+t*dx, y=ay+t*dy, d=Math.sqrt(x*x+y*y), wert=d;
      if(d>=max || (best && d-40>=best.wert)) return;
      if(p.haustuer){ if(e.weg.stich || e.weg.hof) wert+=60; if(adresse && e.weg.name && adresse.indexOf(strassenwort(e.weg.name))>=0) wert-=40; }
      if(best && wert>=best.wert) return;
      l=Math.sqrt(l); best={i:i, t:t, d:d, wert:wert, id:t*l<Math.min(5, l/2) ? e.a : (1-t)*l<5 ? e.b : null};   // weniger als 5 m neben einer Ecke: die Ecke nehmen
    });
    return best;
  }
  function strassenwort(s){ return ' '+s.toLowerCase().replace(/stra(ß|ss)e|str\./g, 'str ').replace(/[^a-z0-9äöüß]+/g, ' ').trim()+' '; }
  // Setzt dort einen Wegpunkt ins Netz: Die Kante wird geteilt. ganzMachen() nimmt alle Teilungen zurück.
  function aufWeg(netz, p, max, dist){
    var s=naechsteStelle(netz, p, max, dist); if(!s) return null;
    if(s.id===null){
      var e=netz.kanten[s.i], a=netz.knoten[e.a], b=netz.knoten[e.b], v='weg'+netz.geteilt.length;
      netz.geteilt.push({v:v, e:e, i:s.i, zahl:netz.kanten.length, na:netz.nachbarn[e.a], nb:netz.nachbarn[e.b]});
      netz.nachbarn[e.a]=netz.nachbarn[e.a].filter(function(x){ return x!==e.hin; }); netz.nachbarn[e.b]=netz.nachbarn[e.b].filter(function(x){ return x!==e.her; });
      netz.kanten[s.i]=null; netz.knoten[v]={id:v, lat:a.lat+(b.lat-a.lat)*s.t, lng:a.lng+(b.lng-a.lng)*s.t}; netz.wegeAnKnoten[v]=[e.weg];
      verbinden(netz, e.a, v, e.d*s.t, e.weg); verbinden(netz, v, e.b, e.d*(1-s.t), e.weg);
      if(dist) dist[v]=Math.min((dist[e.a]===undefined ? Infinity : dist[e.a])+e.d*s.t, (dist[e.b]===undefined ? Infinity : dist[e.b])+e.d*(1-s.t));   // auch zwischen zwei Teilungen erreichbar
      s.id=v;
    }
    return {id:s.id, d:s.d};
  }
  function ganzMachen(netz){
    while(netz.geteilt.length){
      var g=netz.geteilt.pop(); delete netz.knoten[g.v]; delete netz.nachbarn[g.v]; delete netz.wegeAnKnoten[g.v];
      netz.nachbarn[g.e.a]=g.na; netz.nachbarn[g.e.b]=g.nb; netz.kanten.length=g.zahl; netz.kanten[g.i]=g.e;
    }
  }

  // Dijkstra mit kleinem Binär-Heap
  function kante(a,b){ a=String(a); b=String(b); return a<b ? a+'|'+b : b+'|'+a; }
  function dijkstra(netz, start, ziel, meiden, faktor){         // meiden: Kanten des Hinwegs, kosten faktor-fach
    var dist={}, vor={}, heap=[[0,start]]; dist[start]=0;
    function hoch(i){ while(i>0){ var p=(i-1)>>1; if(heap[p][0]<=heap[i][0]) break; var t=heap[p]; heap[p]=heap[i]; heap[i]=t; i=p; } }
    function runter(i){ for(;;){ var l=2*i+1, r=l+1, m=i; if(l<heap.length && heap[l][0]<heap[m][0]) m=l; if(r<heap.length && heap[r][0]<heap[m][0]) m=r; if(m===i) break; var t=heap[m]; heap[m]=heap[i]; heap[i]=t; i=m; } }
    while(heap.length){
      var top=heap[0], last=heap.pop(); if(heap.length){ heap[0]=last; runter(0); }
      var d=top[0], u=top[1]; if(d>dist[u]) continue;
      if(ziel!==undefined && u===ziel) break;
      (netz.nachbarn[u]||[]).forEach(function(e){ var nd=d+(meiden && meiden[kante(u,e.n)] ? e.d*faktor : e.d); if(dist[e.n]===undefined || nd<dist[e.n]){ dist[e.n]=nd; vor[e.n]=u; heap.push([nd,e.n]); hoch(heap.length-1); } });
    }
    return {dist:dist, vor:vor};
  }
  function pfad(dj, ziel){ var p=[ziel]; while(dj.vor[p[0]]!==undefined) p.unshift(dj.vor[p[0]]); return p; }

  // echte Gehstrecke (ohne Gewichte) entlang eines Pfads
  function streckeAuf(netz, ids){
    var l=[0];
    for(var i=1;i<ids.length;i++) l.push(l[i-1]+meter(netz.knoten[ids[i-1]], netz.knoten[ids[i]]));
    return l;
  }

  // ---------- Eigenschaften eines Knotens ----------
  function wegeVon(netz, id){ return netz.wegeAnKnoten[id]||[]; }
  function grad(netz, id){ var s={}; (netz.nachbarn[id]||[]).forEach(function(e){ if(!e.weg.hof) s[e.n]=1; }); return Object.keys(s).length; }
  function abstandZuStrecke(p, a, b){        // Abstand Punkt–Strecke in Metern (lokal eben gerechnet)
    var kx=Math.cos(p.lat*RAD)*111320, ky=110540;
    var ax=(a.lng-p.lng)*kx, ay=(a.lat-p.lat)*ky, bx=(b.lng-p.lng)*kx, by=(b.lat-p.lat)*ky;
    var dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy, t=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0;
    var x=ax+t*dx, y=ay+t*dy; return Math.sqrt(x*x+y*y);
  }
  function zaunNah(netz, p){
    var best=null;
    netz.zaeune.forEach(function(z){ for(var i=1;i<z.punkte.length;i++){ var d=abstandZuStrecke(p, z.punkte[i-1], z.punkte[i]); if(d<12 && (!best || d<best.d)) best={d:d, art:z.art}; } });
    return best;
  }
  function baeumeNah(netz, p, r){ var n=0; netz.baeume.forEach(function(b){ if(meter(p,b)<r) n++; }); return n; }
  function flaecheNah(netz, p, r){ var best=null; netz.flaechen.forEach(function(f){ var d=meter(p,f); if(d<r && (!best || d<best.d)) best={d:d, f:f}; }); return best && best.f; }
  // Manche Stationen brauchen Platz zum Werfen, Hüpfen oder Laufen (UNICORN-543). Das steht schon in der Geschichte: „Freie Wiese oder Platz“ (wo)
  // und „… ein Platz mit Raum zum Werfen“ (planer.ort). Ergebnis: wofür, z. B. „zum Werfen“, sonst ''.
  function brauchtPlatz(st){
    var t=st && (st.ort||{}).typ==='weg' ? ((st.planer||{}).ort||'')+' '+(st.wo||'') : '';
    if(!/\bfreie[nrs]? (Wiese|Platz)/i.test(t)) return '';
    return (/\bRaum (zum [A-ZÄÖÜ][a-zäöüß]+)/.exec(t)||[])[1] || 'für alle';
  }
  // Ist hier Platz? Von Parks und Wiesen kennt die Karte nur die Mitte, darum zählen sie nur ganz nah. Kleine Rasenstreifen (grass) und Wald zählen nicht.
  var FREI={park:'Park', meadow:'Wiese', recreation_ground:'Wiese'};
  function freierPlatz(netz, p){
    if(netz.spielplaetze.some(function(x){ return meter(p,x)<40; })) return 'Spielplatz';
    var f=netz.flaechen.filter(function(x){ return FREI[x.art] && meter(p,x)<60; })[0]; return f ? FREI[f.art] : null;
  }
  function querungAm(netz, id){
    if(netz.querungen[id]) return netz.querungen[id];
    var w=wegeVon(netz,id), fuss=w.some(function(x){ return x.fuss; }), str=w.filter(function(x){ return x.strasse; });
    if(fuss && str.length) return 'Stelle, an der der Weg die Straße kreuzt';
    if(str.length>=2 && grad(netz,id)>=3) return 'Straßenecke';
    return null;
  }
  function knick(netz, ids, i){
    if(i<=0 || i>=ids.length-1) return 0;
    var a=netz.knoten[ids[i-1]], b=netz.knoten[ids[i]], c=netz.knoten[ids[i+1]];
    return winkelDiff(peilung(a,b), peilung(b,c));
  }

  // ---------- Namen und Sprechbausteine ----------
  var WEIBLICH=/(straße|strasse|str\.|allee|chaussee|avenue|gasse|promenade|brücke|zeile|wiese|koppel|bahn|aue|heide|treppe|twiete|reihe|höhe|stiege|kehre|trift|mühle|kuhle|siedlung|kolonie|stadt|schanze|weide|halde|landwehr|lohe|marsch|rampe|schleife|flur|terrasse|passage|pforte|kante|seite|leite|trasse|eiche|linde|buche|tanne|birke|kastanie)$/i;
  var SAECHLICH=/(ufer|feld|tal|moor|holz|gehege)$/i;
  // Mehrzahl (UNICORN-553): „an den Wallanlagen“, „zu den Drei Linden“. Nur Endungen auf -n, dann stimmt der Name auch im Dativ.
  var MEHRZAHL=/(anlagen|kolonnaden|arkaden|terrassen|gärten|wiesen|auen|höhen|linden|eichen|buchen|tannen|birken|erlen|pappeln|ulmen|kastanien|weiden|gruben|mühlen|brücken|quellen|treppen|gassen)$/i;
  var GARTEN=/(park|wald|garten|hain|forst|gehölz)$/i;
  // Grundwörter, die „am“ bekommen. Die Liste sagt nur, ob das letzte Wort schon ein Grundwort ist (siehe grundwort).
  var MAENNLICH=/(weg|platz|ring|damm|pfad|steig|stieg|markt|hof|berg|kamp|wall|graben|grund|anger|bogen|winkel|plan|see|teich|bach|deich|busch|brink|redder|gang|steg|stein|turm|born|brunnen|hang|hügel|acker|kanal|hafen|kreisel|tunnel|rain|sand|strand|kai|stich|horst|blick|weiher|dorf|tor|haus|eck)$/i;
  // Namen, die selbst schon einen Ort nennen („Bei der Alten Mühle“), bleiben ganz (UNICORN-531, vorher „Am Bei der Alten Mühle“)
  var EIGENER_ORT=/^(an|am|auf|im|in|zu|zum|zur|beim|bei|hinter|vor|unter|über|neben|zwischen|vorm|hinterm|unterm|ob|oberhalb|unterhalb)\s/i;
  // „Alter Markt“ → „am Alten Markt“, „Lange Reihe“ → „an der Langen Reihe“. Nur echte Eigenschaftswörter: „Hamburger Straße“ bleibt, wie sie ist.
  var EIGENSCHAFT=/^((?:alt|neu|groß|klein|lang|kurz|hoh|breit|schmal|ober|unter|mittler|vorder|hinter|inner|äußer|grün|rot|weiß|schwarz|blau|gelb|grau|braun|bunt|golden|krumm|steil|tief|still|schön|hohl|kalt|warm|trocken|nass|spitz|rund|heilig|dick|dünn|frei|licht|wild|eng|weit|hell|flach|schief|link|recht|letzt|nördlich|südlich|östlich|westlich|erst|zweit|dritt|viert|fünft)(?:er|es|e))\s+(?=\S)/i;
  // Das Grundwort steht vorn, der Rest ist Zusatz (UNICORN-553): „Straße des Friedens“, „Planstraße A“, „Ringstraße Nord“, „Hauptstraße 12“.
  // Vorher zählte nur das Ende des Namens, so hieß es „am Straße des Friedens“.
  var ZUSATZ=/^(\S+)\s+(?:(?:der|des|dem|den|am|an|im|in|zum|zur|vom|von|bei|beim|auf|unter|über|hinter|vor|nach)\s+\S.*|\d+\.?(?:\s+\S+)*|[A-Za-zÄÖÜ]\.?|Nord|Süd|Ost|West|Mitte|Nordost|Nordwest|Südost|Südwest|I{1,3}|IV|V)$/;
  function bekannt(w){ return WEIBLICH.test(w) || SAECHLICH.test(w) || MEHRZAHL.test(w) || GARTEN.test(w) || MAENNLICH.test(w); }
  function grundwort(name){
    var m=ZUSATZ.exec(name); if(m) return m[1];
    var w=name.split(/\s+/);   // „Kolonie Abendruh“: Das letzte Wort ist kein Grundwort, das erste schon
    return w.length>1 && !bekannt(w[w.length-1]) && (WEIBLICH.test(w[0]) || MEHRZAHL.test(w[0])) ? w[0] : name;
  }
  function praeposition(name){
    if(!name) return null;
    if(EIGENER_ORT.test(name)) return {an:name, zu:name};
    var e=EIGENSCHAFT.exec(name), g=grundwort(name);
    if(e){
      var gebeugt=e[1].replace(/(er|es|e)$/i, 'en')+name.slice(e[1].length), weiblich=/e$/i.test(e[1]);
      if(weiblich && MEHRZAHL.test(g)) return {an:'an den '+gebeugt, zu:'zu den '+gebeugt};   // „Hohe Tannen“
      if(!weiblich && /(park|wald|garten|hain|forst)$/i.test(name)) return {an:'im '+gebeugt, zu:'in den '+gebeugt};
      return weiblich ? {an:'an der '+gebeugt, zu:'zur '+gebeugt} : {an:'am '+gebeugt, zu:'zum '+gebeugt};
    }
    if(GARTEN.test(g)) return {an:'im '+name, zu:'in den '+name};
    if(MEHRZAHL.test(g)) return {an:'an den '+name, zu:'zu den '+name};
    if(WEIBLICH.test(g)) return {an:'an der '+name, zu:'zur '+name};
    return {an:'am '+name, zu:'zum '+name};   // Weg, Pfad, Damm, Ring, Platz, Stieg, Kamp, Redder, Ufer, Feld …
  }
  function wegName(netz, id, lieberStrasse){
    var w=wegeVon(netz,id), l=w.filter(function(x){ return x.name && (lieberStrasse ? x.strasse : true); });
    if(!l.length) l=w.filter(function(x){ return x.name; });
    return l.length ? l[0].name : null;
  }

  // ---------- Höhen ----------
  // hoehen(punkte) → Promise<[Meter]>; der Kern fragt nur einmal gebündelt.
  function proben(netz, ids, strecke, abstand){
    var out=[], naechste=0;
    for(var i=0;i<ids.length;i++){ if(strecke[i]>=naechste || i===ids.length-1){ out.push(i); naechste=strecke[i]+abstand; } }
    return out;
  }
  function hoeheBei(probenIdx, probenH, i){        // lineare Zuordnung: Knoten i bekommt die Höhe der nächstgelegenen Probe
    var best=0, bd=Infinity; for(var k=0;k<probenIdx.length;k++){ var d=Math.abs(probenIdx[k]-i); if(d<bd){ bd=d; best=k; } } return probenH[best];
  }

  // ---------- Ziel finden ----------
  function zielKandidaten(netz, dj, start, spec, opt){
    var D=opt.distanz, soll=RICHTUNG[opt.richtung], liste=[];
    function rein(p, art, name, gewicht){
      var n=naechsteStelle(netz, p, 60, dj.dist); if(!n) return;
      var e=netz.kanten[n.i], weg=n.d+Math.min(dj.dist[e.a]+e.d*n.t, dj.dist[e.b]+e.d*(1-n.t)); if(weg<D*0.6 || weg>D*1.45) return;
      var richtungOk=soll===undefined ? 1 : Math.max(0, 1-winkelDiff(peilung(start,p), soll)/75);
      if(soll!==undefined && richtungOk<=0) return;
      var s=gewicht*(1-Math.min(1,Math.abs(weg-D)/D))*(0.4+0.6*richtungOk);
      var baum=baeumeNah(netz,p,25), fl=flaecheNah(netz,p,120);
      if(baum) s*=1+Math.min(0.3,baum*0.05);
      if(fl && /park|wood|forest|playground|recreation/.test(fl.art)) s*=1.2;
      liste.push({punkt:{lat:p.lat,lng:p.lng}, art:art, name:name||null, flaeche:fl, weg:weg, score:s, richtungOk:richtungOk});
    }
    var typ=spec.typ;
    if(typ==='bank'){ netz.baenke.forEach(function(b){ rein(b,'Bank',b.tags.name,1); }); netz.gipfel.forEach(function(g){ rein(g,'Aussichtspunkt',g.tags.name,0.7); }); netz.spielplaetze.forEach(function(s){ rein(s,'Spielplatz',s.tags.name,0.6); }); }
    else if(typ==='spielplatz'){ netz.spielplaetze.forEach(function(s){ rein(s,'Spielplatz',s.tags.name,1); }); netz.baenke.forEach(function(b){ rein(b,'Bank',b.tags.name,0.5); }); }
    if(liste.length<6){                        // Ersatz: irgendein Wegpunkt in passender Entfernung und Richtung
      var ids=Object.keys(dj.dist), schritt=Math.max(1,Math.floor(ids.length/400));
      for(var i=0;i<ids.length;i+=schritt){ var kn=netz.knoten[ids[i]]; rein(kn,'Wegpunkt',null,0.35); }
    }
    liste.sort(function(a,b){ return b.score-a.score; });
    var ausgewaehlt=[];                        // nicht zu dicht beieinander, damit „Neu würfeln“ echte Alternativen bringt
    liste.forEach(function(c){ if(ausgewaehlt.length<10 && ausgewaehlt.every(function(x){ return meter(x.punkt,c.punkt)>60; })) ausgewaehlt.push(c); });
    return ausgewaehlt;
  }

  // ---------- Stationen auf der Route verteilen ----------
  function stationenSetzen(netz, ids, strecke, hoehe, stationen, ziel){
    var L=strecke[strecke.length-1], out=[], letzte=0;
    var zielH=hoehe(ids.length-1);
    stationen.forEach(function(st, si){
      var spec=st.ort||{typ:'weg'}, typ=spec.typ, platz=!!brauchtPlatz(st);
      if(typ==='start'){ out.push({i:0, gefunden:true, hinweis:'Startadresse'}); return; }
      if(spec.ende){ out.push({i:ids.length-1, gefunden:ziel.art!=='Wegpunkt', hinweis:ziel.art+(ziel.name?' „'+ziel.name+'“':''), ziel:true}); return; }
      var rest=stationen.length-1-si;                       // Platz für die folgenden Stationen lassen
      var soll=(spec.anteil!=null?spec.anteil:si/(stationen.length-1))*L;
      var von=Math.max(letzte+35, soll-0.17*L), bis=Math.min(L-35*rest, soll+0.17*L);
      if(bis<von){ von=letzte+20; bis=Math.max(von, L-20*rest); }
      var best=null;
      for(var i=1;i<ids.length-1;i++){
        if(strecke[i]<von || strecke[i]>bis) continue;
        var id=ids[i]; if(wegeVon(netz,id).every(function(w){ return w.hof; })) continue;   // keine Station in einer fremden Einfahrt
        var p=netz.knoten[id], s=1-Math.abs(strecke[i]-soll)/(0.17*L+1)*0.5, treffer=null, frei=null;
        if(typ==='strassenquerung'){ var q=querungAm(netz,id); if(q){ s+=q==='Straßenecke'?1:2; treffer=q; } }
        else if(typ==='zaun'){ var z=zaunNah(netz,p); if(z){ s+=2-z.d/12; treffer={fence:'Zaun',hedge:'Hecke',wall:'Mauer'}[z.art]||'Zaun'; } }
        else if(typ==='kreuzung'){ var g=grad(netz,id); if(g>=3){ var nurFuss=wegeVon(netz,id).every(function(w){ return w.fuss; }); s+=1.5+(g>=4?0.5:0)+(nurFuss?0.5:0); treffer=g>=4?'Kreuzung':'Abzweigung'; } }
        else if(typ==='huegel_unten'){ var anstieg=zielH-hoehe(i); if(anstieg>=3){ s+=Math.min(2.5, anstieg/4); treffer='Hügelfuß, '+Math.round(anstieg)+' m Anstieg bis zum Ziel'; } }
        else if(typ==='spielplatz'){ var sp=null; netz.spielplaetze.forEach(function(x){ if(meter(p,x)<40) sp=x; }); if(sp){ s+=2; treffer='Spielplatz'; } }
        else { var kw=knick(netz,ids,i); if(kw>35){ s+=0.6; treffer='Ecke'; } if(platz && (frei=freierPlatz(netz,p))){ s+=2; treffer=frei; } }
        if(!best || s>best.s) best={i:i, s:s, treffer:treffer, frei:frei};
      }
      if(!best){ var mitte=0; for(var j=1;j<ids.length-1;j++) if(strecke[j]>letzte+10){ mitte=j; break; } best={i:mitte||Math.max(1,ids.length-2), treffer:null}; }
      letzte=strecke[best.i];
      out.push({i:best.i, gefunden:!!best.treffer || typ==='weg', platz:best.frei||undefined, hinweis:best.treffer || (typ==='weg'?'Wegpunkt':'nicht gefunden, normaler Wegpunkt')});
    });
    return out;
  }

  function stationsName(netz, ids, s, st, ziel){
    var id=ids[s.i], p=netz.knoten[id], typ=(st.ort||{}).typ;
    if(typ==='start') return {name:'Haustür', strasse:wegName(netz,id)};
    if(s.ziel){
      var fl=ziel.flaeche;
      var ort=(fl && fl.name) || wegName(netz,id);
      return {name:(ziel.art==='Wegpunkt'?'Letzte Station':ziel.art)+(ort?' '+(praeposition(ort)||{an:'bei '+ort}).an:''), strasse:ort};
    }
    var strasse=typ==='strassenquerung' ? wegName(netz,id,true) : wegName(netz,id);
    var basis=s.gefunden ? ({strassenquerung:'Übergang', zaun:'Zaun', kreuzung:'Kreuzung', huegel_unten:'Hügel', weg:'Ecke', spielplatz:'Spielplatz'}[typ]||st.name) : 'Wegpunkt';
    return {name:basis+(strasse?' '+(praeposition(strasse)||{an:strasse}).an:''), strasse:strasse};
  }

  function schwerpunkt(netz, hin, rueck){         // Mitte aller Wegpunkte von Hin- und Rückweg
    var a=0, b=0, n=0;
    [hin, rueck||[]].forEach(function(ids){ ids.forEach(function(id){ var k=netz.knoten[id]; a+=k.lat; b+=k.lng; n++; }); });
    return {lat:a/n, lng:b/n};
  }

  // ---------- alles zusammen ----------
  // opt: {start:{lat,lng}, adresse:Text (die Straße darin zählt für den Start), richtung:'N'…|'egal', distanz:m, stationen:[…aus tour.json], radius:m der Kartenabfrage, hoehen:function(punkte)->Promise, versuch:n}
  function planen(osm, opt){
    var netz=netzBauen(osm, opt.radius ? {lat:opt.start.lat, lng:opt.start.lng, radius:opt.radius} : null);
    var s=aufWeg(netz, {lat:opt.start.lat, lng:opt.start.lng, haustuer:true, adresse:opt.adresse}, 250);
    if(!s) return Promise.reject(new Error('Rund um die Adresse gibt es in OpenStreetMap keine Wege.'));
    var dj=dijkstra(netz, s.id);
    var zielSpec=(opt.stationen[opt.stationen.length-1].ort)||{typ:'bank'};
    var zielOpt={distanz:opt.rundkurs ? opt.distanz*0.5 : opt.distanz, richtung:opt.richtung};   // Rundkurs: Regler gilt für die ganze Runde
    var kand=zielKandidaten(netz, dj, opt.start, zielSpec, zielOpt);
    var soll=RICHTUNG[opt.richtung];
    if(!kand.length) return Promise.reject(new Error('In dieser Richtung und Entfernung gibt es keine passenden Wege. Andere Richtung oder Strecke versuchen.'));
    kand.forEach(function(z){ z.knoten=aufWeg(netz, z.punkt, 60, dj.dist).id; });   // Route bis zur Bank, nicht nur bis zur nächsten Ecke
    dj=dijkstra(netz, s.id);
    // jede Kandidaten-Route bewerten: wie viele Stationen finden ihren Ort?
    var routen=kand.map(function(z){ var ids=pfad(dj, z.knoten); return {ziel:z, ids:ids, strecke:streckeAuf(netz, ids)}; })
      .filter(function(r){ return r.ids.length>=opt.stationen.length; });
    if(!routen.length) return Promise.reject(new Error('Die Wege sind zu kurz für alle Stationen. Längere Strecke wählen.'));
    // Höhen: Proben aller Routen und der Ziele in einem Rutsch
    var alleProben=[], index=[];
    routen.forEach(function(r){ r.proben=proben(netz, r.ids, r.strecke, Math.max(15, r.strecke[r.strecke.length-1]/40)); index.push(alleProben.length); r.proben.forEach(function(i){ alleProben.push(netz.knoten[r.ids[i]]); }); });
    var hoehenHolen=opt.hoehen ? opt.hoehen(alleProben)['catch'](function(){ return null; }) : Promise.resolve(null);
    return hoehenHolen.then(function(H){
      routen.forEach(function(r, ri){
        var ph=H ? H.slice(index[ri], index[ri]+r.proben.length) : r.proben.map(function(){ return 0; });
        r.hoehe=function(i){ return hoeheBei(r.proben, ph, i); };
        r.hoehenProfil=r.proben.map(function(i,k){ return {m:r.strecke[i], h:ph[k]}; });
        r.st=stationenSetzen(netz, r.ids, r.strecke, r.hoehe, opt.stationen, r.ziel);
        var treffer=r.st.filter(function(x){ return x.gefunden; }).length;
        var hoch=zielSpec.oben && H ? Math.max(0, r.hoehe(r.ids.length-1)-r.hoehe(0)) : 0;
        r.wert=treffer*10 + r.ziel.score*8 + Math.min(6, hoch/2);
        r.rueck=rueckweg(netz, r.ids, opt.rundkurs);
        if(opt.rundkurs && r.rueck){
          var runde=r.strecke[r.strecke.length-1]+r.rueck.laenge;
          r.wert+=(1-r.rueck.gleich)*15 - Math.min(10, Math.abs(runde-opt.distanz)/opt.distanz*10);
        }
        if(soll!==undefined){                    // gewählte Richtung zählt mehr als ein einzelner passender Ort (UNICORN-37)
          r.wert+=r.ziel.richtungOk*24;          // Ziel mitten in der Richtung schlägt ein Ziel am Rand
          var mitte=schwerpunkt(netz, r.ids, r.rueck && r.rueck.ids);
          if(meter(opt.start, mitte)>10){ var ab=winkelDiff(peilung(opt.start, mitte), soll); r.wert-=ab>90 ? 12 : ab/90*6; }   // Strecke, die überwiegend woanders verläuft, fällt zurück
        }
      });
      routen.sort(function(a,b){ return b.wert-a.wert; });
      var r=routen[(opt.versuch||0)%routen.length];
      var stationen=r.st.map(function(s, si){
        var st=opt.stationen[si], p=netz.knoten[r.ids[s.i]], nm=stationsName(netz, r.ids, s, st, r.ziel);
        var pr=s.gefunden && st.ort && st.ort.typ!=='start' ? praeposition(nm.strasse) : null;   // Ortsansage nur, wenn der Ort wirklich zur Geschichte passt
        var punkt=s.ziel ? r.ziel.punkt : {lat:p.lat, lng:p.lng};
        return {lat:+punkt.lat.toFixed(6), lng:+punkt.lng.toFixed(6), name:nm.name, an:pr&&pr.an, zu:pr&&pr.zu,
                typ:(st.ort||{}).typ, gefunden:s.gefunden, platz:s.platz, hinweis:s.hinweis, nachMeter:Math.round(r.strecke[s.i]), hoehe:H?Math.round(r.hoehe(s.i)):null};
      });
      stationen[0].lat=+opt.start.lat.toFixed(6); stationen[0].lng=+opt.start.lng.toFixed(6);
      return {
        stationen:stationen,
        route:r.ids.map(function(id){ var k=netz.knoten[id]; return [+k.lat.toFixed(6), +k.lng.toFixed(6)]; }),
        strecke:Math.round(r.strecke[r.strecke.length-1]),
        hoehenProfil:H ? r.hoehenProfil : null,
        heimweg:r.rueck ? r.rueck.laenge : null, heimRoute:r.rueck ? r.rueck.route : null, heimGleich:r.rueck ? Math.round(r.rueck.gleich*100) : null,
        netz:netz,
        varianten:routen.length,
        versuch:(opt.versuch||0)%routen.length
      };
    });
  }



  // ---------- Rückweg ----------
  // Nach der letzten Station sind alle müde: Es geht direkt nach Hause (UNICORN-518). Beim Rundkurs darf es ein anderer Weg sein als hin,
  // wenn er sich lohnt: Ein zum zweiten Mal gelaufener Meter zählt wie zweieinhalb, und der Rückweg wird höchstens um die Hälfte
  // (plus 50 m) länger als der kürzeste. Vorher zählte er wie sechs, ohne Grenze: Das gab Heimwege von über einem Kilometer.
  var DOPPELT=1.5, UMWEG=1.5, UMWEG_M=50;
  function rueckweg(netz, hinIds, rundkurs){
    var von=hinIds[hinIds.length-1], zu=hinIds[0], hin={};
    for(var i=1;i<hinIds.length;i++) hin[kante(hinIds[i-1],hinIds[i])]=1;
    function weg(faktor){
      var dj=dijkstra(netz, von, zu, hin, faktor); if(dj.dist[zu]===undefined) return null;
      var ids=pfad(dj, zu), l=streckeAuf(netz, ids), doppelt=0;
      for(var j=1;j<ids.length;j++) if(hin[kante(ids[j-1],ids[j])]) doppelt+=l[j]-l[j-1];
      return {ids:ids, m:l[l.length-1], doppelt:doppelt};
    }
    var kurz=weg(1), best=kurz; if(!kurz) return null;
    if(rundkurs && kurz.doppelt){
      var anders=weg(1+DOPPELT);
      if(anders.m<=kurz.m*UMWEG+UMWEG_M && anders.m+DOPPELT*anders.doppelt<kurz.m+DOPPELT*kurz.doppelt) best=anders;
    }
    return {ids:best.ids, laenge:Math.round(best.m), gleich:best.m?best.doppelt/best.m:0,
            route:best.ids.map(function(id){ var x=netz.knoten[id]; return [+x.lat.toFixed(6), +x.lng.toFixed(6)]; })};
  }
  // ---------- Route durch feste Punkte (für das Verschieben von Hand) ----------
  // punkte: [{lat,lng}] in Reihenfolge, der Start mit haustuer:true und adresse. Jeder Punkt wird auf den nächsten Weg gezogen,
  // zwischen zwei Punkten nimmt die Route den kürzesten Fußweg.
  // Die ids gelten bis zum nächsten Aufruf.
  function routeDurch(netz, punkte){
    ganzMachen(netz);
    var snap=punkte.map(function(p){ return aufWeg(netz, p, 400); });
    if(snap.some(function(x){ return !x; })) return null;
    var ids=[snap[0].id], nach=[0];
    for(var i=1;i<snap.length;i++){
      if(snap[i].id===snap[i-1].id){ nach.push(nach[i-1]); continue; }
      var dj=dijkstra(netz, snap[i-1].id, snap[i].id);
      if(dj.dist[snap[i].id]===undefined) return null;
      var teil=pfad(dj, snap[i].id), l=streckeAuf(netz, teil);
      nach.push(nach[i-1]+l[l.length-1]);
      ids=ids.concat(teil.slice(1));
    }
    return {ids:ids, route:ids.map(function(id){ var k=netz.knoten[id]; return [+k.lat.toFixed(6), +k.lng.toFixed(6)]; }),
            strecke:Math.round(nach[nach.length-1]), nach:nach.map(Math.round),
            knoten:snap.map(function(x){ var k=netz.knoten[x.id]; return {id:x.id, lat:+k.lat.toFixed(6), lng:+k.lng.toFixed(6), abstand:Math.round(x.d)}; })};
  }
  function wegLaenge(netz, a, b){             // kürzester Fußweg zwischen zwei Punkten in Metern (z. B. Heimweg)
    var r=routeDurch(netz, [a,b]); return r ? r.strecke : null;
  }
  function ortAm(netz, id){                    // Straßenname und Sprechbausteine für einen Wegknoten
    var name=wegName(netz, id), pr=praeposition(name);
    return {strasse:name, an:pr&&pr.an, zu:pr&&pr.zu};
  }
  // Dauer: feste Zeit an den Stationen plus Gehzeit im Kindertempo
  function dauer(tour, meter){
    var d=tour.dauer||{}, st=d.stationenMinuten!=null?d.stationenMinuten:35, v=d.meterProMinute||35;
    var gehen=Math.round(meter/v); return {gesamt:st+gehen, gehen:gehen, stationen:st};
  }

  var api={rueckweg:rueckweg, routeDurch:routeDurch, wegLaenge:wegLaenge, ortAm:ortAm, dauer:dauer, brauchtPlatz:brauchtPlatz, planen:planen, overpassAbfrage:overpassAbfrage, netzBauen:netzBauen, praeposition:praeposition, meter:meter, peilung:peilung, RICHTUNG:RICHTUNG};
  if(typeof module!=='undefined' && module.exports) module.exports=api; else root.PlanerKern=api;
})(this);
