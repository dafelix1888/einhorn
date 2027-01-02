// Funde aus dem dritten Neuling-Durchgang (Felix, 31. Dezember 2026, UNICORN-552 bis UNICORN-558). Jeder Fall war vorher rot.
// Ohne Browser stehen UNICORN-552 (Packliste) und UNICORN-553 (Stationsnamen) in tests/neuling.test.cjs, hier alles, was eine Seite braucht.
const { chromium }=require('playwright'), fs=require('fs'), path=require('path');
const W=process.env.BASIS||'http://localhost:8765', B=W+'/app/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',n),'utf8')), roh=n=>fs.readFileSync(path.join(R,n),'utf8'), THEMEN=['einhorn','piraten','dino','ritter'];

// ---------- Ohne Browser ----------
{ // UNICORN-554: Eltern heißen „ihr“ (HPM-2 D1), auch im Satz zum Versteck
  ok(!/\bsuch eine Stelle\b/.test(roh('app/planer.js')) && /sucht eine Stelle abseits vom Weg/.test(roh('app/planer.js')), 'Planer: „sucht eine Stelle abseits vom Weg“, nicht „such“');
  // Einhorn, Station 6 und 7: „Gesucht“ (wo) und „Passt gut“ (planer.ort) nennen denselben Ort
  const e=lies('einhorn/tour.json').stationen, orte=s=>[s.planer.ort].concat(['papier','digital','offen','kauf'].map(k=>(s.planer[k]||{}).ort)).filter(Boolean);
  ok(/Ruhige Ecke/.test(e[5].wo) && /Hügel/.test(e[5].wo) && orte(e[5]).every(o=>/ruhige Ecke/i.test(o) && /Hügel/.test(o)), 'Einhorn, Station 6: beide Angaben nennen die ruhige Ecke und den Hügel');
  ok(/Bank oder Baum/.test(e[6].wo) && orte(e[6]).length===4 && orte(e[6]).every(o=>/Bank oder ein Baum/.test(o) && /Hügel/.test(o)), 'Einhorn, Station 7: beide Angaben nennen Bank oder Baum, der Hügel ist ein Wunsch'); }

{ // UNICORN-555: Drinnen sind genau das Blatt für Erwachsene, die Schatzkarte und die Stationskarten anders, die Wegkarten entfallen. So sagt es die Party-Seite.
  const Kern=require('../app/papier-kern.js'), punkt=i=>({lat:53.55+i*0.0007, lng:9.95, name:'Ort '+i, nachMeter:i*70, gefunden:true}), sieben=[0,1,2,3,4,5,6];
  for(const x of THEMEN){ const tour=lies(x+'/tour.json'), pap=lies(x+'/papier.json'), pl={thema:x, variante:'a', stationen:sieben.map(punkt), route:sieben.map(i=>[punkt(i).lat,9.95])};
    const gr=l=>{ const z={}; l.forEach(b=>{ (z[b.teil]=z[b.teil]||[]).push(Kern.klartext(b.html)); }); return z; }, A=gr(Kern.blaetter(tour,pap,{ort:'a',plan:pl,thema:x,kinder:6})), C=gr(Kern.blaetter(tour,pap,{ort:'c',plan:null,thema:x,kinder:6}));
    const anders=Object.keys(A).filter(k=>JSON.stringify(A[k])!==JSON.stringify(C[k]||[])).sort().join();
    ok(anders==='erwachsene,schatzkarte,stationen,wege' && !C.wege, x+': drinnen anders sind Blatt für Erwachsene, Karte und Stationskarten, ohne Wegkarten ('+anders+')'); } }

{ // UNICORN-557: Jede Zeile der Druckliste sagt, wofür das Blatt ist (HPM-2 A13), der Text kommt aus den Daten. Die Strecke steht bei allen gleich da.
  const Kern=require('../app/papier-kern.js'), FEST=['erwachsene','schatzkarte','wege','stationen','bildkarten','urkunden'];
  for(const x of THEMEN){ const t=Kern.teile(lies(x+'/papier.json')), eigen=t.filter(z=>!FEST.includes(z.id)), ohne=eigen.filter(z=>!z.wofuer || z.wofuer.length<8 || /[.!]$/.test(z.wofuer));
    ok(eigen.length>=1 && !ohne.length, x+': '+eigen.map(z=>z.name+' („'+(z.wofuer||'')+'“)').join(', ')+(ohne.length?': fehlt bei '+ohne.map(z=>z.id).join():'')); }
  // Schreibweise wie im Planer (ab 1000 m in km) und auf den Themenseiten: „300 m bis 1,5 km“. Vorher bei Piraten, Dino und Ritter „300 bis 1.500 m“.
  const str=THEMEN.concat('detektiv').map(x=>lies(x+'/tour.json').strecke.text), seiten=fs.readdirSync(path.join(R,'ideen')).filter(n=>/\.html$/.test(n)).map(n=>roh('ideen/'+n)).join(' ');
  ok(str.every(z=>/^\d+ m bis 1,5 km$/.test(z)) && str.every(z=>seiten.includes('<dd>'+z+'</dd>') || z===str[4]) && !/bis 1\.500 m/.test(seiten), 'Strecke bei allen in derselben Schreibweise, wie auf den Themenseiten: '+str.join(' | ')); }

{ // UNICORN-559: Sätze, die nur zum Einhorn passen, standen fest im Code und damit in jeder Schatzsuche
  global.location=global.location||{href:'http://localhost/app/party.html', search:''};
  const P=require('../app/party.js').Party, Kern=require('../app/papier-kern.js'), spiel=roh('app/spiel.html');
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), p={thema:x, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:8, helfer:3, vorausgeher:true, ort:'draussen', ausdrucke:true, erledigt:{}, einkauf:{}, material:'kauf'};
    const packen=P.aufgaben(p,t,null).filter(a=>a.id==='partytag')[0].teile.filter(a=>a.id==='packen')[0], tuete=t.utensilien.some(u=>/tüte/i.test(u.name));
    ok(packen && /Etwa \d+ Minuten/.test(packen.text) && /Geschenktüte/.test(packen.text)===tuete && (tuete || /Zählt dabei ab, was jedes Kind bekommt\./.test(packen.text)), x+': „Taschen packen“ nennt '+(tuete?'die Geschenktüte':'keine Geschenktüte, die es hier nicht gibt')+' („'+packen.text.replace(/^.*gepackt\. /,'')+'“)');
    const innen=P.aufgaben(Object.assign({}, p, {ort:'drinnen'}),lies(x+'/tour.json'),null).filter(a=>a.id==='route')[0], raeume=Object.values(t.varianten.c.st).map(s=>s.wo||'').join(' ');
    ok(innen && innen.titel==='Räume festlegen' && (/Toberaum/.test(innen.kurz) ? /Toberaum/.test(raeume) && /Sofa/.test(raeume) : innen.kurz==='Jede Station bekommt einen Raum'), x+' drinnen: „Räume festlegen“ nennt nur Räume, die es dort gibt („'+innen.kurz+'“)'); }
  // Spiel: Schatz zu Hause, Nebel und Spur kommen aus den Daten des Abenteuers
  ok(/SPIEL\.zuHause/.test(spiel) && /SPIEL\.zuHauseListe/.test(spiel) && /SPIEL\.wegTitel/.test(spiel) && /merken\b[^\n]{0,40}\.hinweis/.test(spiel), 'Spiel liest „zu Hause“, Titel unterwegs und den Hinweis beim Merken aus tour.json');
  for(const x of ['piraten','dino','ritter']){ const sp=lies(x+'/tour.json').spiel; ok(typeof sp.zuHause==='string' && !/Schatz verteilen/.test(sp.zuHause) && /Urkunde/.test(sp.zuHause) && Array.isArray(sp.zuHauseListe) && !/Schatz/.test(sp.zuHauseListe.join()), x+': zu Hause wird kein Schatz mehr verteilt, den es schon an Station 7 gab („'+sp.zuHause+'“)'); }
  // Einhorn (UNICORN-561): Die Schatzkiste bleibt, aber überall mit demselben Zeitpunkt. Vorher „zu Hause“, „nach dem Essen“ und in der Generalprobe „jetzt“.
  { const ei=lies('einhorn/tour.json'), alle=[ei.spiel.endeTun, ei.spiel.zuHause, JSON.stringify(ei.info.ende), JSON.stringify(ei.info['heim.ende']), ei.gaben.find(g=>g.i==='ende').wie];
    ok(alle.every(z=>/nach dem Essen/.test(z)) && !alle.some(z=>/verteilt wird zu Hause|Jetzt den Schatz verteilen/.test(z)), 'Einhorn: Der Schatz wird überall „nach dem Essen“ verteilt (Schluss, zu Hause, Info, „Was die Kinder bekommen“)'); }
  const d3=lies('dino/tour.json').stationen[2], r3=lies('ritter/tour.json').stationen[2];
  ok(/Sand/.test(d3.merken.hinweis) && !/Nebel/.test(d3.merken.hinweis) && /Buch/.test(r3.merken.hinweis) && !/Nebel/.test(r3.merken.hinweis) && lies('piraten/tour.json').stationen[2].merken.hinweis===undefined, 'Merk-Rätsel: Dino nennt den Sand, Ritter das Buch, Piraten bleiben beim Nebel');
  ok(lies('ritter/tour.json').spiel.wegTitel==='Weiter zur nächsten Station!' && !lies('dino/tour.json').spiel.wegTitel, 'Ritter: unterwegs steht nicht mehr „Folgt der Spur!“, Dino behält seine Spur');
  // Blätter: Ist keine Karte richtig (Piraten und Dino, Station 4), heißt es nicht „auf das Falsche“
  for(const [x,erwartet] of [['piraten','eine Karte'],['dino','eine Karte'],['einhorn','das Falsche']]){ const st=Kern.blaetter(lies(x+'/tour.json'), lies(x+'/papier.json'), {ort:'a', plan:null, thema:x, kinder:6}).filter(z=>z.teil==='stationen'), t=Kern.klartext(st[3].html);
    ok(new RegExp('Zeigt ein Kind auf '+erwartet+', sagt ').test(t), x+', Station 4: „Zeigt ein Kind auf '+erwartet+', sagt …“'); } }

{ // UNICORN-560 bis UNICORN-563: Textfunde aus den vier Schatzsuchen, die sich ohne Entscheidung richten ließen
  const Kern=require('../app/papier-kern.js'), t=x=>JSON.stringify(lies(x)), pi=lies('piraten/tour.json'), ei=lies('einhorn/tour.json'), rp=lies('ritter/papier.json');
  ok(!/sorry/i.test(t('piraten/tour.json')) && /Kniffel entschuldigt sich/.test(pi.stationen[6].planer.was), 'Piraten: „Kniffel entschuldigt sich“, kein Englisch in Eltern-Texten (HPM-2 B2)');
  ok(/Zählt laut mit: Bumm, eins!/.test(pi.stationen[4].kauf.task) && /Zählt laut mit: Bumm, eins!/.test(pi.stationen[4].kauf.c.task) && /Ich zähle mit/.test(pi.stationen[4].say), 'Piraten, Station 5: Kringel sagt „Ich zähle mit“, das Fernrohr zählt nicht, also zählen alle laut mit');
  const d=['a','c'].map(ort=>Kern.klartext(Kern.blaetter(lies('dino/tour.json'), lies('dino/papier.json'), {ort, plan:null, thema:'dino', kinder:6}).filter(z=>z.teil==='stationen')[1].html));
  ok(d.every(x=>/Macht Riesen-Schritte wie ein Dino/.test(x) && !/Lauft in der Spur/.test(x)) && /Keine\. Die Kinder machen die Riesen-Schritte selbst/.test(d[1]), 'Dino auf Papier, Station 2: drinnen kein „Lauft in der Spur!“, es liegt keine da');
  ok(/Komm mit auf Funkels Regenbogen-Abenteuer, eine Einhorn-Schatzsuche/.test(ei.texte.einladungDruck) && /Bei jedem in den Spiegel schauen/.test(JSON.stringify(ei.info['3.0'].b)), 'Einhorn: „eine Einhorn-Schatzsuche“ in der Einladung, „Bei jedem“ Band');
  // Der Text einer Zeile der Packliste ist der Schlüssel ihres Hakens (sj.einhorn.liste). „Ein Helfer als Vorausgeher“ (Wortliste: Erwachsener) heißt jetzt
  // „Ein Erwachsener als Vorausgeher“; das Feld „haken“ trägt den früheren Text, damit Partys von früher ihren Haken behalten (UNICORN-561).
  { const P=require('../app/party.js').Party, zl=[];
    for(const ort of ['draussen','drinnen']){ const p0={thema:'einhorn', kinder:6, helfer:3, vorausgeher:true, ort, erledigt:{}, einkauf:{}};
      P.packStand(p0, lies('einhorn/tour.json')).liste.gruppen.forEach(g=>g.items.forEach(i=>{ if(/Vorausgeher/.test(i.x)) zl.push(i.x+' → '+i.key); }));
      P.besorgen(p0, lies('einhorn/tour.json')).ohne.forEach(x=>{ if(/Vorausgeher/.test(x.x)) zl.push(x.x+' → '+x.key); }); }
    ok(zl.join(' | ')==='Ein Erwachsener als Vorausgeher, geht 20 Min. früher los → a|Ein Helfer als Vorausgeher, geht 20 Min. früher los | Ein Erwachsener als Vorausgeher → a|b|Ein Helfer als Vorausgeher | Ein Erwachsener als Vorausgeher → c|Ein Helfer als Vorausgeher | Ein Erwachsener als Vorausgeher → c|b|Ein Helfer als Vorausgeher' && !/"x": "[^"]*Helfer als Vorausgeher/.test(roh('app/themen/einhorn/tour.json')), 'Einhorn, Grundlisten: Die Zeile heißt „Ein Erwachsener als Vorausgeher“, ihr Haken ist der von früher ('+zl.length+' Zeilen)'); }
  // Straße: Der Satz stimmt für einen Erwachsenen und für mehrere. Die Regel aus UNICORN-89 bleibt: Ist der zweite als Vorausgeher unterwegs, wartet die Gruppe auf ihn.
  global.location=global.location||{href:'http://localhost/app/party.html'}; global.localStorage=global.localStorage||{getItem:()=>null, setItem(){}, removeItem(){}};
  const PP=require('../app/party.js').Party, s3=ei.stationen[2], pa=(helfer, vorausgeher)=>({thema:'einhorn', ort:'draussen', helfer, vorausgeher, material:'kauf', erledigt:{}, einkauf:{}});
  ok(s3.vorOrt==='Seil auspacken. Ein Erwachsener geht vorn. Seid ihr mehrere, geht einer hinten.' && s3.digital.vorOrt==='Ein Erwachsener geht vorn. Seid ihr mehrere, geht einer hinten.' && !/gehst du/.test(t('einhorn/tour.json')), 'Einhorn, Station 3: Der Satz zur Straße geht auch mit einem Erwachsenen auf, ohne „du“');
  ok(PP.vorOrt(pa(1, false), s3, null, ei)===s3.vorOrt && PP.vorOrt(pa(3, true), s3, null, ei)===s3.vorOrt && /Wartet hier, bis der Vorausgeher bei euch ist/.test(PP.vorOrt(pa(2, true), s3, null, ei)), 'Ein Erwachsener allein und drei Erwachsene: derselbe Satz. Zwei mit Vorausgeher: Die Gruppe wartet auf ihn (wie bisher)');
  ok(/Ein Stein hilft gegen Wind\./.test(rp.erwachsene.amTag[1].a) && /Karte „Burggraben“ liegt an Station 2/.test(rp.erwachsene.amTag[2]) && !/an der Haustür dabei/.test(rp.erwachsene.amTag[2]), 'Ritter, Blatt für Erwachsene: Stein gegen Wind, Karte „Burggraben“ an Station 2, „am Start“ statt „an der Haustür“');
  // Wechsel der Spielart: Welche Stationen andere Texte bekommen, kommt aus den Daten
  const w={}; new Function('window', roh('app/spielart.js'))(w); const satz=w.Spielart.wechsel(ei, 'a', 'b');
  const anders=Object.keys(ei.varianten.b.st).map(k=>+k+1).join();
  ok(anders==='2,4,7' && /Das Spiel nimmt an Station 2, 4 und 7 andere Texte\./.test(satz) && !/und 6/.test(satz), 'Einhorn, Extra einschalten: „an Station 2, 4 und 7“ wie in den Daten (vorher fest „2, 4 und 6“)');
  ok(!/andere Texte/.test(w.Spielart.wechsel(lies('piraten/tour.json'), 'a', 'c')), 'Wechsel nach drinnen: Der Satz zu den Stationen steht nur, wenn die Route bleibt'); }

{ // UNICORN-567: Party drinnen mit Vorausgeher. Der Plan ließ ihn „20 Minuten vor dem Tourstart losgehen und unterwegs aufbauen“, mit „Vorsprung“.
  global.location=global.location||{href:'http://localhost/app/party.html'}; global.localStorage=global.localStorage||{getItem:()=>null, setItem(){}, removeItem(){}};
  const P=require('../app/party.js').Party, falsch=[];
  for(const x of THEMEN) for(const ort of ['drinnen','draussen']){
    const p={format:1, thema:x, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:3, vorausgeher:true, ort, ausdrucke:true, material:'kauf', erledigt:{}, einkauf:{}};
    const pt=P.aufgaben(p, lies(x+'/tour.json'), null).find(s=>s.id==='partytag'), teil=pt.teile.filter(Boolean).find(z=>z.id==='vorausgeher');
    if(ort==='drinnen' ? !/20 Minuten vor dem Tourstart, um 15:00 Uhr, geht der Vorausgeher mit der Tasche durch die Räume und baut die Stationen [\d, bisund]+ auf\. Türen zu, damit kein Kind vorher hineinschaut\./.test(pt.text) || /geht der Vorausgeher los|unterwegs|Vorsprung/.test(pt.text)
      : !/20 Minuten vor dem Tourstart geht der Vorausgeher los und baut unterwegs auf\. Der Vorsprung reicht, weil ihr an jeder Station spielt\./.test(pt.text)) falsch.push(x+' '+ort+': '+pt.text);
    if(!teil || teil.minuten!==0 || !/^Mit der Tasche vorgehen und die Stationen /.test(teil.text)) falsch.push(x+' '+ort+': Zeile „Vorausgeher startet“'); }
  ok(!falsch.length, 'Partytag drinnen: Der Vorausgeher baut vor der Tour in den Räumen auf, ohne „los“, „unterwegs“ und „Vorsprung“. Draußen bleibt der Satz'+(falsch.length?': '+falsch.slice(0,3).join(' | '):''));
  const ohne=P.aufgaben({format:1, thema:'einhorn', kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:1, vorausgeher:false, ort:'drinnen', material:'kauf', erledigt:{}, einkauf:{}}, lies('einhorn/tour.json'), null).find(s=>s.id==='partytag');
  ok(!/Vorausgeher/.test(ohne.text), 'Drinnen ohne Vorausgeher: kein Satz über ihn'); }

{ // UNICORN-568: Die Einladung einer Party auf Papier verspricht kein Gerät. UNICORN-570: kleine Reibung auf den ersten Seiten.
  const P=require('../app/party.js').Party, K=require('../app/papier-kern.js'), GERAET=/Spiegel|Lupe|Zauberbuch|Fernrohr|Tablet/;
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), l=['einladung','einladungDruck','einladungChat'].map(a=>P.einladungSatz(t, a, true));
    ok(l.every(z=>z && z.length>20 && !GERAET.test(z)), x+': Einladung auf Papier nennt kein Gerät („'+l[0]+'“)'); }
  ok(/Zauberspiegel/.test(P.einladungSatz(lies('einhorn/tour.json'), 'einladung', false)) && /Forscher-Lupe/.test(P.einladungSatz(lies('dino/tour.json'), 'einladungDruck', false)) && /Zauberbuch/.test(P.einladungSatz(lies('ritter/tour.json'), 'einladungChat', false)), 'Mit Tablet bleibt der Satz mit Zauberspiegel, Lupe und Zauberbuch');
  const ed=m=>P.einladungsDaten({thema:'dino', kind:{name:'Mia',alter:5}, datum:'2027-06-12', start:'15:00', ort:'draussen', material:m}, null);
  ok(ed('papier').m==='papier' && !('m' in ed('kauf')) && !('m' in ed(undefined)), 'Daten der Einladung: „m“ steht nur bei Papier dabei, ältere Links bleiben gültig');
  ok(/einladungSatz\(tour, 'einladung', e\.m==='papier'\)/.test(roh('app/einladung.html')) && (roh('app/druck.html').match(/einladungSatz\(tour, 'einladung(Druck|Chat)', Party\.material\(party, tour\)==='papier'\)/g)||[]).length===2, 'Seite der Gäste, Ausdruck und Text für die Eltern-Gruppe fragen nach Papier');
  ok(P.einladungSatz({titel:'Probe'}, 'einladungDruck', true)==='Komm mit auf die Schatzsuche „Probe“.' && /Zauberspiegel/.test(P.einladungSatz({titel:'Probe'}, 'einladungDruck', false)), 'Thema ohne eigene Sätze: auf Papier ohne Gerät, sonst wie bisher');
  // UNICORN-570
  ok(/<span>Wird<\/span>/.test(roh('app/party.html')) && /'Bitte bei „Wird“ das Alter eingeben\.'/.test(roh('app/party.html')), 'Party-Formular: Das Feld heißt „Wird“, die Meldung nennt es so');
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), pp=lies(x+'/papier.json'), h=o=>(K.blaetter(t, pp, Object.assign({ort:'a', plan:null, thema:x, kinder:6}, o)).filter(b=>b.teil==='erwachsene')[0].html.match(/<h3>(Vorbereiten[^<]*)<\/h3>/)||[])[1];
    ok(/^Vorbereiten, etwa \d+ Minuten ohne Einladen$/.test(h({})) && /^Vorbereiten, etwa \d+ Minuten$/.test(h({ohneParty:true})), x+': Blatt für Erwachsene ohne Party ohne „ohne Einladen“ („'+h({ohneParty:true})+'“), mit Party wie bisher'); }
  ok(/id="pr-druck">Nur die Wegkarten drucken</.test(roh('app/papier.html')) && roh('app/papier.html').includes("$('pr-druck').href='papier.html?thema='+t+'&teil=karte&art=wege"), 'Route-Ansicht: Der zweite Druck-Knopf sagt, dass er nur die Wegkarten druckt (vorher „Karten ausdrucken“ neben „Alles ausdrucken“)');
  ok(/ohneParty:!party\}/.test(roh('app/papier.html')), 'Die Druckseite sagt den Blättern, ob es eine Party gibt'); }

{ // UNICORN-564 (Ritter) und UNICORN-562 (Piraten): Landingpage, Katalog und Startseite verraten nichts und versprechen nichts, was fehlt
  const klar=h=>h.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), ritter=klar(roh('ritter/index.html'));
  ok(!/zum Lachen bringen|Dodo lacht wieder|Lachen ist die/.test(ritter) && /Was dem Trank dann noch fehlt, finden die Kinder selbst heraus\./.test(ritter) && /Welche die siebte ist, finden sie erst am Ende heraus\./.test(ritter), 'Ritter-Landingpage: Die siebte Zutat (das Lachen) bleibt offen (HPM-2 A12)');
  ok(/Mit Goldtalern, gekauft oder aus Papier, liegt dort auch sein Schatz\./.test(ritter) && !/Habt ihr Goldtaler gekauft/.test(ritter), 'Ritter-Landingpage: Den Schatz gibt es auch mit Talern aus Papier');
  const kat=JSON.parse(roh('app/themen/index.json')).themen.find(t=>t.id==='piraten'), start=klar(roh('index.html'))+klar(roh('start/index.html'));
  ok(!/Kiste/.test(kat.kurz+kat.satz) && /hebt Kringels Schatz\./.test(kat.satz) && !/Kringels Kiste/.test(start) && (start.match(/hebt Kringels Schatz\./g)||[]).length===2, 'Piraten: Katalog und Startseite versprechen den Schatz, nicht die Kiste (die gibt es nur mit Kauf, HPM-2 A8)'); }

{ // UNICORN-565: Hilfe für Erwachsene (Info-Knopf) an Rätsel-Stationen. Das Spiel nimmt den Eintrag „<Station>.<Schritt>“; beim Rätsel bleibt der
  // Schritt 0, erst die richtige Wahl macht ihn zu 1. Vorher stand unter „.0“ schon, was nach dem Rätsel kommt (bei den Piraten samt Lösung „Krone“ und
  // einem Knopf, den es noch nicht gab), und nach dem Rätsel war der Info-Knopf weg. Das Einhorn prüft tests/stichpunkte.test.cjs (dort gehört „Finden“ zum Rätsel).
  for(const x of ['piraten','dino','ritter']){ const t=lies(x+'/tour.json'), falsch=[]; let n=0;
    t.stationen.forEach((s,i)=>{ if(s.kind!=='wahl') return; n++;
      for(const [wo,info] of [['info',t.info],['material.digital.info',((t.material||{}).digital||{}).info||{}]]){
        const vor=info[i+'.0'], nach=info[i+'.1'], txt=JSON.stringify(vor||''), ja=(s.optionen||[]).find(o=>o.ja)||{};
        if(!vor || !(vor.a||[]).length || !nach || !(nach.a||[]).length){ falsch.push('Station '+(i+1)+' '+wo+': „.0“ oder „.1“ fehlt'); continue; }
        if(/"Finden"|"Bekommen"/.test(txt)) falsch.push('Station '+(i+1)+' '+wo+': beim Rätsel steht schon, was danach kommt');
        if(s.merken && !(vor.a||[]).some(z=>z[0]==='Lösung' && ja.name && z[1].replace(/^(Der|Die|Das) /,'').toLowerCase()===String(ja.name).toLowerCase())) falsch.push('Station '+(i+1)+' '+wo+': Zeile „Lösung“ nennt nicht „'+ja.name+'“'); }
      if(s.frageWahl && /, (das|die|den) sie gesehen haben/.test(s.frageWahl)) falsch.push('Station '+(i+1)+': frageWahl sagt „sie“ statt „alle“'); });
    ok(n>=1 && !falsch.length, x+': '+n+' Rätsel-Station'+(n>1?'en':'')+' mit eigener Hilfe beim Rätsel und danach'+(falsch.length?': '+falsch.join(' | '):'')); }
  const kauf=lies('piraten/tour.json').material.kauf.info; ok(!kauf['2.0'] && !kauf['3.0'] && kauf['2.1'] && kauf['3.1'], 'Piraten, „Alles kaufen“: Die eigenen Zeilen gelten für den Schritt nach dem Rätsel'); }

{ // UNICORN-561, UNICORN-563: Wohin ein Ding kommt, steht in einem eigenen Feld „wo“ an der Zeile der Pack- und Aufbau-Liste.
  // Der Text der Zeile bleibt, er ist der Schlüssel ihres Hakens. Vorher: „Rote Bögen“, Funkel sagt aber „Sucht etwas Rotes. Dort liegen meine roten Bögen.“
  const P=require('../app/party.js').Party, pa=(x,m,ort)=>({thema:x, kind:{name:'Mia',alter:6}, kinder:6, helfer:3, vorausgeher:true, ort, erledigt:{}, einkauf:{}, material:m});
  const zeilen=(x,m,ort)=>{ const s=P.packStand(pa(x,m,ort), lies(x+'/tour.json')); return [].concat(...s.liste.gruppen.map(g=>g.items.map(i=>Object.assign({s:g.s||g.titel}, i)))); };
  const wo=(l,s,x)=>(l.find(i=>i.s===s && i.x===x)||{}).wo;
  const a=zeilen('einhorn','kauf','draussen'), c=zeilen('einhorn','kauf','drinnen'), se=zeilen('einhorn','selbst','draussen'), alt=P.packStand(pa('einhorn','kauf','draussen'), (()=>{ const t=lies('einhorn/tour.json'); for(const v of Object.values(t.material.kauf.liste)){ v.stationen.forEach(st=>st.d.forEach(i=>delete i.wo)); (v.mit||[]).forEach(i=>delete i.wo); } return t; })());
  ok(/Neben etwas Rotes legen/.test(wo(a,2,'Rote Bögen')) && /Unter das bunte Band stellen/.test(wo(a,7,'Graue Box mit Fridolin')) && wo(a,7,'Blaue Bögen')==='Zu Fridolin legen.' && /feuchter Lappen/.test(wo(a,1,'6 Tattoos')) && /Tomaten, Mandarinen/.test(wo(a,'Mitnehmen','Regenbogen-Snack')), 'Einhorn draußen: Rote Bögen, graue Box, blaue Bögen, Tattoos und Snack sagen, wohin oder was');
  ok(wo(c,2,'Rote Bögen')==='Hinter die Küchentür legen.' && /Blau, Pink, Grün, Rot-Weiß\. Ohne Treppe an Türklinken oder Stühle binden\./.test(wo(c,4,'4 Bänder am Geländer')) && wo(c,4,'Schüssel für Bögen und Glückssteine')==='Beim grünen Band hinstellen.', 'Einhorn drinnen: Küchentür, Reihenfolge der Bänder, Ersatz ohne Treppe');
  ok(wo(se,1,'Filzstift für Funkels Zeichen')==='' && /die Wolke vom Blatt „Schlafende Wolke“ dazu/.test(wo(se,6,'Grüne Bögen')) && wo(se,7,'Grauer Bau mit Fridolin')==='Unter das bunte Band stellen.', '„Alles selbst machen“: kein Lappen beim Filzstift, die Wolke vom Blatt, der Bau aus Schuhkarton');
  const vg=a.filter(i=>typeof i.s==='number' && i.s>1 && !i.extra && !/Seil|bleibt in der Tasche|Sticker|ohne Kauf/.test(i.x));
  ok(vg.length>=8 && vg.every(i=>i.wo && /[.!]$/.test(i.wo)), 'Einhorn draußen: Jedes Ding, das der Vorausgeher hinlegt, sagt wohin ('+vg.length+' Zeilen)'+(vg.filter(i=>!i.wo).length?': fehlt bei '+vg.filter(i=>!i.wo).map(i=>i.x).join(', '):''));
  ok(JSON.stringify(a.map(i=>i.key))===JSON.stringify([].concat(...alt.liste.gruppen.map(g=>g.items.map(i=>i.key)))) && a.filter(i=>!i.extra).length===alt.noetig, 'Die Schlüssel der Haken und die Zahl der nötigen Dinge sind dieselben wie ohne das Feld');
  const d=zeilen('dino','kauf','draussen'), dc=zeilen('dino','kauf','drinnen'), dt=lies('dino/tour.json');
  ok(wo(d,4,'Farnblatt 4 an der Ecke verstecken')==='An der nächsten Ecke Richtung Station 5.' && /bis zur nächsten Ecke Richtung Station 5\. Dort liegt Farnblatt 4/.test(dt.stationen[3].dann) && /an der nächsten Ecke/.test(JSON.stringify(dt.info['3.1'].a)), 'Dino, Station 4: Liste, Aufgabe und Hilfe nennen dieselbe Ecke wie das Papier');
  ok(dt.varianten.c.st['5'].wo==='Ruhiges Zimmer' && /unter dem Tisch/.test(dt.varianten.c.st['5'].vorherTask) && dc.some(i=>i.s===6 && /Dino-Ei unter den Tisch legen/.test(i.x)) && !/"ort": "Unter dem Tisch"/.test(roh('app/themen/dino/tour.json')), 'Dino drinnen, Station 6: Der Ort heißt „Ruhiges Zimmer“. Wo das Ei liegt, steht nur für Erwachsene da');
  // Die drei Seiten zeichnen das Feld
  ok(/x\.wo\?'<small class="pack-wo">'\+esc\(x\.wo\)/.test(roh('app/party.html')) && /i\.wo \? \{wofuer:i\.wo\} : null/.test(roh('app/spiel.html')) && /woHin\[i\+'\|'\+x\.x\]=x\.wo/.test(roh('app/vorausgeher.html')), 'Party-Seite, Spiel und Seite für den Vorausgeher zeigen das Feld'); }

{ // UNICORN-561: weitere Textfunde beim Einhorn
  const ei=lies('einhorn/tour.json'), ep=lies('einhorn/papier.json'), u2=ei.utensilien.find(u=>u.id==='u2');
  ok(!/egal wie viele/.test(u2.hinweis) && /mindestens 10 Bögen/.test(u2.hinweis) && /zwei rote, einen gelben, einen orangen, zwei grüne, zwei blaue und die zwei kleinsten/.test(u2.hinweis), 'Holz-Regenbogen: Der Hinweis nennt die Bögen, die die Geschichte braucht (vorher „egal wie viele Bögen“)');
  ok(/^Zeigt die zwei kleinsten Bögen\. Ein Kind trägt ab jetzt alle Bögen\./.test(ei.stationen[0].task) && ei.info['0.0'].a[0][0]==='Zeigen' && !/kleinsten Bögen/.test(ei.stationen[0].digital.task), 'Station 1 mit Tablet: Wer die Bögen zeigt und trägt, steht da (bei „Ganz digital“ gibt es keine)');
  ok(ei.varianten.c.st['3'].wo==='Treppe oder Flur, vier Bänder' && /ohne Treppe an Türklinken oder Stühlen/.test(ei.varianten.c.st['3'].frage) && JSON.stringify(ei.info.w4.c).indexOf('drei Türen')<0, 'Drinnen ohne Treppe: Die Bänder haben einen Ersatz, der Flur braucht keine drei Türen');
  // Ohne Pflicht: Auf Papier steht nichts, das man besorgen müsste (UNICORN-478, tests/auf-papier.test.cjs). Buntstifte stehen unter „Wer mag, nimmt dazu“.
  ok(ep.erwachsene.vorher.some(z=>z && z.farbe==='' && z.sw==='Wer mag, malt das Blatt „Fridolins bunter Bau“ bunt an. Sonst ist es am Schluss so grau wie das graue Blatt.') && ep.erwachsene.wermag.some(z=>/Buntstifte/.test(JSON.stringify(z))), 'Papier in Schwarz-Weiß: Das Blatt für Erwachsene sagt, dass der bunte Bau sonst grau bleibt'); }

{ // UNICORN-562 (Piraten): eine Krabbe, zwei Orte. Wer sie von Station 6 zum Schatz bringt, stand nur in einer Liste, die keine Seite mehr zeigt.
  // Jetzt reist sie mit der Gruppe: einstecken nach dem Streicheln, am Ziel zählen die Kinder mit geschlossenen Augen. Geht mit einem oder zwei Erwachsenen.
  const P=require('../app/party.js').Party, t=lies('piraten/tour.json'), pa=(m,ort,je)=>{ const q={thema:'piraten', kind:{name:'Mia',alter:6}, kinder:6, helfer:2, vorausgeher:true, ort:ort||'draussen', erledigt:{}, einkauf:{}, material:m}; if(je) q.materialJe=Object.assign(P.materialJeVoll(q, lies('piraten/tour.json')), je); return q; };
  const s7=(m,ort,je)=>{ const g=P.packStand(pa(m,ort,je), lies('piraten/tour.json')).liste.gruppen.find(g=>g.s===7); return g ? g.items : []; }, hat=(l,x)=>l.find(i=>i.x===x);
  ok(/steckt ihr die Krabbe heimlich ein: Sie kommt mit zum letzten Ort\.$/.test(t.stationen[5].kauf.danachTask) && !/einsteck|steckt ihr/.test(t.stationen[5].digital.danachTask+t.stationen[5].danachTask) && t.material.kauf.info['5.1'].a.some(z=>z[0]==='Tun' && /Krabbe heimlich einstecken/.test(z[1])) && !/einstecken/.test(JSON.stringify(t.info['5.1'])+JSON.stringify(t.material.digital.info['5.1'])), 'Piraten, Station 6 mit Krabbe: Aufgabe und Hilfe sagen, dass ein Erwachsener sie einsteckt (ohne Krabbe steht es nicht da)');
  const vo=P.fassung(pa('kauf'), lies('piraten/tour.json'), 6, 'a', true).vorOrt, vd=P.fassung(pa('digital'), lies('piraten/tour.json'), 6, 'a', true).vorOrt;
  ok(/^Habt ihr die Krabbe von Station 6 eingesteckt\? Dann halten sich die Kinder am Ziel die Augen zu und zählen bis sieben\. So lange setzt ihr sie auf das Versteck\.$/.test(vo||'') && !vd && P.fassung(pa('selbst'), lies('piraten/tour.json'), 6, 'a', true).vorOrt===vo, 'Piraten, Weg zu Station 7: Das Spiel sagt der Gruppe, wie die Krabbe aufs Versteck kommt („Alles kaufen“ und „Alles selbst machen“, nicht „Ganz digital“)');
  const k=s7('kauf'), kc=s7('kauf','drinnen'), g=s7('gemischt','draussen',{5:'digital',6:'kauf'}), gc=s7('gemischt','drinnen',{5:'digital',6:'kauf'});
  ok([k,kc].every(l=>/^Nicht jetzt: Die Gruppe bringt sie von Station 6 mit\.$/.test((hat(l,'Später die Krabbe von Station 6 obendrauf')||{}).wo||'') && !hat(l,'Krabbe obendrauf setzen')), 'Piraten, Packliste Station 7: Die Zeile zur Krabbe sagt, dass die Gruppe sie mitbringt (Text und Haken bleiben)');
  ok([g,gc].every(l=>hat(l,'Krabbe obendrauf setzen') && !hat(l,'Später die Krabbe von Station 6 obendrauf')) && !P.packStand(pa('gemischt','draussen',{5:'digital',6:'kauf'}), lies('piraten/tour.json')).liste.gruppen.some(g=>g.s===6), '„Gemischt“ mit Station 6 „Digital“ und Station 7 „Kaufen“: Der Vorausgeher setzt die Krabbe gleich hin (vorher „von Station 6“, wo es keine gab)');
  // Drinnen kein Laub und kein Sandkasten als feste Angabe; Taler wie in Kringels Satz
  const dann=[t.stationen[6].steps[2].dann, t.stationen[6].kauf.steps[2].dann];
  ok(dann.every(z=>/Sie liegt unter einer Decke, draußen auch im Laub oder im Sandkasten\./.test(z)), 'Piraten, Schatz suchen: Laub und Sandkasten gelten nur draußen („'+dann[1]+'“)');
  ok(/Für jeden Matrosen ein Goldtaler, und einer für Kniffel!/.test(t.texte.ende) && !/ein paar, einer für Kniffel/.test(roh('app/themen/piraten/tour.json')) && [t.gaben, t.material.kauf.gaben].every(l=>l.some(x=>/Für jedes Kind mindestens einer, einer für Kniffel\./.test(x.wie))), 'Piraten, Taler: Die Listen versprechen nicht mehr als Kringel („mindestens einer“, vorher „ein paar“)');
  // Papier: Namen vorher auf die Urkunden, bei bis zu 30 Kindern nicht erst an der Haustür. Nach einer falschen Karte steht da, was die Erwachsenen tun.
  for(const x of THEMEN){ const pp=lies(x+'/papier.json'); ok(pp.erwachsene.vorher.includes('Schreibt die Namen der Kinder schon jetzt auf die Urkunden.') && !/Den Namen tragt ihr ein\./.test(roh('app/themen/'+x+'/papier.json')), x+', Papier: Die Namen kommen beim Vorbereiten auf die Urkunden'); }
  for(const [x,karte] of [['piraten','Krone'],['dino','Rund und riesig']]){ const ab=lies(x+'/papier.json').stationen[2].ablauf, i=ab.findIndex(a=>a.art==='bilder'), nein=lies(x+'/tour.json').stationen[2].optionen.map(o=>o.nein||'').join(' ');
    ok(/zeige (es|sie) euch noch mal/.test(nein) && ab[i+1].art==='euch' && ab[i+1].zeilen[0][0]==='Falsch' && ab[i+1].zeilen[0][1]==='Zeigt die Karte „'+karte+'“ noch einmal kurz. Dann wieder mischen.', x+', Papier, Station 3: Nach „Ich zeige … noch mal!“ steht für die Erwachsenen, was sie tun'); }
  ok(!/Station 6 und 7 bei geschlossener Tür/.test(roh('app/vorausgeher.html')) && /drinnen\?'Aufbauen ab '\+Party\.tourUhr\(party,-20\)\+' Uhr, Raum für Raum\. Türen zu, damit kein Kind vorher hineinschaut\.':'Losgehen um '/.test(roh('app/vorausgeher.html')), 'Seite für den Vorausgeher, drinnen: „Aufbauen ab …, Raum für Raum“ statt „Losgehen um …“ und „Station 6 und 7 bei geschlossener Tür“ (das stimmt nur beim Einhorn)'); }

{ // UNICORN-562, Punkt 6: Der Planer zeigte bei „Alles selbst machen“ die Grundfassung (Piraten: Kronen-Schild, Socken-Kugeln, kein Versteck),
  // das Spiel läuft dort aber wie „Alles kaufen“. Jetzt gilt derselbe Text, mit den Namen der selbst gemachten Dinge.
  const P=require('../app/party.js').Party, pa=(x,m)=>({thema:x, kind:{name:'Mia',alter:6}, kinder:6, helfer:3, vorausgeher:true, ort:'draussen', erledigt:{}, einkauf:{}, material:m});
  for(const x of THEMEN){ const anders=[]; for(let i=0;i<7;i++){ const s=P.planerText(pa(x,'selbst'), lies(x+'/tour.json'), i), k=P.planerText(pa(x,'kauf'), lies(x+'/tour.json'), i);
      if(!!s.versteck!==!!k.versteck || s.ort!==k.ort || s.was.replace(/[^ ]+/g,'').length<k.was.replace(/[^ ]+/g,'').length-6) anders.push(i+1); }
    ok(!anders.length, x+': Der Planer zeigt bei „Alles selbst machen“ je Station dasselbe wie bei „Alles kaufen“'+(anders.length?', anders an Station '+anders.join():'')); }
  const st=i=>P.planerText(pa('piraten','selbst'), lies('piraten/tour.json'), i);
  ok(/Das Fernrohr zeigt kurz ein Zeichen/.test(st(2).was) && !/Kronen-Schild/.test(st(2).was) && /Bälle aus Zeitung/.test(st(4).was) && !/weiche Bälle|Socken/.test(st(4).was) && /Eine Krabbe aus Papier schläft/.test(st(5).was) && /Schatzkiste unter Decke oder Laub/.test(st(6).versteck), 'Piraten, „Alles selbst machen“: Rätsel im Fernrohr, Bälle aus Zeitung, Krabbe aus Papier, Versteck für die Kiste');
  ok(/Grauer Bau aus Schuhkarton/.test(P.planerText(pa('einhorn','selbst'), lies('einhorn/tour.json'), 6).versteck) && /Graue Box/.test(P.planerText(pa('einhorn','kauf'), lies('einhorn/tour.json'), 6).versteck), 'Einhorn: Das Versteck heißt bei „Alles selbst machen“ wie in den Listen („Grauer Bau aus Schuhkarton“)'); }

{ // UNICORN-563, Punkt 4 (Dino): „Gemischt“ mit Station 6 „Kaufen“ und Station 7 „Digital“. Ei und kleine Dinos sind gekauft und reisen mit,
  // der Schluss lief aber wie „Ganz digital“, niemand sagte „Ei aufklappen“. Jetzt endet die Tour wie „Alles kaufen“, sobald der Schatz gekauft dabei ist.
  const P=require('../app/party.js').Party, mit=(x,je)=>{ const t=lies(x+'/tour.json'), p={thema:x, kind:{name:'Mia',alter:6}, kinder:6, helfer:3, vorausgeher:true, ort:'draussen', erledigt:{}, einkauf:{}, material:'gemischt'}; p.materialJe=Object.assign(P.materialJeVoll(p,t), je); return [p,t]; };
  const weg=(x,je)=>{ const [p,t]=mit(x,je); return P.schlussWeg(p,t); }, fest=(x,je)=>{ const [p,t]=mit(x,je); P.materialFest(p,t); return t; };
  ok(weg('dino',{5:'kauf',6:'digital'})==='kauf' && weg('dino',{5:'digital',6:'digital'})==='digital' && weg('dino',{5:'digital',6:'kauf'})==='kauf', 'Dino, „Gemischt“: Der Schluss läuft mit Ei, wenn es gekauft ist (Station 6 oder 7 „Kaufen“), sonst ohne');
  const a=fest('dino',{5:'kauf',6:'digital'}), b=fest('dino',{5:'digital',6:'digital'});
  ok(/Das Ei aufklappen/.test(a.spiel.ende) && a.gaben.some(g=>g.i==='ende' && /Kleine Dinos im Ei/.test(g.was)) && !a.spiel.bunt && /Alle winken Pieps/.test(b.spiel.ende) && !b.gaben.some(g=>/Dinos im Ei/.test(g.was)) && !!b.spiel.bunt, 'Dino: Mit gekauftem Ei sagt der Schluss „Das Ei aufklappen“ und nennt die kleinen Dinos, ohne Ei winken alle Pieps');
  ok(['piraten','einhorn','ritter'].every(x=>weg(x,{5:'kauf',6:'digital'})==='digital' && weg(x,{6:'kauf'})==='kauf') && P.schlussWeg({thema:'dino', material:'digital'}, lies('dino/tour.json'))==='digital' && P.schlussWeg({thema:'dino', material:'selbst'}, lies('dino/tour.json'))==='kauf', 'Die anderen drei und die festen Wege bleiben, wie sie waren: Ohne gekauften Schatz gilt die Wahl der letzten Station');
  // Noch keine Station gewählt (Party von früher): Es gilt wie bisher die Grundfassung, eine Vorwahl zählt nicht als gekauft (tests/ritter.test.cjs: „Schatz nur, wenn es einen echten gibt“)
  ok(THEMEN.every(x=>P.schlussWeg({thema:x, material:'gemischt'}, lies(x+'/tour.json'))==='') && P.schlussWeg({thema:'dino', material:'gemischt', materialJe:{6:'digital'}}, lies('dino/tour.json'))==='digital', '„Gemischt“ ohne gewählte Stationen: Schluss wie bisher');
  const sp=roh('app/spiel.html');
  ok(/function schatzDa\(\)\{ return !MAT_GANZ \|\| \(Party\.schlussWeg \? Party\.schlussWeg\(MAT_P, TOUR\)/.test(sp) && /MAT_GANZ==='gemischt' \? \(p0==='end' \? \(Party\.schlussWeg \? Party\.schlussWeg\(MAT_P, TOUR\) : matHier\(N-1\)\) : ''\)/.test(sp), 'Spiel: Schatz-Bild und Hilfe am Schluss fragen denselben Weg ab (vorher suchte die Hilfe „material.gemischt.info“, das es nicht gibt)'); }

{ // UNICORN-564 (Ritter), Reste: Zutat 4 „bei etwas Rotem“, Klebeband für die Sticker aus Papier, doppelte Begrüßung, Schatz drinnen ohne Laub
  const P=require('../app/party.js').Party, t=lies('ritter/tour.json'), pa=(m,ort)=>({thema:'ritter', kind:{name:'Mia',alter:6}, kinder:6, helfer:3, vorausgeher:true, ort:ort||'draussen', erledigt:{}, einkauf:{}, material:m});
  const zeile=(m,ort,s,x)=>(((P.packStand(pa(m,ort), lies('ritter/tour.json')).liste.gruppen.find(g=>g.s===s)||{}).items||[]).find(i=>i.x===x)||{});
  ok(['draussen','drinnen'].every(o=>['kauf',null].every(m=>/^Bei etwas Rotem verstecken\. Gibt es nichts Rotes, ist die Zutat selbst das Rote\.$/.test(zeile(m,o,4,'Zutat 4 (rot) verstecken').wo||''))) && t.stationen[3].planer.versteck==='Zutat 4 (rot), bei etwas Rotem' && /versteckt bei etwas Rotem/.test(JSON.stringify(t.info['3.0'])), 'Ritter, Zutat 4: Liste, Planer und Hilfe sagen „bei etwas Rotem“, wie die Aufgabe es voraussetzt (der Text der Zeile bleibt)');
  ok(/etwa zwei Schuhlängen/.test(zeile('kauf','draussen',2,'Zwei Kreide-Striche ziehen, einen großen Schritt auseinander').wo||''), 'Ritter, Burggraben: Der „große Schritt“ ist der eines Kindes');
  const haus=m=>P.vonZuHause(pa(m), lies('ritter/tour.json')).map(x=>x.x);
  ok(haus('selbst').includes('Klebeband') && !haus('kauf').includes('Klebeband') && /Klebeband/.test(t.material.selbst.dinge.find(d=>d.id==='r1').satz), 'Ritter, „Alles selbst machen“: Das Klebeband für die Sticker aus Papier steht unter „Von zu Hause“');
  ok(/Er liegt unter einer Decke, draußen auch unter Laub\./.test(t.stationen[6].steps[4].dann) && JSON.stringify(t.info['6.4'].c)==='[["Finden","Der Schatz unter der Decke"],["Weiter","„Das Feuer brennt!“ tippen"]]', 'Ritter, Schatz: Laub gilt nur draußen, drinnen liegt er unter der Decke');
  // Namens-Satz zur Begrüßung läuft direkt nach dem ersten Satz der Figur. Keine Fassung fängt mit derselben Begrüßung an (Ritter und Dino taten es).
  for(const x of THEMEN){ const tt=lies(x+'/tour.json'), erster=z=>String(z).split(/[!.?]/)[0].trim().toLowerCase(), g=tt.namenSaetze.stellen.find(s=>s.id==='gruss'), doppelt=g.varianten.filter(v=>erster(v)===erster(tt.stationen[0].say));
    ok(g.varianten.length===3 && !doppelt.length, x+': Kein Namens-Satz grüßt ein zweites Mal mit „'+tt.stationen[0].say.split(/[!.?]/)[0]+'!“'+(doppelt.length?': '+doppelt.join(' | '):'')); } }

{ // UNICORN-561 und UNICORN-563, Reste: Sticker bleiben in der Tasche, Stift für die selbst gemachte Zaubertafel, Zahl der Kissen
  const P=require('../app/party.js').Party, pa=(x,m,ort)=>({thema:x, kind:{name:'Mia',alter:6}, kinder:6, helfer:3, vorausgeher:true, ort:ort||'draussen', erledigt:{}, einkauf:{}, material:m});
  const zeile=(x,m,ort,s,re)=>(((P.packStand(pa(x,m,ort), lies(x+'/tour.json')).liste.gruppen.find(g=>g.s===s)||{}).items||[]).find(i=>re.test(i.x))||{});
  ok(['draussen','drinnen'].every(o=>zeile('einhorn','kauf',o,7,/^Sticker, je Kind einer$/).wo==='Bleiben in der Tasche. Am grauen Bau bekommt jedes Kind einen.') && zeile('einhorn','selbst','draussen',7,/^Sticker aus Papier, je Kind einer$/).wo==='Bleiben in der Tasche. Am grauen Bau bekommt jedes Kind einen.' && /Sticker bereithalten/.test(lies('einhorn/tour.json').stationen[6].vorOrt), 'Einhorn, Station 7: Die Sticker liegen nicht am Versteck, sie bleiben in der Tasche (das Spiel sagt „Sticker bereithalten“)');
  const haus=m=>P.vonZuHause(pa('einhorn',m), lies('einhorn/tour.json')).map(x=>x.x);
  ok(haus('selbst').includes('Abwischbarer Stift für die Zaubertafel') && !haus('kauf').some(x=>/Abwischbarer Stift/.test(x)), 'Einhorn, „Alles selbst machen“: Der Stift für die Zaubertafel aus der Klarsichthülle steht unter „Von zu Hause“');
  ok(['draussen','drinnen'].every(o=>zeile('dino','kauf',o,5,/^Kissen oder Handtücher als Steine auslegen$/).wo==='Etwa sechs, einen Hüpfer auseinander.'), 'Dino, Station 5: Die Liste sagt, wie viele Kissen (vorher ohne Zahl)');
  // Hilfe im Spiel bei „Selbst machen“: Die Station spielt wie „Kaufen“, die Zeilen nennen aber die selbst gemachten Dinge (im Spiel nachgelesen, hier die zwei Teile dazu)
  const ei=lies('einhorn/tour.json'), zeilen=JSON.stringify(ei.info['4.1'])+JSON.stringify(ei.material.kauf.info['4.1']);
  ok(/Party\.stationWeg\(MAT_P, TOUR, state\.idx\)==='selbst'\) z=z\.map\(function\(x\)\{ var y=x\.slice\(\); y\[1\]=Party\.selbstText\(TOUR, x\[1\]\)/.test(roh('app/spiel.html')) && (zeilen.match(/die eigenen gibt es im Schatz/g)||[]).length===3 && P.selbstText(ei, 'Tafel in die Tasche, die eigenen gibt es im Schatz')==='Tafel in die Tasche' && P.selbstText(ei, 'Jedes Kind seinen Haarreif mit Horn')==='Jedes Kind seinen Haarreif aus Papier mit Horn' && P.stationWeg(pa('einhorn','selbst'), ei, 4)==='selbst' && P.stationWeg(pa('einhorn','kauf'), ei, 4)==='kauf', 'Einhorn, „Alles selbst machen“: Die Hilfe verspricht keine eigenen Zaubertafeln im Schatz und nennt den Haarreif aus Papier'); }

{ // UNICORN-566: eine Zahl für die Dauer. Vorher versprach der Dino 55 Minuten, der Planer rechnete mit der vorgewählten Strecke 63; bei den Piraten endete der Zeitplan 5 Minuten vor dem Versprechen.
  const Kern=require('../app/planer-kern.js'), kat=JSON.parse(roh('app/themen/index.json')).themen;
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), k=kat.find(z=>z.id===x), m=t.dauer.minuten, rechnet=Kern.dauer(t, t.strecke.standard).gesamt, st=t.zeitplan.stationen, seite=roh(x+'/index.html'), idee=fs.readdirSync(path.join(R,'ideen')).filter(n=>n===x+'-schatzsuche.html').map(n=>roh('ideen/'+n)).join('');
    const zahlen=(seite.match(/\b\d+ Min\. plus Heimweg|Etwa \d+ Minuten bis zum Schatz/g)||[]).concat(idee.match(/twa \d+ Minuten plus Heimweg/g)||[]).map(z=>+z.match(/\d+/)[0]);
    ok(m===(x==='einhorn' ? 50 : 60) && Math.abs(rechnet-m)<=3 && t.zeitplan.ende===m && k.minuten===m && k.dauer==='etwa '+m+' Minuten plus Heimweg' && t.dauer.text.startsWith('etwa '+m+' Minuten') && zahlen.length>=2 && zahlen.every(z=>z===m), x+': überall '+m+' Minuten (Planer '+rechnet+' bei '+t.strecke.standard+' m, Zeitplan '+t.zeitplan.ende+', Katalog '+k.minuten+', Seiten '+zahlen.join()+')');
    ok(st.length===7 && st[0]===0 && st.every((z,i)=>!i || z>st[i-1]) && st[6]<t.zeitplan.ende, x+': Zeitplan steigt von Station zu Station ('+st.join()+')'); } }

// ---------- Browser ----------
const L0=53.55, G0=9.95;
const st=i=>({lat:+(L0+i*0.0007).toFixed(6), lng:G0, name:['Haustür','Ecke am Kirchweg','Übergang am Kirchweg','Zaun an der Lindenallee','Kreuzung an der Lindenallee','Wegpunkt am Alten Markt','Bank am Alten Markt'][i], nachMeter:i*70, gefunden:true});
const plan=(t,x)=>Object.assign({format:1, thema:t, variante:'a', kinder:8, adresse:'Musterweg 1, Musterstadt', start:{lat:L0,lng:G0}, richtung:'egal', distanz:500, rundkurs:false, strecke:412, heimweg:412, stand:'2026-12-29T10:00:00Z', stationen:[0,1,2,3,4,5,6].map(st), route:[0,1,2,3,4,5,6].map(i=>[st(i).lat,G0])}, x);
const party=(t,x)=>Object.assign({format:1, thema:t, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:3, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x);
function nachbarschaft(){   // dieselbe erfundene Gegend wie in tests/neuling.test.cjs: 9 mal 9 Wege, Bänke, ein Spielplatz, ein Park
  const N=9, el=[], lat=i=>L0+(i-4)*0.00076, lng=j=>G0+(j-4)*0.00128, nid=(i,j)=>1000+i*N+j; let id=1;
  for(let i=0;i<N;i++){ const a=[], g=[], a2=[], g2=[]; for(let j=0;j<N;j++){ a.push(nid(i,j)); g.push({lat:lat(i),lon:lng(j)}); a2.push(nid(j,i)); g2.push({lat:lat(j),lon:lng(i)}); }
    el.push({type:'way', id:id++, nodes:a, geometry:g, tags:{highway:'residential', name:'Weg '+String.fromCharCode(65+i)}}, {type:'way', id:id++, nodes:a2, geometry:g2, tags:{highway:i%3?'residential':'footway', name:'Gasse '+(i+1)}}); }
  for(let i=0;i<N;i+=2) for(let j=0;j<N;j+=3) el.push({type:'node', id:5000+i*N+j, lat:lat(i), lon:lng(j), tags:{highway:'crossing', crossing:'zebra'}});
  [[1,1],[2,6],[5,2],[6,7],[7,4],[3,3]].forEach(([i,j],k)=>el.push({type:'node', id:6000+k, lat:lat(i)+0.00008, lon:lng(j)+0.0002, tags:{amenity:'bench'}}));
  el.push({type:'node', id:7001, lat:lat(5)+0.0002, lon:lng(5)+0.0004, tags:{leisure:'playground', name:'Spielplatz Mitte'}}, {type:'way', id:8001, center:{lat:lat(6), lon:lng(3)}, tags:{leisure:'park', name:'Stadtpark'}});
  return {version:0.6, elements:el};
}
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(daten, o)=>{ o=o||{};
    const c=await b.newContext({viewport:{width:o.breit||390, height:o.hoch||844}, hasTouch:true, reducedMotion:'reduce', timezoneId:'Europe/Berlin'}); c.setDefaultTimeout(20000);
    const j=(r,x)=>r.fulfill({contentType:'application/json', headers:{'Access-Control-Allow-Origin':'*'}, body:JSON.stringify(x)});
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ const u=new URL(r.request().url());
      if(/\/adresse$/.test(u.pathname)){ const q=u.searchParams.get('q')||''; return j(r, /Unbekannt/.test(q) ? [] : [{lat:String(L0), lon:String(G0), display_name:q+', Deutschland'}]); }
      if(/overpass|interpreter/.test(u.pathname)) return j(r, nachbarschaft());
      if(/hoehe$/.test(u.pathname)) return j(r, {elevation:u.searchParams.get('latitude').split(',').map((x,i)=>o.huegel ? 10+i*3 : 10)}); return r.abort(); });
    if(o.konto) await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; Object.defineProperty(window, 'KONTO_TEST', {writable:false}); });   // Konto gibt es, niemand ist angemeldet
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{}; if(!/^http/.test(location.protocol)) return; if(!localStorage.getItem('__da')){ localStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.on('pageerror', e=>err.push(e.message)); if(o.uhr) await p.clock.setFixedTime(new Date(o.uhr)); return p; };
  const DOM={waitUntil:'domcontentloaded'};   // Druckseite: nicht auf alle Bilder warten, geprüft wird nur die Liste
  const bereit=p=>p.waitForSelector('#strecke-kurz:not(:empty)');   // erst dann hängen die Knöpfe des Planers (KM-50: auf etwas warten, nicht auf eine Zeit)
  const planen=async(p, adresse)=>{ await bereit(p); await p.fill('#adresse', adresse||'Musterweg 1, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await p.waitForSelector('.pin', {state:'attached'}); await p.waitForFunction(()=>/bis zum Ziel/.test(document.getElementById('k-kurz').textContent)); };

  const faelle=[
    async()=>{   // UNICORN-554: Meldung zur fehlenden Adresse, Länge, ein Satz zum Ort, Minuten, flache Strecke
      const p=await auf(); await p.goto(B+'planer.html?thema=piraten&ziel=wahl'); await bereit(p); await p.click('#planen'); await p.waitForFunction(()=>document.getElementById('status').textContent!=='');
      const fehlt=await p.innerText('#status'); await p.fill('#adresse','M'); const weg=await p.innerText('#status');
      ok(/Bitte eine Startadresse/.test(fehlt) && weg==='', 'Ohne Adresse geplant: Die Meldung verschwindet, sobald getippt wird');
      await p.fill('#adresse','Unbekannt 7, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await p.waitForFunction(()=>/finden wir nicht/.test(document.getElementById('status').textContent));
      await p.fill('#adresse','Unbekannt 7, Musterstad'); ok(/finden wir nicht/.test(await p.innerText('#status')), 'Andere Meldungen bleiben beim Tippen stehen');
      await planen(p);
      const lang=await p.innerText('#laenge-hinweis'), ist=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.piraten')).strecke);
      ok(ist<700 && lang===ist+' m statt 700 m: Dort liegt ein guter Platz für den Schluss. Länger? „Andere Route“.' && await p.isVisible('#laenge-hinweis'), '700 m eingestellt, '+ist+' m bekommen: „'+lang+'“');
      // Der Satz steht an der Stelle des Tipps zum Ziehen und ist nicht höher: Das Blatt wächst nicht, die Karte bleibt so groß wie vorher
      const hoch=await p.evaluate(()=>{ const h=document.getElementById('laenge-hinweis'), t=document.getElementById('zieh-tipp'), hh=h.getBoundingClientRect().height; h.hidden=true; t.hidden=false; const th=t.getBoundingClientRect().height; h.hidden=false; t.hidden=true; return [hh, th]; });
      ok(await p.isHidden('#zieh-tipp') && await p.isHidden('#rueck-zeile') && hoch[0]>0 && hoch[0]<=hoch[1], 'Der Satz ersetzt den Tipp zum Ziehen und ist nicht höher ('+hoch.join(' und ')+' px)');
      await p.click('#anders'); await p.waitForSelector('#rueck-zeile:not([hidden])');
      ok(await p.isHidden('#laenge-hinweis') && await p.isHidden('#zieh-tipp'), 'Nach „Andere Route“ steht dort „Vorige Route zurückholen“, sonst nichts');
      await p.click('#rueckgaengig'); await p.waitForSelector('#laenge-hinweis:not([hidden])'); ok(await p.isHidden('#rueck-zeile') && await p.isHidden('#zieh-tipp'), 'Zurückgeholt: Der Satz zur Länge steht wieder da');
      // Station ohne passenden Ort: der gesuchte Ort steht einmal da
      const ersatz=await p.evaluate(()=>{ const pl=JSON.parse(localStorage.getItem('sj.plan.piraten')); return pl.stationen.findIndex((s,i)=>i>0 && !s.gefunden); });
      if(ersatz>0){ await p.evaluate(i=>document.querySelector('#liste button[data-i="'+i+'"]').click(), ersatz); const t=await p.innerText('#st-text');
        ok(!/Gesucht war/.test(t) && /Passt so\. Wer mag, zieht die Station an eine Stelle, die besser passt\./.test(t) && (t.match(/Passt gut:/g)||[]).length===1, 'Station '+(ersatz+1)+' ohne passenden Ort: kein „Gesucht war“, der Ort steht einmal unter „Passt gut“'); }
      else ok(false, 'Erfundene Gegend hat keine Station ohne passenden Ort mehr, der Fall prüft nichts');
      // Papier oder Tablet noch offen: kein Gerät als gegeben
      const tipp=await p.textContent('.tipp-info .tipp'); ok(/Spielt ihr später mit Tablet/.test(tipp) && !/Fernrohr|Spiegel/.test(tipp), 'Weg noch offen: „So bedient ihr die Karte“ nennt kein Fernrohr');
      // Minuten und Höhe
      const dauer=await p.textContent('#k-dauer'), heim=await p.textContent('#k-heim-min'), alles=await p.textContent('#sheet');
      ok(/^etwa \d+ Min\.$/.test(dauer) && /^etwa \d+ Min\./.test(heim) && !/\d min\b/.test(alles), 'Minuten heißen im Blatt „Min.“: „'+dauer+'“, „'+heim+'“');
      ok(!/m hoch|Höhe \d/.test(alles) && await p.evaluate(()=>getComputedStyle(document.getElementById('profil')).display==='none'), 'Flache Strecke: keine „Höhe 10 bis 10 m“, kein „10 m hoch“');
      await p.context().close(); },
    async()=>{   // UNICORN-554: Was bleibt, wie es war
      const p=await auf({}, {huegel:true}); await p.goto(B+'planer.html?thema=einhorn&ziel=karten'); await planen(p);
      ok(await p.isHidden('#laenge-hinweis') && await p.textContent('#laenge-hinweis')==='' && await p.isVisible('#zieh-tipp'), 'Einhorn, 500 m eingestellt und rund 500 m bekommen: kein Satz zur Länge, der Tipp zum Ziehen steht da');
      await p.evaluate(()=>{ document.getElementById('mehr').open=true; document.querySelector('#liste button[data-i="1"]').click(); });
      ok(/· Höhe \d+ m/.test(await p.innerText('#st-text')) && /Höhe \d+ bis \d+ m/.test(await p.textContent('#profil')) && await p.evaluate(()=>getComputedStyle(document.getElementById('profil')).display!=='none'), 'Mit Hügeln: Höhe an der Station und im Profil');
      const q=await auf({'sj.party.einhorn':party('einhorn'), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1})}); await q.goto(B+'planer.html?thema=einhorn'); await q.waitForSelector('.pin', {state:'attached'});
      ok(/dasselbe Gerät, das bei der Tour der Spiegel ist/.test(await q.textContent('.tipp-info .tipp')), 'Party mit Tablet: Der Rat zum Gerät steht wie bisher da');
      await p.context().close(); await q.context().close(); },
    async()=>{   // UNICORN-555: Party auf Papier mit Plan B
      const pa=party('piraten',{material:'papier', planB:true}), p=await auf({'sj.party.piraten':pa, 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1}), 'sj.papier.piraten':{ort:'a', druck:'sw'}});
      await p.goto(B+'party.html?thema=piraten#s-karten'); await p.waitForSelector('#planb-blaetter');
      const t=await p.innerText('#planb-blaetter'), ziel=await p.getAttribute('#planb-blaetter a', 'href');
      ok(/Plan B/.test(t) && /Blatt für Erwachsene/.test(t) && /Seekarte/.test(t) && /Stationskarten/.test(t) && /papier\.html\?thema=piraten&ort=drinnen/.test(ziel), 'Schritt „Alles ausdrucken“: Plan B nennt die drei Blätter für drinnen und führt hin („'+t.replace(/\s+/g,' ').slice(0,90)+'…“)');
      await p.goto(B+'party.html?thema=piraten#s-partytag'); await p.waitForSelector('#umschalten');
      const vor=await p.innerText('.karte.planb'); ok(!/das Spiel läuft drinnen/.test(vor) && /mit den Blättern für drinnen/.test(vor), 'Partytag auf Papier: „Plan B bereit“ sagt nicht mehr „das Spiel läuft drinnen“');
      await p.click('#umschalten'); await p.waitForFunction(()=>/Plan B aktiv/.test(document.querySelector('.karte.planb').innerText));
      const nach=await p.innerText('.karte.planb'), link=await p.getAttribute('.karte.planb a', 'href').catch(()=>null);
      ok(/Blatt für Erwachsene/.test(nach) && /Stationskarten/.test(nach) && /papier\.html\?thema=piraten&ort=drinnen/.test(link||''), 'Nach „Drinnen spielen“: Die Blätter für drinnen stehen mit Link dabei');
      // Die Druckseite folgt der Party, auch wenn das Gerät sich „draußen“ gemerkt hat (die Wahl „Schwarz-Weiß“ schrieb den Ort mit)
      await p.goto(B+'papier.html?thema=piraten', DOM); await p.waitForSelector('#pp-liste .zd-zeile');
      ok(await p.getAttribute('.pp-wahl [data-ort="c"]','aria-pressed')==='true' && await p.getAttribute('.pp-wahl [data-druck="sw"]','aria-pressed')==='true' && !/Wegkarten/.test(await p.innerText('#pp-liste')), 'Druckseite der Party: drinnen wie die Party, Schwarz-Weiß bleibt gemerkt');
      await p.goto(B+'papier.html?thema=piraten&ort=draussen', DOM); await p.waitForSelector('#pp-liste .zd-zeile'); ok(await p.getAttribute('.pp-wahl [data-ort="a"]','aria-pressed')==='true', 'Die Adresse mit ?ort= geht weiter vor');
      await p.context().close();
      // Mit Tablet und ohne Plan B bleibt alles, wie es war
      const q=await auf({'sj.party.piraten':party('piraten',{planB:true}), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}); await q.goto(B+'party.html?thema=piraten#s-partytag'); await q.waitForSelector('#umschalten');
      ok(/Regen\? Ein Tipp, und das Spiel läuft drinnen\./.test(await q.innerText('.karte.planb')) && !(await q.locator('.karte.planb a').count()), 'Mit Tablet: „Ein Tipp, und das Spiel läuft drinnen.“ bleibt');
      const r=await auf({'sj.party.piraten':party('piraten',{material:'papier', planB:false}), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}); await r.goto(B+'party.html?thema=piraten#s-karten'); await r.waitForSelector('#karten-kachel, .kachel');
      ok(!(await r.locator('#planb-blaetter').count()), 'Ohne Plan B steht im Schritt nichts von Blättern für drinnen'); await q.context().close(); await r.context().close(); },
    async()=>{   // UNICORN-556, Fund 1: im Schnellstart alles gedruckt, dann die Party angelegt
      const p=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell', gedruckt:1})}); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
      await p.fill('#name','Lena'); await p.fill('#alter','4'); await p.fill('#datum','2027-06-12'); await p.click('#weiter'); await p.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText));
      const t=await p.innerText('main'); ok(/3 von 9 Schritten erledigt/.test(t) && !/ALS NÄCHSTES\s*Eure Karten/i.test(t) && /Eure Karten\s*erledigt/i.test(t), 'Schnellstart gedruckt, Party angelegt: „Eure Karten“ ist erledigt, 3 von 9');
      await p.context().close();
      const q=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})}); await q.goto(B+'party.html?thema=einhorn'); await q.waitForSelector('#name');
      // UNICORN-570: Die Meldungen des Formulars. Alle drei Prüfungen greifen (eine davon hatte ein Kommentar mitten in der Zeile abgeschnitten).
      const meldung=async()=>{ await q.click('#weiter'); await q.waitForFunction(()=>document.getElementById('fehler').textContent!==''); return q.innerText('#fehler'); };
      const leer=await meldung(); await q.fill('#name','Lena'); await q.fill('#datum','2027-06-12'); const ohneAlter=await meldung(); await q.fill('#alter','4'); await q.fill('#datum',''); const ohneDatum=await meldung();
      ok(leer==='Es fehlen noch: Vorname, Alter (bei „Wird“) und Datum.' && ohneAlter==='Bitte bei „Wird“ das Alter eingeben.' && ohneDatum==='Bitte ein Datum wählen.', 'Party-Formular: nichts ausgefüllt „'+leer+'“, ohne Alter „'+ohneAlter+'“, ohne Datum „'+ohneDatum+'“');
      await q.fill('#name','Lena'); await q.fill('#alter','4'); await q.fill('#datum','2027-06-12'); await q.click('#weiter'); await q.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText));
      ok(/2 von 9 Schritten erledigt/.test(await q.innerText('main')), 'Ohne Drucken bleibt „Eure Karten“ offen, 2 von 9'); await q.context().close(); },
    async()=>{   // UNICORN-570: Vier Entwürfe stehen unter „Meine Abenteuer“ in derselben Reihenfolge wie auf dem Start (zuletzt benutzt zuerst)
      const jetzt=Date.now(), d={'sj.zuletzt':{dino:jetzt, einhorn:jetzt-1000, ritter:jetzt-2000, piraten:jetzt-3000}}; THEMEN.forEach(t=>{ d['sj.plan.'+t]=plan(t,{offen:true}); });
      const p=await auf(d), folge=sel=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.getAttribute('data-welt')).filter((x,i,l)=>x && l.indexOf(x)===i).join(), sel);
      await p.goto(B+'#/'); await p.waitForSelector('.handy .klein-karte[data-welt="piraten"]'); const start=await folge('.handy .klein-karte[data-welt]');
      await p.goto(B+'#/meine'); await p.waitForSelector('#haupt .m-laeuft .klein-karte[data-welt="piraten"]'); const meine=await folge('#haupt .m-laeuft .klein-karte[data-welt]');
      ok(start==='dino,einhorn,ritter,piraten' && meine===start, 'Vier Entwürfe: Start „'+start+'“, „Meine Abenteuer“ „'+meine+'“ (vorher dort in der Reihenfolge des Katalogs)');
      await p.context().close(); },
    async()=>{   // UNICORN-556, Fund 2 und 4: Start der App
      const alle={}; THEMEN.forEach(t=>{ alle['sj.plan.'+t]=plan(t,{weg:'schnell'}); });
      const p=await auf(alle); await p.goto(B+'#/'); await p.waitForSelector('.handy .noch-mehr-neu');
      const titel=await p.innerText('.handy .noch-mehr-neu h2'), kacheln=await p.locator('.handy .noch-mehr-neu .kacheln > *').count();
      ok(titel==='Kommt bald' && kacheln>=1 && !/Diese Abenteuer passen/.test(await p.innerText('.handy')), 'Alle vier begonnen: Über den „Bald“-Kacheln steht „Kommt bald“ ('+kacheln+' Kacheln)');
      await p.context().close();
      const q=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})}, {konto:true}); await q.goto(B+'#/'); await q.waitForSelector('.handy .noch-mehr-neu');
      ok(/Sucht unten ein Abenteuer für das Geburtstagskind aus\. Mit „Draußen“ oder „Drinnen“ bleiben nur die stehen, die passen\./.test(await q.innerText('.handy .sn-wer')), 'Start: Unter „Wer feiert als Nächstes?“ steht, was zu tun ist (UNICORN-570)');
      ok(await q.innerText('.handy .noch-mehr-neu h2')==='Diese Abenteuer passen' && /Nur auf diesem Gerät/.test(await q.innerText('.handy')), 'Eine begonnen: „Diese Abenteuer passen“ und der Hinweis „Nur auf diesem Gerät“ bleiben'); await q.context().close();
      const r=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell', gedruckt:1, geschafft:'2026-12-30T15:00:00.000Z'})}, {konto:true}); await r.goto(B+'#/'); await r.waitForSelector('.handy .noch-mehr-neu');
      const start=await r.innerText('.handy'); await r.goto(B+'#/meine'); await r.waitForFunction(()=>/Geschafft/.test(document.getElementById('haupt').innerText)); const meine=await r.innerText('#haupt');
      ok(!/Nur auf diesem Gerät/.test(start) && !/Nur auf diesem Gerät/.test(meine) && /Funkels Regenbogen/.test(meine), 'Nur eine geschaffte Route: kein Hinweis „Nur auf diesem Gerät“, weder auf dem Start noch unter „Meine Abenteuer“'); await r.context().close(); },
    async()=>{   // UNICORN-556, Fund 3: Menü der Startseite nennt die Party wie die Karten
      const p=await auf({'sj.party.einhorn':party('einhorn',{kind:{name:'Lena',alter:4}}), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1})});
      await p.goto(W+'/'); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto'); const ohne=await p.innerText('#konto-menue');
      ok(/Lenas Party: Funkels Regenbogen/.test(ohne), 'Menü der Startseite, Party-Seite noch nie offen: der alte Text bleibt');
      await p.goto(B+'party.html?thema=einhorn'); await p.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText)); const karte=await p.innerText('main');
      await p.goto(W+'/'); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto'); const mit=await p.innerText('#konto-menue');
      ok(/Lenas Einhorn-Party/.test(karte) && /Lenas Einhorn-Party/.test(mit) && !/Lenas Party: /.test(mit), 'Danach nennt das Menü die Party wie die Karten: „Lenas Einhorn-Party“');
      await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.party.einhorn')); x.kind.name='Ole'; localStorage.setItem('sj.party.einhorn', JSON.stringify(x)); }); await p.reload(); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto');
      ok(/Oles Party: Funkels Regenbogen/.test(await p.innerText('#konto-menue')), 'Anderer Name seit dem Merken: kein fremder Name im Menü'); await p.context().close(); },
    async()=>{   // UNICORN-556, Fund 5: Partytag nach der Startzeit
      const heute={datum:'2027-01-02', start:'15:00', material:'papier'};
      const p=await auf({'sj.party.piraten':party('piraten',heute), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}, {uhr:'2027-01-02T17:00:00+01:00'}); await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('#heute');
      const spaet=await p.innerText('#heute'); ok(/Die Tour war für 15:20 Uhr geplant\./.test(spaet) && !/startet um/.test(spaet) && /Starten könnt ihr/.test(spaet), 'Partytag um 17 Uhr: „Die Tour war für 15:20 Uhr geplant.“'); await p.context().close();
      const q=await auf({'sj.party.piraten':party('piraten',heute), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}, {uhr:'2027-01-02T10:00:00+01:00'}); await q.goto(B+'party.html?thema=piraten'); await q.waitForSelector('#heute');
      ok(/Die Tour startet um 15:20 Uhr\./.test(await q.innerText('#heute')), 'Partytag um 10 Uhr: „Die Tour startet um 15:20 Uhr.“ bleibt'); await q.context().close(); },
    // UNICORN-557: Druckliste. Dass jedes eigene Blatt aller vier Schatzsuchen einen Zweck in papier.json hat, prüft der Teil ohne Browser.
    // Hier: Die Seite zeigt ihn in jeder Zeile, einmal draußen und einmal drinnen (jede Druckseite kostet rund eine Sekunde Testzeit).
    async()=>{ const p=await auf();
      for(const [x, ort] of [['piraten','draussen'],['einhorn','drinnen']]){ await p.goto(B+'papier.html?thema='+x+'&schnell=1&ort='+ort, DOM); await p.waitForSelector('#pp-liste .zd-zeile');
        const z=(await p.locator('#pp-liste .zd-zeile').allInnerTexts()).map(t=>t.replace(/\s+/g,' ').replace(/ (Drucken|Öffnen)$/,'')), ohne=z.filter(t=>!/Seiten?, \S/.test(t) && !/groß, /.test(t));
        ok(z.length>=6 && !ohne.length, x+' '+ort+': jede der '+z.length+' Zeilen sagt, wofür das Blatt ist'+(ohne.length?': nicht „'+ohne.join('“, „')+'“':'')); }
      await p.context().close(); },
    async()=>{   // UNICORN-557: Seite des Abenteuers, Steckbrief einer Schatzsuche, die erst kommt
      const p=await auf();
      for(const [x,min] of [['einhorn',50],['piraten',60],['dino',60],['ritter',60]]){ await p.goto(B+'#/abenteuer/'+x); await p.waitForSelector('#haupt .held .wer'); await p.waitForFunction(()=>document.querySelectorAll('#haupt .fakten .fakt').length>=6);
        const wer=await p.innerText('#haupt .held .wer'), fakten=await p.innerText('#haupt .fakten');
        ok(wer.includes('7 Stationen · '+min+' Min. plus Heimweg') && fakten.includes(min+' Min. plus Heimweg') && !/\d min\b/.test(wer+fakten) && /\d+ m bis 1,5 km/.test(fakten), x+': Seite des Abenteuers nennt „'+min+' Min. plus Heimweg“ wie der Steckbrief, Strecke „'+(fakten.match(/\d+ m bis 1,5 km/)||[''])[0]+'“'); }
      // UNICORN-568 und UNICORN-570 auf denselben Seiten: Papier oder Tablet bleibt offen, „Bald im Shop“ ist kein Knopf, die Rolle einer Figur ohne Vermerk aus den Daten
      await p.goto(B+'#/abenteuer/piraten'); await p.waitForSelector('#haupt .abschnitt-d .ausruestung .ding'); const spielen=await p.locator('#haupt .abschnitt-d', {hasText:'So könnt ihr spielen'}).innerText();
      ok(/Mit Tablet führt euch das GPS, auf Papier die Seekarte\./.test(spielen) && !/das Tablet führt per GPS/.test(spielen), 'piraten: „So könnt ihr spielen“ nennt Tablet und Papier, nicht nur das Tablet');
      await p.goto(B+'#/abenteuer/einhorn'); await p.waitForSelector('#haupt .paket'); const box=await p.locator('#haupt .paket').first().innerText(), kosten=await p.locator('#haupt #material').innerText();
      ok(!(await p.locator('#haupt .paket button').count()) && /Bald im Shop/.test(box) && /Sticker für 10 Kinder\./.test(box) && /für 8 Kinder/.test(kosten), 'einhorn: „Bald im Shop“ steht als Wort da, nicht als Knopf, der nichts tut. Die Box sagt weiter, für wie viele Kinder sie ist');
      await p.goto(B+'#/figur/kakapups'); await p.waitForSelector('#haupt .figur-kopf .art'); const art=await p.innerText('#haupt .figur-kopf .art');
      ok(/^Figur · Aufgaben-Vorleser$/i.test(art.trim()), 'Figurenseite: „Aufgaben-Vorleser“ ohne „(wählbar)“ („'+art.trim()+'“)');
      await p.goto(B+'#/abenteuer/weltraum'); await p.waitForSelector('#haupt .held .wer'); ok(/60 Min\./.test(await p.innerText('#haupt .held .wer')) && !/Heimweg/.test(await p.innerText('#haupt .held .wer')), 'Schatzsuche, die erst kommt: Minuten ohne Heimweg');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/weltraum"]'); await p.click('a[href="#/abenteuer/weltraum"]'); await p.waitForSelector('#jetzt .sb-bald');
      await p.waitForFunction(()=>{ const d=document.querySelector('#jetzt [data-zeile="dauer"]'); return d && d.textContent; });
      const sb=await p.innerText('#jetzt'); ok(!/Kosten/.test(sb) && /Kommt bald\./.test(sb) && /Herz/.test(sb) && /Meine Abenteuer/.test(sb), 'Steckbrief „Mission Mondkäse“: keine Zeile „Kosten“, dafür „Kommt bald“ und was das Herz tut');
      await p.goto(B+'#/alle'); await p.click('a[href="#/abenteuer/einhorn"]'); await p.waitForFunction(()=>{ const d=document.querySelector('#jetzt [data-zeile="kosten"]'); return d && /kostenlos/.test(d.textContent); });
      ok(!(await p.locator('#jetzt .sb-bald').count()), 'Steckbrief Einhorn: Zeile „Kosten“ wie bisher, kein „Kommt bald“'); await p.context().close(); },
    async()=>{   // UNICORN-568: Seite der Gäste. Party auf Papier lädt ohne Lupe ein, mit Tablet wie bisher. Der Link trägt alles in sich (ohne Konto).
      const PP=require('../app/party.js').Party, link=m=>PP.einladungsLink({thema:'dino', kind:{name:'Mia',alter:5}, datum:'2027-06-12', start:'15:00', ort:'draussen', material:m}, null).replace('http://localhost/app/', B);
      const p=await auf(); await p.goto(link('papier')); await p.waitForSelector('.titel p'); const pa=await p.innerText('.titel');
      await p.goto(link('kauf')); await p.waitForSelector('.titel p'); const ta=await p.innerText('.titel');
      ok(/Eine Urzeit-Schatzsuche mit sieben Stationen\./.test(pa) && !/Lupe/.test(pa) && /Mia wird 5!/.test(pa) && /mit Forscher-Lupe\./.test(ta), 'Einladung für die Gäste: auf Papier „'+pa.split('\n').pop()+'“, mit Tablet „'+ta.split('\n').pop()+'“');
      await p.context().close(); },
    async()=>{   // UNICORN-561: Seite für den Vorausgeher zeigt unter jedem Ding, wohin es kommt
      const p=await auf({'sj.party.einhorn':party('einhorn',{material:'kauf', planB:false}), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1})}); await p.goto(B+'vorausgeher.html?thema=einhorn'); await p.waitForSelector('.hinlegen label');
      const erste=await p.locator('.hinlegen label').first().innerText(), hin=await p.locator('.hinlegen .wo-hin').first().innerText();
      ok(/Rote Bögen/.test(erste) && /^Neben etwas Rotes legen/.test(hin) && await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Vorausgeher, Station 2: „Rote Bögen“ mit „'+hin.slice(0,40)+'…“ darunter');
      await p.context().close(); },
    async()=>{   // UNICORN-558: Blatt „Mehr“ und Fenster „Anmelden“ bleiben nicht über einer anderen Seite liegen
      const p=await auf({}, {konto:true}), offen=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.className).join());
      await p.goto(B+'#/'); await p.waitForSelector('.handy .noch-mehr-neu'); await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]');
      await p.click('button.mn-mehr'); await p.waitForSelector('dialog.mn-blatt[open]'); await p.goBack(); await p.waitForFunction(()=>location.hash==='#/');
      ok(await offen()==='', 'Blatt „Mehr“ offen, im Browser zurück: Die Seite wechselt zum Start, das Blatt ist zu');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]'); await p.click('button.kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open]'); await p.goBack(); await p.waitForFunction(()=>location.hash==='#/');
      ok(await offen()==='', 'Fenster „Anmelden“ offen, im Browser zurück: Das Fenster ist zu');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]'); await p.click('button.mn-mehr'); await p.waitForSelector('dialog.mn-blatt[open]');
      await p.click('dialog.mn-blatt [data-m-blatt="einstellungen"]'); await p.waitForURL(/einstellungen\.html/); ok(true, 'Ein Tipp auf „Einstellungen“ im Blatt geht wie bisher');
      await p.context().close(); },
  ];
  await Promise.all([0,1,2,3].map(async()=>{ for(let x; x=faelle.shift();) try{ await x(); }catch(e){ ok(false, 'Abbruch: '+String(e.message).slice(0,300)); } }));
  ok(!err.length, 'Keine Skriptfehler'+(err.length?': '+err.slice(0,3).join(' | '):'')); await b.close(); console.log(f ? '\n'+f+' FEHLER' : '\nalles ok'); process.exit(f?1:0);
})();
