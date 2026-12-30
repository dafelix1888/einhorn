// Baut die Startseite (UNICORN-540): start/index.html und /index.html (dieselbe Seite plus „Weiche“).
//   node tools/startseite.cjs            schreibt beide Dateien
//   node tools/startseite.cjs --pruefen  schreibt nichts, Ausgang 1, wenn sie nicht zum Stand der Daten passen (tests/startseite.test.cjs)
// Die vier Plätze bestimmt Felix (30.12.2026): app/themen/index.json, „startseite“, in dieser Reihenfolge. Es sind immer vier, egal wie viele
// Geschichten es gibt; alle anderen stehen unter „Alle Abenteuer“ (/app/#/alle).
// Text: tools/startseite/vorlage.html, Szenen: tools/startseite/welten.cjs. Alter, Preis-Wort, Zeiten und Kosten kommen aus den Daten der Schatzsuchen.
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const WELTEN=require('./startseite/welten.cjs'), Steckbrief=require(W('app/steckbrief.js'));
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console}; vm.runInNewContext(R('app/party.js'), box);

const spanne=l=>{ const a=Math.min(...l), b=Math.max(...l); return a===b ? String(a) : a+' bis '+b; };
const liste=l=>l.length<2 ? l.join('') : l.slice(0,-1).join(', ')+' und '+l[l.length-1];
const zeit=s=>{ s=Math.round(s); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

function bauen(){
  const idx=J('app/themen/index.json'), ids=idx.startseite||[];
  if(ids.length!==4 || new Set(ids).size!==4) throw new Error('app/themen/index.json: „startseite“ braucht genau vier verschiedene Geschichten');
  const l=ids.map(id=>{ const t=idx.themen.find(x=>x.id===id), w=WELTEN[id];
    if(!t || t.status!=='verfuegbar') throw new Error(id+': noch nicht spielbar, gehört nicht auf die Startseite');
    if(!w) throw new Error(id+': hat noch keine Szene in tools/startseite/welten.cjs');
    return Object.assign({id, t, s:Steckbrief.schatzsuche(box.Party, J('app/themen/'+id+'/tour.json'), t)}, w); });

  const planer=w=>'/app/planer.html?thema='+w.id+'&amp;ziel=wahl';
  const karten=l.map((w,n)=>`<a class="karte-wahl" href="#${w.id}" data-welt="${w.id}" data-geschichte="${w.id}" data-ziel="geschichte" data-ort="oben" style="--n:${n};--hoch:${w.hoch};--tiefe:${w.tiefe}"><span class="boden" style="background-image:url(/start/welten/klein-${w.id}.webp)"></span><span class="wer"><img src="${w.figur}" alt="" decoding="async">${w.helm ? `<img class="helmchen" src="${w.helm}" alt="" decoding="async">` : ''}</span><strong>${w.kurz}</strong><span class="pfeil"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span></a>`).join('\n');
  const welten=l.map(w=>`<section class="welt" id="${w.id}" data-welt="${w.id}" data-abschnitt="${w.id}" data-name="${w.name}" data-figur="${w.figur}" data-film="/app/${w.t.trailer}" data-filmbild="/app/${w.t.trailerBild}">
<div class="buehne"><div class="grund"></div>
${w.szene}
<div class="worte"><div data-t="a"><h2>${w.t.titel}</h2><p>${w.satz}</p></div><div data-t="b"><p class="gross">${w.mitte}</p></div><ul data-t="c" class="tun" aria-label="Was die Kinder machen">${w.tun.map(x=>`<li>${x}</li>`).join('')}</ul></div>
</div></section>`).join('\n');
  const zeilen=l.map(w=>`<div class="zeile" data-welt="${w.id}"><img src="${w.figur}" alt="" loading="lazy" decoding="async"><a class="ganz" href="/${w.id}/" data-ziel="landing" data-geschichte="${w.id}" data-ort="ende"><b>${w.kurz}</b><small>Mehr dazu</small></a><a class="knopf-gelb" href="${planer(w)}" data-ziel="route" data-geschichte="${w.id}" data-ort="ende" aria-label="Route planen: ${w.t.titel}">Route planen</a></div>`).join('\n');

  const alter=l.map(w=>w.s.fuer.alter), kinder=l.map(w=>w.s.fuer.kinder), vorerst=l.filter(w=>/^vorerst/i.test(w.t.preis));
  const grob=l.map(w=>({w, e:w.s.kosten.grob[1]})).sort((a,b)=>a.e-b.e), teuer=grob[3].e>grob[2].e*1.5 ? grob.pop() : null;   // eine deutlich teurere Geschichte steht für sich
  const unten=Math.floor(Math.min(...grob.map(x=>x.w.s.kosten.spanne[1]))/10)*10, oben=Math.max(...grob.map(x=>x.e));
  const alterText=Math.min(...alter.map(a=>a[0]))+' bis '+Math.max(...alter.map(a=>a[1]));
  const zeiten=[[l.map(w=>w.s.aufwand.planenMin),'Adresse eintippen','Der Planer legt die Route.'],
    [l.map(w=>w.s.aufwand.papier.vorbereiten[0]),'Ausdrucken und ausschneiden','Schatzkarte, Wegkarten und alles zum Vorlesen.'],
    [l.map(w=>w.s.aufwand.ablaufenMin),'Ablaufen und verstecken','Einmal die Strecke gehen und alles an seinen Platz legen.'],
    [l.map(w=>w.s.dauer.minuten),'Schatzsuche mit den Kindern','Sieben Stationen, ab eurer Haustür.']];
  const vorn=l.slice(-1).concat(l.slice(0,-1)).filter(w=>w.id!==l[1].id).concat(l[1]);   // der zweite Platz liegt vorn im Fächer

  const W2={ ALTER:alterText, APP:vorerst.length ? 'App vorerst kostenlos.' : 'App kostenlos.', TRAILER:zeit(J('start/trailer.json').sekunden), KARTEN:karten, WELTEN:welten, LISTE:zeilen,
    FAECHER:vorn.map(w=>`<img src="/${w.id}/muster-karte.webp" alt="Muster der ${w.t.druckkarte||'Schatzkarte'}: ${w.t.titel}" width="1588" height="1124" loading="lazy" decoding="async">`).join(''),
    ZEIT:zeiten.map((z,i)=>`<li data-nr="${i+1}"><b>${spanne(z[0])} Minuten</b><strong>${z[1]}</strong><span>${z[2]}</span></li>`).join('\n'),
    KOSTEN:'rund '+(unten===oben ? oben : unten+' bis '+oben)+'&nbsp;€'+(teuer ? ', '+teuer.w.beim+' bis rund '+teuer.e+'&nbsp;€' : ''),
    APPSATZ:!vorerst.length ? 'Auch die App ist kostenlos.' : vorerst.length===l.length ? 'Auch die App ist vorerst kostenlos.' : 'Auch die App ist kostenlos, bei '+liste(vorerst.map(w=>w.name))+' vorerst.',
    ALTERSATZ:'Für Kinder von '+alterText+' Jahren. Mitmachen können '+Math.min(...kinder.map(k=>k[0]))+' bis '+Math.max(...kinder.map(k=>k[1]))+' Kinder.' };
  const seite=R('tools/startseite/vorlage.html').replace(/\{\{([A-Z0-9]+)\}\}/g,(m,k)=>{ if(!(k in W2)) throw new Error('Unbekannter Platzhalter '+m); return W2[k]; });
  const weiche=R('tools/startseite/weiche.html'), marke='<meta charset="utf-8">\n'; if(seite.split(marke).length!==2) throw new Error('Platz für die Weiche fehlt');
  return {'start/index.html':seite, 'index.html':seite.replace(marke, ()=>marke+weiche)};
}
module.exports={bauen};
if(require.main===module){
  const neu=bauen(), nur=process.argv.includes('--pruefen'); let alt=0;
  for(const [f,t] of Object.entries(neu)){ const da=fs.existsSync(W(f)) && R(f)===t; if(nur){ if(!da){ alt++; console.log(f+' passt nicht zum Stand der Daten: node tools/startseite.cjs'); } } else if(!da){ fs.writeFileSync(W(f), t); console.log(f+' geschrieben'); } }
  if(nur && !alt) console.log('Startseite ist aktuell'); process.exit(alt ? 1 : 0);
}
