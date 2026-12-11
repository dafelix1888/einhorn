// Anpassen mit Leitplanken: Kern (UNICORN-13). Läuft ohne Browser.
// Prüft die Grenzen aus dem Ticket, dass Rätsel, Reihenfolge, Material und Sicherheit fest bleiben, und die Kostenseite.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const wurzel=path.join(__dirname,'..');
require(path.join(wurzel,'app/anpassen-kern.js'));
const K=globalThis.AnpassenKern;
const tour=JSON.parse(fs.readFileSync(path.join(wurzel,'app/themen/einhorn/tour.json'),'utf8'));
const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const satz=(station,feld,text,figur)=>({station,feld,text,figur});
const hat=(r,teil)=>r.fehler.some(f=>f.includes(teil));

// Grenzen aus dem Ticket
ok(K.PAKET===3 && K.MAX_STATIONEN===3 && K.MAX_FIGUREN===2 && K.MAX_ZEICHEN===2000 && K.MAX_BONUS===2 && K.FREI_KORREKTUREN===2, 'Grenzen wie im Ticket: 3 Neuerzeugungen, 3 Stationen, 2 Figuren, 2.000 Zeichen, 2 Bonus-Stationen, 2 freie Korrekturen');

// Wunsch der Eltern
ok(K.pruefeWunsch('  ')!=='' , 'Leerer Wunsch wird abgelehnt');
ok(K.pruefeWunsch('Funkel soll an der zweiten Station von unserem Hund Bello erzählen.')==='', 'Kurzer Wunsch geht');
ok(K.pruefeWunsch('a'.repeat(K.WUNSCH_LAENGE))==='' && K.pruefeWunsch('a'.repeat(K.WUNSCH_LAENGE+1))!=='', 'Wunsch höchstens so lang wie eine kurze Nachricht');

// Zählen
ok(K.uebrig({})===3 && K.uebrig({neu:1})===2 && K.uebrig({neu:3})===0 && K.uebrig({neu:9})===0, 'Paket: 3 Neuerzeugungen, nie unter null');
ok(K.korrekturenUebrig({})===2 && K.korrekturenUebrig({korrekturen:2})===0, 'Zwei Korrekturen sind frei');
ok(K.bonusUebrig({bonus:1})===1 && K.bonusUebrig({bonus:2})===0, 'Bonus-Stationen: höchstens 2 je Party');

// Eine gültige Änderung
const gut={saetze:[satz(1,'say','Oh nein, schaut in den Spiegel! Die Erdbeeren sind ganz blau geworden.','funkel')]};
const r1=K.pruefeAenderung(tour, gut, {});
ok(r1.ok && r1.umfang.stationen===1 && r1.umfang.figuren===1 && r1.umfang.zeichen===gut.saetze[0].text.length, 'Ein neuer Satz an einer Station geht, Umfang wird gezählt');
const neu=K.anwenden(tour, gut, {});
ok(neu && neu.stationen[1].say===gut.saetze[0].text && tour.stationen[1].say!==gut.saetze[0].text, 'Anwenden ändert nur die Kopie');

// Fest bleibt alles andere: Tour ohne die gesprochenen Sätze ist vorher und nachher gleich
const ohne=t=>{ const k=JSON.parse(JSON.stringify(t)); k.stationen.forEach(s=>K.FELDER.forEach(f=>delete s[f])); delete k.bonus; return k; };
ok(gleich(ohne(neu), ohne(tour)), 'Reihenfolge, Rätsel, Material und Sicherheit sind nach dem Anwenden unverändert');
ok(neu.stationen.map(s=>s.name).join()===tour.stationen.map(s=>s.name).join(), 'Reihenfolge der Stationen bleibt');
for(const feld of ['kind','task','go','title','ort','planer','digital','name','dann']){
  const r=K.pruefeAenderung(tour, {saetze:[satz(1,feld,'Neu')]}, {});
  ok(!r.ok && hat(r,'bleiben, wie sie sind'), 'Feld „'+feld+'“ lässt sich nicht ändern');
}
ok(K.anwenden(tour, {saetze:[satz(1,'kind','quiz')]}, {})===null, 'Ungültige Änderung wird nicht angewendet');
ok(!K.pruefeAenderung(tour, {saetze:[satz(99,'say','Neu')]}, {}).ok && !K.pruefeAenderung(tour, {saetze:[satz(1.5,'say','Neu')]}, {}).ok, 'Station, die es nicht gibt, wird abgelehnt');
ok(!K.pruefeAenderung(tour, {saetze:[satz(1,'say','   ')]}, {}).ok, 'Leerer Satz wird abgelehnt');
ok(!K.pruefeAenderung(tour, {saetze:[satz(1,'say','Eins'),satz(1,'say','Zwei')]}, {}).ok, 'Derselbe Satz zweimal wird abgelehnt');
ok(!K.pruefeAenderung(tour, {}, {}).ok, 'Leere Änderung wird abgelehnt');
ok(hat(K.pruefeAenderung(tour, {saetze:[satz(1,'say','Hallo','drache')]}, {}),'Figur'), 'Figur, die es nicht gibt, wird abgelehnt');
ok(hat(K.pruefeAenderung(tour, {saetze:[satz(1,'say','Hallo {name}!')]}, {}),'Platzhalter'), 'Neuer Platzhalter im Satz wird abgelehnt');

// Leitplanken je Wunsch
const vier={saetze:[0,1,2,3].map(i=>satz(i,'say','Neu'))}, drei={saetze:[0,1,2].map(i=>satz(i,'say','Neu'))};
ok(K.pruefeAenderung(tour, drei, {}).ok && hat(K.pruefeAenderung(tour, vier, {}),'Stationen'), 'Drei Stationen gehen, vier nicht');
const lang={saetze:[satz(1,'say','a'.repeat(1200)),satz(2,'say','b'.repeat(801))]}, knapp={saetze:[satz(1,'say','a'.repeat(1200)),satz(2,'say','b'.repeat(800))]};
ok(K.pruefeAenderung(tour, knapp, {}).ok && hat(K.pruefeAenderung(tour, lang, {}),'Zeichen'), '2.000 gesprochene Zeichen gehen, 2.001 nicht');
const t3=JSON.parse(JSON.stringify(tour)); t3.figuren=t3.figuren.concat([{id:'dritte',name:'Dritte'}]);
const dreiFig={saetze:[satz(0,'say','A',t3.figuren[0].id),satz(1,'say','B',t3.figuren[1].id),satz(2,'say','C','dritte')]};
ok(hat(K.pruefeAenderung(t3, dreiFig, {}),'Figuren'), 'Drei Figuren in einem Wunsch gehen nicht');
ok(hat(K.pruefeAenderung(tour, gut, {neu:3}),'aufgebraucht'), 'Aufgebrauchtes Paket: kein weiterer Wunsch');

// Bonus-Stationen
const bonus=n=>({bonus:Array.from({length:n},(_,i)=>({titel:'Bonus '+(i+1), text:'Hier wartet noch eine kleine Überraschung.', figur:'funkel'}))});
ok(K.pruefeAenderung(tour, bonus(2), {}).ok && hat(K.pruefeAenderung(tour, bonus(3), {}),'Bonus'), 'Zwei Bonus-Stationen gehen, drei nicht');
ok(hat(K.pruefeAenderung(tour, bonus(1), {bonus:2}),'Bonus'), 'Dritte Bonus-Station über mehrere Wünsche geht nicht');
ok(!K.pruefeAenderung(tour, {bonus:[{titel:'', text:'x'}]}, {}).ok, 'Bonus-Station ohne Namen wird abgelehnt');
const mitBonus=K.anwenden(tour, bonus(1), {});
ok(mitBonus.bonus.length===1 && mitBonus.stationen.length===tour.stationen.length && gleich(mitBonus.stationen, tour.stationen), 'Bonus-Station steht neben den Stationen, die 7 Stationen bleiben');

// Prüfung durch die Eltern und Verbuchen
const u=K.unterschiede(tour, {saetze:gut.saetze, bonus:bonus(1).bonus});
ok(u.length===2 && u[0].alt===tour.stationen[1].say && u[0].neu===gut.saetze[0].text && u[0].titel===tour.stationen[1].title && u[1].bonus===true && u[1].alt==='', 'Unterschiede: alt und neu je Satz, Bonus-Station ohne „alt“');
ok(gleich(K.verbuchen({neu:1,bonus:0,korrekturen:2}, bonus(1)), {neu:2,bonus:1,korrekturen:0}), 'Verbuchen: eine Neuerzeugung weniger, Bonus gezählt, Korrekturen wieder frei');

// Kostenseite (Vorgabe Strategist: 0,30 bis 0,60 € je Wunsch, Marge über 70 %). Sätze und Preis sind hier nur Annahmen für die Rechnung, entschieden wird in STRAT-8.
const p={jeZeichen:0.00025, kiJeAnfrage:0.03};
const voll=K.kostenWunsch(2000, 2, p);
ok(voll>=0.30 && voll<=0.60, 'Teuerster Wunsch liegt in der Spanne des Strategist ('+voll.toFixed(2)+' €)');
ok(K.kostenWunsch(5000, 9, p)===voll, 'Kosten sind durch die Leitplanken gedeckelt');
const m=K.marge(Object.assign({preis:14.99, mwst:0.19, gebuehrAnteil:0.015, gebuehrFest:0.25}, p));
ok(m.anteil>0.70, 'Marge im teuersten Fall über 70 % ('+Math.round(m.anteil*100)+' %, bleibt '+m.bleibt.toFixed(2)+' €)');
ok(!/\d+,\d\d\s*€/.test(fs.readFileSync(path.join(wurzel,'app/anpassen-kern.js'),'utf8')), 'Kein Preis im Kern (Preise entscheidet STRAT-8)');

console.log(fehler ? fehler+' Fehler' : 'Alles grün');
process.exit(fehler?1:0);
