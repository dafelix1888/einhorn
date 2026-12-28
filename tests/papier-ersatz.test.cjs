// Auf Papier verspricht nichts, was es ohne Tablet nicht gibt (UNICORN-496, Felix 28.12.: „wie funktioniert das mit dem Nebel?“; HPM-2 F7 Punkt 7, A13).
// Für alle vier Schatzsuchen, draußen mit Wegkarten und drinnen ohne:
//  1. Merkspiel: Nebel (Einhorn, Piraten) und Sand (Dino) machen die Kinder selbst, mit den Händen vor den Augen. Erst dann wird gemischt.
//     Beim Ritter klappt das Buch zu: Die Karte wird umgedreht.
//  2. Geräusche: Steht im Vorlesetext „Hört ihr …“, sagt eine Zeile „Für euch“ vorher oder gleich dabei, wer das Geräusch macht.
//  3. Was wegläuft, liegt nicht mehr da; was mitkommt, wird getragen; was gezeigt wird, liegt schon da, wenn darüber gesprochen wird.
//  4. Wer bekommt welche Karte: draußen die Kinder die Wegkarten, die große Karte ist für Erwachsene. Drinnen gibt es keine Wegkarten, da bekommt ein Kind die Karte.
//  5. Urkunde: je Kind ein ganzes Blatt A4, mit Platz für den Namen.
const fs=require('fs'), path=require('path'), A=path.join(__dirname,'..','app'), PK=require('../app/papier-kern.js');
const J=p=>JSON.parse(fs.readFileSync(path.join(A,p),'utf8'));
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const P=[[0,0],[.0012,.0009],[.0008,.0024],[.0019,.0036],[.0031,.003],[.0036,.0047],[.0049,.0052]].map(([a,b])=>[53.55+a, 9.99+b]);
const PLAN={kinder:5, start:{lat:P[0][0],lng:P[0][1]}, stationen:P.map(([lat,lng])=>({lat,lng})), route:P};
const KARTE={einhorn:'Schatzkarte', piraten:'Seekarte', dino:'Schatzkarte', ritter:'Schatzkarte'};
const vor=(t, a, b)=>{ const i=t.search(a), j=t.search(b); return i>=0 && j>i; };

for(const id of Object.keys(KARTE)) for(const ort of ['a','c']){
  const wo=id+(ort==='a' ? ' draußen' : ' drinnen'), tour=J('themen/'+id+'/tour.json'), papier=J('themen/'+id+'/papier.json');
  const l=PK.blaetter(tour, papier, {ort, plan:ort==='a' ? PLAN : null, thema:id}), S=l.filter(b=>b.teil==='stationen').map(b=>PK.klartext(b.html)), erw=PK.klartext(l.find(b=>b.teil==='erwachsene').html), alles=S.join(' ');

  // 1. Merkspiel
  const m={einhorn:[4,'Nebel','Haltet die Spur mit der Pfote hoch'], piraten:[2,'Nebel','Haltet die Karte „Krone“ hoch'], dino:[2,'Sand','Haltet die Karte „Rund und riesig“ hoch']}[id];
  if(m){ const s=S[m[0]];
    ok(/und alle machen die Augen zu!/.test(s) && vor(s, new RegExp(m[2]), /Alle halten sich die Hände vor die Augen/) && vor(s, /Hände vor die Augen/, /Mischt die/) && vor(s, /Mischt die/, new RegExp('Der '+m[1]+' ist weg, Augen auf!')), wo+': '+m[1]+' = Hände vor die Augen, dann mischen, dann „Augen auf!“');
    ok(!/Nebel ist da|Sand ist da/.test(alles), wo+': kein Nebel und kein Sand, den niemand sieht');
  } else ok(vor(S[2], /Ruperts Rezept“ hoch/, /dreht sie um: Das Buch ist zu/), wo+': Buch zu = Karte umdrehen');

  // 2. Geräusche: jedes „Hört ihr“ hat jemanden, der es macht
  const ton=/Klappert dabei leise|[Pp]iepst (immer wieder|dabei|noch einmal)|Schnurrt leise/;
  l.filter(b=>b.teil==='stationen').forEach((b, i)=>{ const t=PK.klartext(b.html); if(/Hört ihr/.test(t)) ok(ton.test(t), wo+', Karte '+(i+1)+': „Hört ihr …“, und es steht da, wer das Geräusch macht'); });

  // 3. Dinge, die sich in der Geschichte bewegen
  if(id==='piraten'){
    ok(vor(S[5], /Steckt jetzt heimlich die Karte „Krabbe“ ein/, /Aber sie läuft weg/), wo+': Die Krabbe läuft weg, ihre Karte ist vorher eingesteckt');
    ok(vor(S[3], /Legt Möwe, Papagei und Fisch Flossi nebeneinander hin/, /Drei Verdächtige!/), wo+': Die Verdächtigen liegen da, bevor von ihnen die Rede ist');
    ok(vor(S[4], /Den Felsen gibt es nur in der Geschichte/, /Ladet die Kanone!/), wo+': Der Felsen wird den Erwachsenen vorher erklärt');
    ok(vor(S[6], /Legt das Blatt zum Zusammenlegen hin/, /Seht ihr das große X\?/), wo+': erst zusammenlegen, dann das X suchen');
  }
  if(id==='dino') ok(/Ein anderes trägt Mama Langhals/.test(S[5]) && /Mama Langhals kommt daneben/.test(S[6]), wo+': Mama Langhals kommt mit ans Nest');
  if(id==='ritter') ok(!/Im Licht liegt mein Schatz/.test(S[6]) && /ganz in der Nähe liegt mein Schatz/.test(S[6]), wo+': kein Licht versprochen, das es nicht gibt');

  // 4. Karten
  const kn=KARTE[id], karte=PK.klartext(l.find(b=>b.teil==='schatzkarte').html), wege=l.filter(b=>b.teil==='wege').length;
  if(ort==='a'){
    ok(wege===3 && /Für Erwachsene: eure ganze Route/.test(karte) && new RegExp('Die '+kn+' ist für euch').test(erw), wo+': Die '+kn+' ist für Erwachsene, das steht auf ihr und auf dem Blatt für Erwachsene');
    ok(!new RegExp('Kind (bekommt|trägt) die '+kn).test(alles+erw) && /Jetzt bekommen die Kinder Wegkarte 1/.test(S[0]) && [1,2,3,4,5,6].every(n=>erw.includes('Wegkarte '+n)), wo+': Die Kinder bekommen die Wegkarten, jede steht in der Tabelle');
  } else ok(!wege && !/Für Erwachsene: eure/.test(karte) && new RegExp('Ein Kind bekommt die '+kn).test(S[0]) && !/Wegkarte/.test(alles+erw), wo+': ohne Wegkarten bekommt ein Kind die '+kn);
  ok(!/<div class="pp-euch"><span class="pp-marke">Für euch<\/span><dl><\/dl>/.test(l.map(b=>b.html).join('')), wo+': kein leerer Kasten „Für euch“');

  // 5. Urkunden
  const u=l.filter(b=>b.teil==='urkunden');
  ok(u.length===(ort==='a' ? 5 : tour.kinder.standard) && u.every(b=>b.format==='A4' && /data-format="A4"/.test(b.html) && (b.html.match(/class="pp-urk-name"/g)||[]).length===1 && b.html.includes(tour.texte.urkunde.slice(0,20))), wo+': Urkunden, je Kind ein Blatt A4 ('+u.length+')');
  ok(!/Urkunden (ausschneiden|auseinander)|und Urkunden/.test(erw), wo+': Urkunden müssen nicht mehr geschnitten werden');
}
console.log(f ? '\n'+f+' FEHLER' : '\nPapier ohne Lücken: alles grün'); process.exit(f?1:0);
