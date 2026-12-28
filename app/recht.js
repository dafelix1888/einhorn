// Kleine Fußzeile mit Impressum und Datenschutz für alle normalen Seiten der App.
(function(){
  'use strict';
  function los(){
    if(document.getElementById('recht-fuss')) return;
    var n=document.createElement('nav'); n.id='recht-fuss'; n.setAttribute('aria-label','Rechtliches');
    n.style.cssText='text-align:center;font-size:.85rem;padding:8px 16px calc(16px + env(safe-area-inset-bottom));color:var(--leise,#B3A9C4)';
    // Links mit 44 px hoher Tippfläche (UNICORN-228)
    var st='color:inherit;display:inline-flex;align-items:center;min-height:44px;padding:0 8px';
    n.innerHTML='<a href="impressum.html" style="'+st+'">Impressum</a> · <a href="datenschutz.html" style="'+st+'">Datenschutz</a>';
    document.body.appendChild(n);
    // „Weitersagen“ steht daneben (UNICORN-486): weitersagen.js hängt den Knopf selbst an jede Zeile „Rechtliches“
    if(window.Weitersagen) Weitersagen.fuss(); else { var s=document.createElement('script'); s.src='weitersagen.js'; document.head.appendChild(s); }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
