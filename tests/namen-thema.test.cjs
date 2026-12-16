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
const srv=lies('server/functions/namen/index.ts');
ok(/function stimmeFuer\(/.test(srv), 'Server: Stimme je Thema (stimmeFuer)');
ok(!/K\.schluessel\(STIMME/.test(srv) && /K\.schluessel\(stimme,/.test(srv), 'Server: Speicher-Schlüssel mit der Stimme des Themas');
ok(/sprechen\(x\.sprechen, key, stimme\)/.test(srv) && /\$\{stimme\.voice_id\}/.test(srv), 'Server: ElevenLabs mit der Stimme des Themas');
ok(/thema === 'einhorn' \? STIMME : null/.test(srv), 'Server: Einhorn ohne Angabe bleibt Funkel, andere Themen ohne Stimme: keine Sätze');
ok(/nicht eingerichtet/.test(srv.split('stimmeFuer(p.thema')[1]||''), 'Server: ohne Stimme Antwort „nicht eingerichtet“');
ok(lies('app/namen-kern.js')===lies('server/functions/namen/namen-kern.js'), 'Kern für App und Server gleich');

// 2. Vorlagen beider Themen
ok(K.vorlagenOk(ein.namenSaetze) && typeof ein.namenSaetze.wer==='string' && /Funkel/.test(ein.namenSaetze.wer), 'Einhorn: Vorlagen gültig, „wer“ beschreibt Funkel');
ok(ein.namenSaetze.stimme===undefined, 'Einhorn: keine eigene Stimme eingetragen (bleibt Funkel, Speicher gültig)');
const V=pir.namenSaetze;
ok(K.vorlagenOk(V), 'Piraten: Vorlagen gültig');
ok(V.stellen.map(s=>s.id).join()==='gruss,schatz,abschied', 'Piraten: dieselben drei Stellen wie im Spiel (n.gruss, n.schatz, n.abschied)');
ok(V.stellen.every(s=>s.varianten.length>=2 && s.varianten.length<=3), 'Piraten: je Stelle 2–3 Varianten');
ok(V.stellen.every(s=>s.varianten.every(t=>!/\b(Held|Heldin|Helfer|Helferin|Junge|Mädchen|lieber|liebe|Einhorn|Regenbogen|Funkel|Pirat|Matrose)\b/.test(t))), 'Piraten: neutral, nichts vom Einhorn');
ok(V.alter && V.alter.varianten.every(t=>t.includes('{alter}') && !t.includes('{name}')), 'Piraten: Alters-Satz ohne Namen');
ok(/Kringel/.test(V.wer||''), 'Piraten: „wer“ beschreibt Käpt’n Kringel');
ok(V.stimme===JSON.parse(lies('stimmen/rollen-piraten.json')).figuren.kringel.voice_id, 'Piraten: Namens-Sätze mit derselben Stimme wie Kringels Aufnahmen');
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

console.log(fehler?fehler+' Fehler':'Alles ok');
process.exit(fehler?1:0);
