// Prüfliste für die Preis-Prüfung ohne Amazon-Abruf (UNICORN-149, PBIM-33).
const fs=require('fs'), path=require('path');
const { daten, markdown, GRENZE }=require('./preis-pruefliste.cjs');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const quelle=fs.readFileSync(path.join(__dirname,'preis-pruefliste.cjs'),'utf8');
ok(!/require\(['"](https?|node:https?|undici)['"]\)|\bfetch\(|XMLHttpRequest/.test(quelle), 'Skript ruft nichts aus dem Netz ab (kein Amazon-Abruf)');

const d=daten(), md=markdown(d);
const tour=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/einhorn/tour.json'),'utf8'));
const mat=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/wichtel/material.json'),'utf8'));

// Jeder Artikel mit ASIN steht mit Link in der Liste
const asins=[...tour.utensilien, ...mat.artikel].filter(a=>a.asin).map(a=>a.asin);
const fehlen=asins.filter(a=>!md.includes('https://www.amazon.de/dp/'+a));
ok(asins.length>=15 && fehlen.length===0, 'alle '+asins.length+' Artikel mit ASIN stehen mit Link drin'+(fehlen.length?': fehlt '+fehlen.join(', '):''));
ok(mat.artikel.filter(a=>!a.asin && !a.aus).every(a=>md.includes(a.name)), 'Wichtel-Artikel ohne ASIN stehen als Suche drin');
const links=[...md.matchAll(/\]\((https?:[^)]+)\)/g)].map(m=>m[1]);
ok(links.length && links.every(l=>/^https:\/\/www\.amazon\.de\/(dp\/[A-Z0-9]{10}|s\?k=)/.test(l)), 'Links nur zu www.amazon.de ('+links.length+')');

// Nummern laufen durch, damit Felix mit „Nr. 4: 12,49 €“ antworten kann
const nr=[...md.matchAll(/^\| (\d+) \|/gm)].map(m=>+m[1]);
ok(nr.length===links.length && nr.every((n,i)=>n===i+1), 'Nummern 1 bis '+nr.length+' ohne Lücke');
ok(/„Nr\. \d+: [\d,]+ €“/.test(md) && /Preise passen/.test(md), 'Anleitung für die Antwort steht oben');

// Hinweise
ok(/Bommel bunt.*Preis geschätzt/.test(md), 'geschätzter Preis ist markiert');
ok(/\| – \| noch kein Preis/.test(md), 'fehlender Preis ist markiert');

// Summen: gleiche Rechnung wie in der App, Abgleich mit der Wichtel-Landingpage
const e=d.summen.einhorn;
ok(e.noetig>0 && e.alles>e.noetig, 'Einhorn: Alles > Nur das Nötige > 0 ('+e.noetig+' / '+e.alles+')');
ok(d.summen.wichtel.length===3 && d.summen.wichtel.every(w=>w.landing!=null), 'Wichtel: alle drei Material-Wege auf der Landingpage gefunden');
d.summen.wichtel.forEach(w=>ok(w.passt, 'Wichtel „'+w.name+'“: '+w.summe+' € passt zur Landingpage ('+w.landing+' €, Grenze '+GRENZE+' €)'));
// Weitere Themen im Entwurf (UNICORN-284, UNICORN-286): Ritter mit festen Links und Summe aus der Rechnung der App
const ritter=(d.themen||[]).find(t=>t.id==='ritter');
ok(ritter && ritter.live && ritter.artikel.length===5 && ritter.artikel.every(a=>!a.suche && !a.geschaetzt && a.preis>0 && /\/dp\/B0/.test(a.link)), 'Ritter: 5 Artikel mit festem Link und Preis');
ok(ritter && ritter.summe && Math.abs(ritter.summe.summe-ritter.artikel.reduce((s,a)=>s+a.preis,0))<0.01 && ritter.summe.ohnePreis===0 && /„Der Drache ohne Feuer“, „Alles kaufen“ für 10 Kinder: 51,95 €\./.test(md), 'Ritter: Summe „Alles kaufen“ steht in der Prüfliste');
// Dino (UNICORN-283): öffentlich, vier feste Links, das Ei als Suche
const dino=(d.themen||[]).find(t=>t.id==='dino');
ok(dino && dino.live && dino.artikel.length===5 && dino.artikel.every(a=>a.preis>0 && (a.id==='u3' ? a.suche && a.geschaetzt && /\/s\?k=/.test(a.link) : !a.suche && !a.geschaetzt && /\/dp\/B0/.test(a.link))), 'Dino: 4 Artikel mit festem Link, das Dino-Ei als Suche mit geschätztem Preis');
ok(dino && dino.summe && Math.abs(dino.summe.summe-dino.artikel.reduce((s,a)=>s+a.preis,0))<0.01 && dino.summe.ohnePreis===0 && /„Das verlorene Dino-Ei“, „Alles kaufen“ für 10 Kinder: 53,02 €/.test(md), 'Dino: Summe „Alles kaufen“ steht in der Prüfliste');
// Detektiv (UNICORN-334): Suchwörter mit geschätzten Preisen, bis Felix die Artikel gewählt hat
const detektiv=(d.themen||[]).find(t=>t.id==='detektiv');
ok(detektiv && detektiv.artikel.length===5 && detektiv.artikel.filter(a=>!/kreide/i.test(a.name)).every(a=>a.suche && a.geschaetzt && a.preis>0 && /^https:\/\/www\.amazon\.de\/s\?k=/.test(a.link)) && detektiv.artikel.some(a=>/kreide/i.test(a.name) && a.link==='https://www.amazon.de/dp/B09RSTN3PR'), 'Detektiv: 4 Artikel als Suche mit geschätztem Preis, Kreide wie beim Einhorn');
ok(detektiv && detektiv.summe && Math.abs(detektiv.summe.summe-detektiv.artikel.reduce((s,a)=>s+a.preis,0))<0.01 && detektiv.summe.ohnePreis===0 && /„Die Spur der Keksdiebe“, „Alles kaufen“ für 10 Kinder \(Entwurf\): 32,95 €\./.test(md), 'Detektiv: Summe „Alles kaufen“ steht in der Prüfliste');
// Piraten (UNICORN-317): freigeschaltet, steht deshalb nicht mehr als Entwurf in der Liste
const piraten=(d.themen||[]).find(t=>t.id==='piraten');
ok(piraten && piraten.live && piraten.artikel.length===8 && piraten.artikel.every(a=>!a.suche && !a.geschaetzt && /\/dp\/B0/.test(a.link)) && /„Käpt’n Kringels Schatz“ \(Stand /.test(md) && /„Käpt’n Kringels Schatz“, „Alles kaufen“ für 10 Kinder: /.test(md), 'Piraten: 8 Artikel mit festem Link, öffentlich, mit Stand und Summe');
ok((d.themen||[]).filter(t=>t.id!=='piraten' && t.id!=='dino' && t.id!=='ritter').every(t=>!t.live) && /„Das verlorene Dino-Ei“ \(Stand /.test(md) && /„Der Drache ohne Feuer“ \(Stand /.test(md) && /„Die Spur der Keksdiebe“ \(Entwurf, noch nicht öffentlich\)/.test(md), 'Dino und Drache öffentlich mit Stand, Detektiv bleibt „Entwurf“');
ok((d.themen||[]).every(t=>t.id!=='einhorn' && t.id!=='wichtel'), 'Weitere Themen: Einhorn und Wichtel stehen nur in ihren eigenen Abschnitten');
const probe=markdown({...d, summen:{...d.summen, wichtel:[{...d.summen.wichtel[0], summe:99, passt:false}]}});
ok(/MAR-Ticket nötig/.test(probe), 'Selbsttest: große Abweichung verlangt ein MAR-Ticket');

process.exit(fehler?1:0);
