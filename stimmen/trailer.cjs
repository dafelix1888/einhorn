// Trailer je Schatzsuche bauen (UNICORN-357, HPM-2 A10, Drehbuch HPM-16). Vorbild: stimmen/wichtel-trailer.sh.
// Aufruf im Repo-Wurzelordner: node stimmen/trailer.cjs einhorn   (braucht ffmpeg und Playwright aus tests/; kostet nichts)
// Schreibt app/themen/<thema>/trailer.mp4 (720 × 1280), trailer.jpg (Vorschaubild) und trailer.json (Text der Tafeln, Länge).
// Ablauf:
//  1. Text der Tafeln aus stimmen/trailer-daten.cjs (Steckbrief, Material-Wege, Katalog), Sätze und Zeiten aus stimmen/trailer/<thema>.json.
//  2. Jede Tafel zweimal mit Playwright zeichnen (stimmen/trailer-tafel.html): „grund“ bekommt eine langsame Fahrt, „vorn“ steht still.
//  3. Tafel 3: kurze Aufnahme des Spiels (app/spiel.html, Startbild mit dem Gerät, Figur spricht), im Rahmen des Geräts.
//  4. Ton: jeder Satz der Figur aus der einen Aufnahme ausgeschnitten und auf seine Tafel gelegt (0,4 s nach Beginn der Tafel).
// Erst jede Tafel einzeln, dann zusammensetzen (wie beim Wichtel-Trailer: mit allen Quellen in einem Aufruf blieb ffmpeg hängen).
// Ändert sich der Steckbrief oder ein Weg (z. B. „Alles selbst machen“, UNICORN-359), einfach neu bauen; tests/trailer.test.cjs merkt es.
'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), os=require('os'), {execFileSync}=require('child_process');
const W=p=>path.join(__dirname,'..',p);
const {chromium}=require(W('tests/node_modules/playwright'));
const {daten}=require('./trailer-daten.cjs');

const thema=process.argv[2]||'einhorn';
if(!/^[a-z0-9-]+$/.test(thema)) throw new Error('Thema fehlt, z. B.: node stimmen/trailer.cjs einhorn');
const D=daten(thema), buch=JSON.parse(fs.readFileSync(W('stimmen/trailer/'+thema+'.json'),'utf8'));
const ZIEL=W('app/themen/'+thema+'/'), TMP=fs.mkdtempSync(path.join(os.tmpdir(),'trailer-'));
const PA=buch.pausen||{}, VOR=PA.vor??0.4, NACH=PA.nach??0.6, SCHLUSS=PA.schluss??2.0;   // Sekunden vor und nach jedem Satz, dazu am Ende Zeit für den Hauptknopf (je Drehbuch „pausen“, UNICORN-385)
const SCHIRM={x:160, y:130, b:400, h:718};   // Bildschirm im Gerät auf Tafel 3 (siehe .geraet in trailer-tafel.html)
const ff=args=>execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y'].concat(args), {stdio:'inherit'});

// Kleiner Server für Tafeln und Spiel (Repo-Wurzel), damit Pfade wie ../app/basis.css stimmen
const TYP={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((q,r)=>{ const f=W(decodeURIComponent(q.url.split('?')[0].split('#')[0])); if(!f.startsWith(W(''))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type':TYP[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });

(async()=>{
  await new Promise(r=>server.listen(0, r)); const B='http://localhost:'+server.address().port;
  const b=await chromium.launch();
  // 2. Tafeln zeichnen
  const c=await b.newContext({viewport:{width:720, height:1280}});
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await c.addInitScript(d=>{ window.TRAILER=d; }, D);
  for(let n=1;n<=6;n++) for(const s of ['grund','vorn','beide']){
    const p=await c.newPage(); await p.goto(B+'/stimmen/trailer-tafel.html?tafel='+n+'&schicht='+s); await p.evaluate(()=>document.fonts.ready); await p.waitForLoadState('networkidle'); await p.waitForTimeout(150);
    await p.screenshot({path:path.join(TMP, 't'+n+'-'+s+'.png'), omitBackground:s==='vorn'}); await p.close();
  }
  await c.close();
  // 3. Aufnahme des Spiels: Startbild, Einführung überspringen, Figur sprechen lassen
  const v=await b.newContext({viewport:{width:390, height:700}, recordVideo:{dir:TMP, size:{width:390, height:700}}});
  await v.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const sp=await v.newPage(), t0=Date.now(); await sp.goto(B+'/app/spiel.html?thema='+thema); await sp.waitForTimeout(1500);
  const weg=sp.locator('#einf-nein'); if(await weg.isVisible().catch(()=>false)) await weg.click();
  await sp.waitForTimeout(700); const ab=(Date.now()-t0)/1000;
  const sprich=sp.locator('#btn-speak'); if(await sprich.isVisible().catch(()=>false)) await sprich.click({noWaitAfter:true}).catch(()=>{});
  await sp.waitForTimeout(9000); const vid=await sp.video().path(); await v.close(); await b.close(); server.close();

  // 4. Tafeln als Videos
  const Z=buch.zeiten, laengen=Z.map((z,i)=>+(VOR+(z[1]-z[0])+NACH+(i===5?SCHLUSS:0)).toFixed(2));
  for(let i=0;i<6;i++){
    const n=i+1, L=laengen[i], F=Math.round(L*30), out=path.join(TMP,'s'+n+'.mp4');
    const fahrt="scale=1440:2560,zoompan=z='1+0.05*on/"+F+"':x='iw/2-(iw/zoom/2)':y='ih*0.4-(ih/zoom*0.4)':d=1:s=720x1280:fps=30";
    const blende="fade=t=in:st=0:d=0.25,fade=t=out:st="+(L-0.25).toFixed(2)+":d=0.25";
    if(n===3) ff(['-loop','1','-framerate','30','-t',L,'-i',path.join(TMP,'t3-grund.png'),'-ss',ab.toFixed(2),'-i',vid,'-loop','1','-framerate','30','-t',L,'-i',path.join(TMP,'t3-vorn.png'),
      '-filter_complex','[0:v]setsar=1[g];[1:v]fps=30,scale='+SCHIRM.b+':'+SCHIRM.h+',setsar=1[s];[g][s]overlay='+SCHIRM.x+':'+SCHIRM.y+':eof_action=repeat[gs];[gs][2:v]overlay=0:0,'+blende+',format=yuv420p',
      '-t',L,'-an','-c:v','libx264','-preset','veryfast','-crf','16',out]);
    else ff(['-loop','1','-framerate','30','-t',L,'-i',path.join(TMP,'t'+n+'-grund.png'),'-loop','1','-framerate','30','-t',L,'-i',path.join(TMP,'t'+n+'-vorn.png'),
      '-filter_complex','[0:v]'+fahrt+',setsar=1[g];[g][1:v]overlay=0:0,'+blende+',format=yuv420p','-t',L,'-an','-c:v','libx264','-preset','veryfast','-crf','16',out]);
  }
  fs.writeFileSync(path.join(TMP,'liste.txt'), [1,2,3,4,5,6].map(n=>"file '"+path.join(TMP,'s'+n+'.mp4')+"'").join('\n'));
  ff(['-f','concat','-safe','0','-i',path.join(TMP,'liste.txt'),'-c','copy',path.join(TMP,'bild.mp4')]);

  // Ton: Sätze einzeln aus der Aufnahme schneiden und an den Anfang ihrer Tafel (+0,4 s) legen
  const gesamt=+laengen.reduce((a,x)=>a+x,0).toFixed(2), M='aresample=44100,aformat=channel_layouts=mono';
  let anfang=0, filt=[], ein=[];
  Z.forEach((z,i)=>{ ein.push('-i', W(buch.stimme.datei)); const von=Math.max(0,z[0]-0.05), bis=z[1]+0.15;
    filt.push('['+i+':a]'+M+',atrim='+von.toFixed(2)+':'+bis.toFixed(2)+',asetpts=PTS-STARTPTS,adelay='+Math.round((anfang+VOR)*1000)+'[a'+i+']'); anfang+=laengen[i]; });
  ff(ein.concat(['-filter_complex', filt.join(';')+';'+Z.map((z,i)=>'[a'+i+']').join('')+'amix=inputs=6:normalize=0:duration=longest,apad=whole_dur='+gesamt+',atrim=0:'+gesamt+'[a]','-map','[a]',path.join(TMP,'ton.wav')]));

  ff(['-i',path.join(TMP,'bild.mp4'),'-i',path.join(TMP,'ton.wav'),'-c:v','libx264','-preset','slow','-crf','26','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart',
    '-c:a','aac','-b:a','96k','-ac','1','-t',gesamt,path.join(ZIEL,'trailer.mp4')]);
  ff(['-i',path.join(TMP,'t1-beide.png'),'-q:v','4',path.join(ZIEL,'trailer.jpg')]);
  const kb=Math.round(fs.statSync(path.join(ZIEL,'trailer.mp4')).size/1024);
  const aus={hinweis:'Beim Bau geschrieben von stimmen/trailer.cjs (UNICORN-357). Nicht von Hand ändern, neu bauen.', thema, sekunden:gesamt, tafelSekunden:laengen, kb, tafeln:D.tafeln};
  fs.writeFileSync(path.join(ZIEL,'trailer.json'), JSON.stringify(aus, null, 1)+'\n');
  fs.rmSync(TMP, {recursive:true, force:true});
  console.log('Trailer '+thema+': '+gesamt+' s, '+kb+' KB → app/themen/'+thema+'/trailer.mp4');
})().catch(e=>{ console.error(e); server.close(); process.exit(1); });
