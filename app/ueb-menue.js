// Übersicht, Baustein „menue“: Suche in der Kopfzeile, Menü links (am Handy als Leiste unten) und die Seite „Alle Abenteuer“
// (UNICORN-428, UNICORN-429). Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft
// den Baustein auf, sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter) liest er über U.
// Das Menü steht statisch in app/index.html (nav.menue): „Start“ (#/), „Alle Abenteuer“ (#/alle), „Meine Abenteuer“ (#/meine),
// „Einstellungen“ (eigene Seite einstellungen.html, UNICORN-433). Eine offene Tour steht nie im Menü, nur in der Mitte (UNICORN-429).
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
    '/* Menü links (UNICORN-429): nur die vier Punkte, ganz unten Impressum und Datenschutz */\n'+
    '.menue{display:flex;flex-direction:column;gap:4px;padding:12px 8px}\n'+
    '.mn-punkt{display:flex;align-items:center;gap:14px;min-height:48px;padding:0 14px;border-radius:10px;border:0;background:none;color:var(--leise);font:inherit;font-weight:700;font-size:1rem;text-decoration:none;text-align:left;width:100%;cursor:pointer}\n'+
    '.mn-punkt svg{width:24px;height:24px;flex:0 0 auto}\n'+
    '.mn-punkt:hover{background:var(--hover);color:var(--text)}\n'+
    '.mn-punkt[aria-current=page]{background:var(--hover);color:var(--text)}\n'+
    '.mn-luft{flex:1}\n'+
    '.mn-recht{margin:4px 0 0;padding:0 6px;color:var(--leise);font-size:.85rem}\n'+
    '.mn-recht a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:inherit}\n'+
    '/* Handy: dieselben vier Punkte als Leiste unten, jeder mindestens 44 px hoch; der Inhalt endet über der Leiste */\n'+
    '@media (max-width:820px){\n'+
    '  html,body{height:auto}\n'+
    '  body{min-height:100%;padding-bottom:calc(68px + env(safe-area-inset-bottom))}\n'+
    '  .menue{position:fixed;left:0;right:0;bottom:0;z-index:40;flex-direction:row;gap:2px;padding:4px 6px calc(4px + env(safe-area-inset-bottom));border-radius:0;background:var(--bg);border-top:1px solid var(--linie)}\n'+
    '  .mn-punkt{flex:1 1 0;min-width:0;flex-direction:column;justify-content:center;gap:3px;min-height:56px;padding:4px 1px;font-size:11px;letter-spacing:-.02em;text-align:center;white-space:nowrap}\n'+
    '  .mn-punkt span{max-width:100%;overflow:hidden;text-overflow:ellipsis}\n'+
    '  .mn-punkt[aria-current=page]{background:none;color:var(--text)}\n'+
    '  .mn-luft,.mn-recht{display:none}\n'+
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
    '.leer{color:var(--leise);font-size:.92rem;margin:4px 8px 0;background:var(--karte);border-radius:10px;padding:14px}\n'+
    '.leer b{color:var(--text);display:block;margin-bottom:4px}\n'+
    '#haupt>.zustand,#haupt>.zustand-laedt{padding-inline:16px}   /* leerer Zustand in der schmalen Spalte (UNICORN-182) */\n'+
    '/* Seite „Alle Abenteuer“ und „Meine Abenteuer“ */\n'+
    '.seite-m{padding:20px 24px 32px}\n'+
    '.seite-m h1{font-size:clamp(1.6rem,4vw,2.2rem);margin:4px 0 16px}\n'+
    '.seite-m .chips{margin:0 0 18px}\n'+
    '@media (max-width:520px){ .seite-m{padding:16px} }'
});
// Das Menü selbst (UNICORN-445): eine Quelle für die Übersicht (app/index.html) und die Seite „Einstellungen“.
// Aufruf direkt hinter <nav class="menue" data-menue></nav>: UebMenue.fuellen(). Außerhalb der Übersicht führen die Punkte zu ihr.
window.UebMenue={
  html:function(){
    var hier=/\/einstellungen(\.html)?$/.test(location.pathname), v=hier ? './' : '';
    return [
      '<a class="mn-punkt" data-m="start" href="'+v+'#/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg><span>Start</span></a>',
      '<a class="mn-punkt" data-m="alle" href="'+v+'#/alle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Alle Abenteuer</span></a>',
      '<a class="mn-punkt" data-m="meine" href="'+v+'#/meine"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>Meine Abenteuer</span></a>',
      '<span class="mn-luft"></span>',
      '<a class="mn-punkt" data-m="einstellungen" href="einstellungen.html"'+(hier ? ' aria-current="page"' : '')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg><span>Einstellungen</span></a>',
      '<p class="mn-recht"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a></p>'
    ].join('');
  },
  fuellen:function(){ var n=document.querySelector('nav.menue[data-menue]'); if(n && !n.firstChild) n.innerHTML=UebMenue.html(); }
};
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], esc=U.esc, kachel=U.kachel, passt=U.passt, leerHtml=U.leerHtml, verfuegbar=U.verfuegbar;
  var CHIPS=[['alle','Alle'],['draussen','Draußen'],['drinnen','Drinnen'],['3-6','3–6 Jahre'],['6-10','6–10 Jahre']];
  // Welcher Punkt gerade offen ist: Start (#/), Alle (#/alle), Meine (#/meine). Seite des Abenteuers und Figurenseite: keiner.
  function seite(){ var h=location.hash; return /^#\/alle/.test(h) ? 'alle' : /^#\/meine/.test(h) ? 'meine' : /^#\/(abenteuer|figur)\//.test(h) ? '' : 'start'; }
  // Name bleibt bibZeichnen (index.html ruft ihn bei jedem Seitenwechsel): setzt nur den gerade offenen Punkt.
  function bibZeichnen(){
    var s=seite();
    [].forEach.call(document.querySelectorAll('.menue [data-m]'), function(a){ if(a.getAttribute('data-m')===s) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
    var m=document.querySelector('.kopfzeile .kopf-marke'); if(m){ if(s==='start') m.setAttribute('aria-current','page'); else m.removeAttribute('aria-current'); }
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
      '<div class="chips">'+CHIPS.map(function(c){ return '<button class="chip" data-f="'+c[0]+'" aria-pressed="'+(U.filter===c[0])+'">'+c[1]+'</button>'; }).join('')+'</div>'+
      '<div id="alle-kacheln"></div></div>';
    alleKacheln();
  }
  return {bibZeichnen:bibZeichnen, menueSeite:seite, alleZeigen:alleZeigen, alleKacheln:alleKacheln};
});
