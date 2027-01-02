// Schnell-Test vor dem Push (UNICORN-574, COO-85): die betroffenen Tests, kürzeste zuerst, höchstens 2 Minuten.
//
// Warum: 13 % der Testläufe am Pull Request waren rot, jeder kostete rund 12 Minuten. In 17 von 20 dieser Läufe war ein
// Test rot, der höchstens 15 Sekunden dauert. Den findet man auch vor dem Push.
//
// Auswahl wie am Pull Request (auswahl.cjs), verglichen mit origin/main, auch Ungesichertes und neue Dateien. Zuerst die
// selbst geänderten Tests, dann nach Dauer (dauer.json). Was nicht in die Zeit passt, steht am Ende da und läuft wie
// bisher am Pull Request. Rot wird einmal allein wiederholt: Unter Last kippen Tests mit festen Wartezeiten (KM-50).
//
// Aufruf: node tests/schnell.cjs            (Server startet selbst, die Zeile am Ende zählt, Ausgang 1 = rot)
//         SEKUNDEN=60 node tests/schnell.cjs
//         node tests/schnell.cjs --plan     (nur zeigen, was laufen würde)
const { execFileSync, spawn }=require('child_process'), fs=require('fs'), http=require('http'), os=require('os'), path=require('path');
const { auswaehlen }=require('./auswahl.cjs');
const WURZEL=path.join(__dirname,'..');

// Verteilt auf Bahnen, solange die Zeit reicht. zuerst: diese Tests kommen vor allen anderen dran.
function planen(tests, dauer, { sekunden=120, bahnen=3, zuerst=[] }={}){
  const sek=t=>dauer[t]??15, vorn=t=>zuerst.includes(t)?0:1;
  const voll=Array(bahnen).fill(0), dabei=[], rest=[];
  for(const t of [...tests].sort((a,b)=>vorn(a)-vorn(b) || sek(a)-sek(b) || a.localeCompare(b))){
    const k=voll.indexOf(Math.min(...voll));
    if(voll[k]+sek(t)<=sekunden){ voll[k]+=sek(t); dabei.push(t); } else rest.push(t);
  }
  return { dabei, rest, geschaetzt:Math.max(0,...voll) };
}

// Dateien, die dieser Stand gegenüber main ändert, mit Ungesichertem und Neuem.
function geaendert(git=(...a)=>execFileSync('git',a,{cwd:WURZEL,encoding:'utf8',stdio:['ignore','pipe','ignore'],maxBuffer:64*1024*1024})){
  let basis='origin/main';
  try{ git('rev-parse','--verify','-q',basis); }catch(e){ basis='main'; }
  const namen=new Set([...git('diff','--name-only','--no-renames','--merge-base',basis).split('\n'), ...git('ls-files','--others','--exclude-standard').split('\n')].filter(Boolean));
  return [...namen].map(filename=>filename==='app/sw.js' ? { filename, patch:git('diff','--merge-base',basis,'--',filename) } : { filename });
}

const laeuft=port=>new Promise(r=>{ const q=http.get({host:'127.0.0.1',port,path:'/tests/schnell.cjs',timeout:1000},a=>{ a.resume(); r(a.statusCode===200); }); q.on('error',()=>r(false)); q.on('timeout',()=>{ q.destroy(); r(false); }); });
async function server(){
  if(await laeuft(8765)) return null;
  const p=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{cwd:WURZEL,stdio:'ignore'});
  for(let i=0;i<40;i++){ if(await laeuft(8765)) return p; await new Promise(r=>setTimeout(r,100)); }
  p.kill(); throw new Error('Der Server auf 8765 startet nicht. Läuft dort etwas anderes?');
}

function einer(t, ms){
  return new Promise(fertig=>{
    let aus=''; const p=spawn(process.execPath,[path.join(__dirname,t)],{cwd:WURZEL,detached:true});
    let zeit=false; const uhr=setTimeout(()=>{ zeit=true; try{ process.kill(-p.pid,'SIGKILL'); }catch(e){} }, ms);
    for(const s of [p.stdout,p.stderr]) s.on('data',d=>{ aus=(aus+d).slice(-20000); });
    p.on('close',code=>{ clearTimeout(uhr); fertig({ t, rot:code!==0 && !zeit, zeit, aus }); });
  });
}

async function laufen(dabei, { sekunden, bahnen }){
  const start=Date.now(), rest=()=>sekunden*1000-(Date.now()-start), warte=[...dabei], erg=[], offen=[];
  await Promise.all(Array.from({length:bahnen},async()=>{
    while(warte.length){
      const t=warte.shift();
      if(rest()<=0){ offen.push(t); continue; }
      const e=await einer(t, Math.max(rest(),0)+15000);
      if(e.zeit) offen.push(t); else erg.push(e);
      console.log((e.zeit?'…    ':e.rot?'ROT  ':'ok   ')+t);
    }
  }));
  const rot=[];
  for(const e of erg.filter(x=>x.rot)){          // einmal allein, ohne Last
    const n=await einer(e.t, 60000);
    if(n.rot || n.zeit) rot.push(n.zeit?e:n); else console.log('ok   '+e.t+' (allein grün, vorher unter Last rot)');
  }
  return { rot, offen, gruen:erg.length-rot.length, dauer:Math.round((Date.now()-start)/1000) };
}

module.exports={ planen, geaendert, laufen };

if(require.main===module) (async()=>{
  const sekunden=Number(process.env.SEKUNDEN)||120, bahnen=Math.max(1,Math.min(3,os.cpus().length-1));
  let dauer={}; try{ dauer=JSON.parse(fs.readFileSync(path.join(__dirname,'dauer.json'),'utf8')); }catch(e){}
  const dateien=geaendert();
  if(!dateien.length){ console.log('Schnell-Test: nichts geändert gegenüber main'); return; }
  const a=auswaehlen(dateien), eigene=dateien.map(d=>path.basename(d.filename)).filter(n=>a.tests.includes(n));
  const p=planen(a.tests, dauer, { sekunden, bahnen, zuerst:eigene });
  console.log(dateien.length+' geänderte Dateien, '+a.tests.length+' betroffene Tests, '+p.dabei.length+' davon jetzt (etwa '+p.geschaetzt+' s)\n');
  let r={ rot:[], offen:[], gruen:0, dauer:0 };
  if(process.argv.includes('--plan')) console.log(p.dabei.join('\n'));
  else{
    const s=await server();
    try{ r=await laufen(p.dabei, { sekunden, bahnen }); } finally{ if(s) s.kill(); }
    for(const e of r.rot) console.log('\n=== '+e.t+'\n'+e.aus.split('\n').slice(-25).join('\n'));
  }
  const spaeter=[...p.rest, ...r.offen];
  if(spaeter.length) console.log('\nNicht dabei, laufen am Pull Request: '+spaeter.length+' ('+spaeter.slice(0,8).map(t=>t.replace('.test.cjs','')).join(', ')+(spaeter.length>8?', …':'')+')');
  if(process.argv.includes('--plan')) return;
  console.log('Schnell-Test: '+(r.rot.length?'ROT ('+r.rot.map(e=>e.t).join(', ')+')':'GRÜN')+' · '+r.gruen+' grün · '+r.dauer+' s');
  process.exitCode=r.rot.length?1:0;
})().catch(e=>{ console.error('Schnell-Test: nicht gelaufen: '+e.message); process.exitCode=2; });
