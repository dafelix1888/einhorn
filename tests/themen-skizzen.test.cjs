// Skizzen für neue Themen (UNICORN-271, Detektiv UNICORN-325): Dino, Drache und Detektiv, je 7 Stationen, gleich in drei Varianten.
// Geprüft: Aufbau vollständig, jede Station hat „echt“ und „digital“, digitale Fassung nennt nichts
// zum Kaufen oder Basteln, gesprochene Sätze ohne Ziffern, Wortliste, Stand in der Themenliste.
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const katalog=JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8'));
const ALT=/Schnitzeljagd|iPad|Einkaufsliste|Bestellliste|Bastelliste|Elternbereich|Probelauf|Spiel-Gerät|Gratis/;
const DING=/kaufen|gekauft|basteln|drucken|schneiden|Sticker|Kreide|Kochlöffel|Filz|Goldtaler|Pompon|Glasstein|Wollfaden|Wollknäuel|Spiel-Keks/i;
for(const id of ['dino','ritter','detektiv']){
  const datei='docs/'+id+'/drehbuch-skizze.md';
  ok(fs.existsSync(path.join(R,datei)), id+': Skizze liegt in '+datei);
  const s=fs.readFileSync(path.join(R,datei),'utf8');
  const e=katalog.themen.find(t=>t.id===id);
  ok(e && e.status===(id==='dino'?'verfuegbar':'bald'), id+': Stand in der Themenliste stimmt (Dino freigeschaltet mit UNICORN-283, die anderen „bald“)');
  ok(e && s.includes('| Titel | '+e.titel+' '), id+': Titel wie im Teaser');
  for(const u of ['## Die drei Varianten','## Figuren','## Die 7 Stationen','## Material je Variante', s.includes('\n## Entschieden (Strategist') ? '## Entschieden (Strategist, 18. Dezember 2026, UNICORN-325)' : '## Offene Punkte für Strategist'])
    ok(s.includes('\n'+u+'\n'), id+': Abschnitt „'+u.slice(3)+'“');
  for(const v of ['| Voll digital |','| Komplett-Kauf |','| Mischung |']) ok(s.includes(v), id+': Variante '+v.replace(/\|/g,'').trim());
  const teile=s.split(/\n### /).slice(1).filter(t=>/^[1-7] /.test(t));
  ok(teile.length===7 && teile.map(t=>t[0]).join('')==='1234567', id+': 7 Stationen in Reihenfolge');
  for(const t of teile){
    const nr=t[0];
    ok(/\*\*Echt( und digital gleich)?:\*\*|nur \*\*echt:\*\*/.test(t) && /\*\*Digital:\*\*|\*\*Echt und digital gleich:\*\*/.test(t), id+' Station '+nr+': Fassung „echt“ und „digital“');
    const dig=(t.match(/\*\*Digital:\*\*[^\n]*/g)||[]).map(x=>x.split('**Echt:**')[0]).join(' ');
    ok(!DING.test(dig), id+' Station '+nr+': „digital“ nennt nichts zum Kaufen oder Basteln'+(DING.test(dig)?' ('+dig.match(DING)[0]+')':''));
  }
  const gesprochen=(teile.join('\n').match(/„[^“]*“/g)||[]).join(' ');
  ok(gesprochen.length>500 && !/\d/.test(gesprochen), id+': keine Ziffer in den gesprochenen Sätzen der Stationen');
  ok(!ALT.test(s), id+': Wortliste eingehalten'+(ALT.test(s)?' ('+s.match(ALT)[0]+')':''));
  ok(/Ein Schatz von zu Hause ist nur ein Tipp für die Eltern/.test(s), id+': gutes Ende ohne Gegenstand (Strategist, 7.12.)');
  ok(!/Tablet oder Handy/.test(s), id+': nur „Tablet“, nie „Tablet oder Handy“ (Strategist, 7.12.)');
  if(id==='detektiv'){   // UNICORN-325: ohne Lesen, niemand wird bloßgestellt, keine fremden Detektive
    ok(!/Sherlock|Watson|Conan|Fragezeichen|\?\?\?|TKKG|Emil/i.test(s), 'detektiv: eigene Figuren, keine fremden Marken');
    ok(/spielbar ohne Lesen/.test(s) && !/(Kinder|Detektive) lesen/.test(teile.join('\n')), 'detektiv: keine Station braucht Lesen');
    ok(/Allergie/.test(s), 'detektiv: Hinweis auf Allergien bei echten Keksen');
  }
  if(id==='ritter'){   // Vorgaben von Strategist für den Bau (UNICORN-279)
    ok(/### 6 Die schlafende Burg-Katze/.test(s) && !/Rumpel|schnarch/.test(teile.join('\n')), 'ritter Station 6: die schlafende Burg-Katze, kein Riese');
    ok(!/kitzel/i.test(teile.join('\n')) && /Quatsch-Tanz/.test(s) && /Tiergeräusche/.test(s), 'ritter Finale: Grimassen, Quatsch-Tanz, Tiergeräusche, kein Kitzeln');
    ok(/\| Kochtopf als Kessel \|[^\n]*\| von zu Hause, ohne Basteln \|/.test(s), 'ritter Material: Der Kessel ist der Kochtopf von zu Hause');
  }
}
console.log(fehler? fehler+' Fehler':'Themen-Skizzen: alles grün');
process.exit(fehler?1:0);
