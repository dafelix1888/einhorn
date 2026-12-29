// Trailer je Schatzsuche bauen (HPM-2 A10), Fassung 4: rund 30 Sekunden, animiert, mit Musik und Geräuschen
// (UNICORN-507, Felix 28.12.2026: „catchier, etwas schneller, mehr salesy … die sind aktuell etwas schläfrig“).
// Aufruf im Repo-Wurzelordner, kostet nichts: node stimmen/trailer.cjs piraten      ohne Namen: alle mit Drehbuch
//   node stimmen/trailer.cjs piraten --probe <ordner> 0.5      nur Bilder ansehen, eines alle 0,5 Sekunden
// Braucht Playwright, ffmpeg und python3 mit numpy. Rund eine Minute je Schatzsuche.
//   node stimmen/trailer.cjs start      Start-Trailer der ganzen Plattform (UNICORN-522): Szenen in szenen-start.js, Drehbuch in stimmen/trailer/start, schreibt start/trailer.mp4, .json, .jpg und trailer-klein.jpg
// Schreibt app/themen/<thema>/trailer-3a.mp4 (720 × 1280, der Name bleibt, er steht im Katalog), trailer-3a.json (Tafeln, Szenen, Prüfwerte) und trailer.jpg.
// Drehbuch: stimmen/trailer/fassung4/<thema>.json (Sätze, Aufnahmen, Schnitt auf den Takt, Bühne). Texte und Zahlen: stimmen/trailer-daten.cjs.
// Ablauf:
//  1. trailer-bau/aufnahme.cjs nimmt Planer, Spiel und Karten aus der echten App auf, in einer erfundenen Stadt.
//  2. trailer-bau/ton.py schneidet die Stimme auf den Takt der Musik.
//  3. trailer-bau/buehne.html zeichnet jedes Bild zur Zeit t (30 je Sekunde) und meldet, wann welches Geräusch kommt.
//  4. ton.py mischt Stimme, Musik und Geräusche; ffmpeg setzt alles zusammen; ton.py misst nach (Stillstand, Blitze, Lautheit).
// Ändert sich der Steckbrief, ein Weg oder das Aussehen der App, einfach neu bauen; tests/trailer.test.cjs merkt geänderte Zahlen.
// Die ruhige Fassung B mit Druckmappe baut stimmen/trailer-b.cjs.
'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), os=require('os'), {execFileSync, spawn}=require('child_process');
const W=p=>path.join(__dirname,'..',p);
const {chromium}=(()=>{ try{ return require(W('tests/node_modules/playwright')); }catch(e){ return require('playwright'); } })();
const {START, WELTEN, buchStart, datenStart, zeitenStart, daten4, buch4, zeiten4}=require('./trailer-daten.cjs'), {aufnehmen}=require('./trailer-bau/aufnahme.cjs');
const FPS=30, SEITEN=Math.max(1, Math.min(4, os.cpus().length));
const GRENZEN={laengsterStillstand:1.2, blitzeJeSekunde:3, spitzeDb:-1, mb:6};   // Blitze: höchstens drei je Sekunde (WCAG 2.3.1)

const arg=process.argv.slice(2), pi=arg.indexOf('--probe'), PROBE=pi<0 ? null : {ordner:path.resolve(arg[pi+1]), abstand:+arg[pi+2]||0.5}, namen=pi<0 ? arg : arg.slice(0,pi);
if(namen.some(x=>!/^[a-z0-9-]+$/.test(x))) throw new Error('Aufruf: node stimmen/trailer.cjs einhorn');
const THEMEN=namen.length ? namen : fs.readdirSync(W('stimmen/trailer/fassung4')).filter(x=>/\.json$/.test(x)).map(x=>x.replace('.json','')).concat(START);

const ff=a=>execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y'].concat(a), {stdio:'inherit'}), ton=(...a)=>execFileSync('python3', [W('stimmen/trailer-bau/ton.py')].concat(a), {maxBuffer:1e7}).toString();
const TYP={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
// Kleiner Server für App und Bühne (Repo-Wurzel); /aufnahme/ zeigt auf den Arbeitsordner dieser Schatzsuche
async function server(ordner){ const s=http.createServer((q,r)=>{ const u=decodeURIComponent(q.url.split('?')[0]), auf=u.startsWith('/aufnahme/'), wurzel=auf ? ordner+'/' : W(''), f=path.join(wurzel, auf ? u.slice(10) : u);
    if(!f.startsWith(wurzel)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type':TYP[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  await new Promise(r=>s.listen(0, r)); return {url:'http://localhost:'+s.address().port, zu:()=>s.close()}; }

async function buehne(b, url, thema){ const p=await b.newPage({viewport:{width:720, height:1280}}); p.on('pageerror', e=>{ throw e; }); await p.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await p.goto(url+'/stimmen/trailer-bau/buehne.html?'+(thema===START ? 'art=start&thema=plattform' : 'thema='+thema)); await p.waitForFunction(()=>window.bereit||window.fehler, null, {timeout:60000}); const fehler=await p.evaluate(()=>window.fehler); if(fehler) throw new Error('Bühne '+thema+': '+fehler); return p; }

// Aufnahmen aus der App: beim Start-Trailer aus allen vier Schatzsuchen, je ein Unterordner, zwei zugleich
async function aufnahmen(b, url, thema, TMP){ if(thema!==START) return aufnehmen(b, url, thema, TMP);
  const welten={}; for(let i=0;i<WELTEN.length;i+=2) await Promise.all(WELTEN.slice(i,i+2).map(async id=>{ const d=path.join(TMP,id); fs.mkdirSync(d); welten[id]=await aufnehmen(b, url, id, d); })); return {welten}; }

async function bauen(b, thema){
  const t0=Date.now(), TMP=fs.mkdtempSync(path.join(os.tmpdir(),'trailer-'+thema+'-')), O=n=>path.join(TMP,n), S=await server(TMP), ganz=thema===START, daten=ganz ? datenStart() : daten4(thema), zeit=ganz ? zeitenStart() : zeiten4(thema);
  try{
    // 1. und 2. gleichzeitig: Aufnahmen aus der App, Stimme auf dem Takt
    fs.writeFileSync(O('zeit.json'), JSON.stringify(zeit)); const stimme=new Promise((ok,nein)=>spawn('python3', [W('stimmen/trailer-bau/ton.py'),'stimme',thema,TMP], {stdio:'inherit'}).on('close', c=>c ? nein(new Error('ton.py stimme '+thema)) : ok()));
    const [masse]=await Promise.all([aufnahmen(b, S.url, thema, TMP), stimme]);
    fs.writeFileSync(O('film.json'), JSON.stringify(Object.assign({daten, zeit:JSON.parse(fs.readFileSync(O('zeit.json'),'utf8')), buehne:ganz ? Object.fromEntries(WELTEN.map(id=>[id, buch4(id).buehne])) : buch4(thema).buehne}, masse)));
    const p=await buehne(b, S.url, thema), {marken, szenen}=await p.evaluate(()=>({marken:window.MARKEN, szenen:window.SZENEN}));
    fs.writeFileSync(O('marken.json'), JSON.stringify(marken));
    const foto=async (t, datei, quality=86)=>{ await p.evaluate(t=>window.seek(t), t); await p.screenshot({path:datei, type:'jpeg', quality}); };
    if(PROBE){ const d=path.join(PROBE.ordner, thema); fs.rmSync(d, {recursive:true, force:true}); fs.mkdirSync(d, {recursive:true}); let n=0; for(let t=0.1;t<zeit.gesamt;t+=PROBE.abstand) await foto(t, path.join(d, String(n++).padStart(3,'0')+'_'+t.toFixed(2)+'.jpg'));
      ['zeit.json','marken.json'].forEach(x=>fs.copyFileSync(O(x), path.join(d, x))); console.log(thema+': '+n+' Bilder, Zeiten und Geräusch-Liste in '+d); fs.rmSync(TMP, {recursive:true, force:true}); return; }

    // 3. Bilder rechnen: mehrere Seiten zugleich, jede ein Stück
    const N=Math.round(zeit.gesamt*FPS), grenze=i=>Math.round(N*i/SEITEN);
    await Promise.all(Array.from({length:SEITEN}, async (_,k)=>{ const q=k ? await buehne(b, S.url, thema) : p, cdp=await q.context().newCDPSession(q);
      const x=spawn('ffmpeg', ['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','12','-preset','ultrafast','-pix_fmt','yuv420p',O('stueck'+k+'.mp4')], {stdio:['pipe','inherit','inherit']}), fertig=new Promise((ok,nein)=>x.on('close', c=>c ? nein(new Error('ffmpeg, Stück '+k)) : ok()));
      for(let i=grenze(k);i<grenze(k+1);i++){ await q.evaluate(t=>window.seek(t), i/FPS+0.0005); const {data}=await cdp.send('Page.captureScreenshot', {format:'jpeg', quality:95, optimizeForSpeed:true}); if(!x.stdin.write(Buffer.from(data,'base64'))) await new Promise(r=>x.stdin.once('drain', r)); }
      x.stdin.end(); await fertig; if(k) await q.close(); }));

    // 4. Ton mischen, zusammensetzen, nachmessen. Erst wenn alles passt, landet es in der App.
    ton('mix', thema, TMP); fs.writeFileSync(O('liste.txt'), Array.from({length:SEITEN}, (_,k)=>"file '"+O('stueck'+k+'.mp4')+"'").join('\n'));
    ff(['-f','concat','-safe','0','-i',O('liste.txt'),'-i',O('ton.wav'),'-map','0:v','-map','1:a','-t',(N/FPS).toFixed(3),'-c:v','libx264','-preset','slow','-crf','30','-profile:v','high','-pix_fmt','yuv420p','-x264-params','keyint=60:aq-mode=3','-movflags','+faststart','-c:a','aac','-b:a','160k','-ac','2',O('trailer.mp4')]);
    const pruefung=JSON.parse(ton('pruefen', O('trailer.mp4'))), kb=Math.round(fs.statSync(O('trailer.mp4')).size/1024);
    const zuViel=['laengsterStillstand','blitzeJeSekunde','spitzeDb'].filter(k=>pruefung[k]>GRENZEN[k]).concat(kb>GRENZEN.mb*1024 ? ['mb'] : []);
    if(zuViel.length) throw new Error(thema+' nicht übernommen, Grenze überschritten bei '+zuViel.join(', ')+': '+JSON.stringify(Object.assign({kb}, pruefung))+' ('+O('trailer.mp4')+')');
    const ruf=ganz ? zeit.phrasen.find(p=>p.k==='frage') : zeit.phrasen[0]; await foto(ruf.start+ruf.laenge-0.12, O('trailer.jpg'), 74);   // Vorschaubild: Figur mit fertigem Ruf, beim Start-Trailer alle vier
    const ZIEL=W(ganz ? 'start/' : 'app/themen/'+thema+'/'), NAME=ganz ? 'trailer' : 'trailer-3a', aus={hinweis:'Beim Bau geschrieben von stimmen/trailer.cjs (Fassung 4, UNICORN-507). Nicht von Hand ändern, neu bauen.', thema, ...(ganz ? {} : {fassung:'a'}), sekunden:+(N/FPS).toFixed(2), kb, pruefung, szenen, tafeln:daten.tafeln};
    fs.copyFileSync(O('trailer.mp4'), ZIEL+NAME+'.mp4'); fs.copyFileSync(O('trailer.jpg'), ZIEL+'trailer.jpg'); if(ganz) ff(['-i',O('trailer.jpg'),'-vf','scale=360:-2','-q:v','5',ZIEL+'trailer-klein.jpg']);   // klein: Knopf im Kopf der Startseite
    fs.writeFileSync(ZIEL+NAME+'.json', JSON.stringify(aus, null, 1)+'\n');
    console.log('Trailer '+thema+': '+aus.sekunden+' s, '+(kb/1024).toFixed(1)+' MB, '+JSON.stringify(pruefung)+', gebaut in '+Math.round((Date.now()-t0)/1000)+' s'); fs.rmSync(TMP, {recursive:true, force:true});
  } finally { S.zu(); }
}

(async()=>{ const b=await chromium.launch(); try{ for(const t of THEMEN) await bauen(b, t); } finally { await b.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
