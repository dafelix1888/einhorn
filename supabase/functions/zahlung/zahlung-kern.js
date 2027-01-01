// Bezahlung: Kern der Edge Function „zahlung“ (UNICORN-406, Bauplan docs/bezahlung.md, Abschnitte 2 bis 6).
// Ohne Datenbank und ohne Anbieter: alles Äußere kommt über `u` (Umgebung) herein. So prüft
// tests/zahlung.test.cjs jeden Weg mit nachgestellten Meldungen des Anbieters, ohne Konto beim Anbieter.
//
//   POST {aktion:'stand'}                                        → {bezahlung:'aus'} oder {bezahlung:'test'|'an', produkte:[…]}
//   POST {aktion:'kasse', produkt, party_id, checkout_id, widerruf_ok?}   (angemeldet) → {url} oder {kostenlos:true}
//   POST {aktion:'download', kauf_id}                            (angemeldet) → {url} (10 Minuten gültig)
//   POST ?von=stripe  (rohe Meldung, Kopfzeile Stripe-Signature)  → 200 / 400 / 500
//
// Grundsätze: Betrag nur aus `produkte` (nie aus dem Browser). Schalter `einstellungen.bezahlung` ist 'aus', 'test'
// oder 'an'; Unicorn schaltet nie selbst auf 'an'. Kein Preis im Code. Im Testmodus geht nichts an Marketer.
(function(g){
  'use strict';
  var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var PRODUKT=/^[a-z0-9_]{1,40}$/;
  var TOLERANZ=300;            // Sekunden, wie alt eine Meldung des Anbieters sein darf
  var WIDERRUF=['druck_pdf','tour'];  // digitale Inhalte: Häkchen zum Widerruf nötig (§ 356 Abs. 5 BGB)
  // Tour je Party (UNICORN-435): gilt nur für die Schatzsuchen in produkte.themen und nur für Partys, die ab dem
  // Stichtag produkte.ab angelegt wurden. Beides steht nur in der Datenbank, nie im Code.
  var SCHALTER=['aus','test','an'];
  var OFFEN_MIN=30;            // Minuten: so lange wird eine offene Kasse derselben Party wieder ausgegeben (UNICORN-488)

  function antwort(status, daten){ return {status:status, daten:daten}; }
  function hex(buf){ return Array.prototype.map.call(new Uint8Array(buf), function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
  function gleich(a, b){ if(a.length!==b.length) return false; var d=0; for(var i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }

  async function hmac(geheim, text){
    var c=g.crypto.subtle, enc=new TextEncoder();
    var k=await c.importKey('raw', enc.encode(geheim), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
    return hex(await c.sign('HMAC', k, enc.encode(text)));
  }
  // Signatur des Anbieters: Kopfzeile „t=<Sekunden>,v1=<hex>[,v1=…]“, HMAC-SHA256 über „<t>.<rohe Meldung>“.
  async function signaturPruefen(roh, kopf, geheim, jetzt){
    if(!geheim || !kopf || typeof roh!=='string') return false;
    var t=null, v=[];
    String(kopf).split(',').forEach(function(teil){
      var i=teil.indexOf('='); if(i<0) return;
      var k=teil.slice(0,i).trim(), w=teil.slice(i+1).trim();
      if(k==='t') t=w; else if(k==='v1') v.push(w);
    });
    if(!t || !/^\d+$/.test(t) || !v.length) return false;
    if(Math.abs(Math.floor(jetzt/1000)-Number(t))>TOLERANZ) return false;
    var soll=await hmac(geheim, t+'.'+roh);
    return v.some(function(x){ return gleich(x, soll); });
  }
  // Für Tests: Kopfzeile so bauen, wie der Anbieter sie schickt
  async function signieren(roh, geheim, jetzt){ var t=Math.floor(jetzt/1000); return 't='+t+',v1='+(await hmac(geheim, t+'.'+roh)); }

  function schalter(e){ var w=e && e.wert; return SCHALTER.indexOf(w)>=0 ? w : 'aus'; }
  function darfKaufen(e, nutzer){
    var w=schalter(e);
    if(w==='an') return true;
    if(w==='test') return !!nutzer && Array.isArray(e.test_konten) && e.test_konten.indexOf(nutzer)>=0;
    return false;
  }
  function liste(x){ return Array.isArray(x) ? x.filter(function(t){ return typeof t==='string' && t; }) : []; }
  function verkaeuflich(p){
    if(!p || p.aktiv!==true || !Number.isInteger(p.betrag) || p.betrag<299) return false;
    return p.id!=='tour' || liste(p.themen).length>0;   // Tour ohne Schatzsuchen: nie verkaufen
  }
  function oeffentlich(p){
    var o={id:p.id, betrag:p.betrag, waehrung:p.waehrung||'eur'};
    if(liste(p.themen).length) o.themen=liste(p.themen);
    if(p.ab) o.ab=String(p.ab).slice(0,10);
    if(liste(p.enthaelt).length) o.enthaelt=liste(p.enthaelt);
    return o;
  }
  // Anlegedatum einer Party: nur die Spalte parties.erstellt (UNICORN-490). Eltern können sie nicht schreiben (Regel
  // parties_fest in server/supabase.sql). Das Feld party.erstellt kommt vom Gerät und zählt nicht.
  function angelegt(party){
    var z=party.erstellt ? Date.parse(party.erstellt) : NaN;
    return isFinite(z) ? z : NaN;
  }
  // true = diese Party bekommt das Produkt ohne Kauf (andere Schatzsuche oder vor dem Stichtag angelegt)
  function kostenlos(p, party){
    var th=liste(p.themen);
    if(th.length && th.indexOf(party.thema)<0) return true;
    if(p.ab){ var ab=Date.parse(String(p.ab).slice(0,10)+'T00:00:00+01:00'), an=angelegt(party);
      if(isFinite(ab) && (!isFinite(an) || an<ab)) return true; }
    return false;
  }
  // Name des Produkts für Marketer (docs/integration.md im Repo Marketer, „Käufe“): die Tour als abenteuer:<thema>
  function markName(kauf){ return kauf.produkt==='tour' ? 'abenteuer:'+(kauf.thema||'unbekannt') : kauf.produkt; }

  async function stand(u, nutzer){
    var e=await u.einstellung();
    if(!darfKaufen(e, nutzer)) return antwort(200, {bezahlung:'aus'});
    var liste=(await u.produkte()).filter(verkaeuflich).map(oeffentlich);
    return antwort(200, {bezahlung:schalter(e), produkte:liste});
  }

  async function kasse(u, nutzer, b){
    if(!PRODUKT.test(String(b.produkt||'')) || !UUID.test(String(b.party_id||'')) || !UUID.test(String(b.checkout_id||'')))
      return antwort(400, {fehler:'Angaben fehlen'});
    if(!nutzer) return antwort(401, {fehler:'Bitte anmelden'});
    var e=await u.einstellung();
    if(!darfKaufen(e, nutzer)) return antwort(403, {fehler:'Kauf ist noch nicht offen'});
    var p=await u.produkt(b.produkt);
    if(!verkaeuflich(p)) return antwort(403, {fehler:'Kauf ist noch nicht offen'});
    var party=await u.party(b.party_id);
    if(!party || party.owner!==nutzer) return antwort(404, {fehler:'Party nicht gefunden'});
    if(kostenlos(p, party)) return antwort(200, {kostenlos:true});
    if(WIDERRUF.indexOf(p.id)>=0 && b.widerruf_ok!==true) return antwort(400, {fehler:'Bitte das Häkchen zum Widerruf setzen'});
    var alt=await u.kaufBezahlt(party.id, p.id);
    if(alt) return antwort(409, {fehler:'Schon gekauft', kauf_id:alt.id});
    if(p.id!=='tour'){   // Druckmappe schon in der gekauften Tour enthalten? (Entscheidung offen in STRAT-8, beides geht)
      var t=await u.produkt('tour'), tk=t && liste(t.enthaelt).indexOf(p.id)>=0 ? await u.kaufBezahlt(party.id, 'tour') : null;
      if(tk) return antwort(409, {fehler:'Schon in der Tour enthalten', kauf_id:tk.id});
    }
    // Zweiter Tipp auf „Kaufen“ (UNICORN-488): offene Kasse derselben Party und desselben Produkts wieder ausgeben, statt eine zweite zu öffnen.
    // Nur jünger als 30 Minuten und nur, wenn der Anbieter sie noch als offen kennt; sonst wie bisher eine neue.
    if(u.kaufOffen && u.kasseOffen){
      var offen=null, url=null;
      try{ offen=await u.kaufOffen(party.id, p.id, nutzer, new Date(Date.now()-OFFEN_MIN*60000).toISOString()); }catch(err){ offen=null; }
      if(offen && offen.sitzung && offen.betrag===p.betrag){ try{ url=await u.kasseOffen(offen.sitzung); }catch(err){ url=null; } }
      if(url) return antwort(200, {url:url, wieder:true});
    }
    var kauf=await u.kaufAnlegen({
      party_id:party.id, owner:nutzer, produkt:p.id, thema:party.thema||null,
      betrag:p.betrag, waehrung:p.waehrung||'eur', anbieter:'stripe', checkout_id:b.checkout_id,
      status:'offen', testmodus: schalter(e)!=='an' || u.anbieterTest!==false,
    });
    var k;
    try{
      k=await u.kasse({kauf_id:kauf.id, produkt:p.id, betrag:p.betrag, waehrung:p.waehrung||'eur', anbieter_preis:p.anbieter_preis||null,
        party_id:party.id, thema:party.thema||null, checkout_id:b.checkout_id, post:p.id==='paket_post'});
    }catch(err){
      await u.kaufAendern(kauf.id, {status:'abgebrochen'});
      return antwort(503, {fehler:'Kasse gerade nicht erreichbar'});
    }
    if(!k || !k.url) { await u.kaufAendern(kauf.id, {status:'abgebrochen'}); return antwort(503, {fehler:'Kasse gerade nicht erreichbar'}); }
    await u.kaufAendern(kauf.id, {sitzung:k.id||null});
    return antwort(200, {url:k.url});
  }

  async function download(u, nutzer, b){
    if(!UUID.test(String(b.kauf_id||''))) return antwort(400, {fehler:'Angaben fehlen'});
    if(!nutzer) return antwort(401, {fehler:'Bitte anmelden'});
    var kauf=await u.kauf(b.kauf_id);
    if(!kauf || kauf.owner!==nutzer) return antwort(404, {fehler:'Kauf nicht gefunden'});
    if(kauf.status!=='bezahlt') return antwort(403, {fehler:'Nicht freigeschaltet'});
    if(kauf.produkt!=='druck_pdf'){
      var t=kauf.produkt==='tour' ? await u.produkt('tour') : null;
      if(!t || liste(t.enthaelt).indexOf('druck_pdf')<0) return antwort(400, {fehler:'Kein Download'});
    }
    var url=await u.download((kauf.thema||'einhorn')+'.pdf');
    return url ? antwort(200, {url:url}) : antwort(404, {fehler:'Datei noch nicht da'});
  }

  // Meldung an Marketer (MAR-61). true = weiter, false = Anbieter soll wiederholen.
  async function melden(u, name, props){
    var s=await u.track(name, props);
    if(s===200) return true;
    if(s===400){ await u.fehler(name+' von Marketer abgelehnt (400), beleg '+props.beleg); return true; }
    return false;
  }

  async function webhook(u, roh, kopf, jetzt){
    if(!(await signaturPruefen(roh, kopf, u.webhookGeheim, jetzt))) return antwort(400, {fehler:'Signatur falsch'});
    var ev; try{ ev=JSON.parse(roh); }catch(e){ return antwort(400, {fehler:'Meldung unlesbar'}); }
    var o=(ev && ev.data && ev.data.object) || {}, typ=ev && ev.type;
    if(typ==='checkout.session.completed' || typ==='checkout.session.async_payment_succeeded'){
      if(o.payment_status!=='paid') return antwort(200, {ok:true, nichts:'nicht bezahlt'});
      var id=o.metadata && o.metadata.kauf_id, kauf=UUID.test(String(id||'')) ? await u.kauf(id) : null;
      if(!kauf){ await u.fehler('Bezahlte Kasse ohne Kauf: '+String(o.id||'').slice(0,80)); return antwort(200, {ok:true, nichts:'kein Kauf'}); }
      var beleg=String(o.payment_intent||o.id||'');
      if(kauf.status==='bezahlt' || kauf.status==='erstattet') return antwort(200, {ok:true, doppelt:true});
      var anderer=await u.kaufNachBeleg(beleg);
      if(anderer && anderer.id!==kauf.id) return antwort(200, {ok:true, doppelt:true});
      var test=ev.livemode!==true;
      var betrag=Number.isInteger(o.amount_total) ? o.amount_total : kauf.betrag;
      if(!test && !(await melden(u, 'purchase', {produkt:markName(kauf), betrag:betrag, waehrung:String(kauf.waehrung||'eur').toUpperCase(),
        anbieter:kauf.anbieter||'stripe', checkout_id:kauf.checkout_id, beleg:beleg})))
        return antwort(500, {fehler:'Marketer nicht erreichbar'});
      // Schon bezahlt für dieselbe Party und dasselbe Produkt (UNICORN-488): Geld ist da, also auch dieser Kauf bezahlt,
      // aber Felix bekommt eine Meldung mit beiden Kennungen zum Erstatten. Nie von selbst erstatten.
      var frueher=kauf.party_id ? await u.kaufBezahlt(kauf.party_id, kauf.produkt) : null;
      await u.kaufAendern(kauf.id, {status:'bezahlt', beleg:beleg, sitzung:o.id||kauf.sitzung||null, bezahlt:new Date(jetzt).toISOString(), testmodus:test});
      if(frueher && frueher.id!==kauf.id){
        await u.fehler('Doppelt bezahlt, bitte erstatten: '+kauf.produkt+' für Party '+kauf.party_id+', Kauf '+frueher.id+' und Kauf '+kauf.id+(test?' (Testmodus)':''));
        return antwort(200, {ok:true, doppelkauf:true});
      }
      return antwort(200, {ok:true});
    }
    if(typ==='checkout.session.expired'){
      var k2=o.metadata && UUID.test(String(o.metadata.kauf_id||'')) ? await u.kauf(o.metadata.kauf_id) : null;
      if(k2 && k2.status==='offen') await u.kaufAendern(k2.id, {status:'abgebrochen'});
      return antwort(200, {ok:true});
    }
    if(typ==='charge.refunded'){
      // Teil-Erstattung (UNICORN-489): Die Meldung kommt bei jeder Erstattung, auch für einen Teil, mit der Summe aller
      // Erstattungen bis jetzt (amount_refunded). Gesperrt wird nur, wenn alles zurück ist. An Marketer geht je
      // Erstattung genau einmal der Betrag dieser Erstattung: Summe neu minus Summe, die schon gemeldet ist.
      var k3=o.payment_intent ? await u.kaufNachBeleg(String(o.payment_intent)) : null;
      if(!k3) return antwort(200, {ok:true, nichts:'kein Kauf'});
      if(k3.status!=='bezahlt' && k3.status!=='erstattet') return antwort(200, {ok:true, nichts:'nicht bezahlt'});
      var bisher=Number.isInteger(k3.erstattet_betrag) && k3.erstattet_betrag>0 ? k3.erstattet_betrag : (k3.status==='erstattet' ? k3.betrag : 0);
      var summe=Number.isInteger(o.amount_refunded) ? o.amount_refunded : (o.refunded===true ? k3.betrag : null);
      if(summe===null){ await u.fehler('Erstattung ohne Betrag: '+String(o.id||'').slice(0,80)); return antwort(200, {ok:true, nichts:'ohne Betrag'}); }
      var rbetrag=summe-bisher;
      if(rbetrag<=0) return antwort(200, {ok:true, doppelt:true});
      var voll=o.refunded===true || summe>=(Number.isInteger(o.amount) ? o.amount : k3.betrag);
      var r=o.refunds && o.refunds.data && o.refunds.data[0];
      var rbeleg=String((r && r.id) || ((o.id||'')+':'+summe));
      if(!k3.testmodus && ev.livemode===true && !(await melden(u, 'refund', {produkt:markName(k3), betrag:rbetrag, waehrung:String(k3.waehrung||'eur').toUpperCase(),
        anbieter:k3.anbieter||'stripe', checkout_id:k3.checkout_id, beleg:rbeleg})))
        return antwort(500, {fehler:'Marketer nicht erreichbar'});
      var f={erstattet_betrag:summe};
      if(voll){ f.status='erstattet'; f.erstattet=new Date(jetzt).toISOString(); }
      await u.kaufAendern(k3.id, f);
      return antwort(200, {ok:true, teil:!voll});
    }
    return antwort(200, {ok:true, nichts:'nicht gebraucht'});
  }

  // anfrage: {von, roh, kopf(name), jetzt}; u: Umgebung (siehe index.ts und tests/zahlung.test.cjs)
  async function bearbeiten(anfrage, u){
    var jetzt=anfrage.jetzt||Date.now();
    if(anfrage.von==='stripe') return webhook(u, anfrage.roh, anfrage.kopf('stripe-signature'), jetzt);
    var b; try{ b=JSON.parse(anfrage.roh||'{}'); }catch(e){ return antwort(400, {fehler:'Anfrage unlesbar'}); }
    if(!b || typeof b!=='object') return antwort(400, {fehler:'Anfrage unlesbar'});
    var jwt=String(anfrage.kopf('authorization')||'').replace(/^Bearer\s+/i,'');
    var nutzer=jwt ? await u.nutzer(jwt) : null;
    if(b.aktion==='stand') return stand(u, nutzer);
    if(b.aktion==='kasse') return kasse(u, nutzer, b);
    if(b.aktion==='download') return download(u, nutzer, b);
    return antwort(400, {fehler:'Unbekannte Aktion'});
  }

  g.ZahlungKern={bearbeiten:bearbeiten, signaturPruefen:signaturPruefen, signieren:signieren, TOLERANZ:TOLERANZ};
  if(typeof module!=='undefined' && module.exports) module.exports=g.ZahlungKern;
})(typeof globalThis!=='undefined' ? globalThis : this);
