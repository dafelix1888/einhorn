// GitHub-Actions-Minuten je Tag, Ablauf und Runner zählen (UNICORN-213, Grundlage für ADR-30).
// Jede Job-Dauer wird auf volle Minuten aufgerundet, so rechnet GitHub ab.
// Allgemein: Repo aus GITHUB_REPOSITORY (im Ablauf von selbst gesetzt) oder --repo besitzer/name.
//
//   node tools/actions-minuten.cjs                 → gestern (UTC)
//   node tools/actions-minuten.cjs --tage 30       → die letzten 30 vollen Tage
//   node tools/actions-minuten.cjs --von 2026-11-01 --bis 2026-11-24
//
// Ausgabe: CSV (repo,tag,ablauf,runner,jobs,minuten) auf stdout, Zusammenfassung auf stderr
// und in $GITHUB_STEP_SUMMARY. Sind SUPABASE_URL und SUPABASE_KEY gesetzt, kommen die Zeilen
// zusätzlich in die Tabelle betrieb.actions_minuten (gleicher Tag wird ersetzt).
// Tabelle (noch nicht angelegt, Stand 25.11.):
//   create table betrieb.actions_minuten (repo text, tag date, ablauf text, runner text, jobs int, minuten int,
//     gelesen timestamptz default now(), primary key (repo, tag, ablauf, runner)); RLS an, nur service_role.
// Braucht GITHUB_TOKEN (oder GH_TOKEN) mit Leserecht auf Actions.
const fs=require('fs');
const arg=n=>{ const i=process.argv.indexOf('--'+n); return i>0 ? process.argv[i+1] : null; };
const repo=arg('repo')||process.env.GITHUB_REPOSITORY;
const token=process.env.GITHUB_TOKEN||process.env.GH_TOKEN;
const cli=process.env.GH_CLI==='1';   // lokal über die gh-Kommandozeile statt Token
if(!repo || !token && !cli){ console.error('Repo (GITHUB_REPOSITORY oder --repo) und GITHUB_TOKEN nötig'); process.exit(2); }

const tag=d=>d.toISOString().slice(0,10);
const heute=new Date(tag(new Date())+'T00:00:00Z');
let von, bis;
if(arg('von')){ von=arg('von'); bis=arg('bis')||arg('von'); }
else { const n=+(arg('tage')||1); bis=tag(new Date(heute-864e5)); von=tag(new Date(heute-n*864e5)); }

async function gh(pfad){
  if(cli) return JSON.parse(require('child_process').execFileSync('gh',['api',pfad],{maxBuffer:64e6}).toString());
  for(let v=1;;v++){
    const r=await fetch('https://api.github.com/'+pfad, {headers:{authorization:'Bearer '+token, accept:'application/vnd.github+json', 'x-github-api-version':'2022-11-28'}});
    if(r.ok) return r.json();
    if(v>=3 || r.status<500 && r.status!==403 && r.status!==429) throw new Error('GitHub '+r.status+' '+pfad);
    await new Promise(z=>setTimeout(z, 5000*v));
  }
}

// Runner-Art: Größe aus dem Label (z. B. ubuntu-latest → linux-2, ubuntu-24.04-arm → linux-arm), sonst das erste Label.
function runner(job){
  const l=(job.labels||[]).map(x=>x.toLowerCase());
  if(l.includes('self-hosted')) return 'self-hosted';
  const s=l.join(' ');
  const os=/windows/.test(s)?'windows':/macos/.test(s)?'macos':'linux';
  const kerne=(s.match(/(\d+)-?(core|cores|kerne)/)||[])[1];
  if(/slim/.test(s)) return os+'-1';
  if(/arm/.test(s)) return os+'-arm'+(kerne?'-'+kerne:'');
  return os+'-'+(kerne||'2');
}

(async()=>{
  const zeilen=new Map();
  let laeufe=0;
  // Tag für Tag abfragen: GitHub liefert je Abfrage höchstens 1.000 Läufe
  for(let t=von; t<=bis; t=tag(new Date(Date.parse(t)+864e5))) for(let seite=1;;seite++){
    const r=await gh(`repos/${repo}/actions/runs?created=${t}&per_page=100&page=${seite}`);
    for(const run of r.workflow_runs){
      laeufe++;
      let js=[], p=1;
      for(;;){ const j=await gh(`repos/${repo}/actions/runs/${run.id}/attempts/${run.run_attempt||1}/jobs?per_page=100&page=${p}`); js=js.concat(j.jobs); if(js.length>=j.total_count || !j.jobs.length) break; p++; }
      // frühere Versuche desselben Laufs zählen auch
      for(let a=1;a<(run.run_attempt||1);a++){ const j=await gh(`repos/${repo}/actions/runs/${run.id}/attempts/${a}/jobs?per_page=100`); js=js.concat(j.jobs); }
      for(const job of js){
        if(!job.started_at || !job.completed_at) continue;
        const ms=new Date(job.completed_at)-new Date(job.started_at);
        if(ms<=0) continue;
        const k=[tag(new Date(job.started_at)), run.name||run.path, runner(job)].join('\t');
        const z=zeilen.get(k)||{jobs:0, minuten:0}; z.jobs++; z.minuten+=Math.ceil(ms/60000); zeilen.set(k,z);
      }
    }
    if(r.workflow_runs.length<100) break;
    if(seite>=10){ console.error('Achtung: mehr als 1.000 Läufe am '+t+', GitHub liefert nicht mehr.'); break; }
  }
  const liste=[...zeilen].map(([k,z])=>{ const [t,ab,ru]=k.split('\t'); return {repo, tag:t, ablauf:ab, runner:ru, jobs:z.jobs, minuten:z.minuten}; })
    .filter(z=>z.tag>=von && z.tag<=bis).sort((a,b)=>a.tag.localeCompare(b.tag)||b.minuten-a.minuten);
  const q=s=>/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
  console.log('repo,tag,ablauf,runner,jobs,minuten');
  for(const z of liste) console.log([z.repo,z.tag,q(z.ablauf),z.runner,z.jobs,z.minuten].join(','));

  // Zusammenfassung
  const summe=liste.reduce((s,z)=>s+z.minuten,0);
  const tage=Math.round((new Date(bis)-new Date(von))/864e5)+1;
  const jeAblauf={}; for(const z of liste) jeAblauf[z.ablauf]=(jeAblauf[z.ablauf]||0)+z.minuten;
  const monat=Math.round(summe/tage*30);
  const kosten=Math.max(0, monat-2000)*0.006;
  const text=[`## Actions-Minuten ${repo}, ${von} bis ${bis} (${tage} Tage, ${laeufe} Läufe)`, '',
    `Gesamt: ${summe} Minuten, hochgerechnet ${monat} pro Monat. Bei 2.000 freien Minuten und 0,006 $/Min.: ${kosten.toFixed(2)} $ im Monat.`, '',
    '| Ablauf | Minuten |', '|---|---|', ...Object.entries(jeAblauf).sort((a,b)=>b[1]-a[1]).map(([a,m])=>`| ${a} | ${m} |`)].join('\n');
  console.error(text);
  if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text+'\n');

  // Ablage in Supabase (wenn Schlüssel da)
  const U=process.env.SUPABASE_URL, K=process.env.SUPABASE_KEY;
  if(U && K){
    const h={apikey:K, authorization:'Bearer '+K, 'content-type':'application/json', 'content-profile':'betrieb', 'accept-profile':'betrieb'};
    const d=await fetch(`${U}/rest/v1/actions_minuten?repo=eq.${encodeURIComponent(repo)}&tag=gte.${von}&tag=lte.${bis}`, {method:'DELETE', headers:h});
    if(!d.ok) throw new Error('Supabase löschen '+d.status+' '+await d.text());
    if(liste.length){ const r=await fetch(`${U}/rest/v1/actions_minuten`, {method:'POST', headers:h, body:JSON.stringify(liste)}); if(!r.ok) throw new Error('Supabase schreiben '+r.status+' '+await r.text()); }
    console.error(`In betrieb.actions_minuten: ${liste.length} Zeilen`);
  } else console.error('Ohne SUPABASE_URL/SUPABASE_KEY: nur CSV und Zusammenfassung.');
})().catch(e=>{ console.error(e.message||e); process.exit(1); });
