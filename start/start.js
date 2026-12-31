// Startseite schatzweg.de (UNICORN-540): Menü oben rechts, Messung, Trailer, die vier Szenen, die Leiste unten, „Papier oder Tablet“.
// Die Seite selbst baut tools/startseite.cjs. Alles hängt am Scrollen: Jede Szene bekommt eine Zahl p von 0 bis 1, je nachdem, wie weit man in ihr ist.
(function(){
  'use strict';
  var html=document.documentElement, $=function(s,r){ return (r||document).querySelector(s); }, alle=function(s,r){ return [].slice.call((r||document).querySelectorAll(s)); };
  // ---------- Messung (MAR-155 Punkt 7, Ereignisnamen bleiben): Besuch, Tipp mit Ziel und Geschichte, Trailer mit ort „start“ ----------
  function track(name,props){ if(window.marketer) window.marketer.track(name,Object.assign({variant:'a'},props||{})); }
  window.addEventListener('DOMContentLoaded',function(){ track('visit',{page:'start'}); });
  // ziel: geschichte (Karte oben, springt zur Szene), route (Planer), landing (Seite der Geschichte), alle (Alle Abenteuer); ort: oben, leiste, ende, trailer
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[data-ziel]'); if(!a) return;
    var p={ziel:a.dataset.ziel,thema:a.dataset.geschichte||'',label:a.textContent.replace(/\s+/g,' ').trim()}; if(a.dataset.ort) p.ort=a.dataset.ort; track('cta_clicked',p);
  });

  // ---------- Menü oben rechts (UNICORN-496, HPM-2 A9 Punkt 3): angemeldet hinter dem Kreis, sonst hinter „Meine Abenteuer“ ----------
  // Ist nichts begonnen und niemand angemeldet, bleibt der Knopf „Anmelden“ ein einfacher Link.
  // Stellen aus /app/weitermachen.js: Weitermachen.liste() → [{id, text, adresse}], Adresse relativ zu /app/.
  var BILD={einhorn:'/app/themen/einhorn/figuren/funkel.svg',piraten:'/app/themen/piraten/figuren/kringel.webp',dino:'/app/themen/dino/figuren/knochenfeld.webp',ritter:'/app/themen/ritter/figuren/dodo.webp',wichtel:'/start/bommi.webp'};
  var TITEL={einhorn:'Funkels Regenbogen',piraten:'Käpt’n Kringels Schatz',dino:'Das verlorene Dino-Ei',ritter:'Der Drache ohne Feuer'};   // auch für Geschichten, die gerade nicht vorn stehen
  function lies(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function titelVon(x){
    var titel=x.titel||TITEL[x.id]||'Euer Abenteuer', p=lies('sj.party.'+x.id), name=p&&p.kind&&p.kind.name?String(p.kind.name).trim():'';
    if(x.partyName && x.id!=='wichtel') return String(x.partyName);   // wie auf den Karten der App: „Lenas Einhorn-Party“ (UNICORN-556, HPM-2 A9 Punkt 7)
    return name && x.id!=='wichtel' ? name+(/[sxzß]$/i.test(name)?'’':'s')+' Party: '+titel : titel;
  }
  window.addEventListener('DOMContentLoaded',function(){
    var W=window.Weitermachen, kk=$('#kopf-konto'), m=$('#konto-menue'), l=[]; if(!kk||!m) return;
    try{ l=W&&W.liste?W.liste().filter(function(x){ return x&&x.adresse; }):[]; }catch(e){}   // alle, keine Grenze: Das vierte Abenteuer fehlte hier ohne Hinweis (UNICORN-548)
    var an=kk.classList.contains('an'), muster=$('[data-weiter]',m);
    if(!an&&!l.length) return;
    m.classList.toggle('viele',l.length>3);   // enger, damit fünf Begonnene auf 390 × 664 passen
    l.forEach(function(x,i){
      var z=i?muster.cloneNode(true):muster, a=$('a',z), titel=titelVon(x), alt=$('img',z); if(alt) alt.remove();
      $('b',z).textContent=titel; $('p span',z).textContent=x.text||'';
      if(BILD[x.id]){ var bild=new Image(52,52); bild.alt=''; bild.src=BILD[x.id]; a.insertBefore(bild,a.firstChild); }
      a.href='/app/'+x.adresse; a.setAttribute('data-geschichte',x.id); a.setAttribute('aria-label','Weiter: '+titel+(x.text?', '+x.text:''));
      z.setAttribute('data-welt',x.id); z.hidden=false; if(i) muster.parentNode.insertBefore(z,$('li:not([data-weiter])',m));
    });
    alle('[data-nur="'+(an?'an':'ab')+'"]',m).forEach(function(z){ z.hidden=false; });   // angemeldet „Einstellungen“ und „Euer Konto“ (UNICORN-495)
    if(!an){ kk.innerHTML='<svg class="zeichen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.6 4.6-5 8-5s6.4 1.4 8 5"/></svg><span class="wort">Meine Abenteuer</span>'; }
    kk.classList.add('da'); kk.setAttribute('role','button'); kk.setAttribute('aria-haspopup','true'); kk.setAttribute('aria-controls','konto-menue'); kk.setAttribute('aria-expanded','false'); kk.href='/app/#/meine';
    function zeig(auf,fokus){ if(m.hidden===!auf) return; m.hidden=!auf; kk.setAttribute('aria-expanded',auf?'true':'false'); if(auf) track('cta_clicked',{ziel:'konto_menue',label:'Menü',begonnen:l.length}); if(fokus) try{ (auf?$('li:not([hidden]) a',m):kk).focus({preventScroll:true}); }catch(e){} }
    kk.addEventListener('click',function(e){ if(e.metaKey||e.ctrlKey||e.shiftKey||e.button) return; e.preventDefault(); zeig(m.hidden, e.detail===0); });
    kk.addEventListener('keydown',function(e){ if(e.key===' '||e.key==='ArrowDown'){ e.preventDefault(); zeig(true,true); } });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!m.hidden) zeig(false,true); });
    document.addEventListener('click',function(e){ if(!m.hidden&&!m.contains(e.target)&&!kk.contains(e.target)) zeig(false); });
    m.addEventListener('focusout',function(e){ if(e.relatedTarget&&!m.contains(e.relatedTarget)&&!kk.contains(e.relatedTarget)) zeig(false); });
  });

  // ---------- Trailer (UNICORN-519): über dem ganzen Bildschirm, ein Knopf oder Escape schließt, danach hat der Knopf wieder den Fokus ----------
  // Am Ende bleibt das letzte Bild stehen, darauf liegt der nächste Schritt als echter Knopf (/app/film-ende.js, UNICORN-525): in die Route dieser Geschichte,
  // beim Start-Trailer zur Wahl der Geschichte. Ob Papier oder Tablet, fragt erst die Seite nach der Route (UNICORN-540).
  function wege(thema){ return thema ? [{text:'Route für eure Straße planen',href:'/app/planer.html?thema='+thema+'&ziel=wahl',weg:'',ziel:'route'}] : [{text:'Geschichte aussuchen',href:'#geschichten',weg:'',ziel:'geschichten'}]; }
  var offen=null;
  function weg(){
    if(!offen) return; var o=offen; offen=null;
    $('video',o.film).pause(); o.film.remove(); html.style.overflow=''; try{ o.knopf.focus({preventScroll:true}); }catch(e){}
  }
  function zu(){ if(!offen) return; weg(); if(window.FilmZurueck) FilmZurueck.zu(); }   // die Zurück-Taste schließt nur den Film (UNICORN-512, /app/film-zurueck.js)
  document.addEventListener('keydown',function(e){ if(offen&&e.key==='Escape') zu(); });
  document.addEventListener('click',function(e){
    var k=e.target.closest('[data-trailer]'); if(!k) return;
    weg(); if(ton) ton.pause();
    var thema=k.dataset.geschichte||'', gemeldet={}, gestartet=false;
    var f=document.createElement('dialog'); f.className='film'; f.setAttribute('aria-label',k.getAttribute('aria-label'));
    f.innerHTML='<video playsinline controls preload="auto"></video><button type="button" class="zu" aria-label="Trailer schließen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    var v=$('video',f); v.poster=k.dataset.bild; v.src=k.dataset.trailer;
    function melden(n,p){ p=p||{}; p.thema=thema; p.ort='start'; track(n,p); }
    v.addEventListener('playing',function(){ if(!gestartet){ gestartet=true; melden('trailer_started'); } });
    v.addEventListener('timeupdate',function(){ var d=v.duration; if(!d||!isFinite(d)) return;
      [25,50,75].forEach(function(s){ if(v.currentTime/d*100>=s&&!gemeldet[s]){ gemeldet[s]=true; melden('trailer_progress',{prozent:s}); } }); });
    var ende=window.FilmEnde&&FilmEnde.fuer(f,v,function(){ return wege(thema); },function(w){ track('cta_clicked',{ziel:w.ziel,thema:thema,label:w.text,ort:'trailer'}); if(!thema&&!window.FilmZurueck) weg(); },thema?null:{sek:1.1,mitte:.808,blatt:.642});
    v.addEventListener('play',function(){ v.controls=true; });
    v.addEventListener('ended',function(){ if(!gemeldet.ende){ gemeldet.ende=true; melden('trailer_completed'); } v.controls=false; if(!(ende&&ende.zeigen())) zu(); });
    $('.zu',f).addEventListener('click',zu);
    f.addEventListener('cancel',function(e){ e.preventDefault(); zu(); });
    document.body.appendChild(f); if(f.showModal) f.showModal(); else f.setAttribute('open',''); html.style.overflow='hidden'; offen={film:f,knopf:k}; if(window.FilmZurueck) FilmZurueck.auf(weg);
    var p=v.play(); if(p&&p['catch']) p['catch'](function(){});
    try{ $('.zu',f).focus({preventScroll:true}); }catch(e){}
  });

  // ---------- Papier oder Tablet, Hörprobe ----------
  var hoeren=$('#hoeren'), hoerText=$('span',hoeren), ton=null;
  function art(a){ $('#zwei').dataset.an=a; $('#k-papier').setAttribute('aria-pressed',a==='papier'); $('#k-tablet').setAttribute('aria-pressed',a==='tablet'); if(a==='papier'&&ton) ton.pause(); }
  $('#k-papier').addEventListener('click',function(){ art('papier'); }); $('#k-tablet').addEventListener('click',function(){ art('tablet'); });
  hoeren.addEventListener('click',function(){
    if(!ton){ ton=new Audio(hoeren.dataset.ton); ton.addEventListener('play',function(){ hoerText.textContent='Anhalten'; }); ton.addEventListener('pause',function(){ hoerText.textContent='Funkel anhören'; }); }
    if(!ton.paused){ ton.pause(); return; }
    ton.currentTime=0; ton.play().then(function(){ track('hoerprobe_played',{thema:'einhorn',figur:'funkel',ort:'start'}); })['catch'](function(){ hoerText.textContent='Noch einmal versuchen'; });
  });

  // ---------- Szenen ----------
  var ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.toggle('ruhig',ruhig);
  function klemme(v,a,b){ a=a===undefined?0:a; b=b===undefined?1:b; return Math.min(b,Math.max(a,v)); }
  function teil(p,a,b){ return klemme((p-a)/(b-a)); }
  function weich(t){ return 1-Math.pow(1-t,3); }
  function sanft(t){ return t*t*(3-2*t); }
  function misch(a,b,t){ return a+(b-a)*t; }
  function setze(e,t,o){ e.style.transform=t; if(o!==undefined) e.style.opacity=o; }
  function schwenk(e,W,von,bis,p){ setze(e,'translate3d('+(-misch(von,bis,p)*Math.max(0,e.offsetWidth-W))+'px,0,0)'); }
  // Drei Texte nacheinander: Titel, was die Kinder tun, drei Aufgaben
  function worte(t,p){
    function zeig(e,rein,raus){
      var o=Math.min(rein,1-raus), y=(1-weich(rein))*34-sanft(raus)*30, s=(1-o)*4;
      setze(e,'translate3d(0,'+y+'px,0)',o); e.style.filter=s>.2?'blur('+s+'px)':'none'; e.style.visibility=o<.01?'hidden':'visible';
    }
    zeig(t.a,1,teil(p,.2,.29)); zeig(t.b,teil(p,.28,.37),teil(p,.67,.74)); zeig(t.c,teil(p,.73,.78),0);
    [].forEach.call(t.c.children,function(z,i){ var q=weich(teil(p,.74+i*.06,.82+i*.06)); setze(z,'translate3d(0,'+(1-q)*26+'px,0)',q); });
  }
  // Platz der sieben Fetzen vor dem Zusammensetzen (Anteil der Kartenbreite, Drehung) und die Reihenfolge, in der sie ankommen
  var FETZEN_WEG=[[-.2,-.05,-24],[-.62,.62,34],[.24,-.02,19],[-.16,.42,-31],[.72,.7,-22],[.02,-.32,14],[.12,.46,40]], FOLGE=[2,1,0,3,4,5,6];
  var SZENEN={
    // Die Welt ist grau, der Regenbogen kommt Bogen für Bogen zurück und mit ihm die Farbe
    einhorn:function(t,p,e,W,H){
      var f=teil(p,.16,.74), farbe=sanft(teil(p,.2,.76)), spitze=null;
      schwenk(t.land,W,.05,.62,p); t.grau.style.transform=t.land.style.transform;
      t.grau.style.opacity=t.schleier.style.opacity=1-farbe; t.figgrau.style.opacity=1-sanft(teil(p,.3,.8));
      if(!t.farben){ t.farben=alle('.farbe',t.bogen); t.licht=$('circle',t.bogen); }
      t.farben.forEach(function(b,i){ var n=+b.dataset.nr, q=sanft(teil(f*6,n,n+1)); b.setAttribute('stroke-dashoffset',1-q); if(q>0&&q<1) spitze=[i,q]; });
      if(!spitze) t.licht.setAttribute('opacity',0);
      else { var r=190-spitze[0]*14, w=Math.PI*(1-spitze[1]); t.licht.setAttribute('cx',200+r*Math.cos(w)); t.licht.setAttribute('cy',204-r*Math.sin(w)); t.licht.setAttribute('opacity',.95); }
      setze(t.bogen,'scale('+misch(.94,1.03,p)+')');
      setze(t.fig,'translate3d(0,'+(1-weich(e))*H*.16+'px,0) rotate('+misch(-3,2,p)+'deg) scale('+misch(1,1.05,p)+')');
    },
    // Sieben Fetzen fliegen zur Seekarte zusammen, der Papagei setzt sich darauf
    piraten:function(t,p,e,W,H){
      schwenk(t.land,W,.12,.95,p);
      var b=t.karte.offsetWidth;
      [].forEach.call(t.karte.children,function(x,i){
        var k=FOLGE.indexOf(i), r=1-weich(teil(p,.1+k*.075,.22+k*.075)), w=FETZEN_WEG[i];
        setze(x,'translate3d('+w[0]*b*r+'px,'+(w[1]*b+Math.sin(p*9+i)*10)*r+'px,0) rotate('+w[2]*r+'deg) scale('+(1-.18*r)+')');
      });
      setze(t.karte,'translate3d(0,'+(1-weich(e))*H*.1+'px,0) rotate('+misch(-2.5,1.5,p)+'deg) scale('+(1+Math.sin(teil(p,.66,.76)*Math.PI)*.05)+')');
      var g=weich(teil(p,.66,.84));
      setze(t.papagei,'translate3d('+(1-g)*W*.5+'px,'+(1-g)*-H*.2+'px,0) rotate('+(1-g)*26+'deg)',g>0?1:0);
      setze(t.fig,'translate3d(0,'+(1-weich(e))*H*.2+'px,0) scale('+misch(1.16,.98,sanft(teil(p,0,.3)))+') rotate('+Math.sin(p*10)*1.6+'deg)');
    },
    // Die Lupe wandert über die Spuren, dann wird es hell und das Ei ist da
    dino:function(t,p,e,W,H){
      schwenk(t.land,W,.3,.62,p); t.land2.style.transform=t.land.style.transform;
      if(!t.orte) t.orte=alle('img',t.spuren).map(function(i){ return [+i.dataset.x,+i.dataset.y]; });
      var g=teil(p,.16,.66)*(t.orte.length-1), i=Math.min(t.orte.length-2,Math.floor(g)), q=sanft(g-i), d=t.linse.offsetWidth;
      var da=sanft(teil(p,.08,.2)), hell=sanft(teil(p,.66,.78));
      var x=misch(W*.74,misch(t.orte[i][0],t.orte[i+1][0],q)/100*W,da)-d/2, y=misch(H*.6,misch(t.orte[i][1],t.orte[i+1][1],q)/100*H,da)-d/2, gr=misch(.3,1,da), o=Math.min(teil(p,.08,.13),1-hell);
      setze(t.linse,'translate3d('+x+'px,'+y+'px,0)',o); t.innen.style.transform='translate3d('+(-x)+'px,'+(-y)+'px,0)'; t.linse.style.clipPath=gr<1?'circle('+gr*50+'%)':'none';
      setze(t.glas,'translate3d('+x+'px,'+y+'px,0) scale('+misch(1,1.12,hell)+')',o);
      t.nacht.style.opacity=misch(misch(.08,.62,da),0,hell); t.spuren.style.opacity=misch(.16*da,1,hell);
      setze(t.fig,'translate3d('+misch(0,W*.11,sanft(teil(p,.08,.26)))+'px,'+(1-weich(e))*H*.16+'px,0) scale('+misch(misch(1,.5,sanft(teil(p,.08,.26))),.64,sanft(teil(p,.7,.84)))+')');
      var k=weich(teil(p,.68,.82)), n=teil(p,.8,1), r=weich(teil(p,.74,.92)), v=weich(teil(p,.76,.96));
      setze(t.ei,'translate3d('+(W>759?0:-W*.06)+'px,'+(1-k)*60+'px,0) rotate('+Math.sin(n*Math.PI*5)*7*(1-n)+'deg) scale('+k+')',k>0?1:0);
      setze(t.rumms,'translate3d('+(1-r)*-W*.7+'px,'+-Math.abs(Math.sin(r*Math.PI*3))*12+'px,0)',r>0?1:0);
      setze(t.flatter,'translate3d('+(1-v)*W*.7+'px,'+(1-v)*-H*.22+'px,0) rotate('+(1-v)*18+'deg)',v>0?1:0);
    },
    // Sechs Zutaten fallen in den Kessel, er färbt sich und glüht
    ritter:function(t,p,e,W,H){
      schwenk(t.land,W,.55,1,p);
      var k=t.kessel, kx=k.offsetLeft+k.offsetWidth*.5+(W>759?Math.min(.22*W,300):0), ky=k.offsetTop+k.offsetHeight*.3, l=[].slice.call(t.tropfen.children), d=l[0].offsetWidth, farbe='', plumps=0;
      l.forEach(function(x,i){
        var a=.2+i*.075, q=teil(p,a,a+.13), rein=teil(q,.84,1);
        setze(x,'translate3d('+(misch(i%2?-d:W+d,kx,q)-d/2)+'px,'+(misch(H*.5,ky,q*q)-4*q*(1-q)*H*.2-d/2)+'px,0) scale('+(1-rein*.6)+')',q>0&&q<1?1-rein:0);
        if(q>.9) farbe='var(--zutat-'+x.className.slice(2)+')'; plumps=Math.max(plumps,Math.sin(teil(p,a+.11,a+.17)*Math.PI));
      });
      t.trank.style.backgroundColor=farbe;
      setze(k,'translate3d(0,'+(1-weich(e))*H*.12+'px,0) scale('+(1+plumps*.04)+','+(1-plumps*.05)+')');
      var g=sanft(teil(p,.62,.84)), n=teil(p,.6,.64); t.glut.style.opacity=teil(p,.2,.62)*.3+g*.66; t.funken.style.opacity=g;
      t.dodo2.style.opacity=n; t.dodo1.style.opacity=1-n; $('.lid',t.fig).style.visibility=n>0?'hidden':''; $('.pfff',t.fig).style.opacity=1-teil(p,.25,.4);
      setze(t.fig,'translate3d(0,'+((1-weich(e))*H*.16-Math.sin(teil(p,.6,.7)*Math.PI)*H*.025)+'px,0) rotate('+misch(0,-2,g)+'deg)');
    }
  };

  var oben=$('#oben'), welten=$('#welten'), rest=$('#rest'), ende=$('#ende'), leiste=$('#leiste'), faecher=$('#faecher'), karten=alle('img',faecher), zeiten=alle('#zeit li');
  var liste=alle('.welt').map(function(el){ var t={}; alle('[data-t]',el).forEach(function(x){ t[x.dataset.t]=x; }); return {id:el.id,el:el,b:$('.buehne',el),t:t,p:null,sicht:null}; });
  var LAENGE=1.35, H=0, W=0, wo, laeuft=false;   // so viele Bildschirme lang spielt eine Szene; start.css, .welt: 2 + LAENGE
  function messen(){
    H=liste[0].b.offsetHeight; W=html.clientWidth;
    html.style.setProperty('--oben',Math.min(0,innerHeight-oben.offsetHeight)+'px');
    liste.forEach(function(k){ k.top=k.el.offsetTop+welten.offsetTop; k.p=null; });
    schritt(true);
  }
  function schritt(sofort){
    laeuft=false;
    var y=scrollY, weiter=false, hier=null, s0=ruhig?0:klemme((y-liste[0].top+H)/H);
    oben.style.transform=s0?'scale('+(1-s0*.07)+')':'none'; oben.style.visibility=s0>=1?'hidden':'visible';
    liste.forEach(function(k){
      var e=ruhig?1:klemme((y-k.top+H)/H), x=ruhig?0:klemme((y-k.top-H*LAENGE)/H), da=ruhig||(e>0&&x<1);
      if(da!==k.sicht){ k.sicht=da; k.b.style.visibility=da?'visible':'hidden'; k.b.classList.toggle('zwinkern',da&&!ruhig); }
      if(y>=k.top-H*.45) hier=k.id;
      if(!da){ k.p=null; return; }
      if(ruhig){ if(k.p===1&&!sofort) return; k.p=1; SZENEN[k.id](k.t,1,1,W,H); return; }
      var ziel=klemme((y-k.top)/(H*LAENGE));
      k.p=k.p===null||sofort?ziel:misch(k.p,ziel,.24); if(Math.abs(k.p-ziel)<.0006) k.p=ziel; else weiter=true;   // kleiner Nachlauf, damit auch das Mausrad weich wirkt
      var rund=34*Math.min(1,(1-e)*6)+'px'; k.b.style.borderRadius=e<1?rund+' '+rund+' 0 0':'0';
      k.b.style.transform=x?'scale('+(1-x*.06)+')':'none'; k.b.style.opacity=1-x*.35;
      worte(k.t,k.p); SZENEN[k.id](k.t,k.p,e,W,H);
    });
    var f=faecher.getBoundingClientRect(), q=ruhig?1:weich(klemme((innerHeight*.98-f.top)/(innerHeight*.85)));
    if(f.top<innerHeight*1.3&&f.bottom>-200||ruhig) karten.forEach(function(x,i){ var h=x.offsetHeight||250; x.style.transform='translate3d(0,'+misch(h*.5+i*6,i*h*.225,q)+'px,'+misch(-260,0,q)+'px) rotateX('+misch(58,0,q)+'deg) rotate('+[-2.4,1.8,-1.2,1][i]*q+'deg)'; });
    if(!ruhig) zeiten.forEach(function(z){ var r=z.getBoundingClientRect(); z.style.setProperty('--gang',klemme((innerHeight*.72-r.top)/r.height)*100+'%'); });
    if(rest.getBoundingClientRect().top<innerHeight*.5) hier='rest';
    if(ende.getBoundingClientRect().top<innerHeight*.72) hier=null;
    if(hier!==wo){ wo=hier; zeigLeiste(hier); }
    if(weiter) anstoss();
  }
  function anstoss(){ if(!laeuft){ laeuft=true; requestAnimationFrame(function(){ schritt(false); }); } }

  // Leiste unten: in einer Szene „Route planen“ und der Trailer dieser Geschichte, danach „Aussuchen“ und der Trailer von Schatzweg. Bei der Wahl selbst ist sie weg.
  function zeigLeiste(h){
    leiste.classList.toggle('da',!!h); leiste.inert=!h; if(!h) return;
    var el=h==='rest'?null:document.getElementById(h), d=el?el.dataset:null, knopf=$('#l-knopf'), film=$('#l-film'), mehr=$('#l-mehr');
    $('#l-bild').hidden=!d; $('#l-bild').innerHTML=d?'<img src="'+d.figur+'" alt="">':'';
    $('#l-name').textContent=d?d.name:'Vier Geschichten'; $('#l-klein').textContent=d?'Mehr dazu':'Alle ansehen';
    mehr.href=d?'/'+h+'/':'/app/#/alle'; mehr.dataset.ziel=d?'landing':'alle'; mehr.dataset.geschichte=d?h:''; mehr.dataset.ort='leiste';
    film.dataset.trailer=d?d.film:'/start/trailer.mp4'; film.dataset.bild=d?d.filmbild:'/start/trailer.jpg'; film.dataset.geschichte=d?h:''; film.setAttribute('aria-label','Trailer ansehen: '+(d?$('h2',el).textContent:'Schatzweg'));
    knopf.textContent=d?'Route planen':'Aussuchen'; knopf.href=d?'/app/planer.html?thema='+h+'&ziel=wahl':'#ende'; knopf.dataset.ziel=d?'route':'geschichten'; knopf.dataset.geschichte=d?h:''; knopf.dataset.ort='leiste';
  }

  // Tipp auf eine Karte oben: Sie wächst zur ganzen Welt, dann springt die Seite in die Szene (#piraten). „Zurück“ führt wieder nach oben.
  $('.wahl').addEventListener('click',function(ev){
    var a=ev.target.closest('.karte-wahl'), bl=$('#blende'); if(!a||ruhig||!bl.animate||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.button) return;
    ev.preventDefault();
    var ziel=a.getAttribute('href'), r=a.getBoundingClientRect(), id=ziel.slice(1), lauf;
    bl.dataset.welt=id; bl.style.cssText='background:linear-gradient(180deg,var(--grund-3) 34%,transparent 62%),url(/app/themen/'+id+'/landschaft.webp) 40% 100%/auto 66%,linear-gradient(180deg,var(--grund-3),var(--grund-2));visibility:visible';
    lauf=bl.animate([{clipPath:'inset('+r.top+'px '+(innerWidth-r.right)+'px '+(innerHeight-r.bottom)+'px '+r.left+'px round 22px)'},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'});
    lauf.onfinish=function(){ location.hash=ziel; schritt(true); setTimeout(function(){ bl.animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease-out'}).onfinish=function(){ bl.style.cssText=''; }; },40); };
  });

  addEventListener('scroll',anstoss,{passive:true});
  var breite=0, hoehe=0; function groesse(){ var h=liste[0].b.offsetHeight; if(innerWidth!==breite||h!==hoehe){ breite=innerWidth; hoehe=h; messen(); } }
  addEventListener('resize',groesse); addEventListener('load',messen); addEventListener('pageshow',messen); addEventListener('hashchange',function(){ schritt(true); });
  if(window.MutationObserver) new MutationObserver(function(){ html.style.setProperty('--oben',Math.min(0,innerHeight-oben.offsetHeight)+'px'); }).observe(html,{attributes:true,attributeFilter:['class']});   // Cookie-Frage auf oder zu: Karten rücken
  groesse();
})();
