// Kauf in der Party-Übersicht (UNICORN-407, Bauplan docs/bezahlung.md Abschnitte 1, 6 und 7).
//
//  * Sichtbar nur, wenn die Function `zahlung` auf {"aktion":"stand"} mit bezahlung "test" oder "an" und mindestens
//    einem Produkt mit Betrag antwortet. Bei "aus", ohne Netz, ohne Server oder bei jedem Fehler: nichts, kein Preis, kein Hinweis.
//  * Kein Preis im Code: Betrag und Währung kommen immer aus `stand`.
//  * Kaufen: erst anmelden und die Party sichern, dann `checkout_started` (MAR-61) und Sprung zur Kasse.
//  * Zurück von der Kasse (#gekauft): die App liest `kaeufe` beim Server und vertraut nie der Adresse.
//    Erst bei status "bezahlt" steht „Danke, ist freigeschaltet“ mit dem Download da.
// Wort für das Produkt (Wortliste, HPM-2 B1): „Druckmappe“; „Druckpaket“ bleibt gesperrt.
(function(root){
  'use strict';
  var NAMEN={
    druck_pdf:{ name:'Druckmappe', text:'Alle Blätter fertig gesetzt als PDF: Bilder, Rätsel, Schilder und Urkunden. Ihr druckt sie nur noch aus.', laden:'Druckmappe herunterladen' },
    paket_post:{ name:'Druckmappe per Post', text:'Dieselben Blätter fertig gedruckt, als Paket zu euch nach Hause.', laden:null }
  };
  var stand=null, kaeufe=[], fehler='', warten=0, opt=null, kassePruefen=false;

  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function preis(p){ var b=Math.round(+p.betrag||0); return (b/100).toFixed(2).replace('.', ',')+(String(p.waehrung||'eur').toLowerCase()==='eur' ? ' €' : ' '+String(p.waehrung).toUpperCase()); }
  function uuid(){ if(root.crypto && crypto.randomUUID) return crypto.randomUUID(); var h=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)),function(b){ return ('0'+b.toString(16)).slice(-2); }).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+((parseInt(h[16],16)&3)|8).toString(16)+h.slice(17,20)+'-'+h.slice(20,32); }
  // Nur Produkte, die wir kennen und die einen Betrag ab 2,99 € haben (STRAT-8). Alles andere wird nicht gezeigt.
  function produkte(){
    if(!stand || (stand.bezahlung!=='test' && stand.bezahlung!=='an') || !Array.isArray(stand.produkte)) return [];
    return stand.produkte.filter(function(p){ return p && NAMEN[p.id] && Math.round(+p.betrag)>=299; });
  }
  function offen(){ return produkte().length>0; }
  function partyId(){ var p=opt && opt.party(); return p && p.server && p.server.id || null; }
  function gekauft(id){ var pid=partyId(); return kaeufe.filter(function(k){ return k && k.produkt===id && k.status==='bezahlt' && (!k.party_id || k.party_id===pid); })[0] || null; }
  function konto(){ return root.Konto && Konto.aktiv && Konto.aktiv() && Konto.zahlung ? Konto : null; }

  // Schalter und Käufe holen. Gibt true, wenn sich etwas am Bild ändert.
  function laden(){
    var K=konto(); if(!K) return Promise.resolve(false);
    var vorher=html();
    return K.zahlung({aktion:'stand'}).then(function(j){ stand=j && typeof j==='object' ? j : null; }, function(){ stand=null; })
      .then(function(){
        var pid=partyId();
        if(!offen() || !pid || !K.angemeldet() || !K.kaeufe) { kaeufe=[]; return; }
        return K.kaeufe(pid).then(function(l){ kaeufe=Array.isArray(l) ? l : []; }, function(){ kaeufe=[]; });
      })
      .then(function(){ return html()!==vorher; });
  }
  function neu(){ if(opt && opt.zeichnen) opt.zeichnen(); }

  function html(){
    var l=produkte(); if(!l.length) return '';
    var mehr=l.length>1;   // ein Produkt: der Name steht nur in der Überschrift
    return '<h2 id="kauf">Druckmappe</h2>'+
      '<p class="leise klein kauf-satz">Selbst drucken bleibt kostenlos. Das hier ist der bequeme Weg daneben.</p>'+
      l.map(function(p){
        var n=NAMEN[p.id], k=gekauft(p.id);
        if(k) return '<div class="kauf-karte gekauft" data-produkt="'+esc(p.id)+'"><div class="kauf-danke" role="status"><b>Danke, ist freigeschaltet.</b><span>'+esc(n.name)+'</span></div>'+
          (n.laden ? '<button type="button" class="knopf breit" data-kauf-download="'+esc(k.id)+'">'+esc(n.laden)+'</button>' : '<p class="leise klein">Das Paket ist bestellt. Es kommt per Post.</p>')+'</div>';
        return '<div class="kauf-karte" data-produkt="'+esc(p.id)+'">'+(mehr ? '<b class="kauf-name">'+esc(n.name)+'</b>' : '')+'<p class="kauf-text">'+esc(n.text)+'</p>'+
          (p.id==='druck_pdf' ? '<label class="kauf-haken"><input type="checkbox" data-kauf-widerruf="'+esc(p.id)+'"><span>Ihr wollt die Druckmappe sofort. Sobald ihr sie herunterladet, endet euer Widerrufsrecht.</span></label>' : '')+
          '<button type="button" class="knopf breit kauf-knopf" data-kauf="'+esc(p.id)+'">'+esc(n.name)+' kaufen · '+esc(preis(p))+'</button></div>';
      }).join('')+
      (warten ? '<p class="leise klein kauf-satz" role="status">Die Zahlung wird bestätigt. Einen Moment …</p>' : '')+
      (fehler ? '<p class="kauf-fehler" role="alert">'+esc(fehler)+'</p>' : '');
  }

  function kaufen(id, knopf){
    var K=konto(), p=produkte().filter(function(x){ return x.id===id; })[0]; if(!K || !p) return;
    var karte=knopf && knopf.closest ? knopf.closest('.kauf-karte') : null, haken=(karte || document).querySelector('[data-kauf-widerruf="'+id+'"]');
    if(haken && !haken.checked){ fehler='Bitte zuerst das Häkchen setzen.'; neu(); return; }
    fehler='';
    if(!K.angemeldet()){
      K.fenster(opt.thema, {titel:'Anmelden zum Kaufen', text:'Wir schicken euch einen Code. Der Kauf gehört dann zu eurer Party.', fertig:'Angemeldet. Tippt noch einmal auf „Kaufen“.'});
      return;
    }
    if(knopf){ knopf.disabled=true; }
    var sichern=partyId() ? Promise.resolve(true) : K.sync(opt.thema, true)['catch'](function(){ return false; });
    sichern.then(function(){
      var pid=partyId(); if(!pid) throw {status:0, text:'Die Party ist noch nicht gesichert. Bitte später noch einmal.'};
      var cid=uuid();
      if(K.mkMelden) K.mkMelden('checkout_started', {produkt:p.id, betrag:Math.round(+p.betrag), waehrung:String(p.waehrung||'eur'), checkout_id:cid});   // MAR-61
      return K.zahlung({aktion:'kasse', produkt:p.id, party_id:pid, checkout_id:cid, widerruf_ok:p.id==='druck_pdf' ? true : undefined}, true);
    }).then(function(j){
      var u=j && j.url;
      if(typeof u==='string' && /^https:\/\//.test(u)){ location.href=u; return; }
      throw {status:0};
    })['catch'](function(e){
      if(knopf) knopf.disabled=false;
      if(e && e.status===409) return laden().then(neu);      // schon gekauft: direkt der Download
      fehler=e && e.text ? e.text : e && e.status===401 ? 'Bitte meldet euch noch einmal an.' : e && e.status===403 ? 'Kaufen geht gerade nicht.' : 'Das hat nicht geklappt. Bitte später noch einmal.';
      if(e && e.status===403) stand=null;                      // Schalter inzwischen aus: Knopf verschwindet
      neu();
    });
  }
  function download(kid, knopf){
    var K=konto(); if(!K) return;
    if(knopf) knopf.disabled=true;
    K.zahlung({aktion:'download', kauf_id:kid}, true).then(function(j){
      if(knopf) knopf.disabled=false;
      if(j && typeof j.url==='string' && /^https:\/\//.test(j.url)){ location.href=j.url; return; }
      throw {};
    })['catch'](function(){ if(knopf) knopf.disabled=false; fehler='Das Herunterladen klappt gerade nicht. Bitte gleich noch einmal.'; neu(); });
  }
  // Zurück von der Kasse: ein paar Mal nachsehen, bis der Server die Zahlung kennt (Meldung des Anbieters kann dauern).
  function nachKasse(n){
    warten=0;
    if(!offen() || produkte().some(function(p){ return gekauft(p.id); })) return;
    if(n<=0){ fehler='Die Zahlung ist noch nicht bestätigt. Schaut in ein paar Minuten noch einmal hier.'; neu(); return; }
    warten=1; neu();
    setTimeout(function(){ laden().then(function(){ nachKasse(n-1); neu(); }); }, (opt && opt.warteMs) || 2000);
  }

  function start(o){
    opt=o; kassePruefen=/^#gekauft\b/.test(location.hash);
    document.addEventListener('click', function(ev){
      var t=ev.target.closest && ev.target.closest('[data-kauf],[data-kauf-download]'); if(!t) return;
      if(t.hasAttribute('data-kauf')) kaufen(t.getAttribute('data-kauf'), t);
      else download(t.getAttribute('data-kauf-download'), t);
    }, true);   // vor dem Klick-Handler der Seite, der neu zeichnen kann
    document.addEventListener('change', function(ev){ if(ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-kauf-widerruf') && fehler){ fehler=''; var f=document.querySelector('.kauf-fehler'); if(f) f.remove(); } });
    return laden().then(function(geaendert){ if(geaendert) neu(); if(kassePruefen) nachKasse(5); });
  }

  root.Kauf={start:start, laden:laden, html:html, offen:offen, NAMEN:NAMEN};
})(this);
