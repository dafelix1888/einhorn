// Version des Service Workers und Stand je Ticket (UNICORN-378): Kein PR fasst dafür dieselbe Zeile an wie ein anderer.
// 1. app/sw.js trägt den Platzhalter, cloudflare.yml setzt die Version vor dem Veröffentlichen und bricht ab, wenn das nicht klappt.
// 2. Der Schritt aus dem Ablauf läuft hier in einer Kopie: gleiche App = gleiche Version, geänderte App = neue Version, nur Tests geändert = gleiche.
// 3. Zwei Zweige, die je eine App-Datei ändern und je einen Stand schreiben, lassen sich nacheinander mergen.
const fs=require('fs'), os=require('os'), path=require('path'), {execFileSync}=require('child_process');
const W=path.join(__dirname,'..'), lies=n=>fs.readFileSync(path.join(W,n),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const sw=lies('app/sw.js'), yml=lies('.github/workflows/cloudflare.yml');
ok((sw.match(/schnitzeljagd-__APP__/g)||[]).length===1 && !/schnitzeljagd-v\d/.test(sw), 'app/sw.js: Platzhalter statt fester Version');
const schritt=(yml.match(/- name: Version des Service Workers setzen[\s\S]*?run: \|\n([\s\S]*?)\n {6}- name:/)||[])[1]||'';
ok(/rev-parse HEAD:app/.test(schritt) && /exit 1/.test(schritt), 'cloudflare.yml: setzt die Version und bricht ab, wenn sie fehlt');
ok(yml.indexOf('Version des Service Workers setzen')<yml.indexOf('- name: App veröffentlichen'), 'cloudflare.yml: vor dem Veröffentlichen');
ok(/k\.indexOf\('schnitzeljagd-'\)===0 && k!==CACHE/.test(sw), 'Alte Vorräte (auch „v367“) werden beim Wechsel gelöscht');
// Was der Service Worker bereithält, muss in die Version eingehen
const aussen=[...new Set([...sw.matchAll(/'\.\.\/([^']+)'/g)].map(m=>m[1]))], gedeckt=[...schritt.matchAll(/HEAD:([\w./-]+)/g)].map(m=>m[1]);
const ohne=aussen.filter(d=>!gedeckt.some(g=>d===g || d.startsWith(g+'/')));
ok(aussen.length>0 && !ohne.length, 'Alle Dateien außerhalb von app/ gehen in die Version ein'+(ohne.length?' – fehlt: '+ohne.join(', '):''));

const T=fs.mkdtempSync(path.join(os.tmpdir(),'sw-version-'));
try{
  const env=Object.assign({}, process.env, {GIT_AUTHOR_NAME:'t',GIT_AUTHOR_EMAIL:'t@t',GIT_COMMITTER_NAME:'t',GIT_COMMITTER_EMAIL:'t@t',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'});
  const g=(...a)=>execFileSync('git', a, {cwd:T, env, stdio:['ignore','pipe','pipe']}).toString().trim();
  const w=(n,t)=>{ fs.mkdirSync(path.dirname(path.join(T,n)),{recursive:true}); fs.writeFileSync(path.join(T,n),t); };
  g('init','-q','-b','main'); w('app/sw.js',sw); w('app/a.js','1\n'); w('app/b.js','1\n'); w('STATUS.md','Stand\n'); w('tests/x.cjs','1\n'); w('stimmen/pakete/p.json','{}'); w('funkel3d.js','1'); w('three.module.min.js','1');
  g('add','-A'); g('commit','-qm','start');
  const version=()=>{ execFileSync('bash',['-e','-c',schritt],{cwd:T,env,stdio:'pipe'}); const v=(fs.readFileSync(path.join(T,'app/sw.js'),'utf8').match(/var CACHE='([^']+)'/)||[])[1]; g('checkout','-q','--','app/sw.js'); return v; };
  const v1=version(); ok(/^schnitzeljagd-[0-9a-f]{10}$/.test(v1), 'Version gesetzt ('+v1+')'); ok(version()===v1, 'Gleiche App: gleiche Version');
  w('tests/x.cjs','2\n'); g('commit','-qam','nur Test'); ok(version()===v1, 'Nur ein Test geändert: gleiche Version, niemand lädt neu');
  g('branch','eins'); g('branch','zwei');
  g('checkout','-q','eins'); w('app/a.js','2\n'); w('docs/stand/T-1.md','eins\n'); g('add','-A'); g('commit','-qm','eins');
  g('checkout','-q','zwei'); w('app/b.js','2\n'); w('docs/stand/T-2.md','zwei\n'); g('add','-A'); g('commit','-qm','zwei');
  g('checkout','-q','main'); g('merge','-q','--squash','eins'); g('commit','-qm','eins'); const v2=version();
  let ging=true; try{ g('merge','-q','--squash','zwei'); g('commit','-qm','zwei'); }catch(e){ ging=false; }
  ok(ging, 'Zwei Zweige mit je einer App-Datei und je einem Stand: der zweite geht ohne Konflikt'); const v3=version();
  ok(new Set([v1,v2,v3]).size===3, 'Nach jedem Merge eine neue Version ('+[v1,v2,v3].map(v=>v.slice(14,20)).join(', ')+')');
} finally { fs.rmSync(T,{recursive:true,force:true}); }
ok(/docs\/stand\/<Ticket>\.md/.test(lies('CLAUDE.md')) && !/Version in `app\/sw\.js` direkt vor dem Push/.test(lies('CLAUDE.md')), 'CLAUDE.md nennt den neuen Weg');
console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
