// Trailer je Schatzsuche bauen (UNICORN-357, HPM-2 A10, Drehbuch HPM-16). Vorbild: stimmen/wichtel-trailer.sh.
// Aufruf im Repo-Wurzelordner: node stimmen/trailer.cjs piraten   (braucht ffmpeg und Playwright; kostet nichts)
// Baut aus stimmen/trailer/fassung3/<thema>.json je Fassung app/themen/<thema>/trailer-3a.mp4 (720 × 1280, im Katalog) mit trailer-3a.json
// (Text der Tafeln, Länge) und dem Vorschaubild trailer.jpg. Fassung B (mit Druckmappe) gibt es nur beim Einhorn, sie ist nirgends verlinkt.
// Nur eine Fassung bauen: node stimmen/trailer.cjs einhorn b
// Ablauf:
//  1. Text der Tafeln aus stimmen/trailer-daten.cjs (Steckbrief, Material-Wege, Katalog), Sätze und Zeiten aus dem Drehbuch.
//  2. Jede Tafel zweimal mit Playwright zeichnen (stimmen/trailer-tafel.html): „grund“ bekommt eine langsame Fahrt, „vorn“ steht still.
//  3. Tafel 3: kurze Aufnahme des Spiels (app/spiel.html, Startbild mit dem Gerät, Figur spricht), im Rahmen des Geräts.
//  4. Ton: jeder Satz der Figur aus der einen Aufnahme ausgeschnitten (ein neu aufgenommener Satz aus seiner eigenen Datei, Feld „aufnahme“ im Drehbuch) und auf seine Tafel gelegt.
// Erst jede Tafel einzeln, dann zusammensetzen (wie beim Wichtel-Trailer: mit allen Quellen in einem Aufruf blieb ffmpeg hängen).
// Ändert sich der Steckbrief, ein Weg oder das Aussehen, einfach neu bauen; tests/trailer.test.cjs merkt geänderte Zahlen.
'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), os=require('os'), {execFileSync}=require('child_process');
const W=p=>path.join(__dirname,'..',p);
const {chromium}=(()=>{ try{ return require(W('tests/node_modules/playwright')); }catch(e){ return require('playwright'); } })();
const {daten3, buch3}=require('./trailer-daten.cjs');

const thema=process.argv[2]||'einhorn';
if(!/^[a-z0-9-]+$/.test(thema)) throw new Error('Thema fehlt, z. B.: node stimmen/trailer.cjs einhorn');
const buch=buch3(thema), NUR=process.argv.slice(3).filter(x=>/^[ab]$/.test(x))[0]||'';
const FASS=Object.keys(buch.fassungen).filter(f=>!NUR || f===NUR).map(f=>({D:daten3(thema, f), name:'trailer-3'+f}));
const D=FASS[FASS.length-1].D;   // die längste Fassung: Spielaufnahme und Vorschaubild
const ZIEL=W('app/themen/'+thema+'/'), TMP=fs.mkdtempSync(path.join(os.tmpdir(),'trailer-'));
const PA=buch.pausen||{}, VOR=PA.vor??0.4, NACH=PA.nach??0.6, SCHLUSS=PA.schluss??2.0, ZW=PA.zwischen??0.25;   // Sekunden vor und nach jedem Satz, dazu am Ende Zeit für den Hauptknopf (je Drehbuch „pausen“, UNICORN-385)
const SCHIRM={x:160, y:130, b:400, h:718};   // Bildschirm im Gerät auf Tafel 3 (siehe .geraet in trailer-tafel.html)
const ff=args=>execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y'].concat(args), {stdio:'inherit'});

// Kleiner Server für Tafeln und Spiel (Repo-Wurzel), damit Pfade wie ../app/basis.css stimmen
const TYP={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((q,r)=>{ const f=W(decodeURIComponent(q.url.split('?')[0].split('#')[0])); if(!f.startsWith(W(''))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type':TYP[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });

// 4. Eine Fassung bauen: Tafeln als Videos, Ton aus den Sätzen, zusammensetzen
function bauen(x, vid, ab){
  const T=x.D.tafeln, N=T.length, dir=x.dir, art=(t, i)=>t.art || ['geschichte','ziel','geraet','','','start'][i];
  const sprechen=t=>t.zeiten.reduce((a, z)=>a+(z[1]-z[0]), 0)+ZW*(t.zeiten.length-1);
  const laengen=T.map((t, i)=>+(VOR+sprechen(t)+NACH+(i===N-1?SCHLUSS:0)).toFixed(2));
  for(let i=0;i<N;i++){
    const n=i+1, L=laengen[i], F=Math.round(L*30), out=path.join(dir,'s'+n+'.mp4');
    const fahrt="scale=1440:2560,zoompan=z='1+0.05*on/"+F+"':x='iw/2-(iw/zoom/2)':y='ih*0.4-(ih/zoom*0.4)':d=1:s=720x1280:fps=30";
    const blende="fade=t=in:st=0:d=0.25:color=0xE8F5FC,fade=t=out:st="+(L-0.25).toFixed(2)+":d=0.25:color=0xE8F5FC";   // über hellen Himmel, nicht über Schwarz (UNICORN-491)
    if(art(T[i], i)==='geraet') ff(['-loop','1','-framerate','30','-t',L,'-i',path.join(dir,'t'+n+'-grund.png'),'-ss',ab.toFixed(2),'-i',vid,'-loop','1','-framerate','30','-t',L,'-i',path.join(dir,'t'+n+'-vorn.png'),
      '-filter_complex','[0:v]setsar=1[g];[1:v]fps=30,scale='+SCHIRM.b+':'+SCHIRM.h+',setsar=1[s];[g][s]overlay='+SCHIRM.x+':'+SCHIRM.y+':eof_action=repeat[gs];[gs][2:v]overlay=0:0,'+blende+',format=yuv420p',
      '-t',L,'-an','-c:v','libx264','-preset','veryfast','-crf','16',out]);
    else ff(['-loop','1','-framerate','30','-t',L,'-i',path.join(dir,'t'+n+'-grund.png'),'-loop','1','-framerate','30','-t',L,'-i',path.join(dir,'t'+n+'-vorn.png'),
      '-filter_complex','[0:v]'+fahrt+',setsar=1[g];[g][1:v]overlay=0:0,'+blende+',format=yuv420p','-t',L,'-an','-c:v','libx264','-preset','veryfast','-crf','16',out]);
  }
  fs.writeFileSync(path.join(dir,'liste.txt'), T.map((t, i)=>"file '"+path.join(dir,'s'+(i+1)+'.mp4')+"'").join('\n'));
  ff(['-f','concat','-safe','0','-i',path.join(dir,'liste.txt'),'-c','copy',path.join(dir,'bild.mp4')]);

  // Ton: Sätze einzeln aus der Aufnahme schneiden und an den Anfang ihrer Tafel (+VOR) legen, mehrere Sätze einer Tafel mit kurzer Pause dazwischen
  const gesamt=+laengen.reduce((a,y)=>a+y,0).toFixed(2), M='aresample=44100,aformat=channel_layouts=mono';
  let anfang=0, filt=[], ein=[], k=0;
  T.forEach((t, i)=>{ let an=anfang+VOR; t.zeiten.forEach(z=>{ ein.push('-i', W(z[2]||buch.stimme.datei)); const von=Math.max(0,z[0]-0.05), bis=z[1]+0.15;
    filt.push('['+k+':a]'+M+',atrim='+von.toFixed(2)+':'+bis.toFixed(2)+',asetpts=PTS-STARTPTS,adelay='+Math.round(an*1000)+'[a'+k+']'); an+=(z[1]-z[0])+ZW; k++; }); anfang+=laengen[i]; });
  ff(ein.concat(['-filter_complex', filt.join(';')+';'+filt.map((f, j)=>'[a'+j+']').join('')+'amix=inputs='+k+':normalize=0:duration=longest,apad=whole_dur='+gesamt+',atrim=0:'+gesamt+'[a]','-map','[a]',path.join(dir,'ton.wav')]));

  ff(['-i',path.join(dir,'bild.mp4'),'-i',path.join(dir,'ton.wav'),'-c:v','libx264','-preset','slow','-crf','26','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart',
    '-c:a','aac','-b:a','96k','-ac','1','-t',gesamt,path.join(ZIEL,x.name+'.mp4')]);
  if(x.D.fassung==='a') ff(['-i',path.join(dir,'t1-beide.png'),'-q:v','4',path.join(ZIEL,'trailer.jpg')]);
  const kb=Math.round(fs.statSync(path.join(ZIEL,x.name+'.mp4')).size/1024);
  const aus={hinweis:'Beim Bau geschrieben von stimmen/trailer.cjs (UNICORN-357, Fassung 3: UNICORN-415). Nicht von Hand ändern, neu bauen.', thema, fassung:x.D.fassung};
  Object.assign(aus, {sekunden:gesamt, tafelSekunden:laengen, kb, tafeln:T});
  fs.writeFileSync(path.join(ZIEL,x.name+'.json'), JSON.stringify(aus, null, 1)+'\n');
  console.log('Trailer '+thema+': '+gesamt+' s, '+kb+' KB → app/themen/'+thema+'/'+x.name+'.mp4');
}

(async()=>{
  await new Promise(r=>server.listen(0, r)); const B='http://localhost:'+server.address().port;
  const b=await chromium.launch();
  // 2. Tafeln zeichnen, je Fassung in einen eigenen Ordner
  for(const x of FASS){
    x.dir=fs.mkdtempSync(path.join(TMP, x.name+'-'));
    const c=await b.newContext({viewport:{width:720, height:1280}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ window.TRAILER=d; }, x.D);
    for(let n=1;n<=x.D.tafeln.length;n++) for(const s of ['grund','vorn','beide']){
      const p=await c.newPage(); await p.goto(B+'/stimmen/trailer-tafel.html?tafel='+n+'&schicht='+s); await p.evaluate(()=>document.fonts.ready); await p.waitForLoadState('networkidle'); await p.waitForTimeout(150);
      await p.screenshot({path:path.join(x.dir, 't'+n+'-'+s+'.png'), omitBackground:s==='vorn'}); await p.close();
    }
    await c.close();
  }
  // 3. Aufnahme des Spiels: Startbild, Einführung überspringen, Figur sprechen lassen
  const v=await b.newContext({viewport:{width:390, height:700}, recordVideo:{dir:TMP, size:{width:390, height:700}}});
  await v.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const sp=await v.newPage(), t0=Date.now(); await sp.goto(B+'/app/spiel.html?thema='+thema); await sp.waitForTimeout(1500);
  const weg=sp.locator('#einf-nein'); if(await weg.isVisible().catch(()=>false)) await weg.click();
  await sp.waitForTimeout(700); const ab=(Date.now()-t0)/1000;
  const sprich=sp.locator('#btn-speak'); if(await sprich.isVisible().catch(()=>false)) await sprich.click({noWaitAfter:true}).catch(()=>{});
  await sp.waitForTimeout(9000); const vid=await sp.video().path(); await v.close(); await b.close(); server.close();

  for(const x of FASS) bauen(x, vid, ab);
  fs.rmSync(TMP, {recursive:true, force:true});
})().catch(e=>{ console.error(e); server.close(); process.exit(1); });
