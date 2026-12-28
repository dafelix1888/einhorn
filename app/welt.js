// Farbwelt des Abenteuers (UNICORN-246): setzt <html data-thema="…"> aus ?thema=…, bevor die Seite gemalt wird.
// Einhorn bleibt ohne data-thema (Grundwerte auf :root). Seiten mit festem data-thema (Wichtel, Plattform) bleiben, wie sie sind.
// Farbwerte stehen in basis.css (Eltern-Seiten) und in spiel.html (Bühne). Hat ein Thema dort keinen Block, sieht es aus wie Einhorn.
// Im Kopf einbinden, nach basis.css: <script src="welt.js"></script>. Seiten ohne ?thema= (Einladung, Danke) rufen Welt.setzen(id).
(function(){
  'use strict';
  var html=document.documentElement;
  function leiste(){                           // Farbe der Browser-Leiste = Grund der Seite
    try{
      var s=getComputedStyle(html), f=(s.getPropertyValue('--kopf-grund')||s.getPropertyValue('--bg')||s.getPropertyValue('--ground')||'').trim();
      var m=document.querySelector('meta[name="theme-color"]');
      if(m && /^#[0-9a-f]{3,8}$/i.test(f)) m.setAttribute('content', f);
    }catch(e){}
  }
  function setzen(id){
    id=String(id||'').replace(/[^a-z0-9-]/gi,'').toLowerCase();
    if(!id || id==='einhorn' || html.hasAttribute('data-thema')) return;
    html.setAttribute('data-thema', id); leiste();
  }
  try{ setzen(new URLSearchParams(location.search).get('thema')); }catch(e){}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', leiste); else leiste();
  window.Welt={ setzen:setzen };
})();
