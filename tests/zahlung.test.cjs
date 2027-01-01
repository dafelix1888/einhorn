// Bezahlung Server (UNICORN-406, Bauplan docs/bezahlung.md): Function `zahlung` mit nachgestellten Meldungen des
// Anbieters und eigenem Prüfschlüssel. Kein Konto beim Anbieter, keine Kosten, läuft ohne Browser.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const wurzel=path.join(__dirname,'..');
const K=require(path.join(wurzel,'supabase/functions/zahlung/zahlung-kern.js'));
const sql=fs.readFileSync(path.join(wurzel,'server/supabase.sql'),'utf8');
const idx=fs.readFileSync(path.join(wurzel,'supabase/functions/zahlung/index.ts'),'utf8');
const kern=fs.readFileSync(path.join(wurzel,'supabase/functions/zahlung/zahlung-kern.js'),'utf8');
const uuid=()=>crypto.randomUUID();
const GEHEIM='whsec_nur_fuer_den_test';
const ELTERN=uuid(), FREMD=uuid(), FELIX=uuid(), PARTY=uuid(), FREMDE_PARTY=uuid(), EINHORN=uuid(), WICHTEL=uuid(), ALT=uuid();

// Nachgebaute Umgebung: Datenbank im Speicher, Kasse und Marketer zeichnen nur auf
function welt(o={}){
  const db={
    einstellung:{wert:o.schalter||'aus', test_konten:o.test_konten||[]},
    produkte:{druck_pdf:{id:'druck_pdf', betrag:o.betrag===undefined?990:o.betrag, waehrung:'eur', aktiv:o.aktiv!==false},
              paket_post:{id:'paket_post', betrag:null, waehrung:'eur', aktiv:false},
              tour:{id:'tour', betrag:o.tourBetrag===undefined?null:o.tourBetrag, waehrung:'eur', aktiv:!!o.tourAktiv,
                themen:o.themen===undefined?['piraten','dino','ritter']:o.themen, ab:o.ab===undefined?'2027-03-01':o.ab, enthaelt:o.enthaelt||[]}},
    parties:{[PARTY]:{id:PARTY, owner:ELTERN, thema:'piraten', erstellt:'2027-03-02T09:00:00Z', party_erstellt:'2027-03-02T08:00:00.000Z'},
             [FREMDE_PARTY]:{id:FREMDE_PARTY, owner:FREMD, thema:'einhorn', erstellt:'2027-03-02T09:00:00Z'},
             [EINHORN]:{id:EINHORN, owner:ELTERN, thema:'einhorn', erstellt:'2027-03-02T09:00:00Z'},
             [WICHTEL]:{id:WICHTEL, owner:ELTERN, thema:'wichtel', erstellt:'2027-03-02T09:00:00Z'},
             [ALT]:{id:ALT, owner:ELTERN, thema:'dino', erstellt:'2027-03-05T09:00:00Z', party_erstellt:'2027-02-20T18:00:00.000Z'}},
    kaeufe:{},
  };
  const log={kasse:[], track:[], fehler:[]};
  const u={
    webhookGeheim:GEHEIM, anbieterTest:o.anbieterTest!==false,
    async nutzer(jwt){ return {eltern:ELTERN, fremd:FREMD, felix:FELIX}[jwt]||null; },
    async einstellung(){ return db.einstellung; },
    async produkte(){ return Object.values(db.produkte); },
    async produkt(id){ return db.produkte[id]||null; },
    async party(id){ return db.parties[id]||null; },
    async kauf(id){ return db.kaeufe[id]||null; },
    async kaufNachBeleg(b){ return Object.values(db.kaeufe).find(k=>k.beleg===b)||null; },
    async kaufBezahlt(p,pr){ return Object.values(db.kaeufe).find(k=>k.party_id===p&&k.produkt===pr&&k.status==='bezahlt')||null; },
    async kaufAnlegen(z){ const k={id:uuid(), erstellt:new Date().toISOString(), ...z}; db.kaeufe[k.id]=k; return k; },
    async kaufAendern(id,f){ Object.assign(db.kaeufe[id],f); },
    async kasse(k){ if(o.kasseKaputt) throw new Error('weg'); log.kasse.push(k); return {id:'cs_test_'+log.kasse.length, url:'https://checkout.example/'+log.kasse.length}; },
    async track(name,p){ log.track.push({name,p}); return o.track||200; },
    async download(pfad){ return 'https://speicher.example/'+pfad+'?gilt=600'; },
    async fehler(m){ log.fehler.push(m); },
  };
  // Offene Kasse wieder ausgeben (UNICORN-488): nur, wenn die Welt es kann (o.offen), wie index.ts mit Anbieter
  if(o.offen){
    u.kaufOffen=async(p,pr,ow,seit)=>Object.values(db.kaeufe).filter(k=>k.party_id===p&&k.produkt===pr&&k.owner===ow&&k.status==='offen'&&k.sitzung&&k.erstellt>=seit).sort((a,b)=>b.erstellt<a.erstellt?-1:1)[0]||null;
    u.kasseOffen=async id=>(o.anbieterOffen||[]).includes(id) ? 'https://checkout.example/'+id.replace('cs_test_','') : null;
  }
  return {db, log, u};
}
const anfrage=(body, jwt)=>({roh:JSON.stringify(body), kopf:n=>n==='authorization'&&jwt?'Bearer '+jwt:null});
const JETZT=Date.parse('2027-03-01T10:00:00Z');
async function meldung(u, ev, o={}){
  const roh=JSON.stringify(ev);
  const sig=o.sig!==undefined ? o.sig : await K.signieren(roh, o.geheim||GEHEIM, o.zeit||JETZT);
  return K.bearbeiten({von:'stripe', roh, kopf:n=>n==='stripe-signature'?sig:null, jetzt:JETZT}, u);
}
const bezahlt=(kauf, o={})=>({type:'checkout.session.completed', livemode:!!o.live,
  data:{object:{id:'cs_'+(o.n||1), payment_status:'paid', payment_intent:o.pi||'pi_1', amount_total:kauf.betrag, metadata:{kauf_id:kauf.id}}}});
const erstattet=(pi, o={})=>({type:'charge.refunded', livemode:!!o.live, data:{object:{id:'ch_1', payment_intent:pi, amount_refunded:990, refunded:true, refunds:{data:[{id:'re_1'}]}}}});
const kaufe=(u, body={}, jwt='eltern')=>K.bearbeiten(anfrage({aktion:'kasse', produkt:'druck_pdf', party_id:PARTY, checkout_id:uuid(), widerruf_ok:true, ...body}, jwt), u);

(async()=>{
  // SQL: Tabellen und Regeln wie im Bauplan, Schalter aus, kein Preis
  ok(/create table if not exists public\.produkte/.test(sql) && /create table if not exists public\.einstellungen/.test(sql) && /create table if not exists public\.kaeufe/.test(sql), 'SQL: Tabellen produkte, einstellungen, kaeufe');
  ok(/insert into public\.einstellungen \(name, wert\) values \('bezahlung', 'aus'\)/.test(sql), 'SQL: Schalter bezahlung steht auf aus');
  ok(/insert into public\.produkte \(id\) values \('druck_pdf'\), \('paket_post'\)/.test(sql), 'SQL: Produkte ohne Betrag angelegt');
  ok(/alter table public\.kaeufe enable row level security/.test(sql) && /for select to authenticated using \(owner = auth\.uid\(\)\)/.test(sql), 'SQL: Käufe nur für den Besitzer lesbar');
  ok(/revoke all on public\.kaeufe from anon, authenticated;\s*grant select on public\.kaeufe to authenticated;/.test(sql), 'SQL: Nutzer dürfen Käufe nicht schreiben');
  ok(/revoke all on public\.einstellungen from anon, authenticated;/.test(sql), 'SQL: Einstellungen (Testkonten) nicht öffentlich');
  ok(/beleg\s+text unique/.test(sql), 'SQL: beleg eindeutig (doppelte Meldungen)');
  ok(!/\b(990|1999|2490)\b/.test(kern+idx) && !/insert into public\.produkte[^;]*\d{3,}/.test(sql), 'Kein Preis im Code');
  ok(!/sk_(test|live)_[A-Za-z0-9]{6,}|whsec_[A-Za-z0-9]{6,}/.test(idx+kern+sql), 'Keine Schlüssel im Repo');
  ok(/Deno\.env\.get\('STRIPE_WEBHOOK_SECRET'\)/.test(idx) && /Deno\.env\.get\('MARKETER_SERVER_KEY'\)/.test(idx), 'Function: Secrets nur aus der Umgebung');
  ok(/'x-marketer-server-key': key/.test(idx) && !/Origin['"]?\s*:/.test(idx.split('async track')[1].split('async download')[0]), 'Function: Marketer mit server_key, ohne Origin');

  // Schalter aus (Vorgabe): stand sagt aus, Kasse 403, auch für Felix
  let w=welt();
  let a=await K.bearbeiten(anfrage({aktion:'stand'}), w.u);
  ok(a.status===200 && JSON.stringify(a.daten)==='{"bezahlung":"aus"}', 'Schalter aus: stand → {"bezahlung":"aus"}');
  a=await kaufe(w.u);
  ok(a.status===403 && w.log.kasse.length===0 && Object.keys(w.db.kaeufe).length===0, 'Schalter aus: Kasse 403, nichts angelegt');
  a=await kaufe(w.u, {}, 'felix');
  ok(a.status===403, 'Schalter aus: auch Felix kann nicht kaufen');

  // Schalter test: nur Testkonten
  w=welt({schalter:'test', test_konten:[FELIX]});
  a=await K.bearbeiten(anfrage({aktion:'stand'}, 'eltern'), w.u);
  ok(JSON.stringify(a.daten)==='{"bezahlung":"aus"}', 'Schalter test: andere Eltern sehen aus');
  a=await K.bearbeiten(anfrage({aktion:'stand'}, 'felix'), w.u);
  ok(a.daten.bezahlung==='test' && a.daten.produkte.length===1 && a.daten.produkte[0].id==='druck_pdf', 'Schalter test: Felix sieht nur verkäufliche Produkte');
  ok((await kaufe(w.u)).status===403, 'Schalter test: andere Eltern 403');

  // Schalter an
  w=welt({schalter:'an'});
  ok((await kaufe(w.u, {}, null)).status===401, 'Kasse ohne Anmeldung: 401');
  ok((await kaufe(w.u, {party_id:FREMDE_PARTY})).status===404 && w.log.kasse.length===0, 'Fremde Party: 404, keine Kasse');
  ok((await kaufe(w.u, {party_id:uuid()})).status===404, 'Unbekannte Party: 404');
  ok((await kaufe(w.u, {widerruf_ok:false})).status===400, 'Druck-PDF ohne Häkchen zum Widerruf: 400');
  ok((await kaufe(w.u, {produkt:'paket_post'})).status===403, 'Produkt nicht aktiv: 403');
  ok((await kaufe(w.u, {checkout_id:'abc'})).status===400, 'checkout_id keine UUID: 400');
  a=await kaufe(w.u, {betrag:1, waehrung:'usd'});
  const kauf=Object.values(w.db.kaeufe)[0];
  ok(a.status===200 && a.daten.url && w.log.kasse.length===1, 'Kasse geöffnet: Link zum Anbieter');
  ok(kauf.betrag===990 && w.log.kasse[0].betrag===990 && w.log.kasse[0].waehrung==='eur', 'Betrag nie aus dem Browser (1 Cent und usd ignoriert)');
  ok(kauf.status==='offen' && kauf.owner===ELTERN && kauf.thema==='piraten' && kauf.sitzung==='cs_test_1' && kauf.testmodus===true, 'Kauf offen angelegt, Sitzung gemerkt');
  ok(!('name' in kauf) && !('email' in kauf) && !('adresse' in kauf), 'Keine Namen, Mail oder Adresse im Kauf');

  // Webhook: Signatur
  a=await meldung(w.u, bezahlt(kauf), {geheim:'whsec_falsch'});
  ok(a.status===400 && kauf.status==='offen', 'Signatur mit falschem Schlüssel: 400, nichts geändert');
  a=await meldung(w.u, bezahlt(kauf), {sig:''});
  ok(a.status===400, 'Ohne Signatur: 400');
  a=await meldung(w.u, bezahlt(kauf), {zeit:JETZT-10*60*1000});
  ok(a.status===400, 'Alte Meldung (10 Minuten): 400');
  { const roh=JSON.stringify(bezahlt(kauf)), sig=await K.signieren(roh, GEHEIM, JETZT);
    a=await K.bearbeiten({von:'stripe', roh:roh.replace('"paid"','"paid" '), kopf:()=>sig, jetzt:JETZT}, w.u);
    ok(a.status===400, 'Veränderte Meldung: 400'); }
  ok((await K.bearbeiten({von:'stripe', roh:'{}', kopf:()=>'t=1,v1=00', jetzt:JETZT}, {...w.u, webhookGeheim:''})).status===400, 'Ohne Webhook-Schlüssel: 400');

  // Webhook: Testmodus bezahlt → frei, nichts an Marketer
  a=await meldung(w.u, bezahlt(kauf));
  ok(a.status===200 && kauf.status==='bezahlt' && kauf.beleg==='pi_1' && kauf.bezahlt && kauf.testmodus===true, 'Signatur richtig: bezahlt, beleg gesetzt');
  ok(w.log.track.length===0, 'Testmodus: kein purchase an Marketer');
  a=await meldung(w.u, bezahlt(kauf));
  ok(a.status===200 && a.daten.doppelt && kauf.status==='bezahlt', 'Gleiche Meldung zweimal: 200, nichts doppelt');
  ok((await kaufe(w.u)).status===409, 'Schon gekauft: 409');

  // Download
  a=await K.bearbeiten(anfrage({aktion:'download', kauf_id:kauf.id}, 'eltern'), w.u);
  ok(a.status===200 && /piraten\.pdf/.test(a.daten.url), 'Download nach dem Kauf: Link auf das PDF der Schatzsuche');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kauf.id}, 'fremd'), w.u)).status===404, 'Download fremder Kauf: 404');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kauf.id}), w.u)).status===401, 'Download ohne Anmeldung: 401');

  // Erstattung
  a=await meldung(w.u, erstattet('pi_1'));
  ok(a.status===200 && kauf.status==='erstattet' && kauf.erstattet, 'Erstattung: Kauf erstattet');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kauf.id}, 'eltern'), w.u)).status===403, 'Nach Erstattung: Download gesperrt');
  a=await meldung(w.u, erstattet('pi_1'));
  ok(a.status===200 && a.daten.doppelt, 'Erstattung zweimal: 200, nichts doppelt');
  ok(w.log.track.length===0, 'Testmodus: kein refund an Marketer');
  ok((await meldung(w.u, {type:'customer.created', data:{object:{}}})).status===200, 'Andere Meldung: 200, nichts tun');

  // Echter Kauf (livemode): purchase und refund an Marketer
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const k2=Object.values(w.db.kaeufe)[0];
  ok(k2.testmodus===false, 'Schalter an mit echtem Schlüssel: kein Testmodus');
  a=await meldung(w.u, bezahlt(k2, {live:true, pi:'pi_9'}));
  const p=w.log.track[0];
  ok(a.status===200 && p && p.name==='purchase' && p.p.betrag===990 && p.p.waehrung==='EUR' && p.p.anbieter==='stripe' && p.p.beleg==='pi_9' && p.p.checkout_id===k2.checkout_id && p.p.produkt==='druck_pdf', 'Echter Kauf: purchase mit Feldern aus MAR-61');
  ok(Object.keys(p.p).sort().join()==='anbieter,beleg,betrag,checkout_id,produkt,waehrung', 'purchase ohne Mail, Namen, Party-Daten');
  await meldung(w.u, bezahlt(k2, {live:true, pi:'pi_9'}));
  ok(w.log.track.length===1, 'Doppelte Meldung: purchase nur einmal');
  a=await meldung(w.u, erstattet('pi_9', {live:true}));
  ok(a.status===200 && w.log.track[1] && w.log.track[1].name==='refund' && w.log.track[1].p.beleg==='re_1' && w.log.track[1].p.betrag===990, 'Echte Erstattung: refund an Marketer');

  // Marketer nicht erreichbar: 500, Kauf bleibt offen, Anbieter wiederholt
  w=welt({schalter:'an', anbieterTest:false, track:503});
  await kaufe(w.u); const k3=Object.values(w.db.kaeufe)[0];
  a=await meldung(w.u, bezahlt(k3, {live:true}));
  ok(a.status===500 && k3.status==='offen', 'Marketer weg: 500, Kauf bleibt offen (Anbieter wiederholt)');
  // Marketer lehnt ab (400): Fehler melden, Kauf trotzdem frei
  w=welt({schalter:'an', anbieterTest:false, track:400});
  await kaufe(w.u); const k4=Object.values(w.db.kaeufe)[0];
  a=await meldung(w.u, bezahlt(k4, {live:true}));
  ok(a.status===200 && k4.status==='bezahlt' && w.log.fehler.length===1, 'Marketer 400: Kauf frei, Fehler gemeldet');

  // Kasse abgebrochen und Kasse nicht erreichbar
  w=welt({schalter:'an'});
  await kaufe(w.u); const k5=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, {type:'checkout.session.expired', data:{object:{id:'cs_x', metadata:{kauf_id:k5.id}}}});
  ok(k5.status==='abgebrochen', 'Kasse abgelaufen: abgebrochen');
  w=welt({schalter:'an', kasseKaputt:true});
  a=await kaufe(w.u);
  ok(a.status===503 && Object.values(w.db.kaeufe)[0].status==='abgebrochen', 'Kasse nicht erreichbar: 503, Kauf abgebrochen');
  w=welt({schalter:'an', betrag:null});
  ok((await kaufe(w.u)).status===403, 'Produkt ohne Betrag: 403 (Preis erst nach STRAT-8)');

  // Tour je Party (UNICORN-435): nur Piraten, Dino, Ritter, nur Partys ab dem Stichtag, Betrag nur aus produkte
  ok(/alter table public\.produkte add column if not exists themen text\[\]/.test(sql) && /add column if not exists ab date/.test(sql) && /add column if not exists enthaelt text\[\]/.test(sql), 'SQL: produkte mit themen, ab, enthaelt');
  ok(/insert into public\.produkte \(id\) values \('tour'\) on conflict do nothing/.test(sql) && !/update public\.produkte set[^;]*(betrag|aktiv)/.test(sql), 'SQL: tour ohne Betrag, nicht aktiv');
  ok(/array\['piraten','dino','ritter'\]/.test(sql) && !/piraten|dino|ritter/.test(kern) && !/20\d\d-\d\d-\d\d/.test(kern+idx), 'Schatzsuchen und Stichtag nur in der Datenbank, nicht im Code');
  ok(/party_erstellt:party->>erstellt/.test(idx) && /themen, ab, enthaelt/.test(idx), 'Function: liest Stichtag, Schatzsuchen und party.erstellt');
  const tour=(u, body={}, jwt='eltern')=>kaufe(u, {produkt:'tour', ...body}, jwt);
  w=welt({schalter:'an'});
  ok(JSON.stringify((await K.bearbeiten(anfrage({aktion:'stand'}), welt().u)).daten)==='{"bezahlung":"aus"}', 'Tour, Schalter aus: stand weiter nur {"bezahlung":"aus"}');
  ok((await tour(w.u)).status===403 && w.log.kasse.length===0, 'Tour ohne Betrag und nicht aktiv: 403');
  a=await K.bearbeiten(anfrage({aktion:'stand'}, 'eltern'), w.u);
  ok(!a.daten.produkte.some(p=>p.id==='tour'), 'Tour ohne Betrag: nicht im stand');
  w=welt({schalter:'test', test_konten:[ELTERN], tourBetrag:1990, tourAktiv:true});
  a=await K.bearbeiten(anfrage({aktion:'stand'}, 'eltern'), w.u);
  const st=a.daten.produkte.find(p=>p.id==='tour');
  ok(st && st.betrag===1990 && st.themen.join()==='piraten,dino,ritter' && st.ab==='2027-03-01' && !st.enthaelt, 'stand bei test: Tour mit Betrag, Schatzsuchen und Stichtag');
  for(const [id,name] of [[EINHORN,'Einhorn'],[WICHTEL,'Wichtel']]){
    a=await tour(w.u, {party_id:id});
    ok(a.status===200 && a.daten.kostenlos===true && !a.daten.url, 'Tour '+name+': kostenlos, keine Kasse');
  }
  ok(w.log.kasse.length===0 && Object.keys(w.db.kaeufe).length===0, 'Tour kostenlos: nie eine Zahlung eröffnet, kein Kauf angelegt');
  // UNICORN-490: Nur die Spalte parties.erstellt zählt. Ein altes Datum im Party-JSON (vom Gerät) macht die Tour nicht frei.
  { const w4=welt({schalter:'test', test_konten:[ELTERN], tourBetrag:1990, tourAktiv:true});
    a=await tour(w4.u, {party_id:ALT, widerruf_ok:true});
    ok(a.status===200 && !a.daten.kostenlos && a.daten.url && w4.log.kasse.length===1, 'Tour Dino, altes Datum nur im Party-JSON: muss kaufen'); }
  ok(/create trigger parties_fest before insert or update on public\.parties/.test(sql) && /new\.erstellt := now\(\)/.test(sql)
    && /new\.erstellt := old\.erstellt; new\.thema := old\.thema/.test(sql), 'SQL: Eltern können erstellt und thema der Party nicht schreiben');
  ok(!/party_erstellt/.test(kern), 'Function: Feld erstellt aus dem Party-JSON zählt nicht');
  { const w2=welt({schalter:'an', tourBetrag:1990, tourAktiv:true, ab:'2027-03-10'});
    ok((await tour(w2.u)).daten.kostenlos===true && w2.log.kasse.length===0, 'Tour: Party vor anderem Stichtag aus der Datenbank kostenlos');
    const w3=welt({schalter:'an', tourBetrag:1990, tourAktiv:true, themen:[]});
    ok((await tour(w3.u)).status===403 && w3.log.kasse.length===0, 'Tour ohne Schatzsuchen in der Datenbank: 403, nie verkaufen'); }
  ok((await tour(w.u, {widerruf_ok:false})).status===400, 'Tour ohne Häkchen zum Widerruf: 400');
  ok((await tour(w.u, {party_id:FREMDE_PARTY})).status===404, 'Tour fremde Party: 404');
  a=await tour(w.u, {betrag:1});
  const kt=Object.values(w.db.kaeufe)[0];
  ok(a.status===200 && a.daten.url && kt.produkt==='tour' && kt.betrag===1990 && kt.thema==='piraten', 'Tour Piraten ab Stichtag: Kasse mit Betrag aus produkte');
  a=await meldung(w.u, bezahlt(kt, {pi:'pi_t'}));
  ok(a.status===200 && kt.status==='bezahlt' && w.log.track.length===0, 'Tour bezahlt (Testmodus): frei, nichts an Marketer');
  ok((await meldung(w.u, bezahlt(kt, {pi:'pi_t'}))).daten.doppelt===true, 'Tour doppelte Meldung: nichts doppelt');
  ok((await tour(w.u)).status===409, 'Tour schon gekauft: 409');
  ok((await kaufe(w.u)).status===200, 'Druckmappe nicht in der Tour enthalten: weiter einzeln kaufbar');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kt.id}, 'eltern'), w.u)).status===400, 'Tour ohne Druckmappe: kein Download');
  a=await meldung(w.u, erstattet('pi_t'));
  ok(a.status===200 && kt.status==='erstattet', 'Tour erstattet');
  ok(!(await w.u.kaufBezahlt(PARTY,'tour')) && (await tour(w.u)).status===200, 'Nach Erstattung: Tour wieder gesperrt (neuer Kauf nötig)');

  // Druckmappe in der Tour enthalten (STRAT-8 offen): Download geht, einzeln kaufen nicht
  w=welt({schalter:'an', tourBetrag:1990, tourAktiv:true, enthaelt:['druck_pdf']});
  await tour(w.u); const ke=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(ke, {pi:'pi_e'}));
  a=await K.bearbeiten(anfrage({aktion:'download', kauf_id:ke.id}, 'eltern'), w.u);
  ok(a.status===200 && /piraten\.pdf/.test(a.daten.url), 'Tour mit Druckmappe: Download der Schatzsuche');
  a=await kaufe(w.u);
  ok(a.status===409 && a.daten.kauf_id===ke.id, 'Tour mit Druckmappe: Druckmappe nicht noch einmal verkauft');

  // Echter Kauf der Tour: Marketer bekommt abenteuer:<thema>
  w=welt({schalter:'an', anbieterTest:false, tourBetrag:1990, tourAktiv:true});
  await tour(w.u); const kl=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(kl, {live:true, pi:'pi_l'}));
  ok(w.log.track[0] && w.log.track[0].name==='purchase' && w.log.track[0].p.produkt==='abenteuer:piraten' && w.log.track[0].p.betrag===1990, 'Tour echt: purchase mit produkt abenteuer:piraten');
  await meldung(w.u, erstattet('pi_l', {live:true}));
  ok(w.log.track[1] && w.log.track[1].name==='refund' && w.log.track[1].p.produkt==='abenteuer:piraten', 'Tour echt erstattet: refund mit abenteuer:piraten');

  // Doppelt bezahlt (UNICORN-488): zwei Kassen derselben Party, beide bezahlt → beide frei, Felix bekommt eine Meldung mit beiden Kennungen
  w=welt({schalter:'an'});
  await kaufe(w.u); await kaufe(w.u);
  { const [d1,d2]=Object.values(w.db.kaeufe);
    ok(w.log.kasse.length===2 && d1.id!==d2.id, 'Ohne Wiederausgabe: zweiter Tipp öffnet eine zweite Kasse');
    a=await meldung(w.u, bezahlt(d1, {pi:'pi_d1', n:1}));
    ok(a.status===200 && !a.daten.doppelkauf && w.log.fehler.length===0, 'Erste Kasse bezahlt: keine Meldung');
    a=await meldung(w.u, bezahlt(d2, {pi:'pi_d2', n:2}));
    ok(a.status===200 && a.daten.doppelkauf===true && d2.status==='bezahlt' && d1.status==='bezahlt', 'Zweite Kasse auch bezahlt: als bezahlt gemerkt, nicht verschluckt');
    ok(w.log.fehler.length===1 && w.log.fehler[0].includes(d1.id) && w.log.fehler[0].includes(d2.id) && /erstatten/.test(w.log.fehler[0]), 'Doppelkauf: eine Meldung an Felix mit beiden Kauf-Kennungen');
    a=await meldung(w.u, bezahlt(d2, {pi:'pi_d2', n:2}));
    ok(a.daten.doppelt===true && w.log.fehler.length===1, 'Dieselbe Meldung noch einmal: keine zweite Meldung an Felix'); }
  // Zweiter Tipp auf „Kaufen“: dieselbe offene Kasse statt einer zweiten
  w=welt({schalter:'an', offen:true, anbieterOffen:['cs_test_1']});
  a=await kaufe(w.u); const a2=await kaufe(w.u);
  ok(a.daten.url && a2.status===200 && a2.daten.url===a.daten.url && a2.daten.wieder===true && w.log.kasse.length===1 && Object.keys(w.db.kaeufe).length===1, 'Zweiter Tipp: dieselbe Kasse, kein zweiter Kauf');
  w=welt({schalter:'an', offen:true, anbieterOffen:[]});
  await kaufe(w.u); await kaufe(w.u);
  ok(w.log.kasse.length===2, 'Kasse beim Anbieter schon zu: neue Kasse');
  w=welt({schalter:'an', offen:true, anbieterOffen:['cs_test_1']});
  await kaufe(w.u); Object.values(w.db.kaeufe)[0].erstellt=new Date(Date.now()-31*60000).toISOString(); await kaufe(w.u);
  ok(w.log.kasse.length===2, 'Offene Kasse älter als 30 Minuten: neue Kasse');
  w=welt({schalter:'an', offen:true, anbieterOffen:['cs_test_1']});
  await kaufe(w.u, {}, 'eltern'); await kaufe(w.u, {party_id:EINHORN});
  ok(w.log.kasse.length===2, 'Andere Party: eigene Kasse');
  w=welt({schalter:'an', offen:true, anbieterOffen:['cs_test_1']});
  await kaufe(w.u); w.db.produkte.druck_pdf.betrag=1290; await kaufe(w.u);
  ok(w.log.kasse.length===2 && w.log.kasse[1].betrag===1290, 'Betrag seitdem geändert: neue Kasse mit neuem Betrag');

  // Teil-Erstattung (UNICORN-489): Meldung bringt die Summe aller Erstattungen; gesperrt nur, wenn alles zurück ist
  const teil=(pi, summe, re, o={})=>({type:'charge.refunded', livemode:true, data:{object:{id:'ch_t', payment_intent:pi, amount:990,
    amount_refunded:summe, refunded:o.voll===true, refunds:o.ohneListe?undefined:{data:[{id:re}]}}}});
  ok(/add column if not exists erstattet_betrag integer not null default 0/.test(sql), 'SQL: Spalte erstattet_betrag');
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const kt1=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(kt1, {live:true, pi:'pi_teil'}));
  a=await meldung(w.u, teil('pi_teil', 300, 're_a'));
  ok(a.status===200 && kt1.status==='bezahlt' && kt1.erstattet_betrag===300 && !kt1.erstattet, 'Teil-Erstattung: Kauf bleibt bezahlt');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kt1.id}, 'eltern'), w.u)).status===200, 'Teil-Erstattung: Download bleibt frei');
  ok(w.log.track[1] && w.log.track[1].name==='refund' && w.log.track[1].p.betrag===300 && w.log.track[1].p.beleg==='re_a', 'Teil-Erstattung: refund mit 300 und Beleg re_a');
  await meldung(w.u, teil('pi_teil', 300, 're_a'));
  ok(w.log.track.length===2, 'Dieselbe Teil-Erstattung noch einmal: kein zweites refund');
  a=await meldung(w.u, teil('pi_teil', 500, 're_b'));
  ok(a.status===200 && kt1.status==='bezahlt' && kt1.erstattet_betrag===500 && w.log.track[2] && w.log.track[2].p.betrag===200 && w.log.track[2].p.beleg==='re_b', 'Zweite Teil-Erstattung: refund mit 200 und Beleg re_b, Kauf bleibt bezahlt');
  a=await meldung(w.u, teil('pi_teil', 990, 're_c', {voll:true}));
  ok(a.status===200 && kt1.status==='erstattet' && kt1.erstattet && w.log.track[3] && w.log.track[3].p.betrag===490, 'Rest erstattet: Kauf erstattet, refund mit 490');
  ok((await K.bearbeiten(anfrage({aktion:'download', kauf_id:kt1.id}, 'eltern'), w.u)).status===403, 'Alles erstattet: Download gesperrt');
  await meldung(w.u, teil('pi_teil', 990, 're_c', {voll:true}));
  ok(w.log.track.length===4, 'Volle Erstattung noch einmal: kein weiteres refund');
  // Alter Stand: schon erstattet, Spalte noch 0 – keine neue Meldung
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const kt2=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(kt2, {live:true, pi:'pi_alt'})); kt2.status='erstattet'; kt2.erstattet_betrag=0;
  await meldung(w.u, teil('pi_alt', 990, 're_x', {voll:true}));
  ok(w.log.track.length===1, 'Vor UNICORN-489 erstattet: kein zweites refund');
  // Ohne Liste der Erstattungen: Beleg aus Zahlung und Summe, trotzdem eindeutig
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const kt3=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(kt3, {live:true, pi:'pi_ol'}));
  await meldung(w.u, teil('pi_ol', 100, null, {ohneListe:true}));
  ok(w.log.track[1] && w.log.track[1].p.beleg==='ch_t:100' && kt3.status==='bezahlt', 'Ohne Liste: Beleg ch_t:100, Kauf bleibt bezahlt');
  // Erstattung für einen Kauf, der nie bezahlt war: nichts tun
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const kt4=Object.values(w.db.kaeufe)[0]; kt4.beleg='pi_nie';
  a=await meldung(w.u, teil('pi_nie', 990, 're_n', {voll:true}));
  ok(a.status===200 && kt4.status==='offen' && w.log.track.length===0, 'Nie bezahlt: Erstattung ändert nichts');
  // Marketer weg bei Teil-Erstattung: 500, Summe bleibt alt, Anbieter wiederholt
  w=welt({schalter:'an', anbieterTest:false});
  await kaufe(w.u); const kt5=Object.values(w.db.kaeufe)[0];
  await meldung(w.u, bezahlt(kt5, {live:true, pi:'pi_w'})); w.u.track=async()=>503;
  a=await meldung(w.u, teil('pi_w', 300, 're_w'));
  ok(a.status===500 && !kt5.erstattet_betrag && kt5.status==='bezahlt', 'Marketer weg: 500, Teil-Erstattung wird wiederholt');
  // Betrag unter dem kleinsten Preis: nie verkaufen, auch wenn die Datenbank-Regel fehlt
  for(const b of [0, -1, 298, 2.5]){ w=welt({schalter:'an', betrag:b}); ok((await kaufe(w.u)).status===403 && w.log.kasse.length===0, 'Betrag '+b+' Cent: 403, keine Kasse'); }
  w=welt({schalter:'an', betrag:299}); ok((await kaufe(w.u)).status===200, 'Betrag 299 Cent: Kasse geht');

  console.log(fehler ? '\n'+fehler+' Fehler' : '\nAlles grün');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
