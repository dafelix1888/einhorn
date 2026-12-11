// Amazon-Partner-ID an einer Stelle (UNICORN-11). Leer = aus: Links bleiben ohne Tag, kein Partner-Hinweis.
// Einschalten: die ID von Amazon PartnerNet bei TAG eintragen (endet auf „-21“). Vorher müssen Impressum und
// Datenschutz den Partner-Satz tragen (LEG, ADR-31); tests/partner.test.cjs prüft das.
(function(wurzel){
  'use strict';
  var TAG='';
  var P={
    tag:TAG,
    hinweis:'Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.',
    an:function(){ return !!P.tag; },
    // Hängt die Partner-ID an Links zu www.amazon.de (Artikel und Suche). Andere Links bleiben, wie sie sind.
    link:function(url){
      if(!P.tag || typeof url!=='string' || !/^https:\/\/www\.amazon\.de\//.test(url) || /[?&]tag=/.test(url)) return url;
      return url+(url.indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(P.tag);
    },
    // Für Listen: Satz mit Leerzeichen davor, solange aus: nichts
    satz:function(){ return P.tag ? ' '+P.hinweis : ''; }
  };
  if(typeof module!=='undefined' && module.exports) module.exports=P; else wurzel.Partner=P;
  // Feste Stellen im HTML: <p data-partner-hinweis hidden></p> wird gefüllt und gezeigt, sobald eine ID eingetragen ist
  if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded', function(){
    if(!P.tag) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-partner-hinweis]'), function(e){ e.textContent=P.hinweis; e.hidden=false; });
  });
})(this);
