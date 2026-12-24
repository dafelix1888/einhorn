// Wächter (UNICORN-413) ohne Netz: Jeder der vier Fälle wird einmal rot und löst genau eine Mail aus,
// bleibt es rot, kommt keine zweite, wird es wieder gut, kommt eine „wieder gut“. Seiten erst nach zwei Fehlschlägen (PBIM-65).
const fs=require('fs'), path=require('path');
const W=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
(async()=>{
  const toml=fs.readFileSync(path.join(W,'worker/waechter.toml'),'utf8');
  const js=fs.readFileSync(path.join(W,'worker/waechter.js'),'utf8');
  const yml=fs.readFileSync(path.join(W,'.github/workflows/cloudflare.yml'),'utf8');
  const sql=fs.readFileSync(path.join(W,'server/waechter.sql'),'utf8');
  ok(/crons\s*=\s*\["7 \* \* \* \*", "12 \* \* \* \*"\]/.test(toml), 'waechter.toml: jede Stunde, Nachprüfung 5 Minuten später');
  ok(/SUPABASE_KEY\s*=\s*"sb_publishable_/.test(toml) && !/service_role|sb_secret_|eyJ|xkeysib|@[a-z0-9-]+\.[a-z]{2,}"/i.test(toml+js), 'kein geheimer Schlüssel und keine Empfänger-Adresse im Repo');
  ok(/\[\[kv_namespaces\]\][^\[]*binding = "WAECHTER"/.test(toml), 'Zustand im KV-Speicher WAECHTER');
  ok(/deploy --config worker\/waechter\.toml/.test(yml) && /secrets\.BREVO_API_KEY/.test(yml) && /secrets\.WAECHTER_MAIL_AN/.test(yml), 'Veröffentlichung nimmt den Wächter und seine Secrets mit');
  ok(/security definer/.test(sql) && !/\b(insert|update|delete)\b/i.test(sql.replace(/--.*$/gm,'')) && /grant execute on function public\.waechter_stand\(\) to anon/.test(sql), 'Datenbank: nur eine lesende Ansicht');

  const M=await import(path.join(W,'worker','waechter.js'));
  const kv={ d:{}, async get(k,t){ const v=this.d[k]; return v==null?null:(t==='json'?JSON.parse(v):v); }, async put(k,v){ this.d[k]=v; } };
  const env={ SUPABASE_URL:'https://db.test', SUPABASE_KEY:'sb_publishable_test', BREVO_API_KEY:'k', WAECHTER_MAIL_AN:'felix@test', WAECHTER:kv };
  const gut={ pause:false, laeufe_14h:5, letzter_lauf:'2026-12-24T06:00:00Z', fehlgeschlagen:[], deckel_aktiv:true, deckel_tag_mio:40, verbrauch_tag_mio:10 };
  let db=gut, seiteOk=true, mails=[], dbAus=false;
  globalThis.fetch=async (url, init={})=>{
    url=String(url);
    if(url.startsWith('https://schatzweg.de')) { if(seiteOk) return new Response('ok',{status:200}); throw new Error('weg'); }
    if(url.endsWith('/rpc/waechter_stand')) { if(dbAus) return new Response('x',{status:503}); return new Response(JSON.stringify(db),{status:200}); }
    if(url==='https://api.brevo.com/v3/smtp/email') { mails.push(JSON.parse(init.body)); return new Response('{}',{status:201}); }
    throw new Error('unerwartet: '+url);
  };
  const stillL=console.log, stillE=console.error; console.log=()=>{}; console.error=()=>{};
  const lauf=async(art='haupt')=>{ mails=[]; await M.pruefen(env, art, {pauseMs:0}); return mails; };
  const erg=[];
  const merk=(c,t)=>erg.push([c,t]);

  let m=await lauf(); merk(m.length===0, 'alles grün: keine Mail');

  // 1 Seiten
  seiteOk=false; m=await lauf(); merk(m.length===0, 'Seite weg um :07: noch keine Mail (Verdacht)');
  seiteOk=true; m=await lauf('nach'); merk(m.length===0, 'um :12 wieder da: keine Mail (kein Fehlalarm, PBIM-65)');
  seiteOk=false; await lauf(); m=await lauf('nach'); merk(m.length===1 && /antwortet nicht/.test(m[0].subject), 'Seite zweimal weg: genau eine Mail');
  m=await lauf(); m=m.concat(await lauf('nach')); merk(m.length===0, 'bleibt weg: keine zweite Mail');
  seiteOk=true; m=await lauf(); merk(m.length===1 && /wieder/.test(m[0].subject), 'wieder da: eine Mail „wieder gut“');

  // 2 Läufe
  db={...gut, laeufe_14h:0}; m=await lauf(); merk(m.length===1 && /kein Lauf/.test(m[0].subject), 'kein Lauf seit 14 Stunden: genau eine Mail');
  m=await lauf(); merk(m.length===0, 'bleibt so: keine zweite Mail');
  db=gut; m=await lauf(); merk(m.length===1 && /wieder/.test(m[0].subject), 'Rollen laufen wieder: eine Mail');
  db={...gut, laeufe_14h:0, pause:true}; m=await lauf(); merk(m.length===0, 'bei Pause kein Alarm');
  db=gut;

  // 3 Posts
  db={...gut, fehlgeschlagen:[{kampagne:'wichtel',kanal:'instagram',nr:17}]}; m=await lauf(); merk(m.length===1 && /Post fehlgeschlagen/.test(m[0].subject) && /Nr\. 17/.test(m[0].textContent), 'Post fehlgeschlagen: genau eine Mail');
  m=await lauf(); merk(m.length===0, 'derselbe Post: keine zweite Mail');
  db={...gut, fehlgeschlagen:[{kampagne:'wichtel',kanal:'instagram',nr:17},{kampagne:'wichtel',kanal:'instagram',nr:18}]}; m=await lauf(); merk(m.length===1 && /Nr\. 18/.test(m[0].textContent) && !/Nr\. 17/.test(m[0].textContent), 'neuer Post fehlgeschlagen: eine Mail nur für ihn');
  db=gut; m=await lauf(); merk(m.length===1 && /Kein fehlgeschlagener/.test(m[0].subject), 'alle Posts wieder gut: eine Mail');

  // 4 Deckel
  db={...gut, verbrauch_tag_mio:41}; m=await lauf(); merk(m.length===1 && /Tagesdeckel/.test(m[0].subject), 'über dem Tagesdeckel: genau eine Mail');
  m=await lauf(); merk(m.length===0, 'bleibt drüber: keine zweite Mail');
  db=gut; m=await lauf(); merk(m.length===1 && /unter dem Tagesdeckel/.test(m[0].subject), 'wieder darunter: eine Mail');
  db={...gut, verbrauch_tag_mio:41, deckel_aktiv:false}; m=await lauf(); merk(m.length===0, 'vor deckel_ab kein Alarm');
  db=gut;

  // Datenbank weg
  dbAus=true; m=await lauf(); merk(m.length===1 && /Datenbank nicht/.test(m[0].subject), 'Datenbank weg: eine Mail');
  m=await lauf(); merk(m.length===0, 'bleibt weg: keine zweite');
  dbAus=false; m=await lauf(); merk(m.length===1 && /wieder/.test(m[0].subject), 'Datenbank wieder da: eine Mail');

  // ohne Mail-Secrets: keine Mail, Zustand bleibt offen (nächste Stunde neuer Versuch)
  const ohne={...env, BREVO_API_KEY:''}; db={...gut, laeufe_14h:0};
  mails=[]; await M.pruefen(ohne,'haupt',{pauseMs:0}); merk(mails.length===0, 'ohne Brevo-Schlüssel: keine Mail, kein Absturz');
  m=await lauf(); merk(m.length===1, 'sobald der Schlüssel da ist: die Mail kommt nach');
  merk(mails[0] && mails[0].sender.email==='code@schatzweg.de' && mails[0].to[0].email==='felix@test', 'Absender wie die Feedback-Mails, Empfänger aus dem Secret');
  db=gut; await lauf();

  // Zeitplan
  const warten=[]; await M.default.scheduled({cron:'12 * * * *'}, env, {waitUntil:p=>warten.push(p)}); await Promise.all(warten);
  merk(warten.length===1, 'Zeitplan startet die Prüfung');
  console.log=stillL; console.error=stillE;
  erg.forEach(([c,t])=>ok(c,t));
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
