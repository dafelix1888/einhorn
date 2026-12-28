// Aussehen der Eltern-Seiten (UNICORN-491): „Frühling“ (hell, Standard) oder „Dunkelmodus“ (die Farben bis zum 28.12.2026).
// Setzt <html data-modus="dunkel">, bevor die Seite gemalt wird. Die Wahl liegt nur auf dem Gerät (localStorage „sj.modus“ = 'dunkel').
// Farbwerte stehen nur in basis.css. Im Kopf einbinden, direkt vor basis.css: <script src="modus.js"></script>.
// Nicht auf der Startseite (immer Frühling), bei Wichtel (Winternacht) und auf der Bühne der Kinder (spiel.html).
(function(){
  'use strict';
  var html=document.documentElement, FELD='sj.modus';
  function lesen(){ try{ return localStorage.getItem(FELD)==='dunkel' ? 'dunkel' : 'fruehling'; }catch(e){ return 'fruehling'; } }
  function leiste(){                           // Farbe der Browser-Leiste = Kopfzeile, sonst Grund der Seite
    try{
      var s=getComputedStyle(html), f=(s.getPropertyValue('--kopf-grund')||s.getPropertyValue('--bg')||'').trim(), m=document.querySelector('meta[name="theme-color"]');
      if(m && /^#[0-9a-f]{3,8}$/i.test(f)) m.setAttribute('content', f);
    }catch(e){}
  }
  function anwenden(){ if(lesen()==='dunkel') html.setAttribute('data-modus','dunkel'); else html.removeAttribute('data-modus'); }
  function setzen(m){ try{ if(m==='dunkel') localStorage.setItem(FELD,'dunkel'); else localStorage.removeItem(FELD); }catch(e){} anwenden(); if(m==='dunkel') html.setAttribute('data-modus','dunkel'); leiste(); return lesen(); }
  anwenden();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', leiste); else leiste();
  window.addEventListener('pageshow', function(ev){ if(ev.persisted){ anwenden(); leiste(); } });                       // Seite aus dem Zurück-Speicher
  window.addEventListener('storage', function(ev){ if(!ev.key || ev.key===FELD){ anwenden(); leiste(); } });             // in einem anderen Tab umgeschaltet
  window.Modus={ lesen:lesen, setzen:setzen, leiste:leiste };
})();
