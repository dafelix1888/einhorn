// Partner-ID für Amazon-Links (UNICORN-11): eine Stelle (app/partner.js), leer = aus.
// Ohne Browser und ohne Netz. Prüft: aus = Links wie bisher und kein Hinweis; an = jede Amazon-Adresse trägt die ID genau einmal;
// eine eingetragene ID hat die Form von Amazon und geht nur zusammen mit dem Partner-Satz in Impressum und Datenschutz live.
const fs=require('fs'), path=require('path');
const A=path.join(__dirname,'..','app');
const Partner=require('../app/partner.js'), Party=require('../app/party.js').Party, WK=require('../app/wichtel-kern.js');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const lies=f=>fs.readFileSync(path.join(A,f),'utf8');
const tour=JSON.parse(lies('themen/einhorn/tour.json')), material=JSON.parse(lies('themen/wichtel/material.json'));
const einhorn=()=>Party.einkauf({kinder:10, einkauf:{}}, tour).map(x=>x.link).filter(Boolean);
const wichtel=()=>Object.values(material.artikel).filter(a=>a && typeof a==='object' && (a.asin||a.suche||a.name)).map(a=>WK.link(a));

// 1. Was im Repo steht
const echt=Partner.tag;
ok(echt==='' || /^[a-z0-9][a-z0-9-]*-21$/.test(echt), 'ID in partner.js ist leer oder hat die Form von Amazon („…-21“)');
if(echt){
  const satz=/Als Amazon-Partner verdien/;
  ok(satz.test(lies('impressum.html')) && satz.test(lies('datenschutz.html')), 'ID eingetragen: Impressum und Datenschutz tragen den Partner-Satz');
} else ok(Partner.satz()==='' && !Partner.an(), 'Aus: kein Partner-Hinweis');

// 2. Aus: Links wie bisher
Partner.tag='';
const l0=einhorn();
ok(l0.length>=10 && l0.every(u=>!/[?&]tag=/.test(u)) && !/AssociateTag/.test(Party.warenkorbLink(Party.einkauf({kinder:10, einkauf:{}}, tour))||''), 'Aus: '+l0.length+' Einhorn-Links ohne ID, Sammel-Link ohne ID');
ok(Partner.link('https://www.amazon.de/dp/B000000000')==='https://www.amazon.de/dp/B000000000', 'Aus: link() gibt die Adresse unverändert zurück');

// 3. An (nur im Test): jede Amazon-Adresse trägt die ID genau einmal
Partner.tag='probe-21';
const l1=einhorn(), einmal=u=>(u.match(/[?&]tag=probe-21/g)||[]).length===1;
ok(l1.length===l0.length && l1.filter(u=>/amazon\.de/.test(u)).every(einmal), 'An: alle Einhorn-Links mit ID, genau einmal');
ok(/&AssociateTag=probe-21$/.test(Party.warenkorbLink(Party.einkauf({kinder:10, einkauf:{}}, tour))), 'An: Sammel-Link mit AssociateTag');
ok(Partner.link('https://www.amazon.de/s?k=a+b')==='https://www.amazon.de/s?k=a+b&tag=probe-21' && Partner.link('https://www.amazon.de/dp/X')==='https://www.amazon.de/dp/X?tag=probe-21', 'An: Suche mit &tag=, Artikel mit ?tag=');
ok(Partner.link(Partner.link('https://www.amazon.de/dp/X'))==='https://www.amazon.de/dp/X?tag=probe-21', 'An: zweimal anwenden hängt nichts doppelt an');
ok(Partner.link('https://example.org/x')==='https://example.org/x' && Partner.link('https://www.amazon.de.example.org/dp/X')==='https://www.amazon.de.example.org/dp/X' && Partner.link(undefined)===undefined, 'An: fremde Adressen und leere Werte bleiben unberührt');
ok(Partner.satz()===' Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.' && Partner.an(), 'An: Partner-Satz im Wortlaut von Amazon');
// Wichtel: Artikel- und Such-Links aus material.json
const w1=wichtel();
ok(w1.length>=5 && w1.every(einmal) && w1.some(u=>/\/s\?k=/.test(u)), 'An: alle '+w1.length+' Wichtel-Links mit ID, auch die Such-Links');
Partner.tag='';
ok(wichtel().every(u=>!/[?&]tag=/.test(u)), 'Aus: Wichtel-Links ohne ID');
Partner.tag=echt;

// 4. Jede Seite, die Amazon-Links zeigt, lädt partner.js vor dem Kern; der Service Worker kennt die Datei
['party.html','index.html','wichtel.html'].forEach(f=>{
  const s=lies(f), i=s.indexOf('<script src="partner.js">'), k=Math.max(s.indexOf('<script src="party.js">'), -1), w=s.indexOf('<script src="wichtel-kern.js">');
  const kern=[k,w].filter(x=>x>=0);
  ok(i>=0 && kern.every(x=>i<x), f+': partner.js steht vor party.js und wichtel-kern.js');
});
ok(lies('sw.js').includes("'./partner.js'"), 'Service Worker lädt partner.js mit (ohne Internet)');
ok(/data-partner-hinweis hidden/.test(lies('wichtel.html')) && /Partner\.satz\(\)/.test(lies('party.html')) && /Partner\.satz\(\)/.test(lies('index.html')), 'Platz für den Partner-Satz in Wichtel-Material, Einkauf und Detailseite');
ok(/rel="sponsored noopener">Bei Amazon</.test(lies('wichtel.html')), 'Wichtel-Kauflinks sind als „sponsored“ gekennzeichnet');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
