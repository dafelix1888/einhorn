// Übersicht, Baustein „menue“: Suche in der Kopfzeile, Menü links (am Handy als Leiste unten) und die Seite „Alle Abenteuer“
// (UNICORN-428, UNICORN-429). Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft
// den Baustein auf, sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter) liest er über U.
// Das Menü steht statisch in app/index.html (nav.menue): „Start“ (#/), „Alle Abenteuer“ (#/alle), „Meine Abenteuer“ (#/meine),
// „Einstellungen“ (eigene Seite einstellungen.html, UNICORN-433). Eine offene Tour steht nie im Menü, nur in der Mitte (UNICORN-429).
// „Feedback geben“ und „Weitersagen“ sind von hier immer erreichbar (Felix, 29.12., UNICORN-520): am Rechner unten links im Menü, am Handy
// unten rechts hinter „Mehr“ (Blatt von unten, dort auch Einstellungen, Impressum, Datenschutz). Bewusst kein schwebender Knopf: Er läge
// am Handy über Papierkorb und Hauptknopf der Karten.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'menue-1':
    '/* Kopfzeile (Schatzweg, Suche, Alle Abenteuer, Konto): basis.css und kopf.js (UNICORN-176). Die Suche steht nur hier mit in der Zeile (UNICORN-429). */\n'+
    '.kopfzeile .kopf-marke{margin-right:0}\n'+
    '.suche{display:flex;align-items:center;gap:10px;background:var(--karte);border-radius:999px;padding:0 18px;height:44px;width:min(480px,100%);min-width:0;border:2px solid transparent}\n'+
    '.suche:focus-within{border-color:var(--leise)}\n'+
    '.suche input{flex:1;background:none;border:0;color:var(--text);font:inherit;font-size:1rem;outline:none;min-width:0}\n'+
    '.suche svg{width:22px;height:22px;flex:0 0 auto}\n'+
    '.kopf-suche{flex:0 1 480px;margin:0 auto}\n'+
    '.alle-suche{display:none;width:100%;margin:0 0 14px}\n'+
    '@media (max-width:820px){ .kopf-suche{display:none} .kopfzeile .kopf-marke{margin-right:auto} .alle-suche{display:flex} }',
  'menue-2':
    '/* Menü links (UNICORN-429): drei Punkte, unten Feedback, Weitersagen, Einstellungen (UNICORN-520), ganz unten Impressum und Datenschutz */\n'+
    '.menue{display:flex;flex-direction:column;gap:4px;padding:12px 8px}\n'+
    '.mn-punkt{display:flex;align-items:center;gap:14px;min-height:48px;padding:0 14px;border-radius:10px;border:0;background:none;color:var(--leise);font:inherit;font-weight:700;font-size:1rem;text-decoration:none;text-align:left;width:100%;cursor:pointer}\n'+
    '.mn-punkt svg{width:24px;height:24px;flex:0 0 auto}\n'+
    '.mn-punkt:hover{background:var(--hover);color:var(--text)}\n'+
    '.mn-punkt[aria-current=page]{background:var(--hover);color:var(--text)}\n'+
    '.mn-luft{flex:1}\n'+
    '.mn-strich{height:1px;margin:6px 14px;background:var(--linie);flex:none}\n'+
    '.mn-mehr{display:none}\n'+
    '.mn-recht{margin:4px 0 0;padding:0 6px;color:var(--leise);font-size:.85rem}\n'+
    '.mn-recht a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:inherit}\n'+
    '/* Blatt „Mehr“ am Handy: kommt von unten wie jedes Fenster der App */\n'+
    '.mn-blatt{box-sizing:border-box;margin:auto auto 0;width:100%;max-width:100%;border:0;border-radius:26px 26px 0 0;padding:20px 16px calc(14px + env(safe-area-inset-bottom));background:var(--panel);color:var(--text)}\n'+
    '.mn-blatt::backdrop{background:var(--schleier,rgba(8,5,16,.6))}\n'+
    '.mn-blatt[open]{animation:mn-rein var(--dauer-lang,.3s) ease-out}@keyframes mn-rein{from{transform:translateY(100%)}}\n'+
    '.mn-blatt h2{margin:0 44px 10px 6px;font-size:1.35rem;line-height:1.2}\n'+
    '.mn-blatt .mn-zu{position:absolute;right:12px;top:10px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--leise);display:grid;place-items:center;cursor:pointer}.mn-blatt .mn-zu svg{width:22px;height:22px}\n'+
    '.mn-blatt .mn-zeile{display:flex;align-items:center;gap:14px;box-sizing:border-box;width:100%;min-height:60px;padding:8px 6px;border:0;border-top:1px solid var(--linie);background:none;color:var(--text);font:inherit;text-align:left;text-decoration:none;cursor:pointer}\n'+
    '.mn-blatt .mn-zeile svg{width:24px;height:24px;flex:0 0 auto;color:var(--leise)}.mn-blatt .mn-zeile b{display:block}.mn-blatt .mn-zeile small{display:block;color:var(--leise);font-size:.88rem;line-height:1.3}\n'+
    '.mn-blatt .mn-recht{display:block;margin:0;padding:6px 0 0;border-top:1px solid var(--linie);text-align:center}\n'+
    '/* Handy: drei Punkte und „Mehr“ als Leiste unten, jeder mindestens 44 px hoch; der Inhalt endet über der Leiste */\n'+
    '@media (max-width:820px){\n'+
    '  html,body{height:auto}\n'+
    '  body{min-height:100%;padding-bottom:calc(68px + env(safe-area-inset-bottom))}\n'+
    '  .menue{position:fixed;left:0;right:0;bottom:0;z-index:40;flex-direction:row;gap:2px;padding:4px 6px calc(4px + env(safe-area-inset-bottom));border-radius:0;background:var(--bg);border-top:1px solid var(--linie)}\n'+
    '  .mn-punkt{flex:1 1 0;min-width:0;flex-direction:column;justify-content:center;gap:3px;min-height:56px;padding:4px 1px;font-size:11px;letter-spacing:-.02em;text-align:center;white-space:nowrap}\n'+
    '  .mn-punkt span{max-width:100%;overflow:hidden;text-overflow:ellipsis}\n'+
    '  .mn-punkt[aria-current=page]{background:none;color:var(--text)}\n'+
    '  .menue .mn-luft,.menue .mn-recht,.menue .mn-strich,.menue .mn-weit{display:none}.mn-mehr{display:flex}\n'+
    '  body .toast{bottom:calc(80px + env(safe-area-inset-bottom))}   /* kurze Meldung über der Leiste, nicht darauf (UNICORN-541) */\n'+
    '}',
  'menue-4':
    '/* Ab hier nur die Übersicht (index.html), nicht die Seite „Einstellungen“ (UNICORN-445) */\n'+
    '/* Filter-Knöpfe (Start, Alle Abenteuer) */\n'+
    '.chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 8px 14px}\n'+
    '.chip{border:0;background:var(--karte);border-radius:999px;padding:7px 14px;font-size:.92rem;min-height:44px}\n'+
    '.chip:hover{background:var(--hover)}\n'+
    '.chip[aria-pressed=true]{background:var(--text);color:var(--panel)}\n'+
    '/* Zeile mit Bild (Meine Abenteuer, Figuren) */\n'+
    '.zeile{display:flex;gap:12px;align-items:center;padding:8px;border-radius:8px;text-decoration:none;width:100%;border:0;background:none;text-align:left}\n'+
    '.zeile:hover{background:var(--hover)}\n'+
    '.zeile img{width:48px;height:48px;border-radius:6px;flex:0 0 auto}\n'+
    '.zeile b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.zeile span{display:block;color:var(--leise);font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.zeile .txt{min-width:0}\n'+
    '.leer:not(.knopf){color:var(--leise);font-size:.92rem;margin:4px 8px 0;background:var(--karte);border-radius:10px;padding:14px}\n'+
    '.leer:not(.knopf) b{color:var(--text);display:block;margin-bottom:4px}\n'+
    '#haupt>.zustand,#haupt>.zustand-laedt{padding-inline:16px}   /* leerer Zustand in der schmalen Spalte (UNICORN-182) */\n'+
    '/* Seite „Alle Abenteuer“ und „Meine Abenteuer“ */\n'+
    '.seite-m{padding:20px 24px 32px}\n'+
    '.seite-m h1{font-size:clamp(1.6rem,4vw,2.2rem);margin:4px 0 16px}\n'+
    '.seite-m .chips{margin:0 0 18px}\n'+
    '@media (max-width:520px){ .seite-m{padding:16px} }'
});
// Das Menü selbst (UNICORN-445): eine Quelle für die Übersicht (app/index.html) und die Seite „Einstellungen“.
// Aufruf direkt hinter <nav class="menue" data-menue></nav>: UebMenue.fuellen(). Außerhalb der Übersicht führen die Punkte zu ihr.
window.UebMenue=(function(){
  'use strict';
  function svg(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; }
  var Z={ rad:svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'), blase:svg('<path d="M4 5.5h16v11h-8.5L7 20.5v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'), sagen:svg('<path d="M4 10v4l3 .6L8.5 20h3l-1.2-4.8L19 18V6L7 9.4z"/><path d="M21.5 10.5v3"/>'),
    mehr:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>', zu:svg('<path d="M6 6l12 12M18 6 6 18"/>') };
  var RECHT='<p class="mn-recht"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a></p>', blatt=null;
  function hier(){ return /\/einstellungen(\.html)?$/.test(location.pathname); }
  function html(){
    var e=hier(), v=e ? './' : '';
    return [
      '<a class="mn-punkt" data-m="start" href="'+v+'#/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg><span>Start</span></a>',
      '<a class="mn-punkt" data-m="alle" href="'+v+'#/alle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Alle Abenteuer</span></a>',
      '<a class="mn-punkt" data-m="meine" href="'+v+'#/meine"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>Meine Abenteuer</span></a>',
      '<span class="mn-luft"></span>',
      '<button type="button" class="mn-punkt mn-weit" data-mn="feedback" hidden>'+Z.blase+'<span>Feedback geben</span></button>',
      '<button type="button" class="mn-punkt mn-weit" data-weitersagen="menue" hidden>'+Z.sagen+'<span>Weitersagen</span></button>',
      '<span class="mn-strich"></span>',
      '<a class="mn-punkt mn-weit" data-m="einstellungen" href="einstellungen.html"'+(e ? ' aria-current="page"' : '')+'>'+Z.rad+'<span>Einstellungen</span></a>',
      '<button type="button" class="mn-punkt mn-mehr" data-mn="mehr" aria-haspopup="dialog"'+(e ? ' aria-current="page"' : '')+'>'+Z.mehr+'<span>Mehr</span></button>',
      RECHT
    ].join('');
  }
  // Feedback braucht den Server (UNICORN-30): ohne ihn steht der Punkt nirgends
  function feedbackGeht(){ try{ return !!(window.Konto && Konto.meinung && Konto.aktiv && Konto.aktiv()); }catch(x){ return false; } }
  function feedback(){
    var th=''; try{ for(var i=0;i<localStorage.length && !th;i++){ var m=/^sj\.party\.([a-z0-9-]+)$/.exec(localStorage.key(i)||''), p=m && JSON.parse(localStorage.getItem(m[0])||'null'); if(p && !p.fremd) th=m[1]; } }catch(x){}
    Konto.meinung({wo:'bereich', thema:th||'einhorn'});   // „bereich“: dieselbe Herkunft wie der alte Knopf, nur dort fragt das Fenster nach der Elternstimme (UNICORN-320)
  }
  function zeile(art, extra, zeichen, name, unter){ return '<'+art+' class="mn-zeile" '+extra+'>'+zeichen+'<span><b>'+name+'</b><small>'+unter+'</small></span></'+art+'>'; }
  function mehr(){
    if(!blatt){ blatt=document.createElement('dialog'); blatt.className='mn-blatt'; blatt.setAttribute('aria-labelledby','mn-blatt-t'); document.body.appendChild(blatt);
      blatt.addEventListener('click', function(ev){ if(ev.target===blatt || ev.target.closest('button,a')) blatt.close(); });   // schließt zuerst, dann öffnet sich das Fenster dahinter
      window.addEventListener('resize', function(){ if(blatt.open && innerWidth>820) blatt.close(); }); }
    blatt.innerHTML='<button type="button" class="mn-zu" aria-label="Schließen">'+Z.zu+'</button><h2 id="mn-blatt-t">Mehr</h2>'+
      (feedbackGeht() ? zeile('button', 'type="button" data-mn="feedback"', Z.blase, 'Feedback geben', 'Sterne und ein paar Worte') : '')+
      (window.Weitersagen ? zeile('button', 'type="button" data-weitersagen="menue"', Z.sagen, 'Schatzweg weitersagen', 'Per WhatsApp, E-Mail oder Link') : '')+
      zeile('a', 'href="einstellungen.html" data-m-blatt="einstellungen"'+(hier() ? ' aria-current="page"' : ''), Z.rad, 'Einstellungen', 'Aussehen, Mails und dieses Gerät')+RECHT;
    if(!blatt.open) blatt.showModal();
  }
  function bereit(){ [].forEach.call(document.querySelectorAll('.menue [data-mn="feedback"]'), function(b){ b.hidden=!feedbackGeht(); }); }
  function fuellen(){
    var n=document.querySelector('nav.menue[data-menue]'); if(!n || n.firstChild) return; n.innerHTML=html();
    document.addEventListener('click', function(ev){ var b=ev.target.closest && ev.target.closest('[data-mn]'), a=b && b.getAttribute('data-mn'); if(a==='mehr') mehr(); else if(a==='feedback' && feedbackGeht()) feedback(); });
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', bereit); else bereit();
  }
  return {html:html, fuellen:fuellen};
})();
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], esc=U.esc, kachel=U.kachel, passt=U.passt, leerHtml=U.leerHtml, verfuegbar=U.verfuegbar;
  // Welcher Punkt gerade offen ist: Start (#/), Alle (#/alle), Meine (#/meine). Seite des Abenteuers und Figurenseite: keiner.
  function seite(){ var h=location.hash; return /^#\/alle/.test(h) ? 'alle' : /^#\/meine/.test(h) ? 'meine' : /^#\/(abenteuer|figur)\//.test(h) ? '' : 'start'; }
  // Name bleibt bibZeichnen (index.html ruft ihn bei jedem Seitenwechsel): setzt nur den gerade offenen Punkt.
  function bibZeichnen(){
    var s=seite();
    [].forEach.call(document.querySelectorAll('.menue [data-m]'), function(a){ if(a.getAttribute('data-m')===s) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  }
  // ---------- Seite „Alle Abenteuer“ (#/alle): alle Kacheln, Filter, am Handy die Suche oben ----------
  function alleKacheln(){
    var el=$('alle-kacheln'); if(!el) return alleZeigen();
    var l=U.THEMEN.filter(passt), da=l.filter(verfuegbar), bald=l.filter(function(t){ return !verfuegbar(t); });
    var wort=($('suche') && $('suche').value.trim()) || '';
    el.innerHTML=l.length ? '<div class="kacheln">'+da.concat(bald).map(kachel).join('')+'</div>' :
      leerHtml('suche-weg', 'Nichts gefunden', U.suche ? 'Zu „'+wort+'“ gibt es noch kein Abenteuer.' : 'Zu diesem Filter gibt es noch kein Abenteuer.', 'Alle Abenteuer zeigen');
  }
  function alleZeigen(){
    var wert=($('suche') && $('suche').value) || '';
    $('haupt').innerHTML='<div class="seite-m alle">'+
      '<label class="suche alle-suche"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" data-suche placeholder="Welches Abenteuer sucht ihr?" aria-label="Abenteuer suchen" value="'+esc(wert)+'"></label>'+
      '<h1>Alle Abenteuer</h1>'+
      '<div class="chips">'+U.filterWahl().map(function(c){ return '<button class="chip" data-f="'+c[0]+'" aria-pressed="'+(U.filter===c[0])+'">'+c[1]+'</button>'; }).join('')+'</div>'+
      '<div id="alle-kacheln"></div></div>';
    alleKacheln();
  }
  return {bibZeichnen:bibZeichnen, menueSeite:seite, alleZeigen:alleZeigen, alleKacheln:alleKacheln};
});
