// Aussehen der Eltern-Seiten (UNICORN-491): „Frühling“ (hell, Standard), „Dunkelmodus“ (die Farben bis zum 28.12.2026) oder „Wie euer Gerät“
// (UNICORN-520): hell oder dunkel, wie es am Gerät eingestellt ist, und es wechselt mit, auch bei offener Seite.
// Setzt <html data-modus="dunkel">, bevor die Seite gemalt wird. Die Wahl liegt nur auf dem Gerät (localStorage „sj.modus“ = 'dunkel' oder 'geraet').
// Farbwerte stehen nur in basis.css. Im Kopf einbinden, direkt vor basis.css: <script src="modus.js"></script>.
// Nicht auf der Startseite (immer Frühling), bei Wichtel (Winternacht) und auf der Bühne der Kinder (spiel.html).
(function(){
  'use strict';
  var html=document.documentElement, FELD='sj.modus', WAHL={dunkel:1, geraet:1}, nacht=null;
  try{ nacht=window.matchMedia('(prefers-color-scheme: dark)'); }catch(e){}
  function lesen(){ try{ var w=localStorage.getItem(FELD); return WAHL[w] ? w : 'fruehling'; }catch(e){ return 'fruehling'; } }
  function dunkel(w){ return w==='dunkel' || (w==='geraet' && !!(nacht && nacht.matches)); }
  function leiste(){                           // Farbe der Browser-Leiste = Kopfzeile, sonst Grund der Seite
    try{
      var s=getComputedStyle(html), f=(s.getPropertyValue('--kopf-grund')||s.getPropertyValue('--bg')||'').trim(), m=document.querySelector('meta[name="theme-color"]');
      if(m && /^#[0-9a-f]{3,8}$/i.test(f)) m.setAttribute('content', f);
    }catch(e){}
  }
  function anwenden(w){ if(dunkel(w||lesen())) html.setAttribute('data-modus','dunkel'); else html.removeAttribute('data-modus'); }
  function setzen(m){ m=WAHL[m] ? m : 'fruehling'; try{ if(m==='fruehling') localStorage.removeItem(FELD); else localStorage.setItem(FELD, m); }catch(e){} anwenden(m); leiste(); return lesen(); }
  function neu(){ anwenden(); leiste(); }
  anwenden();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', leiste); else leiste();
  window.addEventListener('pageshow', function(ev){ if(ev.persisted) neu(); });                       // Seite aus dem Zurück-Speicher
  window.addEventListener('storage', function(ev){ if(!ev.key || ev.key===FELD) neu(); });             // in einem anderen Tab umgeschaltet
  try{ if(nacht.addEventListener) nacht.addEventListener('change', neu); else nacht.addListener(neu); }catch(e){}   // Gerät schaltet um, zum Beispiel abends (alte Safari kennen nur addListener)
  window.Modus={ lesen:lesen, setzen:setzen, leiste:leiste };
})();
