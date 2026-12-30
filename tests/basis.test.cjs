// Grundstil für alle Abenteuer (UNICORN-173) und Bauteile aus einer Quelle (UNICORN-175):
// app/basis.css steht im Kopf jeder Eltern-Seite, Farben nur dort (je Thema ein Wert), Kontrast ≥ 4,5 : 1,
// je Bauteil eine Definition, Knöpfe ≥ 44 px (Hauptknopf 48 px), höchstens ein gefüllter Knopf je Knopfleiste, Fokus sichtbar.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const APP=path.join(__dirname,'..','app');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

// Eltern-Seiten mit basis.css; Wichtel-Seiten tragen data-thema="wichtel"
const EINHORN=['index.html','party.html','planer.html','bereit.html','druck.html','papier.html','vorlesen.html','vorausgeher.html','einladung.html','danke.html','impressum.html','datenschutz.html'];
const WICHTEL=['wichtel.html','wichtel-feedback.html','wichtel-beitrag.html','abbestellen.html','wichtel-kind.html'];
const SEITEN=[...EINHORN, ...WICHTEL];
// Ausnahmen: Seiten mit eigener Bühne oder fremdem Besitz behalten eigene Farben (nicht aus dieser Liste streichen, ohne das Ticket zu nennen)
const AUSNAHMEN={
  'spiel.html':'UNICORN-173: eigene Bühne (Spiel), lädt basis.css nicht',
  'landing.html':'UNICORN-173: gehört Marketer, Farbwerte nur per MAR-Ticket angleichen',
  '../wichtel/index.html':'UNICORN-148: Landingpage von Marketer, per sha256 geprüft',
};

// ---------- basis.css im Kopf, vor den eigenen Stilen ----------
for(const s of SEITEN){
  const h=lies(s), kopf=h.split('</head>')[0], i=kopf.indexOf('<link rel="stylesheet" href="basis.css">');
  const style=kopf.indexOf('<style'), andere=kopf.search(/<link rel="stylesheet" href="(?!basis\.css)/);
  ok(i>0 && (style<0 || i<style) && (andere<0 || i<andere), s+': basis.css im Kopf, vor den eigenen Stilen');
  ok(!/basis\.css/.test(h.split('</head>')[1]||''), s+': basis.css nicht per Skript nachgeladen');
  ok(kopf.includes('<script src="bewegung.js"></script>'), s+': bewegung.js im Kopf (Seitenwechsel nur zu Seiten mit basis.css)');
}
for(const s of WICHTEL) ok(/<html lang="de" data-thema="wichtel"( data-look="winternacht")?>/.test(lies(s)), s+': <html data-thema="wichtel">');
// Look „Winternacht“ (UNICORN-198): ein Schalter an <html>; alle Wichtel-Seiten der App an (Teil 2: Eltern-Seite, Feedback, Beitrag, Abbestellen), Landingpage seit UNICORN-200 ebenfalls an
const WINTERNACHT=['wichtel-kind.html','wichtel.html','wichtel-feedback.html','wichtel-beitrag.html','abbestellen.html'];
for(const s of WINTERNACHT) ok(/<meta name="theme-color" content="#1d1712">/.test(lies(s)), s+': theme-color #1d1712 (kein heller Blitz beim Seitenwechsel, E5)');
for(const s of WICHTEL) ok(/ data-look="winternacht"/.test(lies(s).split('<head>')[0])===WINTERNACHT.includes(s), s+': Winternacht '+(WINTERNACHT.includes(s)?'an':'aus'));
// Landingpage /wichtel/ im Look „Winternacht“ (UNICORN-200, MAR-88): gleicher Schalter, gleiche theme-color wie die App
{ const L=fs.readFileSync(path.join(APP,'..','wichtel','index.html'),'utf8'); ok(/<html lang="de" data-thema="wichtel" data-look="winternacht">/.test(L) && /<meta name="theme-color" content="#1d1712">/.test(L), 'Landingpage /wichtel/: Winternacht an, theme-color #1d1712'); }
for(const s of EINHORN) ok(!/data-look/.test(lies(s)), s+': Einhorn ohne data-look');
// Plattform-Rahmen (UNICORN-203): Übersicht und Rechtliches neutral, Einhorn-Seiten auf :root
const PLATTFORM=['index.html','impressum.html','datenschutz.html'];
for(const s of EINHORN.filter(s=>!PLATTFORM.includes(s))) ok(!/data-thema=/.test(lies(s).split('<head>')[0]), s+': Einhorn ohne data-thema (Grundwerte auf :root)');
for(const s of PLATTFORM) ok(/<html lang="de" data-thema="plattform">/.test(lies(s)) && /<meta name="theme-color" content="#BDE5F8">/.test(lies(s)), s+': <html data-thema="plattform">, theme-color Himmel wie die Startseite (Frühling, UNICORN-491)');
ok(/\[data-thema="plattform"\]\{[^}]*--bg:#141416[^}]*--akzent:#F4F4F5/.test(lies('basis.css')), 'basis.css: Plattform-Block (Graphit, Akzent weiß)');
ok(/\[data-thema="plattform"\] \[data-welt="einhorn"\]\{[^}]*--akzent:#A78BFA/.test(lies('basis.css')) && /\[data-thema="plattform"\] \[data-welt="wichtel"\]\{[^}]*--akzent:#f2c66d/.test(lies('basis.css')), 'basis.css: Kacheln behalten den Akzent ihres Abenteuers');

// ---------- Keine :root-Farben außerhalb von basis.css ----------
const css=n=>{ const t=lies(n); return n.endsWith('.css') ? t : [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n'); };
const FARBE=/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|color-mix\(/i;
const geprueft=fs.readdirSync(APP).filter(n=>/\.(html|css)$/.test(n) && n!=='basis.css' && !AUSNAHMEN[n]);
ok(SEITEN.every(s=>geprueft.includes(s)) && geprueft.includes('dunkel.css') && geprueft.includes('stil.css'), 'Prüfung umfasst alle Eltern-Seiten, dunkel.css und stil.css ('+geprueft.length+' Dateien)');
for(const n of geprueft){
  const roots=[...css(n).matchAll(/(^|[},\s]):root\s*\{([^}]*)\}/g)].map(m=>m[2]);
  const farbig=roots.filter(r=>FARBE.test(r));
  ok(!farbig.length, n+': keine Farben auf :root'+(farbig.length?' ('+farbig[0].trim().slice(0,60)+' …)':''));
  ok(!/--(papier|tinte|rot|rot-tief|gruen|gelb|nacht|lila)\s*:/.test(css(n)), n+': keine alten Farb-Namen definiert');
}
for(const s of [...SEITEN,'dunkel.css','stil.css']){
  const alt=(css(s).match(/var\(--(papier|tinte|rot|rot-tief|gruen|gelb|nacht|lila)\b/g)||[]);
  ok(!alt.length, s+': nutzt nur die neuen Farb-Namen'+(alt.length?' ('+alt.join(', ')+')':''));
}

// ---------- Startseite und vier Landingpages ohne eigene Farbwerte (HPM-2 C1, UNICORN-537, aus MAR-198) ----------
// Weder im Stil der Seite noch in start/start.css, in style-Angaben oder in stop-color der Zeichnungen. Dieselbe Prüfung macht Marketer an seinen Kopien.
{ const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const FARBE_S=/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|color-mix\(/ig;
const funde=t=>(t.match(FARBE_S)||[]);
for(const s of ['einhorn/index.html','piraten/index.html','dino/index.html','ritter/index.html','start/index.html','index.html']){
  const h=R(s);
  const stil=[...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const attr=[...h.matchAll(/\sstyle="([^"]*)"/g)].map(m=>m[1]).join(' ');
  const svg=[...h.matchAll(/\s(?:stop-color|fill|stroke)="(#[^"]*)"/g)].map(m=>m[1]);
  const a=funde(stil), b=funde(attr);
  ok(!a.length, s+': keine Farbwerte im Stil der Seite'+(a.length?' ('+a.slice(0,3).join(', ')+')':''));
  ok(!b.length && !svg.length, s+': keine Farbwerte in style-Angaben und Zeichnungen'+(b.length||svg.length?' ('+[...b,...svg].slice(0,3).join(', ')+')':''));
}
const c=funde(R('start/start.css'));
ok(!c.length, 'start/start.css: keine Farbwerte'+(c.length?' ('+c.slice(0,3).join(', ')+')':''));
// Was bleiben muss: die Werte stehen jetzt in basis.css, die Seite nutzt sie
const basis=R('app/basis.css'), css=R('start/start.css');
for(const v of ['--schatten','--maske','--weich','--glas-hell','--glut-2-weich','--glut-3-weich','--f-tief','--f-schein'])
  ok(new RegExp(v+'\\s*:').test(basis) && css.includes('var('+v+')'), v+': in basis.css gesetzt, in start.css benutzt');
ok(/--licht-1\s*:/.test(basis) && R('start/index.html').includes('stop-color:var(--licht-1)'), 'Lichtschein am Regenbogen: Farben aus basis.css');
ok(['einhorn','piraten','dino','ritter'].every(x=>R(x+'/index.html').includes('border-top:1px solid var(--rand)')), 'Leiste .bleib: Rand aus basis.css (--rand)');
}

// ---------- Je Thema ein Wert ----------
const basis=lies('basis.css');
const block=sel=>{ const i=basis.indexOf(sel+'{'); return i<0 ? '' : basis.slice(i+sel.length+1, basis.indexOf('}', i)); };
const werte=b=>{ const o={}; for(const m of b.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) (o[m[1]]=o[m[1]]||[]).push(m[2].trim()); return o; };
const E=werte(block(':root')), W=werte(block('[data-thema="wichtel"]'));
const FARBEN=['--bg','--panel','--karte','--hover','--linie','--text','--leise','--akzent','--akzent-tief','--auf-akzent','--gut','--auf-gut','--achtung','--auf-achtung','--fehler','--hinweis-bg','--gewaehlt-bg','--rand','--buehne'];
const JE_THEMA=[...FARBEN,'--schrift-geschichte','--schatten-knopf','--schatten-dialog'];
for(const n of JE_THEMA) ok((E[n]||[]).length===1 && (W[n]||[]).length===1, n+': Einhorn '+(E[n]||['fehlt']).join(' | ')+' · Wichtel '+(W[n]||['fehlt']).join(' | '));
const FEST={'--raum-1':'4px','--raum-2':'8px','--raum-3':'12px','--raum-4':'16px','--raum-5':'24px','--raum-6':'32px','--breite':'35rem',
  '--ecke-karte':'14px','--ecke-feld':'12px','--ecke-bild':'18px','--dauer-kurz':'120ms','--dauer-mittel':'240ms','--dauer-lang':'380ms','--dauer-seite':'500ms',
  '--kurve-rein':'cubic-bezier(.2,1,.3,1)','--kurve-feder':'cubic-bezier(.2,1.3,.4,1)'};
for(const [n,v] of Object.entries(FEST)) ok((E[n]||[]).join()===v && !W[n], n+' = '+v+' (für alle Abenteuer gleich)');
// Eine Schrift für alle Knöpfe (UNICORN-216, HPM-5): die Plattform-Schrift steht nur in :root, Abenteuer unterscheiden sich in der Geschichten-Schrift
ok((E['--schrift']||[]).length===1 && /Avenir Next/.test(E['--schrift'][0]) && !W['--schrift'] && !/--schrift\s*:/.test(basis.slice(basis.indexOf('}', basis.indexOf(':root{'))).replace(/\/\*[\s\S]*?\*\//g,'')), 'Plattform-Schrift Avenir Next nur in :root, kein Abenteuer überschreibt sie');
ok(/Georgia/.test(W['--schrift-geschichte']), 'Wichtel: Geschichte Georgia');
// Ein Creme, ein Rot bei Wichtel (UNICORN-165): alle Rot-Werte gleich dem Akzent oder dessen dunkler Fassung
ok(W['--fehler'][0]===W['--akzent'][0] && W['--bg'][0]==='#fbf6ec', 'Wichtel: ein Rot ('+W['--akzent']+') und ein Creme ('+W['--bg']+')');

// ---------- Kontrast (HPM-2, C2) ----------
function lum(hex){ let h=hex.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); if(h==='fff') h='ffffff';
  return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0); }
const kontrast=(a,b)=>{ const x=lum(a), y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
const N=werte(block('[data-thema="wichtel"][data-look="winternacht"]'));
for(const n of FARBEN) ok((N[n]||[]).length===1, 'Winternacht '+n+': '+(N[n]||['fehlt']).join(' | '));
ok(N['--bg'][0]==='#1d1712' && N['--buehne'][0]===N['--bg'][0], 'Winternacht: Grund = Bühne ('+N['--bg']+'), kein heller Blitz');
for(const [vorn,hinten] of [['--blatt-text','--blatt'],['--blatt-leise','--blatt'],['--blatt-akzent','--blatt']]){
  const k=kontrast(N[vorn][0],N[hinten][0]); ok(k>=4.5, 'Winternacht Buch: '+vorn+' auf '+hinten+' '+k.toFixed(2)+' : 1');
}
for(const [name,T] of [['Einhorn',E],['Wichtel',W],['Winternacht',N]]){
  for(const [vorn,hinten] of [['--text','--bg'],['--text','--karte'],['--leise','--bg'],['--leise','--karte'],['--auf-akzent','--akzent'],['--akzent','--bg'],['--auf-gut','--gut'],['--auf-achtung','--achtung'],['--fehler','--karte']]){
    if(name!=='Winternacht' && /--(leise|fehler)/.test(vorn) && hinten==='--karte') continue;
    if(name!=='Winternacht' && /auf-(gut|achtung)/.test(vorn)) continue;
    const k=kontrast(T[vorn][0],T[hinten][0]);
    ok(k>=4.5, name+': '+vorn+' auf '+hinten+' '+k.toFixed(2)+' : 1');
  }
}

// ---------- Farbwelt Piraten (UNICORN-246): eigener Block, gleiche Namen, gleicher Kontrast ----------
{
  const P=werte(block('[data-thema="piraten"]'));
  for(const n of JE_THEMA) ok((P[n]||[]).length===1, 'Piraten '+n+': '+(P[n]||['fehlt']).join(' | '));
  ok(P['--buehne'] && P['--bg'] && P['--buehne'][0]===P['--bg'][0], 'Piraten: Grund = Bühne, kein heller Blitz');
  ok(!P['--schrift'] && Object.keys(FEST).every(n=>!P[n]), 'Piraten: Schrift, Abstände, Ecken und Bewegung wie überall');
  for(const [vorn,hinten] of [['--text','--bg'],['--text','--karte'],['--leise','--bg'],['--leise','--karte'],['--auf-akzent','--akzent'],['--akzent','--bg'],['--akzent','--karte'],['--auf-gut','--gut'],['--auf-achtung','--achtung'],['--fehler','--karte']]){
    const k=P[vorn]&&P[hinten] ? kontrast(P[vorn][0],P[hinten][0]) : 0;
    ok(k>=4.5, 'Piraten: '+vorn+' auf '+hinten+' '+k.toFixed(2)+' : 1');
  }
  ok(/\[data-thema="plattform"\] \[data-welt="piraten"\]\{[^}]*--akzent:#5CCFDD/.test(basis), 'basis.css: Kachel der Piraten in der Übersicht bekommt Türkis');
  ok(/html\[data-thema="piraten"\]\{background:var\(--bg\)\}/.test(basis), 'basis.css: Grund der Piraten ab dem ersten Bild');
  // welt.js setzt die Farbwelt aus ?thema=…: im Kopf jeder Seite einer Schatzsuche, gleich nach basis.css; Wichtel und Plattform brauchen es nicht
  for(const s of ['party.html','planer.html','bereit.html','druck.html','papier.html','vorlesen.html','vorausgeher.html','einladung.html','danke.html'])
    ok(lies(s).split('</head>')[0].includes('<link rel="stylesheet" href="basis.css"><script src="welt.js"></script>'), s+': welt.js im Kopf, gleich nach basis.css');
  ok(/<script src="welt\.js"><\/script>/.test(lies('spiel.html').split('</head>')[0]) && /html\[data-thema="piraten"\]\{--ground:#08141C;[^}]*--magic:#5CCFDD/.test(lies('spiel.html')), 'spiel.html: welt.js im Kopf, Farbwelt Piraten auf der Bühne');
  ok(/Welt\.setzen\(thema\)/.test(lies('einladung.html')) && /Welt\.setzen\(th\)/.test(lies('danke.html')), 'Einladung und Danke: Farbwelt aus dem Link');
  ok(lies('sw.js').includes("'./welt.js'"), 'sw.js: welt.js liegt für unterwegs bereit');
}

// ---------- Jede Schatzsuche bringt ihre Farbwelt mit (UNICORN-291, HPM-2 C1) ----------
// Gilt für jeden Ordner in app/themen/ mit tour.json. Einhorn steht auf :root; das Prüf-Abenteuer „probe“ ist ein Platzhalter und sieht aus wie Einhorn.
{
  const OHNE=['einhorn','probe'];
  const ids=fs.readdirSync(path.join(APP,'themen')).filter(d=>fs.existsSync(path.join(APP,'themen',d,'tour.json')) && !OHNE.includes(d));
  ok(ids.includes('piraten') && ids.includes('dino') && ids.includes('ritter'), 'Farbwelt: geprüft werden '+ids.join(', '));
  const spiel=lies('spiel.html');
  const gruende={Einhorn:E['--bg'][0], Wichtel:W['--bg'][0], Winternacht:N['--bg'][0], Plattform:werte(block('[data-thema="plattform"]'))['--bg'][0]};
  const akzente={Einhorn:E['--akzent'][0], Winternacht:N['--akzent'][0]};
  for(const id of ids){
    const T=werte(block('[data-thema="'+id+'"]'));
    const fehlt=JE_THEMA.filter(n=>(T[n]||[]).length!==1);
    ok(!fehlt.length, id+': eigener Block in basis.css mit allen Werten'+(fehlt.length?' (fehlt: '+fehlt.join(', ')+')':''));
    if(fehlt.length) continue;
    ok(T['--buehne'][0]===T['--bg'][0] && !T['--schrift'] && Object.keys(FEST).every(n=>!T[n]), id+': Grund = Bühne; Schrift, Abstände und Bewegung wie überall');
    for(const [vorn,hinten] of [['--text','--bg'],['--text','--karte'],['--leise','--bg'],['--leise','--karte'],['--auf-akzent','--akzent'],['--akzent','--bg'],['--akzent','--karte'],['--auf-gut','--gut'],['--auf-achtung','--achtung'],['--fehler','--karte']]){
      const k=kontrast(T[vorn][0],T[hinten][0]); ok(k>=4.5, id+': '+vorn+' auf '+hinten+' '+k.toFixed(2)+' : 1');
    }
    const gleichG=Object.keys(gruende).filter(n=>gruende[n].toLowerCase()===T['--bg'][0].toLowerCase());
    const gleichA=Object.keys(akzente).filter(n=>akzente[n].toLowerCase()===T['--akzent'][0].toLowerCase());
    ok(!gleichG.length && !gleichA.length, id+': Grund '+T['--bg'][0]+' und Akzent '+T['--akzent'][0]+' gibt es in keinem anderen Abenteuer'+(gleichG.concat(gleichA).length?' (gleich wie '+gleichG.concat(gleichA).join(', ')+')':''));
    gruende[id]=T['--bg'][0]; akzente[id]=T['--akzent'][0];
    ok(basis.includes('html[data-thema="'+id+'"]{background:var(--bg)}'), id+': Grund ab dem ersten Bild');
    const kachel=werte(block('[data-thema="plattform"] [data-welt="'+id+'"]'));
    ok(['--akzent','--akzent-tief','--auf-akzent'].every(n=>(kachel[n]||[])[0]===T[n][0]), id+': Kachel und Fahrplan in der Übersicht tragen den Akzent des Abenteuers');
    const m=spiel.match(new RegExp('html\\[data-thema="'+id+'"\\]\\{([^}]*)\\}')), S=m ? werte(m[1]+';') : {};
    ok(m && (S['--ground']||[])[0]===T['--bg'][0] && (S['--magic']||[])[0]===T['--akzent'][0] && (S['--ink']||[])[0]===T['--text'][0], id+': Bühne in spiel.html mit denselben Werten');
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
    ok(m && (S['--magic-rgb']||[])[0]===rgb(T['--akzent'][0]), id+': --magic-rgb passt zum Akzent');
  }
}

// ---------- Je Bauteil eine Definition ----------
// Definition = Regel, deren Selektor allein aus dem Bauteil besteht (auch mit Zusatz wie .knopf.leer oder .knopf:active).
// Regeln im Zusammenhang (.unten .knopf, ul.kauf a.knopf) sind Anordnung und erlaubt.
const BAUTEILE=['knopf','textknopf','karte','wahlkarte','fortschritt-schritte','fortschritt-stand','hinweis','unten','toast','ohne-netz','ladebalken','zum-drucken','on-stand'];
function regeln(t){ return [...t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/@media[^{]*\{/g,'').matchAll(/([^{}]+)\{[^{}]*\}/g)].map(m=>m[1].trim()); }
function definiert(t, k){ return regeln(t).filter(sel=>sel.split(',').some(x=>new RegExp('^\\.'+k+'(?![-\\w])[^\\s>+~]*$').test(x.trim()))).length; }
const dateien=[...geprueft, ...fs.readdirSync(APP).filter(n=>n.endsWith('.js'))];
for(const k of BAUTEILE){
  const in_basis=definiert(basis, k), sonst=dateien.filter(n=>!AUSNAHMEN[n] && definiert(n.endsWith('.js')?lies(n).replace(/'\s*\+\s*'/g,''):css(n), k));
  ok(in_basis>=1 && !sonst.length, '.'+k+': nur in basis.css definiert'+(sonst.length?' (auch in '+sonst.join(', ')+')':''));
}
ok(!dateien.filter(n=>!AUSNAHMEN[n]).some(n=>definiert(n.endsWith('.js')?lies(n):css(n),'fortschritt')), '.fortschritt: keine eigene Fassung mehr (jetzt .fortschritt-schritte und .fortschritt-stand)');
ok(definiert(basis,'karte')===1 && /\.karte\{[^}]*border-radius:var\(--ecke-karte\)/.test(basis), 'Karte: 14 px Ecken (--ecke-karte)');

// ---------- Offline: Service Worker und Wichtel-Lade-Liste ----------
const sw=lies('sw.js');
ok(sw.includes("'./basis.css'") && sw.includes("'./bewegung.js'"), 'Service Worker: basis.css und bewegung.js im Vorrat');
const WK=require(path.join(APP,'wichtel-kern.js')), WL=require(path.join(APP,'wichtel-laden.js'));
const urls=WL.liste([1], WK, null).map(x=>x.u);
for(const s of ['wichtel.html','wichtel-kind.html']){
  const links=[...lies(s).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
  ok(links.length && links.every(u=>urls.includes(u)), s+': Stile in der Wichtel-Lade-Liste ('+links.join(', ')+')');
}

// ---------- Im Browser: Knöpfe, Knopfleiste, Fokus, Farben je Thema ----------
const party={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
const plan={format:1,thema:'einhorn',variante:'a',kinder:6,strecke:1200,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001,lng:10+i*.001,name:'Ort '+i}))};
const WEGE=[
  ['Party Überblick', async p=>{ await p.goto(B+'/app/party.html?thema=einhorn'); await p.waitForSelector('.held'); }],
  ['Party Material besorgen', async p=>{ await p.goto(B+'/app/party.html?thema=einhorn'); await p.waitForSelector('.held'); await p.click('[data-oeffne="bestellen"]'); await p.waitForSelector('.ding'); }],
  ['Party Partytag', async p=>{ await p.goto(B+'/app/party.html?thema=einhorn'); await p.waitForSelector('.held'); await p.click('[data-oeffne="partytag"]'); await p.waitForTimeout(300); }],
  ['Startklar', async p=>{ await p.goto(B+'/app/bereit.html?thema=einhorn'); await p.waitForTimeout(500); }],
  ['Druck', async p=>{ await p.goto(B+'/app/druck.html?thema=einhorn'); await p.waitForTimeout(500); }],
  ['Vorausgeher', async p=>{ await p.goto(B+'/app/vorausgeher.html?thema=einhorn'); await p.waitForSelector('.fokus'); }],
  ['Planer', async p=>{ await p.evaluate(()=>localStorage.clear()); await p.goto(B+'/app/planer.html?thema=einhorn'); await p.waitForSelector('#planen:not([hidden])'); }],
  ['Planer Ende', async p=>{ await p.goto(B+'/app/impressum.html'); await p.evaluate(([a,b])=>{ localStorage.setItem('sj.party.einhorn',JSON.stringify(a)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(b)); }, [party, plan]); }],
  ['Danke', async p=>{ await p.goto(B+'/app/party.html?thema=einhorn'); await p.waitForSelector('.held'); await p.goto(await p.evaluate(()=>Party.dankeLink(Party.lesen('einhorn'), null))); await p.waitForTimeout(500); }],
  ['Wichtel Einstieg', async p=>{ await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los'); }],
  ['Wichtel Zeitplan', async p=>{ await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los'); await p.click('#los'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]'); await p.waitForSelector('#s-plan:not([hidden])'); }],
  ['Wichtel Material', async p=>{ await p.click('#material'); await p.waitForSelector('#s-material:not([hidden])'); }],
  ['Wichtel Feedback', async p=>{ await p.goto(B+'/app/wichtel-feedback.html?m=1'); await p.waitForSelector('#senden'); }],
];
(async()=>{
  const b=await chromium.launch(), fehler=[];
  const c=await b.newContext({viewport:{width:390,height:844}});
  // Der Browser-Teil läuft im Dunkelmodus: Das sind die Farben von vor UNICORN-491, sie bleiben Wert für Wert. Frühling prüft tests/modus.test.cjs.
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; try{ localStorage.setItem('sj.modus','dunkel'); }catch(e){} });
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
  await p.goto(B+'/app/impressum.html');
  await p.evaluate(([a,b])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(a)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(b)); }, [party, plan]);
  for(const [name, weg] of WEGE){
    await weg(p);
    const r=await p.evaluate(()=>{
      const sichtbar=e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e); return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='inline'; };
      const zuKlein=[...document.querySelectorAll('.knopf,.textknopf')].filter(sichtbar).map(e=>({t:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30), h:e.getBoundingClientRect().height, haupt:e.classList.contains('knopf') && !/\b(klein|mittel)\b/.test(e.className)}))
        .filter(x=>x.h<43.5 || (x.haupt && x.h<47.5));
      const leisten=[...document.querySelectorAll('.unten')].filter(sichtbar).map(u=>[...u.querySelectorAll('.knopf')].filter(k=>!k.classList.contains('leer')).length);
      return { zuKlein, leisten, anzahl:document.querySelectorAll('.knopf').length };
    });
    ok(!r.zuKlein.length, name+': Knöpfe ≥ 44 px, Hauptknopf ≥ 48 px'+(r.zuKlein.length?' ('+r.zuKlein.map(x=>x.t+' '+Math.round(x.h)+' px').join('; ')+')':''));
    ok(r.leisten.every(n=>n<=1), name+': höchstens ein gefüllter Knopf je Knopfleiste');
  }
  // Fokus sichtbar (Tastatur) auf Knopf, Textknopf und Wahl
  await p.evaluate(()=>localStorage.removeItem('sj.wichtel')); await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los'); await p.click('#los'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]'); await p.waitForSelector('#s-plan:not([hidden])');
  for(const sel of ['#s-plan .unten .knopf:not(.leer)','#s-plan .unten .knopf.leer','#material']){
    await p.locator(sel).focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    const o=await p.evaluate(()=>{ const e=document.activeElement, s=getComputedStyle(e); return { w:parseFloat(s.outlineWidth), st:s.outlineStyle, fv:e.matches(':focus-visible') }; });
    ok(o.fv && o.st!=='none' && o.w>=2, 'Wichtel: Fokus sichtbar auf '+sel+' ('+o.st+' '+o.w+' px)');
  }
  // Farben je Thema im Browser: Einhorn dunkel, Wichtel Creme; Hauptknopf nimmt den Akzent
  const farbe=(url,sel)=>p.goto(B+url).then(()=>p.waitForSelector(sel,{state:'attached'})).then(()=>p.evaluate(s=>{ const k=getComputedStyle(document.querySelector(s)), d=getComputedStyle(document.body); return [d.backgroundColor, k.backgroundColor, k.color]; }, sel));
  const w=await farbe('/app/wichtel.html','#los'), e=await farbe('/app/druck.html?thema=einhorn','.knopf:not(.leer)');
  ok(w[0]==='rgb(29, 23, 18)' && w[1]==='rgb(242, 198, 109)' && w[2]==='rgb(42, 28, 5)', 'Wichtel (Winternacht): dunkler Grund, Hauptknopf Kerzengold mit dunkler Schrift ('+w.join(' / ')+')');
  ok(e[0]==='rgb(15, 11, 23)' && e[1]==='rgb(167, 139, 250)' && e[2]==='rgb(22, 12, 43)', 'Einhorn: dunkler Grund, violetter Hauptknopf ('+e.join(' / ')+')');
  ok(await p.goto(B+'/app/index.html').then(()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor))==='rgb(20, 20, 22)', 'Übersicht: Grund Graphit (Plattform, UNICORN-203)');
  // UNICORN-203: Rahmen neutral, Funkel-Kachel violett
  await p.waitForSelector('.wm[data-welt="einhorn"] a.knopf',{state:'attached',timeout:10000}).catch(()=>{});   // die Party von oben: große Karte in den Farben ihres Abenteuers
  const pf=await p.evaluate(()=>{ const k=document.querySelector('.handy .wm[data-welt="einhorn"] a.knopf'); return [getComputedStyle(document.documentElement).getPropertyValue('--akzent').trim(), k?getComputedStyle(k).backgroundColor:'fehlt']; });
  ok(pf[0]==='#F4F4F5' && pf[1]==='rgb(167, 139, 250)', 'Übersicht: Akzent der Plattform weiß, Hauptknopf der Einhorn-Party violett ('+pf.join(' / ')+')');
  ok(await p.goto(B+'/app/impressum.html').then(()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor))==='rgb(20, 20, 22)', 'Impressum: Grund Graphit');
  // Winternacht (UNICORN-198): Kinder-Ansicht dunkel, Buch bleibt Papier, Landingpage bleibt hell
  await p.goto(B+'/app/wichtel-kind.html?nr=1'); await p.waitForSelector('#blatt',{state:'attached'});
  const wn=await p.evaluate(()=>{ const g=(s,k)=>getComputedStyle(document.querySelector(s))[k]; return [g('body','backgroundColor'), g('#blatt','backgroundColor'), g('#blatt','color'), g('#weiter','color'), g('#noch-einmal','color'), g('#fertig','backgroundColor')]; });
  ok(wn[0]==='rgb(29, 23, 18)' && wn[1]==='rgb(251, 246, 236)' && wn[2]==='rgb(59, 47, 37)' && wn[3]==='rgb(255, 255, 255)', 'Winternacht: dunkler Grund, Buchseite Papier mit Tinte, Pfeil weiß auf dunklem Kreis, UNICORN-209 ('+wn.slice(0,4).join(' / ')+')');
  ok(wn[4]==='rgb(248, 240, 227)' && wn[5]==='rgb(242, 198, 109)', 'Winternacht: Leiste hell auf dunkel, „Fertig“ in Kerzengold ('+wn.slice(4).join(' / ')+')');
  // Winternacht Teil 2: Eltern-Seite dunkel, Brief bleibt Papier, Ausdruck immer hell mit dunkler Schrift
  await p.goto(B+'/app/wichtel.html#geschichte-1'); await p.waitForSelector('.brief',{state:'attached'});
  const br=await p.evaluate(()=>{ const g=getComputedStyle(document.querySelector('.brief')); return [getComputedStyle(document.body).backgroundColor, g.backgroundColor, g.color]; });
  ok(br[0]==='rgb(29, 23, 18)' && br[1]==='rgb(251, 246, 236)' && br[2]==='rgb(59, 47, 37)', 'Winternacht Eltern-Seite: dunkler Grund, Brief Papier mit Tinte ('+br.join(' / ')+')');
  await p.emulateMedia({media:'print'});
  const dr=await p.evaluate(()=>{ const d=getComputedStyle(document.body); return [d.backgroundColor, d.color]; });
  await p.emulateMedia({media:'screen'});
  ok(dr[0]==='rgb(255, 255, 255)' && dr[1]==='rgb(59, 47, 37)', 'Winternacht Ausdruck: weißes Papier, dunkle Schrift ('+dr.join(' / ')+')');
  const lp=await p.goto(B+'/wichtel/').then(()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor));
  ok(lp==='rgb(29, 23, 18)', 'Landingpage /wichtel/: Winternacht-Grund wie die App ('+lp+')');
  ok(!fehler.length, 'keine Seitenfehler'+(fehler.length?': '+fehler.join(' | '):''));
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
