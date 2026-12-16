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
const SEITEN=['app/index.html','app/landing.html','app/planer.html','app/party.html','app/bereit.html',
  'piraten/index.html','wichtel/index.html','app/wichtel.html','app/wichtel-feedback.html',
  'app/impressum.html','app/datenschutz.html','app/abbestellen.html','app/bescheid.html'];   // bescheid: UNICORN-114
// A1: je Abenteuer Landingpage, Eltern-Bereich, Kinder-Ansicht
const ABENTEUER={
  einhorn:{landing:'app/landing.html', eltern:'app/planer.html', kinder:'app/spiel.html'},
  wichtel:{landing:'wichtel/index.html', eltern:'app/wichtel.html', kinder:'app/wichtel-kind.html'},
  // Freigeschaltet mit UNICORN-267. Noch nicht freigeschaltete Abenteuer (Status „bald“): landing:null und das Ticket in `fehlt`;
  // beim Freischalten muss die Landingpage da sein, sonst schlägt A1 an.
  piraten:{landing:'piraten/index.html', eltern:'app/planer.html', kinder:'app/spiel.html', thema:true},   // UNICORN-246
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
const ALLE=['A0','A1','A2','A3','A4','A5','A6','B1','B2','C0','C1','C2','C3','C4','C5','C6','C7','C8','D1','D2','D3','E1','E2','E3','E4','E5','E6'];
const teile=doc.split('## Prüfungen im Repo'), regelTeil=teile[0], pruefTeil=(teile[1]||'').split('\n## ')[0];
const regelZeilen=new Set([...regelTeil.matchAll(/^\| ([A-E]\d) \|/gm)].map(m=>m[1]));
const pruefZeilen=new Map([...pruefTeil.matchAll(/^\| ([A-E]\d) \| (.+) \|$/gm)].map(m=>[m[1],m[2]]));
ok(ALLE.every(n=>regelZeilen.has(n)), 'alle Regeln A0 bis E6 stehen im Text'+(ALLE.filter(n=>!regelZeilen.has(n)).length?' – fehlt '+ALLE.filter(n=>!regelZeilen.has(n)).join(' '):''));
ok(ALLE.every(n=>pruefZeilen.has(n)), 'jede Regel hat eine Zeile unter „Prüfungen im Repo“'+(ALLE.filter(n=>!pruefZeilen.has(n)).length?' – fehlt '+ALLE.filter(n=>!pruefZeilen.has(n)).join(' '):''));
const fehlend=[];
for(const [n,z] of pruefZeilen){
  const dateien=[...z.matchAll(/`(tests\/[^`]+)`/g)].map(m=>m[1]);
  if(!dateien.length && !/Sichtprüfung/.test(z)) fehlend.push(n+': weder Test noch Sichtprüfung');
  for(const d of dateien) if(!fs.existsSync(W(d))) fehlend.push(n+': '+d);
}
ok(fehlend.length===0, 'alle genannten Testdateien gibt es'+(fehlend.length?' – '+fehlend.join(', '):''));
for(const a of AUSNAHMEN) ok(/^UNICORN-\d+$|^MAR-\d+$/.test(a.ticket) && ALLE.includes(a.regel) && SEITEN.includes(a.seite), 'Ausnahme '+a.seite+' '+a.regel+' hat Ticket '+a.ticket);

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

// 4. Im Browser, Handy 390 px
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  for(const s of geprueft){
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
  }
  // C7 auch auf den Kinder-Ansichten, 375 und 390 px (UNICORN-258: Ring um den Spiegel ragte heraus)
  const kinderThemen=[...new Set([...themen.map(t=>t.id), ...Object.keys(ABENTEUER).filter(id=>ABENTEUER[id].thema)])].map(id=>({id}));
  for(const t of kinderThemen){
    const k=(ABENTEUER[t.id]||{}).kinder; if(!k) continue;
    for(const w of [375,390]){
      const p=await c.newPage(); await p.setViewportSize({width:w,height:844});
      await p.goto(B+'/'+k+'?thema='+t.id, {waitUntil:'load'}); await p.waitForTimeout(400);
      const breit=await p.evaluate(()=>document.documentElement.scrollWidth);
      ok(breit<=w, k+'?thema='+t.id+': C7 kein seitliches Scrollen bei '+w+' px ('+breit+' px)');
      await p.close();
    }
  }
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
