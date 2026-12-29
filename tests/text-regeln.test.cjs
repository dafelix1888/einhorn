// Text-Regeln (UNICORN-131, Vorschlag COO-4): ein Test für alle Bildschirmtexte, ohne Browser.
//   1. Wortliste (UNICORN-119): ein Wort je Sache, die alten Wörter kommen nicht mehr vor.
//   2. Sperrliste (HPM-2 B1/B2, UNICORN-107): Wörter, die nie auf dem Bildschirm stehen (z. B. „iPad“).
//   3. Preise (UNICORN-69): derselbe Preis steht überall gleich.
// Ersetzt tests/wortliste.test.cjs. Für eine andere App: nur den Block „Listen dieser App“ austauschen.
// Landingpage und Themenseiten gehören Marketer und sind bei Wort- und Sperrliste ausgenommen. Kommentare im Code zählen nicht.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const W=path.join(__dirname,'..'), APP=path.join(W,'app');
const lies=d=>fs.readFileSync(path.join(W,d),'utf8');

// ---------- Listen dieser App ----------
const WORTLISTE=[   // [altes Wort, stattdessen] – Tabelle „Wortliste“ in CLAUDE.md
  [/Schnitzeljagd/, 'Schatzsuche'],
  [/\bJagd\b/, 'Tour oder Schatzsuche'],
  [/Probelauf/, 'Generalprobe'],
  [/Route ablaufen/, 'Generalprobe'],
  [/Spiel-Gerät/, 'Tablet'],
  [/Elternbereich/, '„Erwachsene“ → „Einrichten“'],
  [/Einkaufsliste/, 'Material'],
  [/Bastelliste/, 'Packliste oder Basteln'],
  [/Download/, '„Alles herunterladen“ und „Ohne Internet“ (UNICORN-181)'],
  [/Bereit-?Check/, '„Startklar“ (UNICORN-513)'],
  [/\bCharaktere?n?\b/, 'Figur, Figuren (UNICORN-513)'],
];
const SPERRLISTE=[   // Wörter, die nie auf dem Bildschirm stehen (HPM-2 B1/B2)
  [/\biPad\b/, 'Tablet (UNICORN-107)'],
  [/\bGratis\b/i, 'kostenlos'],
  [/Eltern-?Modus/i, '„Erwachsene“'],
  [/Material kaufen/i, 'Material besorgen'],
  // Material-Weg (HPM-2 B3, UNICORN-276): Die Karten heißen „Ganz digital“, „Gemischt“, „Alles kaufen“. Das hier sind Namen im Code.
  [/Komplett-?Kauf/i, '„Alles kaufen“'],
  [/voll digital/i, '„Ganz digital“'],
  [/\bMischung\b/, '„Gemischt“'],
];
// Wo der Gerätename nötig ist (Hinweis je Gerät, Geräte-Erkennung im Code), darf „iPad“ stehen.
const SPERR_AUSNAHMEN=[ [/\biPad\b/, /iPhone (und|oder) iPad|iPad (und|oder) iPhone|iPhone\/iPad|iPhone\|iPad/] ];
// Bekannte Funde mit eigenem Ticket: [Wort, Datei, Erkennung, Ticket]. Ist das Ticket erledigt, Zeile löschen.
const BEKANNT=[];
// Bildschirmtexte: alles in app/ außer Marketer-Seiten und fremdem Code
const AUSGENOMMEN=/^(landing|ideen|vendor|schrift)\b/;
// ----------------------------------------

const dateien=[];
(function sammeln(d){ for(const n of fs.readdirSync(d)){ const p=path.join(d,n), rel=path.relative(APP,p);
  if(AUSGENOMMEN.test(rel)) continue;
  if(fs.statSync(p).isDirectory()) sammeln(p); else if(/\.(html|js|json)$/.test(n)) dateien.push(p); } })(APP);
const leer=m=>m.replace(/[^\n]/g,'');   // Kommentar weg, Zeilennummern bleiben
const ohneKommentare=s=>s.replace(/\/\*[\s\S]*?\*\//g,leer).replace(/<!--[\s\S]*?-->/g,leer).split('\n').map(z=>z.replace(/(^|\s)\/\/\s.*$/,'')).join('\n');
const zeilen=dateien.map(f=>({f:path.relative(APP,f), z:ohneKommentare(fs.readFileSync(f,'utf8')).split('\n')}));
const bekannt=(f,t)=>BEKANNT.find(([,datei,re])=>datei===f && re.test(t));
const suche=(re, ausnahme)=>{ const funde=[]; for(const {f,z} of zeilen) z.forEach((t,i)=>{ if(re.test(t) && !(ausnahme && ausnahme.test(t)) && !bekannt(f,t)) funde.push(f+':'+(i+1)); }); return funde; };
const zeige=funde=>funde.length ? ': '+funde.slice(0,5).join(', ')+(funde.length>5?' …':'') : '';
ok(dateien.length>30, 'Bildschirmtexte gefunden ('+dateien.length+' Dateien)');

// 1. Wortliste
for(const [re, statt] of WORTLISTE){ const f=suche(re); ok(!f.length, 'Wortliste: kein „'+re.source.replace(/\\b/g,'')+'“, sondern '+statt+zeige(f)); }
ok(/## Wortliste/.test(lies('CLAUDE.md')), 'Wortliste steht in CLAUDE.md');

// 2. Sperrliste
for(const [re, statt] of SPERRLISTE){
  const aus=(SPERR_AUSNAHMEN.find(([r])=>r.source===re.source)||[])[1];
  const f=suche(re, aus); ok(!f.length, 'Sperrliste: kein „'+re.source.replace(/\\b/g,'')+'“, sondern '+statt+zeige(f));
}

for(const [wort,datei,re,ticket] of BEKANNT){ const da=zeilen.some(({f,z})=>f===datei && z.some(t=>re.test(t)));
  console.log((da?'offen':'weg  ')+' Bekannt: „'+wort+'“ in '+datei+' ('+ticket+')'+(da?'':' – Zeile in BEKANNT löschen')); }

// 3. Preise
const { daten }=require('./preis-pruefliste.cjs');
const d=daten();
// 3a. Derselbe Artikel (gleicher Amazon-Link) hat in allen Listen denselben Preis
const jeLink={};
for(const a of [...d.einhorn, ...d.wichtel]) if(a.link && /\/dp\//.test(a.link) && a.preis!=null) (jeLink[a.link]=jeLink[a.link]||[]).push(a);
const doppelt=Object.values(jeLink).filter(l=>new Set(l.map(a=>a.preis)).size>1);
ok(!doppelt.length, 'Gleicher Artikel, gleicher Preis in Einhorn und Wichtel'+(doppelt.length?': '+doppelt.map(l=>l.map(a=>a.thema+'/'+a.id+' '+a.preis).join(' ≠ ')).join('; '):''));
// 3b. Summen der Material-Wege: App-Rechnung und Wichtel-Landingpage passen zusammen
ok(d.summen.wichtel.length>0 && d.summen.wichtel.every(w=>w.passt), 'Material-Wege: Summe der App passt zur Wichtel-Landingpage'+
  zeige(d.summen.wichtel.filter(w=>!w.passt).map(w=>w.name+' '+w.summe+' € ≠ '+(w.landing==null?'keine Zahl':w.landing+' €'))));
// 3c. Freiwilliger Beitrag: dieselben Beträge auf der Landingpage, in der App und in den Mails
const betraege=t=>[...t.matchAll(/freiwillig[^.]{0,120}?((?:\d+ €(?:, | oder )?)+)/gi)].map(m=>m[1].match(/\d+/g).join('/'));
const quellen={ 'Wichtel-Landingpage':lies('wichtel/index.html'), 'Mails (server/supabase.sql)':lies('server/supabase.sql') };
for(const {f,z} of zeilen) quellen['app/'+f]=z.join('\n');
const gefunden=Object.entries(quellen).flatMap(([q,t])=>betraege(t).map(b=>({q,b})));
const arten=new Set(gefunden.map(x=>x.b));
ok(gefunden.some(x=>x.q==='Wichtel-Landingpage') && gefunden.some(x=>/Mails/.test(x.q)), 'Freiwilliger Beitrag: Beträge auf Landingpage und in den Mails gefunden ('+gefunden.length+' Stellen)');
ok(arten.size===1, 'Freiwilliger Beitrag: überall dieselben Beträge ('+[...arten].map(b=>b.replace(/\//g,', ')+' €').join(' ≠ ')+')'+
  (arten.size>1?': '+gefunden.map(x=>x.q+' '+x.b).join('; '):''));

console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
