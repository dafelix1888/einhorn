// Piraten-Schatzsuche, Teil 1 (UNICORN-262, Teil 1 von UNICORN-246): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/piraten/: Texte aus docs/piraten/drehbuch-skizze.md, gemalte Bilder (UNICORN-265), Aufnahmen mit Kringels Stimme (UNICORN-266), noch nicht öffentlich.
// Geprüft: nicht freigeschaltet; Nachbesserungen von Strategist (4.12.) im Text; Planer, Party, Startklar,
// Generalprobe und Tour (draußen und drinnen) bis „zu Hause“ ohne Seitenfehler und ohne Einhorn-Wörter.
// Teil 2 (UNICORN-263): Material, Basteln, Packliste draußen und drinnen, Druckvorlagen nur mit Bild.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');

// 1. Inhalte
const tour=JSON.parse(lies('app/themen/piraten/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
const eintrag=katalog.themen.find(t=>t.id==='piraten');
ok(!!eintrag && eintrag.status==='verfuegbar', 'Piraten ist freigeschaltet (UNICORN-267)');
ok(tour.id==='piraten' && tour.stationen.length===7 && tour.stationenAnzahl===7, 'tour.json: 7 Stationen');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,wahl,wahl,plain,plain,finale', 'Stationen 3 und 4 Wahl (UNICORN-264), 7 finale, sonst plain');
ok(tour.appName==='Kringels Fernrohr', 'Das Tablet heißt in der Geschichte „Fernrohr“');
ok(tour.alter==='4 bis 8 Jahre', 'Alter 4 bis 8 (Strategist, 4.12.)');
const paket=JSON.parse(lies('stimmen/pakete/piraten-basis.json')), paketIndex=JSON.parse(lies('stimmen/pakete/piraten-index.json'));
ok(tour.stimmen.pakete.basis==='../stimmen/pakete/piraten-basis.json' && tour.stimmen.pakete.index==='../stimmen/pakete/piraten-index.json' && !tour.stimmen.datei, 'Aufnahmen: Paket und Index stehen in tour.json (UNICORN-266)');
ok(Object.keys(paket.clips).length>=42 && Object.keys(paket.clips).every(k=>paket.clips[k].b64.length>10000 && paketIndex.basis[k]===paket.clips[k].h), 'Aufnahmen: jede hat Ton und steht mit ihrer Fassung im Index');
const bilder=lies('app/themen/piraten/bilder.js');
ok(!/einhorn|funkel/i.test(bilder), 'bilder.js kennt kein Einhorn');
const pics=[].concat(...tour.stationen.map(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]));
ok(pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
// UNICORN-265: gemalte Bilder statt der gezeichneten Platzhalter
const fotos=[...bilder.matchAll(/:form\('[^']*', foto\('([a-z]+)'\)\)/g)].map(m=>m[1]);
const fotoDatei=n=>path.join(R,'app/themen/piraten/bilder',n+'.webp');
ok(pics.every(p=>fotos.includes(p)), 'Jedes Stationsbild ist ein gemaltes Bild (UNICORN-265)');
ok(fotos.length===17 && fotos.every(n=>fs.existsSync(fotoDatei(n)) && fs.statSync(fotoDatei(n)).size<150000), 'Alle 17 gemalten Bilder liegen im Ordner, jedes unter 150 KB');
ok(fotos.every(n=>new RegExp("FOTOS=\\[[^\\]]*'"+n+"'").test(bilder)), 'Jedes gemalte Bild wird beim Öffnen vorgeladen (für unterwegs ohne Internet)');
ok(tour.stationen[6].steps[0].pic==='kniffel' && tour.stationen[5].pic==='krabbe', 'Station 6 zeigt Kniffel schlafend, am Schluss wach');
const fin=tour.stationen[6].steps[0].say;
ok(/du hast immer nur allein gesucht/i.test(fin) && !/ihr habt immer nur allein/i.test(fin), 'Station 7: Kniffel spricht Kringel an (Nachbesserung 1)');
ok(/Tut mir leid!/.test(fin) && fin.indexOf('Tut mir leid!')<fin.indexOf('Darf ich mitspielen?'), 'Station 7: „Tut mir leid!“ vor „Darf ich mitspielen?“ (Nachbesserung 2)');
ok(/Ahoi, ihr Landratten! Hier spricht Käpt’n Kringel!/.test(tour.stationen[0].say), 'Begrüßung mit festem Satz');
ok(/Wer zusammenhält, findet jeden Schatz\./.test(tour.texte.ende), 'Schlusssatz');
const alles=JSON.stringify(tour);
ok(!/Schnitzeljagd|\bJagd\b|\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Einkaufsliste|Bastelliste/.test(alles), 'Keine alten Wörter, nichts vom Einhorn');

// 1b. Material, Basteln, Packliste (UNICORN-263)
const vb=tour.vorbereitung, dinge=new Set([...vb.noetig, ...vb.extras].map(x=>x.x)), uIds=new Set(tour.utensilien.map(u=>u.id));
ok(tour.utensilien.length>=6 && tour.utensilien.every(u=>u.id && u.name && u.menge), 'Material: Liste mit Namen und Menge');
const kaufbar=tour.utensilien.concat(tour.material.kauf.neu).filter(u=>!u.zuHause);
ok(kaufbar.length===8 && kaufbar.every(u=>/^B0[A-Z0-9]{8}$/.test(u.asin) && u.link==='https://www.amazon.de/dp/'+u.asin && typeof u.preis==='number' && u.preis>0 && !u.geschaetzt && !u.suche) && new Set(kaufbar.map(u=>u.asin)).size===8,
  'Material: alle acht Artikel haben einen festen, sauberen Link und einen geprüften Preis (UNICORN-317)');
ok(/^\d{4}-\d{2}-\d{2}$/.test(tour.preisStand||'') && !isNaN(new Date(tour.preisStand)), 'Material: Datum der Preise ist eingetragen (sonst „Invalid Date“ in der Liste)');
ok([...vb.noetig, ...vb.extras].every(x=>(x.u||[]).every(id=>uIds.has(id))), 'Jedes „u“ zeigt auf Material');
ok(vb.noetig.every(x=>x.notfalls), 'Jedes nötige Ding hat eine Notlösung');
for(const v of ['a','c']){
  const l=vb.liste[v], alleD=[...(l.vorher||[]), ...(l.mit||[]), ...l.stationen.flatMap(g=>g.d)];
  ok(l.stationen.map(g=>g.s).join(',')==='1,2,3,4,5,6,7', 'Packliste '+v+': alle 7 Stationen');
  ok(alleD.every(i=>dinge.has(i.ding)), 'Packliste '+v+': jedes „ding“ steht in nötig oder Extras');
  const fetzen=l.stationen.filter(g=>g.d.some(i=>/Fetzen \d/.test(i.x))).length;
  ok(fetzen===7, 'Packliste '+v+': an jeder Station ein Kartenfetzen ('+fetzen+')');
}
ok(vb.basteln.length>=3 && vb.basteln.every(b=>b.min>0 && b.ohne), 'Basteln: Aufgaben mit Minuten und „ohne“');
ok(JSON.stringify(tour.druckvorlagen.map(d=>d.datei))==='["druckvorlagen.html#karte","druckvorlagen.html#zeichen","druckvorlagen.html#krabbe"]', 'Druckvorlagen: Karte, Zeichen, Krabbe');
const dv=lies('app/themen/piraten/druckvorlagen.html');
const dvSeiten=dv.split('<section class="seite"').slice(1);
ok(dvSeiten.length===5, 'Druckvorlagen: 5 Seiten (Karte, Anker, Fisch, Krone, Krabbe)');
ok(dvSeiten.every(x=>!/<(text|h\d|p)\b/.test(x.split('</section>')[0])), 'Druckvorlagen: nur Bild, kein Text auf den Seiten');
ok((dv.match(/stroke-dasharray="3 2.5"/g)||[]).length>=2, 'Druckvorlagen: Schnittlinien für Karte und Krabbe');
// UNICORN-298: Schilder und Krabbe sind die gemalten Bilder aus dem Spiel, Katalog-Bild und Heldenbild auch. Alte Zeichnungen sind weg.
ok(['anker','fisch','krone','krabbe'].every(n=>dv.includes('href="bilder/'+n+'.webp"') && fs.existsSync(fotoDatei(n))), 'Druckvorlagen: Schilder und Krabbe zeigen die gemalten Bilder');
{ const kat=JSON.parse(lies('app/themen/index.json')).themen.find(x=>x.id==='piraten');
  ok(kat.cover==='themen/piraten/cover.webp' && kat.heldBild==='themen/piraten/figuren/kringel.webp' && [kat.cover,kat.heldBild].every(d=>fs.existsSync(path.join(R,'app',d))), 'Katalog: gemaltes Bild und gemalter Kringel, Dateien da');
  ok(!fs.readdirSync(path.join(R,'app/themen/piraten/figuren')).some(d=>/\.svg$/.test(d)), 'Figuren: keine gezeichneten Platzhalter mehr im Ordner'); }

// 1c. Drei Varianten (UNICORN-269): digital, kauf, gemischt. Die Texte passen zur Variante, draußen und drinnen.
// Reihenfolge wie in UNICORN-272 geplant: Station, dann Spielart (varianten.c.st), dann Block der Variante, darin „a“/„c“.
{
  const putzen=o=>{ ['digital','kauf','planer','ort','optionen','pic','arc','kind'].forEach(k=>delete o[k]); return o; };
  const fassung=(i, ort, mat)=>{
    const s=tour.stationen[i], o=Object.assign({}, s, ((tour.varianten[ort]||{}).st||{})[i]||{}), b=mat ? s[mat]||{} : {};
    Object.keys(b).forEach(k=>{ if(!/^[abc]$/.test(k)) o[k]=b[k]; });
    Object.assign(o, b[ort]||{});
    return JSON.stringify(putzen(o));
  };
  const m=tour.material||{};
  ok(m.digital && m.kauf && m.gemischt, 'Varianten: digital, kauf und gemischt beschrieben');
  ok(tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: jede Station hat „digital“ und „kauf“');
  const ding=/Kopft|Augenklappe|Kreide|Malerband|Schild|Socke|Eimer|Wäschekorb|Korb|Kuscheltier|Goldtaler|Schnipsel|Zeitung/;
  const basteln=/druck|schneid|bastel|\bmal(t|en)\b|kleb|anmalen|reißen/i;
  const liegt=/liegt Fetzen|Fetzen \d (nehmen|liegt)|Dahinter liegt|Unter dem (Eimer|Korb)/;
  for(const ort of ['a','c']){
    const d=tour.stationen.map((s,i)=>fassung(i, ort, 'digital')).join('\n'), k=tour.stationen.map((s,i)=>fassung(i, ort, 'kauf')).join('\n');
    const dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(liegt)||k.match(/Schild|Socke|Schnipsel|Zeitung/);
    ok(!dm, 'Variante digital ('+ort+'): kein Utensil, kein Basteln, kein Fetzen zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'Variante kauf ('+ort+'): kein Basteln, nichts Gedrucktes, kein Fetzen zum Hinlegen'+(km?' · gefunden: '+km[0]:''));
    ok(/Fernrohr/.test(d) && /Fetzen 1/.test(d) && /Fetzen 6/.test(d), 'Variante digital ('+ort+'): die Fetzen kommen ins Fernrohr');
  }
  const mt=JSON.stringify([m.digital.spiel, m.digital.texte, m.digital.haus]);
  ok(!ding.test(mt) && !basteln.test(mt) && m.digital.utensilien.length===0 && m.digital.basteln.length===0, 'Variante digital: Material leer, feste Texte ohne Utensil');
  const ids=tour.utensilien.map(u=>u.id).concat(m.kauf.neu.map(u=>u.id));
  ok(m.kauf.utensilien.every(id=>ids.includes(id)) && m.kauf.basteln.length===0, 'Variante kauf: jeder Artikel ist bekannt, kein Basteln');
  ok(m.kauf.utensilien.every(id=>!(tour.utensilien.find(u=>u.id===id)||{}).zuHause), 'Variante kauf: nichts davon ist „von zu Hause“');
  ok(m.gemischt.stationen.length===7 && m.gemischt.stationen.every(g=>g.kauf.every(id=>m.kauf.utensilien.includes(id))), 'Variante gemischt: je Station die Artikel aus „kauf“');
  // Texte für Erwachsene, Dinge, Packliste, Gaben und „braucht“ je Variante (UNICORN-277)
  {
    const D=m.digital, K=m.kauf, teile=['info','packen','liste','gaben','braucht'];
    ok(teile.every(k=>D[k] && K[k]) && Array.isArray(K.dinge), 'Varianten: Schritte für Erwachsene, Packen, Packliste, Gaben und „braucht“ je Variante');
    const dt=JSON.stringify(teile.map(k=>D[k]).concat([D.haus, D.spiel, D.texte])), df=dt.match(ding)||dt.match(basteln)||dt.match(liegt)||dt.match(/Kiste|Dose|Vorausgeher-Tasche/);
    ok(!df, 'Variante digital: Texte für Erwachsene und Listen ohne Utensil, ohne Basteln'+(df?' · gefunden: '+df[0]:''));
    const gedruckt=/Schild|Socke|Schnipsel|Zeitung|Flaschenpost|Plastikflasche|Kartenfetzen|Fetzen \d (unter|hinter|neben|an|am|in)\b|Druckvorlage/;
    const kt=JSON.stringify(teile.map(k=>K[k]).concat([K.dinge, K.haus, K.spiel])), kf=kt.match(basteln)||kt.match(liegt)||kt.match(gedruckt);
    ok(!kf, 'Variante kauf: Texte für Erwachsene und Listen ohne Basteln, nichts Gedrucktes, kein Fetzen zum Hinlegen'+(kf?' · gefunden: '+kf[0]:''));
    ok(!/Tablet oder Handy/.test(JSON.stringify([D, K])), 'Varianten: nur „Tablet“ (Wortliste)');
    ok(Object.keys(tour.info).every(k=>D.info[k] && D.info[k].a) , 'Variante digital: Schritte für Erwachsene zu jedem Schritt der Tour');
    ok(Object.keys(K.info).every(k=>tour.info[k] && K.info[k].a && Object.keys(tour.info[k]).every(o=>o==='a' || K.info[k][o] || !/Socke|Fetzen \d (unter|am)/.test(JSON.stringify(tour.info[k][o])))), 'Variante kauf: eigene Schritte decken auch drinnen ab, wo die Grundfassung ein Ding nennt');
    const offen=Object.keys(tour.info).filter(k=>!K.info[k] && (gedruckt.test(JSON.stringify(tour.info[k])) || liegt.test(JSON.stringify(tour.info[k])) || /Fetzen \d|Fetzen zusammenlegen/.test(JSON.stringify(tour.info[k]))));
    ok(!offen.length, 'Variante kauf: kein Schritt der Grundfassung mit Fetzen aus Papier bleibt stehen'+(offen.length?' · '+offen.join(', '):''));
    ok(K.dinge.every(d=>d.x && d.wofuer && !d.notfalls && ((d.u||[]).length ? d.u.every(id=>K.utensilien.includes(id)) : d.haus===true)) && K.utensilien.every(id=>K.dinge.some(d=>(d.u||[]).includes(id))),
      'Variante kauf: jedes Ding hat einen Artikel oder kommt von zu Hause, jeder Artikel wird gebraucht');
    const namen=K.dinge.map(d=>d.x), lose=[];
    ['a','c'].forEach(o=>{ const l=K.liste[o]; l.vorher.concat(l.mit, ...l.stationen.map(x=>x.d)).forEach(e=>{ if(e.ding && !namen.includes(e.ding)) lose.push(o+': '+e.ding); }); });
    ok(!lose.length && K.liste.a.stationen.length===5 && D.liste.a.stationen.length===0, 'Packliste je Variante: kauf nur Stationen mit Aufbau, digital ohne Aufbau'+(lose.length?' · '+lose.join(', '):''));
    // Nachbesserung Strategist (UNICORN-277): „braucht“ in „kauf“ nennt alles, „mit“ in „digital“ passt zu „Packen: Pause“
    ok(['a','c'].every(o=>['Kopftücher','Bälle','Krabbe','Schatzkiste','Vorausgeher'].every(w=>K.braucht[o].includes(w))) && /Kreide/.test(K.braucht.a) && /Eimer/.test(K.braucht.a) && /Malerband/.test(K.braucht.c) && /Wäschekorb/.test(K.braucht.c),
      'Variante kauf: „braucht“ nennt alle Dinge und den Vorausgeher');
    ok(['a','c'].every(o=>D.packen.gemeinsam.find(g=>/Pause/.test(g.t)).items.every(i=>i.split(', ').every(w=>D.liste[o].mit.some(e=>e.x.includes(w))))),
      'Variante digital: Was unter „Packen: Pause“ steht, steht auch in der Packliste unter „mit“');
    const graben=[tour.stationen[6], tour.stationen[6].digital, tour.stationen[6].kauf].map(x=>x.steps[2].say);
    ok(graben.every(x=>x===graben[0]) && !/Kiste/.test(graben[0]), 'Finale „Graben!“: ein Satz für alle Fassungen, ohne „Kiste“');
    ok(!/Dose|Tasche|Jacke|Decke/.test(JSON.stringify(tour.stationen[6].digital)) && /Urkunde/.test(D.texte.ende) && !/Stück|Goldtaler/.test(D.texte.ende+D.spiel.ende) && /Wer mag/.test(D.haus[1].x),
      'Finale digital: gutes Ende ohne Gegenstand, Schatz und Urkunde im Fernrohr, Schatz von zu Hause nur als Tipp');
    const ns=JSON.stringify(tour.namenSaetze.stellen), nf=ns.match(ding)||ns.match(/Kiste|Fetzen/);
    ok(!nf, 'Namens-Sätze nennen kein Ding, sie passen zu jeder Variante'+(nf?' · gefunden: '+nf[0]:''));
    ok(Object.keys(tour.erzaehler.kaka).length===0 && Object.keys(tour.erzaehler.gag).length===0, 'Erzähler: Piraten hat noch keine Erzähler-Sätze, nichts je Variante zu schreiben');
  }
  ok(fassung(1,'a')===JSON.stringify(putzen(Object.assign({}, tour.stationen[1]))), 'Ohne Variante bleibt die Fassung wie bisher');
  ok(typeof tour.spiel.digital==='undefined' && Object.values(tour.texte).every(x=>typeof x==='string'), 'Feste Texte der Varianten stehen unter „material“, „spiel“ und „texte“ bleiben wie bisher');
}

// 1e. Material-Weg: Preise der drei Karten aus den Preisen der Artikel (UNICORN-269, UNICORN-317). Kreide zählt nur draußen, Malerband und kein Eimer drinnen.
{
  const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
  require('vm').runInNewContext(lies('app/party.js'), box);   // party.js ohne Browser laden
  const Party=box.Party, frisch=()=>JSON.parse(lies('app/themen/piraten/tour.json'));
  const wege=ort=>Party.materialWege({thema:'piraten', kinder:10, ort:ort, vorausgeher:true, einkauf:{}}, frisch());
  const kaufen=ort=>Party.einkauf({thema:'piraten', kinder:10, ort:ort, vorausgeher:true, einkauf:{}, material:'kauf'}, frisch()).filter(x=>!x.zuHause).map(x=>x.id).join(',');
  const a=wege('draussen'), c=wege('drinnen'), zeile=w=>w.filter(x=>x.id!=='selbst').map(x=>x.preis).join(' · ');   // „Alles selbst machen“ (0 €) prüft fuenf-wege.test.cjs (UNICORN-359)
  ok(zeile(a)==='0 € · 0 bis 76 € · ab 76 €', 'Material-Weg draußen: „Ganz digital“ 0 €, „Gemischt“ 0 bis 76 €, „Alles kaufen“ ab 76 € ('+zeile(a)+')');
  ok(zeile(c)==='0 € · 0 bis 70 € · ab 70 €', 'Material-Weg drinnen: „Alles kaufen“ ab 70 € ('+zeile(c)+')');
  ok(!a.concat(c).some(x=>x.ohnePreis || /Preis folgt/.test(x.preis)), 'Material-Weg: keine Karte zeigt „Preis folgt“');
  ok(kaufen('draussen')==='u0,u1,u3,k0,k1,k2,k3' && kaufen('drinnen')==='u0,u2,u3,k0,k1,k3', '„Alles kaufen“: draußen Kreide und Eimer, drinnen Malerband, kein Eimer ('+kaufen('draussen')+' | '+kaufen('drinnen')+')');
  const st=Party.materialStationen({thema:'piraten', kinder:10, ort:'draussen', vorausgeher:true, einkauf:{}}, frisch());
  ok(st.filter(x=>x.waehlbar).map(x=>x.s).join('')==='12567' && st.filter(x=>x.waehlbar).every(x=>!x.ohnePreis && x.preis!=='Preis folgt'), '„Gemischt“: Stationen 1, 2, 5, 6 und 7 haben etwas zum Kaufen, jede mit Preis');
}

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function neu(opt){
    const c=await b.newContext(Object.assign({viewport:{width:393,height:852}}, opt||{}));
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(p.url().split('/').pop()+': '+e.message));
    p.on('response', r=>{ if(r.status()===404 && /\/app\//.test(r.url())) pf.push('404 '+r.url()); });
    return p;
  }
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  const PLAN={format:1,thema:'piraten',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-05T10:00:00Z',stationen:PUNKTE};

  // 2. Planer
  let p=await neu();
  await p.goto(B+'planer.html?thema=piraten'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Kringel/.test(pt) && !/Funkel|Einhorn/.test(pt), 'Planer zeigt die Piraten, nichts vom Einhorn');

  // 3. Party
  await p.evaluate(pl=>localStorage.setItem('sj.plan.piraten', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  ok(await p.getAttribute('[data-womit="papier"]','aria-pressed')==='true', 'Neue Party: „Auf Papier“ vorausgewählt (UNICORN-486)');
  await p.locator('[data-womit="tablet"]').click();
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.piraten')||'null'));
  ok(party && party.thema==='piraten' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  // Material-Weg (UNICORN-276): Eine neue Party mit Tablet hat „Gemischt“ vorgewählt. Ab hier prüft dieser Test die Grundfassung (mit Basteln),
  // deshalb die Wahl wieder herausnehmen; die Wege selbst prüft tests/material-weg.test.cjs.
  ok(party && party.material==='gemischt', 'Neue Party mit Tablet: Material-Weg „Gemischt“ vorgewählt');
  await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.party.piraten')); delete x.material; delete x.materialJe; localStorage.setItem('sj.party.piraten', JSON.stringify(x)); });
  // Die Kopf-Karte der Party nimmt ihren Satz aus dem Thema (UNICORN-280): Kartenfetzen statt Regenbogen.
  const kopfText=await p.evaluate(()=>document.body.innerText);
  ok(!/Funkel|Einhorn|Regenbogen|\bB[oö]gen\b/.test(kopfText) && /Die Schatzkarte ist zerrissen!/.test(kopfText) && /Kartenfetzen/.test(kopfText), 'Party-Übersicht: Kartenfetzen, nichts vom Einhorn, kein Regenbogen');

  // 4. Startklar und Druck
  await p.goto(B+'bereit.html?thema=piraten'); await p.waitForTimeout(1500);
  ok(!/lässt sich nicht laden/.test(await p.evaluate(()=>document.body.innerText)), 'Startklar lädt das Thema');
  await p.goto(B+'druck.html?thema=piraten'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Kringel/.test(dt) && /Mannschaft/.test(dt) && !/Funkel|Einhorn|Regenbogen/.test(dt), 'Druck: Einladung und Urkunde mit Kringel');
  // Farben des Abenteuers auf dem Gedruckten (UNICORN-246): Meerblau und Gold statt Regenbogen und Lila
  const df=await p.evaluate(()=>{ const u=document.querySelector('.urkunde'), e=document.querySelector('.einladung'), rgb=x=>getComputedStyle(x).color;
    return {rahmen:u.querySelector('svg.dw-voll').innerHTML, band:u.querySelector('svg.dw-band').innerHTML, szenen:document.querySelectorAll('.einladung svg.dw-szene').length, figur:u.querySelector('img.dw-figur').getAttribute('src'), urk:rgb(u.querySelector('h2')), ein:rgb(e.querySelector('h2')), dt:rgb(e.querySelector('dt')), hinweis:document.querySelector('.steuer .leise').textContent, farben:Party.druckFarben(null)}; });
  ok(df.urk==='rgb(11, 94, 117)' && df.ein===df.urk && df.dt===df.urk, 'Druck Piraten: Überschriften in Meerblau '+df.urk);
  // UNICORN-434: Tau-Rahmen, Band und Meer aus schatzkarte-welten.js statt eines einfachen Rands
  { const W=require('../app/schatzkarte-welten.js').holen('see');
    ok(/rx="7"/.test(df.rahmen) && df.rahmen.length>2000, 'Druck Piraten: Tau als Rahmen der Urkunde');
    ok(df.band.includes(W.banner) && df.szenen===2 && /kringel\.webp$/.test(df.figur) && !/#E23A3F|#9050C8/i.test(df.rahmen), 'Druck Piraten: rotes Band, Meer auf beiden Einladungen, Kringel auf der Urkunde, kein Regenbogen'); }
  ok(/Farben und Rahmen/.test(df.hinweis) && !/Regenbogen/.test(df.hinweis), 'Druck Piraten: Hinweis nennt keinen Regenbogenrand');
  ok(df.farben.titel==='#6B35C9' && df.farben.rand.length===6 && !df.farben.eigen, 'Ohne Angabe im Thema: Farben wie beim Einhorn');
  const kontrast=h=>{ const l=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)); return 1.05/(.2126*l[0]+.7152*l[1]+.0722*l[2]+.05); };
  ok(tour.druck && kontrast(tour.druck.titel)>=4.5, 'Druck Piraten: Schrift auf Weiß mindestens 4,5 : 1 (HPM-2 C2), ist '+kontrast(tour.druck.titel).toFixed(1));
  // 4b. Basteln und drucken (UNICORN-263): Liste und Druckvorlagen in der Party
  await p.goto(B+'party.html?thema=piraten#s-basteln'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const bt=await p.evaluate(()=>({html:document.body.innerHTML, text:document.body.innerText}));
  ok(/Schatzkarte drucken und in 7 Fetzen schneiden/.test(bt.text), 'Party, Basteln: Bastelliste der Piraten');
  ok(['karte','zeichen','krabbe'].every(t=>bt.html.includes('themen/piraten/druckvorlagen.html#'+t)), 'Party, Basteln: Druckvorlagen unter „Zum Ausdrucken“');
  await p.goto(B+'party.html?thema=piraten#s-bestellen'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const mt=await p.evaluate(()=>document.body.innerText);
  ok(/Kopftücher oder Augenklappen/.test(mt) && /Goldtaler/.test(mt), 'Party, Material besorgen: Piraten-Material');
  await p.goto(B+'themen/piraten/druckvorlagen.html#zeichen'); await p.waitForTimeout(400);
  const sicht=await p.evaluate(()=>[...document.querySelectorAll('.seite')].filter(s=>getComputedStyle(s).display!=='none').map(s=>s.getAttribute('aria-label')));
  ok(sicht.join('|')==='Zeichen-Schild Anker|Zeichen-Schild Fisch|Zeichen-Schild Krone', 'Druckvorlagen #zeichen zeigt nur die drei Schilder');
  await p.goto(B+'themen/piraten/druckvorlagen.html'); await p.waitForTimeout(300);
  // Farben der Piraten auch über den Druckvorlagen (UNICORN-246): Leiste in Nachtmeer, Knopf „Drucken“ in Türkis, kein Einhorn-Lila
  const dvf=await p.evaluate(()=>{ const st=(sel,k)=>{ const e=document.querySelector(sel); return e ? getComputedStyle(e)[k] : ''; };
    return { grund:st('body','backgroundColor'), leiste:st('.steuer','backgroundColor'), wahl:st('.steuer a:not([aria-current="true"])','backgroundColor'), rand:st('.steuer a:not([aria-current="true"])','borderTopColor'),
      knopf:st('.steuer button.haupt','backgroundColor'), knopfText:st('.steuer button.haupt','color'), hoch:parseFloat(st('.steuer button.haupt','height')), meta:(document.querySelector('meta[name="theme-color"]')||{}).content||'' }; });
  ok(dvf.grund==='rgb(8, 20, 28)' && dvf.leiste==='rgb(8, 20, 28)' && dvf.meta==='#08141C' && dvf.wahl==='rgb(18, 37, 48)', 'Druckvorlagen Piraten: Grund und Leiste in Nachtmeer '+JSON.stringify(dvf));
  ok(dvf.knopf==='rgb(92, 207, 221)' && dvf.knopfText==='rgb(4, 34, 42)' && dvf.hoch>=44, 'Druckvorlagen Piraten: Knopf „Drucken“ in Türkis, mindestens 44 px hoch');
  { const lum=c=>{ const [r,g,b]=c.match(/\d+/g).slice(0,3).map(v=>{ v/=255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }); return .2126*r+.7152*g+.0722*b; };
    const k=(x,y)=>{ const a=lum(x), b2=lum(y); return (Math.max(a,b2)+.05)/(Math.min(a,b2)+.05); };
    ok(k(dvf.knopf,dvf.knopfText)>=4.5 && k(dvf.rand,dvf.grund)>=3, 'Druckvorlagen Piraten: Schrift auf dem Knopf mindestens 4,5 : 1, Rand der Auswahl mindestens 3 : 1 (ist '+k(dvf.knopf,dvf.knopfText).toFixed(1)+' und '+k(dvf.rand,dvf.grund).toFixed(1)+')'); }
  ok(!/#0F0B17|#1C1630|#4B3F6B|#2A2340|#F2B90F/i.test(lies('app/themen/piraten/druckvorlagen.html')), 'Druckvorlagen Piraten: keine Einhorn-Farben mehr in Leiste und Knöpfen');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.seite')].every(s=>getComputedStyle(s).display!=='none')), 'Druckvorlagen ohne Auswahl zeigt alle Seiten');
  await p.context().close();

  // 5. Generalprobe und Tour bis „zu Hause“
  async function tour_(variante, probe){
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.piraten', JSON.stringify(pl)); }, [PLAN, variante]);
    await q.goto(B+'spiel.html?thema=piraten'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const s0=await q.evaluate(()=>({titel:document.title, fig:document.querySelector('#funkel3d canvas.figur-bild') ? document.querySelector('script[data-funkel3d]').src : ''}));
    const stationen=new Set(), worte=new Set(), bilderLeer=[]; let phase='', zuHause=false;
    for(let g=0; g<120; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) bilderLeer.push(s.i+'.'+s.st); }
      (await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' ').match(/Funkel|Einhorn|Regenbogen/g)||[]; })).forEach(w=>worte.add(w));
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const sichtbar=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await sichtbar('#btn-pop')){ await q.click('#btn-pop'); }
      else if(s.ph==='seek'){ await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); }); }
      else if(await sichtbar('#btn-main')){ await q.click('#btn-main'); }
      else if(await sichtbar('#choices .choice:not(.falsch)')){ await q.locator('#choices .choice:not(.falsch)').first().click(); }   // Station 3 und 4: der Reihe nach antippen (UNICORN-264)
      else if(await q.evaluate(()=>__zs.state().spur==='zeigen')){ await q.waitForTimeout(500); }
      else break;
      await q.waitForTimeout(300);
    }
    await q.context().close();
    return {s0, stationen:[...stationen].sort(), phase, zuHause, worte:[...worte], bilderLeer};
  }
  for(const [v,probe,name] of [['a',true,'Generalprobe draußen'],['a',false,'Tour draußen'],['c',false,'Tour drinnen']]){
    const r=await tour_(v, probe);
    ok(r.s0.titel==='Kringels Fernrohr' && /kringel\.js$/.test(r.s0.fig), name+': Fernrohr mit Namen und Figur von Kringel');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(!r.bilderLeer.length, name+': jede Station zeigt ein Bild'+(r.bilderLeer.length?' (fehlt: '+r.bilderLeer.join(', ')+')':''));
    ok(!r.worte.length, name+': kein „Funkel“, „Einhorn“ oder „Regenbogen“ auf dem Bildschirm'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
  }

  // 6. Station 3 „Zeichen im Nebel“ und Station 4 „Wer war das?“ (UNICORN-264)
  {
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(pl=>{ localStorage.clear(); localStorage.setItem('sj.plan.piraten', JSON.stringify(pl)); }, PLAN);
    await q.goto(B+'spiel.html?thema=piraten&probe=1'); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const lage=()=>q.evaluate(()=>{ const s=__zs.state(), mp=document.getElementById('mirror-pic'), ch=document.getElementById('choices');
      return {ph:s.phase, idx:s.idx, step:s.step, spur:s.spur||'', nebel:mp.classList.contains('nebel'), krone:!!mp.querySelector('svg[aria-label="Zeichen Krone"]'),
        main:getComputedStyle(document.getElementById('btn-main')).display!=='none' && !document.getElementById('btn-main').hidden ? document.getElementById('btn-main').innerText.trim() : '',
        wahl:ch.hidden ? [] : [...ch.querySelectorAll('.choice')].map(c=>c.getAttribute('data-id')), nochmal:(ch.querySelector('[data-spur-nochmal]')||{}).innerText||'',
        say:document.getElementById('scene-say').innerText, text:document.body.innerText}; });
    // zur Station 3 springen: die Tour per Knopf bis dorthin spielen
    for(let g=0; g<40; g++){ const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase,i:s.idx}; }); if(s.ph==='scene' && s.i===2) break;
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      if(await q.locator('#btn-pop').first().isVisible().catch(()=>false)) await q.click('#btn-pop');
      else if(s.ph==='seek') await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); });
      else await q.click('#btn-main');
      await q.waitForTimeout(250); }
    let l=await lage();
    ok(l.idx===2 && l.main==='Zeichen zeigen' && l.nebel && !l.wahl.length, 'Station 3: erst Nebel und Knopf „Zeichen zeigen“');
    await q.click('#btn-main'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && !l.nebel && l.krone, 'Station 3: die Krone ist zu sehen');
    await q.waitForTimeout(3300); l=await lage();
    ok(l.spur==='wahl' && l.nebel && l.wahl.join(',')==='anker,fisch,krone' && l.nochmal==='Noch mal zeigen', 'Station 3: nach 3 Sekunden Nebel, Anker, Fisch, Krone zum Antippen und „Noch mal zeigen“');
    ok(!/Spur/.test(l.text), 'Station 3: kein Wort „Spur“ auf dem Bildschirm');
    // Ohne Erzähler spricht Kringel „Nein“ und „erst alle antippen“ selbst, damit kein Kind lesen muss (UNICORN-246)
    await q.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({w:w,k:k,t:t}); return true; }; });
    const gesagt=async ()=>{ const g=await q.evaluate(()=>{ const x=window.LOG.slice(); window.LOG=[]; return x; }); return g[g.length-1]||{}; };
    await q.click('#choices .choice[data-id="anker"]'); await q.waitForTimeout(200); l=await lage();
    ok(l.step===0 && /Anker/.test(l.say), 'Station 3: falsches Zeichen, Kringel sagt etwas dazu');
    let g=await gesagt();
    ok(g.k==='s2.nein.anker' && /Anker/.test(g.t) && g.w!=='Erzähler', 'Station 3: Kringel spricht den Satz zum falschen Zeichen (Schlüssel s2.nein.anker)');
    await q.evaluate(()=>{ window.__hoer=null; });
    await q.click('#choices [data-spur-nochmal]'); await q.waitForTimeout(300); l=await lage();
    ok(l.spur==='zeigen' && l.krone, 'Station 3: „Noch mal zeigen“ zeigt die Krone wieder');
    await q.waitForTimeout(3300); l=await lage();
    ok(l.spur==='wahl' && l.wahl.length===3, 'Station 3: danach wieder die Wahl');
    await q.click('#choices .choice[data-id="krone"]'); await q.waitForTimeout(300); l=await lage();
    ok(l.step===1 && l.main==='Gefunden!' && /Krone/.test(l.say), 'Station 3: Krone richtig, weiter mit „Gefunden!“');
    // weiter zu Station 4
    for(let g=0; g<30; g++){ const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase,i:s.idx}; }); if(s.ph==='scene' && s.i===3) break;
      if(await q.locator('#btn-pop').first().isVisible().catch(()=>false)) await q.click('#btn-pop');
      else if(s.ph==='seek') await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); });
      else await q.click('#btn-main');
      await q.waitForTimeout(250); }
    await q.waitForSelector('#choices .choice[data-id="keiner"]', {timeout:5000}).catch(()=>{});
    l=await lage();
    ok(l.idx===3 && l.wahl.join(',')==='moewe,papagei,flossi,keiner' && !l.main, 'Station 4: Möwe, Papagei, Fisch und „Keiner von denen“ zum Antippen'+(l.wahl.length?'':' ('+JSON.stringify({ph:l.ph,i:l.idx,s:l.step,m:l.main,w:l.wahl})+')'));
    await q.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({w:w,k:k,t:t}); return true; }; });
    await q.click('#choices .choice[data-id="keiner"]'); await q.waitForTimeout(200); l=await lage();
    ok(l.step===0 && /erst alle drei/.test(l.say), 'Station 4: „Keiner“ geht erst, wenn alle drei angetippt sind');
    g=await gesagt();
    ok(g.k==='s3.zuerst' && /erst alle drei/.test(g.t), 'Station 4: Kringel spricht „erst alle drei antippen“ (Schlüssel s3.zuerst)');
    await q.click('#choices .choice[data-id="moewe"]'); await q.waitForTimeout(200); g=await gesagt();
    ok(g.k==='s3.nein.moewe' && /Pommes/.test(g.t), 'Station 4: Kringel spricht, warum die Möwe es nicht war (Schlüssel s3.nein.moewe)');
    await q.evaluate(()=>{ window.__hoer=null; });
    for(const [id,w] of [['moewe','Pommes'],['papagei','redet'],['flossi','Land']]){ await q.click('#choices .choice[data-id="'+id+'"]'); await q.waitForTimeout(200); l=await lage(); ok(new RegExp(w).test(l.say), 'Station 4: '+id+' sagt, warum sie es nicht war'); }
    await q.click('#choices .choice[data-id="keiner"]'); await q.waitForTimeout(300); l=await lage();
    ok(l.step===1 && l.main==='Geschafft!', 'Station 4: danach gelöst, weiter mit „Geschafft!“');
    await q.context().close();
  }

  // 7. Schluss der Fassung „digital“ (UNICORN-288): Schatzkiste im Fernrohr auftippen, danach die Urkunde. Gleiche Bausteine wie beim Einhorn (UNICORN-274).
  {
    const DS=tour.material.digital.spiel, U=DS.urkunde||{}, BU=DS.bunt||{};
    ok(BU.pic==='truhe' && BU.teile===5 && U.text && U.fuer.length<=17 && /Kringel/.test(U.text) && !(tour.spiel||{}).bunt && !(tour.spiel||{}).urkunde && !(tour.material.kauf.spiel||{}).urkunde && /Urkunde/.test(DS.endeTun),
      'Schluss digital: Schatzkiste mit 5 Tipps und Urkunde „'+(U.fuer||'')+'“, nur in „digital“');
    const auf=async (party, zustand)=>{ const q=await neu(); await q.addInitScript(()=>{ try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
      await q.goto(B+'recht.js');
      await q.evaluate(([pl, pa, zu, sp])=>{ localStorage.clear(); localStorage.setItem('sj.plan.piraten', JSON.stringify(pl));
        if(pa) localStorage.setItem('sj.party.piraten', JSON.stringify(Object.assign({thema:'piraten', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00'}, pa)));
        localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:pl.stationen.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0}, zu))); }, [PLAN, party, zustand, tour.speicher]);
      await q.goto(B+'spiel.html?thema=piraten'); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(1200); return q; };
    const knopf=q=>q.evaluate(()=>{ const k=document.getElementById('btn-main'); return k.hidden ? '' : k.textContent; });
    const titel=q=>q.evaluate(()=>document.getElementById('scene-title').textContent);
    const kiste=q=>q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.truhe'); if(!s) return null; const m=document.getElementById('mirror').getBoundingClientRect(), R=m.width/2;
      const drin=[...s.querySelectorAll('.truhe-taler circle, rect.main')].every(e=>{ const r=e.getBoundingClientRect(); return Math.hypot(r.left+r.width/2-m.left-R, r.top+r.height/2-m.top-R)<=R; });
      return {taler:s.querySelectorAll('.truhe-taler').length, offen:s.classList.contains('offen'), name:s.getAttribute('aria-label'), drin}; });
    let q=await auf({material:'digital'}, {idx:6, phase:'scene', step:2});
    ok(await knopf(q)==='Schatz gefunden!', 'Station 7 digital, „Graben!“: Knopf „Schatz gefunden!“');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(600);
    let k=await kiste(q);
    ok(await q.evaluate(()=>__zs.state().phase)==='end' && !!k && k.taler===0 && !k.offen && k.drin && await titel(q)===BU.titel && await knopf(q)===BU.go, 'Danach liegt die Schatzkiste zu im Fernrohr: „'+BU.titel+'“, Knopf „'+BU.go+'“ '+JSON.stringify(k));
    await q.evaluate(()=>document.getElementById('mirror').click()); await q.waitForTimeout(250);
    k=await kiste(q);
    ok(!!k && k.taler===1 && !k.offen && /1 von 5/.test(k.name), 'Ein Tipp auf das Fernrohr: der Deckel geht ein Stück auf, ein Goldtaler springt heraus');
    for(let i=0;i<4;i++){ await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(200); }
    k=await kiste(q);
    ok(!!k && k.taler===5 && k.offen && k.drin && await knopf(q)==='Heimweg starten' && !(await q.evaluate(()=>__zs.spiegel().urkunde)), 'Nach fünf Tipps ist die Kiste offen, alle Goldtaler liegen im Fernrohr, Knopf „Heimweg starten“');
    await q.waitForTimeout(2000);
    ok(await q.evaluate(u=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'); if(!__zs.spiegel().urkunde || !s) return false; const l=s.getAttribute('aria-label'); return l.indexOf(u.text)>=0 && l.indexOf(u.fuer)>=0 && [].map.call(s.querySelectorAll(':scope > g > text'), x=>x.textContent).join('|')==='Urkunde|'+u.fuer; }, U) && await titel(q)===U.titel,
      'Kurz danach kommt die Urkunde ins Fernrohr: „Urkunde“, „'+U.fuer+'“, „'+U.titel+'“');
    ok(await q.evaluate(()=>{ const s=document.querySelector('#mirror-pic svg.urk-bild'), m=document.getElementById('mirror').getBoundingClientRect(), r=s.querySelector('rect').getBoundingClientRect(); return 13*s.getBoundingClientRect().width/200>=12 && r.left>=m.left && r.right<=m.right && r.top>=m.top && r.bottom<=m.bottom && !!s.querySelector('image, svg, path'); }), 'Urkunde liegt ganz im Fernrohr, kleinste Schrift mindestens 12 px, mit Bild von Käpt’n Kringel');
    const erw=await q.evaluate(()=>document.body.innerText);
    ok(!/undefined/.test(erw) && await q.evaluate(()=>!/undefined/.test(__zs.hauptText ? document.getElementById('scene-say').textContent : '')), 'Schluss ohne zweiten Satz: kein „undefined“ im Text');
    ok(!/Funkel|Spiegel|Regenbogen|Einhorn/.test(erw), 'Schluss digital: kein Wort aus der Einhorn-Tour auf dem Bildschirm'+((erw.match(/Funkel|Spiegel|Regenbogen|Einhorn/)||[''])[0] ? ' · gefunden: '+erw.match(/Funkel|Spiegel|Regenbogen|Einhorn/)[0] : ''));
    await q.reload(); await q.waitForSelector('#scene-say', {state:'attached'}); await q.waitForTimeout(900);
    ok(await q.evaluate(()=>__zs.spiegel().urkunde && !!document.querySelector('#mirror-pic svg.urk-bild')), 'Nach Neuladen steht die Urkunde sofort wieder da');
    await q.evaluate(()=>document.getElementById('btn-main').click()); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>__zs.state().phase)==='heim', '„Heimweg starten“ führt auf den Heimweg');
    await q.evaluate(()=>{ const state=__zs.state(); state.step=1; __zs.zeigen(); }); await q.waitForTimeout(700);
    const ab=await q.evaluate(()=>{ const a=document.getElementById('abschluss'), k=a.querySelector('.ab-urkunde'); if(a.hidden || !k) return null; const r=k.getBoundingClientRect(), z=[...a.querySelectorAll('.ab-urkunde,.ab-satz,.ab-mitmachen,.ab-leiste')].map(e=>e.getBoundingClientRect());
      return {text:k.innerText, alles:a.innerText, links:r.left, rechts:r.right, breit:innerWidth, quer:document.documentElement.scrollWidth>innerWidth, schrift:Math.min(...[...k.querySelectorAll('p')].map(x=>parseFloat(getComputedStyle(x).fontSize))), ueber:z.some((x,i)=>i>0 && x.top<z[i-1].bottom-1), unten:z[z.length-1].bottom, hoch:innerHeight}; });
    ok(!!ab && ab.text.indexOf(U.fuer)>=0 && ab.text.indexOf(U.text)>=0 && /Käpt’n Kringel/.test(ab.text) && /Urkunde gemeinsam ansehen/.test(ab.alles) && !/Funkel|Regenbogen|Einhorn/.test(ab.alles), 'Schluss-Seite: Urkunde mit Satz und Käpt’n Kringels Namen, „Urkunde gemeinsam ansehen“, kein Einhorn-Wort'+(ab ? '' : ' · keine Urkunde'));
    ok(!!ab && ab.links>=0 && ab.rechts<=ab.breit && !ab.quer && ab.schrift>=14 && !ab.ueber && ab.unten<=ab.hoch, 'Schluss-Seite passt bei 393 × 852 px auf einen Bildschirm, nichts überlappt, Schrift mindestens 14 px '+JSON.stringify(ab && {u:ab.unten, h:ab.hoch, s:ab.schrift, ue:ab.ueber}));
    await q.context().close();
    q=await auf({material:'kauf'}, {idx:6, phase:'end'});
    ok(!(await kiste(q)) && !(await q.evaluate(()=>__zs.spiegel().urkunde)) && await knopf(q)==='Heimweg starten', '„Alles kaufen“: Schluss wie bisher mit der echten Kiste, keine Urkunde im Fernrohr');
    await q.context().close();
    q=await auf({material:'gemischt', materialJe:{'6':'digital'}}, {idx:6, phase:'end', bunt:5});
    ok(await q.evaluate(()=>__zs.spiegel().urkunde), '„Gemischt“, letzte Station digital: Urkunde im Fernrohr');
    await q.context().close();
  }

  // Eigene Farbwelt (UNICORN-246): Nachtmeer mit Türkis auf Eltern-Seiten und im Spiel, Einhorn bleibt Lila
  {
    const q=await neu(); await q.context().addInitScript(()=>{ try{ localStorage.setItem('sj.modus','dunkel'); }catch(e){} });   // Farben von vor UNICORN-491; Frühling: tests/modus.test.cjs
    const welt=async (u, name)=>{ await q.goto(B+u); await q.waitForTimeout(400);
      return q.evaluate(n=>{ const h=document.documentElement, s=getComputedStyle(h); return { thema:h.getAttribute('data-thema'), akzent:s.getPropertyValue(n).trim(), grund:getComputedStyle(document.body).backgroundColor, html:s.backgroundColor, leiste:(document.querySelector('meta[name="theme-color"]')||{}).content||'' }; }, name); };
    for(const s of ['party.html','planer.html','bereit.html','druck.html','vorausgeher.html']){
      const w=await welt(s+'?thema=piraten','--akzent');
      ok(w.thema==='piraten' && w.akzent==='#5CCFDD' && w.html==='rgb(8, 20, 28)' && w.leiste==='#08141C', 'Farbwelt Piraten auf '+s+' (Akzent Türkis, Grund Nachtmeer, Leiste gleich) '+JSON.stringify(w));
    }
    let w=await welt('spiel.html?thema=piraten&probe=1','--magic');
    ok(w.thema==='piraten' && w.akzent==='#5CCFDD' && w.grund==='rgb(8, 20, 28)', 'Farbwelt Piraten im Spiel '+JSON.stringify(w));
    w=await welt('party.html?thema=einhorn','--akzent');
    ok(w.thema===null && w.akzent==='#A78BFA' && w.leiste.toUpperCase()==='#0F0B17', 'Einhorn bleibt Lila, ohne data-thema '+JSON.stringify(w));
    w=await welt('spiel.html?thema=einhorn&probe=1','--magic');
    ok(w.thema===null && w.akzent==='#A78BFA', 'Einhorn im Spiel bleibt Lila '+JSON.stringify(w));
    w=await welt('party.html?thema=probe','--akzent');
    ok(w.thema==='probe' && w.akzent==='#A78BFA', 'Thema ohne eigene Farbwelt sieht aus wie Einhorn '+JSON.stringify(w));
    await q.context().close();
  }

  // 9. Einladung für Gäste (UNICORN-246): Bild und Gruß kommen aus der Themenliste, nicht aus festen Einhorn-Dateien
  {
    const q=await neu();
    const link=d=>'einladung.html?e='+Buffer.from(JSON.stringify(d)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    const gast=t=>({t, n:'Mia', a:6, d:'2027-03-06', s:'15:00', w:'bei uns zu Hause', b:'17:30', o:'draussen', r:'2027-02-27', tel:'', h:''});
    const stand=()=>q.evaluate(()=>{ const i=document.getElementById('bild'), k=document.getElementById('probe');
      return {src:i ? i.getAttribute('src') : '', da:!!i && i.complete && i.naturalWidth>0 && !i.hidden, zoom:i ? getComputedStyle(i).transform : '', alt:i ? i.alt : '', gruss:!!k, von:(document.querySelector('.von')||{}).textContent||''}; });
    await q.goto(B+link(gast('piraten'))); await q.waitForSelector('#bild'); await q.waitForTimeout(500);
    let s=await stand();
    ok(s.da && s.src===eintrag.heldBild && s.zoom==='none', 'Einladung Piraten: zeigt Käpt’n Kringel, Bild geladen, ohne Einhorn-Zoom '+JSON.stringify(s));
    ok(/Kringel/.test(s.alt) && /Kringel lädt ein/.test(s.von), 'Einladung Piraten: Käpt’n Kringel lädt ein');
    ok(s.gruss===!!eintrag.hoerprobe, 'Einladung Piraten: Knopf „Gruß anhören“ nur, wenn es eine Aufnahme gibt');
    await q.goto('about:blank'); await q.goto(B+link(gast('einhorn'))); await q.waitForSelector('#bild'); await q.waitForTimeout(500);
    s=await stand();
    ok(s.da && s.src==='themen/einhorn/figuren/funkel.svg' && s.zoom==='none' && s.gruss && /Funkel lädt ein/.test(s.von), 'Einladung Einhorn: zeigt die gemalte Funkel (UNICORN-456) mit Gruß '+JSON.stringify(s));
    // 10. Urkunde als Bild für Gäste (danke.html) und Druck beim Einhorn: Rand und Schrift je Abenteuer (UNICORN-246)
    const farbe=(x,y)=>q.evaluate(a=>{ const d=document.getElementById('urkunde').getContext('2d').getImageData(a[0],a[1],1,1).data; return d[0]+','+d[1]+','+d[2]; }, [x,y]);
    // UNICORN-434: Urkunde im Kleid der Geschichte (druckschmuck.js); Tau, Band und Meer bei den Piraten, Regenbogen beim Einhorn
    const enthaelt=(rgb)=>q.evaluate(z=>{ const d=document.getElementById('urkunde').getContext('2d').getImageData(0,0,1200,1600).data; let n=0; for(let i=0;i<d.length;i+=16) if(Math.abs(d[i]-z[0])<14 && Math.abs(d[i+1]-z[1])<14 && Math.abs(d[i+2]-z[2])<14) n++; return n; }, rgb);
    await q.goto(B+link(gast('piraten')).replace('einladung.html','danke.html')); await q.waitForSelector('#urkunde[data-schmuck="fertig"]', {timeout:15000}).catch(()=>{});
    const rot=await enthaelt([179,38,30]), meer=await enthaelt([159,208,214]), lila=await enthaelt([142,68,194]);
    ok(await q.locator('#urkunde').getAttribute('data-schmuck')==='fertig' && rot>2000 && meer>2000 && lila<200, 'Danke Piraten: Urkunde mit rotem Band und Meer, ohne Einhorn-Lila ('+[rot,meer,lila].join(' | ')+')');
    await q.goto('about:blank'); await q.goto(B+link(gast('einhorn')).replace('einladung.html','danke.html')); await q.waitForSelector('#urkunde[data-schmuck="fertig"]', {timeout:15000}).catch(()=>{});
    ok(await enthaelt([142,68,194])>2000 && await farbe(600,2)!=='0,0,0', 'Danke Einhorn: Urkunde mit lila Band');
    // Ohne Schmuck (Dateien fehlen): einfacher Rand in den Farben des Abenteuers (UNICORN-246)
    await q.route('**/druckschmuck.js', r=>r.abort());
    await q.goto('about:blank'); await q.goto(B+link(gast('piraten')).replace('einladung.html','danke.html')); await q.waitForSelector('#urkunde'); await q.waitForTimeout(900);
    const aussen=await farbe(36,700), mitte=await farbe(60,700), innen=await farbe(84,700);
    ok(aussen==='14,116,144' && mitte==='217,164,65' && innen==='14,116,144' && await farbe(110,700)==='255,253,248', 'Danke Piraten ohne Schmuck: Rand Meerblau, Gold, Meerblau ('+[aussen,mitte,innen].join(' | ')+')');
    await q.unroute('**/druckschmuck.js');
    await q.evaluate(()=>localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:6},datum:'2027-03-06',start:'15:00',kinder:6,ort:'draussen'})));
    await q.goto(B+'druck.html?thema=einhorn'); await q.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
    const de=await q.evaluate(()=>{ const u=document.querySelector('.urkunde'); return u ? {rahmen:u.querySelector('svg.dw-voll').innerHTML, band:u.querySelector('svg.dw-band').innerHTML} : null; }), WE=require('../app/schatzkarte-welten.js');
    ok(de && WE.teile.FARBIG.every(f=>de.rahmen.includes(f)) && de.band.includes(WE.holen('zauberwald').banner), 'Druck Einhorn: Regenbogen als Rahmen, lila Band');
    // 11. Schein und weiche Schrift der Eltern-Seiten (UNICORN-246): bei den Piraten kein Einhorn-Lila mehr, Einhorn bleibt
    const LILA=/59, ?42, ?100|167, ?139, ?250|139, ?92, ?246/;                    // #3B2A64, #A78BFA, #8B5CF6
    const zahl=c=>{ const m=String(c).match(/-?\d*\.?\d+/g).map(Number); return /^color\(/.test(c) ? m.slice(0,3).map(x=>x*255) : m.slice(0,3); };
    const hell=c=>{ const [r,g,b]=zahl(c).map(v=>{ v/=255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }); return .2126*r+.7152*g+.0722*b; };
    const kontrast=(a,b2)=>{ const x=hell(a), y=hell(b2); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
    const stil=(sel,eig)=>q.evaluate(a=>{ const e=document.querySelector(a[0]); return e ? getComputedStyle(e)[a[1]] : ''; }, [sel,eig]);
    await q.goto('about:blank'); await q.goto(B+link(gast('piraten'))); await q.waitForSelector('#bild'); await q.waitForTimeout(300);
    let grund=await stil('body','backgroundImage'), weich=await stil('.titel p','color'), bg=await stil('body','backgroundColor');
    ok(/gradient/.test(grund) && !LILA.test(grund), 'Einladung Piraten: Schein oben ohne Lila ('+grund.slice(0,90)+')');
    ok(weich!=='rgb(217, 210, 232)' && kontrast(weich,bg)>=7, 'Einladung Piraten: weiche Schrift aus den Piraten-Farben, Kontrast '+kontrast(weich,bg).toFixed(1)+' : 1');
    await q.goto('about:blank'); await q.goto(B+link(gast('piraten')).replace('einladung.html','danke.html')); await q.waitForSelector('#urkunde'); await q.waitForTimeout(300);
    grund=await stil('body','backgroundImage');
    ok(/gradient/.test(grund) && !LILA.test(grund), 'Danke Piraten: Schein oben ohne Lila');
    await q.evaluate(()=>localStorage.setItem('sj.party.piraten', JSON.stringify({format:1,thema:'piraten',kind:{name:'Mia',alter:6},datum:'2027-03-06',start:'15:00',kinder:6,ort:'draussen'})));
    await q.goto(B+'party.html?thema=piraten'); await q.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await q.waitForTimeout(300);
    const lilaParty=await q.evaluate(re=>{ const r=new RegExp(re), fund=[];
      document.querySelectorAll('body, body *').forEach(e=>{ if(e.closest('.kreis')) return;   // Kreise der Schritte tragen je Schritt eine eigene Farbe, auch Lila
        const s=getComputedStyle(e); ['backgroundImage','backgroundColor','borderTopColor','boxShadow','color'].forEach(k=>{ if(r.test(s[k])) fund.push((e.getAttribute('class')||e.tagName)+' '+k); }); });
      return [...new Set(fund)].slice(0,6); }, LILA.source);
    ok(await stil('.held','backgroundImage')!=='' && !lilaParty.length, 'Party Piraten: kein Einhorn-Lila in Kopf, Schritten und Karten'+(lilaParty.length?': '+lilaParty.join(' | '):''));
    // Bögen im Kopf der Party (UNICORN-246): bei den Piraten Türkis und Gold im Wechsel, kein Regenbogen; beim Einhorn bleibt der Regenbogen
    const boegen=()=>q.evaluate(()=>[...document.querySelectorAll('.bogen .b')].map(e=>getComputedStyle(e).stroke));
    // Seit UNICORN-355 (HPM-2 H4): bei den Piraten die Schatzkarte aus Fetzen statt Bögen
    const bp=await boegen(), karte=await q.evaluate(()=>{ const s=document.querySelector('.bogen svg.form-schatzkarte'); return s ? s.querySelectorAll('.t').length : 0; });
    ok(!bp.length && karte>=5, 'Party Piraten: Schatzkarte mit '+karte+' Fetzen im Kopf, keine Bögen');
    await q.evaluate(()=>localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:6},datum:'2027-03-06',start:'15:00',kinder:6,ort:'draussen'})));
    await q.goto(B+'party.html?thema=einhorn'); await q.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await q.waitForTimeout(300);
    const be=await boegen();
    ok(be.length>=5 && new Set(be).size===be.length && be[0]==='rgb(239, 90, 111)', 'Party Einhorn bleibt: Regenbogen, jeder Bogen in eigener Farbe');
    await q.goto(B+'vorausgeher.html?thema=piraten'); await q.waitForSelector('.fokus', {timeout:8000}).catch(()=>{});
    grund=await stil('.fokus','backgroundImage');
    ok(/gradient/.test(grund) && !LILA.test(grund), 'Vorausgeher Piraten: Karte der nächsten Station ohne Lila');
    await q.evaluate(()=>localStorage.setItem('sj.modus','dunkel'));   // Farben von vor UNICORN-491
    await q.goto('about:blank'); await q.goto(B+link(gast('einhorn'))); await q.waitForSelector('#bild'); await q.waitForTimeout(300);
    ok(/59, 42, 100/.test(await stil('body','backgroundImage')) && await stil('.titel p','color')==='rgb(217, 210, 232)', 'Einladung Einhorn im Dunkelmodus: lila Schein und helle Schrift wie bisher');
    await q.evaluate(()=>localStorage.removeItem('sj.modus'));
    await q.context().close();
  }

  // 12. Partytag (UNICORN-246): Die Sätze zum Partytag kommen aus dem Abenteuer (`partytag` in tour.json). Piraten, Dino und Drache
  // haben keine Kreidespur von der Haustür und keine Tattoos; das Einhorn bleibt. „Startklar“ zeigt dieselben Sätze wie die Party.
  {
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(pl=>{ localStorage.clear(); localStorage.setItem('sj.plan.piraten', JSON.stringify(pl));
      localStorage.setItem('sj.party.piraten', JSON.stringify({format:1,thema:'piraten',kind:{name:'Mia',alter:6},datum:new Date(Date.now()+12*864e5).toISOString().slice(0,10),start:'15:00',kinder:6,ort:'draussen',vorausgeher:false})); }, PLAN);
    await q.goto(B+'party.html?thema=piraten#s-partytag'); await q.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await q.waitForTimeout(500);
    const tag=await q.evaluate(async()=>{ const pl={stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9}))}, r={};
      for(const th of ['piraten','dino','ritter','einhorn']){ const tour=await (await fetch('themen/'+th+'/tour.json')).json();
        for(const [ort,vg] of [['draussen',true],['draussen',false],['drinnen',false]]){
          const a=Party.aufgaben({thema:th,ort,vorausgeher:vg,kinder:6,start:'15:00',datum:'2027-03-01',kind:{name:'Mia'}}, tour, pl).find(x=>x.id==='partytag');
          r[th+'.'+ort+'.'+vg]={alles:[a.kurz, [].concat(a.text).join(' '), ...a.teile.map(x=>x.titel+' '+(x.text||''))].join(' | '), ids:a.teile.map(x=>x.id), uhr:Object.fromEntries(a.teile.map(x=>[x.id,x.uhr]))}; } }
      return r; });
    const EINHORN=/Tattoo|Hufe|Pfoten|Zauberspiegel|\bSpiegel\b|Kreidespur/;
    for(const [th,geraet] of [['piraten','das Fernrohr'],['dino','die Lupe'],['ritter','das Zauberbuch']]){
      const f=Object.keys(tag).filter(k=>k.startsWith(th+'.')).filter(k=>EINHORN.test(tag[k].alles) || tag[k].ids.includes('kreide') || !tag[k].alles.includes('Alle da? Dann '+geraet+' aufwecken.'));
      ok(!f.length, 'Partytag '+th+': keine Kreidespur von der Haustür, keine Tattoos, kein Spiegel; Tourstart nennt '+geraet+(f.length?' ('+f.join(', ')+')':''));
    }
    ok(tag['piraten.draussen.false'].uhr.aufbau==='14:05' && /Ab 14:05 Uhr lauft ihr einmal die Strecke ab und baut die Stationen auf, etwa 30 Minuten\./.test(tag['piraten.draussen.false'].alles), 'Partytag Piraten ohne Vorausgeher: Stationen aufbauen um 14:05, im Text genannt');
    ok(/alle zusammenholen und das Fernrohr aufwecken\./.test(tag['piraten.drinnen.false'].alles), 'Partytag Piraten drinnen: „das Fernrohr aufwecken“');
    ok(tag['einhorn.draussen.true'].ids.includes('kreide') && /Hufe, dann kleine Pfoten\./.test(tag['einhorn.draussen.true'].alles) && /Tattoos verteilen, dann den Zauberspiegel aufwecken\./.test(tag['einhorn.draussen.true'].alles) && tag['einhorn.draussen.false'].uhr.kreide==='13:50',
      'Partytag Einhorn bleibt: Kreidespur mit Hufen und Pfoten, Tattoos, Zauberspiegel');
    const pt=await q.evaluate(()=>document.body.innerText);
    ok(/Alle da\? Dann das Fernrohr aufwecken\./.test(pt) && !EINHORN.test(pt), 'Party Piraten, Schritt „Partytag“: Sätze der Piraten auf dem Bildschirm');
    await q.goto(B+'bereit.html?thema=piraten'); await q.waitForFunction(()=>/Fernrohr starten/.test(document.getElementById('los').textContent), null, {timeout:8000}).catch(()=>{}); await q.waitForTimeout(300);
    const st=await q.evaluate(()=>document.body.innerText);
    ok(/Alle da\? Dann das Fernrohr aufwecken\./.test(st) && /Stationen aufbauen/.test(st) && !EINHORN.test(st), 'Startklar Piraten: dieselben Sätze wie die Party, nichts vom Einhorn');
    await q.context().close();
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
