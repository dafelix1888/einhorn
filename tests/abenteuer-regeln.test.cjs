// Gemeinsame Regeln für alle Abenteuer (UNICORN-166, HPM-2): docs/abenteuer-regeln.md ist da, in CLAUDE.md verlinkt,
// jede Regel hat eine Zeile unter „Prüfungen im Repo“ und die genannten Testdateien gibt es.
// Dazu die Prüfungen, die quer über alle Eltern-Seiten, Landingpages und Plattform-Seiten gehen (Handy 390 px):
// A1 drei Teile je Abenteuer, A5 Kopfzeile, A6 Impressum und Datenschutz, B1/B2 feste Wörter, C1 basis.css ohne eigene
// Farben in :root, C3 Schrift ohne Serifen, C4 Knöpfe ≥ 44 px, C7 kein seitliches Scrollen (C7 auch auf den Kinder-Ansichten, 375 und 390 px).
// Bekannte Abweichungen stehen in AUSNAHMEN, jede mit Ticket. Neue Seiten in SEITEN, neue Abenteuer in ABENTEUER eintragen.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// Eltern-Seiten, Landingpages und Plattform-Seiten. Nicht dabei: Kinder-Ansichten (spiel, wichtel-kind), Gäste (danke,
// einladung), Vorausgeher, Druck und Weiterleitungen (wichtel-beitrag).
const SEITEN=['app/index.html','app/landing.html','einhorn/index.html','app/planer.html','app/party.html','app/bereit.html',
  'piraten/index.html','dino/index.html','ritter/index.html','wichtel/index.html','app/wichtel.html','app/wichtel-feedback.html',
  'app/impressum.html','app/datenschutz.html','app/abbestellen.html','app/bescheid.html','app/kontakt.html',   // bescheid: UNICORN-114, kontakt: UNICORN-503
  'app/einstellungen.html',   // Einstellungen (UNICORN-433)
  'start/index.html',   // Startseite (A11, UNICORN-365); / ist dieselbe Seite mit Weiche davor
  'app/papier.html','app/vorlesen.html',   // Schnellstart: ausdrucken und Tour starten ohne Tablet (UNICORN-478)
  '404.html'];   // Seite für falsche Adressen (UNICORN-465)
// A1: je Abenteuer Landingpage, Eltern-Bereich, Kinder-Ansicht
const ABENTEUER={
  einhorn:{landing:'app/landing.html', eltern:'app/planer.html', kinder:'app/spiel.html'},
  wichtel:{landing:'wichtel/index.html', eltern:'app/wichtel.html', kinder:'app/wichtel-kind.html'},
  // Freigeschaltet mit UNICORN-267. Noch nicht freigeschaltete Abenteuer (Status „bald“): landing:null und das Ticket in `fehlt`;
  // beim Freischalten muss die Landingpage da sein, sonst schlägt A1 an.
  piraten:{landing:'piraten/index.html', eltern:'app/planer.html', kinder:'app/spiel.html', thema:true},   // UNICORN-246
  dino:{landing:'dino/index.html', eltern:'app/planer.html', kinder:'app/spiel.html', thema:true},   // UNICORN-283
  ritter:{landing:'ritter/index.html', eltern:'app/planer.html', kinder:'app/spiel.html', thema:true},   // UNICORN-286
};
// Bekannte Abweichungen: Seite, Regel, Ticket. Ist das Ticket erledigt, Zeile löschen.
const AUSNAHMEN=[
];
const ausnahme=(seite,regel)=>AUSNAHMEN.find(a=>a.seite===seite && a.regel===regel);
const pruef=(seite,regel,c,t)=>{
  const a=ausnahme(seite,regel);
  if(a){ console.log((c?'ok   ':'bekannt')+' '+seite+': '+t+' – Ausnahme '+a.ticket+(c?' (erfüllt, Zeile in AUSNAHMEN löschen)':'')); return; }
  ok(c, seite+': '+t);
};

// 1. Datei, Verweis, Zuordnung Regel → Test
const regelnDa=fs.existsSync(W('docs/abenteuer-regeln.md'));
ok(regelnDa, 'docs/abenteuer-regeln.md liegt im Repo');
const doc=regelnDa ? R('docs/abenteuer-regeln.md') : '';
ok(/HPM-2/.test(doc.split('\n').slice(0,4).join('\n')), 'oben steht der Verweis auf HPM-2');
ok(/docs\/abenteuer-regeln\.md/.test(R('CLAUDE.md')) && /HPM-2/.test(R('CLAUDE.md')), 'CLAUDE.md verlinkt die Regeln (mit HPM-2)');
const ALLE=['A0','A1','A2','A3','A4','A5','A6','A7','A8','A9','B1','B2','C0','C1','C2','C3','C4','C5','C6','C7','C8','D1','D2','D3','E1','E2','E3','E4','E5','E6','A10','A11','H1','H2','H3','H4','H5','H6'];
const teile=doc.split('## Prüfungen im Repo'), regelTeil=teile[0], pruefTeil=(teile[1]||'').split('\n## ')[0];
const regelZeilen=new Set([...regelTeil.matchAll(/^\| ([A-EH]\d+) \|/gm)].map(m=>m[1]));
const pruefZeilen=new Map([...pruefTeil.matchAll(/^\| ([A-EH]\d+) \| (.+) \|$/gm)].map(m=>[m[1],m[2]]));
ok(ALLE.every(n=>regelZeilen.has(n)), 'alle Regeln A0 bis E6, A10, A11 und H1 bis H6 stehen im Text'+(ALLE.filter(n=>!regelZeilen.has(n)).length?' – fehlt '+ALLE.filter(n=>!regelZeilen.has(n)).join(' '):''));
ok(ALLE.every(n=>pruefZeilen.has(n)), 'jede Regel hat eine Zeile unter „Prüfungen im Repo“'+(ALLE.filter(n=>!pruefZeilen.has(n)).length?' – fehlt '+ALLE.filter(n=>!pruefZeilen.has(n)).join(' '):''));
const fehlend=[];
for(const [n,z] of pruefZeilen){
  const dateien=[...z.matchAll(/`(tests\/[^`]+)`/g)].map(m=>m[1]);
  if(!dateien.length && !/Sichtprüfung/.test(z)) fehlend.push(n+': weder Test noch Sichtprüfung');
  for(const d of dateien) if(!fs.existsSync(W(d))) fehlend.push(n+': '+d);
}
ok(fehlend.length===0, 'alle genannten Testdateien gibt es'+(fehlend.length?' – '+fehlend.join(', '):''));
for(const a of AUSNAHMEN) ok(/^UNICORN-\d+$|^MAR-\d+$/.test(a.ticket) && ALLE.includes(a.regel) && SEITEN.includes(a.seite), 'Ausnahme '+a.seite+' '+a.regel+' hat Ticket '+a.ticket);

// Alle Schatzsuchen mit Tour, auch die mit Status „bald“: Vor dem Freischalten sieht Felix sie schon (Fund vom 27.12.: Horn vom Einhorn bei der Detektivin).
// Ein Thema im Bau darf die Bausteine offen lassen: tour.json „handschrift“: „offen, UNICORN-<n>“. Dann gilt der neutrale Ersatz (tests/eigene-handschrift.test.cjs), freigeschaltet wird es so nicht.
const offen=id=>/^offen, UNICORN-\d+$/.test(JSON.parse(R('app/themen/'+id+'/tour.json')).handschrift||'');
const EIGENE=fs.readdirSync(W('app/themen')).filter(id=>!['einhorn','probe'].includes(id) && fs.existsSync(W('app/themen/'+id+'/tour.json')) && JSON.parse(R('app/themen/'+id+'/tour.json')).stationen && !offen(id));

// H2, H4 (UNICORN-354): jedes spielbare Thema außer Einhorn nennt in tour.json sein eigenes Gerät (`spiel.geraetForm`),
// keine zwei Themen teilen sich eine Form, und das Einhorn behält den Spiegel (keine Angabe). Gezeichnet in app/spiel.html (GERAET_FORMEN).
{
  const spielHtml=R('app/spiel.html'), formen=new Map();
  for(const id of EIGENE){
    const f=((JSON.parse(R('app/themen/'+id+'/tour.json')).spiel)||{}).geraetForm;
    ok(!!f && new RegExp('\\n  '+f+':function\\(').test(spielHtml), 'H2 '+id+': eigenes Gerät im Spiel ('+(f||'fehlt')+'), in app/spiel.html gezeichnet');
    if(f){ ok(!formen.has(f), 'H4 '+id+': Gerät „'+f+'“ gehört keinem anderen Thema'+(formen.has(f)?' (auch '+formen.get(f)+')':'')); formen.set(f,id); }
  }
  ok(!((JSON.parse(R('app/themen/einhorn/tour.json')).spiel)||{}).geraetForm, 'H4 Einhorn: ohne geraetForm, der Zauberspiegel bleibt');
}

// F1 (UNICORN-360): Jedes spielbare Abenteuer mit „Alles kaufen“ hat „Alles selbst machen“: jeder Kauf-Artikel und jede Station mit Kauf-Ding
// hat eine Fassung zum Selbermachen (tour.json → material.selbst.dinge, Form aus UNICORN-368).
{
  for(const id of ['einhorn'].concat(Object.entries(ABENTEUER).filter(([,a])=>a.thema).map(([id])=>id))){
    const M=JSON.parse(R('app/themen/'+id+'/tour.json')).material||{}, kauf=(M.kauf||{}).utensilien||[];
    if(!kauf.length) continue;
    const dinge=(M.selbst||{}).dinge||[], da=u=>dinge.some(d=>(d.statt||[]).includes(u));
    const loch=((M.gemischt||{}).stationen||[]).flatMap(st=>(st.kauf||[]).filter(u=>!dinge.some(d=>(d.statt||[]).includes(u) && (d.s||[]).includes(st.s))).map(u=>'Station '+st.s+' '+u));
    ok(dinge.length>0 && kauf.every(da) && !loch.length, 'F1 '+id+': jede Station mit Kauf-Ding hat eine Fassung zum Selbermachen'+(loch.length?' – fehlt: '+loch.join(', '):''));
  }
}

// H1, H4 (UNICORN-374): jedes spielbare Thema außer Einhorn hat seine eigene Skala neben dem Gerät (`spiel.skalaForm`),
// keine zwei Themen teilen sich eine Form, das Horn mit Regenbogen bleibt beim Einhorn. Gezeichnet in app/spiel.html (SKALA_FORMEN).
{
  const spielHtml=R('app/spiel.html'), formen=new Map();
  for(const id of EIGENE){
    const f=((JSON.parse(R('app/themen/'+id+'/tour.json')).spiel)||{}).skalaForm;
    ok(!!f && new RegExp('\\n  '+f+':function\\(').test(spielHtml), 'H4 '+id+': eigene Skala im Spiel ('+(f||'fehlt')+'), in app/spiel.html gezeichnet');
    if(f){ ok(!formen.has(f), 'H4 '+id+': Skala „'+f+'“ gehört keinem anderen Thema'+(formen.has(f)?' (auch '+formen.get(f)+')':'')); formen.set(f,id); }
  }
  ok(!((JSON.parse(R('app/themen/einhorn/tour.json')).spiel)||{}).skalaForm, 'H4 Einhorn: ohne skalaForm, das Horn bleibt');
  // Ritter: Skala und Zeichen in den Farben der sechs Zutaten, in derselben Reihenfolge wie auf Papier
  const zut=(JSON.parse(R('app/themen/ritter/papier.json')).zutaten||{}).liste||[], soll=zut.slice().sort((x,y)=>x.nr-y.nr).map(z=>z.farbe.toUpperCase());
  const ist=q=>{ const m=q.match(/ZUTAT_FARBEN=\[([^\]]+)\]/); return m ? m[1].replace(/'/g,'').split(',').map(x=>x.trim().toUpperCase()) : []; };
  ok(soll.length===6 && ist(spielHtml).join()===soll.join(), 'H2 Ritter: Skala in den sechs Zutaten-Farben wie auf Papier ('+ist(spielHtml).join(' ')+')');
  ok(ist(R('app/party.js')).join()===soll.join(), 'H2 Ritter: Zeichen (Kessel) in den sechs Zutaten-Farben wie auf Papier');
}

// H2, H4, H6 (UNICORN-362): jedes Thema mit eigener Farbwelt nennt in tour.json seine Feier (`spiel.feier`) und seine Bewegung
// (`spiel.bewegung`), keine zwei Themen teilen sich eine, beide gibt es in app/spiel.html (FEIERN, BEWEGUNGEN).
// Die Farben der Teile stehen je Thema in basis.css und gleich in spiel.html (--feier-1 bis --feier-5). Ablauf im Spiel: tests/feier.test.cjs.
{
  const spielHtml=R('app/spiel.html'), basis=R('app/basis.css'), feiern=new Map(), bewegungen=new Map();
  const block=(css, sel)=>{ const i=css.indexOf(sel); return i<0 ? '' : css.slice(i, css.indexOf('}', i)); };
  const farben=t=>(t.match(/--feier-[1-5]:\s*#[0-9A-Fa-f]{6}/g)||[]).map(x=>x.replace(/\s/g,'').toUpperCase()).join(' ');
  for(const id of ['einhorn', ...EIGENE]){
    const sp=(JSON.parse(R('app/themen/'+id+'/tour.json')).spiel)||{};
    ok(!!sp.feier && new RegExp('\\n  '+sp.feier+':\\{neu:').test(spielHtml), 'H2 '+id+': eigene Feier ('+(sp.feier||'fehlt')+'), in app/spiel.html');
    ok(!!sp.bewegung && new RegExp('[{ ]'+sp.bewegung+':1[,}]').test(spielHtml), 'H2 '+id+': eigene Bewegung ('+(sp.bewegung||'fehlt')+'), in app/spiel.html');
    if(sp.feier){ ok(!feiern.has(sp.feier), 'H4 '+id+': Feier „'+sp.feier+'“ gehört keinem anderen Thema'+(feiern.has(sp.feier)?' (auch '+feiern.get(sp.feier)+')':'')); feiern.set(sp.feier,id); }
    if(sp.bewegung){ ok(!bewegungen.has(sp.bewegung), 'H4 '+id+': Bewegung „'+sp.bewegung+'“ gehört keinem anderen Thema'+(bewegungen.has(sp.bewegung)?' (auch '+bewegungen.get(sp.bewegung)+')':'')); bewegungen.set(sp.bewegung,id); }
    const fb=farben(block(basis, id==='einhorn' ? ':root{' : '[data-thema="'+id+'"]{')), fs2=farben(block(spielHtml, id==='einhorn' ? ':root{--feier-1' : 'html[data-thema="'+id+'"]{'));
    ok(fb.split(' ').length===5, 'C1 '+id+': fünf Farben der Feier in basis.css');
    ok(fb===fs2, 'C1 '+id+': spiel.html trägt dieselben Farben der Feier wie basis.css');
  }
  const ein=(JSON.parse(R('app/themen/einhorn/tour.json')).spiel)||{};
  ok(ein.feier==='sterne' && ein.bewegung==='funkeln', 'H4 Einhorn: Sterne und Funkeln bleiben beim Einhorn');
}

// 2. A1: jedes freigeschaltete Abenteuer hat seine drei Teile
const themen=JSON.parse(R('app/themen/index.json')).themen.filter(t=>t.status==='verfuegbar');
for(const t of themen){
  const a=ABENTEUER[t.id];
  ok(!!a, 'A1: Abenteuer „'+t.id+'“ steht in ABENTEUER');
  if(a) ok(['landing','eltern','kinder'].every(k=>a[k] && fs.existsSync(W(a[k]))), 'A1: '+t.id+' hat Landingpage, Eltern-Bereich und Kinder-Ansicht');
}
// A1 vor dem Freischalten: eingetragene Abenteuer im Bau haben Eltern-Bereich und Kinder-Ansicht und ihr eigenes Thema;
// fehlt die Landingpage noch, steht dort das Ticket, das sie baut.
const alleThemen=JSON.parse(R('app/themen/index.json')).themen;
for(const [id,a] of Object.entries(ABENTEUER)){
  const t=alleThemen.find(x=>x.id===id);
  ok(!!t, 'A1: Abenteuer „'+id+'“ steht in app/themen/index.json');
  if(!t || t.status==='verfuegbar') continue;
  ok(['eltern','kinder'].every(k=>fs.existsSync(W(a[k]))), 'A1: '+id+' (im Bau) hat Eltern-Bereich und Kinder-Ansicht');
  if(a.thema) ok(fs.existsSync(W('app/themen/'+id+'/tour.json')), 'A1: '+id+' (im Bau) hat app/themen/'+id+'/tour.json');
  ok(a.landing ? fs.existsSync(W(a.landing)) : /^MAR-\d+$/.test(a.fehlt||''), 'A1: '+id+' (im Bau) hat Landingpage oder ein MAR-Ticket dafür'+(a.landing?'':' ('+a.fehlt+')'));
}
// Seiten mit Thema: Abenteuer, die die Einhorn-Seiten mit ?thema= nutzen, werden dort ebenfalls geprüft (A5, A6, B1, C3, C4, C7).
const THEMA_SEITEN=['app/planer.html','app/party.html','app/bereit.html'];
const geprueft=[...SEITEN];
for(const [id,a] of Object.entries(ABENTEUER)) if(a.thema) for(const s of THEMA_SEITEN) geprueft.push(s+'?thema='+id);

// 3. Statisch je Seite: C1 basis.css, keine eigenen Farbwerte in :root
const FARBE=/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i;
for(const s of SEITEN){
  const h=R(s);
  pruef(s,'C1', /<link[^>]+basis\.css/.test(h), 'C1 bindet basis.css ein');
  const wurzel=[...h.matchAll(/:root\s*\{([^}]*)\}/g)].map(m=>m[1]).join('');
  pruef(s,'C1', !FARBE.test(wurzel), 'C1 keine eigenen Farbwerte in :root');
}

// 4. Im Browser, Handy 390 px. Vier Seiten nebeneinander (UNICORN-525): dieselben Prüfungen in weniger als der halben Zeit, die Reihe stand an der Grenze (tests/auswahl.test.cjs).
const nebeneinander=async(liste,tun)=>{ const rest=[...liste]; await Promise.all([1,2,3,4].map(async()=>{ while(rest.length) await tun(rest.shift()); })); };
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});   // wie ein echtes Handy: ohne Maus sind die Trailer-Knöpfe der Kacheln 44 px hoch (UNICORN-541)
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await nebeneinander(geprueft, async s=>{
    const p=await c.newPage();
    await p.goto(B+'/'+s, {waitUntil:'load'}); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{
      const sichtbar=e=>{ const q=e.getBoundingClientRect(), st=getComputedStyle(e); return q.width>0 && q.height>0 && st.visibility!=='hidden' && st.display!=='none'; };
      const a=[...document.querySelectorAll('a')];
      const kz=document.querySelector('.kopfzeile');
      return {
        schatzweg: !!kz && [...kz.querySelectorAll('a')].some(x=>/Schatzweg/.test(x.textContent)),
        alle: !!kz && [...kz.querySelectorAll('a')].some(x=>/Alle Abenteuer/.test(x.textContent)),
        konto: !!(kz && [...kz.querySelectorAll('.kopf-konto')].some(e=>{ const r=e.getBoundingClientRect(); return !e.hidden && r.width>0 && r.height>0; })),
        imp: a.some(x=>/impressum\.html/.test(x.getAttribute('href')||'')), ds: a.some(x=>/datenschutz\.html/.test(x.getAttribute('href')||'')),
        schrift: getComputedStyle(document.body).fontFamily,
        breit: document.documentElement.scrollWidth,
        klein: [...document.querySelectorAll('button, .knopf')].filter(sichtbar).map(e=>({t:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,24), h:Math.round(e.getBoundingClientRect().height)})).filter(k=>k.h<44),
        text: document.body.innerText,
      };
    });
    pruef(s,'A5', r.schatzweg && r.alle && r.konto, 'A5 Kopfzeile mit „Schatzweg“, „Alle Abenteuer“ und Konto');
    const selbst=s.endsWith('impressum.html') ? 'imp' : s.endsWith('datenschutz.html') ? 'ds' : '';
    pruef(s,'A6', (r.imp||selbst==='imp') && (r.ds||selbst==='ds'), 'A6 Impressum und Datenschutz verlinkt');
    const bann=[['Gratis',/\bGratis\b/i],['iPad',/\biPad\b/],['Download',/\bDownload\b/i],['Eltern-Modus',/Eltern-?Modus/i],['Material kaufen',/Material kaufen/i]].filter(([,re])=>re.test(r.text)).map(([w])=>w);
    pruef(s,'B1', bann.length===0, 'B1/B2 feste Wörter'+(bann.length?' – gefunden: '+bann.join(', '):''));
    pruef(s,'C3', !/serif/i.test(r.schrift) || /sans-serif/i.test(r.schrift), 'C3 Grundschrift ohne Serifen ('+r.schrift.split(',')[0]+')');
    pruef(s,'C4', r.klein.length===0, 'C4 Knöpfe mindestens 44 px'+(r.klein.length?' – '+r.klein.slice(0,4).map(k=>'„'+k.t+'“ '+k.h+' px').join(', '):''));
    pruef(s,'C7', r.breit<=390, 'C7 kein seitliches Scrollen ('+r.breit+' px)');
    await p.close();
  });
  // C7 auch auf den Kinder-Ansichten, 375 und 390 px (UNICORN-258: Ring um den Spiegel ragte heraus)
  const kinderThemen=[...new Set([...themen.map(t=>t.id), ...Object.keys(ABENTEUER).filter(id=>ABENTEUER[id].thema)])].map(id=>({id}));
  await nebeneinander(kinderThemen.flatMap(t=>[375,390].map(w=>[t,w])), async([t,w])=>{
    const k=(ABENTEUER[t.id]||{}).kinder; if(k){
      const p=await c.newPage(); await p.setViewportSize({width:w,height:844});
      await p.goto(B+'/'+k+'?thema='+t.id, {waitUntil:'load'}); await p.waitForTimeout(400);
      const breit=await p.evaluate(()=>document.documentElement.scrollWidth);
      ok(breit<=w, k+'?thema='+t.id+': C7 kein seitliches Scrollen bei '+w+' px ('+breit+' px)');
      await p.close();
    }
  });
  // C1 mit geplanter Party (UNICORN-328): kein Einhorn-Lila auf Übersicht und Party-Seite anderer Abenteuer, Nebentext dort ab 4,5 : 1 (C2).
  // Auch die Kreise der Schritte zählen mit: Seit UNICORN-363 hat jedes Abenteuer eigene Farben. Themen im Bau gelten hier als spielbar, damit sie vor dem Freischalten geprüft sind.
  const lilaIn=()=>{
    const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const rgb=v=>{ cv.clearRect(0,0,1,1); cv.fillStyle='#000'; cv.fillStyle=v; cv.fillRect(0,0,1,1); return [...cv.getImageData(0,0,1,1).data]; };
    const LILA=[[167,139,250],[139,92,246],[59,42,100],[196,181,253],[43,33,71]];
    const ist=v=>{ const c=rgb(v); return c[3]>0 && LILA.some(l=>l.every((x,i)=>Math.abs(x-c[i])<=3)); };
    const funde=new Set(), FARBEN=/rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{6}/gi;
    for(const e of document.querySelectorAll('body *')){
      if(e.closest('.kopfzeile, .produkt, .kachel, .saison, .neu')) continue;   // .neu: Zeile eines anderen Abenteuers in seiner Farbwelt (UNICORN-347)
      const r=e.getBoundingClientRect(), st=getComputedStyle(e); if(!r.width || !r.height || st.visibility==='hidden') continue;
      const werte=[['color',st.color],['background',st.backgroundColor],['bild',st.backgroundImage.replace(/url\([^)]*\)/g,'')],['schatten',st.boxShadow]];
      if(parseFloat(st.borderTopWidth)) werte.push(['rand',st.borderTopColor]);
      if(e instanceof SVGElement) werte.push(['fill',st.fill],['stroke',st.stroke]);
      for(const [n,w] of werte) for(const x of (String(w).match(FARBEN)||[])) if(ist(x)) funde.add(n+' an '+e.tagName.toLowerCase()+'.'+(e.getAttribute('class')||e.id||(e.parentElement||e).getAttribute('class')||''));
    }
    return [...funde];
  };
  const stand=async (id, seite, da)=>{
    const t=JSON.parse(R('app/themen/'+id+'/tour.json')), cc=await b.newContext({viewport:{width:390,height:844}, reducedMotion:'reduce'});
    await cc.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await cc.route('**/themen/index.json*', r=>{ const j=JSON.parse(R('app/themen/index.json')); j.themen.forEach(x=>{ if(x.id===id){ x.status='verfuegbar'; x.tour='themen/'+id+'/tour.json'; } }); return r.fulfill({json:j}); });
    const p=await cc.newPage(); await p.goto(B+'/app/recht.js');
    await p.evaluate(([id,n])=>{ localStorage.setItem('sj.einfuehrung','fertig');
      localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:'a',kinder:6,strecke:900,stationen:Array.from({length:n},(_,i)=>({lat:53.55+i*0.001,lng:10+(i%3)*0.001,name:'Ort '+i}))}));
      localStorage.setItem('sj.party.'+id, JSON.stringify({format:1,thema:id,kind:{name:'Mia',alter:6},kinder:6,datum:new Date(Date.now()+30*864e5).toISOString().slice(0,10),start:'15:00',ort:'draussen',material:'kauf',erledigt:{},einkauf:{}})); }, [id, t.stationen.length]);
    await p.goto(B+'/app/'+seite); await p.waitForSelector(da, {timeout:10000}).catch(()=>{}); await p.waitForTimeout(400); return {p, cc};   // erst wenn die Ansicht da ist, sonst rot unter Last
  };
  const eigene=alleThemen.filter(t=>t.id!=='einhorn' && t.id!=='wichtel' && fs.existsSync(W('app/themen/'+t.id+'/tour.json'))).map(t=>t.id).filter(id=>id!=='probe');
  ok(['piraten','dino','ritter'].every(x=>eigene.includes(x)), 'C1 mit Party: Piraten, Dino und Ritter sind dabei ('+eigene.join(', ')+')');
  await nebeneinander(eigene.flatMap(id=>[['Übersicht','','.handy .wm'],['Überblick','party.html?thema='+id,'.held'],['„Material besorgen“','party.html?thema='+id+'#einkauf','.schritt-ansicht'],['„So spielt ihr“','party.html?thema='+id+'#so-spielt-ihr','#so-spielt-ihr'],['„Generalprobe“','party.html?thema='+id+'#s-route','.route-karte']].map(x=>[id,...x])), async([id, name, seite, da])=>{
    const {p, cc}=await stand(id, seite, da), sicht=await p.isVisible(da), l=await p.evaluate(lilaIn);
    ok(sicht && !l.length, 'C1 '+id+' '+name+': kein Einhorn-Lila'+(sicht?'':' – '+da+' fehlt')+(l.length?' – '+l.slice(0,5).join(', '):''));
    if(!seite){
      const k=await p.evaluate(()=>{
        const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), m=document.querySelector('.handy .wm'), st=getComputedStyle(m);   // Karte unter „Weitermachen“ (UNICORN-347)
        const misch=l=>{ cv.clearRect(0,0,1,1); l.forEach(v=>{ cv.fillStyle=v; cv.fillRect(0,0,1,1); }); return [...cv.getImageData(0,0,1,1).data].slice(0,3); };
        const hell=c=>{ const a=c.map(v=>{ v/=255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }); return .2126*a[0]+.7152*a[1]+.0722*a[2]; };
        const w=document.createElement('i'); m.appendChild(w); const wert=v=>{ w.style.color=v; return getComputedStyle(w).color; };
        const grund=[wert('var(--karte)')], tief=hell(misch(grund));   // Grund der Karte
        const r=[...m.querySelectorAll('.wm-kopf b, .wm-kopf span span')].map(e=>(hell(misch([getComputedStyle(e).color]))+.05)/(tief+.05)); w.remove();
        return {min:Math.min(...r), zeichen:(m.querySelector('svg.m-zeichen')||{}).getAttribute ? m.querySelector('svg.m-zeichen').getAttribute('class') : '', boegen:m.querySelectorAll('.m-bogen:not(.m-zeichen) path').length}; });
      ok(k.min>=4.5, 'C2 '+id+' Übersicht: Nebentext auf der hellsten Stelle der Karte mindestens 4,5 : 1 ('+k.min.toFixed(1)+')');
      ok(/form-/.test(k.zeichen) && !k.boegen, 'H4 '+id+' Übersicht: eigenes Zeichen ('+k.zeichen+'), keine Bögen (UNICORN-355)');
    }
    await cc.close();
  });
  { const {p, cc}=await stand('einhorn','','.handy .wm .m-bogen path'), n=await p.evaluate(()=>new Set([...document.querySelectorAll('.handy .wm .m-bogen path')].map(e=>getComputedStyle(e).stroke)).size);
    ok(n===6 && (await p.evaluate(lilaIn)).length>0, 'C1 Einhorn: Regenbogen und Lila bleiben (die Prüfung findet Lila, wenn es da ist)'); await cc.close(); }
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
