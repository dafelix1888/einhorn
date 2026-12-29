// Erklärvideos „So geht es jetzt weiter“ (UNICORN-516, Felix 29.12.2026): je Schatzsuche drei Fassungen aus stimmen/erklaer.cjs.
//   schnell = ohne Tablet, nach dem Drucken · party = ganze Party mit Tablet · digital = dieselbe Party ohne echtes Material
// Welche es gibt und wie lange sie dauern, steht in themen/index.json: "erklaer": {"schnell": 25, "party": 25, "digital": 18}.
//   Erklaer.karte(platz, {thema, weg, titel, danach})   zeigt an platz eine Karte mit Bild; ein Tipp öffnet das Video hochkant über allem
//   Erklaer.wegFuer(party, Party, tour)                 welche Fassung zu dieser Party passt, '' = keine (drinnen gibt es keine Wegkarten und keine Haustür)
// Ohne Netz und wo es kein Video gibt, bleibt der Platz leer. Zurück-Taste: film-zurueck.js. Stil: .erklaer in basis.css.
(function(root){
  'use strict';
  var d=root.document, liste=null, f=null, v=null, jetzt=null;
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function katalog(){ return liste || (liste=fetch('themen/index.json').then(function(r){ return r.json(); }).then(function(x){ return x.themen||[]; })['catch'](function(){ liste=null; return []; })); }
  function melde(n){ if(root.Konto && root.Konto.mkMelden) try{ root.Konto.mkMelden(n, {thema:jetzt.thema, weg:jetzt.weg}); }catch(e){} }
  function wegFuer(p, Party, tour){
    if(!p || p.ort==='drinnen') return '';
    if(Party.material(p, tour)==='papier') return 'schnell';
    return Party.aufbau(p, tour).noetig ? 'party' : 'digital';
  }

  function bauen(){
    f=d.createElement('div'); f.className='erklaer-fenster'; f.hidden=true; f.tabIndex=-1; f.setAttribute('role','dialog'); f.setAttribute('aria-modal','true');
    f.innerHTML='<video playsinline preload="none"></video><span class="erklaer-pause" aria-hidden="true" hidden></span><button type="button" class="erklaer-zu">Schließen</button>'; d.body.appendChild(f);
    v=f.querySelector('video'); var pause=f.querySelector('.erklaer-pause'), knopf=f.querySelector('.erklaer-zu');
    knopf.addEventListener('click', function(e){ e.stopPropagation(); zu(); });
    f.addEventListener('click', function(){ if(v.paused) spielen(); else v.pause(); });   // Tipp ins Bild hält an: Hier wollen Eltern auch einmal in Ruhe lesen
    v.addEventListener('pause', function(){ pause.hidden=v.ended; }); v.addEventListener('playing', function(){ pause.hidden=true; if(!jetzt.an){ jetzt.an=true; melde('erklaer_started'); } });
    v.addEventListener('ended', function(){ melde('erklaer_completed'); zu(true); });
    v.addEventListener('error', function(){ if(!jetzt || f.hidden) return; zu(); v.removeAttribute('data-src'); var z=zeile(), t=z && z.querySelector('small'); if(t) t.textContent='Lädt gerade nicht. Versucht es gleich noch einmal.'; });
    d.addEventListener('keydown', function(e){ if(f.hidden) return;
      if(e.key==='Escape'){ e.preventDefault(); zu(); } else if(e.key===' ' && d.activeElement!==knopf){ e.preventDefault(); f.click(); } else if(e.key==='Tab'){ e.preventDefault(); knopf.focus(); } });
  }
  function spielen(){ var p=v.play(); if(p && p['catch']) p['catch'](function(){ if(!f.hidden) f.querySelector('.erklaer-pause').hidden=false; }); }
  function weg(){ if(!f || f.hidden) return false; f.hidden=true; v.pause(); d.documentElement.style.overflow=''; return true; }
  // Zeichnet die Seite sich neu, solange das Video läuft (Party-Plan nach dem Nachladen), gibt es eine neue Zeile
  function zeile(){ return jetzt.platz.isConnected && jetzt.platz.querySelector('.erklaer') || d.querySelector('button.erklaer'); }
  // Einen Moment später: Steht eine Sprungmarke in der Adresse (party.html#s-partytag), rollt der Browser nach dem Zurückgehen dorthin
  // und nimmt den Fokus weg. Deshalb danach zurück an die Stelle von vorher, erst dann der Fokus.
  function wiederDa(dann){ var y=jetzt.y; setTimeout(function(){ if(!f.hidden) return; if(Math.abs(root.scrollY-y)>2) root.scrollTo(0, y); dann(); }, 0); }
  function fokus(){ wiederDa(function(){ var z=zeile(); if(z) try{ z.focus({preventScroll:true}); }catch(e){} }); }
  function zu(fertig){ if(!weg()) return; var j=jetzt, danach=function(){ if(fertig===true && j.danach) wiederDa(j.danach); else fokus(); }; if(root.FilmZurueck) root.FilmZurueck.zu(danach); else danach(); }
  function zeigen(o){
    if(!f) bauen(); jetzt=Object.assign({}, o, {an:false, y:root.scrollY}); var src='themen/'+o.thema+'/erklaer-'+o.weg+'.mp4';
    f.setAttribute('aria-label', 'Video: '+o.titel); v.poster=src.replace('.mp4','.jpg'); if(v.getAttribute('data-src')!==src){ v.src=src; v.setAttribute('data-src', src); } else v.currentTime=0;
    f.hidden=false; f.querySelector('.erklaer-pause').hidden=true; d.documentElement.style.overflow='hidden'; if(root.FilmZurueck) root.FilmZurueck.auf(function(){ weg(); fokus(); });
    spielen(); try{ f.focus({preventScroll:true}); }catch(e){}
  }

  function karte(platz, o){
    if(!platz) return; var kennung=o ? o.thema+'/'+o.weg+'/'+o.titel : ''; if(platz.getAttribute('data-film')===kennung && platz.firstChild) return;   // schon da: nicht neu bauen, der Fokus bleibt
    platz.setAttribute('data-film', kennung); if(!o || !o.weg || root.navigator.onLine===false){ platz.innerHTML=''; platz.removeAttribute('data-film'); return; }
    katalog().then(function(l){
      if(platz.getAttribute('data-film')!==kennung) return;
      var t=l.filter(function(x){ return x.id===o.thema; })[0], sek=t && t.erklaer && t.erklaer[o.weg]; if(!sek){ platz.innerHTML=''; return; }
      platz.innerHTML='<button type="button" class="erklaer'+(o.jetzt ? ' jetzt' : '')+'"><span class="erklaer-bild"><img src="themen/'+esc(o.thema)+'/erklaer-'+esc(o.weg)+'.jpg" alt=""></span><span class="t"><b>'+esc(o.titel)+'</b><small>Video, '+sek+' Sekunden</small></span></button>';
      platz.firstChild.addEventListener('click', function(){ zeigen(Object.assign({platz:platz}, o)); });
    });
  }
  root.Erklaer={karte:karte, wegFuer:wegFuer};
})(window);
