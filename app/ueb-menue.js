// Übersicht, Baustein „menue“: Zeile mit Suche und linke Spalte („Meine Abenteuer“) (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'menue-1':
    '/* Kopfzeile (Schatzweg, Alle Abenteuer, Konto): basis.css und kopf.js (UNICORN-176). Darunter die Zeile der Übersicht mit Start und Suche. */\n'+
    '.kopf{height:64px;display:flex;align-items:center;gap:12px;padding:8px 16px}\n'+
    '.mitte{flex:1;display:flex;justify-content:center;gap:8px;min-width:0}\n'+
    '.rund{width:48px;height:48px;border-radius:50%;border:0;background:var(--karte);display:grid;place-items:center;flex:0 0 auto}\n'+
    '.rund:hover{background:var(--hover)}\n'+
    '.suche{display:flex;align-items:center;gap:10px;background:var(--karte);border-radius:999px;padding:0 18px;height:48px;width:min(480px,100%);min-width:0;border:2px solid transparent}\n'+
    '.suche:focus-within{border-color:var(--leise)}\n'+
    '.suche input{flex:1;background:none;border:0;color:var(--text);font:inherit;font-size:1rem;outline:none;min-width:0}\n'+
    '.suche svg,.rund svg{width:22px;height:22px;flex:0 0 auto}',
  'menue-2':
    '/* Bibliothek */\n'+
    '.bib{padding:16px 8px}\n'+
    '.bib h2{font-size:1.05rem;margin:0 8px 12px;display:flex;justify-content:space-between;align-items:center}\n'+
    '.chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 8px 14px}\n'+
    '.chip{border:0;background:var(--karte);border-radius:999px;padding:7px 14px;font-size:.92rem}\n'+
    '.chip:hover{background:var(--hover)}\n'+
    '.chip[aria-pressed=true]{background:var(--text);color:#111}\n'+
    '.zeile{display:flex;gap:12px;align-items:center;padding:8px;border-radius:8px;text-decoration:none;width:100%;border:0;background:none;text-align:left}\n'+
    '.zeile:hover{background:var(--hover)}\n'+
    '.zeile img{width:48px;height:48px;border-radius:6px;flex:0 0 auto}\n'+
    '.zeile b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.zeile span{display:block;color:var(--leise);font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.zeile .txt{min-width:0}\n'+
    '.leer{color:var(--leise);font-size:.92rem;margin:4px 8px 0;background:var(--karte);border-radius:10px;padding:14px}\n'+
    '.leer b{color:var(--text);display:block;margin-bottom:4px}\n'+
    '.bib .zustand{padding:var(--raum-3) 8px} .bib .zustand b{font-size:1rem} #haupt>.zustand,#haupt>.zustand-laedt{padding-inline:16px}   /* leerer Zustand in der schmalen Spalte (UNICORN-182) */'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], countdown=U.countdown, esc=U.esc, figBild=U.figBild, figur=U.figur, figuren=U.figuren, km=U.km, leerHtml=U.leerHtml, merkliste=U.merkliste, party=U.party, partyName=U.partyName, plan=U.plan, thema=U.thema, verfuegbar=U.verfuegbar, zeigen=U.zeigen;
  // ---------- Bibliothek links ----------
  function bibZeichnen(){
    var meine=U.THEMEN.filter(function(t){ return party(t.id) || plan(t.id) || merkliste().indexOf(t.id)>=0; });
    $('bib-chips').innerHTML=[['alle','Alle'],['geplant','Partys'],['gemerkt','Gemerkt'],['figuren','Charaktere']].map(function(c){ return '<button class="chip" data-bf="'+c[0]+'" aria-pressed="'+(U.bibFilter===c[0])+'">'+c[1]+'</button>'; }).join('');
    if(U.bibFilter==='figuren'){
      var aktiv=(location.hash.match(/^#\/figur\/([a-z0-9-]+)/)||[])[1];
      $('bib-liste').innerHTML=figuren().map(function(f){
        return '<a class="zeile'+(f.id===aktiv?' an':'')+'" href="#/figur/'+f.id+'">'+figBild(f)+'<div class="txt"><b>'+esc(f.name)+'</b><span>'+esc(f.themen.map(function(t){ return t.titel; }).join(', '))+'</span></div></a>';
      }).join('');
      return;
    }
    var l=meine.filter(function(t){ return U.bibFilter==='alle' || (U.bibFilter==='geplant' ? !!(party(t.id)||plan(t.id)) : merkliste().indexOf(t.id)>=0); });
    $('bib-liste').innerHTML=l.length ? l.map(function(t){
      var p=plan(t.id);
      var pa=party(t.id);
      var sub=pa ? partyName(pa)+' · '+countdown(pa) : p ? (p.strecke ? 'Geplant · '+km(p.strecke)+(p.rundkurs?' · Rundkurs':'') : 'Geplant · drinnen') : (verfuegbar(t)?'Gemerkt · noch nicht geplant':'Gemerkt · bald verfügbar');
      return '<a class="zeile" href="'+(pa?'party.html?thema='+t.id:'#/abenteuer/'+t.id)+'"><img src="'+t.cover+'" alt=""><div class="txt"><b>'+esc(t.titel)+'</b><span>'+esc(sub)+'</span></div></a>';
    }).join('') : leerHtml(U.bibFilter==='alle' ? 'start' : 'bib-alle', 'Noch nichts hier', 'Plant eine Tour oder merkt euch ein Abenteuer mit ＋, dann taucht es hier auf.', U.bibFilter==='alle' ? 'Abenteuer aussuchen' : 'Alle zeigen');
  }
  return {bibZeichnen:bibZeichnen};
});
