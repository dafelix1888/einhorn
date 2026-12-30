// „Auf Papier“ als Material-Weg (UNICORN-349, HPM-2 B3, F1, F3, F4, F6): eine Karte in der Gruppe „Ohne Tablet“,
// für jedes Thema mit „papier“ im Katalog. Ohne Tablet gibt es keinen Schritt für das Tablet und keinen zum Kaufen.
// Teil 1 ohne Browser (party.js, papier.json), Teil 2 im Browser in Handy-Größe (Party, Assistent, Planer, Druckseite).
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const katalog=JSON.parse(lies('app/themen/index.json')).themen, eintrag=id=>katalog.find(t=>t.id===id)||{};
const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party=(t,m,o)=>Object.assign({format:1,thema:t,kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{}, o||{});
const geladen=id=>Party.papierMerken(tourVon(id), eintrag(id));
const themen=fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json'))).filter(d=>Array.isArray(tourVon(d).stationen));
const mitWahl=themen.filter(id=>Party.materialAn(tourVon(id)));
const mitPapier=mitWahl.filter(id=>eintrag(id).papier), ohnePapier=mitWahl.filter(id=>!eintrag(id).papier);
const MIT=t=>['digital'].concat(t.material && t.material.selbst && (t.material.selbst.dinge||[]).length ? ['selbst'] : [], ['gemischt','kauf']);
const TABLET=/Tablet|Spiegel|Fernrohr|Lupe|Zauberbuch|GPS|Stimmen laden|tippen|Startklar/;

ok(mitPapier.includes('einhorn'), 'Einhorn hat „papier“ im Katalog und Material-Wege');
// 1. Die Karte: nur mit „papier“ im Katalog, als letzte, in der Gruppe „Ohne Tablet“
for(const id of mitPapier){
  const w=Party.materialWege(party(id), geladen(id)), g=Party.wegGruppen(w);
  const mt=MIT(geladen(id)), z=w[w.length-1];   // „Alles selbst machen“ an zweiter Stelle, wo das Thema die Daten hat (UNICORN-359)
  ok(w.map(x=>x.id).join(',')===mt.concat('papier').join(',') && z.name==='Auf Papier' && z.gruppe==='ohne' && z.preis==='0 €' && z.kurz && !w.some(x=>x.an),
    id+': '+w.length+' Karten, „Auf Papier“ zuletzt, ohne Kosten, nichts vorgewählt');
  ok(g.map(x=>x.titel+':'+x.wege.map(y=>y.id).join('+')).join('|')==='Ohne Tablet:papier|Mit Tablet:'+mt.join('+'), id+': zuerst „Ohne Tablet“, dann „Mit Tablet“ (HPM-2 B3, F3, UNICORN-486)');
  ok(Party.materialVorwahl(geladen(id))==='gemischt' && Party.materialVorwahl(geladen(id),true)==='papier', id+': vorausgewählt ist „Gemischt“ mit Tablet, im Schnellstart „Auf Papier“ (UNICORN-506)');
}
for(const id of ohnePapier){
  const w=Party.materialWege(party(id), geladen(id));
  ok(w.map(x=>x.id).join(',')===MIT(geladen(id)).join(',') && Party.wegGruppen(w).length===1 && !Party.wegGruppen(w)[0].titel, id+': ohne „papier“ im Katalog keine Karte „Auf Papier“, keine Gruppen-Titel');
}
{ const t=tourVon('einhorn'); ok(Party.materialWege(party('einhorn'), t).length===MIT(t).length && Party.material(party('einhorn','papier'), t)==='papier' && Party.materialWege(party('einhorn','papier'), t).length===MIT(t).length+1,
    'Ohne Katalog bleibt es bei drei Karten; eine gespeicherte Wahl „Auf Papier“ gilt trotzdem'); }

// 2. Schritte und Listen auf Papier (HPM-2 F4)
for(const id of mitPapier) for(const ort of ['draussen','drinnen']) for(const vorausgeher of [true,false]){
  const t=geladen(id), p=party(id,'papier',{ort, vorausgeher}), wo=id+' '+ort+(vorausgeher?'':' ohne Vorausgeher')+': ';
  const pl=ort==='draussen' ? {stationen:Array.from({length:(t.stationen||[]).length},(_,i)=>({lat:50+i/1000,lng:8})), strecke:900} : null;
  const l=Party.aufgaben(p, t, pl), ids=l.map(a=>a.id);
  ok(!ids.includes('geraet') && !ids.includes('bestellen') && ids[0]==='karten' && !ids.includes('basteln') && ids.includes('partytag'), wo+'„Alles ausdrucken“ kommt zuerst, kein Schritt für das Tablet und keiner zum Kaufen (UNICORN-478)');
  const b=l.find(a=>a.id==='karten'), pt=l.find(a=>a.id==='partytag'), r=l.find(a=>a.id==='route');
  ok(b.link==='papier.html?thema='+id && pt.link==='vorlesen.html?thema='+id && (ort==='drinnen' || r.link==='papier.html?thema='+id), wo+'Drucken und Generalprobe führen zu den Blättern, der Partytag zu „Tour starten“');
  ok(b.teile.map(x=>x.id).join()==='drucken,basteln', wo+'zwei Zeilen zum Abhaken: gedruckt, ausgeschnitten');
  const texte=l.filter(a=>a.id!=='einladen').map(a=>[a.kurz, a.text, a.knopf].concat(a.teile.map(x=>[x.titel, x.text].join(' '))).join(' ')).join(' ');
  ok(!TABLET.test(texte), wo+'kein Wort, das ein Tablet voraussetzt'+(TABLET.test(texte)?' („'+texte.match(TABLET)[0]+'“)':''));
  ok(!pt.teile.some(x=>/kreide|vorausgeher|aufbau/.test(x.id)) && !Party.aufbau(p, t).vorausgeher, wo+'nichts aufzubauen, kein Vorausgeher');
  ok(Party.einkauf(p, t).filter(x=>!x.zuHause).length===0 && Party.basteln(p, t).length===0, wo+'nichts zu kaufen, nichts zu basteln');
  Party.materialListen(p, t);
  const dinge=JSON.stringify([t.vorbereitung.noetig, t.vorbereitung.gemeinsam, t.gaben]);
  ok(!/Schere|Stifte|Umschlag|Tüte|Blätter/.test(dinge) && !TABLET.test(dinge) && !t.vorbereitung.noetig.length, wo+'keine belanglosen Zeilen: weder Schere noch Stifte noch Umschlag (UNICORN-478)');
}
if(mitPapier.length){
  // Erledigt-Haken der Generalprobe kommt auf Papier von Hand, nicht vom Tablet
  const t=geladen('einhorn'), p=party('einhorn','papier',{erledigt:{probelauf:true}}), pl={stationen:[1,2,3,4,5,6,7].map(i=>({lat:50+i/1000,lng:8})), strecke:900};
  ok(Party.aufgaben(p, t, pl).find(a=>a.id==='route').teile.find(x=>x.id==='probelauf').fertig, 'Einhorn auf Papier: Haken „Einmal abgelaufen“ setzt ihr selbst');
  const w=Party.materialWechsel(party('einhorn','kauf'), party('einhorn','papier'), t).join(' '), z=Party.materialWechsel(party('einhorn','papier'), party('einhorn','digital'), t).join(' ');
  ok(/Tablet braucht ihr nicht/.test(w) && /„Material besorgen“ entfällt/.test(w) && !/Spiel-Link/.test(w) && /„Tablet startklar machen“ kommt dazu/.test(z), 'Wechsel zu und von „Auf Papier“: Hinweis, was dazukommt und wegfällt');
}

// 3. Funde der Generalprobe auf Papier (Head of Product, 23.12.): Zeit je Druckart, Pfoten, Bau-Blatt bei vielen Kindern
{
  const pj=JSON.parse(lies('app/themen/einhorn/papier.json')), m=pj.erwachsene.minuten||{};
  ok(+m.farbe>0 && +m.sw>+m.farbe && /\{minuten\}/.test(pj.erwachsene.vorherTitel), 'Zeit fürs Vorbereiten: eine Zahl für Farbdruck ('+m.farbe+'), eine für Schwarz-Weiß ('+m.sw+'), an einer Stelle (HPM-2 F6)');
  const st7=JSON.stringify(pj.stationen[6].ablauf.filter(b=>b.art==='vorlesen'));
  ok(!/Pfoten führen/.test(st7.replace(/Pfoten auf der Karte[^"]*?Sie führen/, '')) && /Pfoten auf der Karte/.test(st7), 'Station 7: Funkel nennt die Pfoten auf der Karte, keine Pfoten am Boden');
  // Schluss ohne Stifte (UNICORN-478): Das bunte Blatt kommt über das graue, für jede Kinderzahl reicht ein Blatt
  ok(pj.malblatt.bunt && /bunte Blatt/.test(JSON.stringify(pj.schluss)) && !/Stifte|malt/i.test(JSON.stringify(pj.schluss)), '„Fridolins Bau“ wird ohne Stifte bunt: zweites Blatt in Farbe');
}

// 3b. Nur mit den Ausdrucken spielbar (UNICORN-478): Auf keinem Blatt steht etwas, das man besorgen müsste. Freiwilliges steht nur unter „Wer mag, nimmt dazu“.
{
  const PK=require('../app/papier-kern.js'), DING=/Umschlag|Tüte|Kochtopf|\bTopf\b|Kochlöffel|Plastikflasche|in der Flasche|Gummiband|Klebeband|Wäscheklammer|Beutel|\bDose\b|\bDecke\b|Handtuch|Handtücher|Buntstift|Seifenblasen dabei|von Kissen zu Kissen/;
  for(const id of mitPapier){ const t=JSON.parse(lies('app/themen/'+id+'/tour.json')), pj=JSON.parse(lies('app/themen/'+id+'/papier.json'));
    ok(pj.erwachsene.braucht.length===2 && /Blätter/.test(pj.erwachsene.braucht[0]) && /Schere.*Mehr braucht ihr nicht/.test(pj.erwachsene.braucht[1]) && pj.erwachsene.wermag.length>=2, id+': Ihr braucht nur Blätter und Schere, alles andere unter „Wer mag“');
    for(const ort of ['a','c']) for(const sw of [false,true]){
      const l=PK.blaetter(t, pj, {ort, sw, plan:null, bilder:null, thema:id}).filter(b=>/erwachsene|stationen/.test(b.teil)), text=l.map(b=>PK.klartext(b.html.replace(/<p class="pp-wermag">.*?<\/p>/,''))).join(' '), m=text.match(DING);
      ok(!m, id+' '+(ort==='c'?'drinnen':'draußen')+(sw?' schwarz-weiß':'')+': geht nur mit den Ausdrucken'+(m?' – „'+text.slice(Math.max(0,m.index-50), m.index+40)+'“':'')); }
    const u=PK.blaetter(t, pj, {ort:'a', plan:{kinder:9}, thema:id}).filter(b=>b.teil==='urkunden');
    ok(u.length===9 && u.every(b=>b.format==='A4' && (b.html.match(/pp-urk-name/g)||[]).length===1), id+': Urkunden sind dabei, je Kind ein ganzes Blatt A4 (UNICORN-496)'); }
}

// 4. Im Browser, Handy-Größe
(async()=>{
  if(!mitPapier.length){ process.exit(fehler?1:0); }
  const br=await chromium.launch(), seitenFehler=[];
  const c=await br.newContext({viewport:{width:390,height:844}});
  const p=await c.newPage(); p.on('pageerror', e=>seitenFehler.push(String(e)));
  const setze=async(id, wert)=>{ await p.goto(B+'index.html'); await p.evaluate(x=>{ localStorage.clear(); if(x.wert) localStorage.setItem('sj.party.'+x.id, JSON.stringify(x.wert)); }, {id, wert}); };
  const breit=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  for(const id of mitPapier){
    // Party, „So spielt ihr“: vier Karten in zwei Gruppen
    await setze(id, party(id,'papier'));
    await p.goto(B+'party.html?thema='+id+'#so-spielt-ihr'); await p.waitForSelector('.mweg [data-material]', {timeout:10000}).catch(()=>{}); await p.waitForTimeout(300);
    const reihe=await p.$$eval('.mweg > *', l=>l.map(x=>x.classList.contains('mweg-gruppe') ? '#'+x.textContent : x.dataset.material+(x.getAttribute('aria-pressed')==='true'?'*':'')));
    ok(reihe.join(',')==='#Ohne Tablet,papier*,#Mit Tablet,'+MIT(geladen(id)).join(','), id+' Party: „Ohne Tablet“ mit „Auf Papier“, gewählt, danach „Mit Tablet“ mit allen Karten fürs Tablet ('+reihe.join(',')+')');
    const h=await p.$$eval('.mweg [data-material]', l=>l.map(b=>b.getBoundingClientRect().height));
    ok(h.every(x=>x>=44), id+' Party: jede Karte mindestens 44 px hoch');
    const so=await p.innerText('#so-spielt-ihr');
    ok(/Einer liest vor/.test(so) && /Schatzsuche auf Papier/.test(so) && !(await p.$('#einf-zeigen')) && !(await p.$('#erzaehler')), id+' Party: „So spielt ihr“ erklärt das Vorlesen, ohne Menü im Spiel und ohne Stimmen-Wahl');
    ok(await breit(), id+' Party: nichts ragt seitlich heraus');
    await p.goto(B+'party.html?thema='+id); await p.waitForTimeout(800);
    const ueb=await p.innerText('body');
    ok(!/Tablet startklar machen/.test(ueb) && !/Material besorgen/.test(ueb), id+' Party, Überblick: kein Schritt „Tablet startklar machen“, kein „Material besorgen“');
    // Wechsel in der Party: von „Auf Papier“ zu „Gemischt“
    await p.goto(B+'party.html?thema='+id+'#so-spielt-ihr'); await p.waitForSelector('.mweg [data-material="gemischt"]', {timeout:10000});
    await p.click('.mweg [data-material="gemischt"]'); await p.waitForTimeout(300);
    const neu=await p.evaluate(x=>JSON.parse(localStorage.getItem('sj.party.'+x)).material, id);
    ok(neu==='gemischt' && /„Tablet startklar machen“ kommt dazu/.test(await p.innerText('#material-wechsel')), id+' Party: Wechsel zu „Gemischt“ gespeichert, Hinweis nennt den Schritt fürs Tablet');
    // Party anlegen: dieselben Gruppen (bis UNICORN-446 im Planer)
    await setze(id, null); await p.evaluate(x=>{ sessionStorage.clear(); localStorage.setItem('sj.plan.'+x, JSON.stringify({format:1, thema:x, variante:'a', stationen:[{lat:53.55,lng:9.95},{lat:53.551,lng:9.95}], strecke:500})); }, id);
    await p.goto(B+'party.html?thema='+id); await p.waitForSelector('[data-womit]', {timeout:10000});
    const womit=()=>p.$$eval('[data-womit]', l=>l.map(x=>x.dataset.womit+(x.getAttribute('aria-pressed')==='true'?'*':'')).join(','));
    const da=s=>p.locator(s).count();
    ok(await womit()==='papier,tablet*' && await da('#z-material')===1 && /Schritt 3 von 9/.test(await p.innerText('.wegweiser')), id+' Party anlegen: „Mit Tablet“ ist vorausgewählt, 9 Schritte (UNICORN-506)');
    await p.click('[data-womit="papier"]'); await p.waitForTimeout(150);
    ok(await womit()==='papier*,tablet' && !(await da('#z-material')) && !(await da('#z-erz')) && /Ein Handy geht auch/.test(await p.innerText('.womit')) && /Schritt 3 von 7/.test(await p.innerText('.wegweiser')), id+' Party anlegen: „Auf Papier“ ist ein Tipp, keine Zeile „Material“ oder „Liest vor“, nur 7 Schritte');
    await p.click('#z-spielart summary'); await p.waitForTimeout(200);
    ok(/gedruckten Blätter/.test(await p.innerText('#z-spielart')) && await breit(), id+' Party anlegen: „Dazu braucht ihr“ nennt die Blätter');
    await p.click('[data-womit="tablet"]'); await p.waitForSelector('#z-material'); await p.click('#z-material summary'); await p.waitForTimeout(150);
    const pr=await p.$$eval('#z-material .mweg > *', l=>l.map(x=>x.classList.contains('mweg-gruppe') ? '#'+x.textContent : x.dataset.material+(x.getAttribute('aria-pressed')==='true'?'*':'')));
    ok(await womit()==='papier,tablet*' && pr.join(',')===MIT(geladen(id)).map(x=>x==='gemischt'?x+'*':x).join(','), id+' Party anlegen: „Mit Tablet“ startet mit „Gemischt“, unter „Material“ nur die Wege mit Tablet, „Auf Papier“ steht schon unter „Wer erzählt?“ (UNICORN-532; '+pr.join(',')+')');
    await p.click('#z-material [data-material="digital"]'); await p.click('[data-womit="papier"]'); await p.waitForTimeout(150); await p.click('[data-womit="tablet"]'); await p.waitForSelector('#z-material');
    ok(/Ganz digital/.test(await p.innerText('#z-material summary')), id+' Party anlegen: hin und her behält den gewählten Weg mit Tablet');
  }
  for(const id of ohnePapier.filter(x=>eintrag(x).status==='verfuegbar').slice(0,1)){
    await setze(id, null);
    await p.goto(B+'party.html?thema='+id+'&neu=1'); await p.waitForSelector('#z-material', {timeout:10000});
    ok(!(await p.$('#z-material [data-material="papier"]')) && !(await p.$('#z-material .mweg-gruppe')), id+' Party anlegen: ohne „papier“ im Katalog keine Karte „Auf Papier“');
  }
  // Druckseite: Zeit je Druckart (HPM-2 F6)
  const pj=JSON.parse(lies('app/themen/einhorn/papier.json')).erwachsene.minuten;
  for(const [druck, n] of [['farbe', pj.farbe], ['sw', pj.sw]]){
    await p.goto(B+'papier.html?thema=einhorn&druck='+druck); await p.waitForSelector('.pp-erw', {timeout:10000});
    ok(new RegExp('Vorbereiten, etwa '+n+' Minuten').test(await p.innerText('.pp-erw')), 'Druckseite '+druck+': „Vorbereiten, etwa '+n+' Minuten“');
  }
  ok(!seitenFehler.length, 'Keine Fehler auf den Seiten'+(seitenFehler.length?': '+seitenFehler[0]:''));
  await br.close();
  console.log(fehler ? fehler+' FEHLER' : 'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
