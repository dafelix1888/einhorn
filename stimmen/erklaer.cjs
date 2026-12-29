// Erklärvideos „So geht es jetzt weiter“ bauen (UNICORN-516): je Schatzsuche eins für den Schnellstart und eins für die ganze Party, im Schnitt der Trailer.
// Aufruf im Repo-Wurzelordner, kostet nichts: node stimmen/erklaer.cjs schnell/ritter party/ritter      ohne Namen: alle mit Drehbuch
//   node stimmen/erklaer.cjs schnell/ritter --probe <ordner> 0.5      nur Bilder ansehen, eines alle 0,5 Sekunden
// Braucht dasselbe wie stimmen/trailer.cjs und nutzt denselben Baukasten (stimmen/trailer-bau). Szenen: trailer-bau/szenen-erklaer.js.
// Schreibt app/themen/<thema>/erklaer-<weg>.mp4 (720 × 1280), .json (Sätze, Szenen, Prüfwerte) und .jpg (Vorschaubild).
'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), os=require('os'), {execFileSync, spawn}=require('child_process');
const W=p=>path.join(__dirname,'..',p);
const {chromium}=(()=>{ try{ return require(W('tests/node_modules/playwright')); }catch(e){ return require('playwright'); } })();
const {WEGE, buch, daten, zeiten, teile}=require('./erklaer-daten.cjs'), {aufnehmen}=require('./trailer-bau/aufnahme.cjs');
const FPS=30, SEITEN=Math.max(1, Math.min(4, os.cpus().length)), GRENZEN={laengsterStillstand:1.2, blitzeJeSekunde:3, spitzeDb:-1, mb:6};

const arg=process.argv.slice(2), pi=arg.indexOf('--probe'), PROBE=pi<0 ? null : {ordner:path.resolve(arg[pi+1]), abstand:+arg[pi+2]||0.5}, namen=pi<0 ? arg : arg.slice(0,pi); namen.forEach(teile);
const ALLE=namen.length ? namen : WEGE.flatMap(w=>fs.existsSync(W('stimmen/erklaer/'+w)) ? fs.readdirSync(W('stimmen/erklaer/'+w)).filter(x=>/\.json$/.test(x)).map(x=>w+'/'+x.replace('.json','')) : []);
const ff=a=>execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y'].concat(a), {stdio:'inherit'}), ton=(...a)=>execFileSync('python3', [W('stimmen/trailer-bau/ton.py')].concat(a), {maxBuffer:1e7}).toString();
const TYP={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
async function server(ordner){ const s=http.createServer((q,r)=>{ const u=decodeURIComponent(q.url.split('?')[0]), auf=u.startsWith('/aufnahme/'), wurzel=auf ? ordner+'/' : W(''), f=path.join(wurzel, auf ? u.slice(10) : u);
    if(!f.startsWith(wurzel)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type':TYP[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  await new Promise(r=>s.listen(0, r)); return {url:'http://localhost:'+s.address().port, zu:()=>s.close()}; }
async function buehne(b, url, thema){ const p=await b.newPage({viewport:{width:720, height:1280}}); p.on('pageerror', e=>{ throw e; }); await p.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await p.goto(url+'/stimmen/trailer-bau/buehne.html?art=erklaer&thema='+thema); await p.waitForFunction(()=>window.bereit||window.fehler, null, {timeout:60000}); const fehler=await p.evaluate(()=>window.fehler); if(fehler) throw new Error('Bühne '+thema+': '+fehler); return p; }

async function bauen(b, name){
  const {weg, thema}=teile(name), t0=Date.now(), TMP=fs.mkdtempSync(path.join(os.tmpdir(),'erklaer-'+weg+'-'+thema+'-')), O=n=>path.join(TMP,n), S=await server(TMP), d=daten(name), zeit=zeiten(name);
  try{
    fs.writeFileSync(O('zeit.json'), JSON.stringify(zeit)); const stimme=new Promise((ok,nein)=>spawn('python3', [W('stimmen/trailer-bau/ton.py'),'stimme',name,TMP], {stdio:'inherit'}).on('close', c=>c ? nein(new Error('ton.py stimme '+name)) : ok()));
    const [masse]=await Promise.all([aufnehmen(b, S.url, thema, TMP, weg), stimme]);
    fs.writeFileSync(O('film.json'), JSON.stringify(Object.assign({daten:d, zeit:JSON.parse(fs.readFileSync(O('zeit.json'),'utf8')), buehne:buch(name).buehne}, masse)));
    const p=await buehne(b, S.url, thema), {marken, szenen}=await p.evaluate(()=>({marken:window.MARKEN, szenen:window.SZENEN})); fs.writeFileSync(O('marken.json'), JSON.stringify(marken));
    const foto=async (t, datei, quality=86)=>{ await p.evaluate(t=>window.seek(t), t); await p.screenshot({path:datei, type:'jpeg', quality}); };
    if(PROBE){ const z=path.join(PROBE.ordner, weg+'-'+thema); fs.rmSync(z, {recursive:true, force:true}); fs.mkdirSync(z, {recursive:true}); let n=0; for(let t=0.1;t<zeit.gesamt;t+=PROBE.abstand) await foto(t, path.join(z, String(n++).padStart(3,'0')+'_'+t.toFixed(2)+'.jpg')); console.log(name+': '+n+' Bilder in '+z+', '+Math.round((Date.now()-t0)/1000)+' s'); return; }
    const N=Math.round(zeit.gesamt*FPS), grenze=i=>Math.round(N*i/SEITEN);
    await Promise.all(Array.from({length:SEITEN}, async (_,k)=>{ const q=k ? await buehne(b, S.url, thema) : p, cdp=await q.context().newCDPSession(q);
      const x=spawn('ffmpeg', ['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','12','-preset','ultrafast','-pix_fmt','yuv420p',O('stueck'+k+'.mp4')], {stdio:['pipe','inherit','inherit']}), fertig=new Promise((ok,nein)=>x.on('close', c=>c ? nein(new Error('ffmpeg, Stück '+k)) : ok()));
      for(let i=grenze(k);i<grenze(k+1);i++){ await q.evaluate(t=>window.seek(t), i/FPS+0.0005); const {data}=await cdp.send('Page.captureScreenshot', {format:'jpeg', quality:95, optimizeForSpeed:true}); if(!x.stdin.write(Buffer.from(data,'base64'))) await new Promise(r=>x.stdin.once('drain', r)); }
      x.stdin.end(); await fertig; if(k) await q.close(); }));
    ton('mix', name, TMP); fs.writeFileSync(O('liste.txt'), Array.from({length:SEITEN}, (_,k)=>"file '"+O('stueck'+k+'.mp4')+"'").join('\n'));
    ff(['-f','concat','-safe','0','-i',O('liste.txt'),'-i',O('ton.wav'),'-map','0:v','-map','1:a','-t',(N/FPS).toFixed(3),'-c:v','libx264','-preset','slow','-crf','29','-profile:v','high','-pix_fmt','yuv420p','-x264-params','keyint=60:aq-mode=3','-movflags','+faststart','-c:a','aac','-b:a','160k','-ac','2',O('film.mp4')]);
    const pruefung=JSON.parse(ton('pruefen', O('film.mp4'))), kb=Math.round(fs.statSync(O('film.mp4')).size/1024), zuViel=['laengsterStillstand','blitzeJeSekunde','spitzeDb'].filter(k=>pruefung[k]>GRENZEN[k]).concat(kb>GRENZEN.mb*1024 ? ['mb'] : []);
    if(zuViel.length){ const w=path.join(os.tmpdir(),'erklaer-'+weg+'-'+thema+'-abgelehnt.mp4'); fs.copyFileSync(O('film.mp4'), w); throw new Error(name+' nicht übernommen, Grenze überschritten bei '+zuViel.join(', ')+': '+JSON.stringify(Object.assign({kb}, pruefung))+' ('+w+')'); }
    await foto(zeit.phrasen[0].start+zeit.phrasen[0].laenge-0.1, O('bild.jpg'), 74); const ZIEL=W('app/themen/'+thema+'/erklaer-'+weg);
    fs.copyFileSync(O('film.mp4'), ZIEL+'.mp4'); fs.copyFileSync(O('bild.jpg'), ZIEL+'.jpg'); fs.writeFileSync(ZIEL+'.json', JSON.stringify({hinweis:'Beim Bau geschrieben von stimmen/erklaer.cjs (UNICORN-516). Nicht von Hand ändern, neu bauen.', weg, thema, sekunden:+(N/FPS).toFixed(2), kb, pruefung, szenen, saetze:d.saetze.map(s=>s.text)}, null, 1)+'\n');
    console.log('Erklärvideo '+name+': '+(N/FPS).toFixed(2)+' s, '+(kb/1024).toFixed(1)+' MB, '+JSON.stringify(pruefung)+', gebaut in '+Math.round((Date.now()-t0)/1000)+' s');
  } finally { S.zu(); fs.rmSync(TMP, {recursive:true, force:true}); }
}
(async()=>{ const b=await chromium.launch(); try{ for(const n of ALLE) await bauen(b, n); } finally { await b.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
