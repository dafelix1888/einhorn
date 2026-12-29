// Schatzweg weitersagen (Felix, 28.12.: „generell sollte es immer eine Möglichkeit geben, Schatzweg weiterzuempfehlen, via WhatsApp etc.“, UNICORN-486).
// Ein Baustein für alle Eltern-Seiten, die Startseite und die Landingpages: steht in der Fußzeile, größer nach der Tour und nach der Party.
// Nie in der Kinder-Ansicht (spiel.html, wichtel-kind.html). Erst der Tipp auf WhatsApp oder E-Mail öffnet die App, vorher geht nichts hinaus.
// Der Text enthält nie Namen, Adresse oder Datum einer Party. Der Link trägt nur die Herkunft (wie beim Wichtel, UNICORN-233), damit Marketer Empfehlungen zählt.
// Einbau: Knopf mit data-weitersagen="<ort>", optional data-ws-thema="<thema>". Ohne Skript bleibt der Knopf versteckt ([hidden]).
(function(root){
  'use strict';
  var d=root.document, BASIS='https://schatzweg.de/';
  var THEMEN={einhorn:'die Einhorn-Schatzsuche', piraten:'die Piraten-Schatzsuche', dino:'die Dino-Schatzsuche', ritter:'die Ritter-Schatzsuche', wichtel:'die Wichtelgeschichten'};
  var NACHHER={'nach-party':1, 'tour-ende':1};
  function thema(k){
    var t=k && k.getAttribute('data-ws-thema') || (/[?&]thema=([a-z0-9-]+)/.exec(root.location.search)||[])[1] || (/^\/(einhorn|piraten|dino|ritter|wichtel)(\/|$)/.exec(root.location.pathname)||[])[1] || (/^\/app\/wichtel/.test(root.location.pathname) ? 'wichtel' : '');
    return THEMEN.hasOwnProperty(t) ? t : '';
  }
  function link(ort, t){ return BASIS+(t ? t+'/' : '')+'?utm_source=empfehlung&utm_campaign=weitersagen&utm_content='+encodeURIComponent(ort||'fuss'); }
  function text(ort, t){
    if(t==='wichtel') return 'Kennt ihr '+THEMEN.wichtel+' von Schatzweg? Acht kleine Geschichten mit Wichtel Bommi für die Adventszeit:';
    if(NACHHER[ort]) return 'Wir hatten gerade eine Schatzsuche durch unsere eigene Straße. Adresse eintippen, alles ausdrucken, losgehen. Das geht auch bei euch:';
    return (t ? 'Kennt ihr '+THEMEN[t]+' von Schatzweg?' : 'Kennt ihr Schatzweg?')+' Eure Straße wird zur Schatzkarte für den Kindergeburtstag: Adresse eintippen, alles ausdrucken, losgehen.';
  }
  function melden(ort, weg, t){ try{ if(root.marketer && root.marketer.track) root.marketer.track('schatzweg_shared', {ort:ort, weg:weg, thema:t||'alle'}); }catch(e){} }

  // Farben kommen von der Seite (basis.css), mit Ersatzwerten für Seiten ohne sie
  var STIL='.ws-dlg{border:0;border-radius:24px;padding:24px 20px 20px;max-width:25rem;width:calc(100% - 32px);box-sizing:border-box;background:var(--flaeche,var(--karte,#1F1929));color:var(--text,#F5F2FA);font-family:inherit;box-shadow:0 24px 60px var(--schatten-f,rgba(0,0,0,.4))}'+
    '.ws-dlg::backdrop{background:var(--schleier,rgba(8,5,16,.6))}.ws-dlg h2{margin:0 40px 8px 0;font-size:1.35rem;line-height:1.2}.ws-dlg .ws-text{margin:0 0 16px;font-size:.95rem;line-height:1.45;opacity:.82}'+
    '.ws-dlg .ws-l{display:grid;gap:10px}.ws-dlg .ws-l a,.ws-dlg .ws-l button{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:52px;padding:10px 18px;border-radius:999px;border:1.5px solid color-mix(in srgb,currentColor 34%,transparent);background:none;color:inherit;font:inherit;font-weight:700;text-decoration:none;text-align:left;cursor:pointer}'+
    '.ws-dlg .ws-l .ws-voll{background:var(--ws-voll,var(--akzent,#A78BFA));color:var(--ws-auf,var(--auf-akzent,#160C2B));border-color:transparent}.ws-dlg svg{flex:none;width:22px;height:22px}'+
    '.ws-dlg .ws-zu{position:absolute;right:12px;top:12px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}'+
    '.ws-dlg :focus-visible,.ws-fuss:focus-visible{outline:3px solid currentColor;outline-offset:2px}.ws-dlg .ws-ok{margin:12px 0 0;min-height:1.4em;font-size:.92rem;text-align:center}'+
    '.ws-fuss{font:inherit;color:inherit;background:none;border:0;padding:0 8px;min-height:44px;cursor:pointer;text-decoration:underline;display:inline-flex;align-items:center}@media(max-width:480px){.ws-punkt{display:none}}'+
    '@media(max-width:599px){.ws-dlg{margin:auto auto 0;width:100%;max-width:100%;border-radius:26px 26px 0 0;padding-bottom:calc(22px + env(safe-area-inset-bottom))}}';
  function svg(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; }
  var ZEICHEN={blase:svg('<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 11h6M9 14h4"/>'), brief:svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
    kette:svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>'), mehr:svg('<path d="M12 15V4M8 7.5L12 3.5l4 4"/><path d="M5 12v7h14v-7"/>'), zu:svg('<path d="M6 6l12 12M18 6L6 18"/>')};
  var dlg=null, stand=null;
  function bauen(){
    var s=d.createElement('style'); s.textContent=STIL; d.head.appendChild(s);
    dlg=d.createElement('dialog'); dlg.className='ws-dlg'; dlg.setAttribute('aria-labelledby','ws-titel');
    dlg.innerHTML='<button type="button" class="ws-zu" aria-label="Schließen">'+ZEICHEN.zu+'</button><h2 id="ws-titel">Schatzweg weitersagen</h2><p class="ws-text"></p>'+
      '<div class="ws-l"><a class="ws-voll" data-weg="whatsapp" target="_blank" rel="noopener">'+ZEICHEN.blase+'WhatsApp</a><a data-weg="mail">'+ZEICHEN.brief+'E-Mail</a><button type="button" data-weg="link">'+ZEICHEN.kette+'Link kopieren</button>'+
      (root.navigator.share ? '<button type="button" data-weg="menue">'+ZEICHEN.mehr+'Andere App</button>' : '')+'</div><p class="ws-ok" role="status"></p>';
    dlg.addEventListener('click', function(e){
      if(e.target===dlg || e.target.closest('.ws-zu')){ dlg.close(); return; }
      var k=e.target.closest('[data-weg]'); if(!k || !stand) return; var w=k.getAttribute('data-weg'); melden(stand.ort, w, stand.thema);
      if(w==='menue'){ root.navigator.share({title:'Schatzweg', text:stand.text, url:stand.link})['catch'](function(){}); return; }
      if(w==='link'){ var ok=dlg.querySelector('.ws-ok'), zeig=function(){ ok.textContent=stand.link; };
        try{ root.navigator.clipboard.writeText(stand.text+' '+stand.link).then(function(){ ok.textContent='Text mit Link kopiert.'; }, zeig); }catch(x){ zeig(); } }
    });
    d.body.appendChild(dlg);
  }
  function oeffnen(ort, t){
    if(!dlg) bauen();
    var tx=text(ort, t), l=link(ort, t), ganz=tx+' '+l; stand={ort:ort, thema:t, text:tx, link:l};
    dlg.querySelector('.ws-text').textContent='„'+tx+'“'; dlg.querySelector('.ws-ok').textContent='';
    dlg.querySelector('[data-weg="whatsapp"]').href='https://wa.me/?text='+encodeURIComponent(ganz);
    dlg.querySelector('[data-weg="mail"]').href='mailto:?subject='+encodeURIComponent('Schatzsuche für den Kindergeburtstag')+'&body='+encodeURIComponent(ganz);
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
  }
  d.addEventListener('click', function(e){ var k=e.target.closest && e.target.closest('[data-ws-feedback]'); if(k && feedbackGeht()) root.Konto.meinung({wo:'fuss', thema:thema(k)||'einhorn'}); });
  d.addEventListener('click', function(e){ var k=e.target.closest && e.target.closest('[data-weitersagen]'); if(!k) return; e.preventDefault(); oeffnen(k.getAttribute('data-weitersagen')||'fuss', thema(k)); });
  // Fußzeile: überall, wo Impressum und Datenschutz stehen. „Feedback“ steht auf den Seiten für die feiernden Eltern daneben (UNICORN-520),
  // wenn der Server da ist. Nicht auf der Übersicht (dort im Menü, ueb-menue.js), nicht bei Gästen und nicht bei Bommi: Dort gibt es eigene Fragen.
  var FEEDBACK=/\/app\/(planer|party|papier|vorlesen|bereit)(\.html)?$/;
  function feedbackGeht(){ try{ return FEEDBACK.test(root.location.pathname) && !!(root.Konto && root.Konto.meinung && root.Konto.aktiv()); }catch(e){ return false; } }
  function fuss(){
    [].forEach.call(d.querySelectorAll('nav[aria-label="Rechtliches"]'), function(n){
      if(n.querySelector('[data-weitersagen]')) return; var k=d.createElement('button'); k.type='button'; k.className='ws-fuss'; k.setAttribute('data-weitersagen','fuss'); k.textContent='Weitersagen';
      var punkt=/·/.test(n.textContent); if(punkt) n.appendChild(d.createTextNode(' · ')); n.appendChild(k);
      if(!feedbackGeht()) return; var f=d.createElement('button'); f.type='button'; f.className='ws-fuss'; f.setAttribute('data-ws-feedback',''); f.textContent='Feedback';
      if(punkt){ var z=d.createElement('span'); z.className='ws-punkt'; z.textContent=' · '; n.appendChild(z); } n.appendChild(d.createTextNode(' ')); n.appendChild(f);   // am Handy steht „Feedback“ in der zweiten Zeile, dort ohne Punkt
    });
    [].forEach.call(d.querySelectorAll('[data-weitersagen][hidden]'), function(k){ k.hidden=false; });
    if(!d.getElementById('ws-stil')){ var s=d.createElement('style'); s.id='ws-stil'; s.textContent=STIL.slice(STIL.indexOf('.ws-fuss{'), STIL.indexOf('@media(max-width:599px)')); d.head.appendChild(s); }
  }
  root.Weitersagen={oeffnen:oeffnen, link:link, text:text, fuss:fuss, THEMEN:THEMEN};
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded', fuss); else fuss();
})(window);
