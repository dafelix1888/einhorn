// Klickwege (UNICORN-25): wohin „Zuhause“ und „Zurück“ führen.
// Zuhause: Eltern mit Party → ihre Party-Übersicht, mit begonnenem Wichtel → Wichtel-Seite, alle anderen → Landingpage. Der Katalog („Alle Abenteuer“)
// ist nie Ziel von Zuhause oder Zurück, nur von eigenen Links.
// Zurück: einen Schritt zurück, wenn die vorige Seite aus der App kommt, sonst zum festen Ersatzziel.
(function(root){
  function lies(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function party(thema){ var p=lies('sj.party.'+(thema||'einhorn')); return p && p.thema ? p : null; }
  function plan(thema){ var p=lies('sj.plan.'+(thema||'einhorn')); return p && p.stationen && p.stationen.length>1 ? p : null; }
  function erstesThemaMitParty(){
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(/^sj\.party\./.test(k) && party(k.slice(9))) return k.slice(9); } }catch(e){}
    return null;
  }
  // Landingpage zum Thema (UNICORN-322): Abenteuer mit eigener Seite unter /<thema>/ stehen hier, alle anderen führen zur Startseite / (dort stehen alle, nicht nur das Einhorn).
  // Neues Abenteuer freigeschaltet? Hier eintragen; tests/klickwege.test.cjs meldet, wenn es fehlt.
  var LANDING={einhorn:'/einhorn/', piraten:'/piraten/', dino:'/dino/', ritter:'/ritter/'};
  function landing(thema, zusatz){ return (Object.prototype.hasOwnProperty.call(LANDING, thema) ? LANDING[thema] : '/')+(zusatz||''); }
  function heim(thema){
    var t=thema && party(thema) ? thema : erstesThemaMitParty();
    return t ? 'party.html?thema='+encodeURIComponent(t) : wichtel() ? 'wichtel.html' : landing(thema);
  }
  // Wichtel begonnen (nach „Los geht's“)? Dann ist die Wichtel-Seite das Zuhause, solange es keine Party gibt (UNICORN-204).
  function wichtel(){ var w=lies('sj.wichtel'); return !!(w && +w.schritt>0); }
  // Kam man von einer Seite der App (gleiche Herkunft)? Dann ist „Zurück“ im Browser richtig.
  function vonSeite(muster){ try{ return document.referrer && new URL(document.referrer).origin===location.origin && (muster||EIGENE_SEITE).test(new URL(document.referrer).pathname); }catch(e){ return false; } }
  // Zählt jede eigene Seite: die Startseite „/“ und alles in einem Ordner (/app/, /ideen/, Landingpages unter /<abenteuer>/, z. B. /wichtel/; UNICORN-236, HPM-2 A5).
  // „/“ leitete früher nur weiter und fehlte hier deshalb; seit UNICORN-440 ist sie eine richtige Seite (UNICORN-496).
  var EIGENE_SEITE=/^\/((index\.html)?$|[^\/]+\/)/;
  function zurueck(ersatz){
    if(history.length>1 && vonSeite(EIGENE_SEITE)){ history.back(); return; }
    location.href=ersatz;
  }
  // Schnellstart (UNICORN-496): ohne Party, auch wenn auf dem Gerät eine liegt. Kein Weg führt von hier in den Party-Bereich.
  // start: die Auswahl der Geschichte auf der Startseite, das Ersatzziel für „Zurück“ aus Schritt 1.
  function istSchnell(){ var q=new URLSearchParams(location.search); return q.get('schnell')==='1' || q.get('ziel')==='karten'; }
  var START='../#schnellstart';
  // Links mit data-heim bekommen das Zuhause-Ziel, Links mit data-zurueck="<Ersatz>" gehen einen Schritt zurück.
  function verdrahten(thema){
    var t=thema || new URLSearchParams(location.search).get('thema') || null;
    Array.prototype.forEach.call(document.querySelectorAll('[data-heim]'), function(a){ a.href=istSchnell() ? landing(t) : heim(t); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-zurueck]'), function(a){
      if(a.__weg) return; a.__weg=true;
      a.addEventListener('click', function(ev){ ev.preventDefault(); zurueck(a.getAttribute('data-zurueck')||heim(t)); });
    });
  }
  // Wegweiser (UNICORN-54, UNICORN-290): eine Zeile „Schritt 1 von 10 · Route“ auf dem ersten Weg (Planer, Karten, Party anlegen).
  // Reine Anzeige, keine Links: Zurück und Zuhause bleiben, wie oben beschrieben.
  var WW_CSS='.wegweiser{margin:0 0 12px;font-size:.8rem;font-weight:700;color:var(--leise,#B3A9C4);line-height:1.3}.wegweiser b{color:var(--text,#F5F2FA)}';
  var wwCss=false;
  // papier: Beim Anlegen der Party ist „Auf Papier“ gewählt, dann sind es weniger Schritte (UNICORN-506)
  function pfad(aktiv, papier){
    if(!wwCss && typeof document!=='undefined'){ wwCss=true; var st=document.createElement('style'); st.textContent=WW_CSS; document.head.appendChild(st); }
    var fp=(root.Party && (papier ? root.Party.FAHRPLAN_PAPIER : root.Party.FAHRPLAN)) || ['Route','Party'], nr=Math.max(0, fp.indexOf({party:'Party', karten:'Karten'}[aktiv]||'Route'));   // dieselben Schritte wie im Fahrplan der Übersicht
    return '<p class="wegweiser">Schritt '+(nr+1)+(fp.length>2?' von '+fp.length:'')+' · <b>'+fp[nr]+'</b></p>';
  }
  // Schnellstart (UNICORN-478): drei Schritte, auf jeder der drei Seiten dieselbe Zeile. Erledigte haben einen Haken, davor liegende sind antippbar.
  var SCHNELL=['Route planen','Ausdrucken','Tour starten'];
  var SS_CSS='.schnell{list-style:none;display:flex;gap:6px;margin:0 0 14px;padding:0}.schnell li{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:5px;font-size:.8rem;font-weight:700;line-height:1.2;color:var(--leise,#B3A9C4)}'+
    '.schnell li::before{content:"";height:5px;border-radius:99px;background:var(--linie,#2F2740)}.schnell .fertig::before,.schnell .dran::before{background:var(--akzent,#A78BFA)}.schnell .dran{color:var(--text,#F5F2FA)}.schnell a{color:inherit;text-decoration:none}'+
    '.schnell-titel{margin:0 0 10px;font-size:.95rem}.schnell-titel span{color:var(--akzent,#A78BFA);font-size:.85em}';
  var ssCss=false;
  function schnell(nr, ziele){
    if(!ssCss && typeof document!=='undefined'){ ssCss=true; var st=document.createElement('style'); st.textContent=SS_CSS; document.head.appendChild(st); }
    return '<p class="schnell-titel weg-marke ohne">Ohne Tablet <span>Schnellstart · Schritt '+nr+' von 3</span></p><ol class="schnell" aria-label="Schnellstart in drei Schritten">'+SCHNELL.map(function(x, i){
      var z=(ziele||[])[i], t=(i+1)+'. '+x; return '<li class="'+(i+1<nr ? 'fertig' : i+1===nr ? 'dran' : '')+'"'+(i+1===nr ? ' aria-current="step"' : '')+'>'+(z && i+1!==nr ? '<a href="'+z+'">'+t+'</a>' : t)+'</li>'; }).join('')+'</ol>';
  }
  // Ein Tipp auf einen erledigten Schritt ist ein Schritt zurück, wenn man genau von dort kam. Sonst würde „Zurück“ danach wieder vorwärts führen (UNICORN-496).
  if(typeof document!=='undefined') document.addEventListener('click', function(ev){
    var a=ev.target && ev.target.closest && ev.target.closest('.schnell a'); if(!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    try{ var z=new URL(a.href), r=document.referrer ? new URL(document.referrer) : null;
      if(r && history.length>1 && r.origin===z.origin && r.pathname===z.pathname && r.searchParams.get('thema')===z.searchParams.get('thema') && a.parentNode.classList.contains('fertig')){ ev.preventDefault(); history.back(); }
    }catch(e){}
  });
  root.Weg={istSchnell:istSchnell, start:START, schnell:schnell, heim:heim, landing:landing, wichtel:wichtel, party:party, plan:plan, zurueck:zurueck, vonSeite:vonSeite, verdrahten:verdrahten, themaMitParty:erstesThemaMitParty, pfad:pfad};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ verdrahten(); }); else verdrahten();
})(window);
