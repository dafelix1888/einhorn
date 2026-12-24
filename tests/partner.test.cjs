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
  // Texte aus docs/partner-texte.md (Wortlaut von Legal, LEG-8)
  const satz=/Als Amazon-Partner verdiene ich an qualifizierten Verkäufen\./, firma=/Amazon Europe Core S\.à r\.l\./;
  const imp=lies('impressum.html'), ds=lies('datenschutz.html');
  ok(satz.test(imp) && firma.test(imp) && /Amazon-Partnerprogramm:/.test(imp), 'ID eingetragen: Impressum trägt den Absatz zum Amazon-Partnerprogramm');
  ok(satz.test(ds) && firma.test(ds) && /Ihr erkennt sie am Sternchen/.test(ds) && /nodeId=201909010/.test(ds), 'ID eingetragen: Datenschutz trägt den Text zu den Partnerlinks');
  // Preise von Hand sind mit Partner-ID nicht erlaubt (Amazon Programmrichtlinien Ziff. 2 b, LEG-8 Punkt 3). Entscheidung liegt bei
  // Strategist. Bis sie gebaut ist, geht keine ID live: Diese Zeile erst ersetzen, wenn die Preis-Regel steht und geprüft wird.
  ok(false, 'ID eingetragen: Preise bei Amazon-Artikeln sind geregelt (LEG-8 Punkt 3, noch nicht entschieden und nicht gebaut)');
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
ok(Partner.satz()==='* Partnerlink: Kauft ihr darüber bei Amazon, bekommen wir eine kleine Provision. Für euch ändert sich der Preis nicht. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.' && Partner.an(), 'An: Hinweis im Wortlaut von Legal (LEG-8), mit dem Satz von Amazon');
ok(lies('../docs/partner-texte.md').includes(Partner.satz()), 'Hinweis steht wortgleich in docs/partner-texte.md');
// Sternchen an jedem Link mit ID, sonst nirgends (§ 5a Abs. 4 UWG, LEG-8)
ok(l1.filter(u=>/amazon\.de/.test(u)).every(u=>Partner.stern(u)===' *') && Partner.stern(Party.warenkorbLink(Party.einkauf({kinder:10, einkauf:{}}, tour)))===' *', 'An: jeder Einhorn-Link mit ID bekommt ein Sternchen');
ok(Partner.stern('https://www.amazon.de/gp/cart/view.html')==='' && Partner.stern('https://example.org/?tag=probe-21')==='' && Partner.stern(undefined)==='', 'An: kein Sternchen an Links ohne ID und an fremden Links');
// Wichtel: Artikel- und Such-Links aus material.json
const w1=wichtel();
ok(w1.length>=5 && w1.every(einmal) && w1.some(u=>/\/s\?k=/.test(u)), 'An: alle '+w1.length+' Wichtel-Links mit ID, auch die Such-Links');
ok(w1.every(u=>Partner.stern(u)===' *'), 'An: jeder Wichtel-Link mit ID bekommt ein Sternchen');
Partner.tag='';
ok(wichtel().every(u=>!/[?&]tag=/.test(u)), 'Aus: Wichtel-Links ohne ID');
ok(l0.every(u=>Partner.stern(u)==='') && Partner.stern('https://www.amazon.de/dp/X?tag=probe-21')==='', 'Aus: nirgends ein Sternchen');
Partner.tag=echt;

// 4. Jede Seite, die Amazon-Links zeigt, lädt partner.js vor dem Kern; der Service Worker kennt die Datei
['party.html','index.html','wichtel.html'].forEach(f=>{
  const s=lies(f), i=s.indexOf('<script src="partner.js">'), k=Math.max(s.indexOf('<script src="party.js">'), -1), w=s.indexOf('<script src="wichtel-kern.js">');
  const kern=[k,w].filter(x=>x>=0);
  ok(i>=0 && kern.every(x=>i<x), f+': partner.js steht vor party.js und wichtel-kern.js');
});
ok(lies('sw.js').includes("'./partner.js'"), 'Service Worker lädt partner.js mit (ohne Internet)');
ok(/data-partner-hinweis hidden/.test(lies('wichtel.html')) && /einkaufListe\(ek\)\+partnerHinweis\(\)/.test(lies('party.html')) && /Partner\.satz\(\)/.test(lies('index.html')), 'Platz für den Hinweis unter den Listen: Wichtel-Material, Einkauf und Detailseite');
// UNICORN-306 (LEG-8: keine Partnerlinks): Ohne ID steht unter keiner Material-Liste ein Satz zu Partnerlinks
['index.html','party.html','wichtel.html','planer.html','spiel.html'].forEach(f=>{
  let t=''; try{ t=lies(f); }catch(e){ return; }
  ok(!/können Partnerlinks sein/.test(t), f+': kein fester Satz „können Partnerlinks sein“');
});
ok(/\(Partner\.an\(\)\?'<p class="hinweis-klein" data-partner-hinweis>'\+esc\(Partner\.satz\(\)\)\+'<\/p>':''\)/.test(lies('index.html')), 'Detailseite: Hinweis-Absatz nur mit Partner-ID, sonst gar kein Absatz');
ok(/rel="sponsored noopener">Bei Amazon'\+Partner\.stern\(a\.link\)/.test(lies('wichtel.html')), 'Wichtel-Kauflinks sind als „sponsored“ gekennzeichnet und tragen das Sternchen');
// Jeder Link, der in den drei Eltern-Seiten als „sponsored“ gekennzeichnet ist, bekommt auch das Sternchen
['party.html','index.html','wichtel.html'].forEach(f=>{
  const n=(lies(f).match(/rel="sponsored noopener">/g)||[]).length, m=(lies(f).match(/rel="sponsored noopener">[^<']*'\+(esc\([^<]*?\)\+)?Partner\.stern\(/g)||[]).length;
  ok(n>0 && n===m, f+': alle '+n+' Händler-Links tragen das Sternchen, sobald die ID an ist');
});
// 5. Keine Partnerlinks in Kinder-Ansichten, im Druck und in Mails (Amazon-Regeln, LEG-8): Dort wird partner.js nicht geladen,
// und der Service Worker oder der Server hängt nirgends eine ID an.
const eltern=['party.html','index.html','wichtel.html'];
const seiten=fs.readdirSync(A).filter(f=>f.endsWith('.html'));
const mit=seiten.filter(f=>/partner\.js/.test(lies(f)));
ok(mit.sort().join()===eltern.slice().sort().join(), 'partner.js laden nur die Eltern-Seiten Einkauf, Detailseite und Wichtel (nicht: '+seiten.filter(f=>!eltern.includes(f)).length+' andere Seiten wie Spiel, Wichtel-Kinder-Ansicht und Druck)');
const dateien=d=>fs.existsSync(d) ? fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory() ? dateien(path.join(d,e.name)) : [path.join(d,e.name)]) : [];
const server=['server','supabase'].flatMap(o=>dateien(path.join(A,'..',o))).filter(f=>/\.(ts|js|sql|html|json)$/.test(f));
ok(server.length>0 && server.every(f=>!/[?&](tag|AssociateTag)=|partner\.js/.test(fs.readFileSync(f,'utf8'))), 'Mails und Server ('+server.length+' Dateien) kennen keine Partner-ID');
ok(/@media print\{\[data-partner-hinweis\]\{display:none/.test(lies('partner.js')), 'Der Hinweis wird nicht mitgedruckt');
console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
