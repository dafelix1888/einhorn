// Einwilligung für Google (UNICORN-502, Auftrag Felix, 28.12.2026; Ausnahme zu ADR-24). Der Google Tag Manager lädt erst NACH „Zustimmen“, vorher geht
// nichts an Google (§ 25 TDDDG; VG Hannover, 10 A 5385/22: auch der Tag Manager selbst braucht die Einwilligung).
// Nur auf den öffentlichen Seiten (Startseite, Landingpages, Ideen): <script src="/app/einwilligung.js" defer></script>.
// Nie in der App: Dort stehen Namen, Adressen und geheime Links. app/datenschutz.html lädt die Datei mit data-nur="einstellungen",
// dann gibt es dort nur den Knopf „Cookie-Einstellungen“, nie den Tag Manager. tests/einwilligung.test.cjs prüft beides.
// Die Wahl liegt nur auf dem Gerät: localStorage „sj.einwilligung“ = {v, ja, am}. Kommt in den Container ein neuer Zweck oder Anbieter dazu:
// Text hier und in app/datenschutz.html (Abschnitt 6) ändern und FASSUNG um 1 erhöhen, dann fragt der Banner alle neu.
// Fassung 2 (UNICORN-527, LEG-25): Das Ja gilt auch für die eigene Statistik. Dann darf m.js von Marketer die Zufallszahl „mk_aid“ halten
// (marketer.einwilligung(true), docs/integration.md im Repo Marketer). Ohne Ja, nach Nein und beim Widerruf wird sie gelöscht.
// tests/einwilligung-kennung.test.cjs prüft das.
(function(root){
  'use strict';
  var CONTAINER='GTM-KZDKHNZJ', FASSUNG=2, FELD='sj.einwilligung', MONATE=12;
  var d=root.document, ich=d.currentScript, nurKnopf=!!(ich && ich.getAttribute('data-nur')==='einstellungen');
  if(!/^(www\.)?schatzweg\.de$/.test(root.location.hostname) && !root.EINWILLIGUNG_TEST) return;   // nicht lokal, nicht in Tests, nicht auf der GitHub-Kopie

  var geladen=false, box=null, vorher=null, merk=null;
  function lesen(){
    var x=merk; try{ x=JSON.parse(root.localStorage.getItem(FELD)) || merk; }catch(e){}
    if(!x || x.v!==FASSUNG || typeof x.ja!=='boolean') return null;
    var bis=new Date(x.am); bis.setMonth(bis.getMonth()+MONATE);
    return bis>new Date() ? x : null;                                        // nach einem Jahr neu fragen (auch bei unlesbarem Datum)
  }
  // ---------- Eigene Statistik (m.js von Marketer): Einwilligung weitergeben ----------
  // m.js steht vor dieser Datei im Dokument (beide defer), also ist window.marketer meist schon da. Sonst gleich beim Laden der Seite.
  function messung(ja){
    var m=root.marketer;
    if(m && typeof m.einwilligung==='function'){ try{ m.einwilligung(ja); }catch(e){} }
    else if(ja && d.querySelector('script[src*="/track/m.js"]')) root.addEventListener('load', function(){ if(root.marketer && root.marketer.einwilligung && (lesen()||{}).ja) root.marketer.einwilligung(true); }, {once:true});
    if(!ja){ try{ root.localStorage.removeItem('mk_aid'); }catch(e){} }    // auch auf Seiten ohne m.js (Datenschutz, Einstellungen)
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
    messung(false);
  }

  // ---------- Banner: beide Knöpfe gleich groß und gleich auffällig, nichts vorausgewählt ----------
  // Kurz (UNICORN-512): Vorher verdeckte er am Handy 41 % des Bildschirms und auf den Landingpages den Hauptknopf. Was Google bekommt, wozu,
  // dass es freiwillig und jederzeit zu ändern ist (das muss man vor dem Ja wissen, Art. 7 Abs. 3 DSGVO), und die Links stehen gleich da; der Rest des alten Textes steht hinter „Mehr dazu“. Am Rechner eine Karte unten rechts.
  // Verdeckt er den Hauptknopf einer Landingpage, zeigt ihre Leiste (.bleib, MAR-188) ihn direkt über dem Banner (Klasse ew-knopf am <html>).
  var STIL='.ew{position:fixed;left:0;right:0;bottom:0;z-index:55;box-sizing:border-box;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:var(--karte);color:var(--text);border-top:1px solid var(--linie);box-shadow:0 -8px 28px rgba(0,0,0,.18);font-size:.84rem;line-height:1.35;text-align:left;max-height:100vh;overflow:auto}'+
    '.ew[hidden]{display:none}.ew>div{max-width:46rem;margin:0 auto}.ew h2{display:inline;margin:0;font:inherit;font-weight:800;color:inherit}.ew-t{margin:0 0 8px}.ew a,.ew-mehr{color:inherit;text-decoration:underline;padding:10px 0}'+
    '.ew-mehr{font:inherit;background:none;border:0;margin:-10px 0;cursor:pointer}'+
    '@media(max-width:359px){.ew{padding-left:10px;padding-right:10px;line-height:1.3}}'+
    '@media(min-width:900px){.ew{left:auto;right:24px;bottom:24px;width:370px;padding:16px 18px 18px;border:1px solid var(--linie);border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.24)}}'+
    '.ew-offen .bleib{bottom:var(--ew-hoehe,0px);padding-bottom:10px}@media screen{.ew-offen.ew-knopf .bleib[hidden]{display:flex!important}}'+
    '@media(min-width:900px){.ew-offen .bleib{bottom:0}}'+
    '.ew-k{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ew-k button{min-height:48px;padding:10px 12px;border:1.5px solid var(--text);border-radius:999px;background:var(--text);color:var(--karte);font:inherit;font-weight:800;cursor:pointer}'+
    '.ew :focus-visible,.ew-fuss:focus-visible{outline:3px solid currentColor;outline-offset:2px}.ew-k button:focus-visible{outline-color:var(--text)}'+
    '.ew-fuss{font:inherit;color:inherit;background:none;border:0;padding:0 8px;min-height:44px;cursor:pointer;text-decoration:underline;display:inline-flex;align-items:center}'+
    '@media print{.ew,.ew-fuss{display:none}}';
  function bauen(){
    box=d.createElement('section'); box.className='ew'; box.hidden=true; box.setAttribute('aria-labelledby','ew-titel');
    box.innerHTML='<div><div class="ew-t"><h2 id="ew-titel" tabindex="-1">Cookies für die Statistik?</h2> Mit eurem Ja zählen wir mit Google Analytics und unserer eigenen Statistik, welche Seiten Eltern helfen und woher ihr zu uns kommt. Dafür speichern Google (Cookies) und wir (eine Zufallszahl) etwas auf eurem Gerät. Daten von Google gehen auch in die USA. Ohne Ja geht alles genauso. Jederzeit änderbar. '+
      '<span id="ew-rest" hidden>Wir laden dafür den Google Tag Manager. Ändern könnt ihr eure Wahl unten auf der Seite unter „Cookie-Einstellungen“. </span>'+
      '<button type="button" class="ew-mehr" aria-expanded="false" aria-controls="ew-rest">Mehr dazu</button> · <a href="/app/datenschutz.html#google">Datenschutz</a> · <a href="/app/impressum.html">Impressum</a></div>'+
      '<div class="ew-k"><button type="button" data-ew="nein">Ablehnen</button><button type="button" data-ew="ja">Zustimmen</button></div></div>';
    box.addEventListener('click', function(e){
      var k=e.target.closest('[data-ew]'); if(k){ entscheiden(k.getAttribute('data-ew')==='ja'); return; }
      var m=e.target.closest('.ew-mehr'); if(m){ var r=d.getElementById('ew-rest'); r.hidden=!r.hidden; m.textContent=r.hidden ? 'Mehr dazu' : 'Weniger'; m.setAttribute('aria-expanded', String(!r.hidden)); platz(); } });
    d.body.insertBefore(box, d.body.firstChild);                              // vorn im Dokument: mit Tastatur und Vorlesehilfe zuerst erreichbar
    root.addEventListener('resize', platz); root.addEventListener('scroll', knopfFrei, {passive:true});
  }
  // Der Banner verdeckt nie das Ende der Seite: Impressum und Datenschutz in der Fußzeile bleiben erreichbar
  function platz(){
    var an=!!(box && !box.hidden), h=an ? Math.ceil(root.innerHeight-box.getBoundingClientRect().top) : 0;
    d.body.style.paddingBottom=an ? h+'px' : ''; d.documentElement.style.setProperty('--ew-hoehe', h+'px'); d.documentElement.classList.toggle('ew-offen', an); knopfFrei();
  }
  // Liegt der Hauptknopf der Landingpage unter dem Banner? Dann steht er in der Leiste darüber, bis man zu ihm gerollt hat
  function knopfFrei(){
    var k=box && !box.hidden && d.querySelector('main:not([hidden]) [data-hauptknopf]'), r=k && k.getBoundingClientRect(), b=k && box.getBoundingClientRect();
    d.documentElement.classList.toggle('ew-knopf', !!(r && r.height && r.bottom>b.top && r.right>b.left && r.left<b.right));
  }
  function zeigen(mitFokus){
    if(!box) bauen();
    vorher=mitFokus ? d.activeElement : null; box.hidden=false; platz();
    if(mitFokus) d.getElementById('ew-titel').focus();
  }
  function entscheiden(ja){
    merken(ja); box.hidden=true; platz();
    if(vorher && vorher.focus) vorher.focus();
    if(ja){ messung(true); laden(); return; }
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
    if(x && x.ja){ messung(true); laden(); return; }
    aufraeumen();                                                             // Google schreibt seine Cookies beim Verlassen der Seite noch einmal, darum auch nach dem Neuladen
    if(!x && !nurKnopf) zeigen(false);
  }
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded', los); else los();
})(window);
