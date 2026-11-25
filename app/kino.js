// Kino für Kinder-Ansichten (UNICORN-196): Vollbild ohne Browserleiste und „Bildschirm bleibt an“, solange etwas läuft.
// Ein Baustein für alle Abenteuer (auch den Zauberspiegel in spiel.html). Ohne Vollbild oder ohne Wake Lock: nichts passiert, kein Fehler.
//   Kino.einrichten({ start:[knopf, …], medien:[audio, video, …] })
//   start:  Tipp darauf öffnet das Vollbild (im selben Tipp, sonst lässt der Browser es nicht zu)
//   medien: solange eins davon läuft, bleibt der Bildschirm an; nach Pause oder Ende kurz danach wieder frei
//   Kino.wach('vorlesen', true|false): eigener Grund, den Bildschirm anzulassen (z. B. zwischen zwei Seiten beim Vorlesen).
//   Alle Gründe teilen sich eine Sperre (Teil 2: vorher hatte das Vorlesen eine eigene, UNICORN-195).
(function(root){
  var doc=root.document, gruende={}, sperre=null, will=false, uhr=null, knopf=null, gewollt=false, medien=[];
  var NACH_PAUSE=1500, NACH_ENDE=4000;   // zwischen zwei Seiten beim Vorlesen nicht kurz freigeben

  // ---------- Vollbild ----------
  function kann(){ var e=doc.documentElement; return !!(e && (e.requestFullscreen || e.webkitRequestFullscreen)); }
  function istVoll(){ return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }
  function vollbild(){
    if(!kann() || istVoll()) return Promise.resolve(istVoll());
    var e=doc.documentElement; gewollt=true;
    try{
      var p=e.requestFullscreen ? e.requestFullscreen({ navigationUI:'hide' }) : e.webkitRequestFullscreen();
      return Promise.resolve(p).then(function(){ return true; }, function(){ knopfZeigen(); return false; });
    }catch(x){ knopfZeigen(); return Promise.resolve(false); }
  }
  function verlassen(){
    gewollt=false; knopfZeigen();
    if(!istVoll()) return;
    try{ var p=doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen(); if(p && p['catch']) p['catch'](function(){}); }catch(x){}
  }
  // Kleiner Knopf „Vollbild“: nur, wenn jemand das Vollbild anders verlassen hat (Wischgeste, Esc)
  function knopfZeigen(){ if(knopf) knopf.hidden=!(gewollt && kann() && !istVoll()); }
  function knopfBauen(){
    if(knopf || !kann()) return;
    knopf=doc.createElement('button'); knopf.type='button'; knopf.id='kino-vollbild'; knopf.className='kino-vollbild'; knopf.hidden=true;
    knopf.textContent='Vollbild'; knopf.setAttribute('aria-label', 'Wieder im Vollbild zeigen');
    knopf.addEventListener('click', function(){ vollbild(); });
    doc.body.appendChild(knopf);
  }
  doc.addEventListener('fullscreenchange', knopfZeigen);
  doc.addEventListener('webkitfullscreenchange', knopfZeigen);

  // ---------- Bildschirm bleibt an ----------
  function halten(){
    will=true; clearTimeout(uhr);
    if(sperre || !root.navigator || !navigator.wakeLock || doc.visibilityState==='hidden') return;
    var s=navigator.wakeLock.request('screen');
    sperre='kommt';
    Promise.resolve(s).then(function(l){
      if(!will){ try{ l.release(); }catch(x){} sperre=null; return; }
      sperre=l; l.addEventListener('release', function(){ if(sperre===l) sperre=null; });
    }, function(){ sperre=null; });
  }
  function loslassen(){
    will=false; clearTimeout(uhr);
    var l=sperre; sperre=null;
    if(l && l!=='kommt') try{ l.release(); }catch(x){}
  }
  function grundDa(){ for(var k in gruende) if(gruende[k]) return true; return false; }
  function laeuftEtwas(){ return grundDa() || medien.some(function(m){ return m && !m.paused && !m.ended; }); }
  // Grund an: sofort halten. Grund aus: frei, sobald auch kein Video oder Ton mehr läuft (ohne Wartezeit, wenn nichts läuft)
  function wachGrund(name, an){
    gruende[name]=!!an;
    if(an) halten(); else pruefen(0);
  }
  function pruefen(nach){ clearTimeout(uhr); if(laeuftEtwas()) halten(); else if(!nach) loslassen(); else uhr=setTimeout(function(){ if(!laeuftEtwas()) loslassen(); }, nach); }
  // Nach dem Zurückkehren (Tab, Sperre) gibt der Browser die Sperre selbst frei: neu anfragen, wenn noch etwas läuft
  doc.addEventListener('visibilitychange', function(){ if(doc.visibilityState==='visible' && will) halten(); });

  function einrichten(o){
    o=o||{};
    (o.medien||[]).forEach(function(m){
      if(!m || medien.indexOf(m)>=0) return; medien.push(m);
      m.addEventListener('playing', function(){ pruefen(0); });
      m.addEventListener('play', function(){ pruefen(0); });
      m.addEventListener('pause', function(){ pruefen(m.ended ? NACH_ENDE : NACH_PAUSE); });
      m.addEventListener('ended', function(){ pruefen(NACH_ENDE); });
    });
    (o.start||[]).forEach(function(k){ if(k) k.addEventListener('click', function(){ vollbild(); }); });
    if(doc.body) knopfBauen(); else doc.addEventListener('DOMContentLoaded', knopfBauen);
    if(laeuftEtwas()) halten();
  }

  root.Kino={ einrichten:einrichten, vollbild:vollbild, verlassen:verlassen, istVoll:istVoll, kann:kann,
    wach:function(name, an){ if(arguments.length>1) return wachGrund(name, an); return name ? !!gruende[name] : will; }, _sperre:function(){ return sperre; } };
})(typeof window!=='undefined' ? window : this);
