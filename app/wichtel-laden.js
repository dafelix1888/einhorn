// Wichtel Bommi (UNICORN-145): alle Dateien der gewählten Geschichten einmal aufs Gerät laden, danach läuft alles ohne Internet.
// Lade-Liste: WichtelLaden.liste(nrs, WichtelKern, dateien). Größe und Stand je Bild, Ton, Video und PDF stehen in
// themen/wichtel/dateien.json (neu erzeugen nach jedem neuen oder getauschten Bild/Ton/Video: node stimmen/wichtel-dateien.cjs).
// Speicher: Cache „wichtel-dateien“ (bleibt bei neuer Service-Worker-Version). Jede Datei trägt ihren Stand im Kopf
// x-wichtel-stand; beim nächsten Mal wird nur geladen, was fehlt oder einen anderen Stand hat. Der Service Worker (sw.js)
// liefert daraus, auch Videos in Teilen (Safari fragt Videos stückweise an).
(function(wurzel){
  'use strict';
  var SPEICHER='wichtel-dateien', DATEIEN='themen/wichtel/dateien.json', MERKER='sj.wichtel.geladen';
  // Seiten und Daten, ohne die nichts läuft. Klein, werden bei jedem Laden frisch geholt.
  var SEITEN=['wichtel.html','wichtel-kind.html','basis.css','bewegung.js','zustand.js','weitermachen.js','fehler.js','kopf.js','wichtel-kern.js','partner.js','wichtel-konto.js','wichtel-messung.js','wichtel-laden.js','ohne-netz.js','zum-drucken.js','konto.js','recht.js',
    'buch.js','buch.css','kino.js','wichtel.webmanifest','symbol/wichtel-180.png','symbol/wichtel-192.png','themen/wichtel/geschichten.json','themen/wichtel/material.json'];   // buch.js/.css: Bildergeschichte als Buch (UNICORN-180)
  // Feste Dateien für alle: Ersatzbild und Druckvorlagen (alle Geschichten in einem PDF).
  var FEST=['themen/wichtel/einstieg.jpg','themen/wichtel/druckvorlagen.pdf'];

  function liste(nrs, WK, dateien){
    var d=(dateien && dateien.dateien)||{}, l=[], da={};
    function dazu(u, seite){ if(da[u]) return; da[u]=true; var x=d[u]; l.push({ u:u, b:x?x[0]:0, h:x?x[1]:null, seite:!!seite }); }
    SEITEN.forEach(function(u){ dazu(u, true); });
    FEST.forEach(function(u){ dazu(u); });
    (nrs||[]).map(Number).sort(function(a,b){ return a-b; }).forEach(function(nr){
      var m=WK.medien(nr); dazu(m.video); m.bilder.forEach(function(b){ dazu(b.bild); dazu(b.ton); });
      if(m.aufbau && (!dateien || d[m.aufbau])) dazu(m.aufbau);   // Aufbau-Bild (UNICORN-219) nur, wenn es schon da ist (sonst bricht das Laden ab)
    });
    return l;
  }
  function summe(l){ return l.reduce(function(s,x){ return s+(x.b||0); }, 0); }
  function mb(b){ return Math.max(1, Math.round(b/1e6))+' MB'; }

  var geht = typeof window!=='undefined' && !!window.caches && 'serviceWorker' in navigator && !!window.isSecureContext;
  function mobil(){ var c=typeof navigator!=='undefined' && navigator.connection; return !!(c && (c.type==='cellular' || c.saveData)); }
  function geladen(){ try{ return !!localStorage.getItem(MERKER); }catch(e){ return false; } }
  function anmelden(){ if(!geht) return Promise.resolve(null); try{ return navigator.serviceWorker.register('sw.js'); }catch(e){ return Promise.resolve(null); } }
  function bereit(){   // Service Worker aktiv, sonst greift er beim nächsten Öffnen ohne Netz nicht. Höchstens 8 s warten.
    if(!geht) return Promise.resolve(false);
    return Promise.race([navigator.serviceWorker.ready.then(function(){ return true; }), new Promise(function(ok){ setTimeout(function(){ ok(false); }, 8000); })]);
  }
  function holeDateien(){ return fetch(DATEIEN, {cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error('dateien.json: '+r.status); return r.json(); }); }

  // Was fehlt auf diesem Gerät? {liste, fehlen, gesamt, offen (Bytes), fertig}
  function pruefen(nrs, WK){
    return holeDateien().then(function(d){
      var l=liste(nrs, WK, d);
      return caches.open(SPEICHER).then(function(c){
        return Promise.all(l.map(function(x){ return c.match(x.u).then(function(r){ return !r || (x.h && r.headers.get('x-wichtel-stand')!==x.h); }); }));
      }).then(function(fehlt){
        var f=l.filter(function(x,i){ return fehlt[i]; }), medien=f.filter(function(x){ return !x.seite; });
        return { liste:l, fehlen:f, gesamt:summe(l), offen:summe(f), fertig:!medien.length && (!f.length || geladen()) };
      });
    });
  }

  // Lädt alles, was fehlt (Seiten immer), eins nach dem anderen. melde({fertig, von, bytes, bytesVon}). Räumt abgewählte Geschichten weg.
  function laden(nrs, WK, melde){
    melde=melde||function(){};
    try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
    var reg=anmelden();
    return pruefen(nrs, WK).then(function(st){
      var todo=st.liste.filter(function(x){ return x.seite || st.fehlen.indexOf(x)>=0; });
      var von=todo.length, bytesVon=summe(todo), n=0, bytes=0;
      return caches.open(SPEICHER).then(function(c){
        function eins(x, nochmal){
          return fetch(x.u, {cache:'reload'}).then(function(r){
            if(!r.ok) throw new Error(x.u+': '+r.status);
            return r.blob().then(function(b){
              var k={'Content-Type': r.headers.get('Content-Type')||'application/octet-stream', 'Content-Length': String(b.size)};
              if(x.h) k['x-wichtel-stand']=x.h;
              return c.put(x.u, new Response(b, {status:200, headers:k}));
            });
          })['catch'](function(e){ if(nochmal) return eins(x, false); throw e; });
        }
        melde({fertig:0, von:von, bytes:0, bytesVon:bytesVon});
        return todo.reduce(function(p, x){
          return p.then(function(){ return eins(x, true); }).then(function(){ n++; bytes+=x.b||0; melde({fertig:n, von:von, bytes:bytes, bytesVon:bytesVon}); });
        }, Promise.resolve()).then(function(){
          var behalten={}; st.liste.forEach(function(x){ behalten[new URL(x.u, location.href).href]=true; });
          return c.keys().then(function(ks){ return Promise.all(ks.filter(function(q){ return !behalten[q.url]; }).map(function(q){ return c['delete'](q); })); });
        });
      }).then(function(){
        try{ localStorage.setItem(MERKER, new Date().toISOString()); }catch(e){}
        return reg.then(bereit);
      });
    });
  }

  if(geht && geladen()) anmelden();   // schon geladen: Service Worker auf Stand halten
  var WL={ liste:liste, summe:summe, mb:mb, geht:geht, mobil:mobil, geladen:geladen, pruefen:pruefen, laden:laden, SPEICHER:SPEICHER, SEITEN:SEITEN, FEST:FEST };
  if(typeof module!=='undefined' && module.exports) module.exports=WL; else wurzel.WichtelLaden=WL;
})(this);
