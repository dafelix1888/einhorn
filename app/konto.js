// Konto: Party geschützt speichern und mit Links nach Rolle teilen (Supabase, ohne Bibliothek).
//
//  * Planen geht ohne Konto, alles bleibt im Gerät.
//  * Wer teilen will, meldet sich mit einem Code aus der E-Mail an (kein Passwort). Dann liegt die Party
//    geschützt auf dem Server, und jede Rolle bekommt einen eigenen Link mit langem Zufallsschlüssel:
//      gast         einladung.html?k=…    Termin, Treffpunkt, Abholen, Hinweis (keine Route)
//      vorausgeher  vorausgeher.html?k=…  Route und Stationen
//      spiel        spiel.html?k=…        ganze Tour fürs Tablet
//    Gäste, Vorausgeher und Tablet brauchen kein Konto. Ein Link lässt sich durch einen neuen ersetzen (sperren).
//  * Ohne Eintrag unten (URL leer) läuft alles wie bisher: Daten stecken im Link.
//
// Der Schlüssel unten ist der öffentliche „anon“-Schlüssel von Supabase. Er darf im Code stehen; geschützt wird
// über die Zugriffsregeln in server/supabase.sql.
(function(root){
  'use strict';
  var SUPABASE_URL='https://fsqnzmwuojngopffcxso.supabase.co';
  var SUPABASE_KEY='sb_publishable_mD1QtSgNGkljx0XrBMfvgQ_tL0vOGku';
  try{ if(root.KONTO_TEST){ SUPABASE_URL=root.KONTO_TEST.url; SUPABASE_KEY=root.KONTO_TEST.key; } }catch(e){}

  var SITZUNG='sj.konto', ROLLEN=['gast','vorausgeher','spiel'];
  var zustand={}, uhr={}, fehlerArt={};                              // je Thema: 'speichert' | 'gespeichert' | 'fehler'
  // Notweg: Klappt die Anmeldung aus technischen Gründen nicht (Mailversand gesperrt, Limit, Server weg),
  // läuft die App einen Tag lang wie ohne Server weiter: Daten stecken im Link, kein Anmelden nötig.
  var NOTWEG='sj.konto.notweg', CODE_ZEIT='sj.konto.code';
  function notweg(){ var t=lies(NOTWEG); return !!t && Date.now()-t<864e5; }
  function aktiv(){ return !!(SUPABASE_URL && SUPABASE_KEY) && !(notweg() && !sitzung()); }
  function technisch(e){ return !e || !e.status || e.status===429 || e.status>=500 || /not.?authori[sz]ed|over_email_send_rate_limit|rate limit/i.test((e.code||'')+' '+(e.message||'')); }
  function lies(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function schreib(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function zufall(n){ var a=new Uint8Array(n); crypto.getRandomValues(a); var s=''; for(var i=0;i<n;i++) s+=String.fromCharCode(a[i]); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function uuid(){ if(crypto.randomUUID) return crypto.randomUUID(); var h=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)),function(b){ return ('0'+b.toString(16)).slice(-2); }).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+((parseInt(h[16],16)&3)|8).toString(16)+h.slice(17,20)+'-'+h.slice(20,32); }
  function basisUrl(){ return location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''); }

  // ---------- Anfragen ----------
  function anfrage(pfad, opt){
    opt=opt||{}; var h={apikey:SUPABASE_KEY, 'Content-Type':'application/json'};
    if(opt.token) h.Authorization='Bearer '+opt.token;
    if(opt.prefer) h.Prefer=opt.prefer;
    return fetch(SUPABASE_URL.replace(/\/$/,'')+pfad, {method:opt.method||'GET', headers:h, body:opt.body!=null?JSON.stringify(opt.body):undefined}).then(function(r){
      return r.text().then(function(t){ var j=null; try{ j=t?JSON.parse(t):null; }catch(e){}
        if(!r.ok){ var f=new Error((j&&(j.fehler||j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status)); f.status=r.status; f.daten=j; f.code=j&&(j.error_code||j.code); throw f; }
        return j; });
    });
  }

  // ---------- Sitzung ----------
  function sitzung(){ var s=lies(SITZUNG); return s && s.refresh_token ? s : null; }
  function angemeldet(){ return aktiv() && !!sitzung(); }
  function sitzungMerken(j, email){
    var s={access_token:j.access_token, refresh_token:j.refresh_token, ablauf:Date.now()+((j.expires_in||3600)-60)*1000,
      email:(j.user&&j.user.email)||email||(sitzung()&&sitzung().email)||'', id:(j.user&&j.user.id)||(sitzung()&&sitzung().id)||''};
    schreib(SITZUNG, s); return s;
  }
  var erneuern=null;
  function token(){                                    // gültiges Zugriffstoken, bei Bedarf erneuert
    var s=sitzung(); if(!s) return Promise.reject(new Error('nicht angemeldet'));
    if(s.ablauf>Date.now()) return Promise.resolve(s.access_token);
    if(!erneuern) erneuern=anfrage('/auth/v1/token?grant_type=refresh_token', {method:'POST', body:{refresh_token:s.refresh_token}})
      .then(function(j){ erneuern=null; return sitzungMerken(j).access_token; }, function(e){ erneuern=null; if(e.status===400||e.status===401) schreib(SITZUNG,null); throw e; });
    return erneuern;
  }
  function codeSchicken(email){
    return anfrage('/auth/v1/otp?redirect_to='+encodeURIComponent(location.href.replace(/#.*$/,'')), {method:'POST', body:{email:email, create_user:true}});
  }
  function codePruefen(email, code){
    return anfrage('/auth/v1/verify', {method:'POST', body:{type:'email', email:email, token:code}}).then(function(j){
      neuMelden(j.user);
      return sitzungMerken(j, email);
    });
  }
  // Marketer: Stufe „Anmeldung“ (nur das Ereignis, keine E-Mail). Gilt für beide Wege, Code und Link aus der Mail,
  // und je Konto und Gerät nur einmal. Vorher fehlte der Link-Weg: neue Konten kamen an, `signup` nie (UNICORN-36, STRAT-34).
  function neuMelden(u){
    if(!u || !u.id || !u.created_at || Date.now()-Date.parse(u.created_at)>=30*60000) return;
    if(lies('sj.konto.signup')===u.id) return;
    schreib('sj.konto.signup', u.id); mkMelden('signup', /wichtel/.test(location.pathname) ? (root.WichtelMessung ? root.WichtelMessung.signup() : {herkunft:'wichtel'}) : undefined);   // Wichtel-Bereich (UNICORN-144, UNICORN-140)
  }
  // Ereignis an Marketer (gleiche Schnittstelle wie m.js, ohne Cookies, nichts auf dem Gerät; ohne Netz wartet es im Speicher der Seite, UNICORN-426).
  // Seiten mit m.js nutzen dessen track(); das Spiel lädt m.js bewusst nicht und schickt nur seine wenigen Ereignisse direkt.
  var MK_URL='https://efdjomgubucdnvgtuqmp.supabase.co/functions/v1/track', MK_KEY='45d4d32f10391d24b7e915bd19d6790a4152644ef418aa07';
  // Welches Abenteuer (UNICORN-323)? Steht in der Adresse; ohne Angabe ist es auf diesen Seiten das Einhorn. Sonst unbekannt. Wichtel zählt eigen.
  function mkThema(){
    var o=location.pathname, t=(new URLSearchParams(location.search).get('thema')||'').replace(/[^a-z0-9-]/gi,'');
    if(/wichtel/.test(o)) return '';
    return t || (/\/(planer|party|spiel|bereit|druck|papier|vorausgeher)(\.html)?$/.test(o) ? 'einhorn' : '');
  }
  // Nach der Anmeldung trägt jedes Ereignis `familie` (UNICORN-350, MAR-147): dieselbe zufällige Kennung wie im Wichtel-Bereich,
  // nie E-Mail oder Konto-ID. Rückkehr zählt so je Familie, nicht je Gerät.
  function mkFamilie(){
    if(root.WichtelMessung && root.WichtelMessung.familie) return root.WichtelMessung.familie();
    var f=lies('sj.wichtel.familie'); if(f) return f;
    var a='abcdefghijkmnpqrstuvwxyz23456789', s=''; try{ var b=new Uint8Array(12); crypto.getRandomValues(b); for(var i=0;i<12;i++) s+=a[b[i]%a.length]; }catch(e){ return null; }
    f='f-'+s; schreib('sj.wichtel.familie', f); return f;
  }
  function mkMelden(name, props){
    var th=mkThema(); if(th) props=Object.assign({thema:th}, props||{});
    if(angemeldet() && !(props && props.familie)){ var fam=mkFamilie(); if(fam) props=Object.assign({}, props||{}, {familie:fam}); }
    if(root.marketer && root.marketer.track){ try{ root.marketer.track(name, props); }catch(e){} return; }
    if(!root.fetch || /^(localhost|127\.)/.test(location.hostname) && !root.MK_TEST) return;
    // Eigene Prüfläufe (UNICORN-448, wie m.js nach MAR-99): ?pruefung=test oder praxis in der Adresse markiert auch
    // direkt gesendete Ereignisse, z. B. auf der Druckseite ohne m.js. Sonst zählen Test-Besuche wie echte.
    var pr=null; try{ pr=new URLSearchParams(location.search).get('pruefung'); }catch(e){}
    if(/^(test|praxis)$/.test(pr||'') && !(props && props.pruefung)) props=Object.assign({}, props||{}, {pruefung:pr});
    mkSenden({name:name, properties:Object.assign({path:location.pathname}, props||{})});
  }
  // Ohne Netz nachreichen (UNICORN-426): Das Tablet ist am Ende der Tour oft draußen ohne Internet, dann ging `tour_beendet`
  // verloren und „Abgeschlossen“ blieb bei 0. Klappt das Senden nicht, wartet das Ereignis im Speicher der offenen Seite
  // (nie im Gerät, Datenschutz Abschnitt 6) und geht raus, sobald wieder Netz da ist, mit `nachgereicht` und dem echten Zeitpunkt `erlebt`.
  var mkOffen=[], MK_MAX=20;
  function mkMerken(body, zeit){ mkOffen.push({t:zeit||Date.now(), body:body}); if(mkOffen.length>MK_MAX) mkOffen.shift(); }
  function mkSenden(body, zeit){
    if(root.navigator && navigator.onLine===false){ mkMerken(body, zeit); return; }
    var b=zeit ? {name:body.name, properties:Object.assign({}, body.properties, {nachgereicht:true, erlebt:new Date(zeit).toISOString()})} : body;
    try{ fetch(MK_URL, {method:'POST', keepalive:true, credentials:'omit', headers:{'content-type':'application/json', authorization:'Bearer '+MK_KEY},
      body:JSON.stringify(b)}).then(function(r){ if(r && r.status>=500) mkMerken(body, zeit); }, function(){ mkMerken(body, zeit); }); }
    catch(e){ mkMerken(body, zeit); }
  }
  function mkNachreichen(){
    if(!mkOffen.length || (root.navigator && navigator.onLine===false)) return;
    var l=mkOffen; mkOffen=[];
    l.forEach(function(x){ mkSenden(x.body, x.t); });
  }
  root.addEventListener('online', mkNachreichen);
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='visible') mkNachreichen(); });
  setInterval(mkNachreichen, 60000);
  function abmelden(){
    var s=sitzung(); schreib(SITZUNG, null); gaesteVergessen();
    if(s) anfrage('/auth/v1/logout', {method:'POST', token:s.access_token})['catch'](function(){});
  }
  // ---------- Abmelden räumt auf (UNICORN-296) ----------
  // Abgemeldet soll das Gerät nicht mehr aussehen wie angemeldet. Darum: erst sichern, dann vom Gerät entfernen.
  //  * Eigene Party mit Route: noch einmal ins Konto speichern. Klappt das, verschwinden Party und Route vom Gerät.
  //  * Wichtel: mit dem Konto abgleichen. Klappt das, verschwinden Auswahl und gespielte Geschichten vom Gerät.
  //  * Alles andere bleibt: nie gesicherte Party, Route ohne Party, Party aus einem fremden Link, und alles,
  //    was sich gerade nicht sichern lässt (kein Netz, Server klemmt). Es geht nie etwas verloren.
  // Beim Anmelden holen holen() und wichtelZurueck() alles wieder.
  function skript(name, da){                           // party.js oder wichtel-kern.js nachladen, wo die Seite sie nicht hat
    if(da()) return Promise.resolve(true);
    return new Promise(function(fertig){
      try{ var e=document.createElement('script'); e.src=name; e.onload=function(){ fertig(!!da()); }; e.onerror=function(){ fertig(false); }; document.head.appendChild(e); }
      catch(x){ fertig(false); }
    });
  }
  function hoechstens(p, ms){                          // hängt das Netz, bleibt es beim Gerät
    return new Promise(function(fertig){ var u=setTimeout(function(){ fertig(false); }, ms);
      p.then(function(w){ clearTimeout(u); fertig(w); }, function(){ clearTimeout(u); fertig(false); }); });
  }
  function partyThemen(){
    var l=[]; try{ for(var i=0;i<localStorage.length;i++){ var m=/^sj\.party\.([a-z0-9-]+)$/.exec(localStorage.key(i)||''); if(m) l.push(m[1]); } }catch(e){}
    return l;
  }
  function eigeneGesichert(th, ich){                   // eigene Party, die schon einmal in diesem Konto lag
    var p=lies('sj.party.'+th);
    return !!(p && p.thema===th && !p.fremd && p.server && p.server.id && ich && (!p.server.owner || p.server.owner===ich));
  }
  function partySichern(th){
    return skript('party.js', function(){ return !!root.Party; }).then(function(da){
      if(!da) return false;
      clearTimeout(uhr[th]);
      return sync(th, true).then(function(w){ return w===true; }, function(){ return false; });
    });
  }
  function wichtelBegonnen(){ var w=lies('sj.wichtel'), g=lies('sj.wichtel.gespielt')||[]; return !!(w && (+w.schritt>0 || w.nr)) || g.length>0; }
  function wichtelDa(){ return !!lies('sj.wichtel') || (lies('sj.wichtel.gespielt')||[]).length>0; }
  function wichtelSichern(){                           // true = der Stand vom Gerät liegt im Konto
    return skript('wichtel-kern.js', function(){ return !!(root.WichtelKern && root.WichtelKern.abgleich); }).then(function(da){
      if(!da) return false;
      var W=root.WichtelKern, lokal={wahl:lies('sj.wichtel'), gespielt:lies('sj.wichtel.gespielt')||[], zeit:+lies('sj.wichtel.zeit')||0};
      var fam=lies('sj.wichtel.familie'), pr=lies('sj.wichtel.pruefung'); if(fam) lokal.familie=fam; if(pr) lokal.pruefung=pr;
      return wichtelHolen().then(function(z){
        var r=W.abgleich(lokal, z); if(!r.hochladen) return true;
        var d=r.daten, t=W.termine ? W.termine(d.wahl) : null; if(t) d.termine=t;   // für die Erinnerung am Vorabend (UNICORN-139)
        return wichtelSpeichern(d).then(function(){ return true; });
      }).then(function(w){ return w; }, function(){ return false; });
    });
  }
  // Nach dem Anmelden: Wichtel-Stand aus dem Konto holen, wenn auf dem Gerät keiner liegt (sonst gleicht die Wichtel-Seite ab).
  function wichtelZurueck(){
    if(wichtelDa()) return Promise.resolve(false);
    return wichtelHolen().then(function(z){
      var d=z && z.daten; if(!d || !((d.wahl && d.wahl.nr) || (d.gespielt||[]).length)) return false;
      if(wichtelDa()) return false;
      if(d.wahl) schreib('sj.wichtel', d.wahl);
      schreib('sj.wichtel.gespielt', d.gespielt||[]); schreib('sj.wichtel.zeit', +d.zeit||null); schreib('sj.wichtel.erinnern', !!z.erinnern);
      return true;
    }, function(){ return false; });
  }
  // Liefert {weg:[…], bleibt:[…]}: was vom Gerät verschwunden ist und was dort geblieben ist ('party:einhorn', 'wichtel').
  function abmeldenAufraeumen(){
    var s=sitzung(), erg={weg:[], bleibt:[]};
    if(!s || !aktiv()){ abmelden(); return Promise.resolve(erg); }
    var themen=partyThemen().filter(function(th){ var p=lies('sj.party.'+th); return p && !p.fremd; });
    var jobs=themen.map(function(th){
      if(!eigeneGesichert(th, s.id)){ erg.bleibt.push('party:'+th); return Promise.resolve(); }
      return hoechstens(partySichern(th), 8000).then(function(okay){
        if(!okay || !sitzung()){ erg.bleibt.push('party:'+th); return; }
        ['sj.party.','sj.plan.','sj.link.','sj.konto.stand.'].forEach(function(k){ schreib(k+th, null); });
        erg.weg.push('party:'+th);
      });
    });
    if(wichtelDa()) jobs.push(hoechstens(wichtelSichern(), 8000).then(function(okay){
      if(!okay || !sitzung()){ erg.bleibt.push('wichtel'); return; }
      ['sj.wichtel','sj.wichtel.gespielt','sj.wichtel.zeit','sj.wichtel.erinnern'].forEach(function(k){ schreib(k, null); });
      erg.weg.push('wichtel');
    }));
    return Promise.all(jobs).then(function(){ abmelden(); return erg; }, function(){ abmelden(); return erg; });
  }
  // Abgemeldet und trotzdem etwas Eigenes auf dem Gerät? Dann zeigt die Übersicht „Nur auf diesem Gerät“.
  function nurHier(){
    if(!aktiv() || sitzung()) return false;
    var da=wichtelBegonnen();
    try{ for(var i=0;i<localStorage.length && !da;i++){ var k=localStorage.key(i)||'';
      if(/^sj\.plan\.[a-z0-9-]+$/.test(k)) da=true;
      else if(/^sj\.party\.[a-z0-9-]+$/.test(k)){ var p=lies(k); da=!!(p && !p.fremd); } } }catch(e){}
    return da;
  }
  // Anmelde-Link aus der Mail (gleicher Browser): Tokens stehen im #-Teil der Adresse
  function linkAusMail(){
    if(!aktiv() || !/access_token=/.test(location.hash)) return null;
    var h=new URLSearchParams(location.hash.slice(1)), j={access_token:h.get('access_token'), refresh_token:h.get('refresh_token'), expires_in:+h.get('expires_in')||3600};
    try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
    if(!j.refresh_token) return null;
    sitzungMerken(j);
    return anfrage('/auth/v1/user', {token:j.access_token}).then(function(u){ var s=sitzung(); s.email=u.email; s.id=u.id; schreib(SITZUNG, s); neuMelden(u); return s; }, function(){ return sitzung(); });
  }

  // ---------- Wichtel Bommi (UNICORN-144): eine Zeile je Konto ----------
  // Fehlt die Tabelle noch oder klemmt der Server, bleibt alles auf dem Gerät (Aufrufer fangen den Fehler ab).
  function wichtelHolen(){
    return token().then(function(t){ return anfrage('/rest/v1/wichtel?select=daten,erinnern', {token:t}); }).then(function(l){ return (l&&l[0])||null; });
  }
  function wichtelSpeichern(daten, erinnern){
    var s=sitzung(), body={owner:s&&s.id, daten:daten};
    if(!body.owner) return Promise.reject(new Error('nicht angemeldet'));
    if(erinnern!=null){ body.erinnern=!!erinnern; body.erinnern_seit=erinnern ? new Date().toISOString() : null; }
    return token().then(function(t){ return anfrage('/rest/v1/wichtel?on_conflict=owner', {method:'POST', token:t, prefer:'resolution=merge-duplicates,return=minimal', body:body}); });
  }

  // Erinnerungen abbestellen mit dem Schlüssel aus der Mail (UNICORN-139), ohne Anmeldung.
  function erinnerungAbbestellen(t){ return anfrage('/rest/v1/rpc/wichtel_abbestellen', {method:'POST', body:{t:t}}); }
  // „Keine Mails mehr“ aus der Mail nach der Party (UNICORN-254), ohne Anmeldung.
  function partyMailAbbestellen(t){ return anfrage('/rest/v1/rpc/party_abbestellen', {method:'POST', body:{t:t}}); }

  // ---------- Party speichern ----------
  function schluessel(p){                              // Server-ID und je Rolle ein Link-Schlüssel, einmal pro Party
    var ich=(sitzung()||{}).id;
    // Gehört die gespeicherte Party einem anderen Konto (vorher auf diesem Gerät mit anderer E-Mail gespeichert)? Dann eigene Kopie (PBIM-30)
    if(p.server && p.server.id && p.server.k && !(ich && p.server.owner && p.server.owner!==ich)) return false;
    p.server={id:uuid(), k:{}}; ROLLEN.forEach(function(r){ p.server.k[r]=zufall(18); }); return true;
  }
  function stand(o){ var s=JSON.stringify(o), h=0; for(var i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))|0; } return s.length+':'+h; }
  function sync(thema, erzwingen){
    if(!angemeldet() || !root.Party) return Promise.resolve(false);
    var p=Party.lesen(thema); if(!p || p.fremd) return Promise.resolve(false);   // fremde Party (aus einem Link) gehört nicht diesem Konto (PBIM-24)
    var ich=(sitzung()||{}).id;
    var kopie=erzwingen==='neu';
    if(kopie){ delete p.server; erzwingen=true; }   // Server lehnte ab, weil die ID einem anderen Konto gehört
    var pl=Party.plan(thema);
    var erstesMal=schluessel(p); if(erstesMal) schreib('sj.party.'+thema, p);
    var daten={gast:Party.einladungsDaten(p, pl), vorausgeher:Party.planKern(pl, p), spiel:Party.planKern(pl, p)};
    var st=stand([p, pl, daten]);
    if(!erzwingen && lies('sj.konto.stand.'+thema)===st) return Promise.resolve(true);
    zustand[thema]='speichert'; zeichnen(thema);
    return token().then(function(t){
      var body={id:p.server.id, thema:thema, party:p, plan:pl, datum:/^\d{4}-\d\d-\d\d$/.test(p.datum||'')?p.datum:null,
          nachher_mail_seit:p.nachherMail||null,    // Häkchen „Mail am Morgen nach der Party“: ob und seit wann (UNICORN-254)
          vortag_mail_seit:p.vortagMail||null};     // Häkchen „Mail am Tag vor der Party“ (UNICORN-447)
      function party(b){ return anfrage('/rest/v1/parties?on_conflict=id', {method:'POST', token:t, prefer:'resolution=merge-duplicates,return=minimal', body:b}); }
      // Fehlt eine Spalte auf dem Server noch (SQL nicht eingespielt), ohne sie speichern, damit nichts hängen bleibt. Zuerst ohne die neueste.
      function ohne(feld){ return function(e){ if(!(e && e.status===400)) throw e; delete body[feld]; return party(body); }; }
      return party(body)['catch'](ohne('vortag_mail_seit'))['catch'](ohne('nachher_mail_seit'))
      .then(function(){ return anfrage('/rest/v1/links?on_conflict=token', {method:'POST', token:t, prefer:'resolution=merge-duplicates,return=minimal',
        body:ROLLEN.map(function(r){ return {token:p.server.k[r], party_id:p.server.id, rolle:r, daten:daten[r]}; })}); });
    }).then(function(){
      if(ich && p.server.owner!==ich){ p.server.owner=ich; schreib('sj.party.'+thema, p); st=stand([p, pl, daten]); }
      if(erstesMal) mkMelden('party_gesichert', {thema:thema});   // Marketer: Party zum ersten Mal auf dem Server (UNICORN-350)
      schreib('sj.konto.stand.'+thema, st); zustand[thema]='gespeichert'; fehlerArt[thema]=''; zeichnen(thema); return true; },
      function(e){
        // Ältere Partys ohne vermerkten Besitzer: 403 = Eintrag gehört einem anderen Konto → einmal als eigene Kopie speichern (PBIM-30)
        if(e && e.status===403 && !kopie && !(p.server && p.server.owner===ich)){ zustand[thema]=null; return sync(thema, 'neu'); }
        zustand[thema]=sitzung()?'fehler':null; fehlerArt[thema]=e && e.status ? 'server' : 'netz'; zeichnen(thema); throw e; });
  }
  function merken(thema){                              // nach jeder Änderung: kurz warten, dann speichern
    if(!angemeldet()) return;
    clearTimeout(uhr[thema]); uhr[thema]=setTimeout(function(){ sync(thema)['catch'](function(){}); }, 1200);
  }
  // Partys vom Server holen, die auf diesem Gerät fehlen (zweites Gerät, neuer Browser)
  function holen(){
    return token().then(function(t){ return anfrage('/rest/v1/parties?select=id,thema,party,plan&order=aktualisiert.desc', {token:t}); }).then(function(liste){
      var neu=0;
      (liste||[]).forEach(function(z){
        if(!/^[a-z0-9-]+$/.test(z.thema) || lies('sj.party.'+z.thema)) return;
        var p=z.party||{}; p.thema=z.thema; p.server=p.server||{id:z.id, k:{}}; schreib('sj.party.'+z.thema, p);
        if(z.plan && !lies('sj.plan.'+z.thema)) schreib('sj.plan.'+z.thema, z.plan);
        neu++;
      });
      return neu;
    });
  }
  // Zweites Gerät, dort schon angemeldet (UNICORN-458): Übersicht und „Einstellungen“ holen einmal je Sitzung, was im Konto liegt.
  // Bisher kam eine Party nur beim Anmelden, auf der Party-Seite und über den Mail-Link aufs Gerät: Wer am Handy plant und
  // am Rechner druckt, sah dort „Noch nichts“. Abgemeldet geht keine Anfrage raus. Kommt etwas, meldet „geholt“, die Seite zeichnet neu.
  function nachholen(){
    if(!angemeldet()) return Promise.resolve(0);
    try{ if(sessionStorage.getItem('sj.nachgeholt')==='1') return Promise.resolve(0); sessionStorage.setItem('sj.nachgeholt', '1'); }catch(e){}
    return holen().then(function(n){
      return wichtelZurueck()['catch'](function(){ return false; }).then(function(w){ if(n || w) melden({art:'geholt', geholt:n}); return n; });
    }, function(){ try{ sessionStorage.removeItem('sj.nachgeholt'); }catch(e){} return 0; });   // ohne Netz: beim nächsten Öffnen noch einmal
  }
  function neuerLink(thema, rolle){                   // alten Link sperren: Schlüssel ersetzen, alte Zeile löschen
    var p=Party.lesen(thema); if(!p || p.fremd || !p.server) return Promise.reject(new Error('nicht gespeichert'));
    var alt=p.server.k[rolle]; p.server.k[rolle]=zufall(18); schreib('sj.party.'+thema, p);
    var l=lies('sj.link.'+thema); if(l && l.k===alt){ l.k=p.server.k[rolle]; schreib('sj.link.'+thema, l); }   // eigener Link auf diesem Gerät bleibt gültig
    return token().then(function(t){ return anfrage('/rest/v1/links?token=eq.'+encodeURIComponent(alt), {method:'DELETE', token:t}); }).then(function(){ return sync(thema, true); });
  }
  function serverLoeschen(thema, p){
    if(!angemeldet() || !p || !p.server) return Promise.resolve();
    // Fehler gehen an den Aufrufer (UNICORN-427): sonst holt holen() die Party beim nächsten Anmelden zurück
    return token().then(function(t){ return anfrage('/rest/v1/parties?id=eq.'+p.server.id, {method:'DELETE', token:t}); })
      .then(function(){ schreib('sj.konto.stand.'+thema, null); schreib('sj.gaeste.'+thema, null); });
  }
  // Party löschen, gleich in „Einstellungen“ und auf der Party-Seite (UNICORN-427). Ohne Häkchen geht die Route mit.
  // Erst der Server, dann das Gerät: Klappt der Server nicht, bleibt alles stehen.
  function partyLoeschen(thema, routeBehalten, tour){
    var p=root.Party && Party.lesen(thema); if(!p || p.fremd) return Promise.reject(new Error('keine eigene Party'));
    var srv=p.server && p.server.id && sitzung() ? serverLoeschen(thema, p) : Promise.resolve();
    return srv.then(function(){
      Party.loeschen(thema); if(!routeBehalten) Party.planLoeschen(thema, tour);
      else { var pl=Party.plan(thema); if(pl && pl.geschafft){ delete pl.geschafft; schreib('sj.plan.'+thema, pl); } }   // als Entwurf behalten heißt: wieder offen (UNICORN-495)
      try{ root.dispatchEvent(new CustomEvent('konto', {detail:{art:'party-geloescht', thema:thema}})); }catch(e){}
    });
  }
  var LOESCH_FEHLER='Hat gerade nicht geklappt. Bitte gleich noch einmal.';
  function loeschFrageHtml(name){
    stilEinmal();
    return '<div class="mb-frage" role="alertdialog" aria-labelledby="mb-frage-t"><p id="mb-frage-t"><b>'+esc(name||'Eure Party')+' wirklich löschen?</b> Die Links der Gäste gehen dann nicht mehr.</p>'+
      '<label class="mb-haken"><input type="checkbox" data-mb-entwurf><span>Route als Entwurf behalten</span></label>'+
      '<p class="fehler mb-frage-f" role="status"></p>'+
      '<div class="mb-frage-knoepfe"><button type="button" class="mb-behalten" data-mb="behalten">Party behalten</button><button type="button" class="mb-weg" data-mb="weg">Löschen</button></div></div>';
  }
  // Tipp auf „Löschen“ in einer Rückfrage: Knöpfe sperren, löschen, bei Fehler den Satz zeigen. Promise: true = gelöscht.
  function loeschAusFrage(box, thema, tour){
    var cb=box.querySelector('[data-mb-entwurf]'), f=box.querySelector('.mb-frage-f'), kn=box.querySelectorAll('.mb-frage button');
    for(var i=0;i<kn.length;i++) kn[i].disabled=true; if(f) f.textContent='';
    return partyLoeschen(thema, !!(cb && cb.checked), tour).then(function(){ return true; }, function(){
      for(var i=0;i<kn.length;i++) kn[i].disabled=false; if(f) f.textContent=LOESCH_FEHLER; return false;
    });
  }

  // ---------- Links einlösen (Gäste, Vorausgeher, Tablet: ohne Konto) ----------
  function linkLesen(k){
    if(!aktiv() || !/^[A-Za-z0-9_-]{22,64}$/.test(k||'')) return Promise.resolve(null);
    return anfrage('/rest/v1/rpc/link_lesen', {method:'POST', body:{t:k}});
  }
  function meldung(titel, text){
    document.body.innerHTML='<main style="font:19px/1.45 system-ui,sans-serif;padding:32px;max-width:32rem;margin:auto;color:#F5F2FA;background:#0F0B17;min-height:100vh;box-sizing:border-box">'+
      '<h1 style="font-size:1.5rem">'+esc(titel)+'</h1><p style="color:#B3A9C4">'+esc(text)+'</p><p><a style="color:#A78BFA" href="'+(window.Weg?Weg.heim():'/einhorn/')+'">Weiter</a></p></main>';
    document.body.style.margin='0';
  }
  // Für Spiel und Vorausgeher: ?k=… holen, im Gerät ablegen, Seite ohne Schlüssel neu laden. true = Seite wartet.
  function einloesen(thema){
    var q=new URLSearchParams(location.search), k=q.get('k');
    if(!k) return false;
    if(!aktiv()){ meldung('Link geht hier nicht', 'Dieser Link braucht den Server, der ist auf dieser Seite nicht eingerichtet.'); return true; }
    meldung('Einen Moment …', 'Die Tour wird geladen.');
    linkLesen(k).then(function(r){
      if(!r || (r.rolle!=='spiel' && r.rolle!=='vorausgeher') || !r.daten || r.daten.thema!==thema){
        meldung('Dieser Link geht nicht mehr', 'Er wurde ersetzt oder die Party ist vorbei. Bitte die Eltern um einen neuen Link.'); return; }
      Party.ausLinkUebernehmen(thema, r.daten, k);
      schreib('sj.link.'+thema, {k:k, rolle:r.rolle});         // für die Live-Haken des Vorausgehers
      q.delete('k');
      // Der Link entscheidet über die Seite, nicht die Adresse (UNICORN-36): Vorausgeher-Schlüssel auf der Spiel-Seite
      // (oder umgekehrt) führt zur passenden Seite. Sonst sähe der Vorausgeher nur den Tour-Start ohne Aufbau-Liste.
      var datei=location.pathname.replace(/^.*\//,''), soll=r.rolle==='vorausgeher' ? 'vorausgeher.html' : 'spiel.html';
      if(soll==='spiel.html' && datei==='spiel.html' && !q.has('probe') && Party.tabletZiel) soll=Party.tabletZiel(thema);   // Tablet-Link: zuerst „Startklar“ (UNICORN-446)
      var pfad=(datei==='spiel.html' || datei==='vorausgeher.html') && datei!==soll ? location.pathname.replace(/[^/]*$/, soll) : location.pathname;
      location.replace(pfad+'?'+q.toString()+(pfad===location.pathname ? location.hash : ''));
    }, function(){ meldung('Kein Netz', 'Zum ersten Öffnen braucht der Link Internet. Danach geht die Tour auch ohne.'); });
    return true;
  }

  // ---------- Vorausgeher live: Haken „Station steht“ ----------
  // Schreiben nur mit Vorausgeher-Link; lesen mit Vorausgeher- oder Tablet-Link, Eltern über ihren eigenen Tablet-Schlüssel.
  // Hat dieses Gerät den neuesten Stand der Party? (UNICORN-105) Vergleicht den Link-Inhalt auf dem Server mit dem Gerät.
  function linkStand(thema){
    var l=lies('sj.link.'+thema); if(!aktiv() || !l || !l.k || l.rolle!=='spiel' || !root.Party) return Promise.resolve(null);
    return linkLesen(l.k).then(function(r){
      if(!r || !r.daten) return {weg:true};
      var hier=JSON.stringify(Party.planKern(Party.plan(thema), Party.lesen(thema)||{thema:thema})), dort=JSON.stringify(Party.planKern(Object.assign({}, r.daten, {party:undefined}), r.daten.party||{thema:thema}));
      return {aktuell:hier===dort, holen:function(){ Party.ausLinkUebernehmen(thema, r.daten, l.k); }};
    });
  }
  function linkRolle(thema){ var l=lies('sj.link.'+thema); return aktiv() && l && l.k ? l.rolle : null; }
  function aufbauSchluessel(thema){
    var l=lies('sj.link.'+thema); if(l && l.k) return l.k;
    var p=root.Party && Party.lesen(thema); return (p && p.server && p.server.k && p.server.k.spiel) || null;
  }
  var offen={}, wiederUhr={};
  function aufbauSenden(thema){
    var st=offen[thema], l=lies('sj.link.'+thema); if(!st || !l) return;
    clearTimeout(wiederUhr[thema]);
    anfrage('/rest/v1/rpc/aufbau_setzen', {method:'POST', body:{t:l.k, stationen:st}}).then(function(r){
      if(offen[thema]===st) delete offen[thema];
      melden({art:r?'aufbau-gesendet':'aufbau-abgelehnt', thema:thema});
    }, function(){ melden({art:'aufbau-wartet', thema:thema}); wiederUhr[thema]=setTimeout(function(){ aufbauSenden(thema); }, 20000); });
  }
  function aufbauMelden(thema, aufgebaut){
    if(linkRolle(thema)!=='vorausgeher') return false;
    var st={}; Object.keys(aufgebaut||{}).forEach(function(i){ if(aufgebaut[i]) st[i]=true; });
    offen[thema]=st; aufbauSenden(thema); return true;
  }
  root.addEventListener('online', function(){ Object.keys(offen).forEach(aufbauSenden); });
  function aufbauLesen(thema){
    var t=aufbauSchluessel(thema); if(!aktiv() || !t) return Promise.resolve(null);
    return anfrage('/rest/v1/rpc/aufbau_lesen', {method:'POST', body:{t:t}});
  }
  // Nachsehen, solange die Seite sichtbar ist. cb bekommt {stationen, aktualisiert}.
  // Am Partytag und solange der Vorausgeher gerade unterwegs ist alle 5 s, sonst höchstens alle 10 s (UNICORN-38).
  // Beim Zurückkehren auf die Seite und sobald wieder Netz da ist: sofort.
  var AUFBAU_SCHNELL=5000, AUFBAU_RUHIG=10000, AUFBAU_FRISCH=3*3600000;
  function aufbauTakt(thema, ms, letzter){
    var p=root.Party && Party.lesen(thema), tage=p && Party.tageBis ? Party.tageBis(p) : null;
    var frisch=letzter && letzter.aktualisiert && Math.abs(Date.now()-new Date(letzter.aktualisiert).getTime())<AUFBAU_FRISCH;
    return tage===0 || frisch ? AUFBAU_SCHNELL : Math.min(ms||AUFBAU_RUHIG, AUFBAU_RUHIG);
  }
  function aufbauBeobachten(thema, cb, ms){
    if(!aktiv() || !aufbauSchluessel(thema)) return null;      // noch nicht gespeichert: später noch einmal versuchen
    var uhr=null, aus=false, laeuft=false, letzter=null;
    function weiter(){ if(!aus){ clearTimeout(uhr); uhr=setTimeout(holen, aufbauTakt(thema, ms, letzter)); } }
    function holen(){ if(aus || laeuft) return; if(document.visibilityState==='hidden'){ weiter(); return; }
      laeuft=true;
      aufbauLesen(thema).then(function(r){ if(r){ letzter=r; if(!aus) cb(r); } }, function(){}).then(function(){ laeuft=false; weiter(); }); }
    function sofort(){ if(aus || document.visibilityState==='hidden') return; clearTimeout(uhr); holen(); }
    document.addEventListener('visibilitychange', sofort);
    root.addEventListener('pageshow', sofort); root.addEventListener('online', sofort);
    holen();
    return function(){ aus=true; clearTimeout(uhr); document.removeEventListener('visibilitychange', sofort); root.removeEventListener('pageshow', sofort); root.removeEventListener('online', sofort); };
  }

  // ---------- Funkel kennt das Kind: Namens-Sätze (Edge Function „namen“) ----------
  function namenAnfrage(body, mitAnmeldung){
    var los=function(t){ return anfrage('/functions/v1/namen', {method:'POST', token:t, body:body}); };
    return mitAnmeldung ? token().then(los) : los(null);
  }
  function partyId(thema){ var p=root.Party && Party.lesen(thema); return p && !p.fremd && p.server && p.server.id; }
  function namenStand(thema){
    var id=partyId(thema); if(!angemeldet() || !id) return Promise.resolve(null);
    return sync(thema)['catch'](function(){}).then(function(){ return namenAnfrage({aktion:'stand', party_id:id}, true); });
  }
  function namenErzeugen(thema, name, aussprache, alter, art){
    var id=partyId(thema); if(!angemeldet() || !id) return Promise.reject(new Error('Bitte zuerst speichern.'));
    return sync(thema)['catch'](function(){}).then(function(){ return namenAnfrage({aktion:'erzeugen', party_id:id, name:name, aussprache:aussprache, alter:alter, art:art||'neu'}, true); });
  }
  // Fürs Spiel: Sätze mit dem Tablet-Schlüssel holen (eigener Link oder der Schlüssel der eigenen Party)
  function namenHolen(thema, hash){
    var l=lies('sj.link.'+thema), p=root.Party && Party.lesen(thema);
    var t=(l && l.k && l.rolle==='spiel') ? l.k : (p && p.server && p.server.k && p.server.k.spiel);
    if(!aktiv() || !t) return Promise.resolve(null);
    return namenAnfrage({aktion:'holen', t:t, hash:hash||undefined}, false);
  }

  // ---------- Nach der Party: Rückmeldung der Gast-Eltern ----------
  function feedbackGeben(k, wert){ return anfrage('/rest/v1/rpc/feedback_geben', {method:'POST', body:{t:k, wert:wert}}); }
  function feedbackLesen(thema){
    var id=partyId(thema); if(!angemeldet() || !id) return Promise.resolve(null);
    return token().then(function(t){ return anfrage('/rest/v1/feedback?select=wert&party_id=eq.'+id, {token:t}); });
  }

  // ---------- Gästeliste (UNICORN-29): Zu- und Absagen über den Einladungs-Link ----------
  // Gäste schreiben mit dem Schlüssel des Einladungs-Links (ohne Konto), lesen und entfernen dürfen nur die Eltern der Party.
  function antwortGeben(k, kennung, name, kommt){ return anfrage('/rest/v1/rpc/antwort_geben', {method:'POST', body:{t:k, k:kennung, n:name, ja:!!kommt}}); }
  function einladungGesehen(k){ return anfrage('/rest/v1/rpc/einladung_gesehen', {method:'POST', body:{t:k}}); }
  function gaesteGemerkt(thema){ var g=lies('sj.gaeste.'+thema), id=partyId(thema); return g && id && g.id===id && angemeldet() ? g : null; }
  function gaeste(thema){
    var id=partyId(thema); if(!angemeldet() || !id) return Promise.resolve(null);
    return token().then(function(t){ return Promise.all([
      anfrage('/rest/v1/antworten?select=kennung,name,kommt,geaendert&party_id=eq.'+id+'&order=geaendert.asc', {token:t}),
      anfrage('/rest/v1/links?select=geoeffnet&rolle=eq.gast&party_id=eq.'+id, {token:t})]);
    }).then(function(r){
      // Neues Datum nach der Feier (UNICORN-508): Antworten von davor galten der alten Party und zählen nicht mehr mit
      var ab=Date.parse((lies('sj.party.'+thema)||{}).antwortenAb||'')||0;
      var l=(r[0]||[]).filter(function(x){ return !ab || !(Date.parse(x.geaendert)<ab); }).map(function(x){ return {kennung:String(x.kennung), name:String(x.name||''), kommt:!!x.kommt}; });
      var g={id:id, liste:l, ja:l.filter(function(x){ return x.kommt; }).length, nein:l.filter(function(x){ return !x.kommt; }).length,
        geoeffnet:(r[1] && r[1][0] && +r[1][0].geoeffnet)||0, zeit:Date.now()};
      schreib('sj.gaeste.'+thema, g); return g;
    });
  }
  function gastEntfernen(thema, kennung){
    var id=partyId(thema); if(!angemeldet() || !id) return Promise.reject(new Error('nicht angemeldet'));
    return token().then(function(t){ return anfrage('/rest/v1/antworten?party_id=eq.'+id+'&kennung=eq.'+encodeURIComponent(kennung), {method:'DELETE', token:t}); }).then(function(){ return gaeste(thema); });
  }
  function gaesteKurz(g){ if(!g) return ''; var t=[]; if(g.ja) t.push(g.ja+(g.ja===1?' Zusage':' Zusagen')); if(g.nein) t.push(g.nein+(g.nein===1?' Absage':' Absagen')); return t.join(' · '); }
  function gaesteZeile(g){ return !g ? 'Lädt …' : (gaesteKurz(g)||'Noch keine Antwort')+' · '+(g.geoeffnet ? 'Einladung '+g.geoeffnet+'-mal geöffnet' : 'Einladung noch nicht geöffnet'); }
  function gaesteVergessen(){ try{ for(var i=localStorage.length-1;i>=0;i--){ var k=localStorage.key(i); if(/^sj\.gaeste\./.test(k)) localStorage.removeItem(k); } }catch(e){} }

  // ---------- Oberfläche: Karte in der Party-Übersicht und Anmelde-Fenster ----------
  var STIL='.konto-dlg button{font:inherit;font-weight:700;border-radius:999px;padding:11px 18px;min-height:44px;cursor:pointer;border:0;background:var(--akzent,#A78BFA);color:var(--auf-akzent,#160C2B)}'+
    '.konto-dlg button.leer{background:transparent;color:inherit;border:1px solid var(--linie,#2F2740)}'+
    '.konto-dlg button:disabled{opacity:.6}'+
    '.konto{background:var(--karte,#1F1929);border:1px solid var(--linie,#2F2740);border-radius:16px;padding:16px 18px;margin:0 0 14px}'+
    '.konto p{margin:6px 0 12px;color:var(--leise,#B3A9C4);font-size:.95rem}.konto .zeile{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--linie,#2F2740)}'+
    '.konto .stand{font-size:.85rem;color:var(--leise,#B3A9C4)}.konto .stand.gut{color:var(--gut,var(--gruen,#4ADE80))}.konto .stand.schlecht{color:var(--fehler,var(--rot,#F87171))}.konto summary{cursor:pointer;color:var(--akzent,#A78BFA);font-weight:700;margin-top:6px}'+
    'dialog.konto-dlg{border:0;border-radius:24px;padding:26px 22px 20px;max-width:25rem;width:calc(100% - 32px);color:var(--text,#F5F2FA);'+
      'background:radial-gradient(120% 70% at 50% -10%,color-mix(in srgb,var(--akzent,#A78BFA) 28%,transparent),transparent 60%),var(--panel,#17121F);box-shadow:0 30px 80px var(--schatten-f,rgba(0,0,0,.55)),inset 0 0 0 1px color-mix(in srgb,var(--akzent,#A78BFA) 18%,transparent)}'+
    'dialog.konto-dlg[open]{animation:kd-rein var(--dauer-lang,.38s) var(--kurve-feder,cubic-bezier(.2,1.3,.4,1))}dialog.konto-dlg::backdrop{background:var(--schleier,rgba(8,5,16,.66));backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}'+
    '@keyframes kd-rein{from{transform:translateY(24px) scale(.97);opacity:0}to{transform:none;opacity:1}}'+
    '@media (max-width:599px){dialog.konto-dlg{margin:auto auto 0;width:100%;max-width:100%;border-radius:26px 26px 0 0;padding-bottom:calc(22px + env(safe-area-inset-bottom))}@keyframes kd-rein{from{transform:translateY(100%)}to{transform:none}}}'+
    '@media (prefers-reduced-motion:reduce){dialog.konto-dlg[open]{animation:none}}'+
    '.kd-held{width:88px;height:88px;margin:-6px auto 10px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,color-mix(in srgb,var(--akzent,#A78BFA) 45%,transparent),transparent 70%)}'+
    '.kd-held img{width:76px;height:76px;object-fit:contain;animation:kd-schweb 3.2s ease-in-out infinite}@keyframes kd-schweb{50%{transform:translateY(-4px) rotate(-3deg)}}'+
    '.konto-dlg h2{margin:0 0 6px;font-size:1.45rem;text-align:center;line-height:1.2}.konto-dlg .unter{color:var(--leise,#B3A9C4);margin:0 0 16px;text-align:center}'+
    '.kd-vorteile{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:10px}'+
    '.kd-vorteile li{display:grid;grid-template-columns:38px 1fr;gap:12px;align-items:center;background:var(--fein,rgba(255,255,255,.035));border:1px solid var(--linie,#2F2740);border-radius:14px;padding:10px 12px}'+
    '.kd-vorteile .ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--akzent,#A78BFA);color:var(--auf-akzent,#160C2B)}'+
    '.kd-vorteile b{display:block;font-size:.98rem}.kd-vorteile small{color:var(--leise,#B3A9C4);font-size:.85rem;line-height:1.35;display:block}'+
    '.konto-dlg input{width:100%;box-sizing:border-box;font:inherit;font-size:1.1rem;padding:14px 16px;border-radius:14px;border:1.5px solid var(--linie,#2F2740);background:var(--karte,#1F1929);color:inherit;margin:0 0 10px;transition:border-color var(--dauer-kurz,.2s),box-shadow var(--dauer-kurz,.2s)}'+
    '.konto-dlg input:focus{outline:none;border-color:var(--akzent,#A78BFA);box-shadow:0 0 0 4px color-mix(in srgb,var(--akzent,#A78BFA) 22%,transparent)}'+
    '.konto-dlg input.code{letter-spacing:.45em;text-align:center;font-size:2rem;font-weight:800;padding:14px 8px 14px 20px;font-variant-numeric:tabular-nums}'+
    '.konto-dlg .fehler{color:var(--fehler,var(--rot,#F87171));min-height:1.2em;margin:0 0 8px;font-size:.92rem;text-align:center}'+
    '.konto-dlg .los{width:100%;padding:15px 18px;font-size:1.05rem;box-shadow:var(--schatten-knopf,0 2px 10px rgba(0,0,0,.4))}'+
    '.konto-dlg .neben{display:block;margin:12px auto 0;background:none;color:var(--leise,#B3A9C4);font-weight:600;min-height:44px;padding:8px 14px}'+
    '.konto-dlg .mail{display:inline-block;background:color-mix(in srgb,var(--akzent,#A78BFA) 14%,transparent);color:var(--text,#F5F2FA);border-radius:999px;padding:3px 10px;font-weight:700}'+
    '.kd-wer{display:block;margin:14px 0 6px;font-size:.92rem;color:var(--leise,#B3A9C4);text-align:left}.kd-wer b{color:var(--text,#F5F2FA)}'+
    '.kd-fertig{text-align:center;padding:10px 0 6px}.kd-fertig .haken{width:72px;height:72px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:var(--gut,#4ADE80);color:var(--auf-gut,#062B12);animation:kd-plopp var(--dauer-seite,.5s) var(--kurve-feder,cubic-bezier(.2,1.6,.4,1))}'+
    '@keyframes kd-plopp{from{transform:scale(.3);opacity:0}}'+
    '.konto-dlg .kd-zu{position:absolute;top:12px;right:12px;width:44px;height:44px;padding:0;background:none;color:var(--leise,#B3A9C4);font-size:1.7rem;line-height:1;font-weight:400}'+
    '.mb h2{text-align:left;margin:0 44px 8px 0}.mb h3{font-size:.78rem;text-transform:uppercase;letter-spacing:.05em;color:var(--leise,#B3A9C4);margin:20px 0 8px}'+
    '.mb p{margin:0 0 10px;color:var(--leise,#B3A9C4);font-size:.95rem;line-height:1.4}'+
    '.mb-zeile{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;margin:0 0 8px;padding:10px 14px;border-radius:14px;background:var(--fein,rgba(255,255,255,.04));border:1px solid var(--linie,#2F2740);color:inherit;text-decoration:none}'+
    '.mb-zeile b{display:block}.mb-zeile small{display:block;color:var(--leise,#B3A9C4);font-size:.86rem;line-height:1.3}'+
    '.mb-zeile .pf{width:9px;height:9px;flex:0 0 auto;border-right:2px solid var(--leise,#B3A9C4);border-top:2px solid var(--leise,#B3A9C4);transform:rotate(45deg);margin-right:4px}'+
    '.konto-dlg .mb-klein{padding:7px 13px;min-height:38px;font-size:.88rem;flex:0 0 auto}'+
    '.mb .mb-fuss{margin:18px 0 0;text-align:center;font-size:.85rem}.mb-fuss a{color:var(--leise,#B3A9C4)}'+
    '.konto-dlg .textknopf.mb-loeschen{display:block;min-height:44px;margin:0 0 4px;padding:10px 4px;background:none;border:0;color:var(--fehler,#F87171);font:inherit;font-weight:600;font-size:.95rem;text-decoration:underline;text-underline-offset:3px}'+
    '.mb-frage{padding:12px 14px;border-radius:14px;border:1px solid var(--fehler,#F87171);background:var(--fein,rgba(255,255,255,.04))}.mb-frage p{color:var(--text,#F5F2FA)}'+
    '.mb-frage-knoepfe{display:flex;gap:10px}.konto-dlg .mb-frage-knoepfe button{flex:1;min-height:44px;font-weight:700}'+
    '.mb-frage button{font:inherit;font-weight:700;border-radius:999px;padding:11px 18px;min-height:44px;cursor:pointer;border:0;background:var(--akzent,#A78BFA);color:var(--auf-akzent,#160C2B)}.mb-frage button:disabled{opacity:.6}'+
    '.mb-frage-knoepfe button{flex:1;padding:11px 12px;white-space:nowrap}'+
    '.mb-frage .mb-weg{background:var(--fehler,#F87171);color:var(--auf-fehler,#1a0808);border:0}'+
    '.mb-frage .mb-haken{display:flex;gap:10px;align-items:center;min-height:44px;margin:0 0 6px;cursor:pointer;color:var(--text,#F5F2FA)}.mb-frage .mb-haken input{flex:0 0 auto;width:24px;height:24px;margin:0;padding:0;accent-color:var(--akzent,#A78BFA)}'+
    '.mb-frage .fehler{color:var(--fehler,#F87171);margin:0 0 8px;font-size:.92rem}.mb-frage .fehler:empty{display:none}'+
    '.mb .mb-ok{color:var(--gut,#4ADE80);font-weight:600}'+
    '.mb #mb-erinnern-f:empty,.mb #mb-nachher-f:empty{display:none}.mb-schalter{cursor:pointer}.konto-dlg input#mb-erinnern,.konto-dlg input#mb-nachher{flex:0 0 auto;width:24px;height:24px;margin:0;padding:0;accent-color:var(--akzent,#A78BFA)}'+
    '.konto-dlg button.mb-zeile{width:100%;text-align:left;font-weight:400;border-radius:14px;padding:10px 14px;background:var(--fein,rgba(255,255,255,.04));border:1px solid var(--linie,#2F2740);color:inherit}'+
    '.mg h2{margin:0 40px 14px}'+
    '.mg-sterne{display:flex;justify-content:center;gap:2px}'+
    '.konto-dlg .mg-sterne button{width:54px;height:54px;min-height:0;padding:5px;background:none;color:var(--stern-leer,#4A4060);border-radius:14px;transition:transform var(--dauer-kurz,.12s),color var(--dauer-kurz,.12s)}'+
    '.konto-dlg .mg-sterne button.an{color:var(--stern,#FFD166)}.konto-dlg .mg-sterne button:active{transform:scale(1.15)}'+
    '.mg-sterne svg{display:block;width:100%;height:100%}'+
    '.mg-wort{min-height:1.4em;margin:4px 0 12px;text-align:center;font-weight:700;color:var(--leise,#B3A9C4)}'+
    '.konto-dlg textarea{display:block;width:100%;box-sizing:border-box;min-height:6.5em;resize:vertical;font:inherit;line-height:1.4;padding:12px 14px;margin:0 0 8px;border-radius:14px;border:1.5px solid var(--linie,#2F2740);background:var(--karte,#1F1929);color:inherit}'+
    '.konto-dlg textarea:focus{outline:none;border-color:var(--akzent,#A78BFA);box-shadow:0 0 0 4px color-mix(in srgb,var(--akzent,#A78BFA) 22%,transparent)}'+
    '.konto-dlg textarea::placeholder{color:var(--leise,#B3A9C4);opacity:.9}'+
    '.konto-dlg textarea:focus::placeholder{color:transparent}'+          // Hinweis verschwindet beim Hineintippen, nicht erst beim Schreiben
    '.mg-stimme{margin:0 0 12px;text-align:left}.mg-stimme[hidden],.mg-name[hidden]{display:none}'+
    '.mg-ja{display:flex;gap:12px;align-items:flex-start;min-height:44px;cursor:pointer;font-size:.92rem;line-height:1.45}.mg-ja a{color:inherit}'+
    '.konto-dlg input#mg-ja{flex:0 0 auto;width:24px;height:24px;margin:0;padding:0;accent-color:var(--akzent,#A78BFA)}'+
    '.mg-name{margin-top:14px}.mg-name label{display:block;margin:0 0 6px;font-weight:700}.mg-name p{margin:0;font-size:.85rem;color:var(--leise,#B3A9C4)}'+
    '.kd-wen{display:flex;align-items:center;gap:12px;margin:4px 0 14px}.kd-wen p{margin:0;min-width:0}.kd-mail{display:block;color:var(--text,#F5F2FA);font-size:1.05rem;overflow-wrap:anywhere}'+
    '.kd-kreis{flex:0 0 auto;display:grid;place-items:center;width:52px;height:52px;box-sizing:border-box;border:3px solid transparent;border-radius:50%;font-weight:800;font-size:1.2rem;'+
      'background:linear-gradient(var(--panel,#17121F),var(--panel,#17121F)) padding-box,conic-gradient(#E23A3F,#F2B90F,#3A9D4B,#2B6FE0,#9050C8,#E23A3F) border-box}'+   // derselbe Ring wie der Kreis in der Kopfzeile (basis.css)
    '.konto-dlg .kd-ab{width:100%;margin:4px 0 0;background:transparent;color:inherit;border:1.5px solid var(--rand,var(--linie,#2F2740))}'+
    // Am Rechner hängt „Euer Konto“ unter dem Kreis in der Kopfzeile, am Handy kommt es von unten wie jedes Fenster
    'dialog.konto-dlg.kd-ecke{background:var(--panel,#17121F)}'+
    '@media (min-width:600px){dialog.konto-dlg.kd-ecke{margin:64px 12px auto auto;max-width:22rem;border-radius:20px;padding:22px 20px 20px}dialog.konto-dlg.kd-ecke[open]{animation-name:kd-ecke}dialog.konto-dlg.kd-ecke::backdrop{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}@keyframes kd-ecke{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}}'+
    '.mg-klein{margin:10px 0 0;text-align:center;font-size:.82rem;color:var(--leise,#B3A9C4)}';
  function stilEinmal(){ if(document.getElementById('konto-stil')) return; var s=document.createElement('style'); s.id='konto-stil'; s.textContent=STIL; document.head.appendChild(s); }
  var aktuellesThema=null;
  function karte(thema){
    if(!aktiv()) return '';
    stilEinmal(); aktuellesThema=thema;
    var s=sitzung(), p=root.Party&&Party.lesen(thema), z=zustand[thema];
    if(!s || !p || !p.server) return '<div class="konto" id="konto-karte"><b>Noch nicht gespeichert</b>'+
      '<p>Die Party liegt nur auf diesem Gerät. Zum Teilen speichern wir sie geschützt: Nur wer einen Link von euch bekommt, sieht Treffpunkt oder Route. Gast-Eltern brauchen kein Konto.</p>'+
      '<button type="button" class="knopf mittel" data-konto="anmelden">Speichern und teilen</button></div>';
    var st=z==='speichert'?'<span class="stand">Speichert …</span>':z==='fehler'?'<span class="stand schlecht">'+(fehlerArt[thema]==='server'?'Nicht gespeichert, bitte neu laden':'Nicht gespeichert, kein Netz?')+'</span>':'<span class="stand gut">Gespeichert</span>';
    function zeile(r, n){ return '<div class="zeile"><span>'+n+'</span><button type="button" class="knopf klein leer" data-konto-neu="'+r+'">Neuer Link</button></div>'; }
    return '<div class="konto" id="konto-karte"><div class="zeile" style="border:0;padding-top:0"><b>Geschützt gespeichert</b>'+st+'</div>'+
      '<p>Angemeldet als '+esc(s.email)+'. Jeder Link zeigt nur, was er braucht: die Einladung Termin und Treffpunkt, Vorausgeher und Tablet die Route. 30 Tage nach der Party wird alles gelöscht.</p>'+
      '<details><summary>Link sperren</summary><p>Ein neuer Link ersetzt den alten, der geht dann nicht mehr. Den neuen noch einmal schicken.</p>'+
      zeile('gast','Einladung')+zeile('vorausgeher','Vorausgeher')+zeile('spiel','Tablet')+'</details>'+
      '<div class="reihe" style="margin-top:12px"><button type="button" class="knopf klein leer" data-konto="abmelden">Abmelden</button></div></div>';
  }
  function zeichnen(thema){ var e=document.getElementById('konto-karte'); if(e && thema===aktuellesThema){ var d=document.createElement('div'); d.innerHTML=karte(thema); e.replaceWith(d.firstChild); } }
  function melden(t){ try{ root.dispatchEvent(new CustomEvent('konto', {detail:t})); }catch(e){} }

  var dlg=null;
  // Figur oben im Fenster, je Abenteuer dasselbe Bild wie `heldBild` in themen/index.json (UNICORN-246).
  // Ohne Eintrag (Wichtel) bleibt der Kreis weg. Test: tests/konto-held.test.cjs.
  var HELD={einhorn:'themen/einhorn/figuren/funkel.svg', piraten:'themen/piraten/figuren/kringel.webp',
    dino:'themen/dino/figuren/knochenfeld.webp', ritter:'themen/ritter/figuren/dodo.webp',
    detektiv:'themen/detektiv/figuren/kruemel.svg'};
  function fenster(thema, opt){
    opt=opt||{}; bereichOffen=false; if(dlg) dlg.classList.remove('kd-ecke');
    stilEinmal(); aktuellesThema=thema;
    if(!dlg){ dlg=document.createElement('dialog'); dlg.className='konto-dlg'; document.body.appendChild(dlg); }
    var email=(sitzung()&&sitzung().email)||lies('sj.konto.email')||'';
    var IC={schloss:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
      teilen:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/></svg>',
      brief:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
      haken:'<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'};
    var held=HELD[thema] ? '<div class="kd-held"><img alt="" src="'+HELD[thema]+'"></div>' : '';
    var geschickt=0, WARTEN=60;   // Supabase schickt je Adresse höchstens alle 60 Sekunden einen neuen Code (UNICORN-261)
    // Letzte Code-Anfrage merken (UNICORN-295): Wer binnen 60 Sekunden noch einmal anfragt (Fenster zu und wieder auf),
    // bekommt von Supabase 429. Die erste Mail ist da schon raus, also gleich „Code eingeben“ statt „klemmt“.
    function gemerkt(m){ var g=lies(CODE_ZEIT), j=Date.now(); return g && g.m===String(m||'').toLowerCase() && g.t<=j && j-g.t<WARTEN*1000 ? g.t : 0; }
    function merken(m){ geschickt=Date.now(); schreib(CODE_ZEIT, {m:String(m).toLowerCase(), t:geschickt}); }
    function schritt1(fehler){
      dlg.innerHTML='<form method="dialog" id="kd1">'+held+'<h2>'+esc(opt.titel||'Erst eure Party speichern')+'</h2>'+
        '<p class="unter">'+esc(opt.text||'Mit eurer eigenen E-Mail-Adresse. Den Link zum Weiterschicken bekommt ihr gleich danach.')+'</p>'+
        (opt.vorteile===false ? '' : '<ul class="kd-vorteile">'+
          '<li><span class="ic">'+IC.schloss+'</span><span><b>Eure Tour ist geschützt</b><small>Route und Treffpunkt sieht nur, wer euren Link hat.</small></span></li>'+
          '<li><span class="ic">'+IC.teilen+'</span><span><b>Links für Tablet und Gäste</b><small>Die brauchen kein Konto, ein Tipp auf den Link reicht.</small></span></li>'+
          '<li><span class="ic">'+IC.brief+'</span><span><b>Code statt Passwort</b><small>Wir schicken euch einen Code per E-Mail.</small></span></li></ul>')+
        '<label class="kd-wer" for="kd-mail">'+(opt.wer||'<b>Eure</b> E-Mail-Adresse, nicht die vom Empfänger. Dorthin kommt der Code.')+'</label>'+
        '<input type="email" id="kd-mail" autocomplete="email" inputmode="email" placeholder="name@beispiel.de" aria-label="Eure eigene E-Mail-Adresse" required value="'+esc(email)+'">'+
        '<div class="fehler" id="kd-f">'+esc(fehler||'')+'</div>'+
        '<button class="los" id="kd-los" type="submit">Code schicken</button><button class="neben" type="button" id="kd-zu">Später</button></form>';
      dlg.querySelector('#kd-zu').onclick=function(){ dlg.close(); };
      dlg.querySelector('#kd1').onsubmit=function(ev){ ev.preventDefault();
        var m=dlg.querySelector('#kd-mail').value.trim(), b=dlg.querySelector('#kd-los');
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){ dlg.querySelector('#kd-f').textContent='Bitte eine E-Mail-Adresse eingeben.'; return; }
        b.disabled=true; b.textContent='Schickt …'; email=m; schreib('sj.konto.email', m);
        if(opt.codeAngefordert) try{ opt.codeAngefordert(); }catch(e){}   // Messpunkt „Code angefordert“ (UNICORN-259)
        codeSchicken(m).then(function(){ merken(m); schritt2(); }, function(e){ b.disabled=false; b.textContent='Code schicken';
          // Zu früh für dieselbe Adresse (429 „… only request this after N seconds“): kein Defekt, der Code ist unterwegs.
          // Das Limit für alle Mails zusammen („email rate limit exceeded“) bleibt eine Störung.
          var g=gemerkt(m), sek=e && e.status===429 && /after (\d+) seconds?/i.exec(e.message||'');
          if(sek || (g && e && e.status===429)){ geschickt=g || Date.now()-(WARTEN-Math.min(WARTEN, +sek[1]))*1000; schritt2('', true); return; }
          if(technisch(e)){ stoerung(e); return; }
          dlg.querySelector('#kd-f').textContent='Das ging nicht. Bitte die E-Mail-Adresse prüfen.'; });
      };
      setTimeout(function(){ var i=dlg.querySelector('#kd-mail'); if(i && !i.value) i.focus(); }, 60);
    }
    function schritt2(fehler, unterwegs){
      dlg.innerHTML='<form method="dialog" id="kd2"><div class="kd-held" style="width:72px;height:72px"><span class="ic" style="color:var(--akzent,#A78BFA)">'+IC.brief.replace(/20/g,'34')+'</span></div><h2>Code eingeben</h2>'+
        '<p class="unter">'+(unterwegs ? 'Der Code ist schon unterwegs an <span class="mail">'+esc(email)+'</span><br>Schaut in euer Postfach, auch im Spam-Ordner.' : 'Gerade an <span class="mail">'+esc(email)+'</span> geschickt.<br>Nichts da? Schaut im Spam-Ordner nach.')+'<br>Bitte den Code eintippen.</p>'+
        '<input class="code" id="kd-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code" aria-label="Code aus der E-Mail" required>'+
        '<div class="fehler" id="kd-f">'+esc(fehler||'')+'</div>'+
        '<button class="los" id="kd-ok" type="submit">Anmelden</button>'+
        '<button class="neben" type="button" id="kd-nochmal">Code nochmal schicken</button>'+
        '<button class="neben" type="button" id="kd-zurueck">Andere E-Mail</button></form>';
      dlg.querySelector('#kd-zurueck').onclick=function(){ clearInterval(uhr); schritt1(); };
      // „Code nochmal schicken“ (UNICORN-261): Manche erste Mail kommt nicht an (Brevo-Server auf einer Sperrliste),
      // die zweite meist schon. Erst nach 60 Sekunden, vorher zählt der Knopf herunter.
      var nochmal=dlg.querySelector('#kd-nochmal'), uhr=null;
      function rest(){ return Math.max(0, Math.ceil(WARTEN-(Date.now()-geschickt)/1000)); }
      function zeigen(){
        if(!dlg.open || !dlg.contains(nochmal)){ clearInterval(uhr); return; }
        var r=rest(); nochmal.disabled=r>0 || nochmal.dataset.schickt==='1';
        if(nochmal.dataset.schickt!=='1') nochmal.textContent=r>0 ? 'Code nochmal schicken (in '+r+' s)' : 'Code nochmal schicken';
        if(r<=0) clearInterval(uhr);
      }
      function zaehlen(){ clearInterval(uhr); zeigen(); uhr=setInterval(zeigen, 1000); }
      zaehlen();
      nochmal.onclick=function(){
        if(rest()>0){ dlg.querySelector('#kd-f').textContent='Bitte noch kurz warten.'; return; }
        nochmal.dataset.schickt='1'; nochmal.disabled=true; nochmal.textContent='Schickt …';
        codeSchicken(email).then(function(){ delete nochmal.dataset.schickt; merken(email);
            dlg.querySelector('#kd-f').textContent=''; dlg.querySelector('.unter').innerHTML='Neuer Code an <span class="mail">'+esc(email)+'</span> geschickt.<br>Nichts da? Schaut im Spam-Ordner nach.<br>Bitte den Code eintippen.';
            zaehlen(); feld.focus(); },
          function(e){ delete nochmal.dataset.schickt;
            if(e && (e.status===429 || /rate.?limit/i.test((e.code||'')+' '+(e.message||'')))){ geschickt=Date.now(); zaehlen(); dlg.querySelector('#kd-f').textContent='Bitte noch kurz warten.'; return; }
            zaehlen(); if(technisch(e)){ stoerung(e); return; }
            dlg.querySelector('#kd-f').textContent='Das ging nicht. Bitte die E-Mail-Adresse prüfen.'; });
      };
      var feld=dlg.querySelector('#kd-code');
      var warte=null;   // Code-Länge kann 6 bis 10 Ziffern sein: nach kurzer Tipp-Pause selbst prüfen
      feld.addEventListener('input', function(){ var c=feld.value.replace(/\D/g,''); if(c!==feld.value) feld.value=c; clearTimeout(warte);
        if(c.length>=6 && !feld.dataset.los) warte=setTimeout(function(){ feld.dataset.los='1'; dlg.querySelector('#kd2').requestSubmit ? dlg.querySelector('#kd2').requestSubmit() : dlg.querySelector('#kd-ok').click(); }, c.length>=10?0:900); });
      dlg.querySelector('#kd2').onsubmit=function(ev){ ev.preventDefault(); clearTimeout(warte); feld.dataset.los='1';
        var c=feld.value.replace(/\D/g,''), b=dlg.querySelector('#kd-ok');
        if(c.length<6){ dlg.querySelector('#kd-f').textContent='Der Code hat mindestens 6 Ziffern.'; return; }
        b.disabled=true; b.textContent='Prüft …';
        codePruefen(email, c).then(function(){ schreib(CODE_ZEIT, null); return angemeldetWeiter(thema); }).then(function(){ fertig(); },
          function(e){ b.disabled=false; b.textContent='Anmelden'; delete feld.dataset.los;
            if(!(e.status===400||e.status===401||e.status===403) && technisch(e)){ stoerung(e); return; }
            dlg.querySelector('#kd-f').textContent='Der Code stimmt nicht oder ist abgelaufen.'; });
      };
      setTimeout(function(){ feld.focus(); }, 60);
      // Anmeldung über den Link in der Mail (anderer Tab, gleicher Browser): hier von selbst weitermachen,
      // damit die Party gespeichert wird und niemand vor dem Code-Feld hängen bleibt (Fund von Felix, 12. November).
      var durch=false, schauen=function(){
        if(durch || !dlg.open || !dlg.querySelector('#kd2')){ if(!dlg.open || !dlg.querySelector('#kd2')) aufraeumen(); return; }
        if(!angemeldet()) return;
        durch=true; aufraeumen(); var b=dlg.querySelector('#kd-ok'); b.disabled=true; b.textContent='Angemeldet …';
        angemeldetWeiter(thema).then(function(){ fertig(); }, function(){ fertig(); });
      }, aufraeumen=function(){ root.removeEventListener('storage', schauen); root.removeEventListener('focus', schauen); document.removeEventListener('visibilitychange', schauen); };
      root.addEventListener('storage', schauen); root.addEventListener('focus', schauen); document.addEventListener('visibilitychange', schauen);
    }
    function stoerung(e){
      try{ if(root.FehlerMelden) root.FehlerMelden('Anmeldung gestört: '+((e&&e.status)||'kein Netz')+' '+((e&&(e.code||e.message))||''), 'konto.js'); }catch(x){}
      dlg.innerHTML='<div class="kd-fertig">'+held+'<h2>Die Anmeldung klemmt gerade</h2>'+
        '<p class="unter">Kein Problem: Es geht auch ohne. Eure Daten stecken dann direkt im Link. Später könnt ihr euch noch anmelden.</p>'+
        '<button class="los" id="kd-ohne" type="button">Ohne Anmeldung weiter</button><button class="neben" type="button" id="kd-nochmal">Noch mal versuchen</button></div>';
      dlg.querySelector('#kd-nochmal').onclick=function(){ schritt1(); };
      dlg.querySelector('#kd-ohne').onclick=function(){ schreib(NOTWEG, Date.now()); dlg.close(); melden({art:'notweg', thema:thema}); if(opt.weiter) opt.weiter(); };
    }
    function fertig(){
      if(opt.teilen && opt.weiter && root.Party && (Party.lesen(thema)||{}).server){ jetztTeilen(thema, opt.weiter); return; }   // gespeichert: jetzt mit eigenem Tipp teilen (UNICORN-36)
      dlg.innerHTML='<div class="kd-fertig"><div class="haken">'+IC.haken+'</div><h2>Geschafft!</h2><p class="unter" style="margin:0">'+esc(opt.fertig||'Eure Party ist gesichert.')+'</p></div>';
      setTimeout(function(){ if(dlg.open) dlg.close(); if(opt.danach) opt.danach(); }, 1400);
    }
    var schon=!sitzung() && email ? gemerkt(email) : 0;   // neu geöffnet, Code keine 60 Sekunden alt: gleich „Code eingeben“
    if(schon){ geschickt=schon; if(!dlg.open) dlg.showModal(); schritt2('', true); }   // erst öffnen: Der Zähler am Knopf läuft nur im offenen Fenster
    else schritt1();
    if(!dlg.open) dlg.showModal();
  }
  function angemeldetWeiter(thema){
    return holen()['catch'](function(){ return 0; }).then(function(n){ return sync(thema, true).then(function(){ return n; }, function(){ return n; }); })
      // Wichtel (UNICORN-296): liegt einer auf dem Gerät, ins Konto damit; sonst den aus dem Konto holen (nach dem Abmelden wieder da)
      .then(function(n){ return (wichtelDa() ? hoechstens(wichtelSichern(), 8000) : wichtelZurueck()).then(function(){ return n; }, function(){ return n; }); })
      .then(function(n){ zeichnen(thema); melden({art:'angemeldet', thema:thema, geholt:n}); });
  }

  // ---------- Einstellungen (UNICORN-433, vorher das Fenster „Mein Bereich“, UNICORN-28) ----------
  // Eigene Seite einstellungen.html (UNICORN-495): je Abenteuer eine Karte in seiner Farbwelt, alle im selben Aufbau. Party, Schnellstart und
  // Wichtel: oben Bild, Name und Stand (führt hinein), darunter „Zum Ausdrucken“, „Links teilen“, „Mails“, was es dort eben gibt, unten Löschen.
  // Geschafftes steht darunter, mit Ausdrucken. Wer angemeldet ist und „Abmelden“ stehen im Fenster „Euer Konto“ (Kreis oben rechts), nicht hier.
  // „Link teilen“ gibt den bestehenden Link weiter und macht nie einen neuen. „Neuer Link“ liegt hinter „⋯“.
  var bereichOffen=false, meinungOffen=false;   // bereichOffen: Fenster „Euer Konto“
  // Blatt für das Feedback: schließt mit ×, mit Tipp daneben
  function blatt(){
    stilEinmal();
    if(!dlg){ dlg=document.createElement('dialog'); dlg.className='konto-dlg'; document.body.appendChild(dlg); }
    dlg.classList.remove('kd-ecke'); dlg.removeAttribute('aria-labelledby');
    if(!dlg.__mb){ dlg.__mb=true;
      dlg.addEventListener('close', function(){ bereichOffen=false; meinungOffen=false; });
      dlg.addEventListener('click', function(ev){
        if(!meinungOffen && !bereichOffen) return;
        var r=dlg.getBoundingClientRect(), draussen=ev.target===dlg && (ev.clientX<r.left || ev.clientX>r.right || ev.clientY<r.top || ev.clientY>r.bottom);
        if(draussen || ev.target.closest('[data-mb="zu"]')){ dlg.close(); return; }
        if(meinungOffen) meinungKlick(ev);
      });
      dlg.addEventListener('keydown', function(ev){             // Sterne mit den Pfeiltasten
        var st=meinungOffen && ev.target.closest && ev.target.closest('[data-stern]'), d=ev.key==='ArrowRight'||ev.key==='ArrowUp' ? 1 : ev.key==='ArrowLeft'||ev.key==='ArrowDown' ? -1 : 0;
        if(st && d){ ev.preventDefault(); sterneSetzen(Math.max(1, Math.min(5, (mg.sterne||+st.getAttribute('data-stern'))+d))); }
      });
    }
    return dlg;
  }
  // Wichtel (UNICORN-211): nur, wenn auf diesem Gerät begonnen
  function wichtelDaFuerKonto(){ var wahl=lies('sj.wichtel'), g=lies('sj.wichtel.gespielt')||[]; return !!((wahl && (+wahl.schritt>0 || wahl.nr)) || g.length); }
  function wichtelErinnern(an){
    try{ localStorage.setItem('sj.wichtel.erinnern', JSON.stringify(!!an)); }catch(e){}
    if(root.WichtelKonto && WichtelKonto.erinnern) return WichtelKonto.erinnern(!!an);   // auf der Wichtel-Seite: mit dem ganzen Plan
    var s=sitzung(); if(!s || !s.id) return Promise.resolve(false);
    var body={erinnern:!!an, erinnern_seit: an ? new Date().toISOString() : null};
    return token().then(function(t){ return anfrage('/rest/v1/wichtel?owner=eq.'+encodeURIComponent(s.id), {method:'PATCH', token:t, prefer:'return=minimal', body:body}); }).then(function(){ return true; }, function(){ return false; });
  }
  // ---------- Fenster „Euer Konto“ (UNICORN-495) ----------
  // Der Kreis oben rechts öffnet es auf jeder Seite: wer angemeldet ist, was das Konto kann, „Abmelden“. Sonst nichts.
  // Alles andere (Abenteuer, Links, Mails, Aussehen) steht auf der Seite „Einstellungen“. Am Rechner hängt es unter dem Kreis, am Handy kommt es von unten.
  function bereich(){
    var s=sitzung(); if(!s) return;
    blatt(); bereichOffen=true; meinungOffen=false; if(!aktuellesThema) aktuellesThema='einhorn';
    dlg.classList.add('kd-ecke'); dlg.setAttribute('aria-labelledby','kd-konto-t');
    dlg.innerHTML='<div class="mb kd-konto"><button type="button" class="kd-zu" data-mb="zu" aria-label="Schließen">×</button>'+
      '<h2 id="kd-konto-t">Euer Konto</h2><div class="kd-wen"><span class="kd-kreis" aria-hidden="true">'+esc(String(s.email||'?').charAt(0).toUpperCase())+'</span><p>Angemeldet als<b class="kd-mail">'+esc(s.email)+'</b></p></div>'+
      '<p>Eure Partys und euer Wichtel-Plan liegen in diesem Konto. Meldet ihr euch auf einem anderen Gerät an, sind sie auch dort.</p>'+
      '<button type="button" class="kd-ab" data-konto="abmelden">Abmelden</button></div>';
    if(!dlg.open) dlg.showModal();
  }
  // Nach „Abmelden“ im Fenster: dort steht auch das Ergebnis
  function abgemeldetZeigen(text, weg){
    dlg.innerHTML='<div class="mb kd-konto"><h2 id="kd-konto-t">Abgemeldet</h2><p class="kd-abgemeldet" role="status">'+esc(text)+'</p><button type="button" class="los" data-mb="zu">Schließen</button></div>';
    try{ dlg.querySelector('[data-mb="zu"]').focus(); }catch(e){}
    // Diese Seite zeigt gerade, was eben vom Gerät verschwunden ist: nach dem Schließen zur Übersicht
    if(weg && /\/(party|planer|papier|druck|bereit|vorlesen|wichtel)(\.html)?$/.test(location.pathname)) dlg.addEventListener('close', function(){ location.href='./'; }, {once:true});
  }
  // Anmelden, ohne dass gleich etwas gesichert werden muss: Kopfzeile und leere „Einstellungen“
  function anmelden(thema){
    if(root.Party && Party.lesen && Party.lesen(thema)){ bereit(thema); return; }   // Party auf dem Gerät: gleich mit sichern
    fenster(thema, {titel:'Anmelden', vorteile:false, text:'Mit eurer E-Mail-Adresse. Wir schicken euch einen Code, dann sind eure Partys auch auf diesem Gerät.', wer:'<b>Eure</b> E-Mail-Adresse', fertig:'Angemeldet.'});
  }
  var einst={el:null, themen:{}, offen:{}, auf:{}, frage:null, meldung:'', zurueck:null};   // auf: aufgeklappte Zeilen, zurueck: gelöschte Route für „Rückgängig“
  var LINKS=[['gast','Gast-Eltern','Sehen Zeit und Ort und sagen zu. Die Route bleibt geheim.','Einladung teilen'],
    ['vorausgeher','Vorausgeher','Sieht Route und Stationen zum Aufbauen.','Link teilen'],
    ['spiel','Tablet','Öffnet die ganze Tour für den Partytag.','Link teilen']];
  var PUNKTE='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  var PFEIL='<svg class="pf" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
  // Alle Partys auf diesem Gerät, die nächste zuerst, gefeierte danach (die jüngste zuerst)
  function allePartys(){
    var l=[];
    try{ for(var i=0;i<localStorage.length;i++){ var m=/^sj\.party\.([a-z0-9-]+)$/.exec(localStorage.key(i)||''); if(!m) continue;
      var p=root.Party && Party.lesen(m[1]); if(p && Party.datum(p) && !isNaN(Party.datum(p).getTime())) l.push(p); } }catch(e){}
    function vorbei(p){ var t=Party.tageBis(p); return t!=null && t<0; }
    return l.sort(function(a, b){ var va=vorbei(a), vb=vorbei(b), da=Party.datum(a).getTime(), db=Party.datum(b).getTime();
      return va!==vb ? (va ? 1 : -1) : va ? db-da : da-db; });
  }
  // Kopf jeder Karte: Bild, Name, Stand. Mit Ziel führt er hinein.
  function kopfHtml(th, name, unter, ziel){
    var t=einst.themen[th]||{}, innen=(t.cover ? '<img src="'+esc(t.cover)+'" alt="">' : '')+'<span class="es-name"><b>'+esc(name)+'</b><span>'+esc(unter)+'</span></span>';
    return ziel ? '<a class="es-kopf" href="'+esc(ziel)+'">'+innen+PFEIL+'</a>' : '<div class="es-kopf">'+innen+'</div>';
  }
  function zeileHtml(name, unter, ziel, extra){ return '<a class="es-zeile"'+(extra||'')+' href="'+esc(ziel)+'"><span><b>'+esc(name)+'</b>'+(unter ? '<small>'+esc(unter)+'</small>' : '')+'</span>'+PFEIL+'</a>'; }
  // Zeile zum Aufklappen: zu steht nur da, worum es geht. Offen bleibt offen, wenn die Seite neu zeichnet.
  function aufHtml(th, id, name, unter, innen){
    return '<details class="es-auf" data-es-auf="'+id+'"'+(einst.auf[th+'.'+id] ? ' open' : '')+'><summary class="es-zeile"><span><b>'+esc(name)+'</b><small data-es-kurz>'+esc(unter)+'</small></span>'+PFEIL+'</summary><div class="es-innen">'+innen+'</div></details>';
  }
  function mailsKurz(p){ var l=[]; if(p.vortagMail) l.push('am Tag davor'); if(p.nachherMail) l.push('am Morgen danach'); var t=l.join(' und '); return t ? t.charAt(0).toUpperCase()+t.slice(1) : 'Keine Mail'; }
  function wann(p){ return Party.datumText(Party.datum(p))+', '+p.start+' Uhr'; }
  // Häkchen für die beiden Mails zur Party (UNICORN-254, UNICORN-447): je ein eigenes, nie vorausgewählt. Bei „Aus“ bleibt es leer.
  function vortagSchalter(p){
    var th=esc(p.thema);
    return '<label class="es-zeile es-schalter"><span><b>Mail am Tag vor der Party</b><small>'+(p.material==='papier' ? 'Erinnert euch, alles bereitzulegen.' : 'Mit dem Link zu „Startklar“.')+' Abbestellen geht jederzeit.</small></span>'+
      '<input type="checkbox" role="switch" data-es-vortag id="mb-vortag-'+th+'"'+(p.vortagMail ? ' checked' : '')+'></label>';
  }
  // Setzt ein Häkchen und schickt es zum Server; klappt das nicht, steht wieder der alte Stand da.
  function mailSetzen(th, feld, an){
    var p=root.Party && Party.lesen(th); if(!p || p.fremd) return Promise.reject(new Error('keine Party'));
    var vorher=p[feld]||null; p[feld]=an ? new Date().toISOString() : null; schreib('sj.party.'+th, p);
    return sync(th, true)['catch'](function(e){ var q=Party.lesen(th); if(q){ q[feld]=vorher; schreib('sj.party.'+th, q); } throw e; });
  }
  // Was es zu einer Party zu drucken gibt. Auf Papier alle Blätter, mit Tablet die Karten der Route, dazu immer Einladung und Urkunden.
  function druckZeilen(p){
    var th=esc(p.thema), pl=Party.plan(p.thema), l=[];
    if(p.material==='papier') l.push(['Alle Blätter', 'Karten, Stationskarten zum Vorlesen, Fundstücke', 'papier.html?thema='+th]);
    else if(p.ort!=='drinnen' && pl && (pl.stationen||[]).length) l.push(['Schatzkarte und Wegkarten', 'Mit eurer Route', 'papier.html?thema='+th+'&teil=route']);
    l.push(['Einladung und Urkunden', 'Mit den Namen aus eurer Party', 'druck.html?thema='+th]);
    return l;
  }
  function partyKarte(p, s){
    var th=p.thema, name=parteiName(p), gesichert=!!(s && p.server && p.server.id), t=einst.themen[th]||{}, vorbei=!!(root.Stand && Stand.party(p).ende), tage=Party.tageBis(p);
    var h='<section class="es-karte" data-welt="'+esc(th)+'" data-es="'+esc(th)+'" aria-label="'+esc(name)+'">'+kopfHtml(th, name, wann(p)+(t.titel ? ' · '+t.titel : ''), 'party.html?thema='+th);
    var dr=druckZeilen(p);
    h+=aufHtml(th, 'druck', 'Zum Ausdrucken', dr.map(function(z){ return z[0]; }).join(', '), dr.map(function(z){ return zeileHtml(z[0], z[1], z[2]); }).join(''));
    if(!vorbei && (gesichert || !aktiv())){   // nach der Party braucht niemand mehr einen Link, das Danke steht auf der Party-Seite
      var links=LINKS.filter(function(z){ return !(z[0]==='spiel' && p.material==='papier'); });   // auf Papier gibt es kein Tablet
      h+=aufHtml(th, 'links', 'Links teilen', links.map(function(z){ return z[1]; }).join(', '), links.map(function(z, i){
        var auf=gesichert && !!einst.offen[th+'.'+z[0]];
        return '<div class="es-link"><div class="es-link-zeile"><p><b>'+z[1]+'</b><span>'+z[2]+'</span></p>'+
          '<button type="button" class="knopf klein'+(i ? ' leer' : '')+'" data-es-teilen="'+z[0]+'">'+z[3]+'</button>'+
          (gesichert ? '<button type="button" class="es-mehr" data-es-mehr="'+z[0]+'" aria-expanded="'+auf+'" aria-label="Mehr zum Link für '+z[1]+'">'+PUNKTE+'</button>' : '')+'</div>'+
          (auf ? '<div class="es-neu"><span>Link in falsche Hände geraten? Ein neuer Link sperrt den alten.</span><button type="button" class="knopf klein leer" data-konto-neu="'+z[0]+'">Neuer Link</button></div>' : '')+'</div>';
      }).join('')+'<p class="es-ok" role="status" data-es-ok></p>');
    }
    // Eigenes Häkchen je Mail (UNICORN-254, UNICORN-447, LEG-3): nie vorausgewählt, ohne Häkchen keine Mail. Bis zum Partytag, danach gehen keine mehr raus.
    if(gesichert && !(tage<0)) h+=aufHtml(th, 'mails', 'Mails', mailsKurz(p), vortagSchalter(p)+'<label class="es-zeile es-schalter"><span><b>Mail am Morgen nach der Party</b><small>Mit dem Danke-Link und der Frage, wie es war. Abbestellen geht jederzeit.</small></span>'+
      '<input type="checkbox" role="switch" data-es-nachher id="mb-nachher-'+esc(th)+'"'+(p.nachherMail ? ' checked' : '')+'></label><p class="fehler" role="status" data-es-f></p>');
    if(aktiv() && !gesichert && !vorbei) h+='<p class="es-sichern">'+(s ? 'Liegt noch nur auf diesem Gerät. Gesichert könnt ihr Einladung und Links teilen.'
      : 'Liegt nur auf diesem Gerät. Mit Anmeldung ist die Party gesichert, und ihr könnt Einladung und Links teilen.')+'</p>'+
      '<button class="knopf" type="button" data-konto="anmelden">'+(s ? 'Party sichern' : 'Anmelden und sichern')+'</button>';
    var weg=new Date(Party.datum(p).getTime()+30*864e5).toLocaleDateString('de-DE', {day:'numeric', month:'long'});
    h+='<div class="es-loeschen'+(einst.frage===th ? ' fragt' : '')+'" id="mb-loeschen-'+esc(th)+'">'+(einst.frage===th ? loeschFrageHtml(name) :
      (gesichert ? '<p>Am '+esc(weg)+' löschen wir diese Party von selbst.</p>' : vorbei ? '<p>Liegt nur auf diesem Gerät.</p>' : '')+'<button type="button" class="textknopf mb-loeschen" data-mb="loeschen">Jetzt löschen</button>')+'</div>';
    return h+'</section>';
  }
  function fremdKarte(p, s){        // fremde Party (PBIM-24): nicht als „eure“ zeigen
    return '<section class="es-karte" data-welt="'+esc(p.thema)+'" data-es="'+esc(p.thema)+'" aria-label="'+esc(parteiName(p))+'">'+kopfHtml(p.thema, parteiName(p), wann(p)+' · gehört jemand anderem')+
      '<h3>Über einen Link geöffnet</h3><p>Ansehen und spielen geht. Speichern und Links teilen kann nur, wer die Party angelegt hat.</p>'+
      ((Party.eigeneGesichert(p.thema) || s) ? '<button class="knopf leer" type="button" data-konto="eigene">Meine eigene Party öffnen</button>' : '')+'</section>';
  }
  // Routen ohne Party (UNICORN-495): Schnellstart oder Entwurf. Sie liegen nur auf dem Gerät, die Druckdateien sind einen Tipp weit weg.
  function alleRouten(){
    var l=[];
    try{ for(var i=0;i<localStorage.length;i++){ var m=/^sj\.plan\.([a-z0-9-]+)$/.exec(localStorage.key(i)||''); if(!m || lies('sj.party.'+m[1])) continue;
      var pl=root.Party && Party.plan(m[1]); if(pl && (pl.stationen||[]).length>1) l.push(pl); } }catch(e){}
    return l.sort(function(a, b){ return String(b.stand||'')<String(a.stand||'') ? -1 : 1; });
  }
  function routeText(pl){ var m=Math.round(+pl.strecke||0); return pl.variante==='c' || !m ? (pl.variante==='c' ? 'drinnen' : 'Route geplant') : 'Route '+(m<1000 ? m+' m' : (Math.round(m/100)/10).toString().replace('.', ',')+' km'); }
  function routeKarte(pl){
    var th=pl.thema, t=einst.themen[th]||{}, name=t.titel||'Eure Schatzsuche', sn=root.Stand && Stand.schnell ? Stand.schnell(pl) : null, nr=Party.nachRoute(th, pl), ort='&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen');
    var druck=sn ? sn.drucken : pl.variante==='c' ? 'papier.html?thema='+th+'&schnell=1'+ort : 'papier.html?thema='+th+'&teil=route';
    return '<section class="es-karte" data-welt="'+esc(th)+'" data-es-route="'+esc(th)+'" aria-label="'+esc(name)+'">'+
      kopfHtml(th, name, sn ? (sn.ende ? 'Schnellstart · '+sn.text : 'Schnellstart · '+routeText(pl)+' · '+sn.text) : 'Entwurf · '+routeText(pl)+' · noch keine Party', sn ? (sn.ende ? sn.drucken : sn.weiter.ziel) : nr.ziel)+
      zeileHtml('Zum Ausdrucken', sn || pl.variante==='c' ? 'Karten, Stationskarten zum Vorlesen, Fundstücke, Urkunden' : 'Schatzkarte und Wegkarten mit eurer Route', druck, ' data-es-druck')+
      (sn ? (sn.ende ? '' : zeileHtml('Tour starten', 'Station für Station zum Vorlesen am Handy', sn.tour)) : zeileHtml('Party anlegen', 'Mit Einladung, Links und Tablet', 'party.html?thema='+th))+
      '<div class="es-loeschen"><p>Liegt nur auf diesem Gerät.</p><button type="button" class="textknopf mb-loeschen" data-es-route-weg="'+esc(th)+'">Jetzt löschen</button></div></section>';
  }
  // Wichtel (UNICORN-495): eine Karte wie alle anderen. Der Schalter für die Mail steht nur da, solange noch eine Geschichte kommt.
  function wichtelStandHier(){
    if(!wichtelDaFuerKonto() || !(root.Stand && Stand.wichtelStand)) return null;
    var d=new Date(), h=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    try{ return Stand.wichtelStand(lies('sj.wichtel'), lies('sj.wichtel.gespielt'), h); }catch(e){ return null; }
  }
  function wichtelKarte(st, s){
    return '<section class="es-karte" data-welt="wichtel" data-es-wichtel aria-label="Wichtel Bommi">'+kopfHtml('wichtel', 'Wichtel Bommi', st.text, 'wichtel.html')+
      aufHtml('wichtel', 'druck', 'Zum Ausdrucken', 'Druckvorlagen, Zeitplan', zeileHtml('Druckvorlagen für alle Geschichten', 'Als PDF', 'themen/wichtel/druckvorlagen.pdf', ' target="_blank" rel="noopener"')+zeileHtml('Euer Zeitplan', 'Dort auf „Plan ausdrucken“ tippen', 'wichtel.html#zeitplan'))+
      (s && !st.ende ? '<label class="es-zeile es-schalter"><span><b>Mail am Vorabend</b><small>Bommi erinnert euch vor jeder Geschichte. Abbestellen geht jederzeit.</small></span>'+
        '<input type="checkbox" role="switch" id="mb-erinnern"'+(lies('sj.wichtel.erinnern') ? ' checked' : '')+'></label><p class="fehler" role="status" id="mb-erinnern-f"></p>' : '')+
      '<p class="es-klein">'+(s ? 'Euer Wichtel-Plan liegt im Konto, am 31. Januar löschen wir ihn von selbst.' : 'Liegt nur auf diesem Gerät.'+(aktiv() && !st.ende ? ' Angemeldet erinnert euch Bommi per Mail.' : ''))+'</p></section>';
  }
  function einstZeichnen(){
    var el=einst.el; if(!el) return;
    var s=sitzung(), l=allePartys(), w=wichtelStandHier(), offen=[], fertig=[];
    function dazu(ende, html){ (ende ? fertig : offen).push(html); }
    l.filter(function(p){ return !p.fremd; }).forEach(function(p){ dazu(!!(root.Stand && Stand.party(p).stufe==='geschafft'), partyKarte(p, s)); });
    alleRouten().forEach(function(pl){ dazu(!!pl.geschafft && pl.weg==='schnell', routeKarte(pl)); });
    if(w) dazu(w.ende, wichtelKarte(w, s));
    l.filter(function(p){ return p.fremd; }).forEach(function(p){ offen.push(fremdKarte(p, s)); });
    if(!aktuellesThema) aktuellesThema=(l[0] && l[0].thema) || 'einhorn';
    var fokus=document.activeElement && el.contains(document.activeElement) ? fokusPfad(document.activeElement) : null;
    el.innerHTML=(einst.meldung ? '<p class="es-ok es-meldung" role="status">'+esc(einst.meldung)+(einst.zurueck ? ' <button type="button" class="textknopf" data-es-zurueck>Rückgängig</button>' : '')+'</p>' : '')+
      (offen.length || fertig.length ? '<h2 class="es-h">Eure Abenteuer</h2><div class="es-partys">'+(offen.length ? offen.join('') : '<p class="es-klein es-nichts">Gerade läuft nichts. <a href="./#/alle">Abenteuer aussuchen</a></p>')+'</div>'+
          (fertig.length ? '<h2 class="es-h">Geschafft</h2><div class="es-partys">'+fertig.join('')+'</div>' : '')
        : '<section class="es-karte es-leer"><h2>Noch nichts angefangen</h2><p>Sobald ihr ein Abenteuer plant, steht es hier: zum Ausdrucken, mit Links und Mails.</p><a class="knopf" href="./#/alle">Abenteuer aussuchen</a>'+
          (aktiv() && !s ? '<p class="es-klein">Zum Ausprobieren braucht ihr kein Konto. Schon eine Party auf einem anderen Gerät? Meldet euch an, dann holen wir sie hierher.</p><button type="button" class="knopf leer" data-konto="anmelden">Anmelden</button>' : '')+'</section>');
    if(fokus){ var f=el.querySelector(fokus); if(f) try{ f.focus({preventScroll:true}); }catch(x){} }
  }
  function fokusPfad(e){        // Knopf nach dem Neuzeichnen wiederfinden
    var k=e.closest('[data-es]'), vor=k ? '[data-es="'+k.getAttribute('data-es')+'"] ' : '';
    var a=['data-es-mehr','data-es-teilen','data-konto-neu','data-mb','data-konto','data-es-route-weg'].filter(function(x){ return e.hasAttribute(x); })[0];
    return a ? vor+'['+a+'="'+e.getAttribute(a)+'"]' : null;
  }
  function linkTeilen(th, rolle, box){
    var p=root.Party && Party.lesen(th); if(!p || p.fremd) return;
    var pl=Party.plan(th), ok=box && box.querySelector('[data-es-ok]');
    var link=rolle==='gast' ? Party.einladungsLink(p, pl) : rolle==='vorausgeher' ? Party.vorausgeherLink(p, pl) : Party.spielLink(p, pl);   // nur lesen, nie erzeugen
    if(!link){ if(ok) ok.textContent='Der Link fehlt noch. Bitte die Seite neu laden.'; return; }
    var titel=(rolle==='gast' ? 'Einladung: ' : rolle==='vorausgeher' ? 'Aufbau: ' : 'Tour: ')+parteiName(p);
    if(navigator.share){ navigator.share({title:titel, url:link})['catch'](function(){}); return; }
    function fertig(){ if(ok) ok.textContent=rolle==='gast' ? 'Einladungslink kopiert. In die Eltern-Gruppe schicken.' : 'Link kopiert. Jetzt weiterschicken.'; }
    try{ navigator.clipboard.writeText(link).then(fertig, function(){ prompt('Link kopieren:', link); }); }catch(x){ prompt('Link kopieren:', link); }
  }
  function einstKlick(ev){
    var t=ev.target, k=t.closest && t.closest('[data-es]'), th=k ? k.getAttribute('data-es') : null, b;
    aktuellesThema=th || aktuellesThema;
    if(th && (b=t.closest('[data-es-teilen]'))){ linkTeilen(th, b.getAttribute('data-es-teilen'), k); return; }
    if(th && (b=t.closest('[data-es-mehr]'))){ var sl=th+'.'+b.getAttribute('data-es-mehr'); einst.offen[sl]=!einst.offen[sl]; einstZeichnen(); return; }
    if(b=t.closest('[data-es-route-weg]')){ routeLoeschen(b.getAttribute('data-es-route-weg')); return; }
    if(t.closest('[data-es-zurueck]') && einst.zurueck){
      var z=einst.zurueck; Party.planZurueck(z.thema, z.was); if(z.zeit!=null) zuletztSetzen(z.thema, z.zeit); einst.zurueck=null; einst.meldung=''; einstZeichnen();
      var rk=einst.el.querySelector('[data-es-route="'+z.thema+'"] [data-es-route-weg]'); if(rk) try{ rk.focus({preventScroll:true}); }catch(x){}
      return;
    }
    if(th && t.closest('[data-mb="loeschen"]')){ einst.frage=th; einstZeichnen(); var fb=einst.el.querySelector('[data-es="'+th+'"] [data-mb="behalten"]'); if(fb) fb.focus(); return; }
    if(th && t.closest('[data-mb="behalten"]')){ einst.frage=null; einstZeichnen(); return; }
    if(th && t.closest('[data-mb="weg"]')){
      var p=root.Party && Party.lesen(th), box=document.getElementById('mb-loeschen-'+th), name=parteiName(p); if(!p || p.fremd || !box) return;
      loeschAusFrage(box, th).then(function(ok){ if(!ok) return; einst.frage=null; einst.zurueck=null; einst.meldung=name+' gelöscht.'; einstZeichnen(); });
    }
  }
  // Route löschen wie auf der Übersicht (UNICORN-432): ein Tipp, dann „Rückgängig“. Sie liegt nur hier, sonst geht nichts verloren.
  function zuletztSetzen(th, zeit){ var z=lies('sj.zuletzt')||{}; if(zeit==null) delete z[th]; else z[th]=zeit; schreib('sj.zuletzt', z); }
  function routeLoeschen(th){
    if(!root.Party || !Party.planLoeschen || Party.lesen(th)) return;
    var name=(einst.themen[th]||{}).titel||'Route', zeit=(lies('sj.zuletzt')||{})[th];
    einst.zurueck={thema:th, zeit:zeit, was:Party.planLoeschen(th)}; zuletztSetzen(th, null); einst.meldung=name+' gelöscht.'; einstZeichnen();
    var b=einst.el.querySelector('[data-es-zurueck]'); if(b) try{ b.focus(); }catch(x){}
  }
  function einstAenderung(ev){
    var cb=ev.target, k=cb.closest && cb.closest('[data-es]'), th=k && k.getAttribute('data-es');
    var feld=cb.hasAttribute('data-es-nachher') ? 'nachherMail' : cb.hasAttribute('data-es-vortag') ? 'vortagMail' : '';
    if(th && feld){        // Häkchen „Mail am Morgen nach der Party“ (UNICORN-254, LEG-3) und „Mail am Tag vor der Party“ (UNICORN-447)
      var f=k.querySelector('[data-es-f]'); if(f) f.textContent='';
      var kurz=function(){ var e=k.querySelector('[data-es-auf="mails"] [data-es-kurz]'); if(e) e.textContent=mailsKurz(Party.lesen(th)||{}); };
      mailSetzen(th, feld, cb.checked)['catch'](function(){ cb.checked=!!((Party.lesen(th)||{})[feld]); kurz(); if(f) f.textContent='Hat gerade nicht geklappt. Bitte gleich noch einmal.'; });
      kurz();
      return;
    }
    if(cb.id==='mb-erinnern'){                          // Schalter „Mail am Vorabend“ beim Wichtel (UNICORN-211)
      var fe=document.getElementById('mb-erinnern-f'); if(fe) fe.textContent='';
      Promise.resolve(wichtelErinnern(cb.checked)).then(function(ok){
        if(ok!==false) return;
        cb.checked=!cb.checked; try{ localStorage.setItem('sj.wichtel.erinnern', JSON.stringify(cb.checked)); }catch(e){}
        if(fe) fe.textContent='Hat gerade nicht geklappt. Bitte gleich noch einmal.';
      });
    }
  }
  // Seite einstellungen.html: el ist der Platz für die Karten. Titel und Cover kommen aus themen/index.json.
  function einstellungen(el){
    if(!el) return; einst.el=el; stilEinmal();
    el.addEventListener('click', einstKlick); el.addEventListener('change', einstAenderung);
    el.addEventListener('toggle', function(ev){ var d=ev.target, k=d.closest && d.closest('.es-karte'); if(k && d.hasAttribute('data-es-auf')) einst.auf[k.getAttribute('data-welt')+'.'+d.getAttribute('data-es-auf')]=d.open; }, true);
    einstZeichnen();
    try{ fetch('themen/index.json').then(function(r){ return r.json(); }).then(function(j){
      ((j && j.themen)||[]).forEach(function(t){ if(t && t.id) einst.themen[t.id]={titel:t.titel, cover:t.cover}; });
      if(j && j.saison && j.saison.welt) einst.themen[j.saison.welt]=einst.themen[j.saison.welt]||{titel:j.saison.titel};
      einstZeichnen();
    })['catch'](function(){}); }catch(e){}
  }
  root.addEventListener('konto', function(ev){
    var a=ev.detail && ev.detail.art || '';
    if(einst.el && /^(angemeldet|abgemeldet|neuer-link|party-geloescht|geholt|eigene)$/.test(a)){
      einst.zurueck=null;
      if(a==='neuer-link') einst.meldung='Neuer Link gemacht. Der alte geht nicht mehr.';
      else if(a==='abgemeldet' || a==='angemeldet') einst.meldung='';   // steht im Fenster
      einstZeichnen();
    }
  });
  // ---------- Feedback zur App (UNICORN-30): 1 bis 5 Sterne und freier Text, ohne Namen ----------
  // Geht auch ohne Anmeldung. Gespeichert werden Sterne, Text, von wo es kam und der Stand der Party, sonst nichts.
  var STERN='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  var STERN_WORT=['', 'Gar nicht gut', 'Nicht so gut', 'Geht so', 'Gut', 'Super'];
  var mg={sterne:0, wo:'', stand:''};
  function meinungGeben(sterne, text, wo, stand){ return anfrage('/rest/v1/rpc/meinung_geben', {method:'POST', body:{p_sterne:sterne, p_text:text||'', p_wo:wo||'', p_stand:stand||''}}); }
  // Elternstimmen (UNICORN-320, LEG-12): Häkchen „darf auf schatzweg.de stehen“ mit Vorname. Nur angemeldet und nach dem Partytag.
  // Das entscheidet der Server (stimme_moeglich) und prüft es beim Speichern noch einmal (stimme_geben). Antwortet er nicht, gibt es kein Häkchen.
  // Wortlaut geändert? Neue Fassung hier und in server/supabase.sql eintragen.
  var STIMME_FASSUNG='2026-12-18', OHNE_NAMEN='Ohne Namen. Bitte keine persönlichen Daten hineinschreiben.';
  function stimmeMoeglich(){ return token().then(function(t){ return anfrage('/rest/v1/rpc/stimme_moeglich', {method:'POST', token:t, body:{}}); }).then(function(l){ return Array.isArray(l) ? l : []; }); }
  function stimmeGeben(sterne, text, wo, vorname, thema){
    return token().then(function(t){ return anfrage('/rest/v1/rpc/stimme_geben', {method:'POST', token:t, body:{p_sterne:sterne, p_text:text, p_wo:wo||'', p_vorname:vorname, p_thema:thema, p_wortlaut:STIMME_FASSUNG}}); });
  }
  function stimmeHtml(){
    return '<div class="mg-stimme" hidden><label class="mg-ja"><input type="checkbox" id="mg-ja"><span>Ja, ihr dürft meinen Text mit meinem Vornamen und unserem Abenteuer öffentlich auf schatzweg.de zeigen. Ihr dürft ihn kürzen, aber nicht ändern. '+
      'Das ist freiwillig, und ich kann es jederzeit per Mail an hallo@schatzweg.de widerrufen. Mehr dazu: <a href="datenschutz.html#elternstimmen" target="_blank" rel="noopener">Datenschutz</a></span></label>'+
      '<div class="mg-name" hidden><label for="mg-vorname">Euer Vorname</label><input type="text" id="mg-vorname" maxlength="40" autocomplete="given-name" aria-describedby="mg-name-hinweis">'+
      '<p id="mg-name-hinweis">Nur euer eigener Vorname. Bitte nennt auch im Text keine Namen von Kindern.</p></div></div>';
  }
  function stimmeAn(){ var b=dlg.querySelector('.mg-stimme'), j=dlg.querySelector('#mg-ja'); return !!(b && !b.hidden && j.checked); }
  function stimmeZeigen(){                              // Häkchen erst, wenn etwas im Textfeld steht; Vorname erst mit Häkchen
    var b=dlg.querySelector('.mg-stimme'); if(!b) return;
    b.hidden=!(mg.stimme && dlg.querySelector('#mg-text').value.trim());
    var an=stimmeAn(); dlg.querySelector('.mg-name').hidden=!an;
    dlg.querySelector('.mg-klein').textContent=an ? 'Mit eurem Vornamen. Bitte sonst keine persönlichen Daten hineinschreiben.' : OHNE_NAMEN;
  }
  // Wert-Frage nach der Party (UNICORN-115, für STRAT-8): anonym, nur Stufe und Betrag
  function wertGeben(stufe, betrag, thema){ return anfrage('/rest/v1/rpc/wert_geben', {method:'POST', body:{p_stufe:stufe, p_betrag:betrag, p_thema:thema||'einhorn'}}); }
  function partyStand(thema){ var p=root.Party && thema ? Party.lesen(thema) : null, t=p ? Party.tageBis(p) : null; return !p ? 'ohne-party' : t!=null && t<0 ? 'gefeiert' : 'in-planung'; }
  function sterneHtml(n){
    var h=''; for(var i=1;i<=5;i++) h+='<button type="button" role="radio" aria-checked="'+(i===n)+'" class="'+(i<=n?'an':'')+'" data-stern="'+i+'" aria-label="'+i+(i===1?' Stern':' Sterne')+'">'+STERN+'</button>';
    return h;
  }
  function sterneSetzen(n){
    mg.sterne=n; dlg.querySelector('.mg-sterne').innerHTML=sterneHtml(n); dlg.querySelector('.mg-wort').textContent=STERN_WORT[n]||''; dlg.querySelector('.fehler').textContent='';
    var f=dlg.querySelector('[data-stern="'+n+'"]'); if(f) f.focus();
  }
  function meinung(opt){
    opt=opt||{}; if(!aktiv()) return;
    blatt(); bereichOffen=false;
    mg={sterne:Math.max(0, Math.min(5, Math.round(+opt.sterne||0))), wo:opt.wo||'', stand:opt.stand||partyStand(opt.thema||aktuellesThema)};
    dlg.innerHTML='<div class="mg"><button class="kd-zu" type="button" data-mb="zu" aria-label="Schließen">×</button><h2>Wie gefällt euch Schatzweg?</h2>'+
      '<div class="mg-sterne" role="radiogroup" aria-label="Sterne von 1 bis 5">'+sterneHtml(mg.sterne)+'</div><p class="mg-wort" aria-live="polite">'+STERN_WORT[mg.sterne]+'</p>'+
      '<textarea id="mg-text" rows="4" maxlength="1000" aria-label="Euer Feedback" placeholder="Was gefällt euch, was fehlt? Welche Geschichten und Figuren wünscht ihr euch?"></textarea>'+
      '<p class="fehler" role="alert"></p><button class="los" type="button" data-mg="senden">Abschicken</button>'+
      '<p class="mg-klein">'+OHNE_NAMEN+'</p></div>';
    meinungOffen=true;
    if(!dlg.open) dlg.showModal();
    if(mg.wo!=='bereich' || !sitzung()) return;         // Häkchen nur hier und nur angemeldet
    var dies=mg, thema=opt.thema||aktuellesThema;
    stimmeMoeglich().then(function(l){
      if(mg!==dies || !meinungOffen || !l.length) return;
      mg.stimme=l.indexOf(thema)>=0 ? thema : l[0];
      dlg.querySelector('#mg-text').insertAdjacentHTML('afterend', stimmeHtml());
      dlg.querySelector('#mg-text').addEventListener('input', stimmeZeigen); dlg.querySelector('#mg-ja').addEventListener('change', stimmeZeigen);
      stimmeZeigen();
    })['catch'](function(){});
  }
  function meinungKlick(ev){
    if(!meinungOffen) return;
    var st=ev.target.closest('[data-stern]'); if(st){ sterneSetzen(+st.getAttribute('data-stern')); return; }
    var b=ev.target.closest('[data-mg="senden"]'); if(!b) return;
    var fehler=dlg.querySelector('.fehler'), text=dlg.querySelector('#mg-text').value.trim().slice(0,1000);
    if(!mg.sterne){ fehler.textContent='Bitte erst Sterne wählen.'; return; }
    var stimme=stimmeAn(), vorname=stimme ? dlg.querySelector('#mg-vorname').value.trim().slice(0,40) : '';
    if(stimme && !vorname){ fehler.textContent='Bitte noch euren Vornamen eintragen.'; dlg.querySelector('#mg-vorname').focus(); return; }
    b.disabled=true; fehler.textContent='';
    (stimme ? stimmeGeben(mg.sterne, text, mg.wo, vorname, mg.stimme) : meinungGeben(mg.sterne, text, mg.wo, mg.stand)).then(function(okay){
      if(okay!==true) throw new Error('abgelehnt');
      schreib('sj.meinung', {sterne:mg.sterne, zeit:Date.now()});
      dlg.innerHTML='<div class="kd-fertig"><div class="haken"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>Danke!</h2><p class="unter" style="margin:0">Wir lesen jedes Feedback.</p></div>';
      melden({art:'meinung', sterne:mg.sterne});
      setTimeout(function(){ if(dlg.open && meinungOffen) dlg.close(); }, 1600);
    })['catch'](function(){ b.disabled=false; fehler.textContent='Das hat gerade nicht geklappt. Kein Netz? Bitte später noch einmal.'; });
  }

  // Vor dem Teilen: ohne Server sofort weiter; mit Server erst anmelden und speichern.
  // ---------- Fremde Party auf diesem Gerät (PBIM-24) ----------
  // Über einen Tablet- oder Vorausgeher-Link geöffnet: ansehen und spielen ja, speichern und teilen nein.
  function parteiName(p){ return p && p.kind && p.kind.name ? Party.genitiv(p.kind.name)+' Party' : 'Diese Party'; }
  function fremdHinweis(thema){
    blatt(); aktuellesThema=thema; bereichOffen=false;
    var p=root.Party&&Party.lesen(thema), zurueck=(root.Party&&Party.eigeneGesichert(thema)) || angemeldet();
    dlg.innerHTML='<div class="kd-fertig"><h2>'+esc(parteiName(p))+' gehört jemand anderem</h2>'+
      '<p class="unter">Sie ist über einen Link auf diesem Gerät. Ansehen und spielen geht, speichern und Links teilen kann nur, wer sie angelegt hat.</p>'+
      (zurueck ? '<button class="los" type="button" data-konto="eigene">Meine eigene Party öffnen</button>' : '')+
      '<button class="neben" type="button" id="kd-zu">Schließen</button></div>';
    dlg.querySelector('#kd-zu').onclick=function(){ dlg.close(); };
    if(!dlg.open) dlg.showModal();
  }
  // Fremde Party weglegen, eigene zurückholen (gesicherte Fassung vom Gerät, sonst vom Server)
  function eigeneOeffnen(thema){
    var da=root.Party && Party.eigeneZurueck(thema);
    var weiter=da || !angemeldet() ? Promise.resolve() : holen()['catch'](function(){ return 0; });
    return weiter.then(function(){ zeichnen(thema); melden({art:'eigene', thema:thema}); });
  }
  // Nach dem Speichern: Teilen braucht einen eigenen Tipp (Browser erlauben Teilen nur direkt nach einem Tipp)
  function jetztTeilen(thema, weiter, text){
    blatt(); bereichOffen=false;
    dlg.innerHTML='<div class="kd-fertig"><div class="haken"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>'+
      '<h2>Eure Party ist gespeichert</h2><p class="unter">'+esc(text||'Jetzt könnt ihr den Link weiterschicken.')+'</p>'+
      '<button class="los" type="button" id="kd-teilen">Link jetzt teilen</button><button class="neben" type="button" id="kd-zu">Später</button></div>';
    dlg.querySelector('#kd-teilen').onclick=function(){ dlg.close(); weiter(); };
    dlg.querySelector('#kd-zu').onclick=function(){ dlg.close(); };
    if(!dlg.open) dlg.showModal();
  }
  function bereit(thema, weiter){                       // weiter = Teilen nach dem Speichern; leer = nur speichern
    var teilen=typeof weiter==='function'; if(!teilen) weiter=function(){};
    if(!aktiv()){ weiter(); return; }
    var p=root.Party&&Party.lesen(thema);
    if(p && p.fremd){ fremdHinweis(thema); return; }                  // fremde Party: nicht speichern, nicht teilen
    if(angemeldet() && p && p.server && p.server.k){ sync(thema)['catch'](function(){}); weiter(); return; }
    if(angemeldet()){ angemeldetWeiter(thema).then(function(){ var q=root.Party&&Party.lesen(thema); if(q && q.server && teilen) jetztTeilen(thema, weiter); }); return; }
    fenster(thema, {weiter:weiter, teilen:teilen});
  }

  document.addEventListener('click', function(ev){
    var b=ev.target.closest && ev.target.closest('[data-konto],[data-konto-neu]'); if(!b) return;
    var th=aktuellesThema; if(!th) return;
    var a=b.getAttribute('data-konto');
    if(a==='anmelden'){ if(angemeldet()) bereit(th); else anmelden(th); return; }
    if(a==='eigene'){ b.disabled=true; if(dlg && dlg.open) dlg.close(); eigeneOeffnen(th); return; }
    if(a==='abmelden'){
      if(b.disabled || !confirm('Abmelden? Was im Konto gesichert ist, verschwindet von diesem Gerät. Nach dem Anmelden ist es wieder da.')) return;
      b.disabled=true; b.textContent='Wird abgemeldet …';
      abmeldenAufraeumen().then(function(erg){
        if(dlg && dlg.open && bereichOffen) abgemeldetZeigen(erg.bleibt.length ? 'Was noch nicht im Konto lag, bleibt auf diesem Gerät.' : 'Was im Konto liegt, ist nach dem Anmelden wieder da.', erg.weg.length>0);
        zeichnen(th); melden({art:'abgemeldet', thema:th, weg:erg.weg, bleibt:erg.bleibt});
      });
      return;
    }
    var r=b.getAttribute('data-konto-neu');
    if(r && confirm('Neuen Link erzeugen? Der alte geht dann nicht mehr.')){
      b.disabled=true; neuerLink(th, r).then(function(){ melden({art:'neuer-link', thema:th, rolle:r}); }, function(){ b.disabled=false; melden({art:'fehler', thema:th}); });
    }
  });

  var mailLink=null, mailLinkGenutzt=false;
  try{ mailLink=linkAusMail(); }catch(e){}
  // Kommt jemand über den Mail-Link auf einer Seite an, die danach nicht selbst speichert (Spiel, Planer): Party trotzdem sichern.
  // Nach dem Abmelden liegt nichts Gesichertes mehr auf dem Gerät (UNICORN-296): auch auf diesem Weg zurückholen.
  if(mailLink) mailLink.then(function(s){
    if(!s) return;
    holen()['catch'](function(){ return 0; }).then(function(n){ return wichtelZurueck().then(function(w){ if(n || w) melden({art:'geholt', geholt:n}); }); })['catch'](function(){});
  }, function(){});
  if(mailLink) mailLink.then(function(){ setTimeout(function(){
    if(mailLinkGenutzt || !root.Party) return;
    var th=(new URLSearchParams(location.search).get('thema')||'').replace(/[^a-z0-9-]/gi,''); if(th) sync(th, true)['catch'](function(){});
  }, 1500); }, function(){});

  // ---------- Kauf (UNICORN-407, docs/bezahlung.md Abschnitt 5) ----------
  // Function `zahlung`: „stand“ geht ohne Anmeldung (mit Sitzung, falls da: der Testmodus gilt nur für Test-Konten),
  // „kasse“ und „download“ nur angemeldet. Käufe liest die App aus `kaeufe` (Zugriffsregel: nur die eigenen).
  function zahlung(body, mitAnmeldung){
    var t=mitAnmeldung ? token() : sitzung() ? token()['catch'](function(){ return null; }) : Promise.resolve(null);
    return t.then(function(tk){ return anfrage('/functions/v1/zahlung', {method:'POST', token:tk, body:body}); });
  }
  function kaeufe(partyId){
    return token().then(function(t){ return anfrage('/rest/v1/kaeufe?select=id,produkt,status,party_id&party_id=eq.'+encodeURIComponent(partyId), {token:t}); });
  }

  root.Konto={eigeneOeffnen:eigeneOeffnen, fremdHinweis:fremdHinweis, notweg:notweg, mkMelden:mkMelden, aktiv:aktiv, angemeldet:angemeldet, sitzung:sitzung, bereit:bereit, sync:sync, merken:merken, holen:holen, nachholen:nachholen, neuerLink:neuerLink,
    serverLoeschen:serverLoeschen, partyLoeschen:partyLoeschen, loeschFrageHtml:loeschFrageHtml, loeschAusFrage:loeschAusFrage, parteiName:parteiName, linkLesen:linkLesen, einloesen:einloesen, karte:karte, fenster:fenster, abmelden:abmelden, abmeldenAufraeumen:abmeldenAufraeumen, nurHier:nurHier, wichtelZurueck:wichtelZurueck,
    feedbackGeben:feedbackGeben, feedbackLesen:feedbackLesen, bereich:bereich, anmelden:anmelden, einstellungen:einstellungen, meinung:meinung, wertGeben:wertGeben,
    antwortGeben:antwortGeben, einladungGesehen:einladungGesehen, gaeste:gaeste, gaesteGemerkt:gaesteGemerkt, gastEntfernen:gastEntfernen, gaesteKurz:gaesteKurz, gaesteZeile:gaesteZeile,
    namenStand:namenStand, namenErzeugen:namenErzeugen, namenHolen:namenHolen,
    linkRolle:linkRolle, linkStand:linkStand, aufbauMelden:aufbauMelden, aufbauLesen:aufbauLesen, aufbauBeobachten:aufbauBeobachten,
    codeSchicken:codeSchicken, wichtelHolen:wichtelHolen, wichtelSpeichern:wichtelSpeichern, erinnerungAbbestellen:erinnerungAbbestellen, partyMailAbbestellen:partyMailAbbestellen, mailSetzen:mailSetzen, meinungGeben:meinungGeben, codePruefen:codePruefen, zahlung:zahlung, kaeufe:kaeufe, nachMailLink:function(thema){ mailLinkGenutzt=true; return mailLink ? mailLink.then(function(){ return angemeldetWeiter(thema); }) : null; }};
})(this);
