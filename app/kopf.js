// Kopfzeile für alle Eltern-Seiten (UNICORN-176): links „Schatzweg“, rechts „Alle Abenteuer“ und der Konto-Knopf.
// „Schatzweg“ mit dem Zeichen führt auf jeder Seite zur Startseite schatzweg.de, angemeldet oder nicht (Felix, 28.12., UNICORN-495): href="../".
// Die Zeile steht statisch im HTML (Stil: .kopfzeile in basis.css), dieses Skript verdrahtet nur den Konto-Knopf:
//   angemeldet       Kreis mit dem Anfangsbuchstaben der E-Mail, öffnet das Fenster „Euer Konto“ (UNICORN-495). Die Seite „Einstellungen“ steht im Menü der Übersicht
//   nicht angemeldet „Anmelden“, öffnet das Anmelde-Fenster (oder Kopf.anmelden, wenn die Seite das setzt)
//   ohne Server      Knopf ausgeblendet
// Läuft ohne Konto, ohne Server und ohne window.Bewegung und wirft nie eine Ausnahme. Einbinden nach konto.js.
// Seiten dürfen setzen: Kopf.thema (Text oder Funktion, sonst data-thema am <html>, ?thema=… oder einhorn)
// und Kopf.anmelden (Funktion für „Anmelden“, wenn die Seite ein eigenes Anmelde-Fenster hat).
(function(root){
  'use strict';
  var K=root.Kopf=root.Kopf||{};
  function knopf(){ try{ return document.querySelector('.kopfzeile .kopf-konto'); }catch(e){ return null; } }
  function konto(){ try{ return root.Konto && root.Konto.aktiv && root.Konto.aktiv() ? root.Konto : null; }catch(e){ return null; } }
  function thema(){
    try{ var t=typeof K.thema==='function' ? K.thema() : K.thema; if(t) return String(t); }catch(e){}
    var h=document.documentElement.getAttribute('data-thema'); if(h) return h;
    var q=''; try{ q=(new URLSearchParams(location.search).get('thema')||'').replace(/[^a-z0-9-]/gi,''); }catch(e){}
    return q||'einhorn';
  }
  function zeichnen(){
    var b=knopf(); if(!b) return;
    try{
      var k=konto(); if(!k){ b.hidden=true; return; }
      var s=k.angemeldet() ? k.sitzung() : null;
      b.hidden=false;
      if(s){
        var span=document.createElement('span'); span.textContent=String(s.email||'?').charAt(0).toUpperCase();
        b.classList.add('an'); b.setAttribute('aria-label','Euer Konto'); b.textContent=''; b.appendChild(span);
      } else {
        b.classList.remove('an'); b.removeAttribute('aria-label'); b.textContent='Anmelden';
      }
    }catch(e){ b.hidden=true; }
  }
  function oeffnen(){
    var k=konto(); if(!k) return;
    try{
      if(!k.angemeldet() && typeof K.anmelden==='function'){ K.anmelden(); return; }
      if(!k.angemeldet()){
        k.anmelden(thema());   // Party auf dem Gerät: gleich mit sichern
        return;
      }
      k.bereich();
    }catch(e){ try{ if(root.FehlerMelden) root.FehlerMelden('Kopfzeile: '+(e && e.message), 'kopf.js'); }catch(x){} }
  }
  // Heimkehren (UNICORN-187, UNICORN-546): „Alle Abenteuer“ führt überall zur Liste (./#/alle), auch als Knopf auf der Seite. War sie vorher
  // in diesem Tab offen, springt der Link im Verlauf dorthin zurück (gleiche Stelle, Bild der Kachel wandert zurück), statt sie neu zu laden.
  // Nur mit Navigation API; sonst normaler Link.
  function istListe(u){ try{ var x=new URL(u, location.href); return x.origin===location.origin && /\/app\/(index\.html)?$/.test(x.pathname) && /^#\/alle\/?$/.test(x.hash); }catch(e){ return false; } }
  function frueher(){
    try{
      var n=root.navigation; if(!n || !n.entries || !n.currentEntry || typeof n.traverseTo!=='function') return null;
      var l=n.entries(), j=n.currentEntry.index-1, da=function(i){ return i>=0 && l[i] && istListe(l[i].url); };
      while(j>=0 && !da(j)) j--;
      while(da(j-1)) j--;   // der offene Steckbrief ist ein eigener Eintrag mit derselben Adresse: vor ihn, sonst täte „Zurück“ danach nichts
      return l[j]||null;
    }catch(e){}
    return null;
  }
  function springen(e, ziel){
    // Der Eintrag kann inzwischen weg sein („Invalid key“): dann der normale Link. Kommt eine andere Navigation dazwischen, gilt die.
    // „committed“ und „finished“ scheitern beide; ohne beide Fänger stand der Fehler in der Konsole (UNICORN-513).
    try{ var n=root.navigation.traverseTo(e.key); n.committed['catch'](function(){}); n.finished['catch'](function(x){ if(!x || x.name!=='AbortError') location.href=ziel; }); }catch(x){ location.href=ziel; }
  }
  function heim(ev){
    if(ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a=ev.target && ev.target.closest && ev.target.closest('a[href]');
    if(!a || a.target || !istListe(a.href)) return;
    if(/\/app\/(index\.html)?$/.test(location.pathname) && !/^#\/(abenteuer|figur)\//.test(location.hash)) return;   // Wechsel im Menü der Übersicht: normaler Link
    var e=frueher(); if(!e) return;
    ev.preventDefault(); springen(e, a.href);
  }
  // Für Knöpfe, die kein Link sind („Alle Abenteuer“ nach „Geschafft!“ in vorlesen.html)
  K.liste=function(){ var e=frueher(), ziel='./#/alle'; if(e) springen(e, ziel); else location.href=ziel; };
  K.heim=heim;
  try{
    document.addEventListener('click', heim);
    document.addEventListener('click', function(ev){ var b=ev.target && ev.target.closest && ev.target.closest('.kopfzeile .kopf-konto'); if(b){ ev.preventDefault(); oeffnen(); } });
    root.addEventListener('konto', zeichnen);
    root.addEventListener('pageshow', zeichnen);
    root.addEventListener('storage', function(ev){ if(!ev.key || /^sj\.konto/.test(ev.key)) zeichnen(); });
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', zeichnen);
  }catch(e){}
  zeichnen();
  K.zeichnen=zeichnen; K.oeffnen=oeffnen;
})(this);
