// Datenbank und Functions der App (UNICORN-414): Supabase spielt supabase/migrations und supabase/functions nach dem Merge
// selbst ein. Dieser Test ist die Bremse davor: Was Daten löscht, Schutz abschaltet oder eine Tabelle ohne Zeilen-Schutz
// anlegt, wird rot, bis Felix im Ticket Ja gesagt hat. Erst dann kommt die Zeile „-- Ja von Felix: UNICORN-<n>“ in die Datei.
const fs=require('fs'), path=require('path');
const { pruefen }=require('./sql-pruefen.cjs');
const W=path.join(__dirname,'..'), M=path.join(W,'supabase/migrations');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

// 1. Die Bremse selbst
for(const s of ["drop table kaeufe;","DROP  TABLE IF EXISTS kaeufe;","alter table parties drop column owner;","alter table parties drop owner;","drop view v cascade;",
  "truncate parties;","delete from parties where true;","select '--'; drop table parties;","do $$ begin execute 'drop table parties'; end $$;",
  "alter table parties disable row level security;","grant insert on parties to anon;","grant all on parties to anon;","update parties set thema='x';",
  "create table public.neu (id int);","create index concurrently i on parties (id);","begin; select 1; commit;"]) ok(pruefen(s).length>0, 'hält an: '+s);
for(const s of ["-- drop table kaeufe;\nselect 1;","/* delete from x */ select 1;","create table if not exists public.neu (id int, p uuid references parties(id) on delete cascade);\nalter table public.neu enable row level security;",
  "drop policy if exists p on parties; create policy p on parties for select to authenticated using (true);","grant execute on function f(text) to anon;","grant select on produkte to anon, authenticated;",
  "update produkte set aktiv=false where id='druck_pdf';","alter table parties alter column thema drop not null;"]) ok(!pruefen(s).length, 'darf durch: '+s.split('\n')[0]+' '+pruefen(s).join('; '));

// 2. Dateien: Name, Reihenfolge, die schon eingespielten bleiben
const GRUNDSTAND=['20261107070620','20261107135920','20261107144537','20261107150835','20261107183335','20261107183350','20261107183423','20261109074132',
  '20261110182133','20261110224336','20261110230706','20261115062527','20261116210732','20261121111519','20261224094318'];
const dateien=fs.readdirSync(M).sort(), version=f=>f.slice(0,14);
ok(dateien.every(f=>/^\d{14}_[a-z0-9_]+\.sql$/.test(f)), 'Namen: JJJJMMTTHHMMSS_name.sql');
ok(new Set(dateien.map(version)).size===dateien.length, 'keine Version doppelt');
ok(GRUNDSTAND.every(v=>dateien.some(f=>version(f)===v)), 'alle schon eingespielten Versionen haben ihre Datei (sonst bricht Supabase ab)');
for(const f of dateien.filter(f=>!GRUNDSTAND.includes(version(f)))){
  const sql=fs.readFileSync(path.join(M,f),'utf8'), g=pruefen(sql), ja=/^-- Ja von Felix: UNICORN-\d+\s*$/m.test(sql);
  ok(version(f)>GRUNDSTAND[GRUNDSTAND.length-1], f+': neuer als der Grundstand');
  ok(!g.length || ja, f+(g.length ? ': '+(ja?'mit Ja von Felix, ':'braucht ein Ja von Felix, ')+g.join('; ') : ': darf durch'));
  ok(!/sk_live_|sk_test_|service_role\s*key|xkeysib|sb_secret_|eyJ[A-Za-z0-9_-]{20}/.test(sql), f+': kein Schlüssel');
}

// 3. Functions: jeder Ordner steht in config.toml, sonst spielt Supabase ihn nicht ein
const toml=fs.readFileSync(path.join(W,'supabase/config.toml'),'utf8');
const ordner=fs.readdirSync(path.join(W,'supabase/functions'),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort();
const genannt=[...toml.matchAll(/^\[functions\.([a-z0-9-]+)\]\s*\nverify_jwt = (true|false)/gm)];
ok(ordner.length>=3 && ordner.join()===genannt.map(m=>m[1]).sort().join(), 'Functions und config.toml passen zusammen: '+ordner.join(', '));
ok(ordner.every(o=>fs.existsSync(path.join(W,'supabase/functions',o,'index.ts'))), 'jede Function hat index.ts');
ok(!/^\[(auth|api|storage|remotes)/m.test(toml), 'config.toml ändert nichts an Anmeldung, API oder Speicher');
ok(!fs.existsSync(path.join(W,'server/functions')), 'kein zweiter Ordner server/functions');
ok(/^\/supabase$/m.test(fs.readFileSync(path.join(W,'.assetsignore'),'utf8')), 'Ordner supabase wird nicht mit der Seite ausgeliefert');

console.log(fehler ? fehler+' Fehler' : 'ALLES OK');
process.exit(fehler?1:0);
