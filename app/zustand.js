// Zustände nach einem Muster (UNICORN-182): Lädt, Leer, Fehler. Stil in basis.css (.zustand-laedt, .zustand).
//   Zustand.laedt(el, 'seite'|'karten'|'zeilen')   Platzhalter in der Form des Inhalts, sichtbar erst nach 300 ms (CSS)
//   Zustand.leer(el, {satz, text, knopf:{text, href | los:function}})
//   Zustand.fehler(el, {satz, text, roh, wo, nochmal:function, weiter:{text, href}})
// Rohe Meldungen (roh) gehen nur an fehler.js (Tabelle fehler), nie auf den Bildschirm. Ohne Internet: eigener Satz, keine Meldung.
// Jede Funktion gibt es auch als …Html(…) für Seiten, die ihr HTML als Text bauen.
(function(root){
  'use strict';
  var FORMEN={
    seite:'<i class="z-titel"></i><i class="z-zeile"></i><i class="z-karte"></i><i class="z-karte"></i><i class="z-karte"></i>',
    karten:'<i class="z-karte"></i><i class="z-karte"></i><i class="z-karte"></i>',
    zeilen:'<i class="z-zeile"></i><i class="z-zeile kurz"></i><i class="z-zeile"></i>'
  };
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function ohneNetz(e){
    try{ if(root.navigator && navigator.onLine===false) return true; }catch(x){}
    return /Failed to fetch|NetworkError|Load failed|Network request failed|offline/i.test(String(e && (e.message||e) || ''));
  }
  function melden(roh, wo){
    if(!roh || ohneNetz(roh)) return;
    try{ if(root.FehlerMelden) root.FehlerMelden(String(roh.message||roh).slice(0,300), wo||''); }catch(x){}
  }

  function laedtHtml(form){ return '<div class="zustand-laedt" role="status" aria-label="Lädt …">'+(FORMEN[form]||FORMEN.seite)+'</div>'; }
  function leerHtml(o){
    o=o||{}; var k=o.knopf||{};
    return '<div class="zustand zustand-leer"><b>'+esc(o.satz||'Hier ist noch nichts.')+'</b>'+(o.text?'<p>'+esc(o.text)+'</p>':'')+
      (k.href ? '<a class="knopf" href="'+esc(k.href)+'" data-zustand="los">'+esc(k.text||'Los geht’s')+'</a>'
              : '<button type="button" class="knopf" data-zustand="los">'+esc(k.text||'Los geht’s')+'</button>')+'</div>';
  }
  function fehlerHtml(o){
    o=o||{}; var weg=ohneNetz(o.roh), w=o.weiter;
    var satz=weg ? 'Ohne Internet geht das gerade nicht.' : (o.satz||'Das hat gerade nicht geklappt.');
    var text=weg ? 'Prüft die Verbindung und versucht es dann noch einmal.' : (o.text||'Versucht es bitte noch einmal.');
    return '<div class="zustand zustand-fehler" role="alert"><b>'+esc(satz)+'</b><p>'+esc(text)+'</p>'+
      '<button type="button" class="knopf" data-zustand="nochmal">Noch einmal versuchen</button>'+
      (w && w.href ? '<a class="textknopf" href="'+esc(w.href)+'">'+esc(w.text||'Zurück')+'</a>' : '')+'</div>';
  }

  function laedt(el, form){ if(el) el.innerHTML=laedtHtml(form); }
  function leer(el, o){
    if(!el) return; el.innerHTML=leerHtml(o);
    var b=el.querySelector('[data-zustand="los"]'); if(b && o && o.knopf && typeof o.knopf.los==='function') b.onclick=o.knopf.los;
  }
  function fehler(el, o){
    o=o||{}; melden(o.roh, o.wo);
    if(!el) return; el.innerHTML=fehlerHtml(o);
    var b=el.querySelector('[data-zustand="nochmal"]');
    if(b) b.onclick=function(){ b.disabled=true; if(typeof o.nochmal==='function') o.nochmal(); else location.reload(); };
  }

  root.Zustand={laedt:laedt, leer:leer, fehler:fehler, laedtHtml:laedtHtml, leerHtml:leerHtml, fehlerHtml:fehlerHtml, ohneNetz:ohneNetz, melden:melden};
})(typeof window!=='undefined' ? window : this);
