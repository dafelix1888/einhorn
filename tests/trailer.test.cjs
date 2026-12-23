// Trailer je Schatzsuche (UNICORN-357, HPM-2 A10, Drehbuch HPM-16). Heute: Einhorn.
// 1. Datei und Daten: app/themen/<thema>/trailer.mp4 (720 × 1280, 35 bis 45 s, höchstens 5 MB) mit Vorschaubild; trailer.json (beim Bau
//    von stimmen/trailer.cjs geschrieben) hat dieselben Tafeln wie die Rechnung aus den Daten (stimmen/trailer-daten.cjs). Weicht sie ab,
//    hat sich der Steckbrief oder ein Weg geändert: neu bauen mit `node stimmen/trailer.cjs <thema>`.
//    Die Zahlen der Tafeln sind die aus app/steckbrief.js, nur feste Wörter (Wortliste), Reihenfolge der sechs Tafeln wie in A10.
// 2. App: In der Übersicht und auf der Seite des Abenteuers startet der Abspiel-Knopf den Trailer hochkant über allem; nichts verschiebt
//    sich (E3); ein Tipp schließt ihn, danach hat der Hauptknopf den Fokus. Fehlt die Datei, spielt die Hörprobe, ohne Fehlermeldung.
//    Themen ohne Trailer behalten die Hörprobe. Messen: trailer_started, trailer_progress (25, 50, 75), trailer_completed, je mit thema.
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js')), {daten, NAMEN}=require(W('stimmen/trailer-daten.cjs'));

const katalog=J('app/themen/index.json').themen, mit=katalog.filter(t=>t.trailer);
ok(mit.map(t=>t.id).join(',')==='einhorn', 'Trailer im Katalog: '+mit.map(t=>t.id).join(', '));
const WEGE=['Ganz digital','Alles selbst machen','Gemischt','Alles kaufen','Auf Papier'];
for(const t of mit){
  const id=t.id, mp4=W('app/'+t.trailer), info=J('app/themen/'+id+'/trailer.json'), d=daten(id);
  ok(fs.existsSync(mp4) && fs.existsSync(W('app/'+t.trailerBild)), id+': Trailer und Vorschaubild liegen da');
  const kb=fs.statSync(mp4).size/1024;
  ok(kb<=5*1024, id+': höchstens 5 MB ('+Math.round(kb)+' KB)');
  ok(info.sekunden>=35 && info.sekunden<=45, id+': 35 bis 45 Sekunden ('+info.sekunden+')');
  ok(t.trailerSek===Math.round(info.sekunden), id+': Katalog nennt die Länge ('+t.trailerSek+' s)');
  try{
    const p=execFileSync('ffprobe', ['-v','error','-show_entries','stream=width,height,codec_type:format=duration','-of','json', mp4]).toString(), x=JSON.parse(p), v=x.streams.find(s=>s.codec_type==='video');
    ok(v.width===720 && v.height===1280 && x.streams.some(s=>s.codec_type==='audio') && Math.abs(+x.format.duration-info.sekunden)<0.3, id+': 720 × 1280 mit Ton, Länge wie trailer.json');
  }catch(e){ console.log('—    ffprobe fehlt, Bildgröße nicht geprüft'); }
  const buch=J('stimmen/trailer/'+id+'.json');   // UNICORN-385: Regie-Marken nur in der Aufnahme, nie im angezeigten Text
  ok(!buch.regie || buch.regie.replace(/\[[^\]]*\]\s*/g,'').trim()===buch.saetze.join(' '), id+': Aufnahme-Text ohne Regie-Marken = Sätze');
  ok(!buch.saetze.concat(info.tafeln.map(x=>x.sagt||'')).some(x=>/\[[^\]]*\]/.test(x)), id+': keine Regie-Marken im angezeigten Text');
  ok(buch.zeiten.length===buch.saetze.length && buch.zeiten.every((z,i)=>z[0]<z[1] && (!i || buch.zeiten[i-1][1]<=z[0])), id+': eine Zeit je Satz, der Reihe nach');
  ok(JSON.stringify(info.tafeln)===JSON.stringify(d.tafeln), id+': Tafeln im Video = Rechnung aus den Daten (sonst neu bauen: node stimmen/trailer.cjs '+id+')');
  ok(d.tafeln.map(x=>x.name).join(',')===NAMEN.join(',') && NAMEN.join(',')==='Geschichte,Ziel,So läuft es,Aufwand,Optionen,Start', id+': sechs Tafeln in der Reihenfolge aus A10');
  ok(d.tafeln.every(x=>x.text||x.knopf) && d.tafeln.every(x=>x.sagt && x.sagt.length>10), id+': jede Tafel hat Text (ohne Ton verständlich) und einen Satz der Figur');
  // Zahlen wie im Steckbrief
  const sb=d.steckbrief, T=d.tafeln, zahl=s=>S.zahlen(s);
  ok(JSON.stringify(zahl(T[2].chips.join(' ')))===JSON.stringify(zahl(sb.fuer).slice(0,2).concat(zahl(sb.dauer).slice(0,1))), id+': Tafel 3 = Alter und Minuten aus dem Steckbrief ('+T[2].chips.join(', ')+')');
  ok(JSON.stringify(zahl(T[1].chips.join(' ')))===JSON.stringify(zahl(sb.dauer).slice(1)), id+': Tafel 2 = Stationen aus dem Steckbrief');
  ok(JSON.stringify(zahl(T[3].reihen.map(r=>r.zahl).join(' ')))===JSON.stringify(zahl(sb.aufwand)), id+': Tafel 4 = Aufwand aus dem Steckbrief ('+sb.aufwand+')');
  const preise=T[4].gruppen.flatMap(g=>g.wege).map(w=>w.preis).join(' '), kosten=zahl(sb.kosten);
  ok(Math.max(...zahl(preise))===kosten[1] && Math.min(...zahl(preise))===kosten[0] && T[4].klein.includes(kosten[2]+' Kinder'), id+': Tafel 5 = Material-Spanne aus dem Steckbrief ('+preise+')');
  const namen=T[4].gruppen.flatMap(g=>g.wege).map(w=>w.name);
  ok(namen.every(n=>WEGE.includes(n)) && T[4].gruppen.map(g=>g.name).every(n=>/^(Mit|Ohne) Tablet$/.test(n)), id+': Tafel 5 nur feste Wörter ('+namen.join(', ')+')');
  ok(namen.includes('Auf Papier')===!!t.papier, id+': „Auf Papier“ genau dann, wenn es die Schatzsuche auf Papier gibt');
  ok(T[5].preis.startsWith(t.preis+' ') && /^(Kostenlos|Vorerst kostenlos)$/.test(t.preis) && T[5].sagt.toLowerCase().includes(t.preis.toLowerCase()), id+': Tafel 6 nennt das Preis-Wort aus dem Katalog ('+t.preis+')');
  ok(/Tablet/.test(T[2].text) && !/iPad|Gratis|Download|Offline/i.test(JSON.stringify(T)), id+': „Tablet“, keine Wörter der Sperrliste');
  const knopf=(R(id==='einhorn' ? 'app/landing.html' : id+'/index.html').match(/data-hauptknopf>([^<]+)</)||[])[1];
  ok(T[5].knopf===knopf, id+': Hauptknopf wie auf der Landingpage („'+T[5].knopf+'“)');
}

(async()=>{
  const { chromium } = require('playwright');
  const b=await chromium.launch();
  async function seite(fehlt){
    const c=await b.newContext({viewport:{width:390, height:844}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    if(fehlt) await c.route(/trailer\.mp4/, r=>r.fulfill({status:404, body:''}));
    await c.addInitScript(()=>{ window.gemessen=[]; window.marketer={track:(n,p)=>window.gemessen.push([n,p])}; });
    const p=await c.newPage(), fehler=[]; p.on('pageerror', e=>fehler.push(e.message)); return {c, p, fehler};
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
    ok(fe && fe.offen && fe.voll && /themen\/einhorn\/trailer\.mp4$/.test(fe.src), 'Übersicht: Tipp öffnet den Trailer über dem ganzen Bildschirm');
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
    ok(await p.locator('#probe').getAttribute('aria-label')==='Trailer ansehen' && /Trailer/.test(await p.locator('.probe').innerText()), 'Seite des Abenteuers: „Trailer“ statt „Hörprobe“');
    const vorher=await lage(p, '#probe');
    await p.click('#probe'); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>!document.getElementById('trailer-fenster').hidden), 'Seite des Abenteuers: Tipp öffnet den Trailer');
    ok(JSON.stringify(await lage(p, '#probe'))===JSON.stringify(vorher), 'Seite des Abenteuers: nichts verschiebt sich (E3)');
    await p.mouse.click(200, 400); await p.waitForTimeout(200);
    const fokus=await p.evaluate(()=>{ const a=document.activeElement; return a && a.matches('.aktion a.gross'); });
    ok(fokus, 'Nach dem Schließen hat der Hauptknopf des Abenteuers den Fokus');
    // Thema ohne Trailer behält die Hörprobe
    await p.goto(B+'#/abenteuer/piraten'); await p.waitForTimeout(500);
    const pir=await p.locator('#probe').getAttribute('aria-label').catch(()=>null);
    ok(pir==='Hörprobe abspielen', 'Piraten (ohne Trailer): Hörprobe bleibt');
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
