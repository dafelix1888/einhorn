// Namens-Sätze je Thema (UNICORN-266, Engine-Teil aus UNICORN-16). Läuft ohne Browser.
// - Server: Stimme kommt aus tour.json (namenSaetze.stimme), Einhorn ohne Angabe bleibt Funkel (Speicher bleibt gültig).
// - App: Name der Hauptfigur und „Wer ist das?“ kommen aus dem Thema, nicht fest „Funkel“.
// - Ohne Stimme (Piraten bis neues Guthaben) gibt es keine Namens-Karte und keinen Schritt „… kennt …“.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const R=path.join(__dirname,'..');
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const ohneKommentar=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;{})])\/\/[^\n]*/g,'$1');
require(path.join(R,'app/namen-kern.js'));
const K=globalThis.NamenKern;
const ein=JSON.parse(lies('app/themen/einhorn/tour.json')), pir=JSON.parse(lies('app/themen/piraten/tour.json'));

// 1. Server
const srv=lies('supabase/functions/namen/index.ts');
ok(/function stimmeFuer\(/.test(srv), 'Server: Stimme je Thema (stimmeFuer)');
ok(!/K\.schluessel\(STIMME/.test(srv) && /K\.schluessel\(stimme,/.test(srv), 'Server: Speicher-Schlüssel mit der Stimme des Themas');
ok(/sprechen\(x\.sprechen, key, stimme\)/.test(srv) && /\$\{stimme\.voice_id\}/.test(srv), 'Server: ElevenLabs mit der Stimme des Themas');
ok(/thema === 'einhorn' \? STIMME : null/.test(srv), 'Server: Einhorn ohne Angabe bleibt Funkel, andere Themen ohne Stimme: keine Sätze');
ok(/nicht eingerichtet/.test(srv.split('stimmeFuer(p.thema')[1]||''), 'Server: ohne Stimme Antwort „nicht eingerichtet“');
ok(lies('app/namen-kern.js')===lies('supabase/functions/namen/namen-kern.js'), 'Kern für App und Server gleich');

// 2. Vorlagen beider Themen
ok(K.vorlagenOk(ein.namenSaetze) && typeof ein.namenSaetze.wer==='string' && /Funkel/.test(ein.namenSaetze.wer), 'Einhorn: Vorlagen gültig, „wer“ beschreibt Funkel');
ok(ein.namenSaetze.stimme==='ghgFyr7gmpr57xyTgX9q' && ein.namenSaetze.modell==='eleven_v4', 'Einhorn: Funkels Stimme Emilia mit eleven_v4 eingetragen (UNICORN-389)');
const V=pir.namenSaetze;
ok(K.vorlagenOk(V), 'Piraten: Vorlagen gültig');
ok(V.stellen.map(s=>s.id).join()==='gruss,schatz,abschied', 'Piraten: dieselben drei Stellen wie im Spiel (n.gruss, n.schatz, n.abschied)');
ok(V.stellen.every(s=>s.varianten.length>=2 && s.varianten.length<=3), 'Piraten: je Stelle 2–3 Varianten');
ok(V.stellen.every(s=>s.varianten.every(t=>!/\b(Held|Heldin|Helfer|Helferin|Junge|Mädchen|lieber|liebe|Einhorn|Regenbogen|Funkel|Pirat|Matrose)\b/.test(t))), 'Piraten: neutral, nichts vom Einhorn');
ok(V.alter && V.alter.varianten.every(t=>t.includes('{alter}') && !t.includes('{name}')), 'Piraten: Alters-Satz ohne Namen');
ok(/Kringel/.test(V.wer||''), 'Piraten: „wer“ beschreibt Käpt’n Kringel');
// Ist die Stimme der Aufnahmen abgeschaltet, steht bei der Figur „ersatz“ mit Ticket. Dann nutzen die Namens-Sätze den Ersatz (PBIM-69).
const stimmeSoll=f=>f.ersatz ? f.ersatz.voice_id : f.voice_id, ersatzOk=f=>!f.ersatz || (/^[A-Za-z0-9]{20}$/.test(f.ersatz.voice_id) && f.ersatz.voice_id!==f.voice_id && /^[A-Z]+-\d+$/.test(f.ersatz.ticket) && !!f.ersatz.seit);
const kringel=JSON.parse(lies('stimmen/rollen-piraten.json')).figuren.kringel;
ok(ersatzOk(kringel) && V.stimme===stimmeSoll(kringel), 'Piraten: Namens-Sätze mit Kringels Stimme'+(kringel.ersatz?' (Übergang, '+kringel.ersatz.ticket+')':''));
const b=K.bilden(V,{name:'Emma',alter:6});
ok(b.gruss.zeigen.includes('Emma') && b.alter.sprechen.includes('sechs'), 'Piraten: Sätze mit Name und Alter bilden');

// 3. App
const namen=ohneKommentar(lies('app/namen.js'));
ok(!/Funkel(s)? (spricht|nennt|kennt|ist das Einhorn|sagt)|Das sagt Funkel|Spricht Funkel/.test(namen), 'namen.js: kein festes „Funkel“ in Texten');
ok(/function wer\(/.test(namen) && /function werText\(/.test(namen) && /function stimmeDa\(/.test(namen), 'namen.js: Figur, Beschreibung und Stimme aus dem Thema');
const party=ohneKommentar(lies('app/party.js'));
ok(/namenStimme\(tour\)/.test(party), 'party.js: Schritt „… kennt …“ nur mit Stimme');

// 4. App-Logik ohne Browser: stimmeDa / namenStimme
const stimmeDa=new Function('return '+namen.match(/function stimmeDa\([\s\S]*?\n/)[0].trim())();
ok(stimmeDa('einhorn', ein) && stimmeDa('piraten', pir) && !stimmeDa('piraten', {namenSaetze:{}}), 'stimmeDa: Einhorn ja, Piraten ja, ohne Stimme nein');
ok(stimmeDa('piraten', {namenSaetze:{stimme:'AbCdEf1234567890'}}), 'stimmeDa: mit Stimme ja');
const ns=new Function('return '+party.match(/function namenStimme\([\s\S]*?\n/)[0].trim())();
ok(ns(ein) && ns(pir) && !ns({id:'piraten', namenSaetze:{}}) && ns(undefined), 'namenStimme: Einhorn ja, Piraten ja, ohne Stimme nein, ohne Tour wie bisher');

// 5. Jede freigeschaltete Schatzsuche kennt das Kind (UNICORN-379, HPM-2: gleiche Möglichkeiten in allen Schatzsuchen)
//    Ausnahme nur mit Ticket. Detektiv ist noch „bald“ und bekommt die Sätze beim eigenen Bau.
const AUSNAHMEN={};   // z. B. {thema: 'UNICORN-123'}
const katalog=JSON.parse(lies('app/themen/index.json')).themen.filter(t=>t.status==='verfuegbar' && t.tour);
ok(katalog.length>=4, 'Katalog: mindestens vier freigeschaltete Schatzsuchen mit Tour');
Object.entries(AUSNAHMEN).forEach(([th,tk])=>ok(/^[A-Z]+-\d+$/.test(tk), 'Ausnahme '+th+' mit Ticket'));
const VERBOTEN=/\b(Held|Heldin|Helfer|Helferin|Junge|Mädchen|lieber|liebe|Prinz|Prinzessin|Ritterin|Forscherin)\b/;
for(const k of katalog){
  if(AUSNAHMEN[k.id]){ ok(true, k.id+': Ausnahme ('+AUSNAHMEN[k.id]+')'); continue; }
  const t=JSON.parse(lies('app/'+k.tour)), v=t.namenSaetze;
  ok(K.vorlagenOk(v), k.id+': Namens-Sätze gültig');
  if(!K.vorlagenOk(v)) continue;
  ok(v.stellen.map(s=>s.id).join()==='gruss,schatz,abschied', k.id+': dieselben drei Stellen wie im Spiel');
  ok(v.stellen.every(s=>s.varianten.length>=2 && s.varianten.length<=3), k.id+': je Stelle 2–3 Varianten');
  ok(v.stellen.every(s=>s.varianten.every(x=>!VERBOTEN.test(x.split('{name}').join('')))), k.id+': neutral zum Kind');
  ok(!!v.alter && v.alter.nach==='schatz', k.id+': Alters-Satz nach dem Schatz');
  ok(stimmeDa(k.id, t) && ns(t), k.id+': App erkennt die Stimme (Karte und Schritt „… kennt …“)');
  if(k.id!=='einhorn'){
    const rollen=JSON.parse(lies(t.stimmen.rollen)), live=t.stimmen.live.rolle;
    ok(ersatzOk(rollen.figuren[live]) && v.stimme===stimmeSoll(rollen.figuren[live]), k.id+': Namens-Sätze mit der Stimme von '+live+(rollen.figuren[live].ersatz?' (Übergang, '+rollen.figuren[live].ersatz.ticket+')':''));
    const h=(t.figuren||[]).find(f=>f.rolle==='Hauptfigur')||{};
    ok(typeof v.wer==='string' && v.wer.includes(h.name.split(' ').pop()), k.id+': „wer“ beschreibt '+h.name);
  }
  ok(!v.pronomen || v.pronomen==='sie' || v.pronomen==='er', k.id+': pronomen „er“ oder „sie“');
}
const dino=JSON.parse(lies('app/themen/dino/tour.json'));
ok(dino.namenSaetze && dino.namenSaetze.pronomen==='sie', 'Dino: Professorin Knochenfeld ist „sie“');
ok(/function er\(/.test(namen) && !/'<p>Er nennt/.test(namen) && !/was er sagt/.test(namen), 'namen.js: „er“ oder „sie“ aus dem Thema');
ok(/function er\(tour\)/.test(party) && !/den Namen: Er sagt/.test(party), 'party.js: „Er“ oder „Sie“ aus dem Thema');

console.log(fehler?fehler+' Fehler':'Alles ok');
process.exit(fehler?1:0);
