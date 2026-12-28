// Einwilligung für Google (UNICORN-502, Auftrag Felix, 28.12.2026; Ausnahme zu ADR-24). Der Google Tag Manager lädt erst NACH „Zustimmen“, vorher geht
// nichts an Google (§ 25 TDDDG; VG Hannover, 10 A 5385/22: auch der Tag Manager selbst braucht die Einwilligung).
// Nur auf den öffentlichen Seiten (Startseite, Landingpages, Ideen): <script src="/app/einwilligung.js" defer></script>.
// Nie in der App: Dort stehen Namen, Adressen und geheime Links. app/datenschutz.html lädt die Datei mit data-nur="einstellungen",
// dann gibt es dort nur den Knopf „Cookie-Einstellungen“, nie den Tag Manager. tests/einwilligung.test.cjs prüft beides.
// Die Wahl liegt nur auf dem Gerät: localStorage „sj.einwilligung“ = {v, ja, am}. Kommt in den Container ein neuer Zweck oder Anbieter dazu:
// Text hier und in app/datenschutz.html (Abschnitt 6) ändern und FASSUNG um 1 erhöhen, dann fragt der Banner alle neu.
(function(root){
  'use strict';
  var CONTAINER='GTM-KZDKHNZJ', FASSUNG=1, FELD='sj.einwilligung', MONATE=12;
  var d=root.document, ich=d.currentScript, nurKnopf=!!(ich && ich.getAttribute('data-nur')==='einstellungen');
  if(!/^(www\.)?schatzweg\.de$/.test(root.location.hostname) && !root.EINWILLIGUNG_TEST) return;   // nicht lokal, nicht in Tests, nicht auf der GitHub-Kopie

  var geladen=false, box=null, vorher=null, merk=null;
  function lesen(){
    var x=merk; try{ x=JSON.parse(root.localStorage.getItem(FELD)) || merk; }catch(e){}
    if(!x || x.v!==FASSUNG || typeof x.ja!=='boolean') return null;
    var bis=new Date(x.am); bis.setMonth(bis.getMonth()+MONATE);
    return bis>new Date() ? x : null;                                        // nach einem Jahr neu fragen (auch bei unlesbarem Datum)
  }
  function merken(ja){ merk={v:FASSUNG, ja:ja, am:new Date().toISOString()}; try{ root.localStorage.setItem(FELD, JSON.stringify(merk)); }catch(e){} }

  // ---------- Google Tag Manager ----------
  function laden(){
    if(geladen || nurKnopf) return; geladen=true;
    root.dataLayer=root.dataLayer||[];
    root.gtag=function(){ root.dataLayer.push(arguments); };
    root.gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'});
    root.gtag('consent', 'update', {analytics_storage:'granted'});           // nur Statistik; Werbung bleibt aus, danach fragt der Banner nicht
    root.gtag('js', new Date());
    var s=d.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtm.js?id='+CONTAINER; d.head.appendChild(s);
  }
  // Widerruf: Schatzweg selbst setzt keine Cookies, also darf alles weg, was Skripte hier abgelegt haben
  function aufraeumen(){
    var h=root.location.hostname.split('.'), orte=[''];
    for(var i=0;i<h.length-1;i++) orte.push(';domain=.'+h.slice(i).join('.'));
    d.cookie.split(';').forEach(function(c){
      var n=c.split('=')[0].trim(); if(!n) return;
      orte.forEach(function(o){ d.cookie=n+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'+o; });
    });
    try{ for(var k=root.localStorage.length-1;k>=0;k--){ var f=root.localStorage.key(k); if(/^_g/.test(f)) root.localStorage.removeItem(f); } }catch(e){}
  }

  // ---------- Banner: beide Knöpfe gleich groß und gleich auffällig, nichts vorausgewählt ----------
  var STIL='.ew{position:fixed;left:0;right:0;bottom:0;z-index:55;box-sizing:border-box;padding:16px 16px calc(16px + env(safe-area-inset-bottom));background:var(--karte);color:var(--text);border-top:1px solid var(--linie);box-shadow:0 -8px 28px rgba(0,0,0,.18);font-size:.95rem;line-height:1.45;text-align:left}'+
    '.ew[hidden]{display:none}.ew>div{max-width:46rem;margin:0 auto}.ew h2{margin:0 0 4px;font:inherit;font-weight:800;color:inherit}.ew p{margin:0 0 12px;color:inherit;font-size:inherit}.ew a{color:inherit;text-decoration:underline}'+
    '.ew-k{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ew-k button{min-height:48px;padding:10px 12px;border:1.5px solid var(--text);border-radius:999px;background:var(--text);color:var(--karte);font:inherit;font-weight:800;cursor:pointer}'+
    '.ew :focus-visible,.ew-fuss:focus-visible{outline:3px solid currentColor;outline-offset:2px}.ew-k button:focus-visible{outline-color:var(--text)}'+
    '.ew-fuss{font:inherit;color:inherit;background:none;border:0;padding:0 8px;min-height:44px;cursor:pointer;text-decoration:underline;display:inline-flex;align-items:center}'+
    '@media print{.ew,.ew-fuss{display:none}}';
  function bauen(){
    box=d.createElement('section'); box.className='ew'; box.hidden=true; box.setAttribute('aria-labelledby','ew-titel');
    box.innerHTML='<div><h2 id="ew-titel" tabindex="-1">Cookies für die Statistik?</h2>'+
      '<p>Mit eurem Ja laden wir den Google Tag Manager und zählen mit Google Analytics, welche Seiten Eltern helfen. Google setzt dafür Cookies und verarbeitet Daten auch in den USA. Ohne Ja geht alles genauso. Ändern könnt ihr das jederzeit unten auf der Seite unter „Cookie-Einstellungen“. <a href="/app/datenschutz.html#google">Datenschutz</a> · <a href="/app/impressum.html">Impressum</a></p>'+
      '<div class="ew-k"><button type="button" data-ew="nein">Ablehnen</button><button type="button" data-ew="ja">Zustimmen</button></div></div>';
    box.addEventListener('click', function(e){ var k=e.target.closest('[data-ew]'); if(k) entscheiden(k.getAttribute('data-ew')==='ja'); });
    d.body.insertBefore(box, d.body.firstChild);                              // vorn im Dokument: mit Tastatur und Vorlesehilfe zuerst erreichbar
    root.addEventListener('resize', platz);
  }
  // Der Banner verdeckt nie das Ende der Seite: Impressum und Datenschutz in der Fußzeile bleiben erreichbar
  function platz(){ d.body.style.paddingBottom=box && !box.hidden ? box.offsetHeight+'px' : ''; }
  function zeigen(mitFokus){
    if(!box) bauen();
    vorher=mitFokus ? d.activeElement : null; box.hidden=false; platz();
    if(mitFokus) d.getElementById('ew-titel').focus();
  }
  function entscheiden(ja){
    merken(ja); box.hidden=true; platz();
    if(vorher && vorher.focus) vorher.focus();
    if(ja){ laden(); return; }
    aufraeumen();
    if(geladen) root.location.reload();                                       // der Tag Manager läuft schon: neu laden, dann ist er weg
  }

  // ---------- „Cookie-Einstellungen“ in der Zeile mit Impressum und Datenschutz ----------
  function fuss(){
    var n=d.querySelector('[data-einwilligung]');
    if(n){ n.hidden=false; return; }
    n=d.querySelector('nav[aria-label="Rechtliches"]'); if(!n) return;
    var k=d.createElement('button'); k.type='button'; k.className='ew-fuss'; k.setAttribute('data-einwilligung',''); k.textContent='Cookie-Einstellungen'; n.appendChild(k);
  }
  function los(){
    var s=d.createElement('style'); s.textContent=STIL; d.head.appendChild(s);
    fuss();
    d.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('[data-einwilligung]')){ e.preventDefault(); zeigen(true); } });
    // In einem anderen Tab widerrufen: hier auch neu laden, sonst zählt dieser Tab weiter
    root.addEventListener('storage', function(ev){ if(ev.key!==FELD || !geladen) return; var y=lesen(); if(!y || !y.ja) root.location.reload(); });
    var x=lesen();
    if(x && x.ja){ laden(); return; }
    aufraeumen();                                                             // Google schreibt seine Cookies beim Verlassen der Seite noch einmal, darum auch nach dem Neuladen
    if(!x && !nurKnopf) zeigen(false);
  }
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded', los); else los();
})(window);
