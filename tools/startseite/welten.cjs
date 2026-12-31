// Die Szenen der Startseite (UNICORN-540). Je Geschichte: kurze Namen, Lage der Figur auf der Karte oben und das Bild der großen Szene.
// Bewegt werden sie in start/start.js (SZENEN), Farben stehen in app/basis.css ([data-seite="start"] [data-welt="…"]).
// Neue Geschichte für die Startseite: hier, in SZENEN und in basis.css eintragen, Karten-Hintergrund start/welten/klein-<id>.webp dazu,
// dann die vier Plätze in app/themen/index.json („startseite“) setzen und node tools/startseite.cjs ausführen.
'use strict';
const T='/app/themen/', W='/start/welten/';
const bild=(src, alt, mehr)=>`<img src="${src}" alt="${alt||''}" loading="lazy" decoding="async"${mehr||''}>`;
const lid=(src, l, o, b, h)=>`<b class="lid" style="--l:${l}%;--o:${o}%;--b:${b}%;--h:${h}%;background-image:url(${src})"></b>`;
// Seekarte in sieben Fetzen: Lage in Prozent der Karte (links, oben, breit, hoch)
const FETZEN=[[0,0,34.417,49.352],[31.583,0,38.167,49.706],[63.583,0,36.417,52.65],[0,46.643,35.75,53.357],[21.667,35.218,39.333,64.782],[38.417,45.819,39.917,54.181],[70.917,45.936,29.083,54.064]];
// Dino-Spuren: Mitte in Prozent der Bühne, Größe, Drehung. Dieselben Zahlen liest start.js aus den Bildern
const SPUREN=[[17,84,27,12],[47,81,23,20],[27,77,19.5,10],[53,74.5,17,18],[39,71.5,14.5,12],[60,69.5,12.5,20],[52,67,10.5,14]];
const spuren=SPUREN.map(s=>bild(W+'dino-spur.webp','',` style="left:${s[0]}%;top:${s[1]}%;--g:min(calc(var(--cw)*${s[2]}),calc(var(--ch)*${(s[2]*.62).toFixed(2)}));--r:${s[3]}deg" data-x="${s[0]}" data-y="${s[1]}"`)).join('');
// Zutaten in der Reihenfolge der Stationen (Farben aus app/themen/ritter/tour.json, „zutaten“)
const ZUTATEN=['gelb','blau','lila','rot','gruen','orange'];
const BOGEN=[['rot',1],['orange',3],['gelb',2],['gruen',4],['blau',5],['lila',0]];   // von außen nach innen, dazu die Reihenfolge wie an den Stationen
const bogen=BOGEN.map(([,n],i)=>{ const r=190-i*14, d=`M${200-r} 204A${r} ${r} 0 0 1 ${200+r} 204`; return `<path class="blass" d="${d}"/><path class="farbe" data-nr="${n}" d="${d}" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="0"/>`; }).join('');

module.exports={
  einhorn:{ kurz:'Einhorn', name:'Einhorn', beim:'beim Einhorn', figur:T+'einhorn/figuren/funkel.webp', hoch:'86%', tiefe:'0%',
    satz:'Über Nacht ist er verschwunden.', mitte:'Die Kinder holen ihn zurück. Bogen für Bogen.', tun:['Wiehern wie ein Einhorn.','Verrückte Farben finden.','Die Wolke nicht wecken.'],
    szene:`${bild(T+'einhorn/landschaft.webp','',' class="land" data-t="land"')}${bild(W+'einhorn-grau.webp','',' class="land" data-t="grau"')}<div class="grauschleier" data-t="schleier"></div>
<svg class="bogen" viewBox="0 0 400 204" aria-hidden="true" data-t="bogen"><defs><pattern id="aquarell" patternUnits="userSpaceOnUse" width="400" height="204"><image href="${W}regenbogen.webp" width="400" height="204"/></pattern><radialGradient id="schein"><stop offset="0" style="stop-color:var(--licht-1)"/><stop offset=".3" style="stop-color:var(--licht-2)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--licht-3)" stop-opacity="0"/></radialGradient></defs>${bogen}<circle r="17" fill="url(#schein)" opacity="0"/></svg>
<div class="fig funkel" data-t="fig">${bild(T+'einhorn/figuren/funkel.webp','Funkel, das Einhorn mit Regenbogen-Mähne')}${bild(W+'funkel-grau.webp','',' class="drauf" data-t="figgrau"')}${lid(T+'einhorn/figuren/funkel-lider.webp',17.4,32.1,36.6,20.4)}</div>` },
  piraten:{ kurz:'Piraten', name:'Piraten', beim:'bei den Piraten', figur:T+'piraten/figuren/kringel.webp', hoch:'86%', tiefe:'0%',
    satz:'Seine Schatzkarte ist zerrissen. In sieben Fetzen.', mitte:'Wer alle findet, hebt Kringels Schatz.', tun:['„Arrr!“ rufen.','Über die Planke balancieren.','Sieben Kugeln versenken.'],
    szene:`${bild(T+'piraten/landschaft.webp','',' class="land" data-t="land"')}
<div class="seekarte" data-t="karte" role="img" aria-label="Eine Seekarte setzt sich aus sieben Fetzen zusammen">${FETZEN.map((f,i)=>bild(`${W}fetzen-${i+1}.webp`,'',` style="left:${f[0]}%;top:${f[1]}%;width:${f[2]}%;height:${f[3]}%"`)).join('')}</div>
${bild(T+'piraten/karte/papagei.webp','',' class="papagei" data-t="papagei"')}<div class="fig kringel" data-t="fig">${bild(T+'piraten/figuren/kringel.webp','Käpt’n Kringel, ein Pirat mit rotem Bart')}${lid(T+'piraten/figuren/kringel-lider.webp',36.4,32.2,29.6,10.5)}</div>` },
  dino:{ kurz:'Dino', name:'Dino', beim:'beim Dino', figur:T+'dino/karte/rumms.webp', hoch:'72%', tiefe:'19%',
    satz:'Aus dem Museum ist es verschwunden.', mitte:'Riesige Spuren führen die Kinder durch eure Straße.', tun:['Stampfen und brüllen.','Von Spur zu Spur springen.','Über die Lava hüpfen.'],
    szene:`${bild(T+'dino/landschaft.webp','',' class="land" data-t="land"')}<div class="spuren" data-t="spuren">${spuren}</div><div class="nacht" data-t="nacht"></div>
<div class="linse" data-t="linse"><div class="innen" data-t="innen">${bild(T+'dino/landschaft.webp','',' class="land" data-t="land2"')}<div class="spuren">${spuren}</div></div></div><div class="glasrand" data-t="glas"></div>
${bild(T+'dino/karte/flatter.webp','',' class="flatter" data-t="flatter"')}${bild(T+'dino/karte/rumms.webp','Rumms, ein grüner Dino mit drei Hörnern',' class="rumms" data-t="rumms"')}${bild(T+'dino/bilder/dinoei.webp','Das gesprenkelte Dino-Ei',' class="ei" data-t="ei"')}<div class="fig prof" data-t="fig">${bild(T+'dino/figuren/knochenfeld.webp','Professorin Knochenfeld mit Forscher-Lupe')}${lid(T+'dino/figuren/knochenfeld-lider.webp',42.3,33.8,20.2,8)}</div>` },
  ritter:{ kurz:'Ritter und Drache', name:'Ritter', beim:'beim Ritter', figur:T+'ritter/figuren/dodo.webp', hoch:'82%', tiefe:'13%', helm:T+'ritter/bilder/helm.webp',
    satz:'Dodo macht nur noch „Pfff“.', mitte:'Die Kinder brauen ihm einen <span class="fest">Feuer-Trank</span>. Zutat für Zutat.', tun:['Brüllen wie ein Löwe.','Über den Graben springen.','Die <span class="fest">Burg-Katze</span> nicht wecken.'],
    szene:`${bild(T+'ritter/landschaft.webp','',' class="land" data-t="land"')}<div class="glut" data-t="glut"></div>
<div class="fig dodo" data-t="fig">${bild(T+'ritter/figuren/dodo.webp','Dodo, ein grüner Drache',' data-t="dodo1"')}${lid(T+'ritter/figuren/dodo-lider.webp',26.5,12,15.8,8.5)}${bild(T+'ritter/bilder/dodostaunt.webp','',' class="drauf" data-t="dodo2"')}<span class="pfff"><i></i><i></i><i></i></span></div>
${bild(T+'ritter/bilder/helm.webp','Ritterhelm mit roter Feder',' class="helm"')}<div class="kessel" data-t="kessel">${bild(T+'ritter/karte/topf.webp','')}<i class="trank" data-t="trank"></i><span class="funken" data-t="funken">${Array.from({length:9},(_,i)=>`<i style="--x:${26+i*6}%;--s:${(i%3-1)*26}px;--z:${(1.6+i%4*.35).toFixed(2)}s;--w:-${(i*.37).toFixed(2)}s"></i>`).join('')}</span></div>
<div class="tropfen" data-t="tropfen">${ZUTATEN.map(f=>`<i class="z-${f}"></i>`).join('')}</div>` },
};
