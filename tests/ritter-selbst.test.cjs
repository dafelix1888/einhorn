// „Alles selbst machen“ beim Ritter (UNICORN-360, HPM-2 F1, F2, F6, HPM-17), gleiche Form wie beim Einhorn (UNICORN-368, tests/einhorn-selbst.test.cjs).
// Ohne Browser: Jede Station mit einem Kauf-Ding hat eine Fassung zum Selbermachen, jedes gekaufte Ding ist ersetzt,
// kein Text dieser Fassung nennt einen Kauf-Artikel, jede Vorlage gibt es als Blatt, Kosten und Minuten je Weg an einer Stelle.
// Wählbar ist der Weg von selbst, sobald die Daten da sind (UNICORN-359).
const fs=require('fs'), path=require('path');
const APP=path.join(__dirname,'..','app');
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8'), json=n=>JSON.parse(lies(n));
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

const tour=json('themen/ritter/tour.json'), papier=json('themen/ritter/papier.json');
const M=tour.material, S=M.selbst;
const ARTEN=['druck','basteln','haus'];

// ---------- Form der Daten ----------
ok(!!S && Array.isArray(S.dinge) && S.dinge.length>0, 'tour.json hat material.selbst.dinge');
ok(S.fassung==='kauf', 'Texte, Aufgaben und Sprecher kommen aus „Alles kaufen“ (fassung: kauf, F2)');
const ids=new Set(), kaputt=[];
S.dinge.forEach(d=>{
  if(!d.id || ids.has(d.id)) kaputt.push((d.id||'?')+': id fehlt oder doppelt'); ids.add(d.id);
  if(!ARTEN.includes(d.art)) kaputt.push(d.id+': art');
  if(!d.x || !d.satz || !d.wofuer) kaputt.push(d.id+': x, satz oder wofuer fehlt');
  if(typeof d.min!=='number' || d.min<0 || (d.minJeKind!=null && (typeof d.minJeKind!=='number' || d.minJeKind<0))) kaputt.push(d.id+': Minuten');
  if(!Array.isArray(d.statt) || !d.statt.length) kaputt.push(d.id+': statt');
  if(!Array.isArray(d.s) || !d.s.every(n=>n>=1 && n<=tour.stationen.length)) kaputt.push(d.id+': Stationen');
  if(d.art==='druck' && !d.vorlage) kaputt.push(d.id+': Druckvorlage ohne vorlage');
  if(d.preis!=null || d.link || d.asin || d.suche) kaputt.push(d.id+': hat Preis oder Link');
  if(/\s[,.]|[^.!?]$/.test(d.satz)) kaputt.push(d.id+': satz endet nicht mit Punkt');
});
ok(!kaputt.length, 'Jedes Ding hat id, art (Druckvorlage, Bastel-Schritt, von zu Hause), x, satz, Minuten, statt, Stationen, keinen Preis'+(kaputt.length?' – '+kaputt.join('; '):''));

// ---------- Jedes gekaufte Ding hat eine Fassung zum Selbermachen ----------
const ersetzt={};
S.dinge.forEach(d=>d.statt.forEach(u=>(ersetzt[u]=ersetzt[u]||[]).push(d)));
const kaufArtikel=M.kauf.utensilien;
const fehlt=kaufArtikel.filter(u=>!ersetzt[u]);
ok(!fehlt.length, 'Jeder Artikel von „Alles kaufen“ ('+kaufArtikel.length+') hat eine Fassung zum Selbermachen'+(fehlt.length?' – fehlt: '+fehlt.join(', '):''));
const fremd=Object.keys(ersetzt).filter(u=>!kaufArtikel.includes(u));
ok(!fremd.length, '„statt“ nennt nur Artikel von „Alles kaufen“'+(fremd.length?' – '+fremd.join(', '):''));
const loch=[];
M.gemischt.stationen.forEach(st=>(st.kauf||[]).forEach(u=>{ if(!(ersetzt[u]||[]).some(d=>d.s.includes(st.s))) loch.push('Station '+st.s+': '+u); }));
ok(M.gemischt.stationen.some(st=>(st.kauf||[]).length) && !loch.length, 'Jede Station mit Kauf-Ding hat dort eine Fassung zum Selbermachen'+(loch.length?' – fehlt: '+loch.join(', '):''));

// ---------- Kein Text nennt einen Kauf-Artikel ----------
const sperr=(S.woerter && S.woerter.kaufArtikel)||[];
const namen=M.kauf.utensilien.map(u=>{ const a=(tour.utensilien||[]).concat(M.kauf.neu||[]).find(x=>x.id===u); return a ? String(a.name).replace(/\s*\(.*\)$/,'') : ''; }).filter(Boolean);
ok(sperr.length>=10, 'Wortliste der Kauf-Artikel steht in den Daten ('+sperr.length+' Wörter)');
const treffer=[];
S.dinge.forEach(d=>[d.x, d.satz, d.wofuer].forEach(t=>{
  sperr.forEach(w=>{ if(String(t).toLowerCase().includes(w.toLowerCase())) treffer.push(d.id+' „'+w+'“'); });
  namen.forEach(n=>{ if(String(t).replace(/\{kinder\}\s*/,'').toLowerCase()===n.toLowerCase()) treffer.push(d.id+' heißt wie der Artikel „'+n+'“'); });
}));
ok(!treffer.length, 'Kein Text zum Selbermachen nennt einen Kauf-Artikel, einen Preis oder „bestellen“'+(treffer.length?' – '+treffer.join(', '):''));
const woerterKauf=M.woerter.utensil.map(w=>new RegExp(w,'i'));
const rolle=S.dinge.filter(d=>woerterKauf.some(r=>r.test(d.x)));
ok(rolle.length>=3 && S.dinge.some(d=>/Seifenblasen/.test(d.x)), 'Die Dinge behalten ihre Rolle im Spiel: '+rolle.length+' heißen wie im Spiel (Sticker, Kreide, Goldtaler), damit die Sätze stimmen (F2)');
ok(S.dinge.some(d=>/^6 bunte Zutaten/.test(d.x) && d.s.join()==='1,2,3,4,5,6' && ['gelb','blau','lila','rot','grün','orange'].every(f=>d.wofuer.includes(f))), 'Sechs Zutaten wie im Spiel, an den Stationen 1 bis 6, Farben in der Reihenfolge des Rezepts');

// ---------- Druckvorlagen ----------
const PK=require('../app/papier-kern.js');
const fenster={}; new Function('window', lies('themen/ritter/bilder.js'))(fenster);
const teile=PK.selbstTeile(papier).map(t=>t.id);
const vorlagen=[...new Set(S.dinge.filter(d=>d.vorlage).map(d=>d.vorlage))];
const ohne=vorlagen.filter(v=>!teile.includes(v) && !teile.includes('selbst-'+v));
ok(vorlagen.length>=3 && !ohne.length, 'Jede Druckvorlage gibt es als Blatt („Zum Selbermachen“): '+vorlagen.join(', ')+(ohne.length?' – fehlt: '+ohne.join(', '):''));
ok(!teile.includes('boegen') && teile.includes('zutaten') && teile.includes('taler'), 'Ritter „Zum Selbermachen“: keine Bögen, Zutaten und Goldtaler aus der Schatzsuche auf Papier (UNICORN-367)');
const bilder=papier.selbst.blaetter.flatMap(b=>b.bilder);
ok(bilder.length>0 && bilder.every(b=>(b.svg && /var\(--ink\)/.test(b.svg)) || typeof fenster.THEMA_BILDER.PIC[b.pic]==='function'), 'Der Ritter-Sticker ist gezeichnet (Wappen mit Flamme), ohne neue Bild-Datei');
for(const sw of [false, true]){
  const bl=PK.blaetter(tour, papier, {bilder:fenster.THEMA_BILDER, sw, teil:'selbst'});
  const n=bl.length, leer=bl.filter(b=>!/<svg[^>]*x="[\d.]+"[^>]*width/.test(b.html)).map(b=>b.teil);
  ok(n>=teile.length && teile.every(t=>bl.some(b=>b.teil===t)) && !leer.length && bl.every(b=>b.format==='A4'), (sw?'Schwarz-Weiß':'Farbe')+': '+n+' Blätter A4 (Sticker, Zutaten mit Kessel-Blatt, Goldtaler), jedes mit Bildern'+(leer.length?' – leer: '+leer.join(', '):''));
}
ok(!!papier.erwachsene && !!papier.selbst, 'papier.html?thema=ritter zeigt die Schatzsuche auf Papier (UNICORN-367), mit „teil=selbst“ die Vorlagen');
const html=lies('papier.html');
ok(/q\.get\('teil'\)==='selbst'/.test(html) && /selbstTeile/.test(html), 'papier.html?teil=selbst druckt die Vorlagen mit dem Baustein „Zum Ausdrucken“');
ok(S.druck==='papier.html?thema=ritter&teil=selbst', 'Der Link zu den Vorlagen steht in den Daten (für die Wahl in UNICORN-359)');

// ---------- Kosten und Minuten je Weg an einer Stelle (F6) ----------
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
require('vm').runInNewContext(lies('party.js'), box);
const Party=box.Party;
for(const ort of ['draussen','drinnen']){
  const p={thema:'ritter', ort, kinder:8, datum:'2027-06-12', uhrzeit:'15:00'};
  const z=Party.wegZahlen(p, tour), w=Party.materialWege(p, tour);
  ok(['digital','gemischt','kauf','selbst'].every(k=>z[k] && typeof z[k].euro==='number' && z[k].min.length===2), ort+': Kosten und Minuten für alle vier Wege mit Tablet ('+Object.keys(z).map(k=>k+' '+z[k].euro+' € / '+z[k].min[0]+' Min.').join(', ')+')');
  ok(w.every(x=>z[x.id].euro===Math.round(x.summe)), ort+': Kosten gleich den Karten der Wahl (materialWege)');
  const extra=Party.selbstDinge(p, tour).reduce((s,d)=>s+d.minuten,0);
  ok(z.selbst.euro===0 && z.selbst.min[0]>z.kauf.min[0] && extra>0, ort+': „Alles selbst machen“ kostet 0 € und braucht '+extra+' Min. mehr zum Drucken und Basteln');
  ok(Party.selbstDinge(p, tour).every(d=>!/\{kinder\}/.test(d.x)), ort+': {kinder} ist eingesetzt');
}
// Packliste und Packen (Hinweis Head of Product in UNICORN-360): kein Kauf-Artikel bleibt stehen (Sticker, Zutaten, Goldtaler aus Schokolade, Straßenkreide); drinnen „Decke“, nicht „Decke oder Laub“.
for(const ort of ['draussen','drinnen']){
  const t=Party.materialListen({thema:'ritter', ort, kinder:8, datum:'2027-06-12', uhrzeit:'15:00', material:'selbst'}, JSON.parse(JSON.stringify(tour))), vb=t.vorbereitung||{};
  const listen=JSON.stringify([vb.liste, vb.gemeinsam, vb.variante]);
  const v=ort==='drinnen' ? 'c' : 'a', hier=x=>!x.nur || x.nur.includes(v);
  const sicht=[];   // was die Eltern lesen: „x“ der Listen dieser Variante, Zeilen zum Packen, Gaben
  const sammeln=o=>{ if(typeof o==='string') sicht.push(o); else if(Array.isArray(o)) o.forEach(sammeln); else if(o && typeof o==='object'){ if(o.x) sicht.push(o.x); if(o.eins) sicht.push(o.eins); ['items','d','stationen','vorher','mit'].forEach(k=>o[k] && sammeln(o[k])); } };
  sammeln((vb.noetig||[]).filter(hier)); sammeln(vb.gemeinsam); sammeln((vb.variante||{})[v]); sammeln((vb.liste||{})[v]); (t.gaben||[]).forEach(g=>sicht.push(g.was, g.wie));
  const text=sicht.join(' | ');
  ok(/Ritter-Sticker aus Papier \(Station 1\)/.test(text) && !/Sticker(?! aus Papier)/.test(text), ort+': Packliste und Gaben nennen die Sticker aus Papier');
  ok(!/Schokolade|Straßenkreide|Pompon/.test(text) && /Goldtaler aus Papier/.test(text), ort+': Material, Packliste und Gaben nennen keinen Kauf-Artikel (Schokolade, Straßenkreide, Pompons)');
  ok(ort==='drinnen' ? !/Laub/.test(text) && /Decke über dem Schatz/.test(text) : /Decke oder Laub/.test(text), ort+': '+(ort==='drinnen' ? '„Decke“, kein Laub' : '„Decke oder Laub“'));
  const vorlagen=(vb.basteln||[]).filter(b=>b.selbst && (S.dinge.find(d=>d.id===b.selbst)||{}).vorlage);
  ok(vorlagen.length>0 && vorlagen.every(b=>b.braucht==='Zum Drucken'), ort+': Jedes Ding mit Druckvorlage steht mit „Zum Drucken“ da');
}
ok(Party.selbstDinge({ort:'drinnen', kinder:8}, tour).every(d=>d.id!=='r2') && Party.selbstDinge({ort:'draussen', kinder:8}, tour).some(d=>d.id==='r2'), 'Kreide nur draußen');
ok(Party.material({material:'selbst'}, tour)==='selbst', 'Wählbar seit UNICORN-359: „Alles selbst machen“ gilt als Material-Weg');

console.log(f ? f+' Fehler' : 'Alles gut');
process.exit(f ? 1 : 0);
