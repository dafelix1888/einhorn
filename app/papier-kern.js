// Schatzsuche auf Papier (UNICORN-349): baut aus tour.json und themen/<thema>/papier.json die Blätter zum Ausdrucken.
// Ohne Tablet: Ein Erwachsener liest vor, Geschichte und Rätsel sind dieselben wie im Spiel.
//   PapierKern.blaetter(tour, papier, {ort:'a'|'c', sw, plan, bilder, partner}) → [{teil, quer, format, html}]
//   Mit {teil:'selbst'}: nur die Vorlagen für „Alles selbst machen“ (papier.json „selbst“, UNICORN-368), Teile aus PapierKern.selbstTeile(papier).
//                                              sw: Schwarz-Weiß-Druck, Bögen und Bildkarten blass zum Anmalen
//   PapierKern.teile(papier)                 → [{id, name}] in der Reihenfolge des Drucks
// Jedes Thema nennt seine Teile in papier.json (UNICORN-366): „teile“ (Reihenfolge, Standard wie beim Einhorn),
// „figurBild“ (Figur auf Karte und Blättern, sonst zeichen.vorlesen), „ton“ (Farbe der Karten ohne Bogen),
// „fetzen“ (Schatzkarte in Fetzen und Blatt zum Zusammenlegen), „taler“ (Blatt mit Talern zum Ausschneiden),
// „karte.welt“ (Name aus schatzkarte-welten.js), „karte.figur“, „karte.begleiter“, „karte.stationen“ (eigenes Bild, „geheim“ oder eigener Titel für die Karte der Kinder), „druckart“ (Satz zur Wahl Farbe oder Schwarz-Weiß),
// „sammeln“ (Teile zum Ausschneiden und ein Blatt, auf das sie am Ende kommen; Dino: Farnblätter und Nest-Blatt, UNICORN-361),
// „zutaten“ (Zutaten zum Ausschneiden und Kessel-Blatt zum Auflegen, Ritter, UNICORN-367).
//   PapierKern.text(wert, tour, station, ort, sw)  „@feld“ = Feld der Station in tour.json, „@/feld“ = Feld der Tour,
//                                              {a:…, c:…} = draußen und drinnen, {farbe:…, sw:…} = je Druckart,
//                                              {wege:…, ohne:…} = mit Wegkarten oder ohne (drinnen, ohne Route; UNICORN-496)
//   Wer bekommt welche Karte (UNICORN-496): Mit Wegkarten ist die Schatzkarte für Erwachsene, die Kinder bekommen die Wegkarten.
//   Ohne Wegkarten bleibt die Schatzkarte bei den Kindern. „weg“ einer Station: Text oder Liste aus {wer, text} und {euch} (Hinweis für Erwachsene).
//   Schatzkarte: gezeichnet von schatzkarte-kern.js (Welt, Umgebung, Stationen), A3 quer. opt.karteFormat 'a4' | 'a3' | '2a4',
//   opt.umgebung (Antwort des Karten-Workers, /umgebung), opt.strassen (Straßennamen), opt.fuer („Emmas 6. Geburtstag“). {teil:'karte'}: nur die Karte.
//   Wegkarten (UNICORN-438): je Station eine Karte mit dem Weg zur nächsten, wegkarte-kern.js, Texte in papier.json „karte.wege“. opt.wegeFormat 'a5' | 'a4'.
//   {teil:'wege'}: nur sie. Ohne Route, drinnen und für den Druckpartner gibt es keine.
// Alle Maße in Millimetern auf A4. Bilder sind SVG mit festen Farben (papier.json „farben“): So steht jedes Blatt für
// sich und lässt sich ohne Verlust größer oder kleiner drucken (A3, A5, A6 haben dieselbe Seitenform, „partner“).
// Stil: .pp-… in papier.html. Läuft im Browser (window.PapierKern) und in Node (tests/papier.test.cjs).
(function(wurzel){
  'use strict';
  var SchatzKarte=typeof module!=='undefined' && module.exports ? require('./schatzkarte-kern.js') : wurzel.SchatzKarte;
  var Welten=typeof module!=='undefined' && module.exports ? require('./schatzkarte-welten.js') : wurzel.SchatzWelten;
  var Wk=typeof module!=='undefined' && module.exports ? require('./wegkarte-kern.js') : wurzel.WegKarte;
  var INK='#241A3D', LEISE='#5A5073', LINIE='#B9B2CC';
  var SCHRIFT="'Baloo 2','Trebuchet MS','Avenir Next',Arial,sans-serif";
  var A4={b:210, h:297}, ANMALEN=0.74;   // Anteil Weiß in den Bildern zum Anmalen

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function r1(z){ return Math.round(z*10)/10; }

  // ---------- Texte ----------
  function pfad(o, p){ var t=String(p).split('.'); for(var i=0;i<t.length && o!=null;i++) o=o[t[i]]; return o; }
  // {a:…, c:…} wählt nach draußen und drinnen, {farbe:…, sw:…} nach Farbdruck und Schwarz-Weiß zum Anmalen
  // {wege:…, ohne:…} nach „es gibt Wegkarten“ (die Kinder haben sie, die Schatzkarte haben die Erwachsenen)
  function wahl(v, ort, sw, wege){
    while(v && typeof v==='object' && !Array.isArray(v)) v=('farbe' in v || 'sw' in v) ? (sw ? v.sw : v.farbe) : ('wege' in v || 'ohne' in v) ? (wege ? v.wege : v.ohne) : (v[ort]!=null ? v[ort] : v.a);
    return v;
  }
  function text(wert, tour, st, ort, sw, wege){
    var v=wahl(wert, ort, sw, wege);
    if(typeof v!=='string') return v==null ? '' : String(v);
    if(v.charAt(0)==='@'){ v=wahl(v.charAt(1)==='/' ? pfad(tour, v.slice(2)) : pfad(st, v.slice(1)), ort, sw, wege); if(typeof v!=='string') return ''; }
    return v;
  }
  function T(wert, k, st){ return text(wert, k.tour, st===undefined ? k.st : st, k.ort, k.sw, k.mitWegen); }   // dasselbe mit dem Zusammenhang eines Blatts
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
    if(b && b.karte) b=(karte(k.papier, b.karte)||{}).bild;   // dasselbe Bild wie auf der Bildkarte (Einhorn: Wolke zum Hinlegen, UNICORN-455)
    if(!b) return '';
    var B=k.bilder||{}, P=B.PIC||{}, S=B.SPUR||{}, f=k.papier.farben||{}, s='';
    if(anmalen) f=Object.keys(f).reduce(function(o, n){ o[n]=/^--(ink|gold)/.test(n) ? f[n] : blass(f[n], ANMALEN); return o; }, {});
    if(b.svg) s=b.svg;
    else if(b.datei) s='<svg viewBox="0 0 200 200" role="img" aria-label="'+esc(b.name||'')+'"><image href="'+esc(b.datei)+'" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid meet"'+(anmalen ? ' opacity=".55"' : '')+'/></svg>';
    else if(b.regenbogen) s=regenbogenKlein(k.papier.boegen);
    else if(b.spur && S[b.spur]) s='<svg viewBox="0 0 200 200" role="img" aria-label="Spur">'+String(S[b.spur]).replace('<g>', '<g fill="'+(f['--ink']||INK)+'">')+'</svg>';
    else if(b.pic && typeof P[b.pic]==='function') s=P[b.pic].apply(null, b.arg || (b.farbe ? [b.farbe.indexOf('--')===0 ? 'var('+b.farbe+')' : anmalen ? blass(b.farbe, ANMALEN) : b.farbe] : []));
    if(anmalen && !b.datei) s=s.replace(/<image (?![^>]*opacity)/g, '<image opacity=".42" ');   // gemalte Bilder zum Anmalen ebenfalls blass (UNICORN-456)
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

  // ---------- Schmuck der Geschichte (UNICORN-434): Rahmen, Titelband und Landschaft aus schatzkarte-welten.js ----------
  function welt(k){ if(!k.W){ k.weltName=((k.papier.karte||{}).welt)||'pergament'; k.W=Welten.holen(k.weltName); k.F=function(c){ return k.sw ? '#FFFFFF' : c; }; k.ink=k.sw ? '#2B2B2B' : k.W.ink; k.bild=function(n){ return 'themen/'+(k.tour.id||k.thema||'')+'/karte/'+n+'.webp'; }; } return k; }
  function rahmen(k, b, h, grund){   // Rahmen rund ums Blatt, dazu ein Hauch Papierfarbe (in Schwarz-Weiß weiß)
    welt(k); var q=297/Math.min(b, h);
    return '<svg class="pp-voll pp-rahmen" viewBox="0 0 '+r1(b*q)+' '+r1(h*q)+'" aria-hidden="true">'+(k.sw || grund===false ? '' : '<rect width="'+r1(b*q)+'" height="'+r1(h*q)+'" fill="#FFFDF6"/>')+k.W.rahmen(r1(b*q), r1(h*q), k.F, k.ink)+'</svg>';
  }
  function rahmenIn(k, b, h){ return rahmen(k, b, h).replace('<svg class="pp-voll pp-rahmen" ', '<svg x="0" y="0" width="'+b+'" height="'+h+'" '); }
  // Titel auf einem Band, darunter die Sätze; mittig über cx
  function schild(k, titel, unter, cx, y, max){
    welt(k); var W=k.W, t=String(titel||''), gr=Math.min(11.5, (max||104)/(Math.max(4, t.length)*W.titelBreite)), b=t.length*gr*W.titelBreite+16, h=15, q=.62, id='pp-s'+(++bildNr), m=y+h/2+gr*.33;
    return '<g transform="translate('+cx+' '+y+') scale('+q+')">'+SchatzKarte.band(0, 0, r1(b/q), r1(h/q), k)+'</g><path id="'+id+'" d="M'+r1(cx-b/2)+' '+r1(m)+' Q'+cx+' '+r1(m-3.7)+' '+r1(cx+b/2)+' '+r1(m)+'" fill="none"/>'+
      '<text font-family="\''+W.schrift+'\','+SCHRIFT+'" font-size="'+r1(gr)+'" fill="'+(k.sw ? k.ink : W.bannerSchrift)+'"'+(k.sw ? '' : ' stroke="'+W.bannerRand+'" stroke-width=".6" stroke-linejoin="round" paint-order="stroke"')+'><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(t)+'</textPath></text>'+
      (unter||[]).filter(Boolean).map(function(z, i){ return '<text x="'+cx+'" y="'+r1(y+h+9+i*5.2)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="'+r1(Math.min(3.9, 176/(String(z).length*.5)))+'" fill="'+LEISE+'" stroke="'+(k.sw ? '#fff' : '#FFFDF6')+'" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">'+esc(z)+'</text>'; }).join('');
  }
  function szene(k, nr, klasse){ welt(k); return '<svg class="'+(klasse||'pp-szene')+'" viewBox="0 0 180 62" preserveAspectRatio="xMidYMax meet" aria-hidden="true"'+(k.sw ? ' opacity=".6"' : '')+'>'+Welten.szene(k.weltName, k, nr)+'</svg>'; }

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
  // Fünf Zacken mit runden Ecken um (cx, cy): Zutat mit „form: stern“ (Ritter, Sternen-Krümel, UNICORN-455)
  function sternPfad(cx, cy, r, innen){ var p='', i; for(i=0;i<10;i++){ var a=i*Math.PI/5, q=i%2 ? r*innen : r; p+=(i ? 'L' : 'M')+r1(cx+q*Math.sin(a))+' '+r1(cy-q*Math.cos(a)); } return p+'Z'; }
  function zutatForm(x, cx, cy, r, mehr){ return x.form==='stern' ? '<path d="'+sternPfad(cx, cy, r*1.12, .62)+'" stroke-linejoin="round" '+mehr+'/>' : '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" '+mehr+'/>'; }
  function zutatChip(z){   // Zutat als kleiner Kreis mit Zahl und Farbwort: Die Farbe steht immer auch als Wort da (Schwarz-Weiß-Druck)
    return '<span class="pp-chip"><svg viewBox="0 0 13 13" aria-hidden="true">'+zutatForm(z, 6.5, 6.5, 5.6, 'fill="'+z.farbe+'" stroke="'+INK+'" stroke-width=".7"')+'</svg><b>'+z.nr+'</b> '+esc(z.wort)+'</span>';
  }
  function zutatChips(nr, papier){ return (nr||[]).map(function(n){ var z=zutat(papier, n); return z ? zutatChip(z) : ''; }).join(''); }
  function chips(nr, papier){ return (nr||[]).map(function(n){ var b=bogen(papier, n); return b ? chip(b) : ''; }).join(''); }
  function zeilen(l, k){
    return '<dl>'+(l||[]).map(function(z){ var t=T(z[1], k); return t ? '<dt>'+esc(z[0])+'</dt><dd>'+esc(t)+'</dd>' : ''; }).join('')+'</dl>';
  }
  function bilderBlock(b, k){
    var falsch=[], eineRichtig=(b.zeilen||[]).some(function(z){ return z.richtig; });   // „Wer war das?“ bei Piraten und Dino: Keiner war es, also zeigt niemand „auf das Falsche“ (UNICORN-559)
    var kacheln=(b.zeilen||[]).map(function(z){
      var ka=karte(k.papier, z.karte)||{}, name=z.name||ka.name||'', nein=z.nein ? T(z.nein, k) : '';
      if(nein) falsch.push('<li><b>'+esc(name)+':</b> „'+esc(nein)+'“</li>');
      return '<div class="pp-kachel'+(z.richtig?' pp-richtig':'')+'">'+bild(ka.bild, k)+'<b>'+esc(name)+'</b>'+(z.info?'<small>'+esc(z.info)+'</small>':'')+(z.richtig?'<em>Richtig</em>':'')+'</div>';
    }).join('');
    return '<div class="pp-euch">'+marke('Für euch · Lösung')+'<div class="pp-kacheln">'+kacheln+'</div>'+
      (falsch.length ? '<p class="pp-falsch-t">Zeigt ein Kind auf '+(eineRichtig ? 'das Falsche' : 'eine Karte')+', sagt '+esc(k.figur)+':</p><ul class="pp-falsch">'+falsch.join('')+'</ul>' : '')+'</div>';
  }
  function block(b, k){
    if(b.nur && b.nur!==k.ort) return '';
    var t=Array.isArray(b.text) ? b.text.map(function(x){ return T(x, k); }).filter(Boolean) : b.text!=null ? T(b.text, k) : '';   // mehrere Sätze derselben Figur in einem Block (UNICORN-377)
    if(b.art==='vorlesen') return vorlesen('vorlesen', (b.wer||k.figur)+' sagt', t, k, b.wer);
    if(b.art==='aufgabe') return vorlesen('aufgabe', 'Aufgabe', t, k);
    if(b.art==='euch'){ var ez=zeilen(b.zeilen, k); return /<dt>/.test(ez) ? '<div class="pp-euch">'+marke('Für euch')+ez+'</div>' : ''; }   // alle Zeilen fallen weg (z. B. mit Wegkarten): kein leerer Kasten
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

  function stil(k, farbe){ welt(k); return '--pp-ton:'+farbe+';--pp-akzent:'+(k.sw ? '#2B2B2B' : k.W.akzent)+';--pp-hell:'+(k.sw ? '#fff' : k.W.akzentHell)+";--pp-titel:'"+k.W.schrift+"'"; }
  // ---------- Stationskarten ----------
  function stationsKarte(k, o){
    // Die Wegkarte zur nächsten Station gehört dazu, außer der Text nennt sie schon (UNICORN-534)
    var da=(o.ps.bereit||[]).slice();
    if(k.wegkarte && !da.some(function(z){ return /Wegkarte/.test(z[0]+' '+(T(z[1], k)||'')); })) da.push(['Wegkarte', k.wegkarte+', für den Weg zu Station '+(k.wegkarte+1)]);
    var bereit=da.length ? '<div class="pp-bereit">'+marke('Das liegt bereit')+zeilen(da, k)+'</div>' : '';
    welt(k);
    var innen=rahmen(k, 210, 297)+'<div class="pp-rand"><header class="pp-kopf"><div class="pp-bild">'+bild(o.ps.bild, k)+'</div><div class="pp-nr">'+(o.nr==null ? STERN : esc(o.nr))+'</div><div class="pp-kopf-t"><h2>'+esc(o.titel)+'</h2>'+
      (o.wo ? '<p class="pp-wo">'+esc(o.wo)+'</p>' : '')+'</div></header>'+
      '<div class="pp-inhalt">'+szene(k, (o.nr||3)-1)+bereit+(o.ps.ablauf||[]).map(function(b){ return block(b, k); }).join('')+'</div>'+
      (k.wegkarte || (o.weg && o.weg.length) ? '<div class="pp-weg">'+(o.weg||[]).map(function(w, i){ return w.euch ? '<p class="pp-wegtipp"><b>Für euch:</b> '+esc(w.euch)+'</p>' : vorlesen('vorlesen', i ? (w.wer||k.figur)+' sagt' : 'Auf dem Weg zu Station '+o.wegZu+' sagt '+(w.wer||k.figur), w.text, k, w.wer); }).join('')+
        (k.wegkarte ? '<p class="pp-wegkarte">Jetzt bekommen die Kinder <b>Wegkarte '+k.wegkarte+'</b>. Sie zeigt den Weg zu Station '+(k.wegkarte+1)+'.</p>' : '')+'</div>' : '')+fuss(k, o.fuss)+'</div>';
    return {teil:'stationen', quer:false, format:k.partner?'A5':'A4', html:blatt('stationen', 'A4', 'A5', k.partner ? '<div class="pp-skala">'+innen+'</div>' : innen, {klasse:(k.partner?'a5 ':'')+'pp-karte', name:o.fuss, stil:stil(k, ton(o.ps, k.papier))})};
  }
  function stationen(k){
    var S=k.tour.stationen||[], PS=k.papier.stationen||[], n=S.length, wo=orte(k, true), out=[];
    S.forEach(function(st, i){
      var ps=PS[i]||{}, kk=Object.assign({}, k, {st:st, wegkarte:i<n-1 && mitWegen(k) ? i+1 : 0}), next=PS[i+1], nst=S[i+1];
      out.push(stationsKarte(kk, {ps:ps, nr:i+1, fuss:'Station '+(i+1)+' von '+n,
        titel:T(ps.titel||'@title', k, st), wo:wo[i],
        weg:next && next.weg!==false ? (Array.isArray(next.weg) ? next.weg : [{text:next.weg||'@seek'}]).map(function(w){ return {wer:w.wer, text:T(w.text, k, nst), euch:w.euch ? T(w.euch, k, nst) : ''}; }).filter(function(w){ return w.text || w.euch; }) : [], wegZu:i+2}));
    });
    var sl=k.papier.schluss;
    if(sl) out.push(stationsKarte(Object.assign({}, k, {st:{}}), {ps:sl, nr:null, fuss:sl.titel, titel:sl.titel, wo:T(sl.wo, k, {})}));
    return out;
  }

  // ---------- Bildkarten: vier auf einem Blatt, jede so groß wie A6 ----------
  function bildkarte(ka, k){
    var unter=['Station '+ka.st].concat(ka.name ? [ka.name] : []).concat(ka.farbwort ? [(k.sw ? 'anmalen: ' : 'im Bild: ')+ka.farbwort] : []).join(' · ');
    return '<div class="pp-bk" data-karte="'+esc(ka.id)+'" style="'+stil(k, LEISE)+'">'+rahmen(k, 105, 148.5)+'<div class="pp-bk-bild">'+bild(ka.bild, k, k.sw)+'</div><p class="pp-bk-fuss">'+esc(unter)+'</p></div>';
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
    // Himmel hinter den Bögen: Sterne und Wolken in den Ecken, die Bögen selbst bleiben frei zum Ausschneiden
    function himmel(){ welt(k); var T=Welten.teile, o=''; [[24,58,2.4],[40,84,1.7],[17,104,1.9],[272,62,2.3],[256,88,1.7],[281,108,2],[68,52,1.4],[230,54,1.5]].forEach(function(p){ o+=T.stern(p[0], p[1], p[2], k.F('#FFE27A'), k.ink, p[0]*7); });
      return o+T.g(28, 30, .95, T.wolke(1, '#fff', k.ink))+T.g(244, 40, .6, T.wolke(1, '#fff', k.ink)); }
    var a=svgBlatt(297, 210, bb.titel||'Bögen', (k.sw ? '' : '<rect width="297" height="210" fill="#FBF8FF"/>')+himmel()+schild(k, bb.titel, saetze(bb.unter), 148.5, 8)+figur()+bogenFlaeche(k, 'bg', k.sw ? 'anmalen' : 'voll')+
      '<g transform="translate(11 199.4) scale(.3)">'+schere()+'</g>');
    var c=svgBlatt(297, 210, rb.titel||'Regenbogen', (k.sw ? '' : '<rect width="297" height="210" fill="#FBF8FF"/>')+himmel()+schild(k, rb.titel, saetze(rb.unter), 148.5, 8)+figur()+bogenFlaeche(k, 'rb', 'platz')+
      '<path d="M8 197 H289" stroke="'+INK+'" stroke-width=".5" stroke-linecap="round"/>');
    return [a, c].map(function(s, i){ return {teil:'boegen', quer:true, format:'A4', html:blatt('boegen', 'A4', 'A4', '<div class="pp-dreh">'+s+'</div>', {klasse:'quer', name:i ? rb.titel : bb.titel})}; });
  }

  // ---------- Blatt zum Anmalen ----------
  // „bunt“ (UNICORN-478): dasselbe Bild in Farbe als zweites Blatt. Es kommt am Ende über das graue, so geht der Schluss ohne Stifte.
  function malblatt(k){ var m=k.papier.malblatt; return m ? bauBlatt(m, k).concat(m.bunt ? bauBlatt(m.bunt, k) : []) : []; }
  function bauBlatt(m, k){
    function gross(svg, x, y, b){ return svg.replace('<svg ', '<svg x="'+x+'" y="'+y+'" width="'+b+'" height="'+b+'" '); }
    var d=m.davor, a=String(m.ausschnitt||'0 0 200 200').split(/\s+/).map(Number), bb=m.breite||261, hh=r1(bb*a[3]/a[2]), rund=m.breite ? 5 : 0;   // mit eigener Breite: runde Ecken und Abstand zum Rahmen
    var innen=svgBlatt(297, 210, m.titel, rahmenIn(k, 297, 210)+schild(k, m.titel, m.unter, 148.5, 12)+
      '<svg x="'+r1((297-bb)/2)+'" y="'+r1((rund ? 196 : 200)-hh)+'" width="'+bb+'" height="'+hh+'" viewBox="'+a.join(' ')+'">'+(rund ? '<clipPath id="pp-bau-rund"><rect x="'+a[0]+'" y="'+a[1]+'" width="'+a[2]+'" height="'+a[3]+'" rx="'+rund+'"/></clipPath><g clip-path="url(#pp-bau-rund)">' : '')+gross(bild(m.bild, k), 0, 0, 200)+(d ? gross(bild(d.bild, k), d.x, d.y, d.b) : '')+(rund ? '</g>' : '')+'</svg>');
    return [{teil:'malblatt', quer:true, format:'A4', html:blatt('malblatt', 'A4', 'A4', '<div class="pp-dreh">'+innen+'</div>', {klasse:'quer', name:m.name||m.titel})}];
  }
  // Urkunden (UNICORN-478): eine je Kind, jede ein ganzes Blatt A4 (UNICORN-496, vorher vier je Blatt). Aufbau und Maße wie die Urkunde
  // der Party (druck.html), nur ohne Datum und mit leerer Zeile für den Namen. Damit ist der Schatz am Ende schon mitgedruckt.
  function urkunden(k){
    if(!k.papier.urkunde || k.partner) return [];
    welt(k);
    var n=Math.max(1, k.kinder || +((k.plan||{}).kinder) || ((k.tour.kinder||{}).standard) || 8), l=[], i, satz=T('@/texte.urkunde', k, {}), frei=(k.papier.karte||{}).figur;   // Figur ohne Hintergrund, wie auf der Karte
    for(i=0;i<n;i++) l.push({teil:'urkunden', quer:false, format:'A4', html:blatt('urkunden', 'A4', 'A4', rahmen(k, 210, 297)+szene(k, 1, 'pp-urk-szene')+
      '<svg class="pp-voll" viewBox="0 0 210 297" aria-hidden="true"><g transform="translate(105 17) scale(2.05)">'+schild(k, 'Urkunde', [], 0, 0, 62)+'</g><svg x="150" y="184" width="36" height="44" viewBox="0 0 36 44">'+Welten.teile.siegel(k.F, k.W.akzent, k.ink)+'</svg></svg>'+
      '<div class="pp-urk-bild">'+(frei && frei.datei ? bild({datei:frei.datei, name:k.figur}, k) : hauptfigur(k))+'</div><h2>Urkunde</h2><p class="pp-urk-name"></p><p class="pp-urk-satz">'+esc(satz)+'</p><p class="pp-urk-dank"><b>'+esc(k.figur||'')+'</b>sagt Danke!</p>',
      {name:'Urkunde '+(i+1)+' von '+n, klasse:'pp-urk', stil:stil(k, LEISE)})});
    return l;
  }

  // ---------- Blatt für Erwachsene ----------
  function dauer(tour, ort){ var d=tour.dauer||{}; return ort==='c' && d.minuten ? 'etwa '+d.minuten+' Minuten' : (d.text || (d.minuten ? 'etwa '+d.minuten+' Minuten' : '')); }
  function kartenName(k, mitArtikel){ var n=(k.papier.karte||{}).name||'Schatzkarte'; return mitArtikel ? (n==='Stadtplan' ? 'Der ' : 'Die ')+n : n; }
  function erwachsene(k){
    var e=k.papier.erwachsene; if(!e) return [];
    var S=k.tour.stationen||[], PS=k.papier.stationen||[], wo=orte(k, true, passtTabelle);
    function li(l){ return (l||[]).map(function(x){ var t=T(x, k, {}).replace('{dauer}', dauer(k.tour, k.ort)); return t ? '<li>'+esc(t)+'</li>' : ''; }).join(''); }
    var reihen=S.map(function(st, i){
      var ps=PS[i]||{}, nr=[], fz=[], sm=[], zt=[]; (ps.ablauf||[]).forEach(function(b){ if(b.art==='boegen') nr=nr.concat(b.nr||[]); if(b.art==='fetzen') fz=fz.concat(b.nr||[]); if(b.art==='sammeln') sm=sm.concat(b.nr||[]); if(b.art==='zutat') zt=zt.concat(b.nr||[]); });
      var ka=(k.papier.karten||[]).filter(function(x){ return x.st===i+1; }).map(function(x){ return x.liste||x.name; }).concat(T(ps.dazu, k, st)||[]).concat(k.mitWegen && i<S.length-1 ? ['Wegkarte '+(i+1)] : []);
      return '<tr><th scope="row"><b>'+(i+1)+'</b>'+esc(T(ps.titel||'@title', k, st))+'</th><td>'+esc(wo[i])+'</td><td>'+esc(ka.join(', ')||'–')+'</td><td>'+(nr.length || fz.length || sm.length || zt.length ? '<span class="pp-chips">'+chips(nr, k.papier)+fetzenChips(fz)+sammelChips(sm)+zutatChips(zt, k.papier)+'</span>' : '–')+'</td><td>'+esc(ps.loesung||'–')+'</td></tr>';
    }).join('');
    var innen=rahmen(k, 210, 297)+'<div class="pp-rand"><header class="pp-kopf"><div class="pp-bild pp-figur">'+hauptfigur(k)+'</div><div class="pp-kopf-t"><h2>'+esc(e.titel)+'</h2><p class="pp-wo">'+esc(e.unter||'')+'</p></div></header>'+
      '<div class="pp-inhalt pp-erw"><p class="pp-gesch">'+esc(e.geschichte||'')+'</p>'+
      '<div class="pp-spalten"><div><h3>Ihr braucht</h3><ul>'+li(e.braucht)+'</ul>'+(e.wermag ? '<p class="pp-wermag"><b>Wer mag, nimmt dazu:</b> '+esc(e.wermag.map(function(x){ return T(x, k, {}); }).filter(Boolean).join(' · '))+'</p>' : '')+'<h3>'+esc(T(e.vorherTitel||'Vorbereiten', k, {}).replace('{minuten}', T(e.minuten, k, {})).replace(k.ohneParty ? / ohne Einladen$/ : /^$/, ''))+'</h3><ol>'+li((e.vorher||[]).concat(k.mitWegen ? ['Die Wegkarten auseinanderschneiden. Karte 1 kommt zu Station 1, Karte 2 zu Station 2 und so weiter.'] : []))+'</ol></div>'+
      '<div><h3>'+esc(e.amTagTitel||'So läuft es')+'</h3><ul>'+li((k.mitWegen ? [kartenName(k, true)+' ist für euch. Darauf und unten in der Tabelle steht, wo jede Station liegt. Passt ein Platz nicht, nehmt eine Stelle gleich daneben. Die Kinder bekommen nur die Wegkarten.'] : []).concat(e.amTag||[]))+'</ul></div></div>'+
      '<h3>'+esc(e.blick||'Die Stationen')+'</h3><table class="pp-tab"><thead><tr><th scope="col">Station</th><th scope="col">Wo</th><th scope="col">Karten und Blätter</th><th scope="col">'+esc(e.spalteTeile||'Bögen')+'</th><th scope="col">Lösung</th></tr></thead><tbody>'+reihen+'</tbody></table></div>'+
      fuss(k, e.titel)+'</div>';
    return [{teil:'erwachsene', quer:false, format:'A4', html:blatt('erwachsene', 'A4', 'A4', innen, {klasse:'pp-karte', name:e.titel, stil:stil(k, LEISE)})}];
  }

  // ---------- Schatzkarte (UNICORN-434): gezeichnet in schatzkarte-kern.js, A3 quer; hier nur Texte, Bilder und Blattformat ----------
  function umbrechen(t, max, hoechstens){
    var out=[], z='';
    String(t||'').split(/\s+/).forEach(function(w){ if(!z) z=w; else if((z+' '+w).length<=max) z+=' '+w; else { out.push(z); z=w; } });
    if(z) out.push(z);
    if(out.length>hoechstens){ out=out.slice(0, hoechstens); out[hoechstens-1]=out[hoechstens-1].slice(0, max-2)+' …'; }
    return out;
  }
  // ---------- Wo liegt die Station? (UNICORN-534, UNICORN-547) ----------
  // Draußen mit Route der Ort aus dem Planer: „Zaun an der Lindenallee“, ohne Straßennamen „Zaun, nach etwa 480 m“. Heißen zwei gleich, bekommen beide die
  // Strecke dazu. Fand der Planer nichts Passendes („Wegpunkt“), steht dort der Platz aus der Geschichte mit der Strecke: Dort in der Nähe sucht ihr ihn.
  // Selbst gesetzte Stationen nennt der Planer nach der Geschichte („Kanonenkugeln an der Lindenallee“), hier heißen sie „Eure Stelle“.
  // Ohne Route und drinnen steht nur der Platz aus der Geschichte da.
  var ORT_ART=/^(Ecke|Zaun|Kreuzung|Übergang|Hügel|Spielplatz|Bank|Aussichtspunkt|Wegpunkt|Letzte Station)(?:\s+(.+))?$/, ORT_STRASSE=/^.*\s((?:an|am|auf|im|in|bei|beim|zum|zur|hinter|vor|unter|über|neben|zwischen)\s.+)$/i;
  // Ist ein Ort zu lang für seinen Platz, steht dort die Art mit der Strecke („Kreuzung, nach etwa 530 m“), auf der Stationskarte bleibt er ganz.
  function passtKarte(t){ var z=umbrechen(t, 33, 99); return z.length<3 && z.every(function(x){ return x.length<=33; }); }   // Liste auf der gemalten Karte: zwei Zeilen zu 33 Zeichen (schatzkarte-kern.js)
  function passtTabelle(t){ return t.length<=50; }   // Tabelle auf dem Blatt für Erwachsene, sonst wird das Blatt zu voll
  function meterText(k, i){   // Strecke vom Start bis zur Station; fehlt sie (Route über einen Link), aus der Route gemessen
    var st=k.plan.stationen, m=st[i].nachMeter, n=(k.tour.stationen||[]).length, j, e;
    if(typeof m!=='number' || !isFinite(m)) for(m=0, j=0;j<i;j++){ e=SchatzKarte.etappe(k.plan, n, j); if(!e) return ''; m+=e.laenge; }
    return m>0 ? 'nach etwa '+Math.max(10, Math.round(m/10)*10)+' m' : '';
  }
  // strassen: Straßennamen zeigen. passt: Prüfung, ob der Text an seinen Platz passt
  function orte(k, strassen, passt){
    var S=k.tour.stationen||[], PS=k.papier.stationen||[], geplant=k.ort!=='c' && !!k.plan && !!SchatzKarte.lage(k.plan, S.length);
    var l=S.map(function(st, i){
      var wo=T((PS[i]||{}).wo, k, st) || (typeof st.wo==='string' ? st.wo : ''); if(!geplant || i===0) return {text:wo};
      var name=String(k.plan.stationen[i].name||'').trim(), eigen=String(st.name||''), t, art='', wohin='', m=meterText(k, i);
      if(eigen && (name+' ').indexOf(eigen+' ')===0){ art='Eure Stelle'; wohin=name.slice(eigen.length).trim(); }
      else if((t=ORT_ART.exec(name))){ art=/^(Wegpunkt|Letzte Station)$/.test(t[1]) ? '' : t[1]; wohin=t[2]||''; }
      else if((t=ORT_STRASSE.exec(name))){ art='Eure Stelle'; wohin=t[1]; }
      if(!strassen) wohin='';
      if(!wohin) return {text:m ? (art||wo)+', '+m : wo};
      return {text:art ? art+' '+wohin : wohin.charAt(0).toUpperCase()+wohin.slice(1), m:m, kurz:m ? (art||'Am Weg')+', '+m : ''};
    });
    return l.map(function(o, i){
      var t=o.m && l.some(function(x, j){ return j!==i && x.text===o.text; }) ? o.text+', '+o.m : o.text;
      return passt && o.kurz && !passt(t) ? o.kurz : t;
    });
  }
  // Die Karte für Erwachsene nennt jede Station wie Planer und Blätter. Eigene Titel („Der letzte Ort“) stehen nur auf der Karte für die Kinder (UNICORN-547).
  function kartenDaten(k){
    var ka=k.papier.karte||{}, S=k.tour.stationen||[], PS=k.papier.stationen||[], eigen=ka.stationen||{}, fuerErwachsene=mitWegen(k), wo=orte(k, k.strassen, passtKarte), neben=ka.nebenspur && ((k.bilder||{}).SPUR||{})[ka.nebenspur];
    return {welt:ka.welt, titel:ka.titel, unter:fuerErwachsene ? 'Für Erwachsene: eure ganze Route auf einen Blick.' : ka.unter, liste:ka.liste, platz:ka.platz, heimweg:ka.heimweg, kreuz:ka.kreuz, sw:k.sw, strassen:!!k.strassen, fuer:k.fuer||'',
      plan:k.ort==='c' ? null : k.plan, umgebung:k.umgebung||null, ordner:'themen/'+(k.tour.id||k.thema||'')+'/', figur:ka.figur ? (ka.figur.bild ? Object.assign({}, ka.figur, {svg:bild(ka.figur.bild, k)}) : ka.figur) : null, begleiter:ka.begleiter||[],
      nebenspur:neben ? String(neben).replace(/^<g>|<\/g>$/g, '') : '',
      stationen:S.map(function(st, i){ var ps=PS[i]||{}, e=eigen[String(i+1)]||{}, b=e.geheim ? '' : bild(e.bild||ps.bild, k);   // „geheim“: ein Fragezeichen statt des Bilds, damit die Karte nichts verrät
        return {titel:T((!fuerErwachsene && e.titel)||ps.titel||'@title', k, st)||st.name||'', ort:wo[i], bild:b, geheim:!!e.geheim, voll:/<image/.test(b)}; })};
  }
  // Blattformate: 'a4' (eine Seite, gedreht wie die anderen Querblätter), 'a3' (eine Seite A3 quer), '2a4' (zwei Seiten A4 hochkant zum Zusammenkleben)
  function schatzkarte(k){
    var ka=k.papier.karte; if(!ka) return [];
    var d=kartenDaten(k), f=k.partner ? 'a3' : k.karteFormat||'a4', w=SchatzKarte.svg(Object.assign({kennung:'ska'}, d)), mehr={art:w.art, umgebung:w.umgebung};
    function voll(svg){ return svg.replace('<svg ', '<svg class="pp-voll" ').replace('class="pp-voll" class="sk-karte"', 'class="pp-voll sk-karte"'); }
    if(f==='a3') return [Object.assign({teil:'schatzkarte', quer:true, format:'A3', html:blatt('schatzkarte', 'A3', 'A3', voll(w.svg), {klasse:'a3k', name:ka.titel})}, mehr)];
    if(f==='2a4'){
      var g=.935, hb=210*g, oben=(297-297*g)/2, zwei=SchatzKarte.svg(Object.assign({kennung:'skb'}, d));   // halbe Karte je Blatt, 5 mm Rand für den Drucker, der Rest links am zweiten Blatt wird abgeschnitten
      return [w, zwei].map(function(x, i){
        var links=i ? 210-5-hb : 5, extra=i
          ? '<path d="M'+r1(links)+' 4 V293" stroke="'+INK+'" stroke-width=".4" stroke-dasharray="3 2"/><g transform="translate('+r1(links-3.4)+' 5) scale(.28)">'+schere()+'</g><text transform="translate('+r1(links-2.6)+' 160) rotate(-90)" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3" fill="'+LEISE+'">Blatt 2: hier abschneiden</text>'
          : '<text transform="translate('+r1(5+hb+4.6)+' 148.5) rotate(-90)" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3" fill="'+LEISE+'">Klebestreifen: Hier kommt Blatt 2 darauf</text>';
        return Object.assign({teil:'schatzkarte', quer:false, format:'A4', html:blatt('schatzkarte', 'A4', 'A4', '<svg class="pp-voll" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg"><svg x="'+r1(links)+'" y="'+r1(oben)+'" width="'+r1(hb)+'" height="'+r1(297*g)+'" viewBox="'+(i*210)+' 0 210 297">'+x.svg.replace('<svg ', '<svg x="0" y="0" width="420" height="297" ')+'</svg>'+extra+'</svg>', {name:ka.titel+', Blatt '+(i+1)+' von 2'})}, mehr);
      });
    }
    return [Object.assign({teil:'schatzkarte', quer:true, format:'A4', html:blatt('schatzkarte', 'A4', 'A3', '<div class="pp-dreh">'+voll(w.svg)+'</div>', {klasse:'quer', name:ka.titel})}, mehr)];
  }

  // ---------- Wegkarten (UNICORN-438): an jeder Station eine neue Karte mit dem Weg zur nächsten, gezeichnet in wegkarte-kern.js ----------
  // Nur draußen und mit Route. Texte in papier.json „karte.wege“: {schritt, sagt, saetze: [je Weg einer], suche: [je Weg ein verstecktes Ding {datei, b, h, wen}]}
  function mitWegen(k){ var w=(k.papier.karte||{}).wege, n=(k.tour.stationen||[]).length; return !!(w && k.ort!=='c' && !k.partner && k.plan && Wk && Wk.moeglich(k.plan, n)); }
  // Formate: 'a5' (zwei Karten je Blatt A4, dazwischen schneiden) oder 'a4' (eine je Blatt)
  function wegkarten(k){
    if(!mitWegen(k)) return [];
    var w=k.papier.karte.wege, d=kartenDaten(k), n=(k.tour.stationen||[]).length, l=[], out=[], i;
    for(i=0;i<n-1;i++){ var x=Wk.svg(Object.assign({}, d, {n:n, i:i, kennung:'wk'+(i+1), schritt:w.schritt, sagt:w.sagt, satz:(w.saetze||[])[i]||'', begleiter:w.suche && w.suche[i] ? [w.suche[i]] : []})); if(x) l.push(x); }
    function mehr(x){ return {art:'route', umgebung:x.umgebung, karten:x}; }
    // Klasse „wk“ (UNICORN-442): Im Druck passt sich das Blatt der bedruckbaren Fläche an, auch wenn der Browser einen eigenen Rand lässt (papier.html)
    if(k.wegeFormat==='a4') return l.map(function(x){ return Object.assign({teil:'wege', quer:false, format:'A4', html:blatt('wege', 'A4', 'A4', x.svg.replace('<svg class="sk-karte"', '<svg class="pp-voll sk-karte"'), {name:'Wegkarte '+x.nr, klasse:'wk'})}, mehr([x])); });
    for(i=0;i<l.length;i+=2){
      var paar=l.slice(i, i+2), innen=paar.map(function(x, j){ return x.svg.replace('<svg ', '<svg x="'+(j ? 153.3 : 4.7)+'" y="6.7" width="139" height="196.6" '); }).join('');
      out.push(Object.assign({teil:'wege', quer:true, format:'A4', html:blatt('wege', 'A4', 'A4', '<div class="pp-dreh"><svg class="pp-voll" viewBox="0 0 297 210" xmlns="http://www.w3.org/2000/svg">'+innen+
        '<path d="M148.5 3 V207" stroke="'+LEISE+'" stroke-width=".4" stroke-dasharray="3 2"/><g transform="translate(145.1 3.2) scale(.28)">'+schere()+'</g></svg></div>', {klasse:'quer wk', name:'Wegkarte '+paar.map(function(x){ return x.nr; }).join(' und ')})}, mehr(paar)));
    }
    return out;
  }

  // ---------- Vorlagen für „Alles selbst machen“ (UNICORN-368) ----------
  // papier.json „selbst.blaetter“: je Blatt Bilder im Raster zum Ausschneiden (spalten × zeilen), A4 hochkant.
  // „falten“: zwei Bilder übereinander, das obere auf dem Kopf. In der Mitte gefaltet steht das Blatt wie ein Dach, vorne ein Bild, hinten das andere (Krabbe: schläft und wach, UNICORN-455).
  // „knick“: unter dem Bild ein Streifen zum Knicken, damit die Figur steht. Schwarz-Weiß: Bilder blass zum Anmalen.
  function vorlageBlatt(v, k){
    var sp=Math.max(1, v.spalten||1), ze=Math.max(1, v.zeilen||1), unter=(v.unter||[]).filter(Boolean), oben=34+unter.length*5.2;
    var x0=14, b=182, y0=oben, h=297-13-oben, w=r1(b/sp), hz=r1(h/ze), bilder=v.bilder||[], out='', n=0, i, j;
    function setzen(svg, x, y, g){ return svg.replace('<svg ', '<svg x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(g)+'" height="'+r1(g)+'" '); }
    if(v.falten){
      var fg=Math.min(b, h/2)-12, fx=x0+(b-fg)/2, fy=y0+h/2, bo=setzen(bild(bilder[0], k, k.sw), 0, 0, fg), bu=setzen(bild(bilder[1]||bilder[0], k, k.sw), fx, fy+6, fg);
      out='<rect x="'+r1(fx-4)+'" y="'+r1(fy-fg-10)+'" width="'+r1(fg+8)+'" height="'+r1(2*fg+20)+'" rx="3" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="2.4 1.8"/>'+
        '<g transform="translate('+r1(fx+fg)+' '+r1(fy-6)+') rotate(180)">'+bo+'</g>'+bu+
        '<path d="M'+r1(fx-4)+' '+r1(fy)+' H'+r1(fx+fg+4)+'" stroke="'+INK+'" stroke-width=".5" stroke-dasharray="3 2"/>'+
        '<text x="'+r1(x0+b/2)+'" y="'+r1(fy+4.6)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.9" fill="'+LEISE+'">hier falten</text>';
      ze=0;
    }
    for(j=0;j<ze;j++) for(i=0;i<sp;i++){
      var x=x0+i*w, y=y0+j*hz, knick=!!v.knick, platz=knick ? hz-34 : hz, g=Math.min(w, platz)-8;
      out+='<rect x="'+r1(x+1)+'" y="'+r1(y+1)+'" width="'+r1(w-2)+'" height="'+r1(hz-2)+'" rx="3" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="2.4 1.8"/>';
      out+=setzen(bild(bilder[n%Math.max(1, bilder.length)], k, k.sw), x+(w-g)/2, y+(platz-g)/2, g); n++;
      if(knick) out+='<path d="M'+r1(x+12)+' '+r1(y+hz-20)+' H'+r1(x+w-12)+'" stroke="'+INK+'" stroke-width=".5" stroke-dasharray="3 2"/>'+
        '<text x="'+r1(x+w/2)+'" y="'+r1(y+hz-23)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="3.9" fill="'+LEISE+'">hier nach hinten knicken</text>';
    }
    var innen=svgBlatt(210, 297, v.titel||v.name, rahmenIn(k, 210, 297)+schild(k, v.titel||v.name, unter, 105, 14)+out+'<g transform="translate('+(x0+b-9)+' 14) scale(.36)">'+schere()+'</g>');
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
    var karteBild=(z.bild && z.bild.insel ? SchatzKarte.schatzinsel({kennung:'insel', sw:k.sw}) : bild(z.bild, k, k.sw)).replace('<svg ', '<svg x="0" y="0" width="210" height="297" ');
    var a=svgBlatt(210, 297, z.titel||'Schatzkarte in Fetzen', karteBild+'<g fill="none" stroke="#6B6B6B" stroke-width=".6" stroke-dasharray="3 2.5">'+lin+'</g>'+zahlen+
      '<g transform="translate(2.2 '+r1(R.y+R.h/(z.reihen||[2,3,2]).length-3.6)+') scale(.3)">'+schere()+'</g>');
    var zs=z.zusammen||{}, fig=hauptfigur(k);
    var c=svgBlatt(210, 297, zs.titel||'Blatt zum Zusammenlegen', (k.sw ? '' : '<rect width="210" height="297" fill="#FFFDF6"/>')+'<rect x="'+R.x+'" y="'+R.y+'" width="'+R.b+'" height="'+R.h+'" rx="5" fill="none" stroke="'+welt(k).ink+'" stroke-width=".8"/>'+platz+
      schild(k, zs.titel, (zs.unter||[]).map(function(t){ return T(t, k, {}); }), 105, 14, 96)+(fig ? fig.replace('<svg ', '<svg x="176" y="13" width="22" height="22" ') : ''));
    return [{teil:'fetzen', quer:false, format:'A4', html:blatt('fetzen', 'A4', 'A4', a, {name:z.titel})}, {teil:'fetzen', quer:false, format:'A4', html:blatt('fetzen', 'A4', 'A4', c, {name:zs.titel})}];
  }

  // ---------- Taler zum Ausschneiden (hochkant): 6 × 6, genug für 30 Kinder und eine Figur ----------
  // papier.json „taler“: {name, titel, unter, farbe, rand, zeichen (SVG-Pfad im Feld 0 0 20 20)}
  function talerBlatt(k){
    var t=k.papier.taler; if(!t) return [];
    var farbe=k.sw ? '#fff' : (t.farbe||'#F2B90F'), rand=k.sw ? INK : (t.rand||'#B8862B'), zeichen=t.zeichen||'', out='', r=12.7, n=0;
    welt(k); var rad='pp-gold'+(++bildNr), strahlen='', w;   // Münze: Rand aus kleinen Perlen, Strahlenkranz, Zeichen der Geschichte geprägt
    for(w=0;w<360;w+=15) strahlen+='<path transform="rotate('+w+')" d="M0 -10.1 L.75 -7.6 H-.75Z"/>';
    for(var y=0;y<6;y++) for(var x=0;x<6;x++){ var cx=r1(24.5+x*32.2), cy=r1(73+y*36.6); n++;
      out+='<g class="pp-taler" transform="translate('+cx+' '+cy+')"><circle r="'+r+'" fill="'+(k.sw ? '#fff' : 'url(#'+rad+')')+'" stroke="'+rand+'" stroke-width=".8"/><circle r="'+r1(r-1.5)+'" fill="none" stroke="'+rand+'" stroke-width=".75" stroke-dasharray=".05 1.45" stroke-linecap="round"/><circle r="'+r1(r-2.7)+'" fill="none" stroke="'+rand+'" stroke-width=".35"/><g fill="'+(k.sw ? 'none' : '#FFF3C2')+'" stroke="'+rand+'" stroke-width=".2" opacity=".85">'+strahlen+'</g>'+
        (zeichen ? (k.sw ? '' : '<path transform="translate(-6.7 -6.7) scale(.7)" d="'+zeichen+'" fill="none" stroke="#FFF3C2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')+'<path transform="translate(-7 -7) scale(.7)" d="'+zeichen+'" fill="none" stroke="'+rand+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' : '')+
        (k.sw ? '' : '<path d="M-9.6 -5.2 A10.9 10.9 0 0 1 -1.6 -10.8" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>')+'</g>'; }
    var fig=hauptfigur(k);
    var innen=svgBlatt(210, 297, t.titel||'Taler', (k.sw ? '' : '<defs><radialGradient id="'+rad+'" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#FFE58A"/><stop offset=".55" stop-color="'+farbe+'"/><stop offset="1" stop-color="'+rand+'"/></radialGradient></defs>')+rahmenIn(k, 210, 297)+schild(k, t.titel, (t.unter||[]).map(function(z){ return T(z, k, {}); }), 105, 14)+(fig ? fig.replace('<svg ', '<svg x="174" y="14" width="21" height="21" ') : '')+out+
      '<g transform="translate(11 55) scale(.3)">'+schere()+'</g>');
    return [{teil:'taler', quer:false, format:'A4', anzahl:n, html:blatt('taler', 'A4', 'A4', innen, {name:t.titel})}];
  }

  // ---------- Sammelteile: ein Blatt mit den Teilen zum Ausschneiden und ein Blatt, auf das sie am Ende kommen (hochkant, UNICORN-361) ----------
  // papier.json „sammeln“: {name, marke, titel, unter, bild (ein Teil), anzahl (7), mitte (Bild in der Mitte des Blatts zum Legen), legen: {titel, unter}}
  // Dino: sieben Farnblätter und das Nest-Blatt mit dem Ei. Jedes Teil trägt seine Zahl, auf dem Blatt zum Legen hat jede Zahl ihren Platz rund um die Mitte.
  function sammelBlaetter(k){
    var z=k.papier.sammeln; if(!z) return [];
    var n=Math.max(1, z.anzahl||7), sp=2, ze=Math.ceil(n/sp), unter=(z.unter||[]).map(function(t){ return T(t, k, {}); }).filter(Boolean), oben=34+unter.length*5.2;
    var x0=14, b=182, h=297-13-oben, w=r1(b/sp), hz=r1(h/ze), g=Math.min(w, hz)-10, teile='', i;
    function setzen(svg, x, y, gr, extra){ return String(svg||'').replace('<svg ', '<svg x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(gr)+'" height="'+r1(gr)+'" '+(extra||'')); }
    function zahl(x, y, nr, r){ return '<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="'+r+'" fill="#fff" stroke="'+INK+'" stroke-width=".5"/><text x="'+r1(x)+'" y="'+r1(y+r*.42)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="'+r1(r*1.15)+'" font-weight="800" fill="'+INK+'">'+nr+'</text>'; }
    welt(k); var teilBild=bild(z.bild, k, k.sw), blassAttr=k.sw ? 'opacity=".5" ' : '';   // Schwarz-Weiß: blass zum Anmalen
    for(i=0;i<n;i++){
      var x=x0+(i%sp)*w, y=oben+Math.floor(i/sp)*hz;
      teile+='<g class="pp-sammel" data-nr="'+(i+1)+'"><rect x="'+r1(x+1)+'" y="'+r1(y+1)+'" width="'+r1(w-2)+'" height="'+r1(hz-2)+'" rx="3" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="2.4 1.8"/>'+
        setzen(teilBild, x+(w-g)/2, y+(hz-g)/2, g, blassAttr)+zahl(x+9, y+9, i+1, 5)+'</g>';
    }
    var fig=hauptfigur(k), figur=fig ? fig.replace('<svg ', '<svg x="174" y="14" width="21" height="21" ') : '';
    var a=svgBlatt(210, 297, z.titel||z.name, rahmenIn(k, 210, 297)+schild(k, z.titel||z.name, unter, 105, 14)+figur+teile+'<g transform="translate(15 '+r1(oben-6.2)+') scale(.3)">'+schere()+'</g>');
    // Blatt zum Legen: die Mitte groß, rundherum die Plätze, blass und gestrichelt, jeder mit seiner Zahl
    var lg=z.legen||{}, cx=105, cy=172, rx=62, ry=80, g2=Math.min(52, g), plaetze='', mitte=bild(z.mitte, k), gm=84;
    for(i=0;i<n;i++){
      var wk=-90+i*360/n, rad=wk*Math.PI/180, px=cx+Math.cos(rad)*rx, py=cy+Math.sin(rad)*ry;
      plaetze+='<g class="pp-platz-sammel" data-nr="'+(i+1)+'"><circle cx="'+r1(px)+'" cy="'+r1(py)+'" r="'+r1(g2/2)+'" fill="none" stroke="'+LEISE+'" stroke-width=".5" stroke-dasharray="1.6 1.4"/>'+
        '<g transform="rotate('+r1(wk+90)+' '+r1(px)+' '+r1(py)+')">'+setzen(teilBild, px-g2/2+4, py-g2/2+4, g2-8, 'opacity=".22" ')+'</g>'+zahl(px, py, i+1, 6.5)+'</g>';
    }
    var c=svgBlatt(210, 297, lg.titel||'Blatt zum Legen', rahmenIn(k, 210, 297)+
      schild(k, lg.titel, (lg.unter||[]).map(function(t){ return T(t, k, {}); }), 105, 14)+figur+plaetze+(mitte ? setzen(mitte, cx-gm/2, cy-gm/2, gm) : ''));
    return [{teil:'sammeln', quer:false, format:'A4', anzahl:n, html:blatt('sammeln', 'A4', 'A4', a, {name:z.titel||z.name})}, {teil:'sammeln', quer:false, format:'A4', html:blatt('sammeln', 'A4', 'A4', c, {name:lg.titel})}];
  }

  // ---------- Zutaten zum Ausschneiden und Kessel-Blatt zum Auflegen (hochkant, Ritter, UNICORN-367) ----------
  // papier.json „zutaten“: {name, titel, unter, marke, liste: [{nr, wort, farbe, was}], kessel: {titel, unter, bild}}
  // Jede Zutat ist ein runder Chip mit Zahl, Farbwort und Namen, mit „form: stern“ ein Stern. Auf dem Kessel-Blatt hat jede Zutat ihren Platz mit derselben Zahl.
  function zutatenBlaetter(k){
    var z=k.papier.zutaten; if(!z) return [];
    var l=z.liste||[], fig=hauptfigur(k), chipsOut='', plaetze='';
    function figur(){ return fig ? fig.replace('<svg ', '<svg x="174" y="14" width="21" height="21" ') : ''; }
    function saetze(v){ return (v||[]).map(function(t){ return T(t, k, {}); }); }
    l.forEach(function(x, i){
      var cx=i%2 ? 148 : 62, cy=88+Math.floor(i/2)*71, r=30, fuell=k.sw ? blass(x.farbe, .88) : x.farbe, schrift=k.sw || hell(x.farbe)>0.6 ? INK : '#fff', was=umbrechen(T(x.was, k, {}), 16, 2);
      chipsOut+='<g class="pp-zutat" data-nr="'+x.nr+'">'+zutatForm(x, cx, cy, r, 'fill="'+fuell+'" stroke="'+INK+'" stroke-width=".6"')+zutatForm(x, cx, cy, r-3, 'fill="none" stroke="'+schrift+'" stroke-width=".45" stroke-dasharray=".1 1.4" stroke-linecap="round"')+
        '<text x="'+cx+'" y="'+(cy-6)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="17" font-weight="800" fill="'+schrift+'">'+x.nr+'</text>'+
        '<text x="'+cx+'" y="'+(cy+3.5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="5.2" font-weight="800" fill="'+schrift+'">'+esc(x.wort)+'</text>'+
        was.map(function(t, j){ return '<text x="'+cx+'" y="'+r1(cy+10+j*5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4.3" font-weight="600" fill="'+schrift+'">'+esc(t)+'</text>'; }).join('')+'</g>';
      var px=40+(i%3)*65, py=200+Math.floor(i/3)*58;
      plaetze+='<g class="pp-platz-zutat" data-nr="'+x.nr+'">'+zutatForm(x, px, py, 26, 'fill="'+(k.sw ? '#fff' : blass(x.farbe, .82))+'" stroke="'+INK+'" stroke-width=".5" stroke-dasharray="1.6 1.4"')+
        '<text x="'+px+'" y="'+(py+5)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="18" font-weight="800" fill="'+LINIE+'">'+x.nr+'</text>'+
        '<text x="'+px+'" y="'+(py+13)+'" text-anchor="middle" font-family="'+SCHRIFT+'" font-size="4.4" font-weight="700" fill="'+LEISE+'">'+esc(x.wort)+'</text></g>';
    });
    var a=svgBlatt(210, 297, z.titel||'Zutaten', rahmenIn(k, 210, 297)+schild(k, z.titel, saetze(z.unter), 105, 14)+figur()+chipsOut+'<g transform="translate(23 62) scale(.3)">'+schere()+'</g>');
    var ks=z.kessel||{}, topf=ks.bild ? bild(ks.bild, k, k.sw).replace('<svg ', '<svg x="47" y="47" width="116" height="116" ') : '';
    var c=svgBlatt(210, 297, ks.titel||'Kessel-Blatt', rahmenIn(k, 210, 297)+schild(k, ks.titel, saetze(ks.unter), 105, 14)+figur()+topf+plaetze);
    return [{teil:'zutaten', quer:false, format:'A4', html:blatt('zutaten', 'A4', 'A4', a, {name:z.titel})}, {teil:'zutaten', quer:false, format:'A4', html:blatt('zutaten', 'A4', 'A4', c, {name:ks.titel})}];
  }

  // ---------- Alles zusammen ----------
  var STANDARD=['erwachsene', 'schatzkarte', 'stationen', 'bildkarten', 'boegen', 'malblatt', 'urkunden'];
  var BAU={erwachsene:erwachsene, schatzkarte:schatzkarte, wege:wegkarten, stationen:stationen, bildkarten:bildkarten, boegen:bogenBlaetter, malblatt:malblatt, fetzen:fetzenBlaetter, taler:talerBlatt, sammeln:sammelBlaetter, zutaten:zutatenBlaetter, urkunden:urkunden};
  function teile(papier){
    var p=papier||{}, m=p.malblatt;
    var name={erwachsene:(p.erwachsene||{}).titel||'Blatt für Erwachsene', schatzkarte:(p.karte||{}).name||'Schatzkarte', wege:'Wegkarten', stationen:'Stationskarten', bildkarten:'Bildkarten',
      boegen:'Bögen und Regenbogen-Blatt', malblatt:m && (m.name||m.titel), fetzen:(p.fetzen||{}).name, taler:(p.taler||{}).name, sammeln:(p.sammeln||{}).name, zutaten:(p.zutaten||{}).name, urkunden:(p.urkunde||{}).name};
    return (p.teile||STANDARD).reduce(function(l, id){ return l.concat(id==='schatzkarte' && (p.karte||{}).wege ? [id, 'wege'] : [id]); }, []).filter(   // Wegkarten gehören zur Schatzkarte
      function(id){ return BAU[id] && (id!=='malblatt' || m) && (id!=='boegen' || p.boegen) && (id!=='fetzen' || p.fetzen) && (id!=='taler' || p.taler) && (id!=='sammeln' || p.sammeln) && (id!=='zutaten' || p.zutaten) && (id!=='urkunden' || p.urkunde); })
      .map(function(id){ return {id:id, name:name[id]||id, wofuer:(p.wofuer||{})[id]||''}; });   // wofür das Blatt ist, aus papier.json (UNICORN-557): steht in der Druckliste
  }
  function blaetter(tour, papier, opt){
    opt=opt||{};
    var k={tour:tour, papier:papier, ort:opt.ort==='c' ? 'c' : 'a', sw:!!opt.sw, plan:opt.plan||null, bilder:opt.bilder||null, partner:!!opt.partner, figur:papier.figur||'', st:{}, thema:opt.thema||tour.id||'', umgebung:opt.umgebung||null, strassen:!!opt.strassen, fuer:opt.fuer||'', karteFormat:opt.karteFormat||'', wegeFormat:opt.wegeFormat||'a5', kinder:+opt.kinder||0, ohneParty:!!opt.ohneParty};   // ohneParty: Schnellstart, dort lädt niemand ein (UNICORN-570)
    k.mitWegen=mitWegen(k);
    if(opt.teil==='karte') return schatzkarte(k);
    if(opt.teil==='wege') return wegkarten(k);
    if(opt.teil==='selbst') return ((papier.selbst||{}).blaetter||[]).map(function(v){ return vorlageBlatt(v, k); }).concat(selbstWieder(papier).reduce(function(l, id){ return l.concat(BAU[id](k)); }, []));   // „Zum Selbermachen“ (UNICORN-368), dazu Teile aus „selbst.wieder“, sonst Bögen, wo es sie gibt (UNICORN-369, UNICORN-370)
    return teile(papier).reduce(function(l, t){ return l.concat(BAU[t.id](k)); }, []);
  }
  // Gedruckter Text eines Blatts, ohne Auszeichnung (für die Prüfung: kein Tablet-Wort auf Papier)
  function klartext(html){ return String(html).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }

  var PK={ blaetter:blaetter, teile:teile, selbstTeile:selbstTeile, text:text, klartext:klartext, bild:bild, kartenDaten:kartenDaten, mitWegen:mitWegen, A4:A4 };
  if(typeof module!=='undefined' && module.exports) module.exports=PK; else wurzel.PapierKern=PK;
})(this);
