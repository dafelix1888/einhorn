// Kopfzeile für alle Eltern-Seiten beider Abenteuer (UNICORN-176): links „Schatzweg“, rechts „Alle Abenteuer“ und das Konto.
// Beide Links führen zur Übersicht (./). Der Konto-Knopf öffnet „Mein Bereich“ aus konto.js; ohne Anmeldung heißt er „Anmelden“.
// Kinder-Ansichten (spiel.html, wichtel-kind.html) haben keine Kopfzeile.
//
// Einbinden direkt am Anfang von <body>, damit die Kopfzeile schon im ersten Bild steht (keine Layout-Verschiebung):
//   <header class="sw-kopf" id="sw-kopf"></header><script src="kopf.js"></script>
// Attribute am <header>:
//   data-seite="uebersicht"   auf der Übersicht selbst: Links zeigen auf #/, ein vorhandenes .sw-mitte bleibt in der Mitte
//   data-abenteuer="wichtel"  Abenteuer der Seite (sonst ?thema=…, sonst einhorn)
//   data-thema="wichtel"      Farbwelt (hell, Papier und Rot); ohne: dunkel wie die Schatzsuche
//   data-modus="vorausgeher"  Vorausgeher-Seite: Wer nur den Link hat (keine eigene Party), sieht keine Übersicht und kein Konto
// Den Stil bringt die Datei selbst mit (eingespeistes <style>), dazu die Namen für Übergänge zwischen Seiten (UNICORN-187).
(function(root){
  'use strict';
  var d=document;
  function lies(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  var RING='conic-gradient(#E23A3F,#F2B90F,#3A9D4B,#2B6FE0,#9050C8,#E23A3F)';
  var STIL=
    // Farben aus der Seite (basis.css, dunkel.css, stil.css), sonst die der Schatzsuche
    '.sw-kopf{--k-bg:var(--bg,#0F0B17);--k-text:var(--text,#F5F2FA);--k-leise:var(--leise,#B3A9C4);--k-akzent:var(--akzent,#A78BFA);--k-karte:var(--karte,#1F1929);--k-hover:var(--hover,#2A2236);--k-linie:var(--linie,#2F2740)}'+
    // Wichtel: Papier und Rot. Steht data-thema am <html> (basis.css), gelten dessen Werte, sonst feste Werte.
    '.sw-kopf[data-thema="wichtel"]{--k-bg:#fbf6ec;--k-text:#3b2f25;--k-leise:#7a6a5a;--k-akzent:#b8322a;--k-karte:#fffdf8;--k-hover:#f3ead9;--k-linie:#e8dfcf}'+
    'html[data-thema="wichtel"] .sw-kopf{--k-bg:var(--bg,#fbf6ec);--k-text:var(--text,#3b2f25);--k-leise:var(--leise,#7a6a5a);--k-akzent:var(--akzent,#b8322a);--k-karte:var(--karte,#fffdf8);--k-hover:var(--hover,#f3ead9);--k-linie:var(--linie,#e8dfcf)}'+
    '.sw-kopf{position:relative;z-index:20;box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;margin:0;'+
      'height:calc(56px + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) max(12px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px));'+
      'background:var(--k-bg);color:var(--k-text);border-bottom:1px solid var(--k-linie);'+
      'font:600 15px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%;text-align:left;view-transition-name:sw-kopf}'+
    '.sw-kopf *{box-sizing:border-box}'+
    '.sw-kopf a,.sw-kopf button{-webkit-tap-highlight-color:transparent}'+
    '.sw-kopf a:focus-visible,.sw-kopf button:focus-visible{outline:3px solid var(--k-akzent);outline-offset:2px}'+
    '.sw-marke{display:inline-flex;align-items:center;gap:9px;min-height:44px;padding:0 8px 0 0;color:var(--k-text)!important;text-decoration:none;font-weight:800;font-size:1.07rem;letter-spacing:.02em;white-space:nowrap;flex:0 0 auto;border-radius:12px}'+
    '.sw-logo{width:26px;height:26px;border-radius:50%;background:'+RING+';display:grid;place-items:center;flex:0 0 auto}'+
    '.sw-logo i{width:16px;height:16px;border-radius:50%;background:var(--k-bg);display:block}'+
    '.sw-mitte{flex:1 1 auto;min-width:0;display:flex;justify-content:center}'+
    '.sw-luft{flex:1 1 auto;min-width:0}'+
    '.sw-rechts{display:flex;align-items:center;gap:2px;flex:0 0 auto;margin:0;padding:0}'+
    '.sw-alle{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 10px;border-radius:999px;color:var(--k-text)!important;text-decoration:none;font-weight:650;white-space:nowrap}'+
    '.sw-alle:hover{background:var(--k-karte)}'+
    '.sw-alle svg{width:18px;height:18px;flex:0 0 auto;color:var(--k-leise)}'+
    '.sw-alle[aria-current="page"]{color:var(--k-akzent)!important}.sw-alle[aria-current="page"] svg{color:var(--k-akzent)}'+
    '.sw-konto{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:44px;margin:0 0 0 4px;padding:0;border:0;border-radius:999px;background:none;color:var(--k-text);font:inherit;cursor:pointer}'+
    '.sw-konto.ring{width:44px;padding:3px;background:'+RING+'}'+
    '.sw-konto.ring>span{width:100%;height:100%;border-radius:50%;background:var(--k-bg);display:grid;place-items:center;font-weight:800;font-size:1.02rem;line-height:1}'+
    '.sw-konto.ring:hover>span{background:var(--k-karte)}'+
    '.sw-konto.an{gap:6px;padding:0 14px 0 11px;background:var(--k-karte);border:1px solid var(--k-linie);font-weight:700;white-space:nowrap}'+
    '.sw-konto.an:hover{background:var(--k-hover)}'+
    '.sw-konto svg{width:18px;height:18px;flex:0 0 auto}'+
    // Schmale Handys: Logo-Ring weg, damit „Schatzweg“, „Alle Abenteuer“ und „Anmelden“ nebeneinander passen
    '@media (max-width:399px){.sw-logo{display:none}.sw-alle{padding:0 8px}.sw-alle svg{display:none}.sw-konto.an{padding:0 12px}.sw-konto.an svg{display:none}.sw-kopf{gap:2px;padding-right:max(10px,env(safe-area-inset-right,0px));padding-left:max(14px,env(safe-area-inset-left,0px))}}'+
    '@media (max-width:479px){.sw-alle svg{display:none}}'+
    // Sehr schmal (320 px): „Anmelden“ nur als Person im Kreis, der Name bleibt fürs Vorlesen
    '@media (max-width:369px){.sw-marke{font-size:1rem}.sw-konto.an{width:44px;padding:0}.sw-konto.an span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.sw-konto.an svg{display:block}}'+
    '@media print{.sw-kopf{display:none!important}}'+
    // Übergänge zwischen Seiten (UNICORN-178, UNICORN-187): Kopfzeile bleibt stehen, das Bild der Kachel wächst zum Kopfbild.
    '@view-transition{navigation:auto}'+
    '@layer sw-kopf{::view-transition-group(root),::view-transition-old(root),::view-transition-new(root){animation-duration:var(--dauer-seite,500ms);animation-timing-function:var(--kurve-rein,cubic-bezier(.2,1,.3,1))}}'+
    '::view-transition-group(sw-kopf){animation-duration:var(--dauer-seite,500ms)}'+
    '::view-transition-group(abenteuer-bild){animation-duration:var(--dauer-seite,500ms);animation-timing-function:var(--kurve-rein,cubic-bezier(.2,1,.3,1))}'+
    '::view-transition-old(abenteuer-bild),::view-transition-new(abenteuer-bild){animation-duration:var(--dauer-seite,500ms);height:100%;object-fit:cover;overflow:clip}'+
    // Kopfbilder der Abenteuer: Wichtel-Einstieg (Trailer-Bild) und alles mit .sw-kopfbild (Party-Überblick)
    '@media (prefers-reduced-motion:no-preference){html:not(.vorgemerkt) #s-start:not([hidden]) #trailer,.sw-kopfbild{view-transition-name:abenteuer-bild}}'+
    // Weniger Bewegung: nur Überblenden, höchstens 120 ms
    '@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation-duration:var(--dauer-kurz,120ms)!important;animation-delay:0s!important}::view-transition-group(*){animation-name:none!important}}';
  function stil(){
    if(d.getElementById('sw-kopf-stil')) return;
    var s=d.createElement('style'); s.id='sw-kopf-stil'; s.textContent=STIL;
    (d.head||d.documentElement).appendChild(s);
  }

  var IC={
    alle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>',
    person:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>'
  };

  // Zustand des Kontos. konto.js lädt meist erst am Ende der Seite: bis dahin dieselbe Rechnung direkt aus dem Gerät,
  // damit der Knopf schon im ersten Bild richtig steht (sonst springt „Alle Abenteuer“ zur Seite).
  function konto(){
    var K=root.Konto;
    if(K && K.aktiv && K.angemeldet) return {aktiv:!!K.aktiv(), sitzung:K.angemeldet() ? K.sitzung() : null};
    var t=root.KONTO_TEST, aktiv=t ? !!(t.url && t.key) : true;
    var s=lies('sj.konto'); s=s && s.refresh_token ? s : null;
    var n=lies('sj.konto.notweg'); if(n && Date.now()-n<864e5 && !s) aktiv=false;
    return {aktiv:aktiv, sitzung:aktiv ? s : null};
  }
  function kopf(){ return d.getElementById('sw-kopf'); }
  function uebersicht(){ var k=kopf(); return !!k && k.getAttribute('data-seite')==='uebersicht'; }
  function themaMitParty(){
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(/^sj\.party\.[a-z0-9-]+$/.test(k)){ var p=lies(k); if(p && p.thema && !p.fremd) return k.slice(9); } } }catch(e){}
    return null;
  }
  // Abenteuer der Seite: data-abenteuer, sonst ?thema=, auf der Übersicht das mit eigener Party, sonst einhorn
  function thema(){
    var k=kopf(), a=k && k.getAttribute('data-abenteuer');
    if(a) return a;
    var q=''; try{ q=(new URLSearchParams(location.search).get('thema')||'').replace(/[^a-z0-9-]/gi,''); }catch(e){}
    if(q) return q;
    return (uebersicht() && themaMitParty()) || 'einhorn';
  }
  // Vorausgeher-Seite: Eltern (eigene Party oder „selbst aufbauen“) sehen die volle Kopfzeile, Helfer mit Link nicht (UNICORN-25).
  function nurGast(){
    var k=kopf(); if(!k || k.getAttribute('data-modus')!=='vorausgeher') return false;
    if(/[?&]modus=selbst(&|$)/.test(location.search)) return false;
    var th=thema(), p=lies('sj.party.'+th), l=lies('sj.link.'+th);
    return !(p && p.thema && !p.fremd && !(l && l.rolle==='vorausgeher'));
  }

  var zuletzt=null;
  function zeichnen(){
    var k=kopf(); if(!k) return;
    if(k.parentNode!==d.body && d.body) d.body.insertBefore(k, d.body.firstChild);   // steht sie in <main>: ganz nach oben, volle Breite
    var gast=nurGast(), z=konto(), ueb=uebersicht(), ziel=ueb ? '#/' : './';
    var mitte=k.querySelector(':scope > .sw-mitte');
    var hier=ueb && !/^#\/(abenteuer|figur)\//.test(location.hash);
    var sig=[gast, z.aktiv, z.sitzung && z.sitzung.email, hier, ziel].join('|');
    if(sig===zuletzt && k.querySelector('.sw-marke')) return;
    zuletzt=sig;
    var h;
    if(gast){
      h='<a class="sw-marke" href="landing.html" aria-label="Schatzweg: Startseite"><span class="sw-logo" aria-hidden="true"><i></i></span><span>Schatzweg</span></a><span class="sw-luft"></span>';
    } else {
      var knopf;
      if(z.sitzung) knopf='<button type="button" class="sw-konto ring" id="profil" aria-label="Mein Bereich, angemeldet als '+esc(z.sitzung.email||'')+'"><span>'+esc((z.sitzung.email||'?').charAt(0).toUpperCase())+'</span></button>';
      else if(z.aktiv) knopf='<button type="button" class="sw-konto an" id="profil" aria-haspopup="dialog">'+IC.person+'<span>Anmelden</span></button>';
      else knopf='<button type="button" class="sw-konto ring" id="profil" aria-label="Mein Bereich"><span>'+IC.person+'</span></button>';
      h='<a class="sw-marke" href="'+ziel+'" aria-label="Schatzweg: Übersicht aller Abenteuer"><span class="sw-logo" aria-hidden="true"><i></i></span><span>Schatzweg</span></a>'+
        (mitte ? '' : '<span class="sw-luft"></span>')+
        '<nav class="sw-rechts" aria-label="Schatzweg"><a class="sw-alle" href="'+ziel+'"'+(hier?' aria-current="page"':'')+'>'+IC.alle+'<span>Alle Abenteuer</span></a>'+knopf+'</nav>';
    }
    // Die Mitte (Suche auf der Übersicht) bleibt dasselbe Element, damit Eingabe und Fokus erhalten bleiben
    if(mitte){
      [].slice.call(k.childNodes).forEach(function(n){ if(n!==mitte) k.removeChild(n); });
      var t=d.createElement('div'); t.innerHTML=h;
      var marke=t.firstChild; k.insertBefore(marke, mitte);
      while(t.firstChild) k.appendChild(t.firstChild);
    } else k.innerHTML=h;
    if(gast) mitte && (mitte.hidden=true);
    var b=k.querySelector('#profil'); if(b) b.addEventListener('click', kontoKlick);
    [].forEach.call(k.querySelectorAll('a.sw-alle, a.sw-marke'), function(a){ a.addEventListener('click', heimKlick); });
  }
  var ausKopf=0;   // wann „Mein Bereich“ über die Kopfzeile geöffnet wurde
  function kontoKlick(){
    var K=root.Konto; if(!K || !K.bereich) return;
    ausKopf=Date.now(); K.bereich(thema());
  }
  // Heimkehren (UNICORN-187): Die Übersicht soll das Bild dieses Abenteuers wieder in seine Kachel wachsen lassen
  function heimKlick(){
    if(uebersicht()) return;
    try{ sessionStorage.setItem('sj.heim.von', JSON.stringify({thema:thema(), zeit:Date.now()})); }catch(e){}
  }

  // Liegt die Kopfzeile beim Wechsel außerhalb des Bildes (Seite gescrollt), fliegt sie nicht von oben herein.
  // Übergänge nur zwischen Seiten, die mitmachen (Kopfzeile im <head>). Ginge es auf eine Seite ohne (Spiel, Landingpage,
  // Einladung), bräche der Browser dort mit einer Fehlermeldung ab: dann den Übergang gleich hier auslassen.
  var MIT=/\/app\/(index\.html|party\.html|planer\.html|bereit\.html|druck\.html|vorausgeher\.html|wichtel\.html|wichtel-feedback\.html)?$/;
  root.addEventListener('pageswap', function(e){
    var k=kopf(); if(k && k.getBoundingClientRect().bottom<=0) k.style.viewTransitionName='none';
    var v=e && e.viewTransition; if(!v) return;
    ['ready','finished','updateCallbackDone'].forEach(function(n){ try{ if(v[n] && v[n].then) v[n].then(null, function(){}); }catch(x){} });
    var ziel=''; try{ ziel=new URL(e.activation.entry.url).pathname; }catch(x){}
    if(!MIT.test(ziel)) try{ v.skipTransition(); }catch(x){}
  });
  root.addEventListener('pageshow', function(e){ var k=kopf(); if(k){ k.style.viewTransitionName=''; if(e.persisted){ zuletzt=null; zeichnen(); } } });
  root.addEventListener('konto', function(e){
    zeichnen();
    // Wichtel: nach der Anmeldung über die Kopfzeile den Plan mit dem Konto abgleichen (wie die Schranke vor Geschichte 2)
    // Nur wenn die Anmeldung von hier kam: Die Schranke in wichtel-kind.html gleicht selbst ab.
    var x=e && e.detail; if(x && x.art==='angemeldet' && x.thema==='wichtel' && Date.now()-ausKopf<15*60000 && root.WichtelKonto && WichtelKonto.abgleichen)
      WichtelKonto.abgleichen().then(function(neu){ if(neu) location.reload(); }, function(){});
  });
  root.addEventListener('storage', function(e){ if(!e.key || /^sj\.(konto|party|link)/.test(e.key)) zeichnen(); });
  root.addEventListener('hashchange', function(){ if(uebersicht()) zeichnen(); });
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded', zeichnen);

  stil();
  zeichnen();
  root.Kopf={zeichnen:function(){ zuletzt=null; zeichnen(); }, thema:thema, uebersicht:'./'};
})(window);
