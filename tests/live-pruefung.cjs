// Live-Prüfung nach jeder Veröffentlichung (UNICORN-132, Vorschlag COO-4).
// Prüft auf schatzweg.de: Hauptseiten antworten, Weiterleitungen enden auf der richtigen Seite,
// Vorschaubilder (og:image) sind abrufbar. Was geprüft wird, kommt aus dem Repo (sitemap.xml, app/*.html,
// _redirects, og:image in den Seiten), neue Seiten sind also von selbst dabei.
//
// Aufruf:  node tests/live-pruefung.cjs                → prüft https://schatzweg.de
//          BASIS=https://… node tests/live-pruefung.cjs → andere Adresse
//          node tests/live-pruefung.cjs --liste         → zeigt nur, was geprüft würde (ohne Netz)
// Mit MELDEN=1 geht jeder Fehler anonym an die Supabase-Funktion fehler_melden (wie Fehler aus der App).
// Daraus legt die nächste Sitzung einen Incident in PBIM an (CLAUDE.md, Abschnitt PBIM).
// Ergebnis: Zeilen „ok“/„FEHLER“, Exit-Code 1 bei Fehlern; mit GITHUB_STEP_SUMMARY auch als Zusammenfassung.
'use strict';
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const BASIS=(process.env.BASIS||'https://schatzweg.de').replace(/\/$/,'');
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');

// Cloudflare liefert mit html_handling „auto-trailing-slash“ /a/b.html als /a/b und /a/index.html als /a/ aus.
function pfadNorm(p){
  p=String(p).replace(/[?#].*$/,'');
  p=p.replace(/\/index(\.html)?$/,'/').replace(/\.html$/,'');
  return p.length>1 ? p.replace(/\/$/,'') : p;
}

function pruefliste(){
  // 1. Seiten: Start, alles aus der Sitemap, alle App-Seiten
  const seiten=new Set(['/']);
  for(const m of lies('sitemap.xml').matchAll(/<loc>https:\/\/schatzweg\.de(\/[^<]*)<\/loc>/g)) seiten.add(m[1]);
  for(const n of fs.readdirSync(path.join(R,'app')).filter(n=>n.endsWith('.html')).sort()) seiten.add('/app/'+n);
  // 2. Weiterleitungen aus _redirects: „von  nach  [code]“
  const weiter=[];
  for(const z of lies('_redirects').split('\n')){
    const t=z.trim(); if(!t || t.startsWith('#')) continue;
    const [von,nach]=t.split(/\s+/); if(von && nach && !von.includes('*') && !von.includes(':')) weiter.push({von,nach});
  }
  // 3. Vorschaubilder: jedes og:image auf schatzweg.de aus den Seiten oben
  const bilder=new Map();
  for(const s of seiten){
    const datei=s.endsWith('/') ? s+'index.html' : s;
    let html=''; try{ html=lies(datei.slice(1)); }catch(e){ continue; }
    for(const m of html.matchAll(/property="og:image" content="https:\/\/schatzweg\.de(\/[^"]+)"/g)){
      if(!bilder.has(m[1])) bilder.set(m[1], s);
    }
  }
  return {seiten:[...seiten], weiter, bilder:[...bilder].map(([bild,seite])=>({bild,seite}))};
}

async function holen(url, mitText){
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(), 20000);
  try{
    const r=await fetch(url, {redirect:'follow', signal:ctl.signal, headers:{'User-Agent':'schatzweg-live-pruefung'}});
    const text=mitText ? await r.text() : (await r.arrayBuffer(), '');
    return {status:r.status, url:r.url, typ:r.headers.get('content-type')||'', text};
  }catch(e){ return {status:0, url:'', typ:'', text:'', fehler:e.name==='AbortError'?'Zeitüberschreitung':e.message}; }
  finally{ clearTimeout(t); }
}

async function melden(meldung){
  if(process.env.MELDEN!=='1') return;
  const URL='https://fsqnzmwuojngopffcxso.supabase.co', KEY='sb_publishable_mD1QtSgNGkljx0XrBMfvgQ_tL0vOGku'; // öffentlich, wie app/fehler.js
  try{
    await fetch(URL+'/rest/v1/rpc/fehler_melden', {method:'POST', headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({seite:'/live-pruefung', meldung:('Live-Prüfung: '+meldung).slice(0,500), quelle:'tests/live-pruefung.cjs', zeile:0,
        stapel:'', version:(process.env.GITHUB_SHA||'').slice(0,7), geraet:'GitHub Actions'})});
  }catch(e){ console.log('Melden nicht möglich: '+e.message); }
}

async function main(){
  const L=pruefliste();
  if(process.argv.includes('--liste')){ console.log(JSON.stringify(L,null,2)); return; }
  const zeilen=[], fehler=[];
  const ok=(c,t)=>{ zeilen.push((c?'ok   ':'FEHLER ')+t); if(!c) fehler.push(t); };
  // nicht alles auf einmal: je 6 Abrufe gleichzeitig
  async function jeweils(liste, f){ for(let i=0;i<liste.length;i+=6) await Promise.all(liste.slice(i,i+6).map(f)); }

  await jeweils(L.seiten, async s=>{
    const r=await holen(BASIS+s, true);
    ok(r.status===200 && /<html/i.test(r.text), 'Seite '+s+' → '+(r.fehler||r.status));
  });
  await jeweils(L.weiter, async w=>{
    const r=await holen(BASIS+w.von, false);
    const ziel=r.url ? pfadNorm(new URL(r.url).pathname) : '';
    ok(r.status===200 && ziel===pfadNorm(w.nach), 'Weiterleitung '+w.von+' → '+(r.fehler||ziel+' ('+r.status+')')+', erwartet '+w.nach);
  });
  await jeweils(L.bilder, async b=>{
    const r=await holen(BASIS+b.bild, false);
    ok(r.status===200 && /^image\//.test(r.typ), 'Vorschaubild '+b.bild+' (aus '+b.seite+') → '+(r.fehler||r.status+' '+r.typ));
  });

  zeilen.sort((a,b)=>(a.startsWith('ok')?1:0)-(b.startsWith('ok')?1:0));
  console.log(zeilen.join('\n'));
  const kurz='Live-Prüfung '+BASIS+': '+L.seiten.length+' Seiten, '+L.weiter.length+' Weiterleitungen, '+L.bilder.length+' Vorschaubilder, '+(fehler.length?fehler.length+' Fehler':'alles ok');
  console.log('\n'+kurz);
  if(process.env.GITHUB_STEP_SUMMARY){
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### '+kurz+'\n'+(fehler.length ? fehler.map(f=>'- '+f).join('\n')+'\n' : ''));
  }
  // eine Meldung je Fehler (höchstens 5), damit gleiche Fehler in „fehler“ zusammenlaufen
  for(const f of fehler.slice(0,5)) await melden(f.replace(/ → .*$/,''));
  process.exit(fehler.length?1:0);
}

if(require.main===module) main();
module.exports={pruefliste, pfadNorm};
