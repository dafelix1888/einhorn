// Supabase wach halten per Zeitplan im Karten-Worker (UNICORN-301, ADR-11), ohne Netz:
// Zeitplan steht in karte.toml, Abfrage wie in der GitHub Action, Fehler landen im Log und in der Fehlertabelle.
const fs=require('fs'), path=require('path');
const W=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
(async()=>{
  const toml=fs.readFileSync(path.join(W,'worker/karte.toml'),'utf8');
  const konto=fs.readFileSync(path.join(W,'app/konto.js'),'utf8');
  const aus=(s,re)=>(re.exec(s)||[])[1]||'';
  const URL_=aus(konto,/SUPABASE_URL='([^']+)'/), KEY=aus(konto,/SUPABASE_KEY='([^']+)'/);
  const cron=aus(toml,/\[triggers\]\s*\ncrons\s*=\s*\["([^"]+)"\]/);
  ok(/^\d{1,2} \d{1,2} \* \* \*$/.test(cron), 'karte.toml: Zeitplan einmal am Tag ('+cron+')');
  ok(aus(toml,/SUPABASE_URL\s*=\s*"([^"]+)"/)===URL_ && URL_.length>0, 'karte.toml: gleiche Supabase-Adresse wie app/konto.js');
  ok(aus(toml,/SUPABASE_KEY\s*=\s*"([^"]+)"/)===KEY && /^sb_publishable_/.test(KEY), 'karte.toml: gleicher öffentlicher Schlüssel wie app/konto.js, kein geheimer');
  ok(!/service_role|sb_secret_|eyJ/.test(toml+fs.readFileSync(path.join(W,'worker/wach.js'),'utf8')), 'kein geheimer Schlüssel im Worker');
  const yml=fs.readFileSync(path.join(W,'.github/workflows/supabase-wach.yml'),'utf8');
  ok(/schedule:\s*\n\s*- cron:/.test(yml), 'GitHub Action „Supabase wach halten“ läuft weiter (zweiter Weg)');
  const stunde=(c)=>+c.split(' ')[1];
  ok(Math.abs(stunde(cron)-stunde(aus(yml,/cron:\s*'([^']+)'/)))>=6, 'Worker und Action fragen zu verschiedenen Tageszeiten');
  ok(/deploy --config worker\/karte\.toml/.test(fs.readFileSync(path.join(W,'.github/workflows/cloudflare.yml'),'utf8')), 'Veröffentlichung nimmt karte.toml mit');

  let aufrufe=[], antwort=()=>new Response('null',{status:200});
  globalThis.fetch=async (url, init)=>{ aufrufe.push({url:String(url), init}); return antwort(String(url), aufrufe.length); };
  const still=console.error, logs=[]; console.error=(...a)=>logs.push(a.join(' '));
  const { wachhalten }=await import(path.join(W,'worker','wach.js'));
  const w=(await import(path.join(W,'worker','karte.js'))).default;
  const env={SUPABASE_URL:'https://db.test', SUPABASE_KEY:'sb_publishable_test'};

  // Zeitplan ruft die Abfrage auf
  const warten=[]; await w.scheduled({cron}, env, {waitUntil:p=>warten.push(p)}); const erg=await Promise.all(warten);
  ok(typeof w.fetch==='function' && warten.length===1 && erg[0].ok===true, 'Zeitplan (scheduled) startet die Wach-Abfrage, die Karte bleibt');
  const a=aufrufe[0];
  ok(aufrufe.length===1 && a.url==='https://db.test/rest/v1/rpc/link_lesen' && a.init.method==='POST' && a.init.headers.apikey==='sb_publishable_test'
    && JSON.parse(a.init.body).t==='wachhalten0000000000000000', 'eine kleine Lese-Abfrage (link_lesen mit einem Schlüssel, den es nicht gibt)');

  // erst beim dritten Versuch da
  aufrufe=[]; antwort=(u,n)=>n<3 ? new Response('x',{status:503}) : new Response('null',{status:200});
  let r=await wachhalten(env,{pauseMs:0});
  ok(r.ok && r.versuch===3 && aufrufe.length===3 && !logs.length, 'antwortet Supabase erst später: bis zu drei Versuche, kein Fehler');

  // pausiert: Log und Meldung in die Fehlertabelle
  aufrufe=[]; antwort=(u)=>/fehler_melden/.test(u) ? new Response('true',{status:200}) : new Response('{"message":"paused"}',{status:540});
  r=await wachhalten(env,{pauseMs:0});
  const m=aufrufe[3] && JSON.parse(aufrufe[3].init.body);
  ok(!r.ok && aufrufe.length===4 && /fehler_melden$/.test(aufrufe[3].url) && m.seite==='/wach-abfrage' && /HTTP 540/.test(m.meldung) && m.zeile===0, 'antwortet Supabase nicht: Meldung in die Fehlertabelle');
  ok(logs.length===1 && /Wach-Abfrage/.test(logs[0]), 'und eine Zeile im Worker-Log');

  // Netz ganz weg: kein Absturz
  aufrufe=[]; logs.length=0; antwort=()=>{ throw new Error('weg'); };
  r=await wachhalten(env,{pauseMs:0});
  ok(!r.ok && r.grund==='weg' && logs.length===1, 'Netz weg: bricht nicht ab, steht im Log');

  // kein Server eingetragen
  aufrufe=[]; r=await wachhalten({});
  ok(r.ok && r.leer && aufrufe.length===0, 'ohne eingetragenen Server passiert nichts');
  console.error=still;
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
