// Zeit je Material-Weg vollständig (UNICORN-419): Was wir Eltern an Minuten nennen, enthält auch Packen am Vortag,
// die Dinge von zu Hause mit Minuten (z. B. Geschenke für den Schatz) und auf Papier das Auslegen der Blätter.
// Eine Quelle: tour.zeiten und material.selbst.dinge, gerechnet in Party.zusatzZeiten; Karten der Wahl (wegZahlen),
// Plan (aufgaben) und Steckbrief (aufwand) zeigen dieselben Zahlen.
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), J=p=>JSON.parse(fs.readFileSync(W(p),'utf8'));
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(fs.readFileSync(W('app/party.js'),'utf8'), box);
const P=box.Party, S=require(W('app/steckbrief.js'));
const themen=J('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten').map(t=>t.id);
const party=(id,o,m,k)=>({thema:id, ort:o, material:m, kinder:k||8, datum:'2027-06-12', uhrzeit:'15:00', erledigt:{}, einkauf:{}});
// Ohne „route“ (Generalprobe): Ablaufen steht seit UNICORN-491 überall für sich, nie in „vorbereiten“
const summe=l=>l.filter(a=>a.id!=='route').reduce((s,a)=>s+(a.min?a.min[0]:0)+(a.teile||[]).reduce((t,x)=>t+(x.min?x.min[0]:0),0),0);
ok(themen.length>=4, 'Schatzsuchen: '+themen.join(', '));
for(const id of themen){
  const tour=J('app/themen/'+id+'/tour.json'), Z=tour.zeiten||{};
  ok(Z.packen && ['kauf','gemischt','selbst'].every(w=>Z.packen[w] && Z.packen[w].min>0) && Z.auslegen && Z.auslegen.drinnen>0 && Z.auslegen.draussen>0 && /geschätzt|gestoppt/.test(Z.hinweis||''),
    id+': tour.zeiten nennt Packen je Weg und Auslegen drinnen und draußen, mit Vermerk, woher die Minuten kommen');
  for(const o of ['drinnen','draussen']){
    const z=P.wegZahlen({thema:id, ort:o, kinder:8}, tour);
    for(const w of Object.keys(z)){
      const p=party(id,o,w), l=P.aufgaben(Object.assign({}, p, w==='gemischt'?{materialJe:P.materialJeVoll(p,tour)}:{}), tour, null), zt=P.zusatzZeiten(p, tour);
      const pack=(l.find(a=>a.id==='partytag').teile.find(x=>x.id==='packen')||{});
      // Packen: in Kaufen, Gemischt und Selbst machen hat der Teilschritt Minuten, und sie stecken in der Zahl der Karte
      if(['kauf','gemischt','selbst'].includes(w)) ok(pack.min && pack.min[0]===zt.packen && zt.packen>=Z.packen[w].min && /Etwa \d+ Minuten/.test(pack.text), id+' '+o+' '+w+': „Taschen packen“ hat '+zt.packen+' Min.');
      // Dinge von zu Hause mit Minuten zählen beim Material mit
      const haus=(tour.material.selbst||{dinge:[]}).dinge.filter(d=>d.art==='haus' && ((d.min||0)+(d.minJeKind||0))>0);
      if(w==='selbst' && haus.length){ const b=l.find(a=>a.id==='bestellen'); ok(zt.haus>0 && b.min[0]===10+zt.haus && haus.every(d=>b.text.includes(d.x.replace(/:.*$/,'').replace(/^\d+\s+/,''))), id+' '+o+' selbst: Dinge von zu Hause mit Minuten zählen beim Material mit (+'+zt.haus+' Min.)'); }
      ok(z[w].min[0]===summe(l), id+' '+o+' '+w+': Karte der Wahl '+z[w].min[0]+' Min. = Plan (Schritte und Teilschritte) '+summe(l)+' Min.');
    }
    // Auf Papier: Blätter auslegen ist ein eigener Teilschritt am Partytag und zählt als Aufbauen
    const tp=Object.assign({}, tour, {__papier:true}), p=party(id,o,'papier'), l=P.aufgaben(p, tp, null), aus=l.find(a=>a.id==='partytag').teile.find(x=>x.id==='auslegen');
    ok(aus && aus.uhr && /Etwa \d+ Minuten/.test(aus.text) && P.aufwand(p, tp, null).vorlaufMin===Z.auslegen[o] && Z.auslegen[o]>0 && P.aufwand(p, tp, null).versteckenMin===Z.auslegen[o], id+' '+o+' Auf Papier: „'+(aus||{}).titel+'“ um '+(aus||{}).uhr+', '+Z.auslegen[o]+' Min. aufbauen');
  }
  // Mehr Kinder, mehr Geschenktüten: Packen bei „Alles kaufen“ wächst mit der Kinderzahl, wenn der Weg etwas je Kind kauft
  const k3=P.zusatzZeiten(party(id,'draussen','kauf',3), tour), k30=P.zusatzZeiten(party(id,'draussen','kauf',30), tour);
  ok(!k30.packenJeKind || k30.packen>k3.packen, id+': Packen für 30 Kinder ('+k30.packen+' Min.) länger als für 3 ('+k3.packen+' Min.)');
  // Steckbrief liest dieselben Zahlen
  const sb=S.schatzsuche(P, tour, J('app/themen/index.json').themen.find(t=>t.id===id));
  ok(sb.aufwand.vorbereitenMin.kauf.draussen[0]===P.wegZahlen({thema:id, ort:'draussen', kinder:S.KINDER}, tour).kauf.min[0], id+': Steckbrief „Alles kaufen“ draußen = Karte der Wahl');
}
// UNICORN-491 (Felix 28.12.): zwei Zeiten statt „bis 90 Min. aufbauen“. Ablaufen und verstecken: ohne Route 30 Min., mit Route aus ihrer Länge, drinnen 15.
{
  const tour=J('app/themen/einhorn/tour.json'), pl=m=>({strecke:m, stationen:[1,2,3,4,5,6,7]});
  ok(P.ablaufen({ort:'draussen'}, null, tour)===30 && P.ablaufen({ort:'drinnen'}, null, tour)===15, 'Ablaufen und verstecken: ohne Route 30 Min., drinnen 15');
  ok(P.ablaufen({ort:'draussen'}, pl(1200), tour)===30 && P.ablaufen({ort:'draussen'}, Object.assign(pl(1200), {heimweg:700}), tour)===40, 'Mit Route: 1,2 km 30 Min., mit 700 m Heimweg 40 Min.');
  for(const id of themen){ const t=J('app/themen/'+id+'/tour.json'), l=P.aufgaben(party(id,'draussen','kauf'), t, null), r=l.find(a=>a.id==='route'), sb=S.schatzsuche(P, t, J('app/themen/index.json').themen.find(x=>x.id===id));
    ok(r.min[0]===30 && sb.aufwand.ablaufenMin===30 && /30 Min\. ablaufen und verstecken/.test(sb.zeilen.aufwand) && !/aufbauen|90/.test(sb.zeilen.aufwand), id+': Plan und Steckbrief nennen 30 Min. ablaufen und verstecken, kein „bis 90 Min. aufbauen“ ('+sb.zeilen.aufwand+')');
    const bau=P.aufgaben(Object.assign(party(id,'draussen','kauf'), {vorausgeher:false, helfer:1}), t, null).find(a=>a.id==='partytag');
    ok(!/Eineinhalb|90 Minuten/.test(bau.text) && /etwa 30 Minuten/.test(bau.text), id+': ohne Vorausgeher nennt der Partytag Uhrzeit und etwa 30 Minuten ('+bau.text.slice(0,140)+' …)'); }
}
console.log(f ? f+' Fehler' : 'Zeiten je Weg: alles gut');
process.exit(f?1:0);
