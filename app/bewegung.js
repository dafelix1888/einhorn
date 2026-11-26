// Bewegung (UNICORN-174): ein Wechsel, eine Bedeutung. Dauern und Kurven stehen in basis.css.
//   Bewegung.wechsel(aendern, art[, {ganz:true}]) → Promise (mit dem Rückgabewert von aendern)
//   art: 'vor' (Schritt weiter, von rechts), 'zurueck' (von links), 'hinein' (Übersicht → Detail, einblenden mit Anheben),
//        'heraus' (Detail → Übersicht), 'blenden' (nur einblenden, 120 ms). Unbekannt = 'blenden'.
// Standard: aendern() läuft sofort (gleich nach dem Aufruf stimmt die Seite, auch für Tests), danach bekommt der neue
// Bereich kurz die Klasse .bewegung-<art>. Neuer Bereich = was aendern() zurückgibt (Element), sonst <main>, sonst <body>.
// Kopf und Fortschritt außerhalb des Bereichs stehen dabei still; während der Bewegung nimmt der Bereich keine Tipps an.
// Mit {ganz:true} bewegt sich die ganze Ansicht per View Transition (<html data-bewegung="art">, Animation in basis.css).
// Achtung: aendern() läuft dann erst einen Augenblick später (nach dem Bild vom alten Stand); auf das Promise warten.
// „Weniger Bewegung“ (prefers-reduced-motion): immer nur Überblenden, höchstens 120 ms.
// Seitenwechsel: basis.css blendet zwischen Seiten über (@view-transition). Diese Datei steht deshalb auf jeder Seite mit
// basis.css (auch /wichtel/, UNICORN-226)
// basis.css und lässt den Übergang aus, wenn das Ziel basis.css nicht lädt (Spiel, Landingpages, Dateien), sonst bricht
// die neue Seite ihn mit einem Fehler ab.
(function(){
  'use strict';
  if(window.Bewegung) return;   // doppelt eingebunden: nichts doppelt anmelden
  var ARTEN={vor:1, zurueck:1, hinein:1, heraus:1, blenden:1}, lauf=0;

  var OHNE_BASIS=/\/(spiel|landing)\.html$/;
  var WICHTEL_SEITE=/^\/wichtel\/(index\.html)?$/;   // Wichtel-Landingpage lädt basis.css (MAR-96, UNICORN-226)
  function mitBasis(u){
    try{ var x=new URL(u, location.href); return x.origin===location.origin && (/\/app\/([a-z0-9-]+\.html)?$/.test(x.pathname) || WICHTEL_SEITE.test(x.pathname)) && !OHNE_BASIS.test(x.pathname); }
    catch(e){ return false; }
  }
  window.addEventListener('pageswap', function(e){
    var vt=e.viewTransition; if(!vt) return;
    if(vt.ready && vt.ready['catch']) vt.ready['catch'](function(){});
    if(vt.finished && vt.finished['catch']) vt.finished['catch'](function(){});
    var ziel=e.activation && e.activation.entry && e.activation.entry.url;
    if(!ziel || !mitBasis(ziel)) vt.skipTransition();
  });

  function weniger(){ try{ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }

  // Dauer in ms aus basis.css (Fallback: feste Werte), für das Aufräumen ohne animationend
  function dauer(art){
    var name=art==='blenden' ? '--dauer-kurz' : '--dauer-mittel', fest=art==='blenden' ? 120 : 240;
    try{
      var v=getComputedStyle(document.documentElement).getPropertyValue(name).trim(), m=/^([\d.]+)(ms|s)$/.exec(v);
      if(m) return parseFloat(m[1])*(m[2]==='s'?1000:1);
    }catch(e){}
    return fest;
  }

  function ziel(r){
    if(r && r.nodeType===1) return r;
    return document.querySelector('main') || document.body;
  }

  // Standard und Ersatz ohne View Transitions: sofort ändern, dann eine kurze CSS-Animation am neuen Bereich
  function klasse(aendern, art){
    return new Promise(function(fertig, fehler){
      var r;
      try{ r=aendern(); }catch(e){ fehler(e); return; }
      Promise.resolve(r).then(function(wert){
        var el=ziel(wert), k='bewegung-'+art;
        if(el && el.classList){
          Object.keys(ARTEN).forEach(function(a){ el.classList.remove('bewegung-'+a); });
          void el.offsetWidth;                       // Animation neu starten
          el.classList.add(k);
          setTimeout(function(){ el.classList.remove(k); }, dauer(art)+60);
        }
        fertig(wert);
      }, fehler);
    });
  }

  function wechsel(aendern, art, opt){
    if(typeof aendern!=='function') aendern=function(){};
    art=ARTEN[art] ? art : 'blenden';
    if(weniger()) art='blenden';
    var html=document.documentElement;
    if(!(opt && opt.ganz) || typeof document.startViewTransition!=='function' || document.hidden) return klasse(aendern, art);
    var ergebnis, vt, meins=++lauf;
    html.setAttribute('data-bewegung', art);
    try{
      vt=document.startViewTransition(function(){ ergebnis=aendern(); return ergebnis; });
    }catch(e){
      html.removeAttribute('data-bewegung');
      return klasse(aendern, art);
    }
    var still=function(){};   // übersprungen oder Fehler in aendern(): kein unbehandelter Fehler, das Promise unten meldet ihn
    if(vt.ready && vt.ready['catch']) vt.ready['catch'](still);
    if(vt.finished && vt.finished['catch']) vt.finished['catch'](still);
    function aufraeumen(){ if(meins===lauf) html.removeAttribute('data-bewegung'); }   // ein neuerer Wechsel behält seine Art
    return vt.updateCallbackDone.then(function(){
      return vt.finished['catch'](still);
    }).then(function(){ aufraeumen(); return ergebnis; }, function(e){ aufraeumen(); throw e; });
  }

  // Eintauchen und Heimkehren (UNICORN-187): Wechsel zwischen Übersicht und Abenteuer dauern 500 ms (--dauer-seite) und
  // blenden die Farbwelten ineinander (<html data-bewegung="eintauchen"> auf der neuen Seite). Das Bild wandert mit, wenn es
  // auf beiden Seiten zu sehen ist: alte Seite = Bild im angetippten Link der Übersicht bzw. erstes sichtbares
  // [data-eintauchen] im Abenteuer; neue Seite = erstes sichtbares [data-eintauchen] bzw. in der Übersicht das Bild der
  // Kachel [data-welt] des Abenteuers, aus dem man kommt. Fehlt eins, bleibt es beim Überblenden. Nie zwei Namen zugleich.
  var NAME='abenteuer-bild', benannt=null, angetippt=null;
  try{ document.addEventListener('click', function(e){ angetippt=(e.target && e.target.closest && e.target.closest('a[href]'))||null; }, true); }catch(e){}
  function uebersicht(u){ try{ var x=new URL(u, location.href); return x.origin===location.origin && /\/app\/(index\.html)?$/.test(x.pathname); }catch(e){ return false; } }
  function welt(u){
    try{ var x=new URL(u, location.href); if(/\/wichtel[a-z-]*\.html$/.test(x.pathname) || WICHTEL_SEITE.test(x.pathname)) return 'wichtel'; return (x.searchParams.get('thema')||'').replace(/[^a-z0-9-]/gi,'')||''; }
    catch(e){ return ''; }
  }
  function sichtbar(el){
    try{
      if(!el || !el.isConnected || el.closest('[hidden]')) return false;
      var r=el.getBoundingClientRect();
      return r.width>0 && r.height>0 && r.bottom>0 && r.right>0 && r.top<innerHeight && r.left<innerWidth;
    }catch(e){ return false; }
  }
  function erstes(l){ for(var i=0;i<l.length;i++) if(sichtbar(l[i])) return l[i]; return null; }
  function benennen(el){
    if(benannt && benannt!==el) benannt.style.viewTransitionName='';
    benannt=el||null;
    if(el) el.style.viewTransitionName=NAME;
  }
  function abenteuerSeite(u){ return mitBasis(u) && !uebersicht(u); }
  // Alte Seite: Bild für den Wechsel benennen
  window.addEventListener('pageswap', function(e){
    var vt=e.viewTransition, ziel=e.activation && e.activation.entry && e.activation.entry.url;
    if(!vt || !ziel || !mitBasis(ziel)) return;
    var el=null;
    if(uebersicht(location.href) && abenteuerSeite(ziel)){
      var a=angetippt && angetippt.isConnected ? angetippt : null;
      if(a) el=erstes(a.querySelectorAll('img,video')) || (a.closest('[data-welt]') ? erstes(a.closest('[data-welt]').querySelectorAll('img,video')) : null);
    } else if(abenteuerSeite(location.href) && uebersicht(ziel)){
      el=erstes(document.querySelectorAll('[data-eintauchen]'));
    }
    benennen(el);
  });
  // Neue Seite (auch aus dem Zurück-Speicher): Gegenstück benennen und 500 ms Überblenden anmelden
  window.addEventListener('pagereveal', function(e){
    var html=document.documentElement;
    benennen(null);
    if(html.getAttribute('data-bewegung')==='eintauchen') html.removeAttribute('data-bewegung');
    var vt=e.viewTransition, von='';
    try{ von=window.navigation && navigation.activation && navigation.activation.from ? navigation.activation.from.url : ''; }catch(x){}
    if(!vt || !von) return;
    var el=null, hin=uebersicht(von) && abenteuerSeite(location.href), heim=abenteuerSeite(von) && uebersicht(location.href);
    if(!hin && !heim) return;
    if(hin) el=erstes(document.querySelectorAll('[data-eintauchen]'));
    else { var w=welt(von); if(w) el=erstes(document.querySelectorAll('[data-welt="'+w+'"] img, img[data-welt="'+w+'"]')); }
    benennen(el);
    html.setAttribute('data-bewegung','eintauchen');
    var fertig=function(){ benennen(null); if(html.getAttribute('data-bewegung')==='eintauchen') html.removeAttribute('data-bewegung'); };
    if(vt.finished && vt.finished.then) vt.finished.then(fertig, fertig); else fertig();
  });

  window.Bewegung={ wechsel:wechsel, arten:Object.keys(ARTEN), weniger:weniger, mitBasis:mitBasis, uebersicht:uebersicht };
})();
