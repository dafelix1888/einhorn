// Am Ende eines Trailers stehen die zwei Wege als echte Knöpfe (UNICORN-525, Felix 29.12.2026). Vorher war „Route für eure Straße planen“ im
// letzten Bild nur gemalt: Ein Tipp darauf schloss den Film oder hielt ihn an, und nach dem letzten Bild ging er einfach zu.
//   var ende=FilmEnde.fuer(kasten, video, wege, klick, gemalt)
//     kasten  Fenster des Films (position:fixed), video sein <video> hochkant 9:16
//     wege()  gibt die Knöpfe zurück, der erste ist der Hauptknopf: [{text, href, weg:'ohne'|'mit'|'', ziel}], leer = der Film geht zu wie früher
//     klick(w) läuft beim Tipp, zum Messen
//     gemalt   nur, wenn der Knopf im Bild woanders liegt (Start-Trailer): {sek: so lange vor Schluss ist er da, mitte: Höhe im Bild 0 bis 1, blatt: Oberkante des Blatts}
//   ende.zeigen()  beim Ereignis „ended“; false heißt: keine Knöpfe, bitte selbst schließen
//   ende.weg()     beim Öffnen und Schließen
// In den letzten Sekunden liegt der echte Knopf unsichtbar über dem gemalten (Lage und Zeitpunkt gleich in allen Trailern der Schatzsuchen, tests/film-ende.test.cjs).
// Von hier geht es über FilmZurueck.weiter(): „Zurück“ führt vom Planer auf die Seite, nicht noch einmal in den Film. Stil: .film-ende in basis.css.
(function(root){
  'use strict';
  var d=root.document, GEMALT=2.9;   // so viele Sekunden vor Schluss ist der gemalte Knopf in jedem Trailer fertig da
  function neu(name, klasse, text){ var e=d.createElement(name); e.className=klasse; if(text) e.textContent=text; return e; }
  function fuer(kasten, video, wege, klick, gemalt){
    var blatt=null, tipp=null, noch=null, sek=gemalt && gemalt.sek || GEMALT;
    if(gemalt){ if(gemalt.mitte) kasten.style.setProperty('--film-mitte', gemalt.mitte); if(gemalt.blatt) kasten.style.setProperty('--film-blatt', gemalt.blatt); }
    function link(w, klasse){
      var a=neu('a', klasse); a.href=w.href; if(w.ziel) a.setAttribute('data-film-ziel', w.ziel);
      a.addEventListener('click', function(e){
        e.stopPropagation(); if(klick) try{ klick(w); }catch(x){}
        if(e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // neuer Tab: der Film bleibt
        if(root.FilmZurueck && root.FilmZurueck.weiter){ e.preventDefault(); root.FilmZurueck.weiter(a.href); }
      });
      return a;
    }
    function tippWeg(){ if(tipp){ tipp.remove(); tipp=null; } }
    function weg(){ tippWeg(); if(blatt){ blatt.remove(); blatt=null; } if(noch){ noch.remove(); noch=null; } kasten.classList.remove('am-ende'); hinweis('Tippen zum Schließen'); }
    // Auf Landingpages und in der App steht rechts oben „Tippen zum Schließen“. Am Ende heißt es kürzer, damit „Noch einmal ansehen“ daneben passt; ein Tipp dort schließt weiter.
    function hinweis(text){ var h=kasten.querySelector('.zu-hinweis'); if(h && h.textContent!==text) h.textContent=text; }
    function liste(){ var l=[]; try{ l=wege()||[]; }catch(e){} return l.filter(function(w){ return w && w.href && w.text; }); }
    video.addEventListener('timeupdate', function(){
      var rest=video.duration-video.currentTime, da=isFinite(rest) && rest<=sek && !video.ended && !blatt;
      if(!da){ tippWeg(); return; } if(tipp) return;
      var l=liste(); if(!l.length) return;
      tipp=link(l[0], 'film-tipp'); tipp.setAttribute('aria-hidden','true'); tipp.tabIndex=-1; kasten.appendChild(tipp);   // gleich danach kommt derselbe Knopf für alle
    });
    function zeigen(){
      var l=liste(); weg(); if(!l.length) return false;
      blatt=neu('div','film-ende'); blatt.setAttribute('role','group'); blatt.setAttribute('aria-label','So geht es weiter');
      blatt.addEventListener('click', function(e){ e.stopPropagation(); });   // daneben getippt schließt nicht
      l.forEach(function(w, i){
        var z=neu('div','film-weg'), a=link(w, 'film-knopf'+(i ? '' : ' haupt')); a.textContent=w.text;
        if(w.weg) z.appendChild(neu('p','weg-marke '+w.weg, w.weg==='ohne' ? 'Ohne Tablet, ihr lest vor' : 'Mit Tablet, die Figur spricht'));
        z.appendChild(a); blatt.appendChild(z);
      });
      noch=neu('button','film-noch','Noch einmal ansehen'); noch.type='button';
      noch.addEventListener('click', function(e){ e.stopPropagation(); weg(); video.currentTime=0; var p=video.play(); if(p && p['catch']) p['catch'](function(){}); try{ (kasten.querySelector('.zu')||kasten).focus({preventScroll:true}); }catch(x){} });
      kasten.classList.add('am-ende'); hinweis('Schließen'); kasten.appendChild(blatt); kasten.appendChild(noch);
      try{ blatt.querySelector('a').focus({preventScroll:true}); }catch(e){}
      return true;
    }
    return {zeigen:zeigen, weg:weg};
  }
  root.FilmEnde={fuer:fuer};
})(window);
