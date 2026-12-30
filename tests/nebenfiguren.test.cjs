// Wer spricht, ist auch zu sehen (UNICORN-523). Rabe Rupert, Pieps und Schnuffel sprechen an einzelnen Stellen selbst, bis zum 29.12.2026 war dabei nur
// die Hauptfigur im Bild und bewegte den Mund zu ihren Worten.
// 1. Daten, für jede Geschichte mit Aufnahmen: Jede Figur, die außer Hauptfigur und Vorlesern spricht, hat in tour.json einen „auftritt“, ihre Bilder sind da,
//    und jede Aufnahme mit zwei Stimmen sagt, wer ab welcher Sekunde dran ist. Kommt eine neue Geschichte dazu, gilt das von selbst.
// 2. Im Browser: jede dieser Stellen mit den echten Aufnahmen (fünfmal so schnell), dazu „Station 1 testen“, Stopp, altes Gerät, Computerstimme, wenig Bewegung.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..'), A=path.join(R,'app');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const json=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));

// ---------- 1. Daten ----------
const THEMEN=fs.readdirSync(path.join(A,'themen')).filter(t=>fs.existsSync(path.join(A,'themen',t,'tour.json')) && (json('app/themen/'+t+'/tour.json').stimmen||{}).pakete);
const D={}, STREIFEN=[];
ok(['einhorn','piraten','dino','ritter','detektiv'].every(t=>THEMEN.includes(t)), 'Geprüft wird jede Geschichte mit Aufnahmen: '+THEMEN.join(', '));
for(const t of THEMEN){
  const tour=json('app/themen/'+t+'/tour.json'), rollen=json(tour.stimmen.rollen), basis=json(tour.stimmen.pakete.basis.replace('../','')).clips, index=json(tour.stimmen.pakete.index.replace('../','')).basis, start=json('stimmen/pakete/'+t+'-start.json').clips;
  const haupt=tour.figuren.find(f=>f.rolle==='Hauptfigur').id, vorleser=(tour.erzaehler||{}).reihe||[], teile=rollen.teile||{};
  const ctx={window:{}}; require('vm').runInNewContext(fs.readFileSync(path.join(A,'themen',t,'bilder.js'),'utf8'), ctx); const mit=ctx.window.THEMA_BILDER.DATEIEN||[];
  const sprecher=new Set(); Object.values(teile).flat().forEach(x=>sprecher.add(x.rolle)); Object.values(basis).forEach(c=>{ if(c.rolle && c.rolle!=='geraeusch') sprecher.add(c.rolle); });
  const neben=[...sprecher].filter(r=>r!==haupt && !vorleser.includes(r));
  D[t]={tour, basis, teile, haupt, neben};
  const ohne=neben.filter(r=>!((tour.figuren.find(f=>f.id===r)||{}).auftritt));
  ok(!ohne.length, t+': '+(neben.length ? 'jede sprechende Nebenfigur kann auftreten ('+neben.join(', ')+')' : 'keine Nebenfigur spricht selbst')+(ohne.length?' · ohne „auftritt“: '+ohne.join(', '):''));
  const zeit=Object.entries(teile).filter(([k,l])=>{ const c=basis[k], z=c && c.teile; return !(z && z.map(x=>x[0]).join()===l.map(x=>x.rolle).join() && z[0][1]===0 && z.every((x,i)=>!i || x[1]>z[i-1][1]) && /-t$/.test(c.h) && index[k]===c.h && (!start[k] || JSON.stringify(start[k].teile)===JSON.stringify(z))); }).map(([k])=>k);
  ok(!zeit.length, t+': '+Object.keys(teile).length+' Aufnahmen mit zwei Stimmen sagen, wer ab wann spricht'+(zeit.length?' · fehlt: '+zeit.join(', '):''));
  for(const f of tour.figuren.filter(f=>f.auftritt)){
    const a=f.auftritt, streifen=['mund','lider'].filter(k=>a[k]).map(k=>({datei:f.bild.replace(/\.\w+$/,'-'+k+'.webp'), w:a[k].box[2]-a[k].box[0], h:(a[k].box[3]-a[k].box[1]+4)*a[k].stufen}));
    STREIFEN.push(...streifen);
    const l=(a.ecke?[f.bild]:[]).concat(streifen.map(s=>s.datei)), fehlt=l.filter(d=>!fs.existsSync(path.join(A,d)) || !mit.includes(d)).concat(Object.keys(a.imBild||{}).filter(n=>!mit.some(d=>d.endsWith('/bilder/'+n+'.webp'))));
    ok(!fehlt.length && (a.ecke || a.imBild), t+': '+f.name+': Bilder sind da und werden für unterwegs mitgeladen'+(fehlt.length?' · fehlt: '+fehlt.join(', '):''));
  }
}

// ---------- 2. Im Browser ----------
const TEMPO=5, LANGSAM=['dino s5.weg','dino s5.b'];   // „Pieps!“ dauert keine halbe Sekunde
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), FE=[];
  async function auf(t, st, o){
    o=o||{}; const c=await b.newContext({viewport:{width:o.w||390, height:o.h||664}, reducedMotion:o.ruhig?'reduce':'no-preference'});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(/stimmen\/pakete\/.*-(basis|start)\.json/, async r=>{ if(o.ohneTon) return r.abort(); const j=json('stimmen/pakete/'+r.request().url().split('/').pop().split('?')[0]); Object.entries(j.clips).forEach(([k,x])=>{ x.rate=LANGSAM.includes(t+' '+k) ? 1.5 : TEMPO; }); await r.fulfill({contentType:'application/json', body:JSON.stringify(j)}); });
    const p=await c.newPage(); p.on('pageerror',e=>FE.push(t+': '+e.message));
    await p.goto(B+'impressum.html');
    await p.evaluate(([t,st,alt])=>{ const s=[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001,lng:10,name:'O'}));
      if(st){ localStorage.setItem('sj.plan.'+t, JSON.stringify({format:1,thema:t,variante:'a',kinder:6,stationen:s,strecke:900}));
        localStorage.setItem('sj.'+t+'.v1', JSON.stringify(Object.assign({points:s.map(x=>({lat:x.lat,lng:x.lng})),radius:15,showTest:true,autoSag:true,variante:'a',step:0},st))); }
      if(!alt) return;
      return new Promise(ok=>{ const rq=indexedDB.open('sj.'+t,1); rq.onupgradeneeded=()=>rq.result.createObjectStore('clips'); rq.onsuccess=()=>{ const tx=rq.result.transaction('clips','readwrite'), bin=atob(alt.b64), a=new Uint8Array(bin.length); for(let i=0;i<a.length;i++) a[i]=bin.charCodeAt(i);
        tx.objectStore('clips').put({type:'audio/mpeg', buf:a.buffer, rate:1, h:alt.h, rolle:alt.rolle}, alt.key); tx.oncomplete=()=>{ rq.result.close(); ok(); }; }; });
    }, [t,st,o.alt||null]);
    await p.goto(B+'spiel.html?thema='+t+(st?'':'&test=1')+(t==='detektiv'?'&probe=1':''));
    await p.waitForFunction(()=>window.__zs && window.__BILDER && document.querySelector('#btn-speak'), null, {timeout:20000});
    if(D[t].tour.figuren.find(f=>f.id===D[t].haupt).modell) await p.waitForFunction(()=>window.Funkel3D && Funkel3D.zustand().bilder>3, null, {timeout:20000});
    // Mitschreiben, wer gerade zu sehen ist und wessen Mund sich bewegt
    await p.evaluate(()=>{ window.LOG=[]; const $=i=>document.getElementById(i), stufe=e=>e && e.getAttribute('visibility')==='visible' ? 1 : 0; let alt=null;
      setInterval(()=>{ const k=$('kaka'), e=$('spiegel-ecke'), da=k.classList.contains('da'), sv=da && k.querySelector('svg.kk:not([hidden])'), im=document.querySelector('#mirror-pic svg.nb-spricht'), F=window.Funkel3D && Funkel3D.zustand();
        const j={neben:sv?sv.getAttribute('data-figur'):'', bild:im?(im.querySelector('.nb-mund')?'mund':'wackelt'):'', haupt:F?F.modus:'', gross:e.classList.contains('funkel-gross'), ton:$('mirror').classList.contains('spricht')};
        const s=JSON.stringify(j); if(s!==alt){ alt=s; LOG.push(Object.assign(j,{mund:0, stufe:0, links:0, rechts:0})); } const z=LOG[LOG.length-1];
        z.mund+=stufe(sv ? sv.querySelector('.kk-mund-innen') : im && im.querySelector('.kk-mund-innen')); if(F){ z.ende=F.stufe; if(z.n>12) z.stufe=Math.max(z.stufe, F.stufe); } z.n=(z.n||0)+1;
        if(sv && z.n>25){ const r=sv.getBoundingClientRect(); z.links=r.left; z.rechts=r.right; z.breit=r.width/e.getBoundingClientRect().width; }
        if(im && im.style.transform) z.bewegt=true; }, 16); });
    p.fertig=()=>p.waitForFunction(()=>{ const l=LOG[LOG.length-1]; if(LOG.some(x=>x.ton) && !l.ton && !l.neben && !document.querySelector('.kaka.da')) window.STILL=window.STILL||performance.now(); else window.STILL=0; return window.STILL && performance.now()-window.STILL>1500; }, null, {timeout:40000, polling:60});
    p.log=()=>p.evaluate(()=>LOG);
    return p;
  }
  const wartenAuf=(p, k)=>p.waitForFunction(k=>{ return new Promise(ok=>{ const d=indexedDB.open(k[0],1); d.onsuccess=()=>{ const g=d.result.transaction('clips').objectStore('clips').get(k[1]); g.onsuccess=()=>{ d.result.close(); ok(!!(g.result && (!k[2] || g.result.h===k[2]))); }; }; }); }, k, {timeout:20000, polling:150});
  const folge=(l,f)=>{ const o=[]; l.map(f).forEach(x=>{ if(x && o[o.length-1]!==x) o.push(x); }); return o.join(' → '); };

  // Bildstreifen passen zu den Kästen in tour.json; an jedem Wechsel ist in der Aufnahme wirklich eine Pause, danach kommt wieder Ton
  { const p=await b.newPage(); await p.goto(B+'impressum.html');
    const falsch=await p.evaluate(async l=>{ const o=[]; for(const s of l){ const i=new Image(); i.src=s.datei; await i.decode(); if(i.naturalWidth!==s.w || i.naturalHeight!==s.h) o.push(s.datei+' '+i.naturalWidth+'×'+i.naturalHeight); } return o; }, STREIFEN);
    ok(STREIFEN.length>=3 && !falsch.length, 'Mund- und Lidstreifen haben die Maße aus tour.json ('+STREIFEN.length+')'+(falsch.length?' · '+falsch.join(', '):''));
    for(const t of THEMEN) for(const k of Object.keys(D[t].teile)){ const c=D[t].basis[k]; if(!c.teile) continue;
      const m=await p.evaluate(async ([b64,teile])=>{ const bin=atob(b64), a=new Uint8Array(bin.length); for(let i=0;i<a.length;i++) a[i]=bin.charCodeAt(i); const s=await new OfflineAudioContext(1,44100,44100).decodeAudioData(a.buffer), d=s.getChannelData(0);
        const laut=(v,b)=>{ let x=0,n=0; for(let i=Math.floor(v*s.sampleRate);i<Math.min(d.length,b*s.sampleRate);i++){ x+=d[i]*d[i]; n++; } return Math.sqrt(x/Math.max(1,n)); }, ganz=laut(0,s.duration);
        return teile.slice(1).map(x=>x[1]<s.duration && laut(x[1],x[1]+.25)<ganz*.12 && laut(x[1]+.25,x[1]+1.2)>ganz*.25); }, [c.b64, c.teile]);
      ok(m.length && m.every(Boolean), t+' '+k+': Der Wechsel liegt in der Pause zwischen den Stimmen ('+c.teile.map(x=>x[0]+' ab '+x[1]+' s').join(', ')+')'); }
    await p.close(); }

  const wer=x=>x.neben ? x.neben : x.bild ? 'Bild' : x.haupt==='spricht' && x.gross ? 'Haupt' : '';
  const FAELLE=[
    ['ritter','s2.weg',{idx:2,phase:'seek'}, l=>{ const r=l.filter(x=>x.neben==='rupert'&&x.ton);
      ok(folge(l,wer)==='Haupt → rupert', 'Ritter, Weg zu Station 3: Dodo fragt, dann erscheint Rupert ('+folge(l,wer)+')');
      ok(r.length && r.some(x=>x.mund>5) && r.every(x=>x.haupt==='hoert' && !x.gross && x.stufe===0), 'Ritter, Weg zu Station 3: Ruperts Schnabel bewegt sich, Dodo hört mit geschlossenem Mund zu');
      ok(r.some(x=>x.rechts>0 && x.links>=0 && x.rechts<=390 && x.breit>.5), 'Ritter, Weg zu Station 3: Rupert ist groß und auf dem Handy ganz im Bild'); }],
    ['ritter','s6.f2',{idx:6,phase:'scene',step:2}, l=>{ const r=l.filter(x=>x.bild);
      ok(folge(l,wer)==='Bild → Haupt' && !l.some(x=>x.neben), 'Ritter, Station 7: Rupert spricht auf dem Bild, kommt nicht ein zweites Mal dazu ('+folge(l,wer)+')');
      ok(r.some(x=>x.mund>5 && x.bild==='mund') && r.every(x=>x.haupt==='hoert' && x.stufe===0), 'Ritter, Station 7: Schnabel auf dem Bild bewegt sich, Dodo hört zu'); }],
    ['dino','s5.weg',{idx:5,phase:'seek'}, l=>{
      ok(!l.some(x=>x.neben||x.bild), 'Dino, Weg zu Station 6: Pieps bleibt geheim, zu sehen ist sie nicht');
      ok(/^(still → )?spricht → hoert → spricht$/.test(folge(l,x=>x.ton&&x.haupt)) && l.filter(x=>x.haupt==='hoert').every(x=>x.gross && !x.ende), 'Dino, Weg zu Station 6: Bei „Pieps!“ lauscht Knochenfeld und bewegt nicht den Mund'); }],
    ['dino','s5.b',{idx:5,phase:'scene',step:1}, l=>{
      ok(/Haupt → Bild → Haupt$/.test(folge(l,wer)) && l.some(x=>x.bild==='wackelt' && x.bewegt) && !l.some(x=>x.neben), 'Dino, Station 6: Bei „Pieps!“ wackelt das Ei ('+folge(l,wer)+')'); }],
    ['dino','s6.f2',{idx:6,phase:'scene',step:2}, l=>{ const r=l.filter(x=>x.bild);
      ok(folge(l,wer)==='Haupt → Bild → Haupt' && r.some(x=>x.mund>3) && r.every(x=>x.haupt==='hoert') && !l.some(x=>x.neben), 'Dino, Station 7: Pieps spricht im Nest selbst, Knochenfeld hört zu ('+folge(l,wer)+')'); }],
    ['detektiv','s0.b',{idx:0,phase:'scene'}, l=>ok(l.some(x=>x.neben==='schnuffel'), 'Detektiv, Station 1: Zu „Wuff!“ erscheint Schnuffel')],
    ['detektiv','s3.antwort',{idx:3,phase:'scene',step:1}, l=>ok(l.some(x=>x.neben==='schnuffel'), 'Detektiv, Station 4: Zu „Wuff, wuff!“ erscheint Schnuffel')],
    ['detektiv','s6.weg',{idx:6,phase:'seek'}, l=>ok(folge(l,x=>x.neben || (x.ton&&x.gross?'Haupt':''))==='Haupt → schnuffel → Haupt', 'Detektiv, Weg zu Station 7: Krümel, Schnuffel, Krümel')],
    ['detektiv','s6.f2',{idx:6,phase:'scene',step:2}, l=>ok(folge(l,x=>x.neben || (x.ton&&x.gross?'Haupt':''))==='Haupt → schnuffel', 'Detektiv, Station 7: „Das sage ich doch die ganze Zeit!“ sagt Schnuffel')],
    // bleibt, wie es war
    ['piraten','s6.f0',{idx:6,phase:'scene',step:0}, l=>ok(folge(l,wer)==='Haupt', 'Piraten, Station 7: Kringel macht Kniffel selbst nach, niemand kommt dazu ('+folge(l,wer)+')')]
  ];
  const eins=async([t,k,st,pruefe])=>{ const p=await auf(t,st); await wartenAuf(p,['sj.'+t,k,D[t].basis[k].h]); await p.waitForTimeout(150); await p.click('#btn-speak'); await p.fertig(); const l=await p.log(); pruefe(l);
    if(l[l.length-1].neben || l[l.length-1].bild) ok(false, t+' '+k+': Am Ende steht noch jemand da'); await p.context().close(); };

  const RUPERT=D.ritter.basis['s0.b'];
  const LAEUFE=FAELLE.map(f=>()=>eins(f)).concat([
    // „Station 1 testen“ (so hat Felix es gesehen): Zauberbuch wecken, Dodo begrüßt, Rupert nennt das Rezept, Dodo übernimmt
    async()=>{ const p=await auf('ritter',null,{w:1000,h:700}); await wartenAuf(p,['sj.ritter','s0.b',RUPERT.h]); await p.click('#btn-main'); await p.waitForFunction(()=>LOG.some(x=>x.neben==='rupert'), null, {timeout:20000}).catch(()=>{}); await p.fertig();
      const l=await p.log(); ok(/Haupt → rupert → Haupt$/.test(folge(l,wer)) && l.some(x=>x.neben==='rupert' && x.mund>5), '„Station 1 testen“, Ritter: Dodo, dann Rupert, dann wieder Dodo ('+folge(l,wer)+')'); await p.context().close(); },
    // Randfall: Stopp mitten in Ruperts Satz
    async()=>{ const p=await auf('ritter',{idx:2,phase:'seek'}); await wartenAuf(p,['sj.ritter','s2.weg',D.ritter.basis['s2.weg'].h]); await p.click('#btn-speak'); const da=await p.waitForFunction(()=>LOG[LOG.length-1].neben==='rupert', null, {timeout:15000}).then(()=>true,()=>false);
      await p.click('#btn-nochmal'); await p.waitForTimeout(700);
      const z=await p.evaluate(()=>({weg:document.getElementById('kaka').hidden, klasse:document.getElementById('spiegel-ecke').className, modus:Funkel3D.zustand().modus})); ok(da && z.weg && !/neben-da|funkel-gross/.test(z.klasse.replace(/funkel-gross/,'')) && z.modus==='still', 'Stopp mitten im Satz: Rupert geht sofort, Dodo ist still'); await p.context().close(); },
    // Randfall: Gerät mit der älteren Aufnahme ohne Zeiten (gleicher Ton): holt die neue von selbst
    async()=>{ const alt={key:'s2.weg', b64:D.ritter.basis['s2.weg'].b64, h:D.ritter.basis['s2.weg'].h.replace('-t',''), rolle:'dodo'}; const p=await auf('ritter',{idx:2,phase:'seek'},{alt}); let neu=true; await wartenAuf(p,['sj.ritter','s2.weg',D.ritter.basis['s2.weg'].h]).catch(()=>{ neu=false; });
      await p.waitForTimeout(150); await p.click('#btn-speak'); await p.fertig(); const l=await p.log(); ok(neu && alt.h!==D.ritter.basis['s2.weg'].h && l.some(x=>x.neben==='rupert'), 'Gerät mit älterer Aufnahme: holt die neue Fassung, Rupert erscheint'); await p.context().close(); },
    // Randfall: keine Aufnahme da (kein Netz): eine Computerstimme, eine Figur, kein Fehler
    async()=>{ const p=await auf('ritter',{idx:2,phase:'seek'},{ohneTon:true}); await p.click('#btn-speak'); await p.waitForTimeout(900); const l=await p.log(); ok(!l.some(x=>x.neben||x.bild), 'Ohne Aufnahme (Computerstimme): Dodo spricht allein, kein Fehler'); await p.context().close(); },
    // Randfall: „weniger Bewegung“: Rupert kommt ohne Hereinhüpfen, das Bild an Station 7 bleibt ruhig, nur der Schnabel geht
    async()=>{ const p=await auf('ritter',{idx:6,phase:'scene',step:2},{ruhig:true}); await wartenAuf(p,['sj.ritter','s6.f2',D.ritter.basis['s6.f2'].h]); await p.waitForTimeout(150); await p.click('#btn-speak'); await p.fertig(); const l=await p.log(); ok(l.some(x=>x.bild && x.mund>5) && !l.some(x=>x.bewegt), '„Weniger Bewegung“: nur der Schnabel bewegt sich, das Bild steht still'); await p.context().close(); },
    // Party, Karte „Dodo kennt …“, „Mit Geschichte“: derselbe Satz, dieselbe Regel
    async()=>{ const c=await b.newContext({viewport:{width:393,height:852}}); await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co',key:'anon'}; const P=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ this.playbackRate=4; return P.call(this); }; });
      await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort()); const p=await c.newPage(); p.on('pageerror',e=>FE.push('party: '+e.message));
      await p.goto(B+'impressum.html'); await p.evaluate(()=>{ localStorage.setItem('sj.plan.ritter', JSON.stringify({format:1,thema:'ritter',variante:'c',kinder:7,stationen:[],strecke:0})); });
      await p.goto(B+'party.html?thema=ritter&neu=1'); await p.waitForSelector('#name'); await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+10*864e5).toISOString().slice(0,10)); await p.click('#weiter');
      await p.waitForSelector('.namen-pille'); await p.click('.namen-pille'); await p.waitForSelector('.nm-funkel.bereit', {timeout:15000});
      await p.evaluate(()=>{ window.LOG=[]; const k=document.createElement('button'); k.setAttribute('data-namen-ganz','gruss'); k.id='probe'; k.textContent='▶'; document.getElementById('namen-karte').appendChild(k);
      setInterval(()=>{ const r=document.querySelector('.nm-neben.da'), z=Funkel3D.zustand(), s=(r?'rupert':'')+'/'+z.modus; if(LOG[LOG.length-1]!==s) LOG.push(s); }, 20); });
      await p.evaluate(()=>document.getElementById('probe').click());
      await p.waitForFunction(()=>LOG.includes('/spricht') && document.querySelector('.nm-buehne.spricht')===null && LOG[LOG.length-1]==='/still', null, {timeout:30000}).catch(()=>{});
      const l=(await p.evaluate(()=>LOG)).filter(x=>x!=='/still'); ok(l.join(' → ')==='/spricht → rupert/hoert → /spricht', 'Party, „Mit Geschichte“: Dodo, Rupert, Dodo ('+l.join(' → ')+')'); await c.close(); }
  ]);
  await Promise.all([0,1,2,3,4,5].map(async()=>{ while(LAEUFE.length) await LAEUFE.shift()(); }));   // sechs zugleich

  ok(!FE.length, 'keine Skriptfehler'+(FE.length?': '+FE.join(' | '):''));
  await b.close(); console.log(fehler ? fehler+' FEHLER' : 'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
