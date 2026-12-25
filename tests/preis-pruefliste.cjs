// Prüfliste für die monatliche Preis-Prüfung (UNICORN-149, PBIM-33, UNICORN-93).
// Geplante Läufe können Amazon nicht lesen, Scrapen ist nicht erlaubt. Felix prüft die Preise von Hand.
// Dieses Skript ruft nichts aus dem Netz ab. Es liest tour.json, material.json und die Wichtel-Landingpage
// und gibt eine Liste in Markdown aus (für den Kommentar in COO-19) plus einen Summen-Abgleich.
//
//   node tests/preis-pruefliste.cjs          → Markdown
//   node tests/preis-pruefliste.cjs --json   → dieselben Daten als JSON (für den Test)
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=path.join(__dirname,'..');
const lies=d=>fs.readFileSync(path.join(W,d),'utf8');
const json=d=>JSON.parse(lies(d));
const euro=b=>b==null ? '–' : b.toFixed(2).replace('.',',')+' €';
const GRENZE=10;   // ab dieser Abweichung braucht die Landingpage neue Zahlen (MAR-Ticket)

function daten(){
  const tour=json('app/themen/einhorn/tour.json'), mat=json('app/themen/wichtel/material.json'), gesch=json('app/themen/wichtel/geschichten.json');
  const WK=require(path.join(W,'app/wichtel-kern.js'));
  const ctx={}; vm.createContext(ctx); vm.runInContext(lies('app/party.js'), ctx); const Party=ctx.Party;

  const einhorn=tour.utensilien.map(u=>({ thema:'einhorn', id:u.id, name:u.name, preis:u.preis??null, packung:u.packung??null,
    link:u.link||(u.asin?'https://www.amazon.de/dp/'+u.asin:null), geschaetzt:!!u.geschaetzt, verfuegbar:u.verfuegbar!==false }));
  const wichtel=mat.artikel.filter(a=>!a.aus).map(a=>({ thema:'wichtel', id:a.id, name:a.name, preis:a.preis??null, packung:null,
    link:WK.link(a), suche:!a.asin, geschaetzt:!!a.geschaetzt, verfuegbar:a.verfuegbar!==false, nr:a.nr }));

  // Einhorn Komplett-Kauf (UNICORN-275, Entwurf): neue Artikel (von Felix gewählt, 13.12.). Summe für 10 Kinder: je Artikel so viele Packungen wie nötig.
  const K=(tour.material||{}).kauf||{}, neu=K.neu||[];
  const einhornKauf=neu.map(u=>({ thema:'einhorn-kauf', id:u.id, name:u.name, preis:u.preis??null, packung:u.packung??null,
    link:u.asin?'https://www.amazon.de/dp/'+u.asin:'https://www.amazon.de/s?k='+encodeURIComponent(u.suche||u.name).replace(/%20/g,'+'), suche:!u.asin, geschaetzt:!!u.geschaetzt, verfuegbar:u.verfuegbar!==false }));
  const kaufSumme=kinder=>{ let s=0, ohne=0; (K.utensilien||[]).forEach(id=>{ const u=tour.utensilien.find(x=>x.id===id)||neu.find(x=>x.id===id)||{}, a=u.artikel?u.artikel[0]:u;
    if(a.preis==null){ ohne++; return; } s+=a.preis*(u.menge==='je Kind' ? Math.ceil(kinder/(a.packung||1)) : 1); }); return { summe:Math.round(s*100)/100, ohnePreis:ohne }; };

  // Summen: Einhorn für 10 Kinder draußen, Wichtel für alle 8 Geschichten je Material-Weg.
  const a=Party.aufwand({kinder:10, ort:'draussen', vorausgeher:true, einkauf:{}, thema:'einhorn'}, tour, null);
  const html=lies('wichtel/index.html');
  const landing=[...html.matchAll(/<div class="(?:[^"]*\s)?weg(?:\s[^"]*)?"><div><b>([^<]+)<\/b>.*?<strong>(?:<small>[^<]*<\/small>)?(?:etwa |bis rund )?(\d+) €<\/strong>/g)].map(m=>({name:m[1], euro:+m[2], text:m[0].match(/(?:etwa |bis rund )?\d+ €/)[0]}));   // <small>Material</small> seit UNICORN-229
  const wege=Object.keys(mat.szenarien).map(s=>{
    const p=WK.plan(mat, gesch, {nr:[1,2,3,4,5,6,7,8], szenario:s, erster:'2026-12-01', letzter:'2026-12-22'}, '2026-11-01');
    const l=landing.find(x=>x.name===mat.szenarien[s].name);
    return { szenario:s, name:mat.szenarien[s].name, summe:p.summe, ohnePreis:p.ohnePreis, landing:l?l.euro:null, landingText:l?l.text:null,
      passt: l ? Math.abs(p.summe-l.euro)<=GRENZE : false };
  });
  // Weitere Themen (UNICORN-284, zuerst Ritter): Artikel mit Suchwort und geschätztem Preis, noch ohne Link. Freigeschaltete (Piraten, UNICORN-317) tragen einen Stand, die anderen „Entwurf“.
  // Summe „Alles kaufen“ für 10 Kinder aus derselben Rechnung wie die Karte in der App (Party.materialWege).
  const status=Object.fromEntries(json('app/themen/index.json').themen.map(t=>[t.id,t.status]));
  const themen=fs.readdirSync(path.join(W,'app/themen')).filter(id=>id!=='einhorn' && fs.existsSync(path.join(W,'app/themen',id,'tour.json'))).sort().map(id=>{
    const t=json('app/themen/'+id+'/tour.json'), alle=(t.utensilien||[]).concat(((t.material||{}).kauf||{}).neu||[]).filter(u=>u.suche||u.asin);
    if(!alle.length) return null;
    const weg=(Party.materialWege({kinder:10, ort:'draussen', vorausgeher:true, einkauf:{}, thema:id}, t)||[]).find(w=>w.id==='kauf');
    return { id, titel:t.titel, live:status[id]==='verfuegbar', stand:t.preisStand||null, artikel:alle.map(u=>({ thema:id, id:u.id, name:u.name, preis:u.preis??null, packung:u.packung??null, jeKind:u.menge==='je Kind',
        link:u.asin?'https://www.amazon.de/dp/'+u.asin:'https://www.amazon.de/s?k='+encodeURIComponent(u.suche).replace(/%20/g,'+'), suche:!u.asin, geschaetzt:!!u.geschaetzt, verfuegbar:u.verfuegbar!==false })),
      summe: weg ? { kinder:10, summe:Math.round(weg.summe*100)/100, ohnePreis:weg.ohnePreis } : null };
  }).filter(Boolean);
  return { stand:{ einhorn:tour.preisStand||null, wichtel:mat.preisStand||null }, einhorn, wichtel, einhornKauf, themen,
    summen:{ einhornKauf:(K.utensilien||[]).length ? Object.assign({kinder:10}, kaufSumme(10)) : null, einhorn:{ kinder:10, noetig:Math.round(a.noetig*100)/100, alles:Math.round(a.alles*100)/100 }, wichtel:wege } };
}

function markdown(d){
  const z=[], zeile=(i,x)=>{
    const hinweis=[!x.verfuegbar&&'als nicht lieferbar markiert', x.geschaetzt&&'Preis geschätzt', x.preis==null&&'noch kein Preis', x.suche&&'nur Suche, bitte einen Artikel wählen', x.jeKind&&!x.packung&&'je Kind: wie viel Stück sind in einer Packung? (UNICORN-419)'].filter(Boolean).join(', ');
    return '| '+i+' | '+x.name+(x.packung?' ('+x.packung+' Stück)':'')+' | '+euro(x.preis)+' | '+(hinweis||'')+' | '+(x.link?'[Amazon]('+x.link+')':'nicht bei Amazon')+' |';
  };
  let i=0;
  z.push('**Preis-Prüfliste '+new Date().toISOString().slice(0,7)+'** (UNICORN-93, von Hand nach PBIM-33)');
  z.push('');
  z.push('So geht es: Link öffnen, Preis und Lieferbarkeit ansehen. Antwort im Ticket UNICORN-93, nur Abweichungen: „Nr. 4: 12,49 €“ oder „Nr. 7: weg“. Passt alles: „Preise passen“. Fehlt die Stückzahl, bitte so: „Nr. 9: 10 Stück“.');
  z.push('');
  z.push('Einhorn-Schatzsuche (Stand '+(d.stand.einhorn||'unbekannt')+'):');
  z.push(''); z.push('| Nr. | Artikel | Preis in der App | Hinweis | Link |'); z.push('|---|---|---|---|---|');
  d.einhorn.filter(x=>x.link).forEach(x=>z.push(zeile(++i,x)));
  z.push(''); z.push('Wichtel Bommi (Stand '+(d.stand.wichtel||'noch nie auf Amazon geprüft')+'):');
  z.push(''); z.push('| Nr. | Artikel | Preis in der App | Hinweis | Link |'); z.push('|---|---|---|---|---|');
  d.wichtel.forEach(x=>z.push(zeile(++i,x)));
  z.push('');
  if((d.einhornKauf||[]).length){
    z.push('Einhorn, neu für „Komplett-Kauf“ (Entwurf, UNICORN-275, noch nicht in der App zu sehen):');
    z.push(''); z.push('| Nr. | Artikel | Preis in der App | Hinweis | Link |'); z.push('|---|---|---|---|---|');
    d.einhornKauf.forEach(x=>z.push(zeile(++i,x)));
    z.push('');
  }
  (d.themen||[]).forEach(t=>{
    z.push('„'+t.titel+'“ ('+(t.live?'Stand '+(t.stand||'noch nie auf Amazon geprüft'):'Entwurf, noch nicht öffentlich')+'):');
    z.push(''); z.push('| Nr. | Artikel | Preis in der App | Hinweis | Link |'); z.push('|---|---|---|---|---|');
    t.artikel.forEach(x=>z.push(zeile(++i,x)));
    z.push('');
  });
  const e=d.summen.einhorn;
  z.push('Summen ohne Amazon: Einhorn für '+e.kinder+' Kinder „Nur das Nötige“ '+euro(e.noetig)+', „Alles“ '+euro(e.alles)+'.');
  if(d.summen.einhornKauf){ const k=d.summen.einhornKauf; z.push('Einhorn „Komplett-Kauf“ für '+k.kinder+' Kinder (Entwurf): '+euro(k.summe)+(k.ohnePreis?' (plus '+k.ohnePreis+' ohne Preis)':'')+'.'); }
  (d.themen||[]).forEach(t=>{ if(t.summe) z.push('„'+t.titel+'“, „Alles kaufen“ für '+t.summe.kinder+' Kinder'+(t.live?'':' (Entwurf)')+': '+euro(t.summe.summe)+(t.summe.ohnePreis?' (plus '+t.summe.ohnePreis+' ohne Preis)':'')+'.'); });
  d.summen.wichtel.forEach(w=>z.push('Wichtel „'+w.name+'“: '+euro(w.summe)+(w.ohnePreis?' (plus '+w.ohnePreis+' ohne Preis)':'')+', Landingpage '+(w.landing==null?'ohne Zahl':w.landingText)+': '+(w.passt?'passt':'weicht mehr als '+GRENZE+' € ab, MAR-Ticket nötig')+'.'));
  return z.join('\n');
}

if(require.main===module){
  const d=daten();
  console.log(process.argv.includes('--json') ? JSON.stringify(d,null,2) : markdown(d));
}
module.exports={daten, markdown, GRENZE};
