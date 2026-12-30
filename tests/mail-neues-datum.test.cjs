// Neues Datum nach der Feier (UNICORN-509): Die Mail am Morgen nach der Party kommt nach dem neuen Partytag noch einmal.
// Spielt die Regeln in einer frischen Postgres-Datenbank durch, erst auf dem alten Stand (der Fehler), dann mit der neuen Datei.
// Mails gehen nirgends raus: net.http_post schreibt hier nur in eine Tabelle. Ohne Postgres-Programme bleiben die Prüfungen am Text.
const fs=require('fs'), os=require('os'), path=require('path'), { spawnSync }=require('child_process');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const W=path.join(__dirname,'..'), lies=p=>fs.readFileSync(path.join(W,p),'utf8');
const datei=fs.readdirSync(path.join(W,'supabase/migrations')).find(x=>/unicorn_509/.test(x)), neu=lies('supabase/migrations/'+datei), sql=lies('server/supabase.sql');

// 1. Text
ok(sql.includes(neu.trim()), 'Gesamtstand server/supabase.sql enthält dieselben Zeilen');
const ds=(lies('app/datenschutz.html').split('id="nach-der-party"')[1]||'').split('<h3')[0];
ok(/wählt ihr danach ein neues Datum, nach dem neuen Partytag noch einmal/.test(ds) && /Ohne Häkchen kommt diese Mail nicht/.test(ds), 'Datenschutz sagt, dass sie nach einem neuen Datum noch einmal kommt');

// 2. Verhalten
const orte=fs.existsSync('/usr/lib/postgresql') ? fs.readdirSync('/usr/lib/postgresql').sort((a,b)=>b-a).map(v=>'/usr/lib/postgresql/'+v+'/bin') : [];
const bin=orte.find(o=>fs.existsSync(o+'/initdb') && fs.existsSync(o+'/psql'));
if(!bin) console.log('--   Verhalten nicht geprüft: Postgres-Programme fehlen auf diesem Rechner');
else {
  const ordner=fs.mkdtempSync(path.join(os.tmpdir(),'mail-')), root=process.getuid()===0;
  if(root) spawnSync('chown',['postgres',ordner]);
  const lauf=(p,a,o)=>{ const v=root ? ['runuser',['-u','postgres','--',bin+'/'+p,...a]] : [bin+'/'+p,a]; return spawnSync(v[0], v[1], Object.assign({encoding:'utf8', timeout:60000, cwd:ordner}, o||{})); };
  const q=t=>{ const r=lauf('psql',['-h',ordner,'-U','postgres','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'],{input:t}); if(r.status!==0) throw new Error(r.stderr||String(r.error)); return r.stdout.trim(); };
  try{
    const i=lauf('initdb',['-D',ordner+'/data','-U','postgres','--auth=trust','-E','UTF8','--locale=C.UTF-8']); if(i.status!==0) throw new Error(i.stderr);
    lauf('pg_ctl',['-D',ordner+'/data','-l',ordner+'/log','-w','-t','30','-o',"-k "+ordner+" -c listen_addresses=''",'start'],{stdio:'ignore'});
    q(`create role anon; create role authenticated; create schema auth; create schema vault; create schema net;
      create table auth.users (id uuid primary key, email text); create table vault.decrypted_secrets (name text, decrypted_secret text);
      insert into vault.decrypted_secrets values ('brevo_api_key','nur-ein-test');
      create table net.post (n serial, an text, betreff text, inhalt text);
      create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$
        insert into net.post(an, betreff, inhalt) values (body->'to'->0->>'email', body->>'subject', (body->>'textContent')||(body->>'htmlContent')) returning n::bigint $$;
      create table public.parties (id uuid primary key default gen_random_uuid(), owner uuid, thema text default 'einhorn', datum date, party jsonb default '{}');`);
    // alter Stand: alles zu den zwei Mails, ohne die neue Datei
    const von=sql.indexOf('-- Erinnerung am Morgen nach der Party (UNICORN-80)'); q(sql.slice(von, sql.indexOf(neu.trim())));
    const HEUTE="(now() at time zone 'Europe/Berlin')::date";
    const party=(name, haken)=>q(`with u as (insert into auth.users values (gen_random_uuid(), '${name}@example.org') returning id) insert into parties(owner, datum, nachher_mail_seit) select id, ${HEUTE}-1, ${haken===false ? 'null' : 'now()'} from u returning id`);
    const mails=n=>+q(`select count(*) from net.post where an='${n}@example.org' and betreff='Wie war eure Schatzsuche?'`);
    const morgens=()=>q('select erinnerung_nach_party()');
    const datum=(id, wert)=>q(`update parties set datum=${wert} where id='${id}'`);
    const zeitVergeht=id=>q(`set session_replication_role=replica; update parties set datum=${HEUTE}-1 where id='${id}'`);   // der neue Partytag war gestern, ohne dass jemand etwas ändert
    const gemerkt=id=>q(`select erinnert_am is not null from parties where id='${id}'`)==='t';

    let p=party('alt'); morgens(); datum(p, HEUTE+'+12'); zeitVergeht(p); morgens();
    ok(mails('alt')===1, 'Gegenprobe, alter Stand: nach dem neuen Datum kommt keine zweite Mail (der Fehler)');

    q(neu); q(neu); ok(true, 'Neue Datei lässt sich zweimal einspielen');
    p=party('neu'); morgens(); morgens(); ok(mails('neu')===1 && gemerkt(p), 'Nach der Feier: genau eine Mail, auch wenn der Lauf zweimal startet');
    q(`update parties set party='{"kinder":8}' where id='${p}'`); morgens(); ok(mails('neu')===1 && gemerkt(p), 'Party gespeichert ohne neues Datum: keine zweite Mail');
    datum(p, HEUTE+'+12'); ok(!gemerkt(p), 'Neues Datum in 12 Tagen: wieder offen'); morgens(); ok(mails('neu')===1, 'Bis zum neuen Partytag kommt nichts');
    zeitVergeht(p); morgens(); morgens(); ok(mails('neu')===2, 'Am Morgen nach dem neuen Partytag: genau eine weitere Mail');
    datum(p, HEUTE); ok(!gemerkt(p), 'Neues Datum heute: wieder offen');

    p=party('zurueck'); morgens(); datum(p, HEUTE+'-5'); ok(gemerkt(p), 'Datum in die Vergangenheit geändert: bleibt erledigt'); datum(p, HEUTE+'-1'); morgens(); ok(mails('zurueck')===1, '… und löst keine zweite Mail aus');
    p=party('leer'); morgens(); datum(p, 'null'); morgens(); ok(mails('leer')===1 && gemerkt(p), 'Datum leer: kein Fehler, keine Mail');
    p=party('ohne', false); morgens(); datum(p, HEUTE+'+3'); zeitVergeht(p); morgens(); ok(mails('ohne')===0, 'Ohne Häkchen kommt auch nach dem neuen Datum nichts');
    p=party('aus'); morgens(); q(`select party_abbestellen((select abmelde from parties where id='${p}'))`); datum(p, HEUTE+'+3'); zeitVergeht(p); morgens(); ok(mails('aus')===1, '„Keine Mails mehr“ gilt auch für das neue Datum');

    q(`insert into parties(owner, datum, vortag_mail_seit) select id, ${HEUTE}+1, now() from auth.users where email='neu@example.org'`); q('select erinnerung_vor_party()');
    const satz=b=>q(`select inhalt from net.post where betreff='${b}' order by n desc limit 1`);
    ok(['Wie war eure Schatzsuche?','Morgen ist eure Schatzsuche'].every(b=>{ const t=satz(b); return (t.match(/Diese Mail kommt einmal je Partytag, weil ihr das Häkchen gesetzt habt/g)||[]).length===2 && !/nur einmal/.test(t) && /Keine Mails mehr/.test(t); }), 'Beide Mails sagen „einmal je Partytag“, in Text und HTML');
    ok(q("select bool_or(has_function_privilege(r, x, 'execute')) from unnest(array['anon','authenticated']) r, unnest(array['erinnerung_nach_party(uuid)','erinnerung_vor_party(uuid)']) x")==='f', 'Mails lassen sich weiter nicht von außen auslösen');
  }catch(e){ ok(false, 'Datenbank-Probe bricht ab: '+String(e.message).split('\n').slice(0,3).join(' ')); }
  finally{ lauf('pg_ctl',['-D',ordner+'/data','-m','immediate','stop'],{stdio:'ignore'}); fs.rmSync(ordner,{recursive:true, force:true}); }
}
console.log(f ? f+' Fehler' : 'ALLES OK'); process.exit(f?1:0);
