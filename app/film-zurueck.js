// Zurück-Taste bei offenem Trailer schließt nur den Film (UNICORN-512, Felix 29. Dezember). Vorher verließ man auf der Startseite, den
// Landingpages und der Seite des Abenteuers gleich die ganze Seite. Der Film ist dafür ein eigener Schritt im Verlauf, wie der Steckbrief.
//   FilmZurueck.auf(weg)     beim Öffnen; weg() macht den Film nur zu und lässt alles, wo es ist (läuft bei der Zurück-Taste)
//   FilmZurueck.zu(danach)   beim Schließen per Knopf, Tipp, Escape oder am Ende; danach() läuft, wenn der Verlauf wieder stimmt
//   FilmZurueck.weiter(href) vom Film auf eine andere Seite (Knöpfe am Ende, app/film-ende.js, UNICORN-525): Die neue Seite nimmt den Platz des
//                            Films im Verlauf ein, „Zurück“ führt von dort gleich auf die Seite mit dem Trailer-Knopf
// Die Seite hinter dem Film merkt sich ihre Stelle selbst (filmY im Verlauf): Wer nach dem Film im Planer war und zurückgeht, steht wieder dort
// und nicht ganz oben. Der Browser tut das hier nicht, weil sein Merken während des Films aus ist (UNICORN-540).
// Öffnet jemand den nächsten Film, während noch einer läuft, gilt derselbe Schritt weiter: auf() einfach noch einmal rufen.
// Fehlt diese Datei, schließen die Filme wie früher, nur ohne Zurück-Taste.
(function(root){
  'use strict';
  var h=root.history, offen=null, danach=null, roll=null;
  function vergessen(){ try{ if(h.state && h.state.filmY!=null){ var s=Object.assign({}, h.state); delete s.filmY; h.replaceState(Object.keys(s).length ? s : null, ''); } }catch(e){} }
  // Seite neu geladen und die Stelle ist noch gemerkt: dorthin, danach merkt der Browser wieder selbst
  function zurStelle(){
    var y=h.state && h.state.filmY; if(y==null || h.state.film) return;
    function hin(){ root.scrollTo(0, y); }
    hin(); root.addEventListener('load', function(){ hin(); vergessen(); try{ h.scrollRestoration='auto'; }catch(e){} });
  }
  function fertig(){
    try{ if(roll) h.scrollRestoration=roll; }catch(e){}
    roll=null; if(!(h.state && h.state.film)) vergessen(); var f=danach; danach=null; if(f) f();
  }
  function auf(weg){
    if(offen){ offen=weg; return; }
    offen=weg; danach=null;
    // „manual“, solange der Film läuft: Sonst springt die Seite beim Schließen an die Stelle von vorher statt zum Hauptknopf
    try{ roll=roll||h.scrollRestoration; h.scrollRestoration='manual'; h.replaceState(Object.assign({}, h.state, {filmY:Math.round(root.scrollY)}), ''); h.pushState({film:1}, ''); }catch(e){}
  }
  function zu(f){
    if(!offen){ if(f) f(); return; }
    offen=null; danach=f||null;
    if(h.state && h.state.film) h.back(); else fertig();
  }
  function weiter(href){
    var weg=offen, film=h.state && h.state.film; offen=null; danach=null; if(weg) weg();
    if(href.indexOf('#')>=0 && href.split('#')[0]===root.location.href.split('#')[0]){   // Stelle auf derselben Seite (Start-Trailer): erst den Film aus dem Verlauf, dann dorthin
      danach=function(){ setTimeout(function(){ root.location.hash=href.split('#')[1]; }, 0); };   // einen Moment später, sonst setzt der Browser nach dem Zurückgehen die alte Stelle wieder
      if(film) h.back(); else fertig(); return; }
    fertig();
    if(film) root.location.replace(href); else root.location.href=href;
  }
  root.addEventListener('popstate', function(){
    if(offen){ var weg=offen; offen=null; weg(); fertig(); return; }   // Zurück-Taste
    if(roll) fertig();                                                 // unser eigenes h.back() aus zu()
  });
  zurStelle();
  root.FilmZurueck={auf:auf, zu:zu, weiter:weiter};
})(window);
