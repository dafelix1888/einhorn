// Konto selbst löschen (UNICORN-539, Felix, 30.12.2026).
//   1. Regeln der Function „konto“: nur das eigene Konto, nur mit gültiger Anmeldung und Häkchen, zweimal tippen schadet nicht.
//   2. Datenbank (frisches Postgres, ganzer Gesamtstand): Mit dem Konto geht alles, was daran hängt. Belege für Käufe bleiben ohne Konto.
//      Gegenprobe auf dem alten Stand: Dort wären sie mit weg. Andere Konten bleiben unberührt.
//   3. Einstellungen: Rückfrage mit Häkchen, Server weg, Anmeldung abgelaufen, schon gelöscht, was auf dem Gerät bleibt.
const fs=require('fs'), os=require('os'), path=require('path'), { spawnSync }=require('child_process');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const W=path.join(__dirname,'..'), lies=p=>fs.readFileSync(path.join(W,p),'utf8');
const datei=fs.readdirSync(path.join(W,'supabase/migrations')).find(x=>/unicorn_539/.test(x)), neu=lies('supabase/migrations/'+datei).trim(), sql=lies('server/supabase.sql');
const K=require(path.join(W,'supabase/functions/konto/konto-kern.js')), idx=lies('supabase/functions/konto/index.ts');

async function regeln(){
  const welt=o=>{ const konten=new Set(['A','B']), weg=[]; return {konten, weg, u:{
    async nutzer(j){ if(o && o.stoerung) throw new Error('Netz'); return j==='echt-a' ? (konten.has('A') ? {id:'A'} : {weg:true}) : j==='echt-b' ? {id:'B'} : null; },
    async loeschen(id){ if(o && o.kaputt) throw new Error('kaputt'); if(o && o.stumm) return undefined; konten.delete(id); weg.push(id); return true; }}}; };
  const ruf=(w, body, kopf)=>K.bearbeiten({roh:typeof body==='string' ? body : JSON.stringify(body), kopf:n=>n==='authorization' ? kopf===undefined ? 'Bearer echt-a' : kopf : null}, w.u);
  const JA={aktion:'loeschen', bestaetigt:true};
  let w=welt(), r=await ruf(w, JA);
  ok(r.status===200 && r.daten.ok===true && w.weg.join()==='A' && w.konten.has('B'), 'Mit Anmeldung und Häkchen: genau das eigene Konto ist weg');
  r=await ruf(w, JA); ok(r.status===200 && r.daten.schon===true && w.weg.length===1, 'Zweiter Tipp: „schon gelöscht“, kein Fehler');
  w=welt(); for(const [k, t] of [[null,'ohne Anmeldung'], ['Bearer falsch','mit falscher Anmeldung'], ['echt-a','ohne „Bearer“'], ['Bearer ','mit leerer Anmeldung']]){ r=await ruf(w, JA, k); ok(r.status===401 && !w.weg.length, 'Nichts gelöscht '+t+' ('+r.status+')'); }
  for(const b of [{aktion:'loeschen'}, {aktion:'loeschen', bestaetigt:'true'}, {aktion:'loeschen', bestaetigt:1}, {aktion:'anders', bestaetigt:true}, {}, 'null', '[]', 'kaputt{']){ r=await ruf(w, b); ok(r.status===400 && !w.weg.length, 'Nichts gelöscht bei '+(typeof b==='string' ? b : JSON.stringify(b))+' ('+r.status+')'); }
  r=await ruf(w, Object.assign({id:'B', owner:'B', user_id:'B'}, JA)); ok(r.status===200 && w.weg.join()==='A' && w.konten.has('B'), 'Eine fremde Kennung in der Anfrage ändert nichts: gelöscht wird das eigene Konto');
  for(const [o, t] of [[{kaputt:1},'Löschen scheitert'], [{stumm:1},'Löschen ohne klare Antwort'], [{stoerung:1},'Anmelde-Dienst gestört']]){ w=welt(o); const e=await ruf(w, JA).then(()=>null, e=>e); ok(!!e && !w.weg.length, t+': Fehler statt „gelöscht“'); }
  ok(/catch \(e\)[\s\S]*status: 500/.test(idx) && !/email|console\.log/.test(idx) && /auth\.admin\.deleteUser\(id\)/.test(idx) && /auth\.getUser\(jwt\)/.test(idx), 'index.ts: Fehler wird 500, keine E-Mail-Adresse in Meldungen, die Anmeldung prüft Supabase');
  ok(/\[functions\.konto\]\s*\nverify_jwt = false/.test(lies('supabase/config.toml')), 'config.toml: Function wird eingespielt');
  ok(sql.includes(neu) && !require('./sql-pruefen.cjs').pruefen(neu).length, 'Gesamtstand enthält dieselben Zeilen, die neue Datei darf von selbst in die Datenbank');
  const ds=lies('app/datenschutz.html'); ok(/Euer Konto löscht ihr selbst: angemeldet unter „Einstellungen“ → „Konto löschen“/.test(ds) && !/Konto[^.<]*löschen wir, wenn ihr uns schreibt/.test(ds), 'Datenschutz beschreibt den neuen Weg an beiden Stellen');
}

function datenbank(){
  const orte=fs.existsSync('/usr/lib/postgresql') ? fs.readdirSync('/usr/lib/postgresql').sort((a,b)=>b-a).map(v=>'/usr/lib/postgresql/'+v+'/bin') : [];
  const bin=orte.find(o=>fs.existsSync(o+'/initdb') && fs.existsSync(o+'/psql'));
  if(!bin){ console.log('--   Datenbank nicht geprüft: Postgres-Programme fehlen auf diesem Rechner'); return; }
  const ordner=fs.mkdtempSync(path.join(os.tmpdir(),'konto-')), root=process.getuid()===0;
  if(root) spawnSync('chown',['postgres',ordner]);
  const lauf=(p,a,o)=>{ const v=root ? ['runuser',['-u','postgres','--',bin+'/'+p,...a]] : [bin+'/'+p,a]; return spawnSync(v[0], v[1], Object.assign({encoding:'utf8', timeout:60000, cwd:ordner}, o||{})); };
  const q=t=>{ const r=lauf('psql',['-h',ordner,'-U','postgres','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'],{input:'set client_min_messages=error;\n'+t}); if(r.status!==0) throw new Error(r.stderr||String(r.error)); return r.stdout.trim(); };
  try{
    const i=lauf('initdb',['-D',ordner+'/data','-U','postgres','--auth=trust','-E','UTF8','--locale=C.UTF-8']); if(i.status!==0) throw new Error(i.stderr);
    lauf('pg_ctl',['-D',ordner+'/data','-l',ordner+'/log','-w','-t','30','-o',"-k "+ordner+" -c listen_addresses='' -c fsync=off",'start'],{stdio:'ignore'});
    // Was Supabase mitbringt, so weit die Tabellen es brauchen
    q(`create role anon; create role authenticated; create role service_role; create role supabase_auth_admin; create schema auth; create schema vault; create schema net; create schema storage;
      create table auth.users (id uuid primary key default gen_random_uuid(), email text, created_at timestamptz default now());
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('x.uid',true),'')::uuid $$; grant usage on schema auth, public to anon, authenticated;
      create table vault.decrypted_secrets (name text, decrypted_secret text); create table storage.buckets (id text primary key, name text, public boolean);
      create function net.http_post(url text, body jsonb default null, headers jsonb default null, timeout_milliseconds int default 1) returns bigint language sql as $$ select 1::bigint $$;`);
    q(sql); q(neu); q(neu); ok(true, 'Gesamtstand und neue Datei lassen sich einspielen, die Datei auch zweimal');
    const tabellen=q(`select c.conrelid::regclass::text||':'||c.confdeltype::text from pg_constraint c where c.contype='f' and c.confrelid='auth.users'::regclass order by 1`).split('\n');
    ok(tabellen.join()==='kaeufe:n,links:c,parties:c,wichtel:c', 'Alles am Konto geht mit, nur Käufe werden gelöst ('+tabellen.join(', ')+')');
    const ohne=q(`select string_agg(table_name, ',') from information_schema.columns k where table_schema='public' and column_name='owner' and table_name<>'wichtel_mails' and not exists (select 1 from pg_constraint c where c.contype='f' and c.confrelid='auth.users'::regclass and c.conrelid=format('public.%I', table_name)::regclass)`);
    ok(ohne==='', 'Jede Tabelle mit „owner“ hängt am Konto'+(ohne ? ' – fehlt: '+ohne : ''));

    const konto=n=>q(`with u as (insert into auth.users(email) values ('${n}@example.org') returning id), p as (insert into parties(id, owner, thema, party, datum) select gen_random_uuid(), id, 'einhorn', '{}', current_date+9 from u returning id, owner),
      l as (insert into links(token, party_id, owner, rolle, daten) select '${n}'||repeat('x',30), id, owner, 'gast', '{}' from p), a as (insert into antworten(party_id, kennung, name, kommt) select id, repeat('k',20), 'Mia', true from p),
      r as (insert into feedback(party_id, wert) select id, 3 from p), s as (insert into namen(party_id, hash) select id, 'h' from p), b as (insert into aufbau(party_id) select id from p), w as (insert into wichtel(owner, daten) select id, '{}' from u returning owner),
      k as (insert into kaeufe(party_id, owner, produkt, betrag, checkout_id, beleg, status) select id, owner, 'druck_pdf', 990, gen_random_uuid(), 'pi_${n}', 'bezahlt' from p) select id from u`);
    const mail=id=>q(`insert into wichtel_mails(owner, art) values ('${id}', 'feedback1')`);
    const zahl=()=>q(`select concat_ws(',', (select count(*) from auth.users), (select count(*) from parties), (select count(*) from links), (select count(*) from antworten), (select count(*) from feedback), (select count(*) from namen), (select count(*) from aufbau), (select count(*) from wichtel), (select count(*) from wichtel_mails))`);
    const a=konto('anna'), b=konto('bea'); mail(a); mail(b); ok(zahl()==='2,2,2,2,2,2,2,2,2', 'Zwei Familien mit allem, was es gibt');
    const partyA=q(`select id from parties where owner='${a}'`);
    q(`delete from auth.users where id='${a}'`);
    ok(zahl()==='1,1,1,1,1,1,1,1,1' && q(`select count(*) from parties where owner='${b}'`)==='1', 'Annas Konto weg: Partys, Links, Antworten, Rückmeldung, Namen, Aufbau, Wichtel und Mail-Liste sind mit weg, Bea hat noch alles');
    ok(q(`select (owner is null)::text||(party_id is null)::text||betrag||status from kaeufe where beleg='pi_anna'`)==='truetrue990bezahlt', 'Der Beleg bleibt, ohne Verbindung zu Konto und Party');
    ok(q(`set x.uid='${b}'; set role authenticated; select count(*)||':'||count(owner) from kaeufe`)==='1:1' && q(`set role authenticated; select count(*) from kaeufe`)==='0', 'Den Beleg ohne Konto sieht niemand, Bea sieht nur ihren eigenen');
    let e=null; try{ q(`insert into parties(id, owner, thema, party) values ('${partyA}', '${a}', 'einhorn', '{}')`); }catch(x){ e=x; } ok(/parties_owner_fkey/.test(String(e)), 'Ein altes Gerät kann die Party nicht mehr ins gelöschte Konto schreiben');
    q(`alter table kaeufe drop constraint kaeufe_owner_fkey; alter table kaeufe add constraint kaeufe_owner_fkey foreign key (owner) references auth.users(id) on delete cascade; delete from auth.users where id='${b}'`);
    ok(q(`select count(*) from kaeufe where beleg='pi_bea'`)==='0', 'Gegenprobe, alter Stand: Dort nähme das Konto den Beleg mit (der Fehler)');
  }catch(e){ ok(false, 'Datenbank-Probe bricht ab: '+String(e.message).split('\n').slice(0,3).join(' ')); }
  finally{ lauf('pg_ctl',['-D',ordner+'/data','-m','immediate','stop'],{stdio:'ignore'}); fs.rmSync(ordner,{recursive:true, force:true}); }
}

async function seite(){
  const { chromium }=require('playwright'), B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co', b=await chromium.launch(), err=[];
  const iso=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const SERVER=(id, owner)=>({id, owner:owner||'u1', k:{gast:'a'.repeat(24), vorausgeher:'b'.repeat(24), spiel:'c'.repeat(24)}});
  const party=(t, name, x)=>Object.assign({format:1, thema:t, kind:{name, alter:5}, datum:iso(12), start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x||{});
  const plan=t=>({format:1, thema:t, variante:'a', kinder:6, strecke:1240, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+(i+1)}))});
  const KONTO={access_token:'AT', refresh_token:'RT', ablauf:Date.now()+36e5, email:'eva@example.org', id:'u1'};
  const VOLL={'sj.konto':KONTO, 'sj.konto.email':'eva@example.org', 'sj.party.einhorn':party('einhorn','Mia',{server:SERVER('p1')}), 'sj.plan.einhorn':plan('einhorn'), 'sj.gaeste.einhorn':{id:'p1', ja:1}, 'sj.party.dino':party('dino','Ben'), 'sj.plan.dino':plan('dino'), 'sj.plan.piraten':plan('piraten'),
    'sj.party.ritter':party('ritter','Leo',{fremd:true}), 'sj.eigen.ritter':{party:party('ritter','Mia',{server:SERVER('p4')})}, 'sj.wichtel':{nr:[1,2,3], schritt:5}, 'sj.wichtel.gespielt':[1], 'sj.modus':'dunkel'};
  async function geraet(daten, o, vp){
    const c=await b.newContext({viewport:vp||{width:390, height:664}, reducedMotion:'reduce'}), rufe=[]; o=o||{};
    const j=(r, status, x)=>r.fulfill({status, contentType:'application/json', body:JSON.stringify(x), headers:{'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*'}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(S+'/**', async r=>{ const u=new URL(r.request().url()); if(r.request().method()==='OPTIONS') return j(r, 200, {});
      if(u.pathname==='/functions/v1/konto'){ rufe.push({auth:r.request().headers().authorization, body:r.request().postData()}); if(o.netzWeg) return r.abort(); return o.antwort ? j(r, o.antwort[0], o.antwort[1]) : j(r, 200, {ok:true}); }
      if(u.pathname==='/rest/v1/kaeufe') return j(r, 200, o.gekauft ? [{id:'k1'}] : []);
      if(u.pathname==='/auth/v1/token') return j(r, o.abgelaufen ? 400 : 200, o.abgelaufen ? {error_code:'refresh_token_not_found'} : {access_token:'AT2', refresh_token:'RT2', expires_in:3600});
      return j(r, 200, r.request().method()==='GET' ? [] : null); });
    await c.addInitScript(([d, S])=>{ window.KONTO_TEST={url:S, key:'anon'}; if(sessionStorage.getItem('__da')) return; sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); localStorage.setItem('sj.modus', 'dunkel'); }, [daten, S]);
    const p=await c.newPage(); p.o=o; p.rufe=rufe; p.on('pageerror', e=>err.push(e.message)); await p.goto(B+'einstellungen.html'); await p.waitForSelector('#mails p, #mails img'); return p;
  }
  const da=(p, ...k)=>p.evaluate(k=>k.filter(x=>localStorage.getItem(x)!==null).join(), k), text=p=>p.locator('.es-frage').innerText();
  const faelle=[async()=>{   // Alles klappt
    const p=await geraet(VOLL, {gekauft:true}); await p.click('#es-konto-weg'); await p.waitForSelector('#es-gekauft:not([hidden])'); const t=await text(p);
    ok(/eva@example\.org/.test(t) && /Mias Party/.test(t) && !/Leo/.test(t) && /Rückgängig machen geht nicht/.test(t) && /nie im Konto lag: .*Bens Party.*Entwurf: /.test(t.replace(/\n/g,' ')), 'Rückfrage nennt Adresse, Partys und was auf dem Gerät bleibt, nicht die fremde Party');
    ok(/Was ihr gekauft habt, könnt ihr danach nicht mehr laden/.test(t), 'Mit bezahltem Kauf: Hinweis, dass der Download weg ist');
    ok(await p.locator('[data-es-jetzt]').isDisabled() && await p.evaluate(()=>document.activeElement.hasAttribute('data-es-behalten')), 'Ohne Häkchen geht der rote Knopf nicht, der Fokus steht auf „Behalten“');
    const m=await p.evaluate(()=>{ const r=document.querySelector('.es-frage').getBoundingClientRect(); return {drin:r.top>=0 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight, h:Math.min(...[...document.querySelectorAll('.es-frage button, .es-haken')].map(x=>x.getBoundingClientRect().height))}; });
    ok(m.drin && m.h>=44, '390 × 664: Die Rückfrage passt ganz ins Bild, alles mindestens 44 px hoch ('+JSON.stringify(m)+')');
    await p.click('[data-es-behalten]'); ok(!p.rufe.length && await da(p,'sj.konto','sj.party.einhorn')==='sj.konto,sj.party.einhorn', '„Behalten“: nichts passiert');
    await p.click('#es-konto-weg'); await p.check('#es-konto-ja'); await p.uncheck('#es-konto-ja'); ok(await p.locator('[data-es-jetzt]').isDisabled(), 'Häkchen wieder weg: Knopf wieder aus');
    await p.check('#es-konto-ja'); await p.click('[data-es-jetzt]'); await p.waitForFunction(()=>/Konto ist gelöscht/.test(document.querySelector('.es-frage').textContent));
    ok(p.rufe.length===1 && p.rufe[0].auth==='Bearer AT' && p.rufe[0].body==='{"aktion":"loeschen","bestaetigt":true}', 'Ein Aufruf mit der eigenen Anmeldung, ohne Kennung oder Adresse');
    ok(await da(p,'sj.konto','sj.konto.email','sj.party.einhorn','sj.plan.einhorn','sj.gaeste.einhorn','sj.eigen.ritter','sj.wichtel','sj.wichtel.gespielt')==='', 'Auf dem Gerät ist weg, was im Konto lag, auch die Adresse und die beiseitegelegte Party');
    ok(await da(p,'sj.party.dino','sj.plan.dino','sj.plan.piraten','sj.party.ritter','sj.modus')==='sj.party.dino,sj.plan.dino,sj.plan.piraten,sj.party.ritter,sj.modus', 'Es bleibt, was nie im Konto lag: Party ohne Konto, Entwurf, fremde Party, Aussehen');
    ok(/anderen Gerät/.test(await text(p)) && await p.locator('#es-konto').isHidden() && (await p.locator('.kopf-konto').innerText())==='Anmelden', 'Danach: Satz zu anderen Geräten, die Karte „Konto“ ist weg, oben steht „Anmelden“');
    await p.click('[data-es-behalten]'); await p.reload(); await p.waitForSelector('#mails p'); ok(await p.locator('#es-konto').isHidden(), 'Nach dem Neuladen bleibt es dabei'); await p.context().close();
  }, async()=>{   // Server weg, dann Störung, dann klappt es
    const p=await geraet(VOLL, {netzWeg:true}, {width:1280, height:800}); await p.click('#es-konto-weg'); ok(!/gekauft/.test(await text(p)), 'Ohne Kauf: kein Satz zu Gekauftem'); await p.check('#es-konto-ja');
    for(const [wie, t] of [[{netzWeg:true},'Kein Netz'], [{netzWeg:false, antwort:[500,{fehler:'Gerade nicht erreichbar'}]},'Server gestört'], [{antwort:[200,{}]},'Antwort ohne „ok“']]){
      Object.assign(p.o, wie); await p.click('[data-es-jetzt]'); await p.waitForFunction(()=>{ const f=document.getElementById('es-konto-f'); return f && f.textContent && !document.querySelector('[data-es-jetzt]').disabled; });
      ok(/nicht geklappt/.test(await text(p)) && await da(p,'sj.konto','sj.party.einhorn','sj.wichtel')==='sj.konto,sj.party.einhorn,sj.wichtel', t+': Satz steht da, nichts ist weg, noch einmal geht'); }
    p.o.antwort=[200,{ok:true, schon:true}]; await p.click('[data-es-jetzt]'); await p.waitForFunction(()=>/Konto ist gelöscht/.test(document.querySelector('.es-frage').textContent)); ok(await da(p,'sj.konto','sj.party.einhorn')==='', 'War es beim ersten Mal doch gelöscht: beim nächsten Tipp fertig'); await p.context().close();
  }, async()=>{   // Anmeldung gilt nicht mehr
    for(const [alt, o, t] of [[true, {abgelaufen:true}, 'Anmeldung abgelaufen'], [false, {antwort:[401,{fehler:'Bitte anmelden'}]}, 'Server erkennt die Anmeldung nicht']]){
      const p=await geraet(VOLL, {}); await p.click('#es-konto-weg'); await p.check('#es-konto-ja'); Object.assign(p.o, o);   // läuft ab, während die Rückfrage offen ist
      if(alt) await p.evaluate(k=>localStorage.setItem('sj.konto', JSON.stringify(Object.assign(k, {ablauf:1}))), KONTO); await p.click('[data-es-jetzt]'); await p.waitForFunction(()=>/nicht mehr angemeldet/.test(document.querySelector('.es-frage').textContent), null, {timeout:6000}).catch(()=>{});
      ok(/schon auf einem anderen Gerät gelöscht/.test(await text(p)) && await da(p,'sj.konto','sj.party.einhorn')==='sj.party.einhorn' && await p.locator('#es-konto').isHidden(), t+': klarer Satz, abgemeldet, die Party bleibt auf dem Gerät'); await p.context().close(); }
  }, async()=>{   // Abgemeldet und zweiter Tab
    const p=await geraet({'sj.party.einhorn':party('einhorn','Mia'), 'sj.eigen.ritter':{party:party('ritter','Ida')}, 'sj.party.ritter':party('ritter','Leo',{fremd:true})}); ok(await p.locator('#es-konto').isHidden(), 'Abgemeldet: keine Karte „Konto“');
    await p.click('#es-alles-weg'); await p.waitForSelector('.es-frage[open]'); ok(/Idas Party/.test(await text(p)), '„Alles von diesem Gerät löschen“ nennt auch die beiseitegelegte eigene Party'); await p.click('[data-es-behalten]');
    const q=await p.context().newPage(); await q.goto(B+'einstellungen.html'); await q.evaluate(k=>localStorage.setItem('sj.konto', JSON.stringify(k)), KONTO); await p.waitForSelector('#es-konto:not([hidden])', {timeout:4000}).catch(()=>{});
    ok(await p.locator('#es-konto').isVisible(), 'Im anderen Tab angemeldet: Die Karte erscheint'); await q.evaluate(()=>localStorage.removeItem('sj.konto')); await p.waitForSelector('#es-konto', {state:'hidden', timeout:4000}).catch(()=>{}); ok(await p.locator('#es-konto').isHidden(), 'Im anderen Tab abgemeldet: Sie ist wieder weg'); await p.context().close();
  }];
  (await Promise.allSettled(faelle.map(x=>x()))).forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Fall '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n').slice(0,2).join(' ')); });
  ok(!err.length, 'Keine Skriptfehler '+err.slice(0,2).join(' | ')); await b.close();
}
regeln().then(datenbank).then(seite).then(()=>{ console.log(f ? f+' Fehler' : 'ALLES OK'); process.exit(f?1:0); }, e=>{ console.error('FEHLER', e); process.exit(1); });
