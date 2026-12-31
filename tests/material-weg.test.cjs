// Material-Weg (UNICORN-276, Teil E von UNICORN-270; HPM-2 B3, F3, F4): Auswahl mit drei Karten in der Party,
// „Gemischt“ je Station, und die Listen (Material, „Basteln und drucken“, Packliste) folgen der Wahl.
// Teil 1 ohne Browser (party.js), Teil 2 mit Browser in Handy-Größe (party.html, Thema mit eingeschalteten Varianten).
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party=(t,m,je)=>Object.assign({format:1,thema:t,kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{}, je?{materialJe:je}:{});
const themen=fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json'))).filter(d=>Array.isArray(tourVon(d).stationen));
const mitWahl=themen.filter(id=>Party.materialAn(tourVon(id)));
const ids=l=>l.map(x=>x.id).join(',');
const katalog=JSON.parse(lies('app/themen/index.json')).themen, oeffentlich=id=>(katalog.find(t=>t.id===id)||{}).status==='verfuegbar';
// Ein Thema, das noch nicht öffentlich ist, meldet nur; ein öffentliches Thema scheitert (wie material-variante.test.cjs)
const okOderHinweis=(id,c,t)=>{ if(c || oeffentlich(id)) ok(c,t); else console.log('Hinweis '+t+' (noch nicht öffentlich, zählt nicht)'); };
const bild=(p,t)=>JSON.stringify([Party.einkauf(p,t), Party.basteln(p,t), Party.packStand(p,t).liste, Party.vonZuHause(p,t), Party.aufgaben(p,t,null).map(a=>[a.id,a.kurz,a.text,a.teile.length])]);

// 1. Schalter aus: nichts ändert sich, auch wenn die Party eine Wahl trägt (live bleibt gleich)
for(const id of themen.filter(x=>!mitWahl.includes(x))){
  const t=tourVon(id), vorher=JSON.stringify(t), ohne=bild(party(id), t);
  ok(['digital','gemischt','kauf'].every(m=>bild(party(id,m,{0:'digital'}), t)===ohne) && Party.materialWege(party(id), t).length===0 && Party.materialStationen(party(id,'gemischt'), t).length===0 && JSON.stringify(t)===vorher,
    id+': Schalter aus, Listen und Schritte wie bisher, keine Karten');
}
ok(mitWahl.includes('einhorn'), 'Einhorn (öffentlich): Schalter ist an (UNICORN-311)');
// Schon angelegte Party ohne Wahl: Material, Basteln, Packliste und Schritte sind dieselben wie mit ausgeschaltetem Schalter
for(const ort of ['draussen','drinnen']) for(const ausdrucke of [true,false]){
  const aus=tourVon('einhorn'); delete aus.material.an;
  const alt=()=>Object.assign(party('einhorn'),{ort, ausdrucke}), p=alt();
  ok(bild(p, tourVon('einhorn'))===bild(alt(), aus) && Party.materialWege(p, tourVon('einhorn')).every(w=>!w.an) && !p.material, 'Alte Einhorn-Party ohne Wahl, '+ort+(ausdrucke?'':' mit Extra')+': Listen und Schritte wie bisher, keine Karte vorgewählt');
}

// 1a. Planer (UNICORN-316): Was je Station passiert, welcher Ort passt und was versteckt wird, folgt dem Material-Weg
{
  // Dinge, die man kauft, bastelt oder versteckt. „Fuge“, „Schatten“ und Dinge auf dem Tablet sind erlaubt.
  const DING=/Kreide|Seil\b|Zaubertafel|Glücksstein|Haarreif|sein Horn|Karton|Graue Box|Band\b|Schild|Eimer|Socken|Bälle|Kuscheltier|Schatzkiste|Kopftuch|Augenklappe|Decke|Laub|Kissen|Handt|Sticker|versteck|\bliegt (Fetzen|Farnblatt|Zutat)|\bsteckt (Farnblatt|Zutat)/i;
  const text=(id,m,je)=>{ const t=tourVon(id), p=party(id,m,je); return t.stationen.map((s,i)=>Party.planerText(p,t,i)); };
  const alle=l=>l.map(x=>x.was+' '+x.ort).join(' | '), fund=l=>(alle(l).match(DING)||[''])[0];
  for(const id of mitWahl){
    const g=tourVon(id).stationen.map(s=>s.planer), n=g.length, dig=text(id,'digital'), offen=text(id,'gemischt'), kauf=text(id,'kauf');
    ok(dig.every(x=>x.was && x.ort && !x.versteck) && !fund(dig), id+': „Ganz digital“, der Planer nennt nichts zum Kaufen, Basteln oder Verstecken'+(fund(dig)?' („'+fund(dig)+'“)':''));
    ok(offen.every(x=>x.was && x.ort && !x.versteck) && !fund(offen), id+': „Gemischt“ ohne Wahl je Station, der Planer nennt nur, was immer stimmt'+(fund(offen)?' („'+fund(offen)+'“)':''));
    ok(kauf.every((x,i)=>x.was && x.ort && !!x.versteck===!!((g[i].kauf||{}).versteck||g[i].versteck)), id+': „Alles kaufen“ nennt weiter, was versteckt wird');
    ok(JSON.stringify(text(id))===JSON.stringify(g.map(x=>({was:x.was||'',ort:x.ort||'',versteck:x.versteck||''}))), id+': Party ohne Wahl, Texte im Planer wie bisher');
    // Auf Papier (vorausgewählt seit UNICORN-486): nur die gedruckten Blätter. Kein Gerät, nichts zum Kaufen oder Malen, jede Station hat ihren eigenen Satz.
    const pap=text(id,'papier'), GERAET=/Tablet|Spiegel|Fernrohr|Lupe|Zauberbuch|tippen|Kreide|Seil\b|Zaubertafel|Glücksstein|\bHorn\b|Karton|Eimer|Bälle|Kuscheltier|Kiste|Kopftuch|Augenklappe|Decke|Laub|Kissen|Tattoo/i, falsch=(alle(pap).match(GERAET)||[''])[0];
    if((katalog.find(x=>x.id===id)||{}).papier) ok(g.every(x=>x.papier && x.papier.was) && pap.every(x=>x.was && x.ort && !x.versteck) && !falsch, id+': „Auf Papier“, der Planer nennt kein Gerät und nichts zum Kaufen'+(falsch?' („'+falsch+'“)':''));
    const je=text(id,'gemischt',{0:'digital',[n-1]:'kauf'});
    ok(JSON.stringify(je[0])===JSON.stringify(dig[0]) && JSON.stringify(je[n-1])===JSON.stringify(kauf[n-1]) && JSON.stringify(je[1])===JSON.stringify(offen[1]), id+': „Gemischt“ mit Wahl, jede Station zeigt ihren Text');
  }
  ok(!/Unter dem Eimer|liegt Fetzen|Schild/.test(alle(text('piraten','kauf'))), 'Piraten „Alles kaufen“: die Fetzen kommen ins Fernrohr, keine Papier-Fetzen im Planer');
}
// 1a2. Artikel ohne festen Link (UNICORN-267): Amazon-Suche mit dem Suchwort, nie „Link folgt.“
for(const id of mitWahl) for(const ort of ['draussen','drinnen']){
  const t=tourVon(id), ek=Party.einkauf(Object.assign(party(id,'kauf'),{ort}),t).filter(x=>!x.zuHause);
  ok(ek.length && ek.every(x=>/^https:\/\/www\.amazon\.de\/(dp\/|s\?k=[^&\s]+)/.test(x.link||'')) && ek.every(x=>x.suche===!x.asin && (x.asin || x.schaetz>0)), id+' '+ort+': „Alles kaufen“, jeder Artikel hat einen Link (Artikel oder Suche) und einen Preis');
  ok(!/Link folgt/.test(JSON.stringify(t)), id+': nirgends „Link folgt.“');
}

// 1b. „Packen“ bei „Gemischt“ (zweiter Teil): Zeilen einer digitalen Station fallen weg, der Satz zum Aufbau nennt nur die gekauften Stationen
for(const id of mitWahl){
  const K=(tourVon(id).material.kauf||{}); if(!K.packen) continue;
  const G=tourVon(id).material.gemischt.stationen, kaufbar=G.filter(g=>(g.kauf||[]).length).map(g=>g.s);
  for(const ort of ['draussen','drinnen']){
    const pack=(m,je)=>{ const t=tourVon(id), p=Object.assign(party(id,m,je),{ort}); Party.materialListen(p,t); const v=Party.variante(p), vb=t.vorbereitung; return {zeilen:vb.gemeinsam.concat(vb.variante[v]||[]).flatMap(g=>g.items), gruppen:vb.gemeinsam.concat(vb.variante[v]||[]), vorher:((vb.liste[v]||vb.liste.a).vorher||[]).map(x=>x.x)}; };
    const alle=pack('kauf'), keine=pack('gemischt', Object.fromEntries(G.map(g=>[g.s-1,'digital']))), eine=kaufbar[kaufbar.length-1], nur=pack('gemischt', Object.fromEntries(G.map(g=>[g.s-1, g.s===eine?'kauf':'digital'])));
    ok(alle.zeilen.every(x=>typeof x==='string' && !/\{stationen\}/.test(x)) && alle.gruppen.every(g=>g.items.length), id+' '+ort+': „Alles kaufen“ packt nur Text-Zeilen, kein Platzhalter bleibt stehen');
    ok(!keine.zeilen.some(x=>/Vorausgeher|\(Station/.test(x)) && !keine.vorher.some(x=>/Vorausgeher/.test(x)) && keine.zeilen.includes('Tablet'), id+' '+ort+': „Gemischt“, alles digital: nichts für Stationen zu packen, kein Vorausgeher, das Tablet bleibt');
    const fremd=nur.zeilen.filter(x=>{ const q=/\(Station (\d+)\)/.exec(x); return q && +q[1]!==eine; });
    ok(nur.zeilen.length<alle.zeilen.length && !fremd.length && !nur.zeilen.some(x=>/\{stationen\}/.test(x)) && (ort!=='draussen' || eine===1 || nur.zeilen.some(x=>new RegExp('die Station '+eine+'( |$)').test(x))), id+' '+ort+': „Gemischt“, nur Station '+eine+' gekauft: Packliste nennt nur diese Station'+(fremd.length?' (bleibt: '+fremd[0]+')':''));
  }
}
// 1c. Dritter Teil: Eine Zeile für mehrere Stationen nennt bei „Gemischt“ nur die gekauften („Zutaten 2 und 4: blau, rot“), bei einer die Einzahl
{
  const reihe=(id,ort,kauf)=>{ const t=tourVon(id), G=t.material.gemischt.stationen, p=Object.assign(party(id,'gemischt', Object.fromEntries(G.map(g=>[g.s-1, kauf.includes(g.s)?'kauf':'digital']))),{ort}); Party.materialListen(p,t); const v=Party.variante(p), vb=t.vorbereitung; return vb.gemeinsam.concat(vb.variante[v]||[]).flatMap(g=>g.items); };
  const alleR=id=>{ const t=tourVon(id), p=party(id,'kauf'); Party.materialListen(p,t); const vb=t.vorbereitung; return vb.gemeinsam.concat(vb.variante[Party.variante(p)]||[]).flatMap(g=>g.items); };
  if(mitWahl.includes('ritter')) for(const ort of ['draussen','drinnen']){
    const zwei=reihe('ritter',ort,[2,4]), eine=reihe('ritter',ort,[3]);
    ok(zwei.includes('Zutaten 2 und 4: blau, rot (Stationen 2 und 4)') && !zwei.some(x=>/2 bis 6/.test(x)), 'Drache '+ort+': Stationen 2 und 4 gekauft, Packliste nennt nur diese Zutaten');
    ok(eine.includes('Zutat 3: lila (Station 3)') && !eine.some(x=>/Zutaten/.test(x)), 'Drache '+ort+': nur Station 3 gekauft, eine Zutat in der Einzahl');
  }
  if(mitWahl.includes('ritter')) ok(alleR('ritter').includes('Zutaten 2 bis 6: blau, lila, rot, grün, orange (Stationen 2 bis 6)'), 'Drache: „Alles kaufen“ nennt die Zutaten wie bisher');
  if(mitWahl.includes('dino')){
    const zwei=reihe('dino','draussen',[2,5]), eine=reihe('dino','draussen',[4]);
    ok(zwei.includes('Farnblätter 2 und 5 (Stationen 2 und 5)') && eine.includes('Farnblatt 4 (Station 4)') && alleR('dino').includes('Farnblätter 2 bis 6 (Stationen 2 bis 6)'), 'Dino: Farnblätter je gekaufter Station, „Alles kaufen“ wie bisher');
  }
  for(const id of mitWahl) for(const ort of ['draussen','drinnen']) ok(!reihe(id,ort,[2]).concat(reihe(id,ort,[3,6])).some(x=>typeof x!=='string' || /\{(nummern|teile|stationen)\}/.test(x)), id+' '+ort+': kein Platzhalter bleibt in der Packliste stehen');
}
// 1d. Einhorn (UNICORN-311): eigene Packliste und eigene Geschenke je Weg, nichts mehr zu basteln, nichts von einer digitalen Station
{
  const alt=/bekleb|anmalen|Karton|Zettel|Krepp/;
  for(const ort of ['draussen','drinnen']) for(const ausdrucke of [true,false]){
    const st=(m,je)=>{ const t=tourVon('einhorn'), p=Object.assign(party('einhorn',m,je),{ort, ausdrucke}); const l=Party.packStand(p,t).liste; const vb=t.vorbereitung; return {l, gaben:t.gaben.map(g=>g.i+':'+g.was), text:JSON.stringify([l, vb.gemeinsam, vb.variante[Party.variante(p)]||vb.variante.a])}; };
    const wo=ort+(ausdrucke?'':' mit Extra'), k=st('kauf'), d=st('digital'), nur3=st('gemischt',{0:'digital',1:'digital',2:'kauf',3:'digital',4:'digital',5:'digital',6:'digital'}), nur7=st('gemischt',{0:'digital',1:'digital',2:'digital',3:'digital',4:'digital',5:'digital',6:'kauf'});
    ok(!alt.test(k.text) && /Graue Box mit Fridolin/.test(k.text) && k.l.gruppen.filter(g=>g.art==='station').length===7 && !/ohne Kauf/.test(k.text), 'Einhorn '+wo+': „Alles kaufen“ packt alle sieben Stationen, nichts Gebasteltes');
    ok(d.gaben.join()==='ende:Urkunde im Spiegel' && !/Haarreif|Kreide|Karton|Seil/.test(d.text), 'Einhorn '+wo+': „Ganz digital“ nennt nur Tablet, Pause und Urkunde');
    ok(nur3.l.gruppen.filter(g=>g.art==='station').map(g=>g.s).join()==='3' && !/Kreide|Haarreif|Fridolin/.test(nur3.text) && nur3.gaben.join()==='ende:Urkunde im Spiegel', 'Einhorn '+wo+': „Gemischt“, nur Station 3 gekauft: nur das Seil, zum Schluss die Urkunde');
    ok(/Bögen der Stationen ohne Kauf/.test(nur7.text) && nur7.gaben.join('|')==='6:Sticker|ende:Schatzkiste', 'Einhorn '+wo+': „Gemischt“, nur Station 7 gekauft: alle Bögen kommen mit, Sticker und Schatzkiste bleiben');
  }
}
ok(mitWahl.length>0, 'Mindestens ein Thema hat die Varianten eingeschaltet: '+mitWahl.join(', '));

// 2. Themen mit Schalter: vollständig, und die Listen folgen der Wahl
for(const id of mitWahl){
  const t=tourVon(id), M=t.material, n=t.stationen.length, alle=new Set(t.utensilien.map((u,i)=>u.id||'u'+i).concat((M.kauf.neu||[]).map(u=>u.id)));
  ok(M.digital && M.kauf && M.gemischt && Array.isArray(M.kauf.utensilien) && Array.isArray(M.digital.haus) && (M.gemischt.stationen||[]).length===n, id+': „digital“, „kauf“ und „gemischt“ sind da, „gemischt“ nennt jede Station');
  okOderHinweis(id, !!(M.digital.liste && M.kauf.liste && Array.isArray(M.kauf.dinge)),
    id+': „digital“ und „kauf“ bringen eigene Packliste und Dinge mit');
  ok(M.kauf.utensilien.every(x=>alle.has(x)) && M.gemischt.stationen.every(g=>(g.kauf||[]).every(x=>M.kauf.utensilien.includes(x))), id+': Jeder Artikel der Wege ist bekannt, „gemischt“ nimmt nur Artikel aus „kauf“');
  const w=Party.materialWege(party(id), t), mitS=!!(M.selbst && M.selbst.dinge && M.selbst.dinge.length);   // „Alles selbst machen“ an zweiter Stelle, sobald das Thema die Daten hat (UNICORN-359)
  ok(ids(w)===(mitS?'digital,selbst,gemischt,kauf':'digital,gemischt,kauf') && w.map(x=>x.name).join('|')===(mitS?'Ganz digital|Alles selbst machen|Gemischt|Alles kaufen':'Ganz digital|Gemischt|Alles kaufen') && w.every(x=>!x.an), id+': '+w.length+' Karten in fester Reihenfolge mit den Namen aus HPM-2 B3 und F3');
  ok(w.every(x=>/^ca\. \d+( bis \d+)? Min\. vorbereiten$/.test(x.zeit) && x.min.length===2), id+': jede Karte nennt die Zeit fürs Vorbereiten ('+w.map(x=>x.zeit.replace('ca. ','')).join(', ')+')');
  ok(w[0].preis==='0 €' && w.every(x=>x.preis && x.kurz) && !/voll digital|Mischung|Komplett-Kauf|\bkauf\b|\becht\b/.test(JSON.stringify(w.map(x=>[x.name,x.kurz,x.preis]))), id+': jede Karte hat Preis und Satz, keine Code-Namen');
  const ohne=party(id), dig=party(id,'digital'), kauf=party(id,'kauf'), jeVoll=Party.materialJeVoll(party(id), t);
  const sch=p=>Party.aufgaben(p,t,null).map(a=>a.id).join(',');
  ok(Party.einkauf(dig,t).length===0 && Party.basteln(dig,t).length===0 && !/bestellen/.test(sch(dig)) && /bestellen/.test(sch(kauf)) && /bestellen/.test(sch(ohne)), id+': „Ganz digital“ hat kein Material, kein Basteln und keinen Schritt „Material besorgen“');
  ok(Party.packStand(dig,t).liste.gruppen.every(g=>g.art!=='station'), id+': „Ganz digital“: Packliste ohne Stationen');
  ok(ids(Party.einkauf(kauf,t))===M.kauf.utensilien.filter(x=>Party.einkauf(kauf,t).some(e=>e.id===x)).join(',') || Party.einkauf(kauf,t).every(e=>M.kauf.utensilien.includes(e.id)), id+': „Alles kaufen“ zeigt nur Artikel des Wegs');
  ok(Party.einkauf(kauf,t).length>0 && Party.basteln(kauf,t).length===0 && !Party.aufgaben(kauf,t,null).some(a=>a.id==='basteln')===!!t.druckkarte, id+': „Alles kaufen“: Material ja, nichts zu basteln, also auch kein Schritt dafür (UNICORN-478)');
  const wo=jeVoll, erste=Object.keys(wo).find(i=>wo[i]==='kauf'), je2=Object.assign({}, wo, {[erste]:'digital'});
  const gem=party(id,'gemischt',wo), gem2=party(id,'gemischt',je2), st=Party.materialStationen(gem,t), st2=Party.materialStationen(gem2,t);
  ok(st.length===n && st.every(s=>s.waehlbar===((M.gemischt.stationen[s.i].kauf||[]).length>0)) && st.filter(s=>!s.waehlbar).every(s=>s.wahl==='digital'), id+': „Gemischt“ zeigt jede Station; ohne Ding zum Kaufen ist sie digital');
  ok(Party.einkauf(gem2,t).length<=Party.einkauf(gem,t).length && st2[erste].wahl==='digital' && !Party.packStand(gem2,t).liste.gruppen.some(g=>g.art==='station' && g.s===(+erste+1)) && Party.basteln(gem2,t).length===0,
    id+': „Gemischt“: Station '+(+erste+1)+' auf „Digital“, ihre Dinge fehlen in der Packliste');
  const hin=Party.materialWechsel(kauf, dig, t), zur=Party.materialWechsel(dig, kauf, t);
  ok(hin.some(x=>/^Fällt weg: /.test(x)) && hin.some(x=>/„Material besorgen“ entfällt/.test(x)) && zur.some(x=>/^Kommt dazu: /.test(x)) && Party.materialWechsel(kauf, kauf, t).length===0, id+': Wechsel nennt, was dazukommt und wegfällt; ohne Änderung kein Hinweis');
  ok(bild(ohne,t)===bild(party(id),tourVon(id)), id+': Nach allem steht ohne Wahl wieder die Grundfassung da (bestehende Partys bleiben, wie sie sind)');
}

// 2b. Partytag folgt dem Material-Weg (UNICORN-314): je Thema, Ort und Weg gegen verbotene Wörter; „Alles kaufen“ und Partys ohne Wahl wie bisher
{
  const VERBOTEN=/Kreide|Tattoo|Vorausgeher|aufbauen|aufbaut|baut ihr|Stationen \d|legt .*bereit|Schatz verteilen/i;
  const tagVon=(id,m,je,mehr)=>{ const t=tourVon(id), p=Object.assign(party(id,m,je),mehr), a=Party.aufgaben(p,t,null).find(x=>x.id==='partytag'); return {text:[a.kurz,a.text].concat(a.teile.map(x=>x.titel+': '+(x.text||''))).join(' | '), ids:a.teile.map(x=>x.id), bau:Party.aufbau(p,t)}; };
  const alle=(id,w)=>Object.fromEntries(tourVon(id).stationen.map((s,i)=>[i, w.includes(i+1)?'kauf':'digital']));
  for(const id of mitWahl) for(const ort of ['draussen','drinnen']) for(const vorausgeher of [true,false]){
    const wo=id+' '+ort+(vorausgeher?'':' ohne Vorausgeher'), mehr={ort,vorausgeher};
    for(const [name,x] of [['„Ganz digital“',tagVon(id,'digital',null,mehr)],['„Gemischt“, alles digital',tagVon(id,'gemischt',alle(id,[]),mehr)]]){
      const q=VERBOTEN.exec(x.text);
      ok(!q && x.bau.frei && !x.bau.vorausgeher && !x.bau.selbst && !x.ids.some(i=>/kreide|vorausgeher|aufbau/.test(i)) && /Alle da\? Dann /.test(x.text) && /Urkunde/.test(x.text), wo+', '+name+': Partytag ohne Aufbau'+(q?' („'+q[0]+'“)':''));
    }
    const k=tagVon(id,'kauf',null,mehr), o=tagVon(id,null,null,mehr);
    // „Alles kaufen“: derselbe Ablauf, aber nur die Stationen, die laut Packliste der Vorausgeher aufbaut (UNICORN-321)
    const tk=tourVon(id), pk=Object.assign(party(id,'kauf'),mehr); Party.materialListen(pk,tk);
    const vor=Party.vorbereitungsListe(tk,Party.variante(pk),8).gruppen.filter(g=>g.art==='station' && g.wer==='Vorausgeher' && g.s>1).map(g=>g.s);
    const soll=vor.join()==='2,3,4,5,6,7' ? '2 bis 7' : vor.slice(0,-1).join(', ')+' und '+vor[vor.length-1], glatt=s=>s.replace(/\d+ von \d+/,'').replace(/die Stationen [\d, undbis]+ aufbauen/g,'X aufbauen').replace(/baut die Stationen [\d, undbis]+ auf\./g,'baut X auf.').replace(' Die Schatzkiste bleibt bei euch.','');   // drinnen nennt auch der Satz zum Vorausgeher die Stationen (UNICORN-567)
    ok(glatt(k.text)===glatt(o.text) && k.ids.join()===o.ids.join() && k.bau.text==='die Stationen '+soll, wo+': „Alles kaufen“ nennt nur '+k.bau.text+', sonst wie eine Party ohne Wahl');
    ok(vorausgeher ? /Vorausgeher startet: Mit der Tasche vorgehen und die Stationen 2 bis 7 aufbauen/.test(o.text) : ort==='drinnen' || /Stationen aufbauen: Einmal die Strecke ablaufen und mit der Tasche die Stationen 2 bis 7 aufbauen, etwa \d+ Minuten\. Die Schatzkiste/.test(o.text), wo+': Party ohne Wahl wie bisher');
    const fuenf=tagVon(id,'gemischt',alle(id,[5]),mehr);
    ok(!/Kreide|Tattoo|2 bis 7|Schatz verteilen|die Station 5/.test(fuenf.text) && (vorausgeher || ort==='draussen' ? /Station 5 aufbauen/.test(fuenf.text) : !/aufbauen/.test(fuenf.text)), wo+': „Gemischt“, nur Station 5 gekauft: nur sie wird aufgebaut');
  }
  const e=(w,mehr)=>tagVon('einhorn','gemischt',alle('einhorn',w),mehr);
  ok(/Tattoos verteilen/.test(e([1]).text) && !/Kreide|Vorausgeher/.test(e([1]).text), 'Einhorn, nur Station 1 gekauft: Tattoos ja, Kreidespur und Vorausgeher nein');
  ok(/Kreidespur malen/.test(e([2]).text) && !/Tattoo/.test(e([2]).text) && /Station 2 aufbauen/.test(e([2]).text), 'Einhorn, nur Station 2 gekauft: Kreidespur ja, Tattoos nein');
  ok(!/Vorausgeher|aufbauen/.test(e([3]).text), 'Einhorn, nur Station 3 gekauft, draußen: Das Seil trägt die Gruppe, kein Vorausgeher');
  ok(/die Stationen 4 und 7 aufbauen/.test(e([4,7]).text) && /Schatz finden die Kinder an der letzten Station\. Zu Hause bekommt jedes Kind/.test(e([4,7]).text), 'Einhorn, Stationen 4 und 7 gekauft: beide genannt, Schatz an der letzten Station');
  const st3=tourVon('einhorn').stationen[2], p3=party('einhorn','gemischt',alle('einhorn',[3]));
  ok(Party.vorOrt(p3, st3, null, tourVon('einhorn'))===st3.vorOrt && Party.vorOrt(party('einhorn'), st3, null, tourVon('einhorn'))===st3.vorOrtEiner, 'Einhorn an der Straße: gewartet wird nur, wenn wirklich ein Vorausgeher unterwegs ist');
}

// 3. Preise: eine Quelle. Die Summe der gekauften Stationen ist der Preis der Karte (am Einhorn mit Preisen)
{
  const t=tourVon('einhorn');
  const p=party('einhorn','gemischt'); p.materialJe=Party.materialJeVoll(p,t);
  const W=(l,id)=>l.find(x=>x.id===id);
  const w0=Party.materialWege(p,t), w=[W(w0,'digital'),W(w0,'gemischt'),W(w0,'kauf')], st=Party.materialStationen(p,t), summe=st.filter(s=>s.wahl==='kauf').reduce((a,s)=>a+s.plus,0);
  ok(Math.abs(summe-w[1].summe)<0.01 && w[1].summe>0 && w[1].an, 'Preis der Karte „Gemischt“ ist die Summe der gekauften Stationen ('+Math.round(w[1].summe)+' €)');
  // UNICORN-293: Steht jede Station auf „Kaufen“, zeigt „Gemischt“ die Spanne statt desselben Preises wie „Alles kaufen“
  ok(w[1].preis==='0 bis '+Math.round(w[2].summe)+' €' && w[1].preis!==w[2].preis && /^bis rund \d+ €$/.test(w[2].preis), 'Alle Stationen auf „Kaufen“: „Gemischt“ zeigt die Spanne ('+w[1].preis+'), „Alles kaufen“ die Obergrenze wie auf der Landingpage ('+w[2].preis+', UNICORN-544)');
  { // Fehlt bei einem Artikel der Preis, ist die Summe keine Obergrenze: dann bleibt „ab“
    const t2=tourVon('einhorn'), weg=JSON.parse(JSON.stringify(t2.utensilien)), kid=t2.material.kauf.utensilien.find(i=>weg.some(u=>u.id===i && u.asin)); weg.forEach(u=>{ if(u.id===kid) u.preis=null; }); t2.utensilien=weg;
    const q=W(Party.materialWege(party('einhorn','kauf'),t2),'kauf'); ok(q.ohnePreis===1 && /^ab \d+ €$/.test(q.preis), 'Ein Artikel ohne Preis: „'+q.preis+'“ statt einer Obergrenze, die nicht stimmt'); }
  const ek=Party.einkauf(p,t), eigen=ek.filter(x=>!x.zuHause).reduce((a,x)=>a+(x.summe!=null?x.summe:x.schaetz||0),0);
  ok(Math.abs(eigen-w[1].summe)<0.01, 'Preis der Karte kommt aus derselben Rechnung wie die Material-Liste');
  p.materialJe[2]='digital'; const w20=Party.materialWege(p,t), w2=[W(w20,'digital'),W(w20,'gemischt'),W(w20,'kauf')];
  ok(w2[1].summe<w[1].summe && w2[2].summe===w[2].summe && w2[0].summe===0 && /^bis rund \d+ €$/.test(w2[1].preis) && w2[1].preis!==w2[2].preis, 'Eine Station auf „Digital“ senkt nur den Preis von „Gemischt“, die Karte zeigt wieder den genauen Preis ('+w2[1].preis+')');
  for(const id of mitWahl){ const tt=tourVon(id), pp=party(id,'gemischt'), ww0=Party.materialWege(pp,tt), ww=[W(ww0,'digital'),W(ww0,'gemischt'),W(ww0,'kauf')];
    ok(ww[1].preis!==ww[2].preis || ww[2].summe===0, id+': „Gemischt“ ('+ww[1].preis+') zeigt einen anderen Preis als „Alles kaufen“ ('+ww[2].preis+')'); }
  ok(Party.einkauf(party('einhorn','digital'),t).length===0 && Party.basteln(party('einhorn','kauf'),t).length===0, 'Einhorn-Entwurf: „Ganz digital“ ohne Material, „Alles kaufen“ ohne Basteln');
}

// 4. Im Browser, Handy-Größe: wählen, wechseln, je Station
(async()=>{
  const thema=mitWahl.find(id=>tourVon(id).material.kauf.liste) || mitWahl[0]; if(!thema){ process.exit(fehler?1:0); }
  const br=await chromium.launch();
  const c=await br.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(x=>{ if(!sessionStorage.getItem('gesetzt')){ localStorage.clear(); localStorage.setItem('sj.party.'+x.thema, JSON.stringify(x.p)); sessionStorage.setItem('gesetzt','1'); } }, {thema, p:party(thema)});
  const p=await c.newPage(); const fehlerSeite=[]; p.on('pageerror', e=>fehlerSeite.push(String(e)));
  const auf=async()=>{ await p.goto(B+'party.html?thema='+thema+'&probe=1#so-spielt-ihr'); await p.waitForSelector('.mweg [data-material]', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(300); };
  const gesp=()=>p.evaluate(t=>JSON.parse(localStorage.getItem('sj.party.'+t)), thema);
  await auf();
  const karten=await p.$$eval('.mweg [data-material]', l=>l.map(b=>({id:b.dataset.material, name:b.querySelector('b').textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height, preis:b.querySelector('.betrag').textContent})));
  const sollNamen=Party.materialWege(party(thema), Party.papierMerken(tourVon(thema), katalog.find(k=>k.id===thema))).map(x=>x.name).join('|');
  ok(karten.map(k=>k.name).sort().join('|')===sollNamen.split('|').sort().join('|') && /^Ganz digital\|(Alles selbst machen\|)?Gemischt\|Alles kaufen/.test(sollNamen) && karten.every(k=>k.h>=44 && k.preis), 'Party: Karten '+sollNamen+' mit Preis, mindestens 44 px hoch');
  ok(await p.$$eval('.mweg [data-material]', l=>l.every(b=>/Min\. vorbereiten/.test((b.querySelector('.zeit')||{}).textContent||''))), 'Party: jede Karte nennt die Zeit fürs Vorbereiten (UNICORN-359)');
  ok(karten.every(k=>k.an==='false') && /Noch nicht gewählt/.test(await p.innerText('.mweg-satz')), 'Bestehende Party ohne Wahl: nichts vorgewählt, die Tour läuft wie bisher');
  await p.click('[data-material="digital"]'); await p.waitForTimeout(250);
  let g=await gesp();
  ok(g.material==='digital' && await p.getAttribute('[data-material="digital"]','aria-pressed')==='true' && /Fällt weg|entfällt/.test(await p.innerText('#material-wechsel')), '„Ganz digital“ gewählt: gespeichert, Hinweis zeigt, was wegfällt');
  await p.click('#zum-ueberblick'); await p.waitForTimeout(400);
  let t=await p.evaluate(()=>document.body.innerText);
  ok(!/Material besorgen/.test(t), '„Ganz digital“: kein Schritt „Material besorgen“ im Überblick');
  await auf();
  await p.click('[data-material="gemischt"]'); await p.waitForTimeout(250);
  const zeilen=await p.$$eval('.mweg-st li', l=>l.map(li=>({t:li.innerText, knoepfe:[...li.querySelectorAll('button')].map(b=>({w:b.textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height}))})));
  const nSt=tourVon(thema).stationen.length;
  ok(zeilen.length===nSt && zeilen.filter(z=>z.knoepfe.length).every(z=>/^Kaufen.*\|(Selbst machen.*\|)?Digital/.test(z.knoepfe.map(k=>k.w).join('|')) && z.knoepfe.every(k=>k.h>=44) && z.knoepfe[0].an==='true'), '„Gemischt“: je Station „Kaufen“, „Selbst machen“ (wo es das gibt) oder „Digital“, mit Preis oder Minuten, „Kaufen“ vorgewählt, Knöpfe mindestens 44 px');
  if(tourVon(thema).material.selbst) ok(zeilen.filter(z=>z.knoepfe.length).every(z=>z.knoepfe.length===3 && z.knoepfe.every(k=>/€|Min\.|schon dabei|von zu Hause/.test(k.w))), '„Gemischt“ mit „Alles selbst machen“: jede Station mit einem Ding hat drei Möglichkeiten, jede mit Preis oder Minuten (UNICORN-359)');
  const knopf=await p.$('.mweg-st [data-wahl="digital"]'), nr=await knopf.getAttribute('data-mstation');
  await knopf.click(); await p.waitForTimeout(250); g=await gesp();
  ok(g.material==='gemischt' && g.materialJe[nr]==='digital' && await p.getAttribute('.mweg-st [data-mstation="'+nr+'"][data-wahl="digital"]','aria-pressed')==='true', 'Station '+(+nr+1)+' auf „Digital“: gespeichert und markiert');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390), 'Handy 390 px: nichts ragt seitlich heraus');
  t=await p.evaluate(()=>document.querySelector('#so-spielt-ihr').innerText);
  ok(!/voll digital|Mischung|Komplett-Kauf|Preis undefined|NaN/.test(t), 'Keine Code-Namen und keine kaputten Preise auf dem Bildschirm');
  if(process.env.BILD) await p.screenshot({path:process.env.BILD, fullPage:true});
  await p.click('[data-material="kauf"]'); await p.waitForTimeout(250);
  await p.click('#zum-ueberblick'); await p.waitForTimeout(400);
  await p.goto(B+'party.html?thema='+thema+'&probe=1#einkauf'); await p.waitForTimeout(700);
  t=await p.evaluate(()=>document.body.innerText);
  ok(/Material-Weg: Alles kaufen/.test(t) && !/Nur Nötiges/.test(t) && !/Nichts kaufen/.test(t), '„Material besorgen“: nennt den Material-Weg, die alten drei Wege sind darin aufgegangen');
  if(process.env.BILD) await p.screenshot({path:process.env.BILD.replace('.png','-material.png'), fullPage:true});
  ok(!fehlerSeite.length, 'Kein Fehler auf der Seite'+(fehlerSeite.length?': '+fehlerSeite[0]:''));
  await c.close();

  // Neue Party: „Mit Tablet“ ist vorgewählt und startet mit „Gemischt“ (HPM-2 F3, UNICORN-506)
  const c2=await br.newContext({viewport:{width:390,height:844}});
  await c2.addInitScript(t=>{ if(!sessionStorage.getItem('gesetzt')){ localStorage.clear(); sessionStorage.setItem('gesetzt','1');
    localStorage.setItem('sj.plan.'+t, JSON.stringify({format:1,thema:t,variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]})); } }, thema);   // mit Route und ohne Party beginnt der Assistent
  const q=await c2.newPage();
  await q.goto(B+'party.html?thema='+thema+'&probe=1'); await q.waitForTimeout(700);
  let da=false;
  await q.waitForSelector('#z-material'); const mz=await q.innerText('#z-material summary');
  ok(/Material\s+Gemischt · /.test(mz) && await q.locator('#z-material[open]').count()===0, 'Party anlegen: Zeile „Material“ nennt den Weg mit Preis ('+mz.replace(/\s+/g,' ')+')');
  await q.click('#z-material summary'); da=!!(await q.$('.mweg [data-material]'));
  ok(da && await q.getAttribute('[data-material="gemischt"]','aria-pressed')==='true', 'Neue Party mit Tablet: Die Auswahl steht beim Anlegen, „Gemischt“ ist vorgewählt');
  if(da && process.env.BILD) await q.screenshot({path:process.env.BILD.replace('.png','-assistent.png'), fullPage:true});
  if(da){ await q.click('[data-material="kauf"]'); await q.waitForTimeout(250); ok(await q.getAttribute('[data-material="kauf"]','aria-pressed')==='true', 'Party anlegen: Wahl lässt sich ändern'); ok(/Alles kaufen · /.test(await q.innerText('#z-material summary')), 'Die Zeile nennt die neue Wahl'); }
  await c2.close();

  // UNICORN-446: Der Planer fragt nicht nach dem Material, die Auswahl steht nur noch beim Anlegen der Party. Vier Dinge gelten weiter:
  // dieselben Karten in jedem Abenteuer, zwei verschiedene Preise, „Dazu braucht ihr“ folgt dem Weg, alte Routen bringen ihre Wahl mit.
  const c3=await br.newContext({viewport:{width:390,height:844}});
  const r=await c3.newPage(); const fehlerPlaner=[]; r.on('pageerror', e=>fehlerPlaner.push(String(e)));
  await r.goto(B+'planer.html?thema='+thema+'&probe=1'); await r.waitForSelector('#variante [data-spielart]', {timeout:8000}).catch(()=>{}); await r.waitForTimeout(300);
  ok(!(await r.$('[data-material]')) && !/Material-Weg/.test(await r.innerText('#eingabe')), 'Planer: keine Frage nach dem Material');
  await r.click('#variante [data-spielart="drinnen"]'); await r.waitForSelector('#z-material');   // geht gleich zur Party (UNICORN-447)
  await r.click('#z-material summary');
  const pk=await r.$$eval('#z-material [data-material]', l=>l.map(b=>({name:b.querySelector('b').textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height, preis:b.querySelector('.betrag').textContent})));
  const pg=pk.find(k=>k.name==='Gemischt'), pka=pk.find(k=>k.name==='Alles kaufen');
  ok(pk.map(k=>k.name).sort().join('|')===sollNamen.split('|').sort().join('|') && pg.an==='true' && pk.find(k=>k.name==='Ganz digital').preis==='0 €' && pk.every(k=>k.h>=44 && k.preis), 'Party anlegen: dieselben Karten mit Preis, „Gemischt“ vorgewählt, „Ganz digital“ kostet „0 €“');
  ok(/Preise für \d+ Kinder/.test(await r.innerText('#z-material')) && await r.evaluate(()=>document.documentElement.scrollWidth<=390), 'Party anlegen: Satz zur Kinderzahl, nichts ragt seitlich heraus');
  // UNICORN-293: „Gemischt“ zeigt nicht denselben Preis wie „Alles kaufen“, und „Dazu braucht ihr“ folgt dem Material-Weg
  ok(pg.preis!==pka.preis && /^\d+ bis \d+ €$|^bis rund \d+ €$/.test(pg.preis), 'Party anlegen: „Gemischt“ ('+pg.preis+') zeigt einen anderen Preis als „Alles kaufen“ ('+pka.preis+')');
  const vt=tourVon(thema).varianten, brauchtText=()=>r.$$eval('#z-spielart [data-spielart] small', l=>l.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok((await brauchtText()).join('|')==='Dazu braucht ihr: '+vt.a.braucht+'|Dazu braucht ihr: '+vt.c.braucht, 'Party anlegen, „Gemischt“: „Dazu braucht ihr“ nennt die Dinge der Spielart');
  await r.click('#z-material [data-material="digital"]'); await r.waitForTimeout(200);
  ok((await brauchtText()).join('|')==='Dazu braucht ihr: das Tablet|Dazu braucht ihr: das Tablet' && await r.getAttribute('#z-spielart [data-spielart="drinnen"]','aria-pressed')==='true', 'Party anlegen, „Ganz digital“: „Dazu braucht ihr“ nennt nur das Tablet, die Spielart bleibt gewählt');
  ok(await r.evaluate(()=>document.documentElement.scrollWidth<=390), 'Party anlegen, „Ganz digital“: nichts ragt seitlich heraus');
  await r.evaluate(t=>{ sessionStorage.clear(); const x=JSON.parse(localStorage.getItem('sj.plan.'+t)); x.material='kauf'; localStorage.setItem('sj.plan.'+t, JSON.stringify(x)); }, thema);
  await r.goto(B+'party.html?thema='+thema+'&probe=1'); await r.waitForSelector('#z-material');
  ok(/Alles kaufen/.test(await r.innerText('#z-material summary')) && await r.getAttribute('.mweg [data-material="kauf"]','aria-pressed')==='true', 'Route von vorher mit Material-Weg: Die Party übernimmt ihn');
  // Einhorn (öffentlich, UNICORN-311): alle Karten, ohne „vorschau=material“
  await r.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'c',stationen:[],strecke:0})); });
  await r.goto(B+'party.html?thema=einhorn'); await r.waitForSelector('[data-womit]'); ok(await r.getAttribute('[data-womit="tablet"]','aria-pressed')==='true' && !!(await r.$('#z-material')), 'Einhorn, neue Party: „Mit Tablet“ ist vorgewählt (UNICORN-506)');
  await r.click('#z-material summary');
  ok((await r.$$eval('#z-material [data-material]', l=>l.map(b=>b.dataset.material).join(',')))==='digital,selbst,gemischt,kauf' && await r.locator('.womit [data-womit="papier"]').count()===1 && await r.getAttribute('#z-material [data-material="gemischt"]','aria-pressed')==='true', 'Einhorn: vier Karten mit Tablet, „Auf Papier“ unter „Wer erzählt?“ (UNICORN-359, UNICORN-532), „Gemischt“ ist vorgewählt');
  await r.click('#z-material [data-material="digital"]'); await r.waitForTimeout(250);
  ok(/Ganz digital · 0 €/.test(await r.innerText('#z-material summary')) && !(await r.textContent('#z-spielart [data-spielart="drinnen"] small')).includes(tourVon('einhorn').varianten.c.braucht), 'Einhorn: „Ganz digital“ für 0 €, „Dazu braucht ihr“ folgt der Wahl');
  // UNICORN-314: Assistent, Party und Startklar folgen dem Weg. UNICORN-315: Abenteuer-Seite nennt dieselben Preise wie der Planer.
  const VERB=/Kreide|Tattoo|Vorausgeher|geht voraus|aufbau|aufgebaut|baut ihr|alles liegt|alles bereit/i, jeAlle=Object.fromEntries([0,1,2,3,4,5,6].map(i=>[i,'kauf']));
  const treffer=t=>{ const q=VERB.exec(t); return q?' („'+q[0]+'“)':''; };
  const setze=async(schluessel,wert,wo)=>r.evaluate(([k,v,w])=>{ localStorage.clear(); sessionStorage.clear(); window[w].setItem(k, JSON.stringify(v)); }, [schluessel,wert,wo]);
  const oeffne=async(adresse,warte)=>{ await r.goto('about:blank'); await r.goto(B+adresse); await r.waitForSelector(warte,{timeout:8000, state:warte==='.aufwand'?'attached':'visible'}); await r.waitForTimeout(300); return r.evaluate(()=>(document.querySelector('#seite')||document.querySelector('main')||document.body).innerText); };
  for(const [m,preis] of [['digital','0 €'],['gemischt',null],['kauf',null]]) for(const ort of ['draussen','drinnen']){
    const e=Object.assign(party('einhorn',m,m==='gemischt'?jeAlle:null),{ort}), soll=preis||Party.materialWege(e,tourVon('einhorn')).find(w=>w.an).preis, name=Party.materialName(m), wo='Assistent „'+name+'“ '+ort;
    await r.goto(B+'index.html'); await setze('sj.entwurf.einhorn',{e},'sessionStorage');
    const t=await oeffne('party.html?thema=einhorn&neu=1','.aufwand'), k=await r.textContent('.aufwand');
    ok(k.includes(name+' · '+soll) && !/drei Wege|0,00|0 bis 0 Min|Alles bestellen/.test(k), wo+': „Aufwand“ nennt den Weg mit Preis ('+soll+')');
    if(m==='digital'){
      const v=await r.evaluate(()=>{ document.querySelectorAll('.vorein').forEach(d=>{ d.open=true; }); return document.getElementById('seite').innerText; });
      ok(!VERB.test(t) && !VERB.test(v) && !(await r.$('#vorausgeher')), wo+': kein Aufbau und keine Frage nach dem Vorausgeher'+treffer(v));
    }
  }
  // UNICORN-321: Die Aufbau-Liste nennt je Station dasselbe wie die Packliste der Party
  for(const id of mitWahl.filter(oeffentlich)) for(const ort of ['draussen','drinnen']) for(const [weg,m,je] of [['Alles kaufen','kauf'],['Gemischt','gemischt',jeAlle],['Gemischt, Station 2 und 7 digital','gemischt',Object.assign({},jeAlle,{1:'digital',6:'digital'})],['Ganz digital','digital']]) for(const selbst of [true,false]){
    const pa=Object.assign(party(id,m,je),{ort,vorausgeher:!selbst}), tt=tourVon(id), wo=id+' '+ort+', „'+weg+'“'+(selbst?', selbst aufbauen':', Vorausgeher')+': ';
    Party.materialListen(pa,tt);
    // Unter dem Ding steht, wohin es kommt (Feld „wo“, UNICORN-561). Was in der Tasche bleibt (im Text der Zeile oder im Feld „wo“), steht unter „Nicht hinlegen“.
    const soll={}, zeilen={}; Party.vorbereitungsListe(tt,Party.variante(pa),pa.kinder).gruppen.filter(g=>g.art==='station' && g.wer==='Vorausgeher').forEach(g=>{ const bleibt=[]; soll[g.s]=[]; zeilen[g.s]=g.items.map(x=>x.x);
      g.items.forEach(x=>{ const mt=/^(.*?),? bleibt (?:in der Tasche|bei dir)/.exec(x.x); if(mt) bleibt.push(mt[1]); else if(/^Bleib(?:t|en) in der Tasche/.test(x.wo||'')) bleibt.push(x.x); else soll[g.s].push(x.x+(x.wo||'')); });
      if(bleibt.length) soll[g.s].push('Nicht hinlegen: '+bleibt.join(' und ')); });
    await r.goto(B+'index.html'); await setze('sj.party.'+id,pa,'localStorage');
    await oeffne('vorausgeher.html?thema='+id+(selbst?'&modus=selbst':''),'.hinlegen');
    const ist={}, leer=[];
    for(let nr=2;nr<=tt.stationen.length;nr++){
      const x=await r.evaluate(()=>({da:[...document.querySelectorAll('.hinlegen label span')].map(s=>s.textContent), t:document.querySelector('.hinlegen').innerText}));
      const nicht=/Nicht hinlegen: (.*?)\. Bleibt/.exec(x.t); ist[nr]=x.da.concat(nicht?['Nicht hinlegen: '+nicht[1]]:[]);
      if(!x.da.length) leer.push(/Nichts aufbauen, nur vorbeigehen\./.test(x.t));
      await r.click('[data-weiter]');
    }
    const s=JSON.stringify, falsch=Object.keys(ist).filter(nr=>s(ist[nr].slice().sort())!==s((soll[nr]||[]).slice().sort()));
    ok(!falsch.length && leer.every(Boolean), wo+'Aufbau-Liste wie Packliste'+(falsch.length?' (Station '+falsch[0]+': '+s(ist[falsch[0]])+' statt '+s(soll[falsch[0]]||[])+')':''));
    const ende=await r.innerText('.danach');
    ok(/Fridolin/.test(ende)===/Fridolin/.test(s(zeilen)) && /Schatzkiste stellst/.test(ende)===/bleibt in der Tasche/.test(s(zeilen[7]||[])), wo+'Der Schluss nennt nur, was es gibt');
  }
  // „Basteln und drucken“: mit Material-Weg keine Vorlage zum Schneiden, Urkunden und Einladung bleiben (UNICORN-321)
  for(const m of [undefined,'digital','gemischt','kauf']){
    // Mit Material-Weg gibt es bei Piraten nichts zu basteln, die Seite landet bei „Eure Karten“ (UNICORN-478); dort steht die Druckliste, sobald die Route da ist
    await r.goto(B+'index.html'); await setze('sj.party.piraten',party('piraten',m),'localStorage');
    await r.evaluate(p=>localStorage.setItem('sj.plan.piraten', JSON.stringify(p)), {format:1, thema:'piraten', variante:'a', kinder:6, strecke:800, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.0006, lng:9.95}))});
    const t=await oeffne('party.html?thema=piraten#s-basteln','.schritt-ansicht');
    ok(/Urkunden/.test(t) && /Einladung/.test(t) && /Schatzkarte in 7 Fetzen|Zeichen-Schilder|Krabbe zum Ausschneiden/.test(t)===!m, 'Piraten, Basteln '+(m?'„'+Party.materialName(m)+'“: keine Vorlagen zum Schneiden':'ohne Wahl: Vorlagen wie bisher'));
  }
  for(const ort of ['draussen','drinnen']) for(const vorausgeher of [true,false]){
    const p=Object.assign(party('einhorn','digital'),{ort,vorausgeher}), wo='„Ganz digital“ '+ort+(vorausgeher?'':' ohne Vorausgeher');
    await r.goto(B+'index.html'); await setze('sj.party.einhorn',p,'localStorage');
    const t=await oeffne('party.html?thema=einhorn#s-partytag','.schritt-ansicht');
    ok(!VERB.test(t) && /Alle da\? Dann den Zauberspiegel/.test(t) && !(await r.$('#vg-link')), wo+': Schritt „Partytag“ ohne Aufbau'+treffer(t));
    await oeffne('bereit.html?thema=einhorn','#heute .termin'); const s=await r.innerText('#heute');
    ok(!VERB.test(s) && /Alle da\? Dann den Zauberspiegel/.test(s), wo+': Startklar ohne Aufbau'+treffer(s));
  }
  const weltweit=id=>oeffentlich(id) && mitWahl.includes(id);
  for(const id of mitWahl.filter(weltweit)){
    await r.goto(B+'index.html'); await r.evaluate(()=>localStorage.clear());
    let t=await oeffne('index.html#/abenteuer/'+id,'#material .ding');
    const wege8=ort=>Party.materialWege({thema:id,kinder:8,ort,einkauf:{},erledigt:{}},Party.papierMerken(tourVon(id),katalog.find(t=>t.id===id))), drin=wege8('drinnen'),
      soll=wege8('draussen').map(w=>{ const x=Math.max(w.summe, (drin.find(y=>y.id===w.id)||{}).summe||0), g='bis rund '+Math.ceil(x/10)*10+' €'; return {name:w.name, preis:!x ? '0 €' : w.id==='gemischt' ? '0 '+g : g}; }), lies3=()=>r.$$eval('#material [data-weg]',l=>l.map(x=>x.querySelector('b').textContent+'='+x.querySelector('.weg-preis').textContent).join('|'));
    ok((await lies3()).split('|').sort().join('|')===soll.map(w=>w.name+'='+w.preis).sort().join('|') && /Den Weg wählt ihr beim Planen/.test(t) && !/Warenkorb|90 Min\. Vorbereitung/.test(t) && !(await r.$('a[rel~="sponsored"]')), id+': Abenteuer-Seite ohne Party nennt die Wege mit der groben Spanne für 8 Kinder (HPM-2 F6, UNICORN-529), kein Warenkorb');
    ok(await r.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), id+': Abenteuer-Seite: nichts ragt seitlich heraus');
    if(process.env.BILD){ await (await r.$('#material')).scrollIntoViewIfNeeded(); await r.screenshot({path:process.env.BILD.replace('.png','-abenteuer.png')}); }
    const mit=async(m,je)=>{ await setze('sj.party.'+id,Object.assign(party(id,m,je),{kinder:10}),'localStorage'); return oeffne('index.html#/abenteuer/'+id,'#info'); };
    t=await mit('digital');
    ok(/Ihr braucht nur das Tablet\./.test(t) && !/[1-9]\d*(,\d\d)? €/.test(t) && !/Warenkorb|Haarreif mit Horn/.test(t), id+': Abenteuer-Seite mit „Ganz digital“: kein Betrag über 0 €, kein Warenkorb, keine gekauften Geschenke');
    t=await mit('kauf');
    const k10=Party.materialWege(Object.assign(party(id,'kauf'),{kinder:10}),tourVon(id)).find(x=>x.id==='kauf').preis;
    ok(await lies3()==='Alles kaufen='+k10 && /party\.html\?thema=.*#s-bestellen/.test(await r.getAttribute('#material a','href')) && !/Warenkorb/.test(t), id+': Abenteuer-Seite mit „Alles kaufen“ für 10 Kinder: '+k10+' und Link „Material besorgen“');
    // UNICORN-342: „Material besorgen“ nennt bei „Alles kaufen“ dieselbe Summe wie die Abenteuer-Seite, auch mit Artikeln, die man selbst sucht
    t=await oeffne('party.html?thema='+id+'#s-bestellen','#seite .schritt-ansicht');
    const ek10=Party.einkauf(Object.assign(party(id,'kauf'),{kinder:10}),tourVon(id)), selbst=ek10.filter(x=>x.schaetz!=null);
    const zus=(await r.$('.selbst-suchen')) ? await r.innerText('.selbst-suchen') : '', korb=(await r.$('.summe-box .betrag')) ? await r.innerText('.summe-box .betrag') : '';
    const gesamt=/Zusammen ca\. (\d+) €/.test(zus) ? +RegExp.$1 : Math.round(parseFloat(korb.replace(',','.'))||0);
    ok('bis rund '+gesamt+' €'===k10 && selbst.every(x=>zus.includes(x.name)), id+': „Material besorgen“ für 10 Kinder zusammen '+gesamt+' € wie die Abenteuer-Seite ('+k10+')'+(selbst.length?', selbst suchen: '+selbst.map(x=>x.name).join(', '):''));
    if(selbst.length){
      await r.click('[data-zum-ding="'+selbst[0].id+'"]'); await r.waitForTimeout(200);
      ok(await r.evaluate(i=>document.activeElement && document.activeElement.id==='ding-'+i, selbst[0].id), id+': Tipp auf „'+selbst[0].name+'“ springt zum Artikel in der Liste');
      await r.click('#ding-'+selbst[0].id+' [data-kauf]:not([data-wie])'); await r.waitForTimeout(300);
      const nach=(await r.$('.selbst-suchen')) ? await r.innerText('.selbst-suchen') : '';
      ok(!nach.includes(selbst[0].name), id+': nach „Hab ich schon“ verschwindet „'+selbst[0].name+'“ oben');
    }
    t=await mit();
    ok(!(await r.$('#material')) && /Ausrüstung/.test(t) && (id!=='einhorn' || /Alles für 10 Kinder/.test(t)) && /90 Min\. Vorbereitung/.test(t), id+': Abenteuer-Seite mit einer Party ohne Wahl: wie bisher');
  }
  ok(!fehlerPlaner.length, 'Planer: kein Fehler auf der Seite'+(fehlerPlaner.length?': '+fehlerPlaner[0]:''));
  await c3.close(); await br.close();
  console.log(fehler?fehler+' FEHLER':'Alles ok'); process.exit(fehler?1:0);
})();
