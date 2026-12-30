// Trailer je Schatzsuche (UNICORN-357, HPM-2 A10), Fassung 4: rund 30 Sekunden, animiert, mit Musik (UNICORN-507, Felix 28.12.2026).
// Inhalt seit UNICORN-528 (Felix 29.12.): Geschichte und Aufgaben der Kinder. Allgemeines über Schatzweg erzählt der Start-Trailer.
// 1. Drehbuch: stimmen/trailer/fassung4/<thema>.json. Was gesprochen wird, steht auch in der Aufnahme, liegt lückenlos auf dem Takt und passt zu den
//    Zahlen im Steckbrief. Alle Schatzsuchen haben dieselben sechs Tafeln in derselben Reihenfolge (UNICORN-491, Felix 28.12.).
// 2. Datei: app/themen/<thema>/trailer-3a.mp4 (720 × 1280, 26 bis 32 s) mit Vorschaubild; trailer-3a.json (beim Bau geschrieben) hat dieselben Tafeln und
//    Schnitte wie die Rechnung aus den Daten (stimmen/trailer-daten.cjs) und die Messwerte vom Bau (Stillstand, Blitze, Lautheit). Weicht etwas ab,
//    hat sich der Steckbrief, ein Weg oder das Drehbuch geändert: neu bauen mit `node stimmen/trailer.cjs <thema>`.
// 3. Bühne (stimmen/trailer-bau/buehne.html) im Browser, mit Platzhaltern für die Aufnahmen: Farbwelt des Themas, nichts vom Einhorn, kein Text ragt hinaus.
// 4. Fassung B mit Druckmappe (stimmen/trailer-b.cjs) liegt bereit und ist nirgends verlinkt, bis verkauft wird (UNICORN-416).
// 5. App: In der Übersicht und auf der Seite des Abenteuers startet der Abspiel-Knopf den Trailer hochkant über allem; nichts verschiebt
//    sich (E3); ein Tipp schließt ihn, danach hat der Hauptknopf den Fokus. Fehlt die Datei, spielt die Hörprobe, ohne Fehlermeldung.
//    Themen ohne Trailer behalten die Hörprobe. Messen: trailer_started, trailer_progress (25, 50, 75), trailer_completed, je mit thema.
const fs=require('fs'), path=require('path');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p)), da=p=>fs.existsSync(W(p));
const WURZEL=process.env.BASIS||'http://localhost:8765', B=WURZEL+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const {daten4, buch4, zeiten4, daten3, buch3, datenStart, buchStart, zeitenStart, WELTEN}=require(W('stimmen/trailer-daten.cjs'));

const katalog=J('app/themen/index.json').themen, mit=katalog.filter(t=>t.trailer), spielbar=katalog.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten');
const buecher=fs.readdirSync(W('stimmen/trailer/fassung4')).filter(x=>/^[a-z0-9-]+\.json$/.test(x)).map(x=>x.replace('.json','')).sort();
function alleDateien(d, l=[]){ for(const x of fs.readdirSync(W(d), {withFileTypes:true})){ const p=d+'/'+x.name; if(x.isDirectory()){ if(!/node_modules|^\./.test(x.name)) alleDateien(p, l); } else if(/\.(html|js|cjs|mjs|json|css|webmanifest|xml|txt)$/.test(x.name)) l.push(p); } return l; }
const SPERRE=/iPad|Gratis|Download|Offline|Druckpaket|Einkaufsliste|Bestellliste|Helfer/i;
// Nur Wörter, ohne Regie-Marken, Satzzeichen und Großschreibung
const woerter=t=>t.replace(/\[[^\]]*\]/g,' ').toLowerCase().replace(/[^a-zäöüß0-9]+/g,' ').trim();
const alleTexte=o=>typeof o==='string' ? [o] : typeof o==='number' ? [String(o)] : o ? Object.values(o).flatMap(alleTexte) : [];
const hauptknopf=id=>(R(id==='einhorn' ? 'app/landing.html' : id+'/index.html').match(/data-hauptknopf>([^<]+)</)||[])[1];
// Größe und Länge direkt aus dem Kopf der MP4-Datei, ohne ffprobe
function mp4(p){ const b=fs.readFileSync(W(p)), finde=n=>b.indexOf(Buffer.from(n,'latin1')), v=finde('mvhd')+4, neu=b[v]===1, takt=b.readUInt32BE(v+(neu?20:12)), dauer=neu ? Number(b.readBigUInt64BE(v+24)) : b.readUInt32BE(v+16);
  const t=finde('tkhd')+4, g=t+(b[t]===1?88:76); return {sekunden:dauer/takt, b:b.readUInt32BE(g)/65536, h:b.readUInt32BE(g+4)/65536, ton:finde('mp4a')>0, sofort:finde('moov')<finde('mdat'), kb:Math.round(b.length/1024)}; }

ok(mit.length>0 && mit.every(t=>buecher.includes(t.id)), 'Trailer im Katalog ('+mit.map(t=>t.id).join(', ')+') haben je ein Drehbuch ('+buecher.join(', ')+')');
ok(spielbar.every(t=>t.trailer==='themen/'+t.id+'/trailer-3a.mp4'), 'Alle Schatzsuchen im Katalog zeigen den Trailer nach demselben Muster ('+spielbar.map(t=>t.id+' '+t.trailerSek+' s').join(', ')+')');
{ // Einheitlich: gleiche Tafeln, gleiche Überschriften, gleiche Form der Angaben; das Gerät heißt je Schatzsuche anders
  const form=id=>daten4(id).tafeln.map(x=>[x.art, x.name, x.kopf||'', x.frage && typeof x.frage==='string' ? x.frage : '', x.einheit||'']);
  ok(new Set(buecher.map(id=>JSON.stringify(form(id)))).size===1, 'Gleiche Tafeln in gleicher Reihenfolge in allen Trailern ('+form('einhorn').map(x=>x[1]).join(' · ')+')');
  // Was der Start-Trailer schon sagt, wiederholen sie nicht, und die Aufgaben sind in jedem Trailer andere (UNICORN-528, Felix 29.12.)
  const auf=buecher.map(id=>daten4(id).tafeln.filter(x=>/^(eins|zwei|drei)$/.test(x.art)).map(x=>woerter(x.sagt)));
  ok(new Set(auf.flat()).size===3*buecher.length && buecher.every(id=>!/adresse|schatzkarte wird|zur schatzkarte|ausdrucken|null euro|ich erzähle/.test(woerter(buch4(id).saetze.map(x=>x.text).join(' ')))), 'Jeder Trailer erzählt eigene Aufgaben und nichts Allgemeines über Adresse, Karte und Material');
  const alt=['app','start','einhorn','piraten','dino','ritter'].flatMap(d=>alleDateien(d)).concat('index.html').filter(p=>/themen\/(einhorn|piraten|dino|ritter)\/trailer\.mp4/.test(R(p)));
  ok(!alt.length, 'Keine Seite verweist mehr auf einen Trailer in alter Fassung'+(alt.length?' ('+alt.join(', ')+')':'')); }

// 1. und 2. Drehbuch und Datei je Schatzsuche
const KLANG=R('stimmen/trailer-bau/ton.py');
ok(!/(rubberband|atempo)=/.test(KLANG), 'Der Schnitt dehnt und staucht die Stimme nicht: Schon ×1,05 klingt hohl wie in einem leeren Raum (UNICORN-517)');
for(const id of buecher){
  const buch=buch4(id), P=buch.phrasen, eintrag=katalog.find(t=>t.id===id), d=daten4(id), T=d.tafeln, t=a=>T.find(x=>x.art===a), Z=zeiten4(id), satz=a=>woerter(buch.saetze.find(x=>x.id===a).text);
  ok(P.every(p=>woerter(buch.aufnahme[p.quelle].regie).includes(woerter(p.text))) && Object.values(buch.aufnahme).every(a=>da(a.datei)) && da(buch.musik.datei), id+': jede Phrase steht so in ihrer Aufnahme, Stimme und Musik liegen da');
  ok(buch.saetze.every(s=>woerter(P.filter(p=>p.tafel===s.id).map(p=>p.text).join(' '))===woerter(s.text)) && buch.saetze.map(s=>s.id).join()==='geschichte,eins,zwei,drei,ziel,start', id+': Phrasen ergeben die sechs Sätze ('+P.length+' Phrasen)');
  ok(P[0].schlag===0 && P.every((p,i)=>p.schlag+p.halbe/2===(i+1<P.length ? P[i+1].schlag : buch.musik.schlaege) && p.von<p.bis), id+': lückenlos auf dem Takt');
  // Stimme klingt nicht vorgespult (UNICORN-515) und nicht hohl (UNICORN-517): eine Aufnahme, kein Zeitraffer, und an jeder neuen Tafel holt die Figur Luft
  const halb=30/128/buch.musik.schneller, luft=i=>P[i].halbe*halb-(P[i].bis-P[i].von), tafelLuft=P.map((p,i)=>i+1<P.length && P[i+1].tafel!==p.tafel ? luft(i) : null).filter(x=>x!==null);
  ok(P.every(p=>p.tempo===1) && new Set(P.map(p=>p.quelle)).size===1 && tafelLuft.length===5 && tafelLuft.reduce((a,b)=>a+b,0)>=0.3, id+': eine Aufnahme ohne Zeitraffer, Luft zwischen den Tafeln '+tafelLuft.map(x=>Math.round(x*1000)).join('/')+' ms');
  // Gesprochene Zahlen stimmen mit dem Steckbrief überein, sonst neu aufnehmen
  ok(/sieben stationen/.test(satz('ziel')) && t('ziel').zahl===7 && (t('ziel').klein.match(/(sechs|sieben) .*/)||['']).every(x=>satz('ziel').includes(woerter(x))), id+': „Sieben Stationen“ und was die Kinder sammeln: gesprochen wie geschrieben');
  // Mehr als die Hälfte gehört der Geschichte und den Aufgaben, die Titel der Stationen stimmen, die Auflösung bleibt offen (HPM-2 A12)
  const aufgaben=['eins','zwei','drei'].map(t), tour=J('app/themen/'+id+'/tour.json'), ab=P.find(p=>p.tafel==='start').schlag/buch.musik.schlaege, spielen=(P.find(p=>p.tafel==='ziel').schlag-P.find(p=>p.tafel==='eins').schlag)/buch.musik.schlaege;
  ok(aufgaben.every(x=>x.stationen.length && x.schilder.every((s,i)=>s==='Station '+x.stationen[i]+' · '+tour.stationen[x.stationen[i]-1].title) && x.stationen.every(n=>n<7)) && ab>=.75 && spielen>=.35, id+': '+Math.round(ab*100)+' % Geschichte, davon '+Math.round(spielen*100)+' % Aufgaben der Kinder ('+aufgaben.flatMap(x=>x.schilder).join(', ')+')');
  const LOESUNG={einhorn:/fridolin|fuchs/i, piraten:/kniffel|krabbe/i, dino:/langhals|mama/i, ritter:/lachen|lacht|seifenblasen/i}[id]; ok(!LOESUNG || !LOESUNG.test(alleTexte(T).join(' ')), id+': verrät nicht, wie es ausgeht');
  ok(satz('start').startsWith('mit tablet oder auf papier '+woerter(eintrag.preis)+' auf schatzweg de') && t('start').preis===eintrag.preis+' · mit Tablet oder auf Papier', id+': Preis-Wort „'+eintrag.preis+'“ gesprochen und geschrieben, ohne „wann“ oder „wie viel“');
  ok(/^der schatz mein/.test(satz('ziel')) && t('ziel').kopf==='Das ist der Schatz' && t('ziel').text===buch.texte.ziel && /^Dafür sammeln die Kinder /.test(t('ziel').klein), id+': Der Trailer sagt, was der Schatz ist („'+t('ziel').text+'“, UNICORN-496)');


  ok(!SPERRE.test(JSON.stringify(T)) && !/\d/.test(buch.saetze.map(s=>s.text).join('')) && t('start').knopf===hauptknopf(id), id+': keine Wörter der Sperrliste, Hauptknopf wie auf der Landingpage');
  const bild=buch.buehne.stationen; ok(bild.length===7 && bild.filter(x=>!x).length<=1 && bild.concat(buch.buehne.schatz).filter(Boolean).every(x=>da('app/themen/'+id+'/'+x)), id+': sieben Bilder der Stationen und der Schatz aus themen/'+id+' (höchstens eine Station bleibt „?“)');

  const datei='app/themen/'+id+'/trailer-3a.mp4'; ok(da(datei) && da('app/themen/'+id+'/trailer-3a.json') && da('app/'+eintrag.trailerBild), id+': Video, Daten und Vorschaubild liegen da'); if(!da(datei)) continue;
  const info=J('app/themen/'+id+'/trailer-3a.json'), m=mp4(datei), q=info.pruefung||{};
  ok(m.b===720 && m.h===1280 && m.ton && m.sofort && m.kb<=6*1024 && m.kb===info.kb, id+': 720 × 1280 mit Ton, startet ohne ganzes Laden, höchstens 6 MB ('+(m.kb/1024).toFixed(1)+' MB)');
  ok(m.sekunden>=26 && m.sekunden<=32 && Math.abs(m.sekunden-info.sekunden)<0.2 && Math.abs(Z.gesamt-info.sekunden)<0.1 && eintrag.trailerSek===Math.round(info.sekunden), id+': rund 30 Sekunden ('+info.sekunden+' s), im Katalog '+eintrag.trailerSek);
  ok(JSON.stringify(info.tafeln)===JSON.stringify(T), id+': Tafeln im Video = Rechnung aus den Daten (sonst neu bauen: node stimmen/trailer.cjs '+id+')');
  ok(q.laengsterStillstand<=1.2 && q.blitzeJeSekunde<=3 && q.lufs>=-16 && q.lufs<=-13 && q.spitzeDb<=-1, id+': nie länger als 1,2 s still, höchstens drei Blitze je Sekunde (WCAG 2.3.1), Lautheit gleich ('+JSON.stringify(q)+')');
  const S=info.szenen||[], ende=i=>i+1<S.length ? S[i+1].von : info.sekunden; ok(S.filter(x=>x.von<5).length>=4 && S.slice(0,-1).every((x,i)=>ende(i)-x.von<=4.5), id+': vier Szenen in den ersten fünf Sekunden, keine länger als 4,5 s ('+S.length+' Szenen)');
}

// Start-Trailer der ganzen Plattform (UNICORN-522): alle vier Figuren, eine Frage. Steht im Kopf der Startseite (tests/startseite.test.cjs)
{
  const buch=buchStart(), P=buch.phrasen, d=datenStart(), T=d.tafeln, t=a=>T.find(x=>x.art===a), Z=zeitenStart(), satz=a=>woerter(buch.saetze.find(x=>x.id===a).text), info=J('start/trailer.json'), m=mp4('start/trailer.mp4'), q=info.pruefung;
  ok(P.every(p=>woerter(buch.aufnahme[p.quelle].regie).includes(woerter(p.text))) && Object.values(buch.aufnahme).every(a=>da(a.datei)) && buch.musik.stuecke.every(x=>da(x[1]) && P.some(p=>p.k===x[0])), 'Start: jede Phrase steht so in ihrer Aufnahme, Stimmen und Musik liegen da');
  ok(buch.saetze.every(s=>woerter(P.filter(p=>p.tafel===s.id).map(p=>p.text).join(' '))===woerter(s.text)) && P[0].schlag===0 && P.every((p,i)=>p.schlag+p.halbe/2===(i+1<P.length ? P[i+1].schlag : buch.musik.schlaege) && p.von<p.bis), 'Start: Phrasen ergeben die Sätze, lückenlos auf dem Takt ('+P.length+' Phrasen)');
  const halb=30/128/buch.musik.schneller, luft=P.map((p,i)=>i+1<P.length && P[i+1].quelle!==p.quelle ? p.halbe*halb-(p.bis-p.von) : null).filter(x=>x!==null);
  ok(P.every(p=>p.tempo===1) && WELTEN.every(id=>new Set(P.filter(p=>p.wer===id).map(p=>p.quelle)).size===1) && luft.every(x=>x>=0) && luft.reduce((a,b)=>a+b,0)>=1, 'Start: alle vier sprechen, je eine Aufnahme ohne Zeitraffer, niemand fällt dem anderen ins Wort');
  ok(d.anzahl===4 && WELTEN.length===4 && spielbar.every(x=>WELTEN.includes(x.id)) && /^vier schatzsuchen/.test(satz('auswahl')) && /drei minuten/.test(satz('ort')) && d.planenMin===3, 'Start: „Vier Schatzsuchen“ und „drei Minuten“ stimmen mit dem Katalog, sonst neu aufnehmen');
  ok(satz('start')===woerter(t('start').preis)+' und ohne konto auf schatzweg de' && t('start').preis===(spielbar.every(x=>x.preis==='Kostenlos')?'Kostenlos':'Vorerst kostenlos') && !SPERRE.test(JSON.stringify(T)) && !/\d/.test(buch.saetze.map(s=>s.text).join('')), 'Start: Preis-Wort „'+t('start').preis+'“, weil es nicht für alle „Kostenlos“ heißt (HPM-2 B1)');
  ok(t('wege').mit.marke==='Mit Tablet' && t('wege').ohne.marke==='Ohne Tablet' && /^mit tablet dann sprechen wir ohne tablet dann lest ihr vor$/.test(satz('wege')), 'Start: zwei Wege wie auf der Startseite (UNICORN-506)');
  ok(m.b===720 && m.h===1280 && m.ton && m.sofort && m.kb<=6*1024 && m.kb===info.kb && m.sekunden>=26 && m.sekunden<=32 && Math.abs(m.sekunden-info.sekunden)<0.2 && Math.abs(Z.gesamt-info.sekunden)<0.1, 'Start: 720 × 1280 mit Ton, '+info.sekunden+' s, '+(m.kb/1024).toFixed(1)+' MB, startet ohne ganzes Laden');
  ok(JSON.stringify(info.tafeln)===JSON.stringify(T), 'Start: Tafeln im Video = Rechnung aus den Daten (sonst neu bauen: node stimmen/trailer.cjs start)');
  ok(q.laengsterStillstand<=1.2 && q.blitzeJeSekunde<=3 && q.lufs>=-16 && q.lufs<=-13 && q.spitzeDb<=-1, 'Start: nie länger als 1,2 s still, höchstens drei Blitze je Sekunde, Lautheit wie die anderen ('+JSON.stringify(q)+')');
  const S=info.szenen; ok(S.filter(x=>x.von<5).length>=4 && S.every((x,i)=>(i+1<S.length ? S[i+1].von : info.sekunden)-x.von<=4.5), 'Start: vier Szenen in den ersten fünf Sekunden, keine länger als 4,5 s ('+S.length+' Szenen)');
}

// 4. Fassung B (UNICORN-415): ruhig, mit Druckmappe, nirgends verlinkt
{
  const id='einhorn', buch=buch3(id), eintrag=katalog.find(t=>t.id===id), d=daten3(id,'b'), T=d.tafeln, art=T.map(t=>t.art), REIHE=['geschichte','ziel','geraet','ort','material','papier','vorher','partytag','druckmappe','start'], info=J('app/themen/einhorn/trailer-3b.json'), m=mp4('app/themen/einhorn/trailer-3b.mp4');
  ok(Object.keys(buch.fassungen).join()==='b' && katalog.every(t=>t.id==='einhorn' || !da('app/themen/'+t.id+'/trailer-3b.mp4')), 'Fassung B gibt es nur beim Einhorn, bis verkauft wird (UNICORN-416)');
  ok(buch.regie.replace(/\[[^\]]*\]\s*/g,'').trim()===buch.saetze.map(x=>x.text).join(' ') && buch.zeiten.length===buch.saetze.length && buch.zeiten.every((z,i)=>z[0]<z[1] && (!i || buch.zeiten[i-1][1]<=z[0])), 'B: Aufnahme-Text ohne Regie-Marken = Sätze, eine Zeit je Satz, der Reihe nach');
  ok(buch.saetze.filter(x=>x.aufnahme).every(({text, aufnahme:n})=>da(n.datei) && n.zeit[0]<n.zeit[1] && n.regie.replace(/\[[^\]]*\]\s*/g,'').trim()===text), 'B: einzeln neu aufgenommene Sätze liegen da, Regie = Satz');
  ok(m.b===720 && m.h===1280 && m.ton && m.kb<=8*1024 && info.sekunden>=35 && info.sekunden<=90 && Math.abs(m.sekunden-info.sekunden)<0.3, 'B: 720 × 1280 mit Ton, höchstens 90 Sekunden und 8 MB ('+info.sekunden+' s)');
  ok(JSON.stringify(info.tafeln)===JSON.stringify(T), 'B: Tafeln im Video = Rechnung aus den Daten (sonst neu bauen: node stimmen/trailer-b.cjs)');
  ok(art.join()===REIHE.join() && T.every(t=>(t.text||t.knopf) && t.sagt && t.sagt.length>10) && !SPERRE.test(JSON.stringify(T)) && T[T.length-1].knopf===hauptknopf(id), 'B: Tafeln in fester Reihenfolge ('+art.join(', ')+'), jede mit Text und Satz');
  // Zahlen je Weg wie im Steckbrief: Zeit = der höhere Wert von drinnen und draußen, Material nur als grobe Spanne (HPM-2 A8, A10, F6)
  const mat=T.find(t=>t.art==='material'), wege=mat.gruppen[0].wege, V=d.aufwand.vorbereitenMin, K=d.kosten.material, grob=x=>!x ? '0 €' : 'rund '+Math.ceil(x/10)*10+' €';
  const zeitSb=w=>{ const m=[Math.max(V[w].drinnen[0], V[w].draussen[0]), Math.max(V[w].drinnen[1], V[w].draussen[1])]; return (m[0]===m[1] ? m[0] : m[0]+' bis '+m[1])+' Min.'; };
  ok(wege.every(w=>w.zeit===zeitSb(w.id)) && T.find(t=>t.art==='vorher').jeWeg.filter(w=>w.name!=='Auf Papier').every(w=>w.zeit===wege.find(x=>x.name===w.name).zeit), 'B: Zeit je Weg = Steckbrief, auf beiden Tafeln ('+wege.map(w=>w.name+' '+w.zeit).join(', ')+')');
  ok(wege.every(w=>w.preis===(w.id==='gemischt' && K.gemischt ? '0 bis ' : '')+grob(K[w.id])), 'B: Material je Weg als grobe Spanne aus dem Steckbrief ('+wege.map(w=>w.preis).join(', ')+')');
  ok(/^Nur Material, ohne Versand\./.test(mat.text) && mat.klein.startsWith('Die Tour in der App: kostenlos.'), 'B: „Nur Material, ohne Versand“ und das Preis-Wort der Tour');
  const dm=T.find(t=>t.art==='druckmappe'); ok(!/€|\d/.test([dm.kopf, dm.text, dm.klein, dm.sagt].join(' ')), 'B: Druckmappe ohne Preis (STRAT-8)');
  const links=alleDateien('app').concat(fs.readdirSync(W('.')).filter(x=>/\.html$/.test(x))).filter(p=>!/\/trailer-3b\.json$/.test(p)).filter(p=>/trailer-3b/.test(R(p)));
  ok(!links.length && !/trailer-3b/.test(JSON.stringify(eintrag)), 'Fassung B ist nirgends verlinkt'+(links.length?' · '+links.join(', '):''));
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
  // 3. Bühne je Thema, ohne Aufnahmen aus der App (Platzhalter), mit den echten Texten und Zeiten
  {
    const c=await b.newContext({viewport:{width:720, height:1280}}), BILD=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
    const stationen=[[420,300],[560,340],[700,300],[820,420],[760,560],[600,640],[460,760]], masse=id=>({planer:{adresse:[150,250], vorschlag:[190,305]}, karte:{gedreht:id==='einhorn', umland:420, stationen, weg:stationen}, tablet:{hoehe:360, mitte:[300,330]}});
    let grundfarbe='';
    for(const id of ['einhorn'].concat(buecher.filter(x=>x!=='einhorn'), 'start')){
      const ganz=id==='start', DATEN=ganz ? datenStart() : daten4(id), film=ganz ? {daten:DATEN, zeit:zeitenStart(), buehne:Object.fromEntries(WELTEN.map(w=>[w, buch4(w).buehne])), welten:Object.fromEntries(WELTEN.map(w=>[w, masse(w)]))} : Object.assign({daten:DATEN, zeit:zeiten4(id), buehne:buch4(id).buehne}, masse(id));
      const p=await c.newPage(), geladen=[], fehler=[]; p.on('request', q=>geladen.push(q.url())); p.on('pageerror', e=>fehler.push(e.message)); p.on('console', m=>m.type()==='error' && fehler.push(m.text()));
      await p.route('**/aufnahme/**', r=>/film\.json$/.test(r.request().url()) ? r.fulfill({json:film}) : /\.svg$/.test(r.request().url()) ? r.fulfill({contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'}) : r.fulfill({contentType:'image/png', body:BILD}));
      await p.goto(WURZEL+'/stimmen/trailer-bau/buehne.html?'+(ganz ? 'art=start&thema=plattform' : 'thema='+id)); await p.waitForFunction(()=>window.bereit||window.fehler, null, {timeout:30000});
      const x=await p.evaluate(()=>{ if(window.fehler) return {fehler:window.fehler};
        // Text, der gerade still steht, muss ganz im Bild sein. Eine Zeile „steht“, wenn sie sich in 0,07 s kaum bewegt.
        const alle=[...document.querySelectorAll('.b-wort,.b-pille,.b-tafel,.b-aufkleber')], raus=new Set(), gesehen=new Set(), lage=()=>alle.map(e=>{ if(!e.offsetParent && getComputedStyle(e.closest('.b-szene')).display==='none' || e.style.visibility==='hidden' || +e.style.opacity<.9) return null; const r=e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
        for(let t=.05;t<window.GESAMT;t+=.1){ window.seek(t); const a=lage(); window.seek(t+.07); const z=lage(); alle.forEach((e,i)=>{ if(a[i]||z[i]) gesehen.add(i); if(!a[i]||!z[i]) return; if(a[i].every((v,k)=>Math.abs(v-z[i][k])<4) && (z[i][0]<2||z[i][1]<0||z[i][2]>718||z[i][3]>1280)) raus.add(e.closest('.b-szene').dataset.name+': „'+e.textContent+'“ '+z[i].map(Math.round)); }); }
        const cs=getComputedStyle(document.documentElement); return {thema:document.documentElement.dataset.thema||'', akzent:cs.getPropertyValue('--akzent').trim(), raus:[...raus], nie:alle.filter((e,i)=>!gesehen.has(i)).map(e=>e.textContent), texte:alle.map(e=>e.textContent), marken:window.MARKEN, szenen:window.SZENEN, schrift:document.fonts.check('800 40px "Baloo 2"')}; });
      if(x.fehler){ ok(false, id+': Bühne startet nicht · '+x.fehler); await p.close(); continue; }
      if(id==='einhorn') grundfarbe=x.akzent;
      ok(!fehler.length && x.schrift && x.thema===(ganz?'plattform':id==='einhorn'?'':id) && (id==='einhorn' || x.akzent!==grundfarbe), id+': Bühne läuft durch, ohne Skriptfehler, in der Farbwelt des Themas ('+x.akzent+')'+(fehler.length?' · '+fehler[0]:''));
      if(!ganz) ok(!geladen.some(u=>/themen\/([a-z]+)\//.test(u) && u.match(/themen\/([a-z]+)\//)[1]!==id && !/bilder\.css/.test(u)), id+': lädt nichts von einem anderen Abenteuer');
      ok(!x.raus.length && !x.nie.length, id+': alle '+x.texte.length+' Texte kommen vor und stehen ganz im Bild'+(x.raus.length?' · '+x.raus.slice(0,3).join(' | '):'')+(x.nie.length?' · nie zu sehen: '+x.nie.join(', '):''));
      const D=alleTexte(DATEN).map(woerter), fremd=x.texte.filter(t=>!D.some(d=>d.includes(woerter(t))) && !/^(\?|[1-7]|Pfff\.|Pieps!|!|etwa3 Min\.planen)$/.test(t)); ok(!fremd.length, id+': jeder Text kommt aus den Daten'+(fremd.length?' · nicht: '+fremd.join(', '):''));
      const info=J(ganz ? 'start/trailer.json' : 'app/themen/'+id+'/trailer-3a.json'); ok(JSON.stringify(x.szenen)===JSON.stringify(info.szenen), id+': Schnitte im Video = Drehbuch (sonst neu bauen: node stimmen/trailer.cjs '+id+')');
      const stumm=[...new Set(x.marken.map(m=>m.s))].filter(s=>!KLANG.includes("s == '"+s+"'") && !KLANG.includes("'"+s+"': (")); ok(x.marken.length>50 && !stumm.length, id+': '+x.marken.length+' Geräusche, alle in ton.py bekannt'+(stumm.length?' · fehlt: '+stumm.join(', '):''));
      await p.close();
    }
    await c.close();
  }
  const lage=(p, sel)=>p.evaluate(s=>{ const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; }, sel);

  // Trailer über dem ganzen Bildschirm, von der Seite des Abenteuers (auf dem Start spielt die Kachel ihn im Steckbrief, tests/steckbrief-kachel.test.cjs; UNICORN-541)
  {
    const {c, p, fehler}=await seite();
    await p.goto(B+'#/abenteuer/einhorn'); await p.waitForSelector('#probe');
    const k=p.locator('#probe');
    ok(await k.getAttribute('aria-label')==='Trailer ansehen', 'Abspiel-Knopf heißt „Trailer ansehen“');
    const vorher=await lage(p, '#probe');
    await k.click(); await p.waitForTimeout(300);
    const fe=await p.evaluate(()=>{ const f=document.getElementById('trailer-fenster'), v=f && f.querySelector('video'), r=f && f.getBoundingClientRect();
      return f && {offen:!f.hidden, voll:r.width>=innerWidth && r.height>=innerHeight, src:v.getAttribute('src'), hoch:v.getBoundingClientRect().height>=v.getBoundingClientRect().width}; });
    ok(fe && fe.offen && fe.voll && /themen\/einhorn\/trailer(-3a)?\.mp4$/.test(fe.src), 'Tipp öffnet den Trailer über dem ganzen Bildschirm');
    ok(fe && fe.hoch, 'Trailer läuft hochkant');
    ok(JSON.stringify(await lage(p, '#probe'))===JSON.stringify(vorher), 'Beim Öffnen verschiebt sich nichts (E3)');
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
    const ende=await p.evaluate(()=>({wege:[...document.querySelectorAll('#trailer-fenster .film-ende a')].map(a=>a.textContent).join('|'), m:window.gemessen.some(x=>x[0]==='trailer_completed' && x[1].thema==='einhorn')}));
    ok(ende.wege==='Route für eure Straße planen|Ganze Party planen' && ende.m, 'Am Ende: die zwei Wege als Knöpfe (UNICORN-525), „trailer_completed“ gemessen');
    ok(!fehler.length, 'Großer Trailer ohne Skriptfehler'+(fehler.length?' · '+fehler[0]:''));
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
