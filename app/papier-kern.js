// Schatzsuche auf Papier (UNICORN-349): baut aus tour.json und themen/<thema>/papier.json die Blätter zum Ausdrucken.
// Ohne Tablet: Ein Erwachsener liest vor, Geschichte und Rätsel sind dieselben wie im Spiel.
//   PapierKern.blaetter(tour, papier, {ort:'a'|'c', sw, plan, bilder, partner}) → [{teil, quer, format, html}]
//   Mit {teil:'selbst'}: nur die Vorlagen für „Alles selbst machen“ (papier.json „selbst“, UNICORN-368), Teile aus PapierKern.selbstTeile(papier).
//                                              sw: Schwarz-Weiß-Druck, Bögen und Bildkarten blass zum Anmalen
//   PapierKern.teile(papier)                 → [{id, name}] in der Reihenfolge des Drucks
// Jedes Thema nennt seine Teile in papier.json (UNICORN-366): „teile“ (Reihenfolge, Standard wie beim Einhorn),
// „figurBild“ (Figur auf Karte und Blättern, sonst zeichen.vorlesen), „ton“ (Farbe der Karten ohne Bogen),
// „fetzen“ (Schatzkarte in Fetzen und Blatt zum Zusammenlegen), „taler“ (Blatt mit Talern zum Ausschneiden),
// „karte.stil“ (Grund, Rahmen, Weg und Spur der Schatzkarte), „druckart“ (Satz zur Wahl Farbe oder Schwarz-Weiß),
// „sammeln“ (Teile zum Ausschneiden und ein Blatt, auf das sie am Ende kommen; Dino: Farnblätter und Nest-Blatt, UNICORN-361),
// „zutaten“ (Zutaten zum Ausschneiden und Kessel-Blatt zum Auflegen, Ritter, UNICORN-367).
//   PapierKern.text(wert, tour, station, ort, sw)  „@feld“ = Feld der Station in tour.json, „@/feld“ = Feld der Tour,
//                                              {a:…, c:…} = draußen und drinnen, {farbe:…, sw:…} = je Druckart
//   PapierKern.weg(plan, feld, n)            → Route aus dem Planer, aufs Blatt eingepasst (null: dann die Musterkarte)
//   PapierKern.muster(feld, n)               → geschwungener Weg mit n Halten (drinnen und ohne Route)
// Alle Maße in Millimetern auf A4. Bilder sind SVG mit festen Farben (papier.json „farben“): So steht jedes Blatt für
// sich und lässt sich ohne Verlust größer oder kleiner drucken (A3, A5, A6 haben dieselbe Seitenform, „partner“).
// Stil: .pp-… in papier.html. Läuft im Browser (window.PapierKern) und in Node (tests/papier.test.cjs).
(function(wurzel){
  'use strict';
  var INK='#241A3D', LEISE='#5A5073', LINIE='#B9B2CC';
  var SCHRIFT="'Baloo 2','Trebuchet MS','Avenir Next',Arial,sans-serif";
  var A4={b:210, h:297}, ANMALEN=0.74;   // Anteil Weiß in den Bildern zum Anmalen
  var FELD={x:14, y:46, b:190, h:150}, LISTE={x:214, y:46, b:70};   // Schatzkarte: links der Weg, rechts die Stationen

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function r1(z){ return Math.round(z*10)/10; }

  // ---------- Texte ----------
  function pfad(o, p){ var t=String(p).split('.'); for(var i=0;i<t.length && o!=null;i++) o=o[t[i]]; return o; }
  // {a:…, c:…} wählt nach draußen und drinnen, {farbe:…, sw:…} nach Farbdruck und Schwarz-Weiß zum Anmalen
  function wahl(v, ort, sw){
    while(v && typeof v==='object' && !Array.isArray(v)) v=('farbe' in v || 'sw' in v) ? (sw ? v.sw : v.farbe) : (v[ort]!=null ? v[ort] : v.a);
    return v;
  }
  function text(wert, tour, st, ort, sw){
    var v=wahl(wert, ort, sw);
    if(typeof v!=='string') return v==null ? '' : String(v);
    if(v.charAt(0)==='@'){ v=wahl(v.charAt(1)==='/' ? pfad(tour, v.slice(2)) : pfad(st, v.slice(1)), ort, sw); if(typeof v!=='string') return ''; }
    return v;
  }
  function T(wert, k, st){ return text(wert, k.tour, st===undefined ? k.st : st, k.ort, k.sw); }   // dasselbe mit dem Zusammenhang eines Blatts
  function karte(papier, id){ return (papier.karten||[]).filter(function(x){ return x.id===id; })[0] || null; }
  function bogen(papier, nr){ return (papier.boegen||[]).filter(function(x){ return x.nr===nr; })[0] || null; }

  // ---------- Bilder ----------
  // Die Bilder des Spiels (bilder.js) nutzen Farb-Namen der Bühne. Auf Papier stehen dort feste Werte.
  function farbig(svg, f){
    var ink=f['--ink']||INK;
    return String(svg||'').replace(/var\((--[a-z0-9-]+)\)/g, function(m, v){ return f[v] || m; })
      .replace(/class="inkfill"/g, 'fill="'+ink+'"').replace(/class="inkline"/g, 'fill="none" stroke="'+ink+'" stroke-width="5" stroke-linecap="round"');
  }
  function ringPfad(cx, cy, R, r){   // Halbring um (cx, cy); r = 0: voller Halbkreis
    var a='M'+r1(cx-R)+' '+cy+' A'+r1(R)+' '+r1(R)+' 0 0 1 '+r1(cx+R)+' '+cy;
    return r<=0 ? a+'Z' : a+' L'+r1(cx+r)+' '+cy+' A'+r1(r)+' '+r1(r)+' 0 0 0 '+r1(cx-r)+' '+cy+'Z';
  }
  function ringe(boegen, R, kern){ var n=boegen.length, w=(R-kern)/Math.max(1, n-1); return boegen.map(function(b, i){ return i===n-1 ? {b:b, R:kern, r:0} : {b:b, R:R-i*w, r:R-(i+1)*w}; }); }
  function regenbogenKlein(boegen){
    return '<svg viewBox="0 0 200 110" role="img" aria-label="Regenbogen">'+ringe(boegen||[], 96, 12).map(function(x){ return '<path d="'+ringPfad(100, 106, x.R, x.r)+'" fill="'+x.b.farbe+'"/>'; }).join('')+'</svg>';
  }
  // anmalen: Farben blass, damit man mit Stiften darüber malen kann (Schwarz-Weiß-Druck). Tinte und Gold bleiben.
  function bild(b, k, anmalen){
    if(!b) return '';
    var B=k.bilder||{}, P=B.PIC||{}, S=B.SPUR||{}, f=k.papier.farben||{}, s='';
    if(anmalen) f=Object.keys(f).reduce(function(o, n){ o[n]=/^--(ink|gold)/.test(n) ? f[n] : blass(f[n], ANMALEN); return o; }, {});
    if(b.svg) s=b.svg;
    else if(b.datei) s='<svg viewBox="0 0 200 200" role="img" aria-label="'+esc(b.name||'')+'"><image href="'+esc(b.datei)+'" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid meet"'+(anmalen ? ' opacity=".55"' : '')+'/></svg>';
    else if(b.regenbogen) s=regenbogenKlein(k.papier.boegen);
    else if(b.spur && S[b.spur]) s='<svg viewBox="0 0 200 200" role="img" aria-label="Spur">'+String(S[b.spur]).replace('<g>', '<g fill="'+(f['--ink']||INK)+'">')+'</svg>';
    else if(b.pic && typeof P[b.pic]==='function') s=P[b.pic].apply(null, b.arg || (b.farbe ? [b.farbe.indexOf('--')===0 ? 'var('+b.farbe+')' : anmalen ? blass(b.farbe, ANMALEN) : b.farbe] : []));
    (b.ersetzen||[]).forEach(function(e){ s=s.split(e[0]).join(e[1]); });
    return eigeneNamen(farbig(s, f));
  }
  // Muster in einem Bild (id="karo") heißen in jedem Bild anders: Sonst nimmt der Browser für alle das erste auf der Seite.
  var bildNr=0;
  function eigeneNamen(svg){
    var ids=[]; svg.replace(/\sid="([\w-]+)"/g, function(m, id){ ids.push(id); return m; });
    if(!ids.length) return svg;
    var n=++bildNr;
    ids.forEach(function(id){ svg=svg.split('id="'+id+'"').join('id="'+id+'-'+n+'"').split('url(#'+id+')').join('url(#'+id+'-'+n+')').split('href="#'+id+'"').join('href="#'+id+'-'+n+'"'); });
    return svg;
  }
  function hell(hex){ var m=/^#?([0-9a-f]{6})$/i.exec(hex||''); if(!m) return 1; var n=parseInt(m[1],16); return (0.299*((n>>16)&255)+0.587*((n>>8)&255)+0.114*(n&255))/255; }
  function blass(hex, weiss){   // Farbe mit Weiß gemischt: Plätze auf dem Regenbogen-Blatt, Bilder zum Anmalen
    var m=/^#?([0-9a-f]{6})$/i.exec(hex||''); if(!m) return '#fff'; var n=parseInt(m[1],16);
    return '#'+[(n>>16)&255, (n>>8)&255, n&255].map(function(c){ var v=Math.round(c+(255-c)*weiss).toString(16); return v.length<2 ? '0'+v : v; }).join('');
  }

  function hauptfigur(k){ var p=k.papier; return bild(p.figurBild || (p.zeichen||{}).vorlesen || {pic:'einhorn'}, k); }   // Hauptfigur auf Karte und Blättern

  // Gezeichnete Zeichen (keine Schriftzeichen: Die sehen auf jedem Gerät anders aus)
  function schere(){ return '<g fill="none" stroke="'+LEISE+'" stroke-width="1.7" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 L8.2 15.8 M14.5 14.5 L20 20 M8.2 8.2 L12 12"/></g>'; }
  function schereSvg(klasse){ return '<svg class="pp-schere '+klasse+'" viewBox="0 0 24 24" aria-hidden="true">'+schere()+'</svg>'; }
  var STERN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6 L14.8 8.9 L21.6 9.6 L16.5 14.2 L18 20.9 L12 17.4 L6 20.9 L7.5 14.2 L2.4 9.6 L9.2 8.9Z" fill="'+INK+'"/></svg>';

  // ---------- Bausteine einer Karte ----------
  function marke(t){ return '<span class="pp-marke">'+esc(t)+'</span>'; }
  // Was vorgelesen wird, beginnt mit dem Bild dessen, der spricht (papier.json „zeichen“): So findet man es beim Vorlesen sofort.
  // „wer“: eine zweite Figur spricht (papier.json „sprecher“: Name → Bild), z. B. „Rabe Rupert“ (UNICORN-377)
  function vorlesen(art, titel, t, k, wer){
    var z=wer ? (k.papier.sprecher||{})[wer] : (k.papier.zeichen||{})[art];
    return '<div class="pp-vor pp-'+art+'"><span class="pp-zeichen" aria-hidden="true">'+(z ? bild(z, k) : '')+'</span><div>'+marke(titel)+[].concat(t).map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('')+'</div></div>';
  }
  function chip(b){   // Bogen als kleines Bild mit Zahl und Farbwort: Die Farbe steht immer auch als Wort da (Schwarz-Weiß-Druck)
    return '<span class="pp-chip"><svg viewBox="0 0 24 13" aria-hidden="true"><path d="M1.5 12 A10.5 10.5 0 0 1 22.5 12 L17 12 A5 5 0 0 0 7 12Z" fill="'+b.farbe+'" stroke="'+INK+'" stroke-width=".7" stroke-linejoin="round"/></svg><b>'+b.nr+'</b> '+esc(b.wort)+'</span>';
  }
  function fetzenChip(nr){   // Kartenfetzen als kleines Bild mit Zahl
    return '<span class="pp-chip"><svg viewBox="0 0 16 13" aria-hidden="true"><path d="M1.5 2 L6 1 L9 2.4 L14.5 1.3 L13.6 6 L14.6 11.6 L9.5 11 L5 12 L1.2 11.2 L2 6.5Z" fill="#F3D99A" stroke="'+INK+'" stroke-width=".7" stroke-linejoin="round"/></svg><b>'+nr+'</b></span>';
  }
  function fetzenChips(nr){ return (nr||[]).map(fetzenChip).join(''); }
  function sammelChip(nr){   // Sammelteil (Dino: Farnblatt) als kleines Blatt mit Zahl
    return '<span class="pp-chip"><svg viewBox="0 0 16 13" aria-hidden="true"><path d="M1.5 6.5 C4 1.2 11 1 14.6 6.5 C11 12 4 11.8 1.5 6.5Z M1.5 6.5 H14" fill="#A3D977" stroke="'+INK+'" stroke-width=".7" stroke-linejoin="round"/></svg><b>'+nr+'</b></span>';
  }
  function sammelChips(nr){ return (nr||[]).map(sammelChip).join(''); }
  function zutat(papier, nr){ return (((papier||{}).zutaten||{}).liste||[]).filter(function(x){ return x.nr===nr; })[0] || null; }
  function zutatChip(z){   // Zutat als kleiner Kreis mit Zahl und Farbwort: Die Farbe steht immer auch als Wort da (Schwarz-Weiß-Druck)
    return '<span class="pp-chip"><svg viewBox="0 0 13 13" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5.6" fill="'+z.farbe+'" stroke="'+INK+'" stroke-width=".7"/></svg><b>'+z.nr+'</b> '+esc(z.wort)+'</span>';
  }
  function zutatChips(nr, papier){ return (nr||[]).map(function(n){ var z=zutat(papier, n); return z ? zutatChip(z) : ''; }).join(''); }
  function chips(nr, papier){ return (nr||[]).map(function(n){ var b=bogen(papier, n); return b ? chip(b) : ''; }).join(''); }
  function zeilen(l, k){
    return '<dl>'+(l||[]).map(function(z){ var t=T(z[1], k); return t ? '<dt>'+esc(z[0])+'</dt><dd>'+esc(t)+'</dd>' : ''; }).join('')+'</dl>';
  }
  function bilderBlock(b, k){
    var falsch=[];
    var kacheln=(b.zeilen||[]).map(function(z){
      var ka=karte(k.papier, z.karte)||{}, name=z.name||ka.name||'', nein=z.nein ? T(z.nein, k) : '';
      if(nein) falsch.push('<li><b>'+esc(name)+':</b> „'+esc(nein)+'“</li>');
      return '<div class="pp-kachel'+(z.richtig?' pp-richtig':'')+'">'+bild(ka.bild, k)+'<b>'+esc(name)+'</b>'+(z.info?'<small>'+esc(z.info)+'</small>':'')+(z.richtig?'<em>Richtig</em>':'')+'</div>';
    }).join('');
    return '<div class="pp-euch">'+marke('Für euch · Lösung')+'<div class="pp-kacheln">'+kacheln+'</div>'+
      (falsch.length ? '<p class="pp-falsch-t">Zeigt ein Kind auf das Falsche, sagt '+esc(k.figur)+':</p><ul class="pp-falsch">'+falsch.join('')+'</ul>' : '')+'</div>';
  }
  function block(b, k){
    if(b.nur && b.nur!==k.ort) return '';
    var t=Array.isArray(b.text) ? b.text.map(function(x){ return T(x, k); }).filter(Boolean) : b.text!=null ? T(b.text, k) : '';   // mehrere Sätze derselben Figur in einem Block (UNICORN-377)
    if(b.art==='vorlesen') return vorlesen('vorlesen', (b.wer||k.figur)+' sagt', t, k, b.wer);
    if(b.art==='aufgabe') return vorlesen('aufgabe', 'Aufgabe', t, k);
    if(b.art==='euch') return '<div class="pp-euch">'+marke('Für euch')+zeilen(b.zeilen, k)+'</div>';
    if(b.art==='boegen') return '<div class="pp-euch pp-bg">'+marke('Für euch · Bögen')+'<p><span class="pp-chips">'+chips(b.nr, k.papier)+'</span>'+esc(t)+'</p>'+(b.zeilen ? zeilen(b.zeilen, k) : '')+'</div>';
    if(b.art==='fetzen') return '<div class="pp-euch pp-bg">'+marke('Für euch · '+(((k.papier.fetzen||{}).marke)||'Fetzen'))+'<p><span class="pp-chips">'+fetzenChips(b.nr)+'</span>'+esc(t)+'</p>'+(b.zeilen ? zeilen(b.zeilen, k) : '')+'</div>';
    if(b.art==='sammeln') return '<div class="pp-euch pp-bg">'+marke('Für euch · '+(((k.papier.sammeln||{}).marke)||'Teile'))+'<p><span class="pp-chips">'+sammelChips(b.nr)+'</span>'+esc(t)+'</p>'+(b.zeilen ? zeilen(b.zeilen, k) : '')+'</div>';
    if(b.art==='zutat') return '<div class="pp-euch pp-bg">'+marke('Für euch · '+(((k.papier.zutaten||{}).marke)||'Zutat'))+'<p><span class="pp-chips">'+zutatChips(b.nr, k.papier)+'</span>'+esc(t)+'</p>'+(b.zeilen ? zeilen(b.zeilen, k) : '')+'</div>';
    if(b.art==='bilder') return bilderBlock(b, k);
    return '';
  }
  // Farbe einer Karte: die ihres ersten Bogens, sonst ruhig
  function ton(ps, papier){
    if(ps.ton) return ps.ton;
    var b=(ps.ablauf||[]).filter(function(x){ return x.art==='boegen' && x.nr && x.nr.length; })[0], f=b ? bogen(papier, b.nr[0]) : null;
    return f ? f.farbe : (papier.ton || LEISE);
  }
  function blatt(teil, format, partner, innen, o){
    o=o||{};
    return '<section class="pp-blatt'+(o.klasse?' '+o.klasse:'')+'" data-teil="'+teil+'" data-format="'+format+'" data-partner="'+partner+'"'+(o.name?' aria-label="'+esc(o.name)+'"':'')+(o.stil?' style="'+o.stil+'"':'')+'>'+innen+'</section>';
  }
  function fuss(k, rechts){ return '<footer class="pp-fuss"><span>'+esc(k.papier.titel||'')+'</span><span>schatzweg.de</span><span>'+esc(rechts)+'</span></footer>'; }

  // ---------- Stationskarten ----------
  function stationsKarte(k, o){
    var bereit=(o.ps.bereit||[]).length ? '<div class="pp-bereit">'+marke('Das liegt bereit')+zeilen(o.ps.bereit, k)+'</div>' : '';
    var innen='<div class="pp-rand"><header class="pp-kopf"><div class="pp-nr">'+(o.nr==null ? STERN : esc(o.nr))+'</div><div class="pp-kopf-t"><h2>'+esc(o.titel)+'</h2>'+
      (o.wo ? '<p class="pp-wo">'+esc(o.wo)+'</p>' : '')+'</div><div class="pp-bild">'+bild(o.ps.bild, k)+'</div></header>'+
      '<div class="pp-inhalt">'+bereit+(o.ps.ablauf||[]).map(function(b){ return block(b, k); }).join('')+'</div>'+
      (o.weg && o.weg.length ? '<div class="pp-weg">'+o.weg.map(function(w, i){ return vorlesen('vorlesen', i ? (w.wer||k.figur)+' sagt' : 'Auf dem Weg zu Station '+o.wegZu+' sagt '+(w.wer||k.figur), w.text, k, w.wer); }).join('')+'</div>' : '')+fuss(k, o.fuss)+'</div>';
    return {teil:'stationen', quer:false, format:k.partner?'A5':'A4', html:blatt('stationen', 'A4', 'A5', k.partner ? '<div class="pp-skala">'+innen+'</div>' : innen, {klasse:k.partner?'a5':'', name:o.fuss, stil:'--pp-ton:'+ton(o.ps, k.papier)})};
  }
  function stationen(k){
    var S=k.tour.stationen||[], PS=k.papier.stationen||[], n=S.length, out=[];
    S.forEach(function(st, i){
      var ps=PS[i]||{}, kk=Object.assign({}, k, {st:st}), next=PS[i+1], nst=S[i+1];
      out.push(stationsKarte(kk, {ps:ps, nr:i+1, fuss:'Station '+(i+1)+' von '+n,
        titel:T(ps.titel||'@title', k, st), wo:T(ps.wo, k, st),
        weg:next && next.weg!==false ? (Array.isArray(next.weg) ? next.weg : [{text:next.weg||'@seek'}]).map(function(w){ return {wer:w.wer, text:T(w.text, k, nst)}; }).filter(function(w){ return w.text; }) : [], wegZu:i+2}));
    });
    var sl=k.papier.schluss;
    if(sl) out.push(stationsKarte(Object.assign({}, k, {st:{}}), {ps:sl, nr:null, fuss:sl.titel, titel:sl.titel, wo:T(sl.wo, k, {})}));
    return out;
  }

  // ---------- Bildkarten: vier auf einem Blatt, jede so groß wie A6 ----------
  function bildkarte(ka, k){
    var unter=['Station '+ka.st].concat(ka.name ? [ka.name] : []).concat(ka.farbwort ? [(k.sw ? 'anmalen: ' : 'im Bild: ')+ka.farbwort] : []).join(' · ');
    return '<div class="pp-bk" data-karte="'+esc(ka.id)+'"><div class="pp-bk-bild">'+bild(ka.bild, k, k.sw)+'</div><p class="pp-bk-fuss">'+esc(unter)+'</p></div>';
  }
  function bildkarten(k){
    var l=k.papier.karten||[], out=[], i;
    if(k.partner){ l.forEach(function(ka){ out.push({teil:'bildkarten', quer:false, format:'A6', html:blatt('bildkarten', 'A4', 'A6', bildkarte(ka, k), {klasse:'a6', name:'Bildkarte '+(ka.name||ka.liste||ka.id)})}); }); return out; }
    for(i=0;i<l.length;i+=4) out.push({teil:'bildkarten', quer:false, format:'A4', html:blatt('bildkarten', 'A4', 'A6',
      '<div class="pp-vier">'+l.slice(i, i+4).map(function(ka){ return bildkarte(ka, k); }).join('')+'</div>'+schereSvg('pp-schere-a')+schereSvg('pp-schere-b'),
      {name:'Bildkarten, Blatt '+(i/4+1)})});
    return out;
  }

  // ---------- Bögen und Regenbogen-Blatt (quer) ----------
  function svgBlatt(b, h, name, innen){ return '<svg class="pp-voll" viewBox="0 0 '+b+' '+h+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(name)+'">'+innen+'</svg>'; }
  function kopfSvg(titel, unter, x, y){
    return '<text x="'+x+'" y="'+y+'" font-family="'+SCHRIFT+'" font-size="11" font-weight="800" fill="'+INK+'">'+esc(titel)+'</text>'+
      (unter||[]).filter(Boolean).map(function(z, i){ return '<text x="'+x+'" y="'+(y+7.5+i*5.2)+'" font-family="'+SCHRIFT+'" font-size="3.9" fill="'+LEISE+'">'+esc(z)+'</text>'; }).join('');
  }
  function bogenFlaeche(k, kennung, art){   // art: 'voll' in Farbe, 'anmalen' blass mit fester Linie, 'platz' blass und gestrichelt
    var cx=148.5, cy=197, l=ringe(k.papier.boegen||[], 138, 21), out='', voll=art==='voll', platz=art==='platz';
    l.forEach(function(x, i){
      var b=x.b, fuell=voll ? b.farbe : blass(b.farbe, platz ? .82 : .88), schrift=!voll ? INK : (hell(b.farbe)>0.6 ? INK : '#fff'), wort=b.nr+' · '+b.wort;
      out+='<path class="pp-bogen" data-nr="'+b.nr+'" d="'+ringPfad(cx, cy, x.R, x.r)+'" fill="'+fuell+'" stroke="'+INK+'" stroke-width="'+(platz ? .5 : voll ? .35 : .45)+'" stroke-linejoin="round"'+(platz ? ' stroke-dasharray="1.6 1.4"' : '')+'/>';
      if(x.r<=0){ out+='<text x="'+cx+'" y="'+(cy-7.5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4.6" font-weight="800" fill="'+schrift+'">'+esc(String(b.nr))+'</text>'+
        '<text x="'+cx+'" y="'+(cy-2.6)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.3" font-weight="700" fill="'+schrift+'">'+esc(b.wort)+'</text>'; return; }
      var rm=(x.R+x.r)/2-1.5, id='pp-'+kennung+'-'+i;
      out+='<path id="'+id+'" d="M'+r1(cx-rm)+' '+cy+' A'+r1(rm)+' '+r1(rm)+' 0 0 1 '+r1(cx+rm)+' '+cy+'" fill="none"/>'+
        '<text font-family="'+SCHRIFT+'" font-size="4.6" font-weight="800" fill="'+schrift+'"><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(wort)+'</textPath></text>';
    });
    return out;
  }
  function bogenBlaetter(k){
    var bb=k.papier.bogenBlatt||{}, rb=k.papier.regenbogenBlatt||{}, f=hauptfigur(k);
    function figur(){ return f ? f.replace('<svg ', '<svg x="258" y="10" width="28" height="28" ') : ''; }
    function saetze(l){ return (l||[]).map(function(z){ return T(z, k, {}); }); }
    var a=svgBlatt(297, 210, bb.titel||'Bögen', kopfSvg(bb.titel, saetze(bb.unter), 12, 20)+figur()+bogenFlaeche(k, 'bg', k.sw ? 'anmalen' : 'voll')+
      '<g transform="translate(11 199.4) scale(.3)">'+schere()+'</g>');
    var c=svgBlatt(297, 210, rb.titel||'Regenbogen', kopfSvg(rb.titel, saetze(rb.unter), 12, 20)+figur()+bogenFlaeche(k, 'rb', 'platz')+
      '<path d="M8 197 H289" stroke="'+INK+'" stroke-width=".5" stroke-linecap="round"/>');
    return [a, c].map(function(s, i){ return {teil:'boegen', quer:true, format:'A4', html:blatt('boegen', 'A4', 'A4', '<div class="pp-dreh">'+s+'</div>', {klasse:'quer', name:i ? rb.titel : bb.titel})}; });
  }

  // ---------- Blatt zum Anmalen ----------
  function malblatt(k){
    var m=k.papier.malblatt; if(!m) return [];
    function gross(svg, x, y, b){ return svg.replace('<svg ', '<svg x="'+x+'" y="'+y+'" width="'+b+'" height="'+b+'" '); }
    var d=m.davor, a=String(m.ausschnitt||'0 0 200 200').split(/\s+/).map(Number), bb=261, hh=r1(bb*a[3]/a[2]);
    var innen=svgBlatt(297, 210, m.titel, kopfSvg(m.titel, m.unter, 18, 22)+
      '<svg x="18" y="'+r1(200-hh)+'" width="'+bb+'" height="'+hh+'" viewBox="'+a.join(' ')+'">'+gross(bild(m.bild, k), 0, 0, 200)+(d ? gross(bild(d.bild, k), d.x, d.y, d.b) : '')+'</svg>');
    return [{teil:'malblatt', quer:true, format:'A4', html:blatt('malblatt', 'A4', 'A4', '<div class="pp-dreh">'+innen+'</div>', {klasse:'quer', name:m.name||m.titel})}];
  }

  // ---------- Blatt für Erwachsene ----------
  function dauer(tour, ort){ var d=tour.dauer||{}; return ort==='c' && d.minuten ? 'etwa '+d.minuten+' Minuten' : (d.text || (d.minuten ? 'etwa '+d.minuten+' Minuten' : '')); }
  function erwachsene(k){
    var e=k.papier.erwachsene; if(!e) return [];
    var S=k.tour.stationen||[], PS=k.papier.stationen||[];
    function li(l){ return (l||[]).map(function(x){ var t=T(x, k, {}).replace('{dauer}', dauer(k.tour, k.ort)); return t ? '<li>'+esc(t)+'</li>' : ''; }).join(''); }
    var reihen=S.map(function(st, i){
      var ps=PS[i]||{}, nr=[], fz=[], sm=[], zt=[]; (ps.ablauf||[]).forEach(function(b){ if(b.art==='boegen') nr=nr.concat(b.nr||[]); if(b.art==='fetzen') fz=fz.concat(b.nr||[]); if(b.art==='sammeln') sm=sm.concat(b.nr||[]); if(b.art==='zutat') zt=zt.concat(b.nr||[]); });
      var ka=(k.papier.karten||[]).filter(function(x){ return x.st===i+1; }).map(function(x){ return x.liste||x.name; }).concat(ps.dazu ? [ps.dazu] : []);
      return '<tr><th scope="row"><b>'+(i+1)+'</b>'+esc(T(ps.titel||'@title', k, st))+'</th><td>'+esc(T(ps.wo, k, st))+'</td><td>'+esc(ka.join(', ')||'–')+'</td><td>'+(nr.length || fz.length || sm.length || zt.length ? '<span class="pp-chips">'+chips(nr, k.papier)+fetzenChips(fz)+sammelChips(sm)+zutatChips(zt, k.papier)+'</span>' : '–')+'</td><td>'+esc(ps.loesung||'–')+'</td></tr>';
    }).join('');
    var innen='<div class="pp-rand"><header class="pp-kopf"><div class="pp-kopf-t"><h2>'+esc(e.titel)+'</h2><p class="pp-wo">'+esc(e.unter||'')+'</p></div><div class="pp-bild">'+hauptfigur(k)+'</div></header>'+
      '<div class="pp-inhalt pp-erw"><p class="pp-gesch">'+esc(e.geschichte||'')+'</p>'+
      '<div class="pp-spalten"><div><h3>Ihr braucht</h3><ul>'+li(e.braucht)+'</ul><h3>'+esc(T(e.vorherTitel||'Vorbereiten', k, {}).replace('{minuten}', T(e.minuten, k, {})))+'</h3><ol>'+li(e.vorher)+'</ol></div>'+
      '<div><h3>'+esc(e.amTagTitel||'So läuft es')+'</h3><ul>'+li(e.amTag)+'</ul></div></div>'+
      '<h3>'+esc(e.blick||'Die Stationen')+'</h3><table class="pp-tab"><thead><tr><th scope="col">Station</th><th scope="col">Wo</th><th scope="col">Karten und Blätter</th><th scope="col">'+esc(e.spalteTeile||'Bögen')+'</th><th scope="col">Lösung</th></tr></thead><tbody>'+reihen+'</tbody></table></div>'+
      fuss(k, e.titel)+'</div>';
    return [{teil:'erwachsene', quer:false, format:'A4', html:blatt('erwachsene', 'A4', 'A4', innen, {name:e.titel, stil:'--pp-ton:'+LEISE})}];
  }

  // ---------- Schatzkarte ----------
  function grenzen(P){ var g={x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}; P.forEach(function(p){ g.x0=Math.min(g.x0,p[0]); g.y0=Math.min(g.y0,p[1]); g.x1=Math.max(g.x1,p[0]); g.y1=Math.max(g.y1,p[1]); }); return g; }
  function rund(m){ var p=Math.pow(10, Math.floor(Math.log(m)/Math.LN10)), r=m/p; return (r>=5 ? 5 : r>=2 ? 2 : 1)*p; }
  // Marken, die sich decken würden, rücken auseinander
  function entzerren(S, feld, abstand){
    for(var lauf=0; lauf<12; lauf++){
      for(var i=0;i<S.length;i++) for(var j=i+1;j<S.length;j++){
        var dx=S[j][0]-S[i][0], dy=S[j][1]-S[i][1], d=Math.sqrt(dx*dx+dy*dy);
        if(d>=abstand) continue;
        if(d<0.01){ dx=Math.cos(j*2.4); dy=Math.sin(j*2.4); d=1; }
        var s=(abstand-d)/2/d; S[i][0]-=dx*s; S[i][1]-=dy*s; S[j][0]+=dx*s; S[j][1]+=dy*s;
      }
      S.forEach(function(p){ p[0]=Math.min(feld.x+feld.b-8, Math.max(feld.x+8, p[0])); p[1]=Math.min(feld.y+feld.h-8, Math.max(feld.y+8, p[1])); });
    }
    return S;
  }
  // Route aus dem Planer aufs Blatt: Grad → Meter → Millimeter, mittig ins Feld. Liegt die Route hochkant, wird sie gedreht
  // (Norden zeigt dann nach links), so wird sie größer.
  function weg(plan, feld, n){
    if(!plan || !Array.isArray(plan.stationen) || plan.stationen.length<n || n<2) return null;
    function gut(p){ return p && p[0]!=null && p[1]!=null && isFinite(+p[0]) && isFinite(+p[1]); }
    function zahl(p){ return [+p[0], +p[1]]; }
    var st=plan.stationen.slice(0, n).map(function(s){ return [s && s.lat, s && s.lng]; });
    if(!st.every(gut)) return null;
    st=st.map(zahl);
    var route=Array.isArray(plan.route) ? plan.route.filter(gut).map(zahl) : [], heim=Array.isArray(plan.heimRoute) ? plan.heimRoute.filter(gut).map(zahl) : [];
    if(route.length<2) route=st;
    var lat0=st[0][0], lng0=st[0][1], kx=111320*Math.cos(lat0*Math.PI/180), ky=110540;
    function meter(p){ return [(p[1]-lng0)*kx, -(p[0]-lat0)*ky]; }
    var R=route.map(meter), S=st.map(meter), H=heim.map(meter), g=grenzen(R.concat(S, H)), bw=g.x1-g.x0, bh=g.y1-g.y0;
    if(!(Math.max(bw, bh)>=40)) return null;                       // alles auf einem Fleck: lieber die Musterkarte
    var rand=11, fb=feld.b-2*rand, fh=feld.h-2*rand;
    var s0=Math.min(fb/Math.max(bw, 1), fh/Math.max(bh, 1)), s1=Math.min(fb/Math.max(bh, 1), fh/Math.max(bw, 1)), gedreht=s1>s0*1.2;
    function drehen(p){ return gedreht ? [p[1], -p[0]] : p; }
    R=R.map(drehen); S=S.map(drehen); H=H.map(drehen); g=grenzen(R.concat(S, H));
    var s=Math.min(fb/Math.max(g.x1-g.x0, 1), fh/Math.max(g.y1-g.y0, 1));
    var ox=feld.x+feld.b/2-(g.x0+g.x1)/2*s, oy=feld.y+feld.h/2-(g.y0+g.y1)/2*s;
    function mm(p){ return [r1(ox+p[0]*s), r1(oy+p[1]*s)]; }
    return {weg:R.map(mm), stationen:entzerren(S.map(mm), feld, 14.5), heim:H.length>1 ? H.map(mm) : null, nord:gedreht ? -90 : 0, mmProMeter:s, gedreht:gedreht};
  }
  function glatt(P, teile){   // weiche Kurve durch die Punkte (Catmull-Rom)
    var out=[], i, t;
    function kurve(a, b, c, d, u){ return 0.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u); }
    for(i=0;i<P.length-1;i++){ var p0=P[Math.max(0, i-1)], p1=P[i], p2=P[i+1], p3=P[Math.min(P.length-1, i+2)];
      for(t=0;t<teile;t++) out.push([r1(kurve(p0[0], p1[0], p2[0], p3[0], t/teile)), r1(kurve(p0[1], p1[1], p2[1], p3[1], t/teile))]); }
    out.push(P[P.length-1]); return out;
  }
  function muster(feld, n){   // geschwungener Weg mit n Halten: für drinnen und solange keine Route geplant ist
    var S=[], i;
    for(i=0;i<n;i++) S.push([r1(feld.x+feld.b*(0.08+0.84*i/Math.max(1, n-1))), r1(feld.y+feld.h*(0.5+(i%2 ? -1 : 1)*(0.2+0.07*((i*5)%3))))]);
    return {weg:glatt(S, 14), stationen:S, heim:null, nord:null, mmProMeter:null, muster:true};
  }
  function entlang(L, abstand){   // Punkte im festen Abstand auf dem Linienzug: [x, y, Winkel]
    var out=[], rest=abstand/2, i;
    for(i=1;i<L.length;i++){
      var a=L[i-1], b=L[i], dx=b[0]-a[0], dy=b[1]-a[1], len=Math.sqrt(dx*dx+dy*dy), w=Math.atan2(dy, dx)*180/Math.PI;
      if(len<=0) continue;
      while(rest<=len){ out.push([a[0]+dx*rest/len, a[1]+dy*rest/len, w]); rest+=abstand; }
      rest-=len;
    }
    return out;
  }
  function umbrechen(t, max, hoechstens){
    var out=[], z='';
    String(t||'').split(/\s+/).forEach(function(w){ if(!z) z=w; else if((z+' '+w).length<=max) z+=' '+w; else { out.push(z); z=w; } });
    if(z) out.push(z);
    if(out.length>hoechstens){ out=out.slice(0, hoechstens); out[hoechstens-1]=out[hoechstens-1].slice(0, max-2)+' …'; }
    return out;
  }
  function schatzkarte(k){
    var ka=k.papier.karte; if(!ka) return [];
    var S=k.tour.stationen||[], PS=k.papier.stationen||[], n=S.length, f=FELD, li=LISTE;
    var w=(k.ort!=='c' && weg(k.plan, f, n)) || muster(f, n), frei=!!w.muster, ink=INK, out='';
    var stil=ka.stil||{}, grund=T(stil.grund, k, {}), rahmen=stil.rahmen||ink, wegFarbe=stil.weg||LINIE, spurFarbe=stil.spur||ink;
    function farbe(i){ return ton(PS[i]||{}, k.papier); }
    // Rahmen und Kopf
    out+='<rect x="8" y="8" width="281" height="194" rx="5" fill="'+(grund||'none')+'" stroke="'+rahmen+'" stroke-width="1.1"/><rect x="10.2" y="10.2" width="276.6" height="189.6" rx="3.6" fill="none" stroke="'+rahmen+'" stroke-width=".35"/>';   // 8 mm vom Rand: Das druckt jeder Drucker
    out+='<text x="'+f.x+'" y="25" font-family="'+SCHRIFT+'" font-size="12.5" font-weight="800" fill="'+ink+'">'+esc(ka.titel)+'</text>'+
      '<text x="'+f.x+'" y="33.5" font-family="'+SCHRIFT+'" font-size="4.2" fill="'+LEISE+'">'+esc(ka.unter||'')+'</text>';
    var fig=hauptfigur(k); if(fig) out+=fig.replace('<svg ', '<svg x="252" y="13" width="30" height="30" ');
    // Heimweg, Wegspur, Hufe und kleine Pfoten
    if(w.heim) out+='<polyline points="'+w.heim.map(function(p){ return p[0]+','+p[1]; }).join(' ')+'" fill="none" stroke="'+LEISE+'" stroke-width=".7" stroke-dasharray=".1 2.4" stroke-linecap="round"/>';
    out+='<polyline class="pp-wegspur" points="'+w.weg.map(function(p){ return p[0]+','+p[1]; }).join(' ')+'" fill="none" stroke="'+wegFarbe+'" stroke-width=".9" stroke-dasharray="2.2 2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    function nahHalt(p){ return w.stationen.some(function(s){ var dx=s[0]-p[0], dy=s[1]-p[1]; return dx*dx+dy*dy<8.6*8.6; }); }
    var neben=ka.nebenspur && ((k.bilder||{}).SPUR||{})[ka.nebenspur];
    entlang(w.weg, 7.5).forEach(function(p, i){
      if(nahHalt(p)) return;
      var seite=i%2 ? 1.7 : -1.7, q=(p[2]+90)*Math.PI/180, x=r1(p[0]+Math.cos(q)*seite), y=r1(p[1]+Math.sin(q)*seite);
      if(stil.tritt==='rund') out+='<circle class="pp-rund-spur" cx="'+x+'" cy="'+y+'" r="1.6" fill="'+spurFarbe+'"/>';   // runde Riesen-Spur (Dino)
      else if(stil.tritt==='fuss') out+='<path class="pp-fuss-spur" transform="translate('+x+' '+y+') rotate('+r1(p[2])+')" d="M1.9 0 C1.9 -1 .6 -1.15 -.5 -1.05 C-1.7 -.95 -2 -.45 -2 0 C-2 .45 -1.7 .95 -.5 1.05 C.6 1.15 1.9 1 1.9 0Z" fill="'+spurFarbe+'"/>';   // Fußspur
      else out+='<path class="pp-huf" transform="translate('+x+' '+y+') rotate('+r1(p[2])+')" d="M-1.3 -1.2 C1.7 -1.7 1.7 1.7 -1.3 1.2" fill="none" stroke="'+ink+'" stroke-width=".85" stroke-linecap="round"/>';
      if(neben && i%3===1){ var px=r1(p[0]+Math.cos(q)*5.4), py=r1(p[1]+Math.sin(q)*5.4);
        out+='<g class="pp-pfote" transform="translate('+px+' '+py+') rotate('+r1(p[2]+90)+') scale(.025) translate(-100 -110)" fill="'+LEISE+'">'+String(neben).replace(/^<g>|<\/g>$/g, '')+'</g>'; }
    });
    // Halte: Zahl im Ring, am letzten ein Kreuz (außer „karte.kreuz“: false, z. B. Piraten: Das X steht erst auf den Fetzen)
    w.stationen.forEach(function(p, i){
      if(i===n-1 && ka.kreuz!==false) out+='<path d="M'+r1(p[0]-9)+' '+r1(p[1]-9)+' L'+r1(p[0]+9)+' '+r1(p[1]+9)+' M'+r1(p[0]+9)+' '+r1(p[1]-9)+' L'+r1(p[0]-9)+' '+r1(p[1]+9)+'" stroke="#E23A3F" stroke-width="2.6" stroke-linecap="round"/>';
      out+='<g class="pp-halt" data-nr="'+(i+1)+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="6.2" fill="#fff" stroke="'+farbe(i)+'" stroke-width="1.9"/><text x="'+p[0]+'" y="'+r1(p[1]+2.7)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="7.6" font-weight="800" fill="'+ink+'">'+(i+1)+'</text></g>';
    });
    // Norden und Maßstab nur bei einer echten Route, jeweils in der Ecke, in der am meisten Platz ist
    if(w.nord!=null){
      var alle=w.weg.concat(w.stationen), ecken=[[1, 0], [0, 0], [0, 1], [1, 1]].map(function(e){
        var x=f.x+(e[0] ? f.b-10 : 10), y=f.y+(e[1] ? f.h-10 : 10), d=Infinity;
        alle.forEach(function(p){ d=Math.min(d, Math.sqrt((p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y))); });
        return {x:x, y:y, rechts:!!e[0], unten:!!e[1], frei:d};
      });
      var en=ecken.slice().sort(function(a, b){ return b.frei-a.frei; })[0], em=ecken.filter(function(e){ return e!==en && e.unten; }).sort(function(a, b){ return b.frei-a.frei; })[0];
      out+='<g class="pp-nord" transform="translate('+en.x+' '+en.y+') rotate('+w.nord+')"><circle r="6.5" fill="#fff" stroke="'+LINIE+'" stroke-width=".5"/><path d="M0 -5 L2.3 1.5 L0 .3 L-2.3 1.5Z" fill="'+ink+'"/></g>'+
        '<text x="'+(w.nord ? (en.rechts ? en.x-9.5 : en.x+9.5) : en.x)+'" y="'+(w.nord ? en.y+1.5 : (en.unten ? en.y-8.5 : en.y+11.5))+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.8" font-weight="800" fill="'+ink+'">N</text>';
      var m=rund(32/w.mmProMeter), l=r1(m*w.mmProMeter), mx=em.rechts ? r1(f.x+f.b-3-l) : f.x+3, my=f.y+f.h-3;
      out+='<g class="pp-massstab"><path d="M'+mx+' '+(my-1.6)+' V'+my+' H'+r1(mx+l)+' V'+(my-1.6)+'" fill="none" stroke="'+ink+'" stroke-width=".5"/><text x="'+r1(mx+l/2)+'" y="'+(my-2.4)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.4" fill="'+ink+'">'+m+' m</text></g>';
    }
    // Liste rechts: Zahl, Platz, auf der Musterkarte eine freie Zeile zum Eintragen
    out+='<text x="'+li.x+'" y="'+(li.y+2)+'" font-family="'+SCHRIFT+'" font-size="5.6" font-weight="800" fill="'+ink+'">'+esc(ka.liste||'')+'</text>';
    var schritt=Math.min(21, (f.h-12)/Math.max(1, n));
    S.forEach(function(st, i){
      var y=li.y+13+i*schritt, zusatz=i===0 ? ka.start : i===n-1 ? ka.ziel : '', z=umbrechen(T((PS[i]||{}).wo, k, st)+(zusatz ? ' ('+zusatz+')' : ''), 29, 2);
      out+='<circle cx="'+(li.x+4.4)+'" cy="'+y+'" r="4.3" fill="#fff" stroke="'+farbe(i)+'" stroke-width="1.5"/><text x="'+(li.x+4.4)+'" y="'+r1(y+1.9)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="5.3" font-weight="800" fill="'+ink+'">'+(i+1)+'</text>';
      z.forEach(function(t, j){ out+='<text class="pp-platz" x="'+(li.x+11.5)+'" y="'+r1(y-1.1+j*4.4)+'" font-family="'+SCHRIFT+'" font-size="3.7" font-weight="600" fill="'+ink+'">'+esc(t)+'</text>'; });
      var yz=y+(z.length>1 ? 9.6 : 7.2);   // freie Zeile unter dem Platz, bei zwei Zeilen Text etwas tiefer
      if(frei) out+='<text x="'+(li.x+11.5)+'" y="'+r1(yz)+'" font-family="'+SCHRIFT+'" font-size="3" fill="'+LEISE+'">'+esc(ka.platz||'')+'</text><path class="pp-zeile" d="M'+(li.x+26)+' '+r1(yz+.4)+' H'+(li.x+li.b-2)+'" stroke="'+LEISE+'" stroke-width=".35" stroke-dasharray=".1 1.3" stroke-linecap="round"/>';
    });
    if(w.heim) out+='<text x="'+li.x+'" y="'+(f.y+f.h-1)+'" font-family="'+SCHRIFT+'" font-size="3.2" fill="'+LEISE+'">'+esc(ka.heimweg||'')+'</text>';
    var innen=svgBlatt(297, 210, ka.titel, out);
    return [{teil:'schatzkarte', quer:true, format:k.partner?'A3':'A4', art:frei ? 'muster' : 'route',
      html:blatt('schatzkarte', 'A4', 'A3', k.partner ? '<div class="pp-skala">'+innen+'</div>' : '<div class="pp-dreh">'+innen+'</div>', {klasse:k.partner ? 'a3q' : 'quer', name:ka.titel})}];
  }

  // ---------- Vorlagen für „Alles selbst machen“ (UNICORN-368) ----------
  // papier.json „selbst.blaetter“: je Blatt Bilder im Raster zum Ausschneiden (spalten × zeilen), A4 hochkant.
  // „knick“: unter dem Bild ein Streifen zum Knicken, damit die Figur steht. Schwarz-Weiß: Bilder blass zum Anmalen.
  function vorlageBlatt(v, k){
    var sp=Math.max(1, v.spalten||1), ze=Math.max(1, v.zeilen||1), unter=(v.unter||[]).filter(Boolean), oben=30+unter.length*5.2;
    var x0=14, b=182, y0=oben, h=297-14-oben, w=r1(b/sp), hz=r1(h/ze), bilder=v.bilder||[], out='', n=0, i, j;
    function setzen(svg, x, y, g){ return svg.replace('<svg ', '<svg x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(g)+'" height="'+r1(g)+'" '); }
    for(j=0;j<ze;j++) for(i=0;i<sp;i++){
      var x=x0+i*w, y=y0+j*hz, knick=!!v.knick, platz=knick ? hz-34 : hz, g=Math.min(w, platz)-8;
      out+='<rect x="'+r1(x+1)+'" y="'+r1(y+1)+'" width="'+r1(w-2)+'" height="'+r1(hz-2)+'" rx="3" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="2.4 1.8"/>';
      out+=setzen(bild(bilder[n%Math.max(1, bilder.length)], k, k.sw), x+(w-g)/2, y+(platz-g)/2, g); n++;
      if(knick) out+='<path d="M'+r1(x+12)+' '+r1(y+hz-20)+' H'+r1(x+w-12)+'" stroke="'+INK+'" stroke-width=".5" stroke-dasharray="3 2"/>'+
        '<text x="'+r1(x+w/2)+'" y="'+r1(y+hz-23)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.9" fill="'+LEISE+'">hier nach hinten knicken</text>';
    }
    var innen=svgBlatt(210, 297, v.titel||v.name, kopfSvg(v.titel||v.name, unter, x0, 22)+out+'<g transform="translate('+(x0+b-9)+' 14) scale(.36)">'+schere()+'</g>');
    return {teil:'selbst-'+v.id, quer:false, format:'A4', html:blatt('selbst-'+v.id, 'A4', 'A4', innen, {name:v.name||v.titel})};
  }
  // Was „Alles selbst machen“ zum Ausdrucken braucht: die eigenen Vorlagen und die Bögen der Fassung auf Papier (wiederverwendet aus UNICORN-349)
  // „selbst.wieder“: welche Teile der Fassung auf Papier dazugehören (Piraten: Taler, UNICORN-369); ohne Angabe die Bögen, wo es sie gibt (Einhorn)
  function selbstWieder(papier){
    var p=papier||{}, w=(p.selbst||{}).wieder || ['boegen'];
    return w.filter(function(id){ return teile(p).some(function(t){ return t.id===id; }) || (id==='boegen' && p.boegen); });
  }
  function selbstTeile(papier){
    var s=(papier||{}).selbst||{}, namen={}; teile(papier).forEach(function(t){ namen[t.id]=t.name; }); namen.boegen=namen.boegen||'Bögen und Regenbogen-Blatt';
    return (s.blaetter||[]).map(function(v){ return {id:'selbst-'+v.id, name:v.name||v.titel}; }).concat(selbstWieder(papier).map(function(id){ return {id:id, name:namen[id]}; }));
  }

  // ---------- Kartenfetzen: die Schatzkarte zum Zerschneiden und ein Blatt zum Zusammenlegen (hochkant) ----------
  // papier.json „fetzen“: {name, titel, unter, bild (A4 hochkant, viewBox 0 0 210 297), reihen: [2, 3, 2], zusammen: {titel, unter}}
  // Die Fetzen sind von links oben nach rechts unten gezählt, die Zahl steht klein in der Ecke. Das X liegt im letzten Fetzen.
  var RAHMEN={x:8, y:8, b:194, h:281};
  function fetzenFelder(reihen){
    var R=RAHMEN, out=[], nr=0;
    reihen.forEach(function(sp, r){ var h=R.h/reihen.length; for(var c=0;c<sp;c++){ nr++; out.push({nr:nr, x:r1(R.x+c*R.b/sp), y:r1(R.y+r*h), b:r1(R.b/sp), h:r1(h)}); } });
    return out;
  }
  function fetzenBlaetter(k){
    var z=k.papier.fetzen; if(!z) return [];
    var felder=fetzenFelder(z.reihen||[2, 3, 2]), R=RAHMEN, lin='', zahlen='', platz='';
    felder.forEach(function(f){
      if(f.x>R.x+0.5) lin+='<path d="M'+f.x+' '+f.y+' V'+r1(f.y+f.h)+'"/>';
      if(f.y>R.y+0.5 && f.x<R.x+0.5) lin+='<path d="M'+R.x+' '+f.y+' H'+(R.x+R.b)+'"/>';
      zahlen+='<g class="pp-fetzen" data-nr="'+f.nr+'"><circle cx="'+r1(f.x+6.5)+'" cy="'+r1(f.y+6.5)+'" r="3.8" fill="#fff" stroke="'+INK+'" stroke-width=".4"/><text x="'+r1(f.x+6.5)+'" y="'+r1(f.y+7.9)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4" font-weight="800" fill="'+INK+'">'+f.nr+'</text></g>';
      platz+='<g class="pp-platz-fetzen" data-nr="'+f.nr+'"><rect x="'+r1(f.x+1.5)+'" y="'+r1(f.y+1.5)+'" width="'+r1(f.b-3)+'" height="'+r1(f.h-3)+'" rx="2.5" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="1.6 1.4"/>'+
        '<text x="'+r1(f.x+f.b/2)+'" y="'+r1(f.y+f.h/2+9)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="26" font-weight="800" fill="'+LINIE+'">'+f.nr+'</text></g>';
    });
    var karteBild=bild(z.bild, k, k.sw).replace('<svg ', '<svg x="0" y="0" width="210" height="297" ');
    var a=svgBlatt(210, 297, z.titel||'Schatzkarte in Fetzen', karteBild+'<g fill="none" stroke="#6B6B6B" stroke-width=".6" stroke-dasharray="3 2.5">'+lin+'</g>'+zahlen+
      '<g transform="translate(2.2 '+r1(R.y+R.h/(z.reihen||[2,3,2]).length-3.6)+') scale(.3)">'+schere()+'</g>');
    var zs=z.zusammen||{}, fig=hauptfigur(k);
    var c=svgBlatt(210, 297, zs.titel||'Blatt zum Zusammenlegen', '<rect x="'+R.x+'" y="'+R.y+'" width="'+R.b+'" height="'+R.h+'" rx="5" fill="none" stroke="'+INK+'" stroke-width=".8"/>'+platz+
      kopfSvg(zs.titel, (zs.unter||[]).map(function(t){ return T(t, k, {}); }), 14, 22)+(fig ? fig.replace('<svg ', '<svg x="176" y="12" width="22" height="22" ') : ''));
    return [{teil:'fetzen', quer:false, format:'A4', html:blatt('fetzen', 'A4', 'A4', a, {name:z.titel})}, {teil:'fetzen', quer:false, format:'A4', html:blatt('fetzen', 'A4', 'A4', c, {name:zs.titel})}];
  }

  // ---------- Taler zum Ausschneiden (hochkant): 6 × 6, genug für 30 Kinder und eine Figur ----------
  // papier.json „taler“: {name, titel, unter, farbe, rand, zeichen (SVG-Pfad im Feld 0 0 20 20)}
  function talerBlatt(k){
    var t=k.papier.taler; if(!t) return [];
    var farbe=k.sw ? '#fff' : (t.farbe||'#F2B90F'), rand=k.sw ? INK : (t.rand||'#B8862B'), zeichen=t.zeichen||'', out='', r=13.2, n=0;
    for(var y=0;y<6;y++) for(var x=0;x<6;x++){ var cx=r1(20+x*34), cy=r1(64+y*35.5); n++;
      out+='<g class="pp-taler"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+farbe+'" stroke="'+rand+'" stroke-width=".7"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r1(r-2.4)+'" fill="none" stroke="'+rand+'" stroke-width=".4" stroke-dasharray=".1 1.2" stroke-linecap="round"/>'+
        (zeichen ? '<path transform="translate('+r1(cx-7)+' '+r1(cy-7)+') scale(.7)" d="'+zeichen+'" fill="none" stroke="'+rand+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' : '')+'</g>'; }
    var fig=hauptfigur(k);
    var innen=svgBlatt(210, 297, t.titel||'Taler', kopfSvg(t.titel, (t.unter||[]).map(function(z){ return T(z, k, {}); }), 14, 22)+(fig ? fig.replace('<svg ', '<svg x="176" y="12" width="22" height="22" ') : '')+out+
      '<g transform="translate(5.5 '+r1(64-r-1)+') scale(.3)">'+schere()+'</g>');
    return [{teil:'taler', quer:false, format:'A4', anzahl:n, html:blatt('taler', 'A4', 'A4', innen, {name:t.titel})}];
  }

  // ---------- Sammelteile: ein Blatt mit den Teilen zum Ausschneiden und ein Blatt, auf das sie am Ende kommen (hochkant, UNICORN-361) ----------
  // papier.json „sammeln“: {name, marke, titel, unter, bild (ein Teil), anzahl (7), mitte (Bild in der Mitte des Blatts zum Legen), legen: {titel, unter}}
  // Dino: sieben Farnblätter und das Nest-Blatt mit dem Ei. Jedes Teil trägt seine Zahl, auf dem Blatt zum Legen hat jede Zahl ihren Platz rund um die Mitte.
  function sammelBlaetter(k){
    var z=k.papier.sammeln; if(!z) return [];
    var n=Math.max(1, z.anzahl||7), sp=2, ze=Math.ceil(n/sp), unter=(z.unter||[]).map(function(t){ return T(t, k, {}); }).filter(Boolean), oben=30+unter.length*5.2;
    var x0=14, b=182, h=297-14-oben, w=r1(b/sp), hz=r1(h/ze), g=Math.min(w, hz)-10, teile='', i;
    function setzen(svg, x, y, gr, extra){ return String(svg||'').replace('<svg ', '<svg x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(gr)+'" height="'+r1(gr)+'" '+(extra||'')); }
    function zahl(x, y, nr, r){ return '<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="'+r+'" fill="#fff" stroke="'+INK+'" stroke-width=".5"/><text x="'+r1(x)+'" y="'+r1(y+r*.42)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="'+r1(r*1.15)+'" font-weight="800" fill="'+INK+'">'+nr+'</text>'; }
    var teilBild=bild(z.bild, k, k.sw), blassAttr=k.sw ? 'opacity=".5" ' : '';   // Schwarz-Weiß: blass zum Anmalen
    for(i=0;i<n;i++){
      var x=x0+(i%sp)*w, y=oben+Math.floor(i/sp)*hz;
      teile+='<g class="pp-sammel" data-nr="'+(i+1)+'"><rect x="'+r1(x+1)+'" y="'+r1(y+1)+'" width="'+r1(w-2)+'" height="'+r1(hz-2)+'" rx="3" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="2.4 1.8"/>'+
        setzen(teilBild, x+(w-g)/2, y+(hz-g)/2, g, blassAttr)+zahl(x+9, y+9, i+1, 5)+'</g>';
    }
    var fig=hauptfigur(k), figur=fig ? fig.replace('<svg ', '<svg x="176" y="12" width="22" height="22" ') : '';
    var a=svgBlatt(210, 297, z.titel||z.name, kopfSvg(z.titel||z.name, unter, x0, 22)+figur+teile+'<g transform="translate(5.5 '+r1(oben-1)+') scale(.3)">'+schere()+'</g>');
    // Blatt zum Legen: die Mitte groß, rundherum die Plätze, blass und gestrichelt, jeder mit seiner Zahl
    var lg=z.legen||{}, cx=105, cy=172, rx=62, ry=80, g2=Math.min(52, g), plaetze='', mitte=bild(z.mitte, k), gm=84;
    for(i=0;i<n;i++){
      var wk=-90+i*360/n, rad=wk*Math.PI/180, px=cx+Math.cos(rad)*rx, py=cy+Math.sin(rad)*ry;
      plaetze+='<g class="pp-platz-sammel" data-nr="'+(i+1)+'"><circle cx="'+r1(px)+'" cy="'+r1(py)+'" r="'+r1(g2/2)+'" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="1.6 1.4"/>'+
        '<g transform="rotate('+r1(wk+90)+' '+r1(px)+' '+r1(py)+')">'+setzen(teilBild, px-g2/2+4, py-g2/2+4, g2-8, 'opacity=".22" ')+'</g>'+zahl(px, py, i+1, 6.5)+'</g>';
    }
    var c=svgBlatt(210, 297, lg.titel||'Blatt zum Legen', '<rect x="8" y="8" width="194" height="281" rx="5" fill="none" stroke="'+INK+'" stroke-width=".8"/>'+
      kopfSvg(lg.titel, (lg.unter||[]).map(function(t){ return T(t, k, {}); }), 14, 22)+figur+plaetze+(mitte ? setzen(mitte, cx-gm/2, cy-gm/2, gm) : ''));
    return [{teil:'sammeln', quer:false, format:'A4', anzahl:n, html:blatt('sammeln', 'A4', 'A4', a, {name:z.titel||z.name})}, {teil:'sammeln', quer:false, format:'A4', html:blatt('sammeln', 'A4', 'A4', c, {name:lg.titel})}];
  }

  // ---------- Zutaten zum Ausschneiden und Kessel-Blatt zum Auflegen (hochkant, Ritter, UNICORN-367) ----------
  // papier.json „zutaten“: {name, titel, unter, marke, liste: [{nr, wort, farbe, was}], kessel: {titel, unter, bild}}
  // Jede Zutat ist ein runder Chip mit Zahl, Farbwort und Namen. Auf dem Kessel-Blatt hat jede Zutat ihren Platz mit derselben Zahl.
  function zutatenBlaetter(k){
    var z=k.papier.zutaten; if(!z) return [];
    var l=z.liste||[], fig=hauptfigur(k), chipsOut='', plaetze='';
    function figur(){ return fig ? fig.replace('<svg ', '<svg x="176" y="12" width="22" height="22" ') : ''; }
    function saetze(v){ return (v||[]).map(function(t){ return T(t, k, {}); }); }
    l.forEach(function(x, i){
      var cx=i%2 ? 148 : 62, cy=86+Math.floor(i/2)*72, r=30, fuell=k.sw ? blass(x.farbe, .88) : x.farbe, schrift=k.sw || hell(x.farbe)>0.6 ? INK : '#fff', was=umbrechen(T(x.was, k, {}), 16, 2);
      chipsOut+='<g class="pp-zutat" data-nr="'+x.nr+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fuell+'" stroke="'+INK+'" stroke-width=".6"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(r-3)+'" fill="none" stroke="'+schrift+'" stroke-width=".45" stroke-dasharray=".1 1.4" stroke-linecap="round"/>'+
        '<text x="'+cx+'" y="'+(cy-6)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="17" font-weight="800" fill="'+schrift+'">'+x.nr+'</text>'+
        '<text x="'+cx+'" y="'+(cy+3.5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="5.2" font-weight="800" fill="'+schrift+'">'+esc(x.wort)+'</text>'+
        was.map(function(t, j){ return '<text x="'+cx+'" y="'+r1(cy+10+j*5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4.3" font-weight="600" fill="'+schrift+'">'+esc(t)+'</text>'; }).join('')+'</g>';
      var px=40+(i%3)*65, py=200+Math.floor(i/3)*58;
      plaetze+='<g class="pp-platz-zutat" data-nr="'+x.nr+'"><circle cx="'+px+'" cy="'+py+'" r="26" fill="'+(k.sw ? '#fff' : blass(x.farbe, .82))+'" stroke="'+INK+'" stroke-width=".5" stroke-dasharray="1.6 1.4"/>'+
        '<text x="'+px+'" y="'+(py+5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="18" font-weight="800" fill="'+LINIE+'">'+x.nr+'</text>'+
        '<text x="'+px+'" y="'+(py+13)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4.4" font-weight="700" fill="'+LEISE+'">'+esc(x.wort)+'</text></g>';
    });
    var a=svgBlatt(210, 297, z.titel||'Zutaten', kopfSvg(z.titel, saetze(z.unter), 14, 22)+figur()+chipsOut+'<g transform="translate(5.5 50) scale(.3)">'+schere()+'</g>');
    var ks=z.kessel||{}, topf=ks.bild ? bild(ks.bild, k, k.sw).replace('<svg ', '<svg x="45" y="40" width="120" height="120" ') : '';
    var c=svgBlatt(210, 297, ks.titel||'Kessel-Blatt', '<rect x="8" y="8" width="194" height="281" rx="5" fill="none" stroke="'+INK+'" stroke-width=".8"/>'+kopfSvg(ks.titel, saetze(ks.unter), 14, 22)+figur()+topf+plaetze);
    return [{teil:'zutaten', quer:false, format:'A4', html:blatt('zutaten', 'A4', 'A4', a, {name:z.titel})}, {teil:'zutaten', quer:false, format:'A4', html:blatt('zutaten', 'A4', 'A4', c, {name:ks.titel})}];
  }

  // ---------- Alles zusammen ----------
  var STANDARD=['erwachsene', 'schatzkarte', 'stationen', 'bildkarten', 'boegen', 'malblatt'];
  var BAU={erwachsene:erwachsene, schatzkarte:schatzkarte, stationen:stationen, bildkarten:bildkarten, boegen:bogenBlaetter, malblatt:malblatt, fetzen:fetzenBlaetter, taler:talerBlatt, sammeln:sammelBlaetter, zutaten:zutatenBlaetter};
  function teile(papier){
    var p=papier||{}, m=p.malblatt;
    var name={erwachsene:(p.erwachsene||{}).titel||'Blatt für Erwachsene', schatzkarte:(p.karte||{}).name||'Schatzkarte', stationen:'Stationskarten', bildkarten:'Bildkarten',
      boegen:'Bögen und Regenbogen-Blatt', malblatt:m && (m.name||m.titel), fetzen:(p.fetzen||{}).name, taler:(p.taler||{}).name, sammeln:(p.sammeln||{}).name, zutaten:(p.zutaten||{}).name};
    return (p.teile||STANDARD).filter(function(id){ return BAU[id] && (id!=='malblatt' || m) && (id!=='boegen' || p.boegen) && (id!=='fetzen' || p.fetzen) && (id!=='taler' || p.taler) && (id!=='sammeln' || p.sammeln) && (id!=='zutaten' || p.zutaten); })
      .map(function(id){ return {id:id, name:name[id]||id}; });
  }
  function blaetter(tour, papier, opt){
    opt=opt||{};
    var k={tour:tour, papier:papier, ort:opt.ort==='c' ? 'c' : 'a', sw:!!opt.sw, plan:opt.plan||null, bilder:opt.bilder||null, partner:!!opt.partner, figur:papier.figur||'', st:{}};
    if(opt.teil==='selbst') return ((papier.selbst||{}).blaetter||[]).map(function(v){ return vorlageBlatt(v, k); }).concat(selbstWieder(papier).reduce(function(l, id){ return l.concat(BAU[id](k)); }, []));   // „Zum Selbermachen“ (UNICORN-368), dazu Teile aus „selbst.wieder“, sonst Bögen, wo es sie gibt (UNICORN-369, UNICORN-370)
    return teile(papier).reduce(function(l, t){ return l.concat(BAU[t.id](k)); }, []);
  }
  // Gedruckter Text eines Blatts, ohne Auszeichnung (für die Prüfung: kein Tablet-Wort auf Papier)
  function klartext(html){ return String(html).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }

  var PK={ blaetter:blaetter, teile:teile, selbstTeile:selbstTeile, text:text, weg:weg, muster:muster, klartext:klartext, bild:bild, FELD:FELD, A4:A4 };
  if(typeof module!=='undefined' && module.exports) module.exports=PK; else wurzel.PapierKern=PK;
})(this);
