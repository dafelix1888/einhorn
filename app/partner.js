// Amazon-Partner-ID an einer Stelle (UNICORN-11). Leer = aus: Links bleiben ohne Tag, kein Partner-Hinweis.
// Einschalten: die ID von Amazon PartnerNet bei TAG eintragen (endet auf „-21“). Vorher müssen Impressum und
// Datenschutz die Texte aus docs/partner-texte.md tragen (LEG-8, ADR-31); tests/partner.test.cjs prüft das.
// Regeln aus LEG-8: Jeder Partnerlink trägt ein Sternchen, unter jeder Liste steht der Hinweis. Partnerlinks nur in
// Eltern-Ansichten (party.html, index.html, wichtel.html). Kinder-Ansichten, Druck und Mails laden diese Datei nicht.
(function(wurzel){
  'use strict';
  var TAG='';
  var P={
    tag:TAG,
    hinweis:'* Partnerlink: Kauft ihr darüber bei Amazon, bekommen wir eine kleine Provision. Für euch ändert sich der Preis nicht. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.',
    an:function(){ return !!P.tag; },
    // Hängt die Partner-ID an Links zu www.amazon.de (Artikel und Suche). Andere Links bleiben, wie sie sind.
    link:function(url){
      if(!P.tag || typeof url!=='string' || !/^https:\/\/www\.amazon\.de\//.test(url) || /[?&]tag=/.test(url)) return url;
      return url+(url.indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(P.tag);
    },
    // Sternchen hinter dem Text eines Links, der die Partner-ID trägt (§ 5a Abs. 4 UWG, LEG-8). Aus oder fremder Link: nichts
    stern:function(url){ return P.tag && typeof url==='string' && /^https:\/\/www\.amazon\.de\//.test(url) && /[?&](tag|AssociateTag)=/.test(url) ? ' *' : ''; },
    // Hinweis unter jeder Liste mit Partnerlinks; solange aus: nichts
    satz:function(){ return P.tag ? P.hinweis : ''; }
  };
  if(typeof module!=='undefined' && module.exports) module.exports=P; else wurzel.Partner=P;
  // Feste Stellen im HTML: <p data-partner-hinweis hidden></p> wird gefüllt und gezeigt, sobald eine ID eingetragen ist
  if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded', function(){
    if(!P.tag) return;
    // Der Hinweis gehört nicht aufs Papier (Amazon erlaubt keine Werbung in Gedrucktem, LEG-8)
    var st=document.createElement('style'); st.textContent='@media print{[data-partner-hinweis]{display:none!important}}'; document.head.appendChild(st);
    Array.prototype.forEach.call(document.querySelectorAll('[data-partner-hinweis]'), function(e){ e.textContent=P.hinweis; e.hidden=false; });
  });
})(this);
