// Buch (UNICORN-180, UNICORN-184): eine Bildergeschichte als Buch zum Blättern. Erst für Wichtel Bommi, gedacht für jedes Abenteuer.
// Hochformat: eine Seite (Bild oben, Text darunter). Querformat ab 4:3: Doppelseite (Bild links, Text rechts, Bund in der Mitte).
// Blättern: Wischen (die Seite folgt dem Finger und schnappt ab einem Drittel oder bei schnellem Wisch), Tippzonen (rechtes Drittel vor,
// linkes zurück), Pfeile, Pfeiltasten und Leertaste. Die Seite schlägt um den Bund um (rotateY), nur transform und opacity bewegen sich.
// „Weniger Bewegung“: kein Umschlag, die alte Seite blendet in --dauer-kurz aus.
// Laden: Die nächsten zwei Seiten (Bild und Ton) werden vorgeladen. Text, Punkte und Pfeile wechseln erst mit dem Bild, spätestens nach 1,5 s.
// Weiterlesen: Die Seite je Geschichte steht im Gerät (opt.merken = {schluessel, id}), 1 = erste Seite.
//
// Aufbau im HTML (Beispiel wichtel-kind.html): Szene > Bühne > .blatt (img + p) und optional die Schluss-Seite (.blatt.schluss),
// beide mit .teil-bild und .teil-text, dazu Pfeile, Leiste, Seitenzahl und Punkte. Stil in buch.css.
// Ohne window.Bewegung lauffähig; Dauer und Kurven kommen aus den Variablen --dauer-* und --kurve-* (basis.css), sonst feste Werte.
(function(root){
  'use strict';
  var doc=root.document;
  var FERTIG_NACH=1500;   // höchstens so lange auf ein Bild warten
  function jetzt(){ return (root.performance && performance.now) ? performance.now() : Date.now(); }
  function wert(name){ try{ return getComputedStyle(doc.documentElement).getPropertyValue(name).trim(); }catch(e){ return ''; } }
  function dauer(name, ersatz){ var m=/^([\d.]+)\s*(ms|s)$/.exec(wert(name)); return m ? Math.round(+m[1]*(m[2]==='s'?1000:1)) : ersatz; }
  function kurve(name, ersatz){ return wert(name) || ersatz; }
  function weniger(){ try{ return root.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function lies(k){ try{ return JSON.parse(root.localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function schreib(k,v){ try{ root.localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function warte(ms){ return new Promise(function(ok){ setTimeout(ok, ms); }); }
  function knopfZiel(t){ return !!(t && t.closest && t.closest('button, a, input, label, textarea, select, .lesezeichen, [data-tipp]')); }
  function zwischen(a, x, b){ return Math.max(a, Math.min(b, x)); }

  // Sichtbare Kopie einer Seite oder einer Hälfte (Bild/Text), fürs Umblättern. Ohne IDs, nicht bedienbar.
  function kopie(buehne, seite, teil){
    var quelle=teil ? seite.querySelector('.teil-'+teil) : seite;
    var r=quelle.getBoundingClientRect(), rb=buehne.getBoundingClientRect();
    var h=seite.cloneNode(!teil);
    h.removeAttribute('id'); h.removeAttribute('hidden'); h.classList.add('kopie');
    if(teil){ h.classList.add('kopie-teil'); h.appendChild(quelle.cloneNode(true)); }
    [].forEach.call(h.querySelectorAll('[id]'), function(e){ e.removeAttribute('id'); });
    h.setAttribute('aria-hidden', 'true'); h.setAttribute('inert', '');
    var tq=quelle.classList.contains('teil-text') ? quelle : quelle.querySelector('.teil-text');
    return { el:h, x:r.left-rb.left, y:r.top-rb.top, b:r.width, h:r.height, scroll: tq ? tq.scrollTop : 0 };
  }
  function setze(el, x, y, b, h){ el.style.left=x+'px'; el.style.top=y+'px'; el.style.width=b+'px'; el.style.height=h+'px'; }
  function nachScroll(k){ if(!k.scroll) return; var t=k.el.classList.contains('teil-text') ? k.el : k.el.querySelector('.teil-text'); if(t) t.scrollTop=k.scroll; }

  // Stand eines Umschlags bei Fortschritt p (0 = flach rechts, 1 = ganz umgeschlagen nach links).
  function stand(p){
    return { dreh:'rotateY('+(-180*p).toFixed(2)+'deg)', vorn: p<.5 ? p*1.6 : .8, hinten: p>.5 ? (1-p)*1.6 : .8, unten: 1-p };
  }

  function Buch(o){
    var b=this;
    b.o=o; b.seiten=o.seiten; b.n=o.seiten.length+(o.schluss?1:0);
    b.szene=o.szene; b.buehne=o.buehne; b.blatt=o.blatt; b.bild=o.bild; b.text=o.text; b.schlussEl=o.schluss||null;
    b.aktuell=-1; b.ziel=0; b.token=0; b.lauf=null; b.zug=null; b.cache={}; b.quer=false;
    try{ b.mq=root.matchMedia('(orientation: landscape) and (min-aspect-ratio: 4/3)'); }catch(e){ b.mq=null; }
    b.punkte=o.punkte; if(b.punkte) b.punkte.innerHTML=b.seiten.map(function(){ return '<span></span>'; }).join('');
    // Bild: erst zeigen, wenn es da ist (sonst stünde neuer Text unter altem Bild). Fehlt es, das Ersatzbild.
    b.bild.addEventListener('load', function(){ b.bild.classList.remove('laedt'); });
    b.bild.addEventListener('error', function(){ if(o.ersatz && b.bild.getAttribute('src')!==o.ersatz) b.bild.src=o.ersatz; else b.bild.classList.remove('laedt'); });
    if(o.weiter) o.weiter.onclick=function(){ b.vor(); };
    if(o.zurueck) o.zurueck.onclick=function(){ b.zurueck(); };
    b.gesten();
    doc.addEventListener('keydown', function(e){
      if(b.szene.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
      var k=e.key, feld=knopfZiel(e.target);
      if(k==='ArrowRight' || k==='PageDown' || (!feld && (k===' ' || k==='Spacebar'))){ e.preventDefault(); b.vor(); }
      else if(k==='ArrowLeft' || k==='PageUp'){ e.preventDefault(); b.zurueck(); }
    });
    root.addEventListener('resize', function(){ b.layout(); });
  }
  var P=Buch.prototype;

  // Leise (UNICORN-197 B): Beim Vorlesen tritt der Text zurück: Bild größer, Text kleiner und blasser.
  // Der Text bekommt data-tipp: Ein Tipp darauf blättert nicht, die Seite holt ihn damit groß zurück.
  P.leise=function(an){
    var b=this, tt=b.text.closest('.teil-text'); an=!!an;
    if(!!b.istLeise===an) return;
    b.istLeise=an; b.szene.classList.toggle('leise', an);
    if(tt){ if(an) tt.setAttribute('data-tipp', ''); else tt.removeAttribute('data-tipp'); }
    b.layout();
  };
  P.istSchluss=function(i){ return !!this.schlussEl && i===this.n-1; };
  P.seiteEl=function(i){ return this.istSchluss(i) ? this.schlussEl : this.blatt; };
  P.seite=function(){ return this.aktuell; };
  P.anzahl=function(){ return this.n; };

  // ---------- Vorladen ----------
  P.holen=function(i){
    var b=this; if(i<0 || i>=b.seiten.length) return null;
    var c=b.cache[i]; if(c) return c;
    var img=new Image(); c=b.cache[i]={ img:img, ok:false, fehler:false };
    c.fertig=new Promise(function(ok){
      img.onload=function(){ var d=img.decode ? img.decode()['catch'](function(){}) : Promise.resolve(); d.then(function(){ c.ok=true; ok(); }); };
      img.onerror=function(){ c.fehler=true; ok(); };
    });
    img.src=b.seiten[i].bild;
    var t=b.seiten[i].ton; if(t) try{ fetch(t)['catch'](function(){}); }catch(e){}
    return c;
  };
  P.vorladen=function(i){ this.holen(i); this.holen(i+1); this.holen(i+2); this.holen(i-1); };
  P.istBereit=function(i){ if(this.istSchluss(i)) return true; var c=this.holen(i); return !!(c && (c.ok || c.fehler)); };
  P.bereit=function(i){
    if(this.istBereit(i)) return Promise.resolve();
    return Promise.race([this.holen(i).fertig, warte(FERTIG_NACH)]);
  };

  // ---------- Inhalt und Anzeige ----------
  P.inhalt=function(i){   // nur der Inhalt der Grundseite (unter den Kopien)
    var b=this, s=b.istSchluss(i);
    b.blatt.hidden=s; if(b.schlussEl) b.schlussEl.hidden=!s;
    if(!s){
      var d=b.seiten[i], c=b.holen(i);
      if(b.bild.getAttribute('src')!==d.bild){ b.bild.classList.toggle('laedt', !c.ok); b.bild.src=d.bild; }
      b.text.textContent=d.text;
      var tt=b.text.closest('.teil-text'); if(tt) tt.scrollTop=0;
    }
    if(b.o.beiInhalt) b.o.beiInhalt(i, { schluss:s });   // Seiten-Schmuck (z. B. Knopf nur auf Seite 1), bevor Kopien entstehen
  };
  P.anzeige=function(i){   // Pfeile, Punkte, Seitenzahl: wechseln mit der Seite
    var b=this, o=b.o, s=b.istSchluss(i);
    b.aktuell=i;
    if(o.zurueck) o.zurueck.disabled=i<=0;
    if(o.weiter) o.weiter.disabled=i>=b.n-1;
    if(b.punkte) [].forEach.call(b.punkte.children, function(p,k){ p.className=k===i?'an':(k<i?'war':''); });
    if(o.seitenzahl) o.seitenzahl.textContent=s ? '' : 'Seite '+(i+1)+' von '+b.seiten.length;
    b.szene.setAttribute('data-seite', String(i+1)); b.szene.classList.toggle('am-schluss', s);
    if(o.beiSeite) o.beiSeite(i, { schluss:s, letzte:i===b.seiten.length-1 });
  };
  P.gelandet=function(i, ohneMerken){
    var b=this, m=b.o.merken;
    if(m && !ohneMerken){ var alle=lies(m.schluessel)||{}; if(i>0 && !b.istSchluss(i)) alle[m.id]=i+1; else delete alle[m.id]; schreib(m.schluessel, alle); }
    b.vorladen(i);
    if(b.o.beiLandung) b.o.beiLandung(i, { schluss:b.istSchluss(i) });
  };
  P.lesezeichen=function(){ var m=this.o.merken; if(!m) return 0; var s=+((lies(m.schluessel)||{})[m.id])||0; return s>1 && s<=this.seiten.length ? s : 0; };

  // ---------- Öffnen und Blättern ----------
  // Öffnen ändert das Lesezeichen nicht (sonst wäre „Weiterlesen“ weg, bevor jemand blättert).
  P.oeffnen=function(i){ var b=this; i=zwischen(0, i||0, b.n-1); b.token++; b.ziel=i; b.layout(); b.inhalt(i); b.anzeige(i); b.gelandet(i, true); };
  P.vor=function(){ this.gehe(this.ziel+1); };
  P.zurueck=function(){ this.gehe(this.ziel-1); };
  P.gehe=function(ziel, art){
    var b=this; ziel=zwischen(0, ziel, b.n-1);
    if(b.zug) return;   // Finger ist auf der Seite
    if(b.lauf) b.lauf.fertig();
    b.ziel=ziel;
    if(ziel===b.aktuell){ b.token++; return; }
    var t=++b.token; b.vorladen(ziel);
    b.bereit(ziel).then(function(){ if(t===b.token && b.ziel===ziel && !b.zug) b.blaettern(b.aktuell, ziel, art); });
  };

  // Baut die Kopien für einen Umschlag von `von` nach `nach` und stellt die Grundseite schon auf `nach`.
  // Liefert {setze(p), animiere(p0,p1,dauer,kurve), weg()}. p läuft in Vorwärts-Richtung: vorwärts 0→1, rückwärts 1→0.
  P.bauen=function(von, nach){
    var b=this, bu=b.buehne, vorwaerts=nach>von, alt=b.seiteEl(von);
    var teile=[], quer=b.quer;
    var altGanz=!quer ? kopie(bu, alt) : null, altBild=quer ? kopie(bu, alt, 'bild') : null, altText=quer ? kopie(bu, alt, 'text') : null;
    b.inhalt(nach);
    var neu=b.seiteEl(nach);
    var neuGanz=!quer ? kopie(bu, neu) : null, neuBild=quer ? kopie(bu, neu, 'bild') : null, neuText=quer ? kopie(bu, neu, 'text') : null;
    function hin(k, x, y, br, h, klasse){ var e=k ? k.el : doc.createElement('div'); if(klasse) e.classList.add(klasse); setze(e, x, y, br, h); bu.appendChild(e); teile.push(e); if(k) nachScroll(k); return e; }
    var vorn, hinten;   // rückwärts liegt die alte Seite still unter dem Blatt, bis es sie zudeckt
    if(!quer){
      if(!vorwaerts) hin(altGanz, altGanz.x, altGanz.y, altGanz.b, altGanz.h);
      vorn=vorwaerts ? altGanz : neuGanz;
    } else {
      if(vorwaerts) hin(altBild, altBild.x, altBild.y, altBild.b, altBild.h);
      else hin(altText, altText.x, altText.y, altText.b, altText.h);
      vorn=vorwaerts ? altText : neuText; hinten=vorwaerts ? neuBild : altBild;
    }
    // Schatten auf der Fläche, die frei wird oder zugedeckt wird
    var sx=quer ? (vorwaerts ? altText.x : altBild.x) : vorn.x, sy=vorn.y, sb=vorn.b, sh=vorn.h;
    var schatten=hin(null, sx, sy, sb, sh, 'buch-schatten'); if(quer) schatten.classList.add(vorwaerts ? 'rechts' : 'links');
    // Das Blatt: dreht um den Bund (linke Kante der rechten Seite bzw. der Einzelseite)
    var dreh=hin(null, vorn.x, vorn.y, vorn.b, vorn.h, 'buch-dreh');
    var fv=doc.createElement('div'); fv.className='buch-flaeche vorn'; setze(vorn.el, 0, 0, vorn.b, vorn.h); fv.appendChild(vorn.el);
    var sv=doc.createElement('i'); sv.className='dreh-schatten'; fv.appendChild(sv); dreh.appendChild(fv); nachScroll(vorn);
    var fh=null, sHinten=null;
    if(hinten){ fh=doc.createElement('div'); fh.className='buch-flaeche hinten'; setze(hinten.el, 0, 0, hinten.b, hinten.h); fh.appendChild(hinten.el);
      sHinten=doc.createElement('i'); sHinten.className='dreh-schatten'; fh.appendChild(sHinten); dreh.appendChild(fh); nachScroll(hinten); }
    var anims=[];
    var z={
      setze:function(p){ var s=stand(p); dreh.style.transform=s.dreh; sv.style.opacity=s.vorn; if(sHinten) sHinten.style.opacity=s.hinten; schatten.style.opacity=s.unten; },
      animiere:function(p0, p1, ms, k){
        z.stopp(); var N=10, fd=[], fv2=[], fh2=[], fs=[];
        for(var j=0;j<=N;j++){ var s=stand(p0+(p1-p0)*j/N); fd.push({transform:s.dreh}); fv2.push({opacity:s.vorn}); fh2.push({opacity:s.hinten}); fs.push({opacity:s.unten}); }
        var t={ duration:Math.max(1, ms), easing:k, fill:'forwards' };
        anims=[dreh.animate(fd, t), sv.animate(fv2, t), schatten.animate(fs, t)];
        if(sHinten) anims.push(sHinten.animate(fh2, t));
        return anims[0].finished;
      },
      stopp:function(){ anims.forEach(function(a){ try{ a.cancel(); }catch(e){} }); anims=[]; },
      weg:function(){ z.stopp(); teile.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); teile=[]; },
      vorwaerts:vorwaerts
    };
    z.setze(vorwaerts ? 0 : 1);
    return z;
  };

  P.blaettern=function(von, nach, art){
    var b=this;
    if(art==='sofort' || von<0 || !b.szene.offsetWidth || typeof b.blatt.animate!=='function'){ b.inhalt(nach); b.anzeige(nach); b.gelandet(nach); return; }
    var lauf={ fertig:null }, fertig=false, z=null, teile=[];
    function ende(){ if(fertig) return; fertig=true; if(z) z.weg(); teile.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); if(b.lauf===lauf) b.lauf=null; b.gelandet(nach); }
    lauf.fertig=ende; b.lauf=lauf;
    // Sicherung (UNICORN-195): Hält das Gerät die Bewegung an (Bildschirm aus, Stromsparen), landet die Seite trotzdem.
    setTimeout(ende, dauer('--dauer-seite', 500)+600);
    if(weniger()){
      // Ohne Umschlag: die alte Seite liegt kurz oben und blendet aus (Einblenden in --dauer-kurz).
      var alt=b.seiteEl(von), k=kopie(b.buehne, alt);
      b.inhalt(nach); setze(k.el, k.x, k.y, k.b, k.h); b.buehne.appendChild(k.el); nachScroll(k); teile.push(k.el);
      b.anzeige(nach);
      var a=k.el.animate([{opacity:1},{opacity:0}], { duration:dauer('--dauer-kurz', 120), easing:'ease-out', fill:'forwards' });
      a.finished.then(ende, ende);
      return;
    }
    z=b.bauen(von, nach); b.anzeige(nach);
    var ms=dauer('--dauer-seite', 500), k2=kurve('--kurve-rein', 'cubic-bezier(.2,1,.3,1)');
    z.animiere(z.vorwaerts?0:1, z.vorwaerts?1:0, ms, k2).then(ende, ende);
  };

  // ---------- Finger, Tippzonen ----------
  P.gesten=function(){
    var b=this, bu=b.buehne, d=null;
    function breite(){ var r=b.blatt.hidden && b.schlussEl ? b.schlussEl.getBoundingClientRect() : b.blatt.getBoundingClientRect(); return Math.max(120, b.quer ? r.width/2 : r.width); }
    function los(){ root.removeEventListener('pointermove', zieh, true); root.removeEventListener('pointerup', hoch, true); root.removeEventListener('pointercancel', abbruch, true); }
    function runter(e){
      if(d || (e.button!=null && e.button>0) || knopfZiel(e.target) || b.szene.hidden) return;
      if(b.lauf) b.lauf.fertig();
      d={ id:e.pointerId, x0:e.clientX, y0:e.clientY, t0:jetzt(), dx:0, dy:0, entschieden:false, aktiv:false, ziel:null, spur:[{x:e.clientX, t:jetzt()}] };
      root.addEventListener('pointermove', zieh, true); root.addEventListener('pointerup', hoch, true); root.addEventListener('pointercancel', abbruch, true);
    }
    function fortschritt(){ var p=-d.dx/breite(); if(!d.vorwaerts) p=1-d.dx/breite(); return zwischen(0, p, 1); }
    function zieh(e){
      if(!d || e.pointerId!==d.id) return;
      d.dx=e.clientX-d.x0; d.dy=e.clientY-d.y0; d.spur.push({x:e.clientX, t:jetzt()}); if(d.spur.length>6) d.spur.shift();
      if(!d.entschieden){
        if(Math.abs(d.dx)>10 && Math.abs(d.dx)>Math.abs(d.dy)*1.2){
          d.entschieden=true; d.vorwaerts=d.dx<0; d.ziel=b.ziel+(d.vorwaerts?1:-1);
          if(d.ziel<0 || d.ziel>=b.n){ d.ziel=null; return; }
          b.token++;   // wartende Blätter-Wünsche verwerfen
          if(!weniger() && b.istBereit(d.ziel) && b.ziel===b.aktuell && typeof b.blatt.animate==='function'){
            d.aktiv=true; d.von=b.aktuell; b.zug=b.bauen(d.von, d.ziel);
          }
        } else if(Math.abs(d.dy)>12){ d.entschieden=true; d.ziel=null; }
      }
      if(d.aktiv && b.zug){ b.zug.setze(fortschritt()); if(e.cancelable) e.preventDefault(); }
    }
    function tempo(x){ var s=x.spur, a=s[0], z=s[s.length-1], dt=z.t-a.t; return dt>=16 ? (z.x-a.x)/dt : 0; }   // px/ms über die letzten Bewegungen
    function hoch(e){
      if(!d || e.pointerId!==d.id) return; los();
      var x=d; d=null;
      if(x.aktiv){
        if(!b.zug) return;   // inzwischen gedreht (layout hat den Zug aufgelöst)
        var p=zwischen(0, x.vorwaerts ? -x.dx/breite() : 1-x.dx/breite(), 1), v=tempo(x);
        var weit=x.vorwaerts ? p>=1/3 : p<=2/3, schnell=x.vorwaerts ? v<-.45 : v>.45;
        landen(x, (weit || schnell) && !(x.vorwaerts ? v>.45 : v<-.45), p);
        return;
      }
      if(x.ziel!=null){ if(Math.abs(x.dx)>50 || Math.abs(tempo(x))>.45) b.gehe(x.ziel); return; }
      // Tippen: rechtes Drittel vor, linkes Drittel zurück
      if(!x.entschieden && Math.abs(x.dx)<10 && Math.abs(x.dy)<10 && jetzt()-x.t0<700){
        var r=bu.getBoundingClientRect(), rx=(e.clientX-r.left)/r.width;
        if(rx>2/3) b.vor(); else if(rx<1/3) b.zurueck();
      }
    }
    function abbruch(e){ if(!d || e.pointerId!==d.id) return; los(); var x=d; d=null; if(x.aktiv && b.zug) landen(x, false, zwischen(0, x.vorwaerts ? -x.dx/breite() : 1-x.dx/breite(), 1)); }
    // Nach dem Loslassen: fertig umschlagen oder zurückfallen lassen
    function landen(x, weiter, p){
      var z=b.zug, ziel=weiter ? (x.vorwaerts?1:0) : (x.vorwaerts?0:1), ms=Math.max(dauer('--dauer-kurz',120), dauer('--dauer-seite',500)*Math.abs(ziel-p));
      var lauf={}, fertig=false;
      function ende(){ if(fertig) return; fertig=true; z.weg(); if(b.lauf===lauf) b.lauf=null;
        if(weiter){ b.gelandet(x.ziel); } else { b.inhalt(x.von); } }
      lauf.fertig=ende; b.zug=null; b.lauf=lauf;
      if(weiter){ b.ziel=x.ziel; b.anzeige(x.ziel); }
      z.animiere(p, ziel, ms, kurve('--kurve-rein', 'cubic-bezier(.2,1,.3,1)')).then(ende, ende);
    }
    bu.addEventListener('pointerdown', runter);
    bu.addEventListener('dragstart', function(e){ e.preventDefault(); });
  };

  // ---------- Maße: Hochformat Einzelseite, Querformat Doppelseite ----------
  P.textHoehe=function(breite, gr, texte){
    var m=this.mass; if(!m){ m=this.mass=doc.createElement('p'); m.className='buch-mass'; m.setAttribute('aria-hidden','true'); this.szene.appendChild(m); }
    m.style.width=breite+'px'; m.style.fontSize=gr+'px';
    var h=0; texte.forEach(function(t){ m.textContent=t; h=Math.max(h, m.offsetHeight); }); return h;
  };
  P.layout=function(){
    var b=this, sz=b.szene; if(sz.hidden || !sz.offsetWidth) return;
    if(b.lauf) b.lauf.fertig();
    if(b.zug){ b.zug.weg(); b.zug=null; b.inhalt(b.aktuell); }   // Finger lag beim Drehen auf der Seite
    var quer=!!(b.mq && b.mq.matches); b.quer=quer; sz.classList.toggle('quer', quer);
    var W=b.buehne.clientWidth, H=b.buehne.clientHeight, vw=root.innerWidth, texte=b.seiten.map(function(s){ return s.text; });
    var v={}, gr, i;
    if(!quer){
      var oben=48, leiste=64, unten=leiste+10, rand=12, pad=10, luecke=10;
      var hoch=Math.max(260, H-oben-unten), innenMax=Math.min(W-2*rand, 600)-2*pad;
      var leise=!!b.istLeise, bildH=Math.round(hoch*(leise ? .74 : .62)), bildB=Math.min(innenMax, Math.round(bildH*.8));
      var textH=hoch-bildH-2*pad-luecke, textB=bildB-12, max=leise ? (W>=700 ? 21 : 18) : (W>=700 ? 28 : 25), min=leise ? 15 : 22;
      for(gr=max; gr>min; gr--) if(b.textHoehe(textB, gr, texte)<=textH) break;
      var seiteB=bildB+2*pad, x=Math.round((W-seiteB)/2);
      v={ '--seite-x':x, '--seite-y':oben, '--seite-b':seiteB, '--seite-h':hoch, '--bild-h':bildH, '--text-gr':gr,
          '--leiste-x':x, '--leiste-y':oben+hoch+8, '--leiste-b':seiteB, '--pfeil-y':oben+pad+bildH/2 };
    } else {
      var r2=10, hoch2=H-2*r2, sb=Math.ceil(Math.max(.4*vw, Math.min(hoch2*9/16, .48*W)));
      sb=Math.min(sb, Math.floor((W-48)/2));
      var x2=Math.round((W-2*sb)/2), tb=sb-28-34, th=hoch2-46-(64+14), min2=b.istLeise ? 14 : (H>=600 ? 20 : 14);
      for(gr=b.istLeise ? 20 : 28; gr>min2; gr--) if(b.textHoehe(tb, gr, texte)<=th) break;
      v={ '--seite-x':x2, '--seite-y':r2, '--seite-b':sb, '--seite-h':hoch2, '--bild-h':hoch2, '--text-gr':gr,
          '--leiste-x':x2+sb+24, '--leiste-y':r2+hoch2-64-10, '--leiste-b':sb-48, '--pfeil-y':r2+hoch2/2 };
    }
    for(i in v) sz.style.setProperty(i, v[i]+'px');
    sz.classList.add('bereit');
  };

  root.Buch={ neu:function(o){ return new Buch(o); }, dauer:dauer, kurve:kurve, weniger:weniger };
})(this);
