// Trailer je Schatzsuche (UNICORN-357, HPM-2 A10, Drehbuch HPM-16). Tafeln je Thema: UNICORN-405.
// 1. Datei und Daten: app/themen/<thema>/trailer-3a.mp4 (720 × 1280, 35 bis 45 s) mit Vorschaubild; trailer-3a.json (beim Bau von
//    stimmen/trailer.cjs geschrieben) hat dieselben Tafeln wie die Rechnung aus den Daten (stimmen/trailer-daten.cjs). Weicht sie ab,
//    hat sich der Steckbrief oder ein Weg geändert: neu bauen mit `node stimmen/trailer.cjs <thema>`.
//    Alle Schatzsuchen haben dieselben sechs Tafeln in derselben Reihenfolge, mit Schatzkarte und Wegkarten (UNICORN-491, Felix 28.12.).
// 2. App: In der Übersicht und auf der Seite des Abenteuers startet der Abspiel-Knopf den Trailer hochkant über allem; nichts verschiebt
//    sich (E3); ein Tipp schließt ihn, danach hat der Hauptknopf den Fokus. Fehlt die Datei, spielt die Hörprobe, ohne Fehlermeldung.
//    Themen ohne Trailer behalten die Hörprobe. Messen: trailer_started, trailer_progress (25, 50, 75), trailer_completed, je mit thema.
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js')), {daten3}=require(W('stimmen/trailer-daten.cjs'));

const katalog=J('app/themen/index.json').themen, mit=katalog.filter(t=>t.trailer);
// Jedes Thema mit Drehbuch (stimmen/trailer/fassung3/<thema>.json) wird geprüft, nicht nur das Einhorn (UNICORN-405)
const daten=id=>daten3(id, 'a');
const buecher=fs.readdirSync(W('stimmen/trailer/fassung3')).filter(x=>/^[a-z0-9-]+\.json$/.test(x)).map(x=>x.replace('.json','')).sort();
ok(mit.length>0 && mit.every(t=>buecher.includes(t.id)), 'Trailer im Katalog ('+mit.map(t=>t.id).join(', ')+') haben je ein Drehbuch ('+buecher.join(', ')+')');
// Tafel 2 je Thema: Bilder aus dem eigenen bilder.js (HPM-2 C1, H2), beim Einhorn wie bisher
const EINHORN_BILDER=['hufe','erdbeere','horn','bau'];
// Das vierte Bild ist der Schatz und steht auf der Tafel zuerst und groß (UNICORN-496, Felix 28.12.: „klar, was der Schatz ist“)
const aufTafel=b=>b.slice(3,4).concat(b.slice(0,3)).join();
function bilderVon(id){ const box={window:{}}; box.window.window=box.window; require('vm').runInNewContext(R('app/themen/'+id+'/bilder.js'), box); return Object.keys((box.window.THEMA_BILDER||{}).PIC||{}); }
for(const id of buecher){
  const buch=J('stimmen/trailer/fassung3/'+id+'.json');
  if(id==='einhorn'){ ok(!buch.bilder || JSON.stringify(buch.bilder)===JSON.stringify(EINHORN_BILDER), 'einhorn: Tafel 2 mit Hufen, Erdbeere, Horn, Regenbogen'); continue; }
  const da=bilderVon(id), b=buch.bilder||[];
  ok(b.length===4 && b.every(x=>da.includes(x)), id+': Tafel 2 hat vier Bilder aus themen/'+id+'/bilder.js ('+b.join(', ')+')');
}
// „vorn“ bleibt durchsichtig, auch wenn basis.css html[data-thema] einfärbt; sonst deckt die Leiste Bild und Figur zu (UNICORN-401)
ok(/html,body,html\[data-thema\]\{[^}]*background:transparent/.test(R('stimmen/trailer-tafel.html')), 'Tafel: Schicht „vorn“ ist bei jedem Thema durchsichtig');
// Einheitlich: jede spielbare Schatzsuche hat einen Trailer, alle mit denselben Tafeln, gleichen Überschriften und gleicher Form der Zahlen
{
  const spielbar=katalog.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten'), form=t=>daten(t.id).tafeln.map(x=>[x.art, x.kopf||'', !!x.bild, (x.chips||[]).map(c=>c.replace(/\d+/g,'n'))]);
  ok(spielbar.every(t=>/trailer-3a\.mp4$/.test(t.trailer||'')), 'Alle Schatzsuchen im Katalog zeigen den Trailer nach demselben Muster ('+spielbar.map(t=>t.id+' '+t.trailerSek+' s').join(', ')+')');
  ok(new Set(spielbar.map(t=>JSON.stringify(form(t)))).size===1, 'Gleiche Tafeln, Überschriften und Angaben in allen Trailern ('+form(spielbar[0]).map(x=>x[1]||x[0]).join(' · ')+')');
  for(const t of spielbar){ const a=daten(t.id), pa=a.tafeln.find(x=>x.art==='papier'), ch=pa.chips;
    ok(ch[1]===a.aufwand.papier.vorbereiten[0]+' Min. vorbereiten' && ch[2]===a.aufwand.ablaufenMin+' Min. ablaufen und verstecken' && !/\b90\b|aufbauen/.test(JSON.stringify(a.tafeln)), t.id+': zwei getrennte Zeiten, kein „bis 90 Min. aufbauen“ ('+ch.join(' · ')+')');
    ok(fs.existsSync(W('app/'+t.trailerBild)), t.id+': Vorschaubild liegt da'); }
  const alt=alleDateien('app').concat(alleDateien('start'), alleDateien('einhorn'), alleDateien('piraten'), alleDateien('dino'), alleDateien('ritter'), ['index.html']).filter(p=>/themen\/(einhorn|piraten|dino|ritter)\/trailer\.mp4/.test(R(p)));
  ok(!alt.length, 'Keine Seite verweist mehr auf einen Trailer in alter Fassung'+(alt.length?' ('+alt.join(', ')+')':''));
}

// Fassung 3 (UNICORN-415): Planung Schritt für Schritt. Fassung A ohne, Fassung B mit Druckmappe. Beide liegen fertig da, im Katalog steht
// Fassung A, seit Felix am 26.12. „A passt“ sagte (Einhorn; andere Themen erst nach ihrem „passt“); Fassung B ist nirgends verlinkt, bis verkauft wird (UNICORN-416).
const F3=fs.existsSync(W('stimmen/trailer/fassung3')) ? fs.readdirSync(W('stimmen/trailer/fassung3')).filter(x=>/^[a-z0-9-]+\.json$/.test(x)).map(x=>x.replace('.json','')) : [];
const ART3=['geschichte','ziel','geraet','ort','material','papier','vorher','partytag','druckmappe','start'];
function alleDateien(d, l=[]){ for(const x of fs.readdirSync(W(d), {withFileTypes:true})){ const p=d+'/'+x.name; if(x.isDirectory()){ if(!/node_modules|^\./.test(x.name)) alleDateien(p, l); } else if(/\.(html|js|cjs|mjs|json|css|webmanifest|xml|txt)$/.test(x.name)) l.push(p); } return l; }
for(const id of F3){
  const buch=J('stimmen/trailer/fassung3/'+id+'.json'), eintrag=katalog.find(t=>t.id===id), sb=S.schatzsuche((()=>{ const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console}; require('vm').runInNewContext(R('app/party.js'), box); return box.Party; })(), J('app/themen/'+id+'/tour.json'), eintrag);
  ok(buch.regie.replace(/\[[^\]]*\]\s*/g,'').trim()===buch.saetze.map(x=>x.text).join(' '), id+' Fassung 3: Aufnahme-Text ohne Regie-Marken = Sätze');
  ok(buch.zeiten.length===buch.saetze.length && buch.zeiten.every((z,i)=>z[0]<z[1] && (!i || buch.zeiten[i-1][1]<=z[0])), id+' Fassung 3: eine Zeit je Satz, der Reihe nach');
  ok(!/\d/.test(buch.saetze.filter(x=>!['geschichte','ziel','geraet','start'].includes(x.id)).map(x=>x.text).join(' ').replace(/drei Minuten/, '')), id+' Fassung 3: gesprochen nur Angaben, die für alle Schatzsuchen stimmen (keine Zahlen außer „drei Minuten“ planen)');
  ok((buch.fassungen||{}).a && (id==='einhorn')===!!buch.fassungen.b, id+' Fassung 3: Fassung A im Drehbuch, B mit Druckmappe nur beim Einhorn, bis verkauft wird (UNICORN-416)');
  for(const f of Object.keys(buch.fassungen)){
    const name='trailer-3'+f, mp4=W('app/themen/'+id+'/'+name+'.mp4'), d=daten3(id, f), T=d.tafeln, art=T.map(t=>t.art), max=f==='a' ? 45 : 90;   // A seit 28.12. kurz (Felix: „ja kürzen“, UNICORN-486), B bleibt lang, bis verkauft wird
    ok(fs.existsSync(mp4) && fs.existsSync(W('app/themen/'+id+'/'+name+'.json')), id+' '+f.toUpperCase()+': '+name+'.mp4 und .json liegen da');
    if(!fs.existsSync(mp4)) continue;
    const info=J('app/themen/'+id+'/'+name+'.json'), kb=fs.statSync(mp4).size/1024;
    ok(kb<=8*1024, id+' '+f.toUpperCase()+': höchstens 8 MB ('+Math.round(kb)+' KB)');
    ok(info.sekunden<=max && info.sekunden>=35, id+' '+f.toUpperCase()+': höchstens '+max+' Sekunden ('+info.sekunden+')');
    try{
      const x=JSON.parse(execFileSync('ffprobe', ['-v','error','-show_entries','stream=width,height,codec_type:format=duration','-of','json', mp4]).toString()), v=x.streams.find(s=>s.codec_type==='video');
      ok(v.width===720 && v.height===1280 && x.streams.some(s=>s.codec_type==='audio') && Math.abs(+x.format.duration-info.sekunden)<0.3, id+' '+f.toUpperCase()+': 720 × 1280 mit Ton, Länge wie '+name+'.json');
    }catch(e){ console.log('—    ffprobe fehlt, Bildgröße nicht geprüft'); }
    ok(JSON.stringify(info.tafeln)===JSON.stringify(T), id+' '+f.toUpperCase()+': Tafeln im Video = Rechnung aus den Daten (sonst neu bauen: node stimmen/trailer.cjs '+id+' '+f+')');
    ok(art.slice(0,3).join()==='geschichte,ziel,geraet' && art[art.length-1]==='start' && art.every((a,i)=>!i || ART3.indexOf(art[i-1])<ART3.indexOf(a)), id+' '+f.toUpperCase()+': die ersten drei Tafeln vorn, Start am Ende ('+art.join(', ')+')');
    ok(art.includes('druckmappe')===(f==='b'), id+' '+f.toUpperCase()+': Druckmappe '+(f==='b'?'nur hier':'fehlt'));
    ok(art.includes('papier')===!!eintrag.papier, id+' '+f.toUpperCase()+': Tafel „Ohne Tablet“ genau dann, wenn es „Auf Papier“ gibt');
    // Zahlen je Weg wie im Steckbrief: Zeit = der höhere Wert von drinnen und draußen, Material nur als grobe Spanne (HPM-2 A8, A10, F6)
    if(f==='a'){ const o=T.find(t=>t.art==='ort'), pa=T.find(t=>t.art==='papier');   // kurze Fassung: sechs Tafeln wie in A10, Karten im Bild, Zahlen aus dem Steckbrief
      ok(art.join()==='geschichte,ziel,geraet,ort,papier,start', id+' A: sechs Tafeln ('+art.join(', ')+')');
      ok([o,pa].every(t=>t.bild && fs.existsSync(path.join(W('app'), t.bild))), id+' A: Route und Papier zeigen Schatzkarte und Wegkarten');
      ok(o.chips.join()==='etwa '+sb.aufwand.planenMin+' Min. planen' && pa.chips[0]==='Material 0 €' && sb.kosten.material.papier===undefined || !sb.kosten.material.papier, id+' A: Minuten und Material wie im Steckbrief ('+o.chips.concat(pa.chips).join(' · ')+')'); }
    if(f==='b'){
    const mat=T.find(t=>t.art==='material'), wege=mat.gruppen[0].wege, V=sb.aufwand.vorbereitenMin, K=sb.kosten.material;
    const zeitSb=w=>{ const m=[Math.max(V[w].drinnen[0], V[w].draussen[0]), Math.max(V[w].drinnen[1], V[w].draussen[1])]; return (m[0]===m[1] ? m[0] : m[0]+' bis '+m[1])+' Min.'; };
    const grob=x=>!x ? '0 €' : 'rund '+Math.ceil(x/10)*10+' €';
    ok(wege.every(w=>w.zeit===zeitSb(w.id)), id+' '+f.toUpperCase()+': Tafel 5, Zeit je Weg = Steckbrief ('+wege.map(w=>w.name+' '+w.zeit).join(', ')+')');
    ok(wege.every(w=>w.preis===(w.id==='gemischt' && K.gemischt ? '0 bis ' : '')+grob(K[w.id])) && wege.every(w=>!/\d+[,.]\d|\d+ €/.test(w.preis.replace(/^0 €$/, '').replace(/rund \d+0 €/, ''))), id+' '+f.toUpperCase()+': Tafel 5, Material je Weg als grobe Spanne aus dem Steckbrief ('+wege.map(w=>w.preis).join(', ')+')');
    const vorher=T.find(t=>t.art==='vorher');
    ok(vorher.jeWeg.filter(w=>w.name!=='Auf Papier').every(w=>w.zeit===wege.find(x=>x.name===w.name).zeit), id+' '+f.toUpperCase()+': Tafel „Vorher“ nennt dieselbe Zeit je Weg');
    ok(/^Nur Material, ohne Versand\./.test(mat.text) && mat.klein.startsWith(eintrag.preis==='Kostenlos' ? 'Die Tour in der App: kostenlos.' : 'Die Tour in der App: vorerst kostenlos, später mit Preis.'), id+' '+f.toUpperCase()+': Tafel 5 sagt „Nur Material, ohne Versand“ und das Preis-Wort der Tour');
    }
    const dm=T.find(t=>t.art==='druckmappe');
    ok(!dm || !/€|\d/.test([dm.kopf, dm.text, dm.klein, dm.sagt].join(' ')), id+' '+f.toUpperCase()+': Druckmappe ohne Preis (STRAT-8)');
    ok(T.every(t=>(t.text||t.knopf) && t.sagt && t.sagt.length>10), id+' '+f.toUpperCase()+': jede Tafel hat Text und einen Satz der Figur');
    ok(!/iPad|Gratis|Download|Offline|Druckpaket|Einkaufsliste|Bestellliste|Helfer/i.test(JSON.stringify(T)), id+' '+f.toUpperCase()+': keine Wörter der Sperrliste');
    ok(T[T.length-1].knopf===(R(id==='einhorn' ? 'app/landing.html' : id+'/index.html').match(/data-hauptknopf>([^<]+)</)||[])[1], id+' '+f.toUpperCase()+': Hauptknopf wie auf der Landingpage');
  }
  // Der Schatz (UNICORN-496): Die Figur sagt ihn im ersten Satz, die Tafel nennt ihn und was die Kinder dafür sammeln
  { const z=buch.saetze.find(x=>x.id==='ziel'), t=daten3(id,'a').tafeln.find(x=>x.art==='ziel');
    ok(/^Der Schatz (ist|sind) mein/.test(z.text) && t.kopf==='Das ist der Schatz' && t.text===buch.texte.ziel && /^Dafür sammeln die Kinder /.test(t.klein), id+': Der Trailer sagt, was der Schatz ist („'+t.text+'“)'); }
  // Ein Satz einzeln neu aufgenommen (Feld „aufnahme“, UNICORN-415 26.12.): eigene Datei, Regie = Satz, Zeit in der Datei
  buch.saetze.filter(x=>x.aufnahme).forEach(x=>{ const n=x.aufnahme;
    ok(fs.existsSync(W(n.datei)) && n.zeit[0]<n.zeit[1] && n.regie.replace(/\[[^\]]*\]\s*/g,'').trim()===x.text, id+' Fassung 3: Satz „'+x.id+'“ neu aufgenommen, Datei da, Regie = Satz'); });
  // Katalog: Fassung A erst nach Felix' „passt“ (Einhorn: 26.12.), dann mit ihrer Länge; Fassung B nie, bis verkauft wird
  const a3=W('app/themen/'+id+'/trailer-3a.json');
  ok(!/trailer-3b/.test(JSON.stringify(eintrag)) && (!/trailer-3/.test(JSON.stringify(eintrag)) || (eintrag.trailer==='themen/'+id+'/trailer-3a.mp4' && fs.existsSync(a3) && eintrag.trailerSek===Math.round(J('app/themen/'+id+'/trailer-3a.json').sekunden))), id+' Fassung 3: Katalog nennt höchstens Fassung A, mit ihrer Länge ('+eintrag.trailer+', '+eintrag.trailerSek+' s)');
  ok(eintrag.trailer==='themen/'+id+'/trailer-3a.mp4', id+': Fassung A steht im Katalog');
  const links=alleDateien('app').concat(fs.readdirSync(W('.')).filter(x=>/\.html$/.test(x))).filter(p=>!/\/trailer-3[ab]\.json$/.test(p)).filter(p=>/trailer-3b/.test(R(p)));
  ok(!links.length, id+' Fassung B ist nirgends verlinkt'+(links.length?' · '+links.join(', '):''));
}

(async()=>{
  const { chromium } = require('playwright');
  const b=await chromium.launch();
  async function seite(fehlt){
    const c=await b.newContext({viewport:{width:390, height:844}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    if(fehlt) await c.route(/trailer(-3a)?\.mp4/, r=>r.fulfill({status:404, body:''}));
    await c.addInitScript(()=>{ window.gemessen=[]; window.marketer={track:(n,p)=>window.gemessen.push([n,p])}; });
    const p=await c.newPage(), fehler=[]; p.on('pageerror', e=>fehler.push(e.message)); return {c, p, fehler};
  }
  // Tafeln je Thema (UNICORN-405): Farbwelt des Themas, eigene Bilder, Regenbogen-Bogen nur beim Einhorn
  {
    const c=await b.newContext({viewport:{width:720, height:1280}}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const T=B.replace(/app\/$/, 'stimmen/trailer-tafel.html');
    async function tafel(id, n){
      const p=await c.newPage(), geladen=[], fehler=[]; p.on('request', q=>geladen.push(q.url())); p.on('pageerror', e=>fehler.push(e.message));
      await p.addInitScript(d=>{ window.TRAILER=d; }, daten(id)); await p.goto(T+'?tafel='+n+'&schicht=beide'); await p.waitForLoadState('networkidle');
      const x=await p.evaluate(()=>{ const cs=getComputedStyle(document.documentElement), pics=[...document.querySelectorAll('.pics [data-bild]')];
        return {thema:document.documentElement.getAttribute('data-thema'), akzent:cs.getPropertyValue('--akzent').trim(), bg:cs.getPropertyValue('--bg').trim(),
          bogen:document.querySelectorAll('.bogen').length, schmuck:document.querySelectorAll('.schmuckleiste').length, schatz:(()=>{ const e=document.querySelector('.der-schatz'), k=document.querySelector('.pics div:not(.der-schatz)'); return e && k ? {bild:e.dataset.bild, mal:e.getBoundingClientRect().width/k.getBoundingClientRect().width, kopf:(document.querySelector('.kopf')||{}).textContent} : null; })(), bilder:pics.map(d=>d.dataset.bild), voll:pics.every(d=>d.querySelector('svg')),
          figur:[...document.images].every(i=>i.complete && i.naturalWidth>0)}; });
      await p.close(); return Object.assign(x, {geladen, fehler});
    }
    const gross=(s, b)=>!!s && s.bild===b[3] && s.mal>=3 && s.kopf==='Das ist der Schatz';
    const e1=await tafel('einhorn', 1), e2=await tafel('einhorn', 2);
    ok(!e1.thema && e1.bogen===1 && !e1.schmuck && e1.figur && e2.bilder.join()===aufTafel(EINHORN_BILDER) && e2.voll && gross(e2.schatz, EINHORN_BILDER), 'einhorn: Farben, Bogen und Bilder wie bisher, der Regenbogen groß als Schatz');
    for(const id of buecher.filter(x=>x!=='einhorn')){
      const t1=await tafel(id, 1), t2=await tafel(id, 2), t6=await tafel(id, 6), alle=[t1, t2, t6], buch=J('stimmen/trailer/fassung3/'+id+'.json');
      ok(alle.every(x=>x.thema===id && x.akzent!==e1.akzent && x.bg!==e1.bg), id+': Farbwelt des Themas, kein Einhorn-Lila ('+t1.akzent+' auf '+t1.bg+')');
      ok(alle.every(x=>!x.bogen), id+': kein Regenbogen-Bogen');
      ok(t1.schmuck===1 && t6.schmuck===1, id+': Schmuckform in der Leiste auf Tafel 1 und 6');
      ok(t2.bilder.join()===aufTafel(buch.bilder) && t2.voll && gross(t2.schatz, buch.bilder) && !t2.bilder.some(x=>EINHORN_BILDER.includes(x)), id+': Tafel 2 mit eigenen Bildern, der Schatz zuerst und groß ('+t2.bilder.join(', ')+')');
      ok(alle.every(x=>!x.geladen.some(u=>/themen\/einhorn\//.test(u)) && x.figur), id+': lädt nichts vom Einhorn, Figur ist da');
      { const p=await c.newPage(); await p.addInitScript(d=>{ window.TRAILER=d; }, daten(id)); await p.goto(T+'?tafel=1&schicht=vorn'); await p.waitForLoadState('networkidle');
        const hg=await p.evaluate(()=>[document.documentElement, document.body].map(e=>getComputedStyle(e).backgroundColor)); await p.close();
        ok(hg.every(x=>x==='rgba(0, 0, 0, 0)'), id+': Schicht „vorn“ ist durchsichtig, verdeckt Titel und Bilder nicht ('+hg.join(', ')+')'); }
      ok(alle.every(x=>!x.fehler.length), id+': Tafeln ohne Skriptfehler'+(alle.find(x=>x.fehler.length)?' · '+alle.find(x=>x.fehler.length).fehler[0]:''));
    }
    await c.close();
  }
  const lage=(p, sel)=>p.evaluate(s=>{ const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; }, sel);

  // Übersicht
  {
    const {c, p, fehler}=await seite();
    await p.goto(B+'#/'); await p.waitForSelector('[data-probe="einhorn"]');
    const k=p.locator('[data-probe="einhorn"]').first();
    ok(await k.getAttribute('aria-label')==='Trailer ansehen', 'Übersicht: Abspiel-Knopf heißt „Trailer ansehen“');
    const vorher=await lage(p, '[data-probe="einhorn"]');
    await k.click(); await p.waitForTimeout(300);
    const fe=await p.evaluate(()=>{ const f=document.getElementById('trailer-fenster'), v=f && f.querySelector('video'), r=f && f.getBoundingClientRect();
      return f && {offen:!f.hidden, voll:r.width>=innerWidth && r.height>=innerHeight, src:v.getAttribute('src'), hoch:v.getBoundingClientRect().height>=v.getBoundingClientRect().width}; });
    ok(fe && fe.offen && fe.voll && /themen\/einhorn\/trailer(-3a)?\.mp4$/.test(fe.src), 'Übersicht: Tipp öffnet den Trailer über dem ganzen Bildschirm');
    ok(fe && fe.hoch, 'Trailer läuft hochkant');
    ok(JSON.stringify(await lage(p, '[data-probe="einhorn"]'))===JSON.stringify(vorher), 'Beim Öffnen verschiebt sich nichts (E3)');
    // Messen: Ereignisse wie beim Wichtel-Trailer, hier mit nachgestelltem Abspielen
    await p.evaluate(()=>{ const v=document.querySelector('#trailer-fenster video'); v.pause(); window.gemessen=[];
      Object.defineProperty(v, 'duration', {configurable:true, get:()=>40}); let z=0; Object.defineProperty(v, 'currentTime', {configurable:true, get:()=>z, set:x=>{ z=x; }});
      v.dispatchEvent(new Event('play')); [5,11,21,31].forEach(s=>{ z=s; v.dispatchEvent(new Event('timeupdate')); }); });
    const m=await p.evaluate(()=>window.gemessen.filter(x=>/^trailer_/.test(x[0])).map(x=>x[0]+(x[1].prozent?':'+x[1].prozent:'')+'@'+x[1].thema).join(' '));
    ok(m==='trailer_started@einhorn trailer_progress:25@einhorn trailer_progress:50@einhorn trailer_progress:75@einhorn', 'Messen: gestartet, 25, 50, 75 Prozent ('+m+')');
    await p.mouse.click(200, 400); await p.waitForTimeout(200);
    const zu=await p.evaluate(()=>({zu:document.getElementById('trailer-fenster').hidden, fokus:document.activeElement && (document.activeElement.className+' '+document.activeElement.getAttribute('href'))}));
    ok(zu.zu && /voll|abenteuer|party/.test(zu.fokus||''), 'Ein Tipp schließt ihn, danach hat der Hauptknopf den Fokus ('+zu.fokus+')');
    await k.click(); await p.waitForTimeout(200);
    await p.evaluate(()=>document.querySelector('#trailer-fenster video').dispatchEvent(new Event('ended')));
    const ende=await p.evaluate(()=>({zu:document.getElementById('trailer-fenster').hidden, m:window.gemessen.some(x=>x[0]==='trailer_completed' && x[1].thema==='einhorn')}));
    ok(ende.zu && ende.m, 'Am Ende: zu, „trailer_completed“ gemessen');
    ok(!fehler.length, 'Übersicht ohne Skriptfehler'+(fehler.length?' · '+fehler[0]:''));
    await c.close();
  }
  // Seite des Abenteuers
  {
    const {c, p, fehler}=await seite();
    await p.goto(B+'#/abenteuer/einhorn'); await p.waitForSelector('#probe');
    ok(await p.locator('#probe').getAttribute('aria-label')==='Trailer ansehen' && /Trailer ansehen/.test(await p.locator('#probe').innerText()) && await p.locator('.aktion #probe').count()===1, 'Seite des Abenteuers: „Trailer“ statt „Hörprobe“');
    const vorher=await lage(p, '#probe');
    await p.click('#probe'); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>!document.getElementById('trailer-fenster').hidden), 'Seite des Abenteuers: Tipp öffnet den Trailer');
    ok(JSON.stringify(await lage(p, '#probe'))===JSON.stringify(vorher), 'Seite des Abenteuers: nichts verschiebt sich (E3)');
    await p.mouse.click(200, 400); await p.waitForTimeout(200);
    const fokus=await p.evaluate(()=>{ const a=document.activeElement; return a && a.matches('.aktion a.voll'); });
    ok(fokus, 'Nach dem Schließen hat der Hauptknopf des Abenteuers den Fokus');
    // Thema ohne Trailer behält die Hörprobe
    const ohne=katalog.find(t=>!t.trailer && t.hoerprobe && t.status==='verfuegbar');   // UNICORN-401: Piraten hat jetzt einen Trailer
    if(ohne){ await p.goto(B+'#/abenteuer/'+ohne.id); await p.waitForTimeout(500);
      const pir=await p.locator('#probe').getAttribute('aria-label').catch(()=>null);
      ok(pir==='Hörprobe abspielen', ohne.id+' (ohne Trailer): Hörprobe bleibt'); }
    ok(!fehler.length, 'Seite des Abenteuers ohne Skriptfehler'+(fehler.length?' · '+fehler[0]:''));
    await c.close();
  }
  // Fehlende Datei: Hörprobe statt Fehler
  {
    const {c, p, fehler}=await seite(true);
    await p.goto(B+'#/abenteuer/einhorn'); await p.waitForSelector('#probe');
    await p.click('#probe'); await p.waitForTimeout(1500);
    const x=await p.evaluate(()=>({zu:document.getElementById('trailer-fenster').hidden, ton:document.getElementById('ton').getAttribute('src'), text:document.body.innerText}));
    ok(x.zu && /hoerprobe\.mp3$/.test(x.ton||'') && !/Fehler|nicht laden|nicht abspielen/i.test(x.text), 'Fehlt die Datei: Fenster zu, die Hörprobe spielt, keine Fehlermeldung');
    ok(!fehler.length, 'Ohne Datei keine Skriptfehler'+(fehler.length?' · '+fehler[0]:''));
    await c.close();
  }
  await b.close();
  console.log(f ? '\n'+f+' Fehler' : '\nAlles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
