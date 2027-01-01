// Steckbrief (UNICORN-344, HPM-2 A8): Für, Dauer, Aufwand, Kosten je spielbarem Abenteuer aus einer Quelle (app/steckbrief.js).
// 1. Daten: jedes spielbare Abenteuer hat den Block „steckbrief“ und vier Zeilen mit Zahlen; Vorbereiten ist die Summe der
//    Minuten aus dem Plan der App (Party.aufgaben, dieselben Werte wie „ca. 10 Min.“), Material wie die Karten „Material-Weg“.
// 2. Landingpages bei 390 × 664 (ohne Scrollen): Steckbrief [data-steckbrief] und Hauptknopf [data-hauptknopf] liegen ganz im
//    sichtbaren Bereich, und die Zahlen jeder Zeile [data-zeile] sind gleich den Zahlen aus app/steckbrief.js.
//    Seiten ohne Steckbrief stehen in AUSNAHMEN, jede mit Ticket. Ist der Steckbrief da, die Zeile löschen.
// Zahlen für Marketer ausgeben: node tests/steckbrief.test.cjs --zahlen
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js')), WK=require(W('app/wichtel-kern.js'));
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(R('app/party.js'), box);
const Party=box.Party;

const LANDING={einhorn:'einhorn/index.html', piraten:'piraten/index.html', dino:'dino/index.html', ritter:'ritter/index.html', wichtel:'wichtel/index.html'};
const AUSNAHMEN=[
  {seite:'wichtel/index.html', ticket:'HPM-12'},
];

// Zeilen, deren neue Zahlen bei Marketer bestellt sind (Ticket): Gilt nur, solange die Seite genau die alten Zahlen zeigt.
// Hat Marketer die Seite geliefert und die Zahlen stimmen, die Zeile hier löschen.
const WARTET=[
];
const themen=J('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar');
const brief={};
for(const t of themen){
  if(t.art==='geschichten') brief[t.id]=S.wichtel(WK, J('app/themen/'+t.id+'/material.json'), J('app/themen/'+t.id+'/geschichten.json'), t);
  else brief[t.id]=S.schatzsuche(Party, J('app/themen/'+t.id+'/tour.json'), t);
}

if(process.argv.includes('--zahlen')){
  for(const [id,s] of Object.entries(brief)){ console.log('\n'+id); for(const z of S.ZEILEN) console.log('  '+z+': '+s.zeilen[z]); console.log('  Werte: '+JSON.stringify({fuer:s.fuer, dauer:s.dauer, aufwand:s.aufwand, kosten:s.kosten})); }
  process.exit(0);
}

// 0. Landingpages halten, was die Wege halten (UNICORN-549): Die Dauer nennt den Heimweg, eine Kiste gibt es nur mit gekauftem Material,
//    niemand verrät, wer es war (HPM-2 A12), „Alle Abenteuer“ öffnet die Liste, „Alles kaufen“ ist eine Obergrenze.
const klar=h=>h.replace(/<(script|style)[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ');
for(const id of ['einhorn','piraten','dino','ritter']){ const h=R(LANDING[id]), t=klar(h), dauer=(h.match(/data-zeile="dauer">.*?<\/div>/)||[''])[0], frage=(t.match(/Wie lange dauert.{0,260}/)||[''])[0], kiste=(t.match(/[^.!?]*(Kiste|kiste)[^.!?]*/g)||[]);
  ok(/Heimweg/.test(dauer) && /Heimweg/.test(frage), id+': Steckbrief und Fragen nennen den Heimweg');
  ok(kiste.every(x=>/gekauft|Alles bestellt|Alles kaufen|Kopft|Haarreifen|Box/.test(x)), id+': „Schatzkiste“ steht nur bei gekauftem Material'+(kiste.length?' ('+kiste.length+' Stellen)':''));
  ok(!/zerschnippelt, weil|Hat die Schatzkarte zerschnippelt|Hat das Ei geholt|weil es im Museum/.test(h) && !/alt="[^"]*(Kniffel|Fridolin|Langhals)[^"]*Fetzen/.test(h), id+': verrät nicht, wer es war');
  ok(/class="kopf-link" href="\/app\/#\/alle"[^>]*>Alle Abenteuer/.test(h) && !/href="\/app\/"[^>]*>Alle Abenteuer/.test(h), id+': „Alle Abenteuer“ öffnet die Liste');
  ok(/bis rund \d+/.test(t) && !/kaufen[^.]{0,40}\bab [1-9]\d* €/.test(t), id+': „Alles kaufen“ ist eine Obergrenze'); }

// 1. Daten
ok(themen.length>=5 && ['einhorn','piraten','dino','ritter','wichtel'].every(id=>brief[id]), 'Steckbrief für alle spielbaren Abenteuer: '+Object.keys(brief).join(', '));
for(const t of themen){
  const s=brief[t.id], daten=t.art==='geschichten' ? J('app/themen/'+t.id+'/geschichten.json') : J('app/themen/'+t.id+'/tour.json');
  ok(daten.steckbrief && daten.steckbrief.planenMin>0, t.id+': Block „steckbrief“ mit Planen-Minuten in den Daten');
  ok(S.ZEILEN.every(z=>S.zahlen(s.zeilen[z]).length>0), t.id+': jede Zeile nennt Zahlen');
  ok(s.zeilen.kosten.indexOf(t.preisSatz ? t.preisSatz+' ' : 'App '+t.preis.charAt(0).toLowerCase()+t.preis.slice(1)+'.')===0 && /ab \d+ €.*bis rund \d+ €/.test(s.zeilen.kosten), t.id+': Kosten nennen App-Preis und Material-Spanne');
  ok(/alles kaufen/.test(s.zeilen.kosten) && /optional/.test(s.zeilen.kosten) && /selbst (machen|basteln)/.test(s.zeilen.kosten), t.id+': Kosten weich: alles kaufen ist optional, vieles lässt sich selbst machen');
  // Grobe Spanne (HPM-2 A8, UNICORN-439): volle 10 €, unten ab, oben auf, deckt die Daten ab; die Zeile nennt nur sie
  const g=s.kosten.grob, sp=s.kosten.spanne, zz=S.zahlen(s.zeilen.kosten);
  ok(g[0]%10===0 && g[1]%10===0 && g[0]<=sp[0] && sp[0]-g[0]<10 && g[1]>=sp[1] && g[1]-sp[1]<10, t.id+': grobe Spanne '+g[0]+' bis '+g[1]+' € deckt die Daten '+sp[0]+' bis '+sp[1]+' € ab');
  ok(zz[0]===g[0] && zz[1]===g[1] && zz.slice(0,2).every(x=>x%10===0), t.id+': Kosten-Zeile nennt nur die grobe Spanne ('+s.zeilen.kosten+')');
  ok(/Min\./.test(s.zeilen.aufwand), t.id+': Aufwand nennt Minuten für die Eltern');
  if(t.art==='geschichten') continue;
  const tour=J('app/themen/'+t.id+'/tour.json');
  // Vorbereiten = Summe der Schritte im Plan, geprüft gegen die Texte „ca. N Min.“ (keine zweite Liste)
  const p={thema:t.id, ort:'drinnen', material:'gemischt', kinder:S.KINDER, datum:'2027-06-12', uhrzeit:'15:00'};
  const l=Party.aufgaben(Object.assign({}, p, {materialJe:Party.materialJeVoll(p, tour)}), tour, null), ausText=l.filter(a=>a.id!=='partytag' && a.id!=='route' && a.dauer).reduce((x,a)=>x+S.zahlen(a.dauer)[0],0)
    +l.reduce((x,a)=>x+(a.teile||[]).reduce((y,t)=>y+(t.min?t.min[0]:0),0),0);   // dazu Teilschritte mit Minuten, z. B. Packen am Vortag (UNICORN-419)
  ok(s.aufwand.vorbereitenMin.gemischt.drinnen[0]===ausText, t.id+': Vorbereiten (drinnen, Gemischt) '+s.aufwand.vorbereitenMin.gemischt.drinnen[0]+' Min. = Summe der Schritte und Teilschritte im Plan ohne Ablaufen '+ausText+' Min.');
  ok(l.every(a=>a.id==='partytag' || !a.dauer || (a.min && S.zahlen(a.dauer)[0]===a.min[0])), t.id+': Minuten je Schritt und Text im Plan stimmen überein');
  // Material bis … € = teuerste Karte „Alles kaufen“ (drinnen oder draußen) für die Kinderzahl im Steckbrief (MAR-145)
  const kauf=Math.max(...['drinnen','draussen'].map(o=>Math.round(Party.materialWege(Object.assign({}, p, {ort:o, kinder:s.kosten.kinder}), tour).find(w=>w.id==='kauf').summe)));
  ok(kauf===s.kosten.spanne[1] && s.kosten.kinder===S.KINDER && s.zeilen.kosten.includes('für '+S.KINDER+' Kinder'), t.id+': Material bis '+s.kosten.spanne[1]+' € = Karte „Alles kaufen“ für '+s.kosten.kinder+' Kinder (drinnen oder draußen, der höhere Preis)');
  ok(s.fuer.kinder[0]===tour.kinder.min && s.fuer.kinder[1]===tour.kinder.max, t.id+': Kinderzahl wie im Planer ('+tour.kinder.min+' bis '+tour.kinder.max+')');
  ok(s.dauer.stationen===t.stationen, t.id+': Stationen wie in der Übersicht ('+t.stationen+')');
}
// Vergleichbar (UNICORN-375, A11): alle Schatzsuchen nennen dieselbe Kinderzahl; die Karten der Wahl rechnen weiter mit der Party
{
  const zahlen=[...new Set(Object.values(brief).filter(s=>s.art==='schatzsuche').map(s=>s.kosten.kinder))];
  ok(zahlen.length===1 && zahlen[0]===S.KINDER, 'Alle Schatzsuchen nennen Material für dieselbe Kinderzahl ('+zahlen.join(', ')+')');
}
// Selbsttest Zahlenvergleich
ok(JSON.stringify(S.zahlen('3 bis 6 Jahre, 3 bis 30 Kinder'))==='[3,6,3,30]', 'Selbsttest: Zahlen aus einem Text');
ok(JSON.stringify(S.zahlen('Material 0 bis 1.163 € für 10 Kinder'))==='[0,1163,10]', 'Selbsttest: Tausender-Punkt zählt nicht als Trenner');

// 2. Landingpages
// Kein krummer Material-Betrag (UNICORN-439, HPM-2 A8, F6): Steckbrief, Karten der Wege und „Was kostet das?“ nennen nur volle 10 €
for(const [id,seite] of Object.entries(LANDING)){
  const h=R(seite), teile=[];
  const sb=h.match(/<dl class="steck"[\s\S]*?<\/dl>/); if(sb) teile.push(sb[0]);
  const mw=h.match(/<section[^>]*data-abschnitt="(material-wege|material)"[\s\S]*?<\/section>/); if(mw) teile.push(mw[0]);
  const fr=h.match(/Was kostet das\?<\/summary><p>[^<]*/); if(fr) teile.push(fr[0]);
  const krumm=teile.join(' ').replace(/&nbsp;/g,' ').match(/\d+(,\d+)? €/g)||[];
  ok(teile.length>=1 && krumm.every(x=>/^\d*0 €$/.test(x)), seite+': Material-Beträge nur auf volle 10 € ('+[...new Set(krumm)].join(', ')+')');
}
for(const a of WARTET) ok(/^MAR-\d+$/.test(a.ticket) && Object.values(LANDING).includes(a.seite) && S.ZEILEN.includes(a.zeile), 'Wartet: '+a.seite+' „'+a.zeile+'“ hat Ticket '+a.ticket);
for(const a of AUSNAHMEN) ok(/^(UNICORN|MAR|HPM)-\d+$/.test(a.ticket) && Object.values(LANDING).includes(a.seite), 'Ausnahme '+a.seite+' hat Ticket '+a.ticket);
(async()=>{
  const { chromium } = require('playwright');
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:390,height:664}});
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  for(const [id,seite] of Object.entries(LANDING)){
    const pg=await c.newPage(); await pg.goto(B+'/'+seite, {waitUntil:'load'});
    const m=await pg.evaluate(()=>{
      const r=e=>{ if(!e) return null; const x=e.getBoundingClientRect(); return {o:x.top, u:x.bottom, l:x.left, r:x.right}; };
      const sb=document.querySelector('[data-steckbrief]'), k=document.querySelector('[data-hauptknopf]');
      const zeilen={}; if(sb) sb.querySelectorAll('[data-zeile]').forEach(z=>{ zeilen[z.getAttribute('data-zeile')]=z.textContent; });
      return {sb:r(sb), k:r(k), zeilen, h:innerHeight, w:innerWidth};
    });
    const ganz=x=>x && x.o>=0 && x.u<=m.h && x.l>=0 && x.r<=m.w;
    const zahlenGleich=S.ZEILEN.every(z=>JSON.stringify(S.zahlen(m.zeilen[z]))===JSON.stringify(S.zahlen(brief[id].zeilen[z])));
    const erfuellt=ganz(m.sb) && ganz(m.k) && zahlenGleich;
    const aus=AUSNAHMEN.find(x=>x.seite===seite);
    if(aus) console.log((erfuellt?'ok   ':'bekannt')+' '+seite+': A8 Steckbrief – Ausnahme '+aus.ticket+(erfuellt?' (erfüllt, Zeile in AUSNAHMEN löschen)':''));
    else {
      ok(ganz(m.sb), seite+': Steckbrief ganz im sichtbaren Bereich (390 × 664)');
      ok(ganz(m.k), seite+': Hauptknopf ganz im sichtbaren Bereich (390 × 664)');
      for(const z of S.ZEILEN){
        const ist=JSON.stringify(S.zahlen(m.zeilen[z])), gleich=ist===JSON.stringify(S.zahlen(brief[id].zeilen[z])), w=WARTET.find(x=>x.seite===seite && x.zeile===z);
        if(w && !gleich && ist===JSON.stringify(w.alt)){ console.log('wartet '+seite+': Zeile „'+z+'“ zeigt noch die alten Zahlen, neue bei Marketer bestellt ('+w.ticket+'): '+brief[id].zeilen[z]); continue; }
        ok(gleich, seite+': Zeile „'+z+'“ hat die Zahlen der Daten ('+brief[id].zeilen[z]+')'+(w && gleich ? ' – erfüllt, Zeile in WARTET löschen ('+w.ticket+')' : ''));
      }
    }
    await pg.close();
  }
  await b.close();
  console.log(f ? f+' Fehler' : 'Steckbrief: alles gut');
  process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
