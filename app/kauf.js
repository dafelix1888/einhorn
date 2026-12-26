// Kauf in der Party-Übersicht (UNICORN-407, Bauplan docs/bezahlung.md Abschnitte 1, 6 und 7).
//
//  * Sichtbar nur, wenn die Function `zahlung` auf {"aktion":"stand"} mit bezahlung "test" oder "an" und mindestens
//    einem Produkt mit Betrag antwortet. Bei "aus", ohne Netz, ohne Server oder bei jedem Fehler: nichts, kein Preis, kein Hinweis.
//  * Kein Preis im Code: Betrag und Währung kommen immer aus `stand`.
//  * Kaufen: erst anmelden und die Party sichern, dann `checkout_started` (MAR-61) und Sprung zur Kasse.
//  * Zurück von der Kasse (#gekauft): die App liest `kaeufe` beim Server und vertraut nie der Adresse.
//    Erst bei status "bezahlt" steht „Danke, ist freigeschaltet“ mit dem Download da.
// Wort für das Produkt (Wortliste, HPM-2 B1): „Druckmappe“; „Druckpaket“ bleibt gesperrt.
//
// Tour verkaufen (UNICORN-436, Server UNICORN-435): `stand` nennt das Produkt `tour` mit `themen` und Stichtag `ab`.
//  * Eine Party braucht den Kauf nur, wenn ihre Schatzsuche in `themen` steht und sie ab dem Stichtag angelegt wurde
//    (`party.erstellt` im Gerät; ohne Datum: frei, wie beim Server). Einhorn und Wichtel stehen nie in `themen`.
//  * Preis vor dem Planen: `Kauf.preisZeigen()` auf der Seite des Abenteuers und am Anfang des Planers.
//  * Kaufen in der Party-Übersicht (`Kauf.tourHtml()`), danach `party.tourFrei`, das mit der Party zu jedem Gerät geht.
//  * Im Spiel: Station 1 frei, danach `Kauf.tourGesperrt()`. Ohne Netz zählt der zuletzt gelesene `stand`.
(function(root){
  'use strict';
  var NAMEN={
    druck_pdf:{ name:'Druckmappe', text:'Alle Blätter fertig gesetzt als PDF: Bilder, Rätsel, Schilder und Urkunden. Ihr druckt sie nur noch aus.', laden:'Druckmappe herunterladen' },
    paket_post:{ name:'Druckmappe per Post', text:'Dieselben Blätter fertig gedruckt, als Paket zu euch nach Hause.', laden:null },
    tour:{ name:'Tour', text:'', laden:null }
  };
  var DRUCK=['druck_pdf','paket_post'], MERK='sj.zahlung.stand';
  var stand=null, kaeufe=[], fehler='', fehlerBei='', warten=0, opt=null, kassePruefen=false;

  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function preis(p){ var b=Math.round(+p.betrag||0); return (b/100).toFixed(2).replace('.', ',')+(String(p.waehrung||'eur').toLowerCase()==='eur' ? ' €' : ' '+String(p.waehrung).toUpperCase()); }
  function uuid(){ if(root.crypto && crypto.randomUUID) return crypto.randomUUID(); var h=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)),function(b){ return ('0'+b.toString(16)).slice(-2); }).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+((parseInt(h[16],16)&3)|8).toString(16)+h.slice(17,20)+'-'+h.slice(20,32); }
  // Nur Produkte, die wir kennen und die einen Betrag ab 2,99 € haben (STRAT-8). Alles andere wird nicht gezeigt.
  function alle(st){
    st=st===undefined ? stand : st;
    if(!st || (st.bezahlung!=='test' && st.bezahlung!=='an') || !Array.isArray(st.produkte)) return [];
    return st.produkte.filter(function(p){ return p && NAMEN[p.id] && Math.round(+p.betrag)>=299; });
  }
  function liste(x){ return Array.isArray(x) ? x : []; }
  // Druckmappe: nicht einzeln, wenn sie in der Tour steckt (produkte.enthaelt, STRAT-8) und diese Party die Tour braucht
  function produkte(){
    var t=tourFuer(thema(), party()), mit=t && liste(t.enthaelt).indexOf('druck_pdf')>=0;
    return alle().filter(function(p){ return DRUCK.indexOf(p.id)>=0 && !(mit && p.id==='druck_pdf' && !gekauft('druck_pdf')); });
  }
  function offen(){ return produkte().length>0 || !!tourFuer(thema(), party()); }
  function thema(){ return opt && opt.thema || ''; }
  function party(){ return opt && opt.party ? opt.party() : null; }
  function partyId(){ var p=party(); return p && p.server && p.server.id || null; }
  function gekauft(id){
    var pid=partyId(), k=kaeufe.filter(function(k){ return k && k.produkt===id && k.status==='bezahlt' && (!k.party_id || k.party_id===pid); })[0] || null;
    if(!k && id==='druck_pdf'){ var t=alle().filter(function(p){ return p.id==='tour'; })[0]; if(t && liste(t.enthaelt).indexOf('druck_pdf')>=0) k=gekauft('tour'); }   // Download aus der Tour
    return k;
  }

  // ---------- Tour (UNICORN-436) ----------
  function merken(j){ try{ localStorage.setItem(MERK, JSON.stringify(j)); }catch(e){} }
  function gemerkt(){ try{ var j=JSON.parse(localStorage.getItem(MERK)||'null'); return j && typeof j==='object' ? j : null; }catch(e){ return null; } }
  function abMs(p){ return p && p.ab ? Date.parse(String(p.ab).slice(0,10)+'T00:00:00+01:00') : NaN; }
  // Das Produkt `tour`, wenn diese Party (oder eine neue, wenn noch keine da ist) es kaufen muss. Sonst null.
  function tourFuer(th, p, st){
    var t=alle(st).filter(function(x){ return x.id==='tour'; })[0];
    if(!t || !th || liste(t.themen).indexOf(th)<0) return null;
    if(p && p.tourFrei) return null;                                  // gekauft oder vom Server als frei gemeldet
    var ab=abMs(t); if(!isFinite(ab)) return t;
    var an=p ? Date.parse(p.erstellt||'') : Date.now();
    if(p && !isFinite(an)) return null;                               // Party ohne Datum: frei, wie beim Server
    return an<ab ? null : t;
  }
  function tourPreisSatz(t){ return preis(t)+' je Party, für alle Kinder zusammen'; }
  var standHolen=null;
  function standLaden(){
    var K=konto(); if(!K) return Promise.resolve(null);
    return standHolen || (standHolen=K.zahlung({aktion:'stand'}).then(function(j){ j=j && typeof j==='object' ? j : null; merken(j); return j; }, function(){ return null; }));
  }
  function lesen(th){ try{ return root.Party && Party.lesen ? Party.lesen(th) : null; }catch(e){ return null; } }
  // Preis vor dem Planen: el bekommt den Satz, fakt (Preis-Wort aus index.json) wird dann ausgeblendet. Sonst bleibt alles, wie es ist.
  function preisZeigen(el, th, fakt){
    if(!el) return Promise.resolve(false);
    return standLaden().then(function(st){
      var t=tourFuer(th, lesen(th), st); if(!t) return false;
      el.innerHTML='<b>'+esc(tourPreisSatz(t))+'.</b> <span>Station 1 probiert ihr vorher kostenlos aus. Material kommt getrennt dazu, ganz nach eurem Weg.</span>';
      el.hidden=false; if(fakt) fakt.hidden=true; return true;
    });
  }
  // Spiel: true = ab Station 2 erst nach dem Kauf. Ohne Antwort vom Server zählt der zuletzt gelesene Stand.
  function tourGesperrt(th){
    var st=stand || gemerkt(); if(!st) return false;
    var p=lesen(th); return !!tourFuer(th, p, st);
  }
  function freiMerken(wie){
    var p=party(); if(!p || p.fremd) return;
    if(wie ? p.tourFrei===wie : !p.tourFrei) return;
    if(wie) p.tourFrei=wie; else delete p.tourFrei;
    try{ if(root.Party && Party.speichern) Party.speichern(p); if(root.Konto && Konto.merken) Konto.merken(thema()); }catch(e){}
  }
  function tourKarte(){
    var t=alle().filter(function(x){ return x.id==='tour'; })[0], th=thema(), p=party(); if(!t || !th || liste(t.themen).indexOf(th)<0 || !p) return '';
    var k=gekauft('tour');
    if(k || p.tourFrei==='gekauft') return '<section class="kauf-tour" id="tour" aria-label="Tour"><div class="kauf-karte gekauft" data-produkt="tour"><div class="kauf-danke" role="status"><b>Danke, ist freigeschaltet.</b><span>Die ganze Tour für eure Party, alle Stationen.</span></div></div></section>';
    if(!tourFuer(th, p)) return '';
    return '<section class="kauf-tour" id="tour" aria-label="Tour"><h2>Tour freischalten</h2><div class="kauf-karte" data-produkt="tour">'+
      '<p class="kauf-text"><b>'+esc(tourPreisSatz(t))+'.</b> Station 1 könnt ihr jetzt schon spielen. Ab Station 2 ist die Tour noch nicht freigeschaltet.</p>'+
      '<label class="kauf-haken"><input type="checkbox" data-kauf-widerruf="tour"><span>Ihr wollt die Tour sofort freischalten. Damit endet euer Widerrufsrecht, sobald sie freigeschaltet ist.</span></label>'+
      '<button type="button" class="knopf breit kauf-knopf" data-kauf="tour">Tour kaufen · '+esc(preis(t))+'</button>'+
      (warten && warten.tour ? '<p class="leise klein kauf-satz" role="status">Die Zahlung wird bestätigt. Einen Moment …</p>' : '')+
      (fehler && fehlerBei==='tour' ? '<p class="kauf-fehler" role="alert">'+esc(fehler)+'</p>' : '')+'</div></section>';
  }
  function konto(){ return root.Konto && Konto.aktiv && Konto.aktiv() && Konto.zahlung ? Konto : null; }

  // Schalter und Käufe holen. Gibt true, wenn sich etwas am Bild ändert.
  function laden(){
    var K=konto(); if(!K) return Promise.resolve(false);
    var vorher=html()+tourKarte();
    return K.zahlung({aktion:'stand'}).then(function(j){ stand=j && typeof j==='object' ? j : null; merken(stand); }, function(){ stand=null; })
      .then(function(){
        var pid=partyId(), mitTour=alle().some(function(p){ return p.id==='tour' && liste(p.themen).indexOf(thema())>=0; });
        if((!offen() && !mitTour) || !pid || !K.angemeldet() || !K.kaeufe) { kaeufe=[]; return; }
        return K.kaeufe(pid).then(function(l){ kaeufe=Array.isArray(l) ? l : [];
          if(gekauft('tour')) freiMerken('gekauft');
          else if(!kaeufe.some(function(k){ return k && k.produkt==='tour' && k.status==='offen'; }) && (party()||{}).tourFrei==='gekauft') freiMerken(null);   // erstattet: wieder gesperrt
        }, function(){ kaeufe=[]; });
      })
      .then(function(){ return html()+tourKarte()!==vorher; });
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
      (warten && !warten.tour ? '<p class="leise klein kauf-satz" role="status">Die Zahlung wird bestätigt. Einen Moment …</p>' : '')+
      (fehler && fehlerBei!=='tour' ? '<p class="kauf-fehler" role="alert">'+esc(fehler)+'</p>' : '');
  }

  function kaufen(id, knopf){
    var K=konto(), p=(id==='tour' ? [tourFuer(thema(), party())] : produkte()).filter(function(x){ return x && x.id===id; })[0]; if(!K || !p) return;
    fehlerBei=id;
    var karte=knopf && knopf.closest ? knopf.closest('.kauf-karte') : null, haken=(karte || document).querySelector('[data-kauf-widerruf="'+id+'"]');
    if(haken && !haken.checked){ fehler='Bitte zuerst das Häkchen setzen.'; neu(); return; }
    var mitHaken=!!haken;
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
      if(K.mkMelden) K.mkMelden('checkout_started', {produkt:p.id==='tour' ? 'abenteuer:'+thema() : p.id, betrag:Math.round(+p.betrag), waehrung:String(p.waehrung||'eur'), checkout_id:cid});   // MAR-61, Tour als abenteuer:<thema> (UNICORN-436)
      return K.zahlung({aktion:'kasse', produkt:p.id, party_id:pid, checkout_id:cid, widerruf_ok:mitHaken ? true : undefined}, true);
    }).then(function(j){
      if(j && j.kostenlos===true){ if(knopf) knopf.disabled=false; if(p.id==='tour') freiMerken('kostenlos'); neu(); return; }   // Server: diese Party ist frei (vor dem Stichtag)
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
  // kassePruefen: 'tour' nach #gekauft-tour, sonst 'druck' (#gekauft)
  function nachKasse(n){
    var tour=kassePruefen==='tour';
    warten=0;
    if(tour ? (gekauft('tour') || !tourFuer(thema(), party())) : (!produkte().length || produkte().some(function(p){ return gekauft(p.id); }))) return;
    fehlerBei=tour ? 'tour' : '';
    if(n<=0){ fehler='Die Zahlung ist noch nicht bestätigt. Schaut in ein paar Minuten noch einmal hier.'; neu(); return; }
    warten=tour ? {tour:1} : 1; neu();
    setTimeout(function(){ laden().then(function(){ nachKasse(n-1); neu(); }); }, (opt && opt.warteMs) || 2000);
  }

  function start(o){
    opt=o; kassePruefen=/^#gekauft-tour\b/.test(location.hash) ? 'tour' : /^#gekauft\b/.test(location.hash) ? 'druck' : '';
    document.addEventListener('click', function(ev){
      var t=ev.target.closest && ev.target.closest('[data-kauf],[data-kauf-download]'); if(!t) return;
      if(t.hasAttribute('data-kauf')) kaufen(t.getAttribute('data-kauf'), t);
      else download(t.getAttribute('data-kauf-download'), t);
    }, true);   // vor dem Klick-Handler der Seite, der neu zeichnen kann
    document.addEventListener('change', function(ev){ if(ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-kauf-widerruf') && fehler){ fehler=''; var f=document.querySelector('.kauf-fehler'); if(f) f.remove(); } });
    return laden().then(function(geaendert){ if(geaendert) neu(); if(kassePruefen) nachKasse(5); });
  }

  root.Kauf={start:start, laden:laden, html:html, offen:offen, tourHtml:tourKarte, preisZeigen:preisZeigen, tourGesperrt:tourGesperrt, standLaden:standLaden, NAMEN:NAMEN};
})(this);
