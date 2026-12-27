// Baustein „Team-Foto“ (UNICORN-294): An Station 1 der Fassung „digital“ macht das Gerät ein Foto vom Team,
// über den Köpfen steht eine Reihe Hüte (Dino: Forscher-Hut, Drache: Helm). Am Schluss steht das Foto in der Urkunde.
// Geprüft für Dino und Drache: Baustein nur in „digital“; mit Kamera Foto machen, nehmen, Neuladen, Urkunde im Gerät
// und auf der Schluss-Seite (393 × 852 px), Löschen bei „von vorn“; Schließen ohne Foto; Kamera verboten; Gerät ohne
// Kamera; „echt“ unverändert. Niemand bleibt hängen: Der Knopf der Station kommt in jedem Fall.
// Das Foto bleibt auf dem Gerät: abgelegt nur unter `<speicher>.v1.teamfoto`, nichts geht ins Netz.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const THEMEN=[{id:'dino', pic:'hut', name:'Forscher-Hut'}, {id:'ritter', pic:'helm', name:'Ritter-Helm'}, {id:'detektiv', pic:'muetze', name:'Detektiv-Mütze'}];

// 1. Inhalte
const spielSeite=lies('app/spiel.html');
ok(/Fotos, Kamera, Mikrofon und euer Standort bleiben auf dem Gerät/.test(lies('app/datenschutz.html')), 'Datenschutz-Seite sagt: Fotos bleiben auf dem Gerät');
ok(!/teamfoto[^\n]*(fetch|XMLHttpRequest|sendBeacon|supabase)/i.test(spielSeite) && /localStorage\.removeItem\(TF_KEY\)/.test(spielSeite), 'Das Foto geht nicht ins Netz und wird vom Gerät gelöscht');
ok(/Team-Foto \(UNICORN-294\)/.test(lies('docs/neues-abenteuer.md')), 'Baustein steht in docs/neues-abenteuer.md');
for(const T of THEMEN){
  const tour=JSON.parse(lies('app/themen/'+T.id+'/tour.json')), s=tour.stationen[0], tf=(s.digital||{}).teamfoto||{};
  T.tour=tour; T.tf=tf;
  ok(s.kind==='plain' && tf.pic===T.pic && tf.go && tf.hinweis && !s.teamfoto && !(s.kauf||{}).teamfoto && tour.stationen.slice(1).every(x=>!(x.digital||{}).teamfoto), T.id+': Team-Foto steht nur an Station 1 in „digital“');
  ok(new RegExp('PIC\\.'+T.pic+'=function|\\b'+T.pic+':form\\(').test(lies('app/themen/'+T.id+'/bilder.js')), T.id+': Bild „'+T.name+'“ steht in bilder.js');
  ok(s.digital.task.indexOf('„'+tf.go+'“')>=0 && s.digital.task.indexOf('„'+s.go+'“')>=0 && /Zeigt (die Lupe|das Zauberbuch) /.test(s.digital.task), T.id+': Die Anleitung nennt beide Knöpfe und sagt, dass das Foto nur mit Kamera kommt');
  ok(tf.go!==s.go && tf.go.length<=24 && /machen$/.test(tf.go), T.id+': Knopf mit Verb, kurz: „'+tf.go+'“');
  ok(!!((tour.material.digital.spiel||{}).urkunde), T.id+': Die Urkunde im Gerät gibt es in „digital“');
}

(async()=>{
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}), pf=[], netz=[];
  async function auf(T, mat, zustand, opt){
    opt=opt||{};
    const c=await b.newContext({viewport:{width:393,height:852}, permissions:opt.kamera?['camera']:[]});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    if(opt.ohneGeraet) await c.addInitScript(()=>{ try{ Object.defineProperty(navigator, 'mediaDevices', {value:undefined, configurable:true}); }catch(e){} });
    if(opt.verboten) await c.addInitScript(()=>{ try{ navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('verboten','NotAllowedError')); }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>{ netz.push(r.request().method()+' '+r.request().url()); r.abort(); });
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(T.id+': '+e.message));
    p.on('request', r=>{ if(r.method()!=='GET') netz.push(r.method()+' '+r.url()); });
    const pl={format:1,thema:T.id,variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}))};
    await p.goto(B+'recht.js');
    await p.evaluate(([pl, sp, mat, zu, id])=>{ localStorage.clear(); localStorage.setItem('sj.plan.'+id, JSON.stringify(pl));
      localStorage.setItem('sj.party.'+id, JSON.stringify({thema:id, kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat}));
      localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zu))); }, [pl, T.tour.speicher, mat, zustand, T.id]);
    await p.goto(B+'spiel.html?thema='+T.id); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(700);
    return p;
  }
  const knopf=p=>p.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
  const tf=p=>p.evaluate(()=>__zs.teamfoto());
  const tipp=(p,id)=>p.evaluate(i=>document.getElementById(i).click(), id);
  const START={idx:0, phase:'scene'};

  for(const T of THEMEN){
    const go=T.tour.stationen[0].go, key=T.tour.speicher+'.v1.teamfoto';
    // 2. Mit Kamera: Foto machen und nehmen
    let p=await auf(T, 'digital', START, {kamera:true});
    let z=await tf(p);
    ok(z.baustein && z.offen && !z.da && await knopf(p)===T.tf.go, T.id+' digital mit Kamera: Der Knopf heißt erst „'+T.tf.go+'“');
    await tipp(p,'btn-main'); await p.waitForFunction(()=>document.getElementById('foto-video').videoWidth>0, null, {timeout:8000}).catch(()=>{});
    const vor=await p.evaluate(n=>{ const f=document.getElementById('foto'), k=document.getElementById('foto-knips').getBoundingClientRect(); return {auf:!f.hidden, hinweis:document.getElementById('foto-hinweis').textContent, huete:f.querySelectorAll('#foto-rahmen svg svg[aria-label="'+n+'"]').length,
      teilen:document.getElementById('foto-teilen').hidden, knips:Math.min(k.width,k.height), video:document.getElementById('foto-video').videoWidth>0}; }, T.name);
    ok(vor.auf && vor.video && vor.hinweis===T.tf.hinweis && vor.huete===4 && vor.teilen && vor.knips>=48, T.id+': Kamera offen, vier Mal „'+T.name+'“ über den Köpfen, Hinweis „'+T.tf.hinweis+'“ '+JSON.stringify(vor));
    await tipp(p,'foto-knips'); await p.waitForFunction(()=>__zs.teamfoto().neu && !document.getElementById('foto-bild').hidden, null, {timeout:8000}).catch(()=>{});
    // Gemalte Figur und Hüte liegen auch im fertigen Foto, nicht nur in der Vorschau (UNICORN-456): unten links steht die Figur vor dem grünen Testbild
    const figur=await p.evaluate(async()=>{ const b=document.getElementById('foto-bild'); await b.decode(); const w=b.naturalWidth, h=b.naturalHeight, m=Math.min(w,h), c=document.createElement('canvas'); c.width=c.height=60; const x=c.getContext('2d'); x.drawImage(b, m*.03, h-m*.30, m*.27, m*.27, 0, 0, 60, 60); const d=x.getImageData(0,0,60,60).data; let n=0; for(let i=0;i<d.length;i+=4) if(!(d[i]<60 && d[i+1]>90 && d[i+2]<60)) n++; return n/3600; });
    ok(figur>.25, T.id+': Figur ist im fertigen Foto ('+Math.round(figur*100)+' % der Ecke unten links)');
    const nach=await p.evaluate(()=>{ const n=document.getElementById('foto-nehmen'), m=document.getElementById('foto-nochmal'), r=n.getBoundingClientRect(); return {nehmen:!n.hidden && n.textContent, nochmal:!m.hidden && !document.getElementById('foto-leiste-2').hidden, hoch:r.height, bild:!document.getElementById('foto-bild').hidden, da:__zs.teamfoto().da}; });
    ok(nach.nehmen==='Foto nehmen' && nach.nochmal && nach.bild && nach.hoch>=44 && !nach.da, T.id+': Nach dem Auslösen steht das Foto da, „Noch mal“ oder „Foto nehmen“, noch nichts abgelegt '+JSON.stringify(nach));
    await tipp(p,'foto-nochmal'); await p.waitForTimeout(300);
    ok(await p.evaluate(n=>!document.getElementById('foto').hidden && !document.getElementById('foto-nehmen').hidden && document.querySelectorAll('#foto-rahmen svg svg[aria-label="'+n+'"]').length===4 && !__zs.teamfoto().neu, T.name), T.id+': „Noch mal“ öffnet die Kamera wieder mit den Hüten');
    await p.waitForFunction(()=>document.getElementById('foto-video').videoWidth>0, null, {timeout:8000}).catch(()=>{});
    await tipp(p,'foto-knips'); await p.waitForFunction(()=>__zs.teamfoto().neu && !document.getElementById('foto-bild').hidden, null, {timeout:8000}).catch(()=>{});
    await tipp(p,'foto-nehmen'); await p.waitForTimeout(300);
    z=await tf(p);
    const ab=await p.evaluate(k=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(k)); }catch(e){} return {zu:document.getElementById('foto').hidden, jpeg:!!o && /^data:image\/jpeg;base64,/.test(o.bild), kb:o ? Math.round(o.bild.length/1024) : 0, toast:document.getElementById('toast').textContent}; }, key);
    ok(ab.zu && z.da && !z.offen && z.stand===1 && ab.jpeg && ab.kb>0 && ab.kb<400 && /Urkunde/.test(ab.toast) && await knopf(p)===go, T.id+': Foto genommen: klein auf dem Gerät abgelegt ('+ab.kb+' kB), danach der Knopf „'+go+'“');
    const mass=await p.evaluate(k=>new Promise(r=>{ const i=new Image(); i.onload=()=>r(Math.max(i.naturalWidth,i.naturalHeight)); i.onerror=()=>r(0); i.src=JSON.parse(localStorage.getItem(k)).bild; }), key);
    ok(mass>0 && mass<=720, T.id+': Das abgelegte Foto ist höchstens 720 px groß ('+mass+')');
    await p.reload(); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(600);
    z=await tf(p);
    ok(z.da && !z.offen && await knopf(p)===go, T.id+': Nach Neuladen ist das Foto noch da, die Station fragt nicht noch einmal');
    // 3. Schluss: Foto in der Urkunde im Gerät und auf der Schluss-Seite
    await p.evaluate(()=>{ const s=__zs.state(); s.idx=6; s.phase='end'; s.step=0; s.bunt=9; __zs.zeigen(); }); await p.waitForTimeout(500);
    const ur=await p.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'), i=s && s.querySelector('image.urk-foto'); return {urkunde:__zs.spiegel().urkunde, foto:!!i && /^data:image\/jpeg/.test(i.getAttribute('href')), label:s ? s.getAttribute('aria-label') : ''}; });
    ok(ur.urkunde && ur.foto && ur.label.indexOf(T.tour.material.digital.spiel.urkunde.text)>=0, T.id+': Am Schluss steht das Team-Foto in der Urkunde im Gerät');
    await p.evaluate(()=>{ const s=__zs.state(); s.phase='heim'; s.step=1; __zs.zeigen(); }); await p.waitForTimeout(700);
    const se=await p.evaluate(()=>{ const a=document.getElementById('abschluss'), k=a.querySelector('.ab-urkunde'), f=a.querySelector('img.ab-urk-foto'); if(a.hidden || !k || !f) return null;
      const r=k.getBoundingClientRect(), fr=f.getBoundingClientRect(), z=[...a.querySelectorAll('.ab-urkunde,.ab-satz,.ab-mitmachen,.ab-leiste')].map(e=>e.getBoundingClientRect());
      return {geladen:f.naturalWidth>0, alt:f.alt, fb:Math.round(fr.width), fh:Math.round(fr.height), drin:fr.left>=r.left && fr.right<=r.right, quer:document.documentElement.scrollWidth>innerWidth, ueber:z.some((x,i)=>i>0 && x.top<z[i-1].bottom-1), unten:Math.round(z[z.length-1].bottom), hoch:innerHeight, text:k.innerText}; });
    ok(!!se && se.geladen && se.alt && se.fb>=100 && se.fh>=150 && se.drin && /Urkunde/.test(se.text), T.id+': Schluss-Seite: Urkunde mit Team-Foto '+JSON.stringify(se && {b:se.fb, h:se.fh}));
    ok(!!se && !se.quer && !se.ueber && se.unten<=se.hoch, T.id+': Schluss-Seite mit Foto passt bei 393 × 852 px auf einen Bildschirm '+JSON.stringify(se && {u:se.unten, h:se.hoch}));
    // 4. Von vorn: Foto ist weg
    await p.evaluate(()=>document.getElementById('btn-restart').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(k=>localStorage.getItem(k)===null && !__zs.teamfoto().da && __zs.state().phase==='start', key), T.id+': „Tour von vorn beginnen“ löscht das Foto vom Gerät');
    await p.context().close();

    // 5. Ein altes Foto (über einen Tag) zählt nicht und wird gelöscht
    p=await auf(T, 'digital', {idx:3, phase:'scene', teamfoto:1}, {kamera:true});
    await p.evaluate(k=>{ localStorage.setItem(k, JSON.stringify({bild:'data:image/jpeg;base64,AAAA', zeit:Date.now()-25*3600*1000})); }, key);
    await p.reload(); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(500);
    ok(await p.evaluate(k=>!__zs.teamfoto().da && localStorage.getItem(k)===null, key), T.id+': Ein Foto, das älter als ein Tag ist, wird gelöscht');
    await p.context().close();

    // 6. Schließen ohne Foto: weiter ohne Foto
    p=await auf(T, 'digital', START, {kamera:true});
    await tipp(p,'btn-main'); await p.waitForTimeout(400); await tipp(p,'foto-zu'); await p.waitForTimeout(300);
    z=await tf(p);
    ok(!z.da && !z.offen && z.stand===1 && await knopf(p)===go && await p.evaluate(()=>document.getElementById('foto').hidden && /ohne Foto/i.test(document.getElementById('toast').textContent)), T.id+': „Schließen“ ohne Foto: Die Station geht mit „'+go+'“ weiter');
    await tipp(p,'btn-main'); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>__zs.state().idx===1 && __zs.state().phase==='seek'), T.id+': Danach führt der Knopf zur nächsten Station');
    await p.context().close();

    // 7. Kamera verboten: ein Satz, dann weiter
    p=await auf(T, 'digital', START, {verboten:true});
    ok(await knopf(p)===T.tf.go, T.id+' Kamera verboten: Der Knopf „'+T.tf.go+'“ steht da');
    await tipp(p,'btn-main'); await p.waitForTimeout(400);
    z=await tf(p);
    ok(!z.da && !z.offen && await knopf(p)===go && await p.evaluate(()=>document.getElementById('foto').hidden && /ohne Foto weiter/.test(document.getElementById('toast').textContent)), T.id+' Kamera verboten: Hinweis ohne Fachwort, die Station geht mit „'+go+'“ weiter');
    await p.context().close();

    // 8. Gerät ohne Kamera: der Baustein zeigt sich gar nicht
    p=await auf(T, 'digital', START, {ohneGeraet:true});
    z=await tf(p);
    ok(z.baustein && !z.offen && await knopf(p)===go, T.id+' ohne Kamera: gleich der Knopf „'+go+'“');
    await p.evaluate(()=>{ const s=__zs.state(); s.idx=6; s.phase='end'; s.step=0; s.bunt=9; __zs.zeigen(); }); await p.waitForTimeout(400);
    ok(await p.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'); return !!s && !s.querySelector('image.urk-foto') && !!s.querySelector('g[aria-hidden="true"]'); }), T.id+' ohne Foto: In der Urkunde steht wie bisher die Hauptfigur');
    await p.context().close();

    // 9. „echt“ bleibt, wie es war
    p=await auf(T, 'kauf', START, {kamera:true});
    z=await tf(p);
    ok(!z.baustein && !z.offen && await knopf(p)===go, T.id+' echt: kein Team-Foto, Knopf „'+go+'“');
    await p.context().close();
  }
  ok(pf.length===0, 'Keine Skriptfehler'+(pf.length?': '+pf.slice(0,3).join(' | '):''));
  ok(netz.length===0, 'Nichts geht ins Netz, auch das Foto nicht'+(netz.length?': '+netz.slice(0,3).join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles in Ordnung'); process.exit(fehler?1:0);
})();
