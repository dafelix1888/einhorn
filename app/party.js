// Party: alle Angaben der Eltern an einer Stelle. Daraus folgen Variante, Mengen, Zeitplan, Ausdrucke.
// Gespeichert im Gerät unter sj.party.<thema>; der Tourplan (sj.plan.<thema>) bekommt Variante und Kinderzahl mit,
// damit Spiel und Planer dieselben Werte nutzen.
(function(root){
  'use strict';
  var TAG=864e5;
  function lies(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function schreib(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }

  // Vornamen beginnen groß, auch wenn klein getippt wurde (UNICORN-28)
  function gross(n){ n=String(n||''); return n ? n.charAt(0).toUpperCase()+n.slice(1) : n; }
  // Einhorn (UNICORN-478): Rudi liest vor, wenn niemand etwas anderes wählt. Bis dahin war Kakapups vorgewählt und stand ohne Zutun in jeder Party;
  // nur wer ihn selbst antippt (erzSelbst), behält ihn.
  function erzNeu(p, o){ if(p && p.thema==='einhorn' && p.erz==='kakapups' && !p.erzSelbst && !(o && o.erzSelbst)) p.erz='rudi'; return p; }
  function lesen(thema){ var p=lies('sj.party.'+thema); if(p && p.kind && typeof p.kind.name==='string') p.kind.name=gross(p.kind.name); return p && p.thema===thema ? erzNeu(p) : null; }
  function plan(thema){ var p=lies('sj.plan.'+thema); return p && p.thema===thema ? erzNeu(p, lies('sj.party.'+thema)) : null; }
  function variante(p){ return !p ? 'a' : p.ort==='drinnen' ? 'c' : (p.ausdrucke===false ? 'b' : 'a'); }

  // Party speichern und den Tourplan angleichen (neuer Stand = Spiel übernimmt Variante und Punkte einmal neu)
  function speichern(p){
    var alt=lies('sj.party.'+p.thema); if(alt && alt.server) p.server=alt.server; else delete p.server;   // „server“ gehört konto.js (Schlüssel der Links)
    if(alt && alt.fremd && !p.fremd){ try{ localStorage.removeItem('sj.link.'+p.thema); }catch(e){} }   // neue eigene Party ersetzt die fremde: deren Link vergessen
    // Marketer: nur beim ersten Anlegen, Name nicht ändern. Über Konto.mkMelden, damit nach der Anmeldung `familie` dabei ist (UNICORN-350).
    if(!alt && root.Konto && root.Konto.mkMelden){ try{ root.Konto.mkMelden('party_created', {thema:p.thema}); }catch(e){} }
    else if(!alt && root.marketer){ try{ root.marketer.track('party_created', {thema:p.thema}); }catch(e){} }
    // Karten vor der Party angesehen (UNICORN-478) oder im Schnellstart schon gedruckt (UNICORN-556): Dann liegt die Karte auf dem Tisch,
    // und die neue Party fragt nicht noch einmal danach. Eine neue Route nimmt „gedruckt“ wieder weg (planer.js, speichern).
    if(!alt){ var kd=lies('sj.plan.'+p.thema); if(kd && (kd.kartenDa || kd.gedruckt)){ p.erledigt=p.erledigt||{}; p.erledigt.karten=true; } }
    p.geaendert=new Date().toISOString(); schreib('sj.party.'+p.thema, p);
    if(root.Konto) root.Konto.merken(p.thema);                                // angemeldet: kurz danach geschützt speichern
    var pl=plan(p.thema) || {format:1, thema:p.thema, stationen:[], strecke:0};
    var planNeu=false;
    if(pl.variante!==variante(p) || pl.kinder!==p.kinder){                 // nur bei echter Änderung: das Spiel übernimmt dann Variante und Punkte neu
      pl.variante=variante(p); pl.kinder=p.kinder; pl.stand=new Date().toISOString(); planNeu=true;
    }
    if((p.erz||null)!==(pl.erz||null)){                                    // Erzähler (UNICORN-54): eigener Stand, damit das Spiel nur die Stimme übernimmt und die Punkte bleiben
      if(p.erz) pl.erz=p.erz; else delete pl.erz;
      if(p.erzSelbst) pl.erzSelbst=true; else delete pl.erzSelbst;
      pl.erzStand=new Date().toISOString(); planNeu=true;
    }
    if(planNeu) schreib('sj.plan.'+p.thema, pl);
    return p;
  }
  function loeschen(thema){ try{ localStorage.removeItem('sj.party.'+thema); }catch(e){} }
  // Route und Checkliste der Tour wegräumen (UNICORN-427): gibt den alten Stand zurück, damit planZurueck ihn genau wieder hinlegt.
  function planSchluessel(thema, tour){ return ['sj.plan.'+thema, ((tour&&tour.speicher)||('sj.'+thema))+'.liste']; }
  function planLoeschen(thema, tour){
    var was={};
    planSchluessel(thema, tour).forEach(function(k){ try{ was[k]=localStorage.getItem(k); localStorage.removeItem(k); }catch(e){} });
    return was;
  }
  function planZurueck(thema, was){
    Object.keys(was||{}).forEach(function(k){
      if(k!=='sj.plan.'+thema && !/^sj\.[a-z0-9-]+\.liste$/.test(k)) return;        // nur, was planLoeschen weggeräumt hat
      try{ if(was[k]==null) localStorage.removeItem(k); else localStorage.setItem(k, was[k]); }catch(e){}
    });
  }

  function datum(p){ return p && p.datum ? new Date(p.datum+'T'+(p.start||'15:00')+':00') : null; }
  function tageBis(p){ var d=datum(p); if(!d) return null; var heute=new Date(); heute.setHours(0,0,0,0); var t=new Date(d); t.setHours(0,0,0,0); return Math.round((t-heute)/TAG); }
  function uhr(p, minuten){ var d=datum(p); d=new Date(d.getTime()+minuten*60000); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
  // Gäste kommen (p.start) und Tour startet (p.tourStart) sind zwei Zeiten (UNICORN-108). Alle Rückwärts-Zeiten hängen am Tourstart.
  function tourVersatz(p){
    if(p && /^\d\d:\d\d$/.test(p.tourStart||'') && /^\d\d:\d\d$/.test(p.start||'15:00')){
      var a=(p.start||'15:00').split(':'), b=p.tourStart.split(':'), m=(+b[0]*60+ +b[1])-(+a[0]*60+ +a[1]); if(m>=0 && m<=240) return m;
    }
    return 20;
  }
  function tourUhr(p, minuten){ return uhr(p, tourVersatz(p)+(minuten||0)); }
  // Dauer aus dem Plan (UNICORN-84): Stationen plus Gehzeit, Heimweg extra. Ohne Plan der Wert aus tour.json.
  function dauer(p, pl, tour){
    var d=(tour && tour.dauer)||{}, v=d.meterProMinute||35, st=d.stationenMinuten!=null?d.stationenMinuten:35;
    var t=pl && pl.strecke ? st+Math.round(pl.strecke/v) : (d.minuten||50), h=pl && pl.heimweg ? Math.round(pl.heimweg/v) : (p && p.ort==='drinnen' ? 0 : 10);
    return {tour:t, heim:p && p.ort==='drinnen' ? 0 : h, ausPlan:!!(pl && pl.strecke)};
  }
  // Einmal die Strecke ablaufen (UNICORN-491, Felix 28.12.: Vorbereitung trennen von „vorher einmal die strecke ablaufen und gegenstände verstecken“).
  // So lange braucht ein Erwachsener ohne Kinder für die Generalprobe und genauso fürs Verstecken und Aufbauen am Partytag: 70 m je Minute,
  // an jeder Station 2 Minuten. Ohne Route etwa 30 Minuten, drinnen 15 (von Raum zu Raum). Nicht zu verwechseln mit dauer(): das ist die Tour mit den Kindern.
  function ablaufen(p, pl, tour){
    if(p && p.ort==='drinnen') return 15;
    if(!(pl && pl.strecke)) return 30;
    var n=(pl.stationen && pl.stationen.length) || (tour && tour.stationen && tour.stationen.length) || 7;
    return Math.max(20, Math.round(((+pl.strecke+(+pl.heimweg||0))/70+2*n)/5)*5);
  }
  // Ohne Vorausgeher: so viele Minuten vor dem Tourstart beginnt das Aufbauen (mit Luft, bis die Gäste da sind); die Kreidespur 15 Minuten davor
  function aufbauVorher(p, pl, tour){ return Math.max(75, ablaufen(p, pl, tour)+30); }
  // Abholzeit-Vorschlag: Tourstart + Tour + Heimweg + 45 Min. für Schatz, Kuchen und Urkunden, auf Viertelstunden aufgerundet
  function abholVorschlag(p, pl, tour){
    var d=dauer(p, pl, tour), m=tourVersatz(p)+d.tour+d.heim+45; m=Math.ceil(m/15)*15; return uhr(p, Math.max(90, m));
  }
  function abholen(p, pl, tour){ return p.abholen || abholVorschlag(p, pl, tour); }
  function plus(p, tage){ var d=datum(p); d.setDate(d.getDate()+tage); return d; }
  function datumText(d){ return d.toLocaleDateString('de-DE',{weekday:'short', day:'numeric', month:'long'}); }

  // Zeitplan der Vorbereitung: sechs gebündelte Schritte. Jeder Schritt hat Teile; ein Teil ist entweder
  // automatisch erkannt (erkannt; nurAuto = nur automatisch, z. B. Route geplant) oder von Hand abgehakt (p.erledigt[teil.id]).
  // Der Schritt ist fertig, wenn alle Teile fertig sind oder er als Ganzes abgehakt wurde (p.erledigt['schritt.'+id]).
  // Die Teil-IDs entsprechen den früheren Einzelschritten, damit vorhandene Haken erhalten bleiben.
  // Generalprobe (UNICORN-76): gilt für die Route, mit der sie gelaufen ist. Ändert sich die Route im Planer, ist der Haken wieder offen.
  function routeSchluessel(pl){ return pl && pl.stationen ? pl.stationen.map(function(s){ return s && typeof s.lat==='number' ? s.lat.toFixed(5)+','+s.lng.toFixed(5) : '-'; }).join(';') : ''; }
  function probeStand(p, pl){
    var e=p.erledigt||{}, gelaufen=!!(e.probelauf || e.generalprobe);   // alte Haken (Route ablaufen, Generalprobe am Vortag) zählen weiter
    var geaendert=gelaufen && !!p.probeRoute && !!pl && p.probeRoute!==routeSchluessel(pl);
    return {gelaufen:gelaufen && !geaendert, geaendert:geaendert};
  }
  // Namens-Sätze gibt es nur mit Stimme dafür (UNICORN-266, wie Server stimmeFuer): Einhorn immer, sonst namenSaetze.stimme
  function namenStimme(tour){ if(!tour || !tour.id || tour.id==='einhorn') return true; var v=tour.namenSaetze; return !!(v && typeof v.stimme==='string' && /^[A-Za-z0-9]{10,40}$/.test(v.stimme)); }
  function er(tour){ var v=tour && tour.namenSaetze; return v && v.pronomen==='sie' ? 'Sie' : 'Er'; }   // Er oder sie für die Hauptfigur (UNICORN-379)
  function figur(tour){ var h=((tour && tour.figuren)||[]).filter(function(f){ return f.rolle==='Hauptfigur'; })[0]; return (h && h.name) || 'Der Spiegel'; }   // Name der Hauptfigur aus dem Thema (UNICORN-251)
  // Das Gerät in der Geschichte (UNICORN-267): „Fernrohr“, „Lupe“, „Zauberbuch“; ohne Angabe der Zauberspiegel. fall 'den': „das Fernrohr“, „den Zauberspiegel“
  function geraet(tour, fall){
    var sp=(tour && tour.spiel) || {}, w=sp.geraet || 'Zauberspiegel';
    if(fall==='kurz') return sp.geraet || 'Spiegel';
    var art=String(sp.geraetDer || 'Der').split(' ')[0].toLowerCase();
    if(fall==='der') return art+' '+(sp.geraet || 'Spiegel');   // „der Spiegel“, „das Fernrohr“
    if(fall==='Der') return art.charAt(0).toUpperCase()+art.slice(1)+' '+(sp.geraet || 'Spiegel');
    if(fall!=='den') return w;
    return (art==='der' ? 'den' : art)+' '+w;
  }
  // „zum Fernrohr“, „zur Lupe“, „zum Zauberspiegel“ (UNICORN-338); mitte: Wort dazwischen, z. B. „sprechenden“
  function zumGeraet(tour, mitte){ return (geraet(tour,'der').split(' ')[0]==='die' ? 'zur ' : 'zum ')+(mitte ? mitte+' ' : '')+geraet(tour); }
  // Schmuckform als Trenner über einem Abschnitt (UNICORN-363, HPM-2 H6): Form aus tour.json „schmuck“, Stil .schmuck in basis.css. Ohne Angabe keine.
  function schmuck(tour){ var d=tour && tour.schmuck; return d && /^themen\/[a-z0-9-]+\/schmuck\.svg$/.test(d) ? '<div class="schmuck" aria-hidden="true" style="--schmuck:url('+d+')"></div>' : ''; }
  function partyWort(tour){ return (tour && tour.partyName) || 'Party'; }   // „Einhorn-Party“, sonst „Party“
  // „Maxis Piraten-Party“: derselbe Name auf der Party-Seite und auf jeder Karte der Übersicht (UNICORN-380)
  function partyTitel(p, tour){ var n=p && p.kind && p.kind.name ? String(p.kind.name) : '', w=partyWort(tour); return n ? genitiv(n.charAt(0).toUpperCase()+n.slice(1))+' '+w : 'Eure '+w; }
  // Texte für Einladung, Druck und Danke aus dem Thema (UNICORN-256), sonst neutral
  function themaText(tour, schluessel){
    var t=(tour && tour.texte) || {}, titel=(tour && tour.titel) || 'Schatzsuche';
    if(t[schluessel]!=null) return t[schluessel];
    // Party auf Papier (UNICORN-568): Die Einladung verspricht dann kein Gerät („…Papier“). Nennt die Einladung des Abenteuers ohnehin keins
    // (Piraten: Flaschenpost), braucht es keinen eigenen Satz, dann gilt der normale.
    var ohne=/Papier$/.test(schluessel) ? schluessel.replace(/Papier$/, '') : '';
    if(ohne && t[ohne]!=null) return t[ohne];
    return {einladung:'Eine Schatzsuche mit sprechendem Zauberspiegel.',
      einladungDruck:'Komm mit auf die Schatzsuche „'+titel+'“ mit sprechendem Zauberspiegel.',
      einladungChat:'Wir laden zur Schatzsuche „'+titel+'“ mit sprechendem Zauberspiegel ein.',
      einladungPapier:'Eine Schatzsuche mit sieben Stationen.', einladungDruckPapier:'Komm mit auf die Schatzsuche „'+titel+'“.', einladungChatPapier:'Wir laden zur Schatzsuche „'+titel+'“ ein.',
      urkunde:'hat bei der Schatzsuche toll mitgemacht.', figurZusatz:'', emoji:''}[schluessel] || '';
  }
  // Farben für Gedrucktes und die Urkunde als Bild (UNICORN-246): `druck: {titel, rand: [..]}` im Thema, nur Hex-Farben.
  // Ohne Angabe wie beim Einhorn: lila Schrift, Regenbogenrand. `eigen` sagt, ob das Thema eigene Farben hat.
  var DRUCK_TITEL='#6B35C9', DRUCK_RAND=['#E23A3F','#F28C1B','#F2B90F','#3A9D4B','#2B6FE0','#9050C8'];
  function druckFarben(tour){
    var d=(tour && tour.druck) || {}, hex=function(f){ return typeof f==='string' && /^#[0-9a-f]{6}$/i.test(f); };
    var rand=Array.isArray(d.rand) ? d.rand.filter(hex).slice(0,6) : [];
    var eigen=hex(d.titel) && rand.length>0;
    return {titel:eigen?d.titel:DRUCK_TITEL, rand:eigen?rand:DRUCK_RAND.slice(), eigen:eigen};
  }
  function aufgaben(p, tour, pl){
    if(tour) materialListen(p, tour);
    var draussen=p.ort!=='drinnen', v=variante(p), route=!!(pl && pl.stationen && pl.stationen.length), t=p.thema;
    var erledigt=Object.assign({}, p.erledigt||{}), probe=probeStand(p, pl), bau=aufbau(p, tour), vg=bau.vorausgeher, selbstAufbau=bau.selbst, spur=draussen && v!=='c' && !!kreidespur(tour) && bau.gekauft(2), vs=tourVersatz(p), tourDauer=dauer(p, pl, tour), abl=ablaufen(p, pl, tour), vorAufbau=aufbauVorher(p, pl, tour), vorKreide=selbstAufbau ? vorAufbau+15 : 60, pack=tour && tour.vorbereitung ? packStand(p, tour) : null;
    var aufPapier=!!tour && material(p, tour)==='papier';
    // Minuten außerhalb der Schritte (UNICORN-419): Packen am Vortag, Dinge von zu Hause mit Minuten (z. B. Geschenke), auf Papier das Auslegen
    var zt=zusatzZeiten(p, tour), packMin=zt.packen, packJeKind=zt.packenJeKind;
    if(draussen && !aufPapier) erledigt.probelauf=probe.gelaufen;   // auf Papier hakt ihr die Generalprobe selbst ab (UNICORN-349)   // alter Haken „Generalprobe am Vortag“ zählt, geänderte Route nicht (UNICORN-76)
    // Namens-Sätze gibt es nur mit Server (Konto) und Vornamen
    var name=p.kind && p.kind.name ? String(p.kind.name) : '', mitNamen=!!(name && root.Konto && root.Konto.aktiv && root.Konto.aktiv() && namenStimme(tour));
    var ek=tour && tour.utensilien ? einkauf(p, tour) : [], allesGekauft=ek.length>0 && ek.every(function(x){ return x.fertig; });
    var km=pl && pl.strecke ? (pl.strecke>=1000 ? (pl.strecke/1000).toFixed(1).replace('.',',')+' km' : Math.round(pl.strecke)+' m')+' bis zum Ziel' : '';   // UNICORN-531
    var wetter=!draussen ? '' : p.planB ? ' Regen gemeldet? Dann schaltet ihr mit einem Tipp auf drinnen um.' : ' Ohne Plan B: bei Regen Termin oder Ort überlegen.';
    var l=[
      // Reihenfolge (UNICORN-27): zuerst, was Lieferzeit braucht; die Einladung geht, wann man mag. Nichts ist gesperrt.
      {id:'bestellen', tag:-14, titel:'Material besorgen', kurz:'Bestellen oder von zu Hause nehmen',   // UNICORN-72: drängt nicht zum Kauf
        text:'Drei Wege: Alles bestellen ist am bequemsten. '+mengenSatz(p, ek)+' Nur das Nötige kostet weniger. Oder nichts kaufen und alles mit Dingen von zu Hause lösen.', knopf:'Zum Material', link:'#einkauf',
        teile:[{id:'bestellen', titel:'Alles da oder bestellt', erkannt:allesGekauft}]},
      {id:'einladen', tag:-14, titel:'Gäste einladen', kurz:'Ein Link für alle Eltern, ihr seht, wer kommt',
        text:'Ein Link für alle Gast-Eltern. Sie sehen Termin, Treffpunkt und Abholzeit und sagen dort zu oder ab. Wer kommt, seht ihr hier.', knopf:'Link teilen', aktion:'gast-link',
        link:einladungsLink(p, pl)||('party.html?thema='+t+'#einladung'), teile:[{id:'einladen', titel:'Einladung geschickt'}]},
      draussen ?
        // Eine Generalprobe statt zwei Läufen (UNICORN-76): Schritt 3 ist die Probe, am Vortag bleibt draußen nichts mehr
        {id:'route', tag:-7, titel:'Generalprobe', kurz:route?'Einmal mit dem Tablet ablaufen'+(km?', '+km:''):'Zuerst die Route planen: Der Planer findet die Orte',   // ein Name je Schritt, auch ohne Route (UNICORN-290)
          text:route?(probe.geaendert?'Die Route hat sich seit der Generalprobe geändert. Lauft sie bitte noch einmal ab. ':'')+'Lauft die Tour einmal so ab wie am Partytag, mit dem Gerät, das '+geraet(tour, 'der')+' sein wird. Ein Tablet ohne Mobilfunk hat oft kein GPS, dann besser ein Handy. '+geraet(tour, 'Der')+' zeigt den Abstand zur Station. Öffnet eine zu früh oder gar nicht, setzt ihr den Punkt mit einem Tipp neu.':'Adresse eingeben, Richtung wählen: Der Planer sucht passende Orte für die Stationen. Danach macht ihr einmal die Generalprobe.',
          knopf:route?'Generalprobe starten':'Route planen', link:route?'spiel.html?thema='+t+'&probe=1':'planer.html?thema='+t,
          teile:[{id:'route', titel:'Route geplant', nurAuto:true, erkannt:route}, {id:'probelauf', titel:'Einmal abgelaufen', ungueltig:probe.geaendert, text:probe.geaendert?'Route geändert, bitte noch einmal ablaufen':''}]} :
        // Welche Räume, sagt das Abenteuer (varianten.c.raeume). Vorher standen bei jeder Schatzsuche die Räume vom Einhorn da (UNICORN-559).
        {id:'route', tag:-7, titel:'Räume festlegen', kurz:(((tour.varianten||{}).c||{}).raeume)||'Jede Station bekommt einen Raum',
          text:'Legt fest, welche Station in welchem Raum steht. Die Liste im Spiel hilft dabei.', knopf:'Liste öffnen', link:'spiel.html?thema='+t+'#einrichten',
          teile:[{id:'probelauf', titel:'Räume festgelegt'}]},
      {id:'basteln', tag:-7, titel:'Basteln und drucken', kurz:bastelKurz(p, tour),
        text:bastelText(p, tour),
        knopf:'Urkunden drucken', link:'druck.html?thema='+t+'#urkunden', neben:{text:'Packliste im Spiel', link:'spiel.html?thema='+t+'#einrichten'},
        teile:[{id:'basteln', titel:'Gebastelt'}, {id:'drucken', titel:'Gedruckt'}]},
      {id:'geraet', tag:-1, titel:'Tablet startklar machen', kurz:(mitNamen?''+figur(tour)+' lernt den Namen, ':'')+'Stimmen laden, Ton'+(draussen?' und GPS':'')+' prüfen',
        text:(mitNamen?'Zuerst lernt '+figur(tour)+' den Namen: '+er(tour)+' sagt „'+name+'“ an der Haustür, beim Schatz und zum Abschied. Dann ':'')+(mitNamen?'f':'F')+'ünf Minuten im WLAN: Stimmen laden, Ton'+(draussen?', GPS':'')+' und Akku prüfen.'+wetter, knopf:'Startklar öffnen', link:'bereit.html?thema='+t,
        // „Funkel kennt …“ (UNICORN-33) steht sichtbar im Ablauf, zählt aber nicht für den Haken des Schritts (Extra, später bezahlt)
        teile:(mitNamen?[{id:'namen', titel:''+figur(tour)+' kennt '+name, text:'Einmal einsprechen und anhören', extra:true}]:[]).concat([{id:'geraet', titel:'Tablet ist startklar'}])},
      {id:'partytag', tag:0, titel:'Partytag', kurz:[draussen?'':'Generalprobe am Vortag', spur?'Kreidespur':'', vg?'Vorausgeher':'', geraet(tour, 'kurz')+' starten'].filter(Boolean).join(', '),
        text:[draussen?'':'Am Tag oder Abend davor: Generalprobe. Ihr spielt die Tour einmal durch'+(bau.frei?'.':bau.teils?' und legt für '+bau.alle+' alles bereit.':' und legt in jedem Raum alles bereit.'), 'Am Partytag:', spur?(selbstAufbau?'Um '+tourUhr(p, -vorKreide)+' Uhr die Kreidespur malen, danach einmal die Strecke ablaufen und '+(bau.teils?bau.text:'die Stationen')+' aufbauen, etwa '+abl+' Minuten.':'Eine Stunde vor dem Tourstart die Kreidespur malen.'):(selbstAufbau?'Ab '+tourUhr(p, -vorAufbau)+' Uhr lauft ihr einmal die Strecke ab und baut '+(bau.teils?bau.text:'die Stationen')+' auf, etwa '+abl+' Minuten.':''), vg?(draussen?'20 Minuten vor dem Tourstart geht der Vorausgeher los und baut unterwegs auf. Der Vorsprung reicht, weil ihr an jeder Station spielt.'
          // Drinnen geht niemand „los“ und hat keinen „Vorsprung“ (UNICORN-567): Der Vorausgeher baut in den Räumen auf, bevor die Tour startet (wie auf seiner Seite, vorausgeher.html)
          :'20 Minuten vor dem Tourstart, um '+tourUhr(p,-20)+' Uhr, geht der Vorausgeher mit der Tasche durch die Räume und baut '+bau.text+' auf. Türen zu, damit kein Kind vorher hineinschaut.'):'', 'Um '+tourUhr(p,0)+' Uhr startet die Tour: '+(draussen?'alle an die Haustür und '+geraet(tour, 'den')+' aufwecken.':'alle zusammenholen und '+geraet(tour, 'den')+' aufwecken.')].filter(Boolean).join(' '),
        knopf:'Startklar öffnen', link:'bereit.html?thema='+t,
        teile:[
          draussen ? null : {id:'generalprobe', titel:'Generalprobe', text:'Einmal durchspielen, Räume prüfen', vortag:true, extra:true},
          pack && pack.noetig ? {id:'packen', titel:bau.frei?'Tasche packen':'Taschen packen', text:'Nach der Packliste unten'+(bau.frei?'. ':', Station für Station. ')+pack.gepackt+' von '+pack.noetig+' nötigen gepackt.'+(packMin ? ' Etwa '+packMin+' Minuten'+(packJeKind ? ((tour.zeiten||{}).jeKind ? ', '+tour.zeiten.jeKind+'.' : '. Zählt dabei ab, was jedes Kind bekommt.') : '.') : ''), vortag:true, erkannt:pack.gepackt>=pack.noetig, min:packMin ? [packMin, packMin] : null} : null,
          {id:'gaeste', minuten:0, titel:'Gäste kommen', text:'Ankommen, Geschenke, kurz spielen.', extra:true, info:true},
          spur ? {id:'kreide', minuten:vs-vorKreide, titel:'Kreidespur malen', text:kreideText(pl, tour)} : null,
          vg ? {id:'vorausgeher', minuten:vs-20, titel:'Vorausgeher startet', text:'Mit der Tasche vorgehen und '+bau.text+' aufbauen.'} : null,
          // Ohne Vorausgeher baut ihr selbst auf (UNICORN-73): eigener Teilschritt mit Uhrzeit, gleiche Aufbau-Liste wie der Vorausgeher
          selbstAufbau ? {id:'aufbau', minuten:vs-vorAufbau, titel:'Stationen aufbauen', text:'Einmal die Strecke ablaufen und mit der Tasche '+bau.text+' aufbauen, etwa '+abl+' Minuten.'+(bau.schatz && bau.kisteBleibt?' Die Schatzkiste bleibt bei euch.':''), link:'vorausgeher.html?thema='+t+'&modus=selbst'} : null,
          {id:'urkunden', minuten:Math.round((vs+tourDauer.tour+tourDauer.heim)/5)*5, titel:urkundenGedruckt(p, tour)?'Schatz und Urkunden':'Urkunde', text:urkundenGedruckt(p, tour)?'Den Schatz finden die Kinder an der letzten Station. Zu Hause bekommt jedes Kind seine Urkunde.':'Zu Hause: '+urkundeWo(tour)+' ansehen. Wer mag, verteilt einen kleinen Schatz.', extra:true, info:true},
          {id:'start', minuten:vs, titel:'Tour startet: '+(draussen?'alle an der Haustür':'alle zusammen'), text:(stationWeg(p, tour, 0)==='selbst' ? function(t){ return selbstText(tour, t); } : String)(tagText(tour, 'start', !bau.gekauft(1)))}
        ].filter(Boolean).sort(function(a, b){ return (a.minuten==null?-1e4:a.minuten)-(b.minuten==null?-1e4:b.minuten); })}
    ];
    // Material-Weg (UNICORN-276, HPM-2 F4): „Ganz digital“ hat keinen Schritt „Material besorgen“; ohne Bastel-Aufgaben bleibt nur das Drucken.
    var mw=tour ? material(p, tour) : '';
    if(mw){
      l=l.filter(function(a){ return !(a.id==='bestellen' && (mw==='digital' || mw==='papier')); });
      l.forEach(function(a){
        if(a.id==='bestellen'){ a.kurz='Material-Weg „'+WEG_NAMEN[mw]+'“: bestellen oder von zu Hause nehmen'; a.text='Euer Material-Weg ist „'+WEG_NAMEN[mw]+'“. '+mengenSatz(p, ek)+' Was schon da ist, hakt ihr ab.'; }
        // „Alles selbst machen“ (UNICORN-359, HPM-2 F4): nichts bestellen, nur zusammensuchen. Drucken und Basteln steht im eigenen Schritt.
        if(a.id==='bestellen' && mw==='selbst'){ a.kurz='Material-Weg „'+WEG_NAMEN[mw]+'“: von zu Hause nehmen'; a.text='Euer Material-Weg ist „'+WEG_NAMEN[mw]+'“. Ihr kauft nichts. Was von zu Hause kommt, hakt ihr ab. Was ihr druckt und bastelt, steht unter „Basteln und drucken“.'; a.knopf='Zur Liste'; a.teile=[{id:'bestellen', titel:'Alles von zu Hause da'}]; }
        if(a.id==='bestellen' && zt.hausDinge.length) a.text+=' Etwas Zeit brauchen: '+zt.hausDinge.join(', ')+'.';
        if(a.id==='basteln' && selbstDruck(p, tour)){ a.knopf='Vorlagen drucken'; a.link=selbstDruck(p, tour); a.neben={text:'Urkunden drucken', link:'druck.html?thema='+t+'#urkunden'}; }
      });
    }
    // Zuerst die Karten (UNICORN-478). Gibt es nichts zu basteln, fällt „Basteln und drucken“ weg: Urkunden und Einladung stehen dann bei den Karten.
    if(hatKarten(p, tour)){
      if(aufPapier || !basteln(p, tour).length) l=l.filter(function(a){ return a.id!=='basteln'; });
      l.unshift(kartenSchritt(p, tour, {draussen:draussen, route:route, papier:aufPapier, pl:pl}));
    }
    // „Auf Papier“ (UNICORN-349, HPM-2 F4): kein Schritt für das Tablet und keiner zum Kaufen. Drucken führt zur „Schatzsuche auf Papier“.
    if(mw==='papier') l=papierSchritte(l, p, tour, {draussen:draussen, route:route, km:km, t:t, vs:vs, auslegen:zt.auslegen && draussen ? abl : zt.auslegen});
    // Ohne Bastel-Aufgaben bleibt nur das Drucken, mit oder ohne Material-Weg (UNICORN-284: Drache und Dino haben nichts zu basteln)
    if(tour && !aufPapier && !basteln(p, tour).length) l.forEach(function(a){ if(a.id==='basteln') a.teile=[{id:'drucken', titel:'Gedruckt oder weggelassen'}]; });
    // Ungefähre Dauer je Schritt (UNICORN-91), aus Route und Bastelliste gerechnet
    var m5=function(m){ return Math.max(5, Math.round(m/5)*5); }, bl=tour?basteln(p, tour):[];
    // „Auf Papier“: Drucken und Ausschneiden, [Farbe, Schwarz-Weiß], wie auf dem Blatt für Erwachsene (material.papier.min = papier.json erwachsene.minuten, UNICORN-375)
    var papierMin=aufPapier && ((tour.material||{}).papier||{}).min || null;
    // Minuten je Schritt als Zahlen [von, bis] (UNICORN-344): daraus der Text im Plan und der Aufwand im Steckbrief (app/steckbrief.js, HPM-2 A8)
    var MIN={bestellen:[10+zt.haus, 10+zt.haus], einladen:[5, 5], route:[abl, abl], karten:papierMin ? papierMin.slice() : null, basteln:bl.length ? [m5(bastelMin(bl, true)), m5(bastelMin(bl))] : null, geraet:[10, 10]};
    var DAUER={bestellen:'ca. '+MIN.bestellen[0]+' Min.', einladen:'ca. '+MIN.einladen[0]+' Min.', route:'ca. '+MIN.route[0]+' Min.'+(draussen ? ' zu Fuß' : ''),
      karten:MIN.karten ? 'ca. '+minText(MIN.karten)+' Min.' : draussen && !route ? 'ca. 3 Min.' : '', basteln:MIN.basteln ? 'ca. '+minText(MIN.basteln)+' Min.' : '', geraet:'ca. '+MIN.geraet[0]+' Min.',
      partytag:'ca. '+String(Math.round((tourVersatz(p)+tourDauer.tour+tourDauer.heim+45+(draussen?(selbstAufbau?vorKreide:bau.frei?30:60):30))/30)/2).replace('.',',')+' Std.'};
    l.forEach(function(a){
      a.dauer=DAUER[a.id]||'';
      a.min=MIN[a.id] ? MIN[a.id].slice() : null;
      a.datum=plus(p, a.tag);
      a.teile.forEach(function(x){
        x.auto=!!x.nurAuto; x.fertig=!x.ungueltig && (!!x.erkannt || (!x.nurAuto && !!erledigt[x.id]));
        if(x.minuten!=null) x.uhr=uhr(p, x.minuten); else if(x.vortag) x.uhr='Vortag';
      });
      a.fertig=!a.teile.some(function(x){ return x.ungueltig; }) && (!!erledigt['schritt.'+a.id] || a.teile.every(function(x){ return x.fertig || x.extra; }));
      a.auto=false;
    });
    return l;
  }
  // ---------- Schritt „Karten“ (UNICORN-478) ----------
  // Nach dem Planer kommt zuerst die Route als Karte, dann die Party und alles Weitere. Der Schritt steht deshalb vor allen anderen aus aufgaben().
  // Es gibt ihn draußen in jedem Abenteuer mit Karte (tour.json „druckkarte“) und „Auf Papier“ immer, dort mit allen Blättern.
  // Mit Tablet ist er erledigt, sobald ihr die Karten dieser Route einmal gesehen habt (papier.html?teil=route merkt es mit kartenGesehen).
  function hatKarten(p, tour){ return !!tour && ((p && p.ort!=='drinnen' && !!tour.druckkarte) || material(p, tour)==='papier'); }
  function kartenGesehen(thema){
    var pl=plan(thema), p=lesen(thema); if(!pl || !(pl.stationen && pl.stationen.length)) return;
    if(!pl.kartenDa){ pl.kartenDa=1; schreib('sj.plan.'+thema, pl); }
    if(p && !p.fremd && !(p.erledigt||{}).karten){ p.erledigt=p.erledigt||{}; p.erledigt.karten=true; speichern(p); }
  }
  // Was nach dem Planer kommt, solange es noch keine Party gibt: erst die Karten ansehen, dann die Party. „mitKarte“ schreibt der Planer in die Route.
  // Im Schnellstart geplant (UNICORN-492, „weg“ schreibt der Planer): Dort geht es weiter, erst Ausdrucken, dann Tour starten. Die Party ist nur ein Angebot.
  function nachRoute(thema, pl){
    pl=pl || plan(thema);
    if(pl && pl.weg==='schnell'){ var o='&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen');
      return pl.gedruckt ? {titel:'Tour starten', text:'Tour starten', ziel:'vorlesen.html?thema='+thema+o} : {titel:'Ausdrucken', text:'Ausdrucken', ziel:'papier.html?thema='+thema+'&schnell=1'+o}; }
    // Von der Startseite (UNICORN-540): Die Route steht, Papier oder Tablet ist noch offen. Die Frage steht unter der Karte.
    if(pl && pl.offen) return {titel:'Papier oder Tablet', text:'Papier oder Tablet', ziel:'papier.html?thema='+thema+'&teil=route&ort='+(pl.variante==='c' ? 'drinnen' : 'draussen')};
    var karten=!!(pl && pl.mitKarte && !pl.kartenDa && pl.variante!=='c');
    return karten ? {titel:'Karten', text:'Karten ansehen', ziel:'papier.html?thema='+thema+'&teil=route'} : {titel:'Party', text:'Party anlegen', ziel:'party.html?thema='+thema};
  }
  function kartenSchritt(p, tour, o){
    var t=p.thema, name=tour.druckkarte||'Schatzkarte', die=name==='Stadtplan' ? 'ein Stadtplan' : 'eine '+name;
    if(o.draussen && !o.route) return {id:'karten', tag:-14, titel:'Eure Karten', kurz:'Zuerst die Route planen', text:'Zuerst die Route planen: Ihr gebt eure Adresse ein, der Planer findet die Orte. Daraus entstehen '+die+' und sechs Wegkarten.',
      knopf:'Route planen', link:'planer.html?thema='+t, teile:[{id:'karten', titel:'Karten angesehen', ungueltig:true}]};
    if(o.papier) return {id:'karten', tag:-7, titel:'Alles ausdrucken', kurz:o.draussen ? 'Karten und Blätter, dann ausschneiden' : 'Blätter drucken und ausschneiden',
      text:(o.draussen ? 'Alles, was ihr braucht, kommt aus dem Drucker: '+name+', Wegkarten, Stationskarten zum Vorlesen und die Fundstücke.' : 'Alles, was ihr braucht, kommt aus dem Drucker: Stationskarten zum Vorlesen, Rätselbilder und die Fundstücke.')+' Auf A4, in Farbe oder Schwarz-Weiß.',
      knopf:'Alles ansehen und drucken', link:'papier.html?thema='+t, teile:[{id:'drucken', titel:'Alles gedruckt'}, {id:'basteln', titel:'Ausgeschnitten und nach Stationen sortiert'}]};
    return {id:'karten', tag:-14, titel:'Eure Karten', kurz:name+' und Wegkarten eurer Route', text:'So sieht eure Route aus: '+die+' mit allen Stationen und sechs Wegkarten, die von Station zu Station führen. Das Tablet zeigt den Weg auch ohne sie. Ausgedruckt haben die Kinder etwas in der Hand.',
      knopf:'Karten ansehen und drucken', link:'papier.html?thema='+t+'&teil=route', teile:[{id:'karten', titel:'Karten angesehen', erkannt:!!(o.pl && (o.pl.kartenDa || o.pl.gedruckt)) || (p.erledigt||{}).karten!==false && (!!(p.erledigt||{}).drucken || !!(p.erledigt||{})['schritt.basteln'])}]};   // false: Der Planer hat eine neue Route gelegt (UNICORN-543)
  }
  // Schritte auf Papier (UNICORN-349): ein Erwachsener liest von den gedruckten Karten vor. Die Blätter stehen auf papier.html.
  function papierSchritte(l, p, tour, o){
    var t=o.t, druck='papier.html?thema='+t;
    return l.filter(function(a){ return a.id!=='geraet'; }).map(function(a){
      if(a.id==='route' && !o.draussen){
        a.text='Legt fest, welche Station in welchem Raum steht, und tragt es auf der Schatzkarte ein.'; a.knopf='Schatzkarte drucken'; a.link=druck;
      }
      if(a.id==='route' && o.draussen && o.route){
        a.kurz='Einmal mit der Schatzkarte ablaufen'+(o.km ? ', '+o.km : '');
        a.text='Lauft die Tour einmal ab, mit der gedruckten Schatzkarte. Passt ein Platz nicht, verschiebt ihr ihn im Planer und druckt die Karten neu.';
        a.knopf='Schatzkarte drucken'; a.link=druck;
        a.teile=a.teile.map(function(x){ if(x.id!=='probelauf') return x; var c=kopie(x); delete c.ungueltig; c.text=''; return c; });
      }
      if(a.id==='partytag'){
        a.kurz=o.draussen ? 'Blätter auslegen, vorlesen' : 'Generalprobe am Vortag, Blätter verstecken, vorlesen';
        a.text=[o.draussen ? '' : 'Am Tag oder Abend davor: Generalprobe. Ihr legt in jedem Raum bereit, was das Blatt für Erwachsene nennt.', 'Am Partytag:',
          o.auslegen ? (o.draussen ? 'Vorher lauft ihr einmal die Strecke ab und legt die Blätter an die Stationen, etwa '+o.auslegen+' Minuten.' : 'Bevor die Gäste kommen, versteckt ihr die Blätter in den Räumen, etwa '+o.auslegen+' Minuten.') : '',
          'Um '+tourUhr(p, 0)+' Uhr startet die Tour: '+(o.draussen ? 'alle an die Haustür.' : 'alle zusammenholen.')+' Einer liest von den Stationskarten vor, die Kinder lösen die Rätsel.'].filter(Boolean).join(' ');
        a.knopf='Tour starten'; a.link='vorlesen.html?thema='+t;
        // Auslegen (UNICORN-419): fertig, bevor die Gäste kommen; startet die Tour deutlich später, erst kurz vor dem Tourstart (UNICORN-491)
        if(o.auslegen) a.teile.push({id:'auslegen', minuten:(o.draussen && o.vs>o.auslegen ? o.vs : 0)-o.auslegen, titel:o.draussen ? 'Blätter auslegen' : 'Blätter verstecken',
          text:(o.draussen ? 'Einmal die Strecke ablaufen und die Blätter an die Plätze der Stationen legen. Geht ein Erwachsener voraus, macht er das kurz vorher.' : 'Die Blätter in den Räumen verstecken, wie das Blatt für Erwachsene sagt.')+' Etwa '+o.auslegen+' Minuten.'});
        a.teile=a.teile.filter(function(x){ return x.id!=='kreide' && x.id!=='vorausgeher' && x.id!=='aufbau'; }).map(function(x){
          var c=kopie(x);
          if(c.id==='start') c.text='Einer liest die erste Stationskarte vor. '+(o.draussen ? 'Die Kinder bekommen Wegkarte 1.' : 'Ein Kind trägt die Schatzkarte.');
          if(c.id==='urkunden'){ c.titel='Schatz und Urkunden'; c.text='Den Schatz gibt es am Schluss der Tour, so wie es auf den Karten steht. Jedes Kind bekommt seine Urkunde, sie ist bei euren Blättern.'; }
          return c;
        }).sort(function(a, b){ return (a.minuten==null?-1e4:a.minuten)-(b.minuten==null?-1e4:b.minuten); });
      }
      return a;
    });
  }
  function bastelMin(l, nurNoetig){ return l.filter(function(x){ return !nurNoetig || x.noetig; }).reduce(function(s, x){ return s+x.min; }, 0); }
  function bastelKurz(p, tour){ var l=tour?basteln(p, tour):[]; if(!l.length && tour) return 'Nichts zu basteln, Urkunden wer mag'; if(!l.length) return 'Schatzkiste, Fuchsbau, Urkunden'; if(selbstDruck(p, tour)) return 'Etwa '+bastelMin(l)+' Minuten drucken und basteln'; return 'Etwa '+bastelMin(l)+' Minuten, nötig davon nur '+bastelMin(l, true); }
  function bastelText(p, tour){
    var l=tour?basteln(p, tour):[];
    if(l.length && selbstDruck(p, tour)) return 'Alles zusammen etwa '+bastelMin(l)+' Minuten. Die Vorlagen druckt ihr auf A4, in Farbe oder Schwarz-Weiß. Unten steht je Ding, wie ihr es macht.'; if(!l.length && tour) return (material(p, tour)?'Bei eurem Material-Weg':'Bei dieser Schatzsuche')+' gibt es nichts zu basteln. Wer mag, druckt die Urkunden. Die Tour geht auch ohne.';
    if(!l.length) return 'Schatzkiste bekleben, Fuchsbau grau anmalen, Sticker schneiden, Urkunden drucken.';
    return 'Alles zusammen etwa '+bastelMin(l)+' Minuten. Nötig sind davon nur '+bastelMin(l, true)+' Minuten, der Rest ist Extra: Ohne Basteln und Drucken funktioniert die Tour genauso. Unten steht je Aufgabe, was sie bringt und was ihr sonst macht.';
  }
  // Link zu den Druckvorlagen zum Selbermachen, wenn die Wahl ein gedrucktes Ding braucht (material.selbst.druck)
  function selbstDruck(p, tour){
    if(!tour || !selbstDa(tour)) return ''; var m=material(p, tour); if(m!=='selbst' && m!=='gemischt') return '';
    var sid=selbstIds(p, tour); return tour.material.selbst.dinge.some(function(d){ return sid[d.id] && d.art==='druck'; }) ? (tour.material.selbst.druck||'') : '';
  }
  function naechste(l){ return l.filter(function(a){ return !a.fertig; })[0]||null; }
  // Haken für einen ganzen Schritt setzen oder lösen (alle Teile, die man von Hand abhaken kann)
  function abhaken(p, a, an){
    p.erledigt=p.erledigt||{};
    a.teile.forEach(function(x){ if(!x.nurAuto && !x.extra) p.erledigt[x.id]=!!an; });
    p.erledigt['schritt.'+a.id]=!!an;
    if(an && p.erledigt.probelauf) p.probeRoute=routeSchluessel(plan(p.thema));
    if(!an && a.id==='route' && p.ort!=='drinnen') p.erledigt.generalprobe=false;   // sonst hielte der alte Haken den Schritt fest   // Generalprobe gilt für diese Route (UNICORN-76)
    return p;
  }

  // Kauflink je Utensil (UNICORN-11): „artikel“ ist eine Liste in fester Rangfolge. Gezeigt wird der erste, der nicht
  // als „verfuegbar: false“ markiert ist – für Eltern ein ganz normaler Link, ohne Hinweis auf Rang oder Ersatz.
  // Alte Form (asin/link/packung/preis direkt am Utensil) gilt als Liste mit einem Eintrag. Sind alle aus: kein Kauflink.
  function artikelWahl(u){
    var liste=Array.isArray(u.artikel) && u.artikel.length ? u.artikel : (u.asin||u.link ? [{asin:u.asin, link:u.link, packung:u.packung, preis:u.preis}] : []);
    for(var i=0;i<liste.length;i++){ var a=liste[i]; if(a && a.verfuegbar!==false && (a.asin||a.link)) return a; }
    return null;
  }
  // Nötig oder Extra (UNICORN-60): dieselbe Einteilung wie „Vorbereitung“ im Spiel (Erwachsene → Einrichten).
  // Ein Artikel ist nötig, wenn ein Eintrag aus vorbereitung.noetig (für diese Spielart) ihn nennt; dessen „Sonst“ ist die Notlösung.
  function rolle(p, tour, id){
    var vb=tour.vorbereitung||{}, v=variante(p), r={noetig:false, notfalls:'', genannt:false};
    function passt(x){ return !x.nur || x.nur.indexOf(v)>=0; }
    (vb.noetig||[]).forEach(function(x){ if((x.u||[]).indexOf(id)<0) return; r.genannt=true; if(passt(x)){ r.noetig=true; r.notfalls=x.notfalls||''; } });
    (vb.extras||[]).forEach(function(x){ if((x.u||[]).indexOf(id)<0) return; r.genannt=true; if(!r.noetig && x.notfalls) r.notfalls=x.notfalls; });
    if(r.genannt && !r.noetig && !r.notfalls && (vb.noetig||[]).some(function(x){ return (x.u||[]).indexOf(id)>=0 && !passt(x); })) r.notfalls='Braucht ihr bei dieser Spielart nicht.';
    return r;
  }
  // Partner-ID (UNICORN-11): eine Stelle in partner.js; ohne ID bleiben die Links, wie sie sind
  function partner(){ return root.Partner || (typeof module!=='undefined' && typeof require==='function' ? require('./partner.js') : null); }
  function pLink(u){ var pa=partner(); return pa && u ? pa.link(u) : u; }
  // Artikel ohne festen Link, aber mit Suchwort („suche“ in tour.json): Link auf die Amazon-Suche, Preis bleibt geschätzt (UNICORN-267)
  function sucheLink(u){ return u.suche && !u.zuHause && !u.asin && !u.link && !(Array.isArray(u.artikel) && u.artikel.length) ? 'https://www.amazon.de/s?k='+encodeURIComponent(u.suche).replace(/%20/g, '+') : undefined; }
  function einkauf(p, tour){
    materialListen(p, tour);
    return tour.utensilien.map(function(u, i){
      var m=String(u.menge), n=/je Kind \+ ?(\d+)/.test(m) ? p.kinder+(+RegExp.$1) : /je Kind/.test(m) ? p.kinder : /^(\d+) je (\d+) Kinder$/.test(m) ? (+RegExp.$1)*Math.ceil(p.kinder/(+RegExp.$2)) : +m||1;   // „1 je 15 Kinder“: ab 16 Kindern zwei (UNICORN-120)
      var a=artikelWahl(u)||{}, preis=a.asin ? (a.preis!==undefined ? a.preis : null) : undefined;
      var nurSuche=sucheLink(u), link=pLink(a.link || (a.asin ? 'https://www.amazon.de/dp/'+a.asin : nurSuche));
      var id=u.id||'u'+i, packungen=a.asin ? Math.max(1, Math.ceil(n/(a.packung||n))) : 0;
      var ro=rolle(p, tour, u.id||'u'+i), wie=(p.einkaufWie||{})[u.id||'u'+i]||'';
      return {id:id, noetig:ro.noetig, notfalls:ro.notfalls, wie:wie, name:a.name||u.name, menge:n, jeKind:/je Kind/.test(m), wann:u.wann, link:link, suche:!!nurSuche, asin:a.asin, packung:a.packung, packungen:packungen,
        preis:preis, summe:preis!=null ? preis*packungen : null, zuHause:!!u.zuHause, hinweis:u.hinweis, fertig:!!(p.einkauf||{})[id],
        lieferbar:!!a.asin && preis!=null, gewaehlt:!(p.einkaufAus||{})[id],
        schaetz:!a.asin && !u.zuHause && typeof u.preis==='number' ? u.preis : null};   // geschätzter Preis, solange der Artikel noch keinen Link hat (UNICORN-276)
    });
  }
  // „Die Mengen passen schon“ stimmt nur, wenn bei jedem Artikel „je Kind“ die Packungsgröße bekannt ist (UNICORN-341)
  function mengenSatz(p, ek){
    return ek.some(function(x){ return x.jeKind && !x.zuHause && !x.packung; }) ? 'Bei den Sachen für jedes Kind schaut bitte, ob eine Packung für '+p.kinder+' Kinder reicht.' : 'Die Mengen passen schon zu '+p.kinder+' Kindern.';
  }
  // Was die Eltern selbst suchen: kein fester Artikel, nur ein geschätzter Preis. Kommt nicht in den Warenkorb (UNICORN-342)
  function selbstSuchen(l){ var o=l.filter(function(x){ return !x.fertig && x.schaetz!=null; }); return {artikel:o, summe:o.reduce(function(s, x){ return s+x.schaetz; }, 0)}; }
  // Summe der noch offenen Artikel mit bekanntem Preis
  function imKorb(x){ return !x.fertig && x.lieferbar && x.gewaehlt!==false; }   // offen, lieferbar und ausgewählt
  function einkaufSumme(l){ return l.filter(imKorb).reduce(function(s, x){ return s+x.summe; }, 0); }
  // Was alles kosten würde (offen, lieferbar), ganz oder nur das Nötige
  function wegeSummen(l){ var o=l.filter(function(x){ return !x.fertig && x.lieferbar; }); function s(a){ return a.reduce(function(t, x){ return t+x.summe; }, 0); }
    return {alles:s(o), noetig:s(o.filter(function(x){ return x.noetig; })), nAlles:o.length, nNoetig:o.filter(function(x){ return x.noetig; }).length}; }
  // Was auf die Eltern zukommt (UNICORN-72): Material, Vorbereitung, Partytag. Alles aus tour.json und dem Plan gerechnet, nichts fest im Text.
  function aufwand(p, tour, pl){
    var ek=tour && tour.utensilien ? einkauf(p, tour) : [], kauf=ek.filter(function(x){ return x.lieferbar && x.summe!=null; });
    function sum(a){ return a.reduce(function(t, x){ return t+x.summe; }, 0); }
    var b=tour ? basteln(p, tour) : [], d=(tour && tour.dauer)||{}, v=d.meterProMinute||35, st=d.stationenMinuten!=null?d.stationenMinuten:35;
    var tourMin=pl && pl.strecke ? st+Math.round(pl.strecke/v) : (d.minuten||50), heimMin=pl && pl.heimweg ? Math.round(pl.heimweg/v) : 0;
    // Mitgebsel (UNICORN-72, Entscheidung B): was je Kind gekauft wird und die Kinder behalten
    var jeKind={}; ((tour && tour.utensilien) || []).forEach(function(u){ if(u.menge==='je Kind') jeKind[u.id]=1; });
    return {alles:sum(kauf), noetig:sum(kauf.filter(function(x){ return x.noetig; })), mitgebsel:sum(kauf.filter(function(x){ return jeKind[x.id]; })), bastelAlle:bastelMin(b), bastelNoetig:bastelMin(b, true),
      tourMin:tourMin, heimMin:heimMin, vorlaufMin:frueh(), ablaufenMin:ablaufen(p, pl, tour), versteckenMin:tour && aufbau(p, tour).frei && material(p, tour)!=='papier' ? 0 : ablaufen(p, pl, tour)};
    // Wie viele Minuten vor dem Tourstart es losgeht: dieselben Uhrzeiten wie im Plan (Partytag, erster Teilschritt), mit Luft. Die Arbeitszeit ist versteckenMin.
    function frueh(){
      if(tour && material(p, tour)==='papier') return zusatzZeiten(p, tour).auslegen && p.ort!=='drinnen' ? ablaufen(p, pl, tour) : zusatzZeiten(p, tour).auslegen;
      var bau=aufbau(p, tour); return bau.frei ? 0 : bau.selbst ? aufbauVorher(p, pl, tour)+15 : 60;
    }
  }
  // Minuten außerhalb der Schritte (UNICORN-419, Daten in tour.zeiten): packen je Material-Weg, plus je Kind eine Geschenktüte, wenn der Weg etwas
  // je Kind kauft; haus = Minuten der Dinge von zu Hause beim Selbermachen (material.selbst.dinge mit art „haus“); auslegen = auf Papier am Partytag.
  function zusatzZeiten(p, tour){
    var r={packen:0, packenJeKind:false, haus:0, hausDinge:[], auslegen:0};
    if(!tour || !tour.material) return r;
    var m=material(p, tour), Z=tour.zeiten||{}, pk=(Z.packen||{})[m||'kauf'], n=Math.max(1, +(p && p.kinder) || (tour.kinder && tour.kinder.standard) || 10);
    if(pk){ r.packenJeKind=!!pk.minJeKind && (tour.utensilien ? einkauf(p, tour) : []).some(function(x){ return x.jeKind && !x.zuHause; }); r.packen=(pk.min||0)+(r.packenJeKind ? pk.minJeKind*n : 0); if(r.packen) r.packen=Math.max(5, Math.round(r.packen/5)*5); }
    var sid=selbstIds(p, tour);
    if(selbstDa(tour)) selbstDinge(p, tour).forEach(function(d){ if(sid[d.id] && d.art==='haus' && d.minuten>0){ r.haus+=d.minuten; r.hausDinge.push(kurzName(d.x)+' ('+d.minuten+' Min.)'); } });
    if(m==='papier') r.auslegen=(Z.auslegen||{})[p && p.ort==='drinnen' ? 'drinnen' : 'draussen']||0;
    materialListen(p, tour);
    return r;
  }
  function kurzName(x){ return String(x||'').replace(/^\d+\s+/, '').replace(/:.*$/, '').replace(/\s*\(.*\)$/, '');
  }
  // Basteln und drucken (UNICORN-60): Aufwand je Aufgabe, was nötig ist und was ohne passiert
  function basteln(p, tour){
    materialListen(p, tour);
    var v=variante(p);
    return ((tour.vorbereitung||{}).basteln||[]).filter(function(x){ return !x.nur || x.nur.indexOf(v)>=0; }).map(function(x){
      return {x:String(x.x).split('{kinder}').join(p.kinder), min:x.min||0, noetig:!!x.noetig, ohne:x.ohne||'', braucht:x.braucht||'', wie:x.wie||'', selbst:x.selbst||''};
    });
  }
  function euro(b){ return b.toFixed(2).replace('.', ',')+' €'; }
  // Amazon-Formular „In den Einkaufswagen“: alle offenen, lieferbaren Artikel in einem Schritt
  function warenkorbLink(l, tag){
    if(tag===undefined){ var pa=partner(); tag=pa ? pa.tag : ''; }
    var w=l.filter(imKorb);
    if(!w.length) return null;
    return 'https://www.amazon.de/gp/aws/cart/add.html?'+w.map(function(x, i){ return 'ASIN.'+(i+1)+'='+x.asin+'&Quantity.'+(i+1)+'='+x.packungen; }).join('&')+(tag?'&AssociateTag='+encodeURIComponent(tag):'');
  }

  // Kalender: jede Aufgabe als Termin (ganztägig, am Partytag mit Uhrzeit), dazu die Party selbst
  function ics(p, tour, pl){
    function z(n){ return ('0'+n).slice(-2); }
    function tagS(d){ return d.getFullYear()+z(d.getMonth()+1)+z(d.getDate()); }
    function zeitS(d){ return tagS(d)+'T'+z(d.getHours())+z(d.getMinutes())+'00'; }
    function esc(t){ return String(t||'').replace(/[\\,;]/g,function(c){ return '\\'+c; }).replace(/\n/g,'\\n'); }
    var basis=location.href.replace(/[^/]*$/,'').replace(/[?#].*$/,'');
    var ev=[];
    function termin(id, titel, text, d, mitZeit, dauerMin){
      var e=['BEGIN:VEVENT','UID:'+p.thema+'-'+id+'-'+tagS(datum(p))+'@zauberspiegel','DTSTAMP:'+zeitS(new Date())];
      if(mitZeit){ var bis=new Date(d.getTime()+(dauerMin||30)*60000); e.push('DTSTART:'+zeitS(d),'DTEND:'+zeitS(bis)); }
      else { var n=new Date(d); n.setDate(n.getDate()+1); e.push('DTSTART;VALUE=DATE:'+tagS(d),'DTEND;VALUE=DATE:'+tagS(n)); }
      e.push('SUMMARY:'+esc(titel),'DESCRIPTION:'+esc(text),'END:VEVENT'); ev.push(e.join('\r\n'));
    }
    var name=p.kind && p.kind.name ? genitiv(p.kind.name) : 'Unsere';
    termin('party', name+' '+partyWort(tour)+' ('+tour.titel+')', 'Spiel öffnen: '+basis+'spiel.html?thema='+p.thema, datum(p), true, (tour.dauer.minuten||50)+30);
    aufgaben(p, tour, pl).forEach(function(a){
      if(a.tag===0){                                                      // Partytag: einzelne Termine mit Uhrzeit, ohne den Start (das ist die Party selbst)
        a.teile.forEach(function(x){ if(x.minuten!=null && x.minuten<0) termin(x.id, tour.titel+': '+x.titel, x.text||'', new Date(datum(p).getTime()+x.minuten*60000), true, 20); });
        return;
      }
      if(a.id==='karten' && a.fertig) return;                             // schon angesehen: kein Termin (UNICORN-478)
      termin(a.id, tour.titel+': '+a.titel, (a.text||'')+(a.link&&a.link.charAt(0)!=='#'?'\n'+basis+a.link:''), new Date(a.datum), false, 20);
    });
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Schatzweg//Party//DE','CALSCALE:GREGORIAN'].concat(ev,['END:VCALENDAR']).join('\r\n')+'\r\n';
  }


  // ---------- Links zum Teilen ----------
  // Mit Server (konto.js eingerichtet): Link mit Schlüssel je Rolle, null solange die Party nicht gespeichert ist.
  // Ohne Server: die Daten stecken im Link.
  function schluessel(p, rolle){ if(!(root.Konto && root.Konto.aktiv())) return undefined; var a=lesen(p.thema), sv=(a && a.server) || p.server; return (sv && sv.k && sv.k[rolle]) || null; }
  function code(o){ var b=new TextEncoder().encode(JSON.stringify(o)), s=''; for(var i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function decode(c){ var b=c.replace(/-/g,'+').replace(/_/g,'/'); while(b.length%4) b+='='; var bin=atob(b), a=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i); return JSON.parse(new TextDecoder().decode(a)); }
  function basisUrl(){ return location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''); }
  function partyKern(p){ return {thema:p.thema, kind:p.kind, datum:p.datum, start:p.start, tourStart:p.tourStart, kinder:p.kinder, helfer:p.helfer, vorausgeher:p.vorausgeher, ort:p.ort, planB:p.planB, ausdrucke:p.ausdrucke, erz:p.erz, erzSelbst:p.erzSelbst, treffpunkt:p.treffpunkt, abholen:p.abholen, gaesteHinweis:p.gaesteHinweis, material:p.material, materialJe:p.materialJe, stufe:p.stufe}; }
  // Hinweis für Gast-Eltern (Mitbringen, bitte beachten); ohne eigenen Text draußen ein Vorschlag
  function gaesteHinweis(p){ if(typeof p.gaesteHinweis==='string') return p.gaesteHinweis.trim(); return p.ort==='drinnen' ? '' : p.planB ? 'Feste Schuhe und Kleidung für draußen. Bei Regen feiern wir drinnen.' : 'Feste Schuhe und Kleidung für draußen, bei Regen Regenjacke und Matschhose.'; }   // mit Plan B (UNICORN-95)
  function planKern(pl, p){ pl=pl||{}; return {format:1, thema:p.thema, stand:pl.stand, variante:pl.variante||variante(p), kinder:pl.kinder||p.kinder, erz:p.erz||pl.erz, erzSelbst:p.erzSelbst, erzStand:pl.erzStand, adresse:pl.adresse,
      stationen:(pl.stationen||[]).map(function(s){ return {lat:s.lat, lng:s.lng, name:s.name, an:s.an, zu:s.zu}; }), party:partyKern(p)}; }
  function spielLink(p, pl){ var k=schluessel(p,'spiel'); if(k!==undefined) return k ? basisUrl()+'spiel.html?thema='+p.thema+'&k='+k : null; return basisUrl()+'spiel.html?thema='+p.thema+'&plan='+code(planKern(pl,p)); }
  function vorausgeherLink(p, pl){ var k=schluessel(p,'vorausgeher'); if(k!==undefined) return k ? basisUrl()+'vorausgeher.html?thema='+p.thema+'&k='+k : null; return basisUrl()+'vorausgeher.html?thema='+p.thema+'&plan='+code(planKern(pl,p)); }
  // Antwortfrist (UNICORN-96): 7 Tage vor der Party; ist sie vorbei, nennen Link, Ausdruck und Text keine Frist
  function antwortBis(p, jetzt){ var d=datum(p); d.setDate(d.getDate()-7); d.setHours(23,59,59,0); return d>=(jetzt||new Date()) ? d : null; }
  // Kreidespur (UNICORN-110): Länge von der Haustür bis Station 2 und Zeit zum Malen (etwa 6 m pro Minute)
  function kreide(pl){
    var st=pl && pl.stationen; if(!st || st.length<2) return null;
    var m=st[1].nachMeter;
    if(m==null && st[0] && typeof st[0].lat==='number'){ var k=Math.cos(st[0].lat*Math.PI/180), dx=(st[1].lng-st[0].lng)*k, dy=st[1].lat-st[0].lat; m=Math.sqrt(dx*dx+dy*dy)*111320*1.3; }
    if(m==null) return null;
    m=Math.round(m/10)*10; var lang=m>150, malen=lang?100:m;
    return {meter:m, minuten:Math.max(10, Math.round(malen/6/5)*5), lang:lang};
  }
  // Partytag je Abenteuer (UNICORN-246): `partytag: {kreidespur, start}` im Thema. `kreidespur: false` = keine Spur von der Haustür
  // (Piraten, Dino, Drache: Die Kreide gehört dort zu Station 2 und steht in der Packliste), sonst das Motiv der Spur als Text.
  // `start` ist der Satz zum Tourstart. Ohne Angabe wie beim Einhorn: Hufe und Pfoten, Tattoos verteilen.
  function partytag(tour){ return (tour && tour.partytag) || {}; }
  function kreidespur(tour){ var k=partytag(tour).kreidespur; return k===false ? '' : (typeof k==='string' && k ? k : 'Hufe, dann kleine Pfoten'); }
  function tagText(tour, schluessel, ohneDinge){   // ohneDinge: an der Haustür gibt es nichts zu verteilen (UNICORN-314)
    var s=partytag(tour)[schluessel];
    if(typeof s==='string' && s) return s;
    if(ohneDinge && schluessel==='start') return 'Alle da? Dann '+geraet(tour, 'den')+' aufwecken.';
    return {start:'Tattoos verteilen, dann '+geraet(tour, 'den')+' aufwecken.'}[schluessel] || '';
  }
  function kreideText(pl, tour){
    var k=kreide(pl), motiv=kreidespur(tour) || 'Hufe, dann kleine Pfoten'; if(!k) return 'Von der Haustür bis Station 2: '+motiv+'.';
    return k.lang ? 'Bis Station 2 sind es ca. '+k.meter+' m. Mal nur die letzten 100 m davor, das dauert etwa '+k.minuten+' Minuten. Bis dahin führt '+geraet(tour, 'der')+'.'
                  : 'Von der Haustür bis Station 2, ca. '+k.meter+' m, etwa '+k.minuten+' Minuten: '+motiv+'.';
  }
  // Was am Partytag aufzubauen ist (UNICORN-314): folgt dem Material-Weg. Ohne Wahl wie bisher. „Alles kaufen“ wie ohne Wahl,
  // nur nennt „text“ allein die Stationen, die laut Packliste aufgebaut werden (UNICORN-321).
  // „Ganz digital“ (auch „Gemischt“, alles digital): nichts aufbauen, kein Vorausgeher. „Gemischt“: nur die gekauften Stationen,
  // die laut Packliste der Vorausgeher übernimmt (das Seil an der Straße trägt die Gruppe selbst).
  function aufbau(p, tour){
    var m=tour ? material(p, tour) : '', weg=m==='digital' || m==='gemischt' || m==='papier', ks=weg ? materialKaufStationen(mitWahl(p, m, materialJeVoll(p, tour)), tour) : null, vor=null, alle=null;
    var L=tour && m ? ((tour.material.kauf||{}).liste)||{} : {}, e=L[variante(p)]||L.a, n=function(x){ return x.s; };
    if((m==='kauf' || m==='selbst') && e) vor=(e.stationen||[]).filter(function(x){ return x.s>1 && x.wer==='Vorausgeher'; }).map(n);
    if(weg){
      var da=function(x){ return ks[x.s-1]; };
      alle=e ? (e.stationen||[]).filter(da).map(n) : ks.map(function(x, i){ return x?i+1:0; }).filter(Boolean);
      vor=e ? (e.stationen||[]).filter(function(x){ return da(x) && x.s>1 && x.wer==='Vorausgeher'; }).map(n) : alle.filter(function(s){ return s>1; });
    }
    var bauen=!weg || vor.length>0, vg=!!(p && p.vorausgeher);
    return {frei:weg && !ks.some(Boolean), teils:weg, noetig:bauen, vorausgeher:bauen && vg, selbst:bauen && !vg && !!p && p.ort!=='drinnen',
      text:!vor ? 'die Stationen 2 bis 7' : vor.length ? stationenText(vor).replace(/^die Station /, 'Station ') : '', alle:weg && alle.length ? stationenText(alle).replace(/^die Station /, 'Station ') : '',
      kisteBleibt:!m || !e || /Schatzkiste[^"]*bleibt/.test(JSON.stringify(e.stationen||[])),   // Piraten verstecken sie schon beim Aufbau
      schatz:!weg || !!ks[ks.length-1], gekauft:function(s){ return !weg || !!ks[s-1]; }};
  }
  function urkundeWo(tour){ var g=((((tour||{}).material||{}).digital||{}).gaben||[]).filter(function(x){ return x.i==='ende'; })[0]; return (g && g.was) || 'Urkunde'; }   // „Urkunde im Spiegel“
  // Gedruckte Urkunden zu Hause (UNICORN-544): Der Plan verspricht sie, wenn die letzte Station mit echten Dingen läuft. Sonst kommt die Urkunde auf dem Tablet,
  // und „Auf Papier“ liegt sie bei den Blättern. Plan (aufgaben) und Packliste (vorbereitungsListe) fragen beide hier, damit sie nie auseinanderlaufen.
  function urkundenGedruckt(p, tour){ return material(p, tour)!=='papier' && aufbau(p, tour).schatz; }
  // Nur ein Erwachsener bei der Gruppe, solange der Vorausgeher unterwegs ist (UNICORN-89)
  function einerBeiGruppe(p, tour){ return !!(p && p.ort!=='drinnen' && aufbau(p, tour).vorausgeher && (p.helfer||2)<=2); }
  function vorOrt(p, st, basis, tour){ return st && st.vorOrtEiner && einerBeiGruppe(p, tour) && (!basis || st.vorOrt===basis.vorOrt) ? st.vorOrtEiner : (st && st.vorOrt); }
  function treffpunkt(p, pl){ return p.treffpunkt || (p.ort==='drinnen' || !pl || !pl.adresse || pl.adresse==='Mein Standort' ? 'bei uns zu Hause' : pl.adresse); }
  function einladungsDaten(p, pl){
    var bis=datum(p); bis.setDate(bis.getDate()-7);
    var treff=treffpunkt(p, pl);
    var e={t:p.thema, n:p.kind&&p.kind.name, a:p.kind&&p.kind.alter, d:p.datum, s:p.start, w:treff, b:abholen(p, pl), o:p.ort, r:bis.toISOString().slice(0,10), tel:p.telefon||'', h:gaesteHinweis(p)};
    if(p.material==='papier') e.m='papier';   // nur dann: Die Seite der Gäste verspricht kein Gerät (UNICORN-568). Ältere Links ohne das Feld bleiben gültig.
    return e;
  }
  // Welcher Satz der Einladung gilt: auf Papier der ohne Gerät
  function einladungSatz(tour, art, papier){ return themaText(tour, art+(papier ? 'Papier' : '')); }
  function einladungsLink(p, pl){ var k=schluessel(p,'gast'); if(k!==undefined) return k ? basisUrl()+'einladung.html?k='+k : null; return basisUrl()+'einladung.html?e='+code(einladungsDaten(p, pl)); }
  // Nach der Party: Danke-Seite für die Gast-Eltern (Urkunde, Rückmeldung), gleicher Schlüssel wie die Einladung
  function dankeLink(p, pl){ var l=einladungsLink(p, pl); return l ? l.replace('/einladung.html?', '/danke.html?') : null; }
  // geteilten Plan (aus einem Link) auf diesem Gerät ablegen; Haken des Geräts bleiben
  // ---------- Party aus einem Link (Tablet, Vorausgeher) übernehmen (PBIM-24) ----------
  // Ein Link kann zur eigenen Party gehören (Schlüssel steckt in server.k) oder zu der von jemand anderem.
  // Fremde Partys bekommen fremd:true und nie die server-Angaben der eigenen Party, sonst würde das Speichern
  // die fremden Daten in die eigene Party auf dem Server schreiben. Die eigene Party wird vorher beiseitegelegt.
  function eigenerSchluessel(p, k){ var s=p && p.server && p.server.k; return !!(s && k && Object.keys(s).some(function(r){ return s[r]===k; })); }
  function ausLinkUebernehmen(thema, c, k){
    var o=typeof c==='string' ? decode(c) : JSON.parse(JSON.stringify(c||null)); if(!o || o.thema!==thema) return null;
    var alt=lesen(thema), eigen=eigenerSchluessel(alt, k), vorher=lies('sj.link.'+thema);
    var gleich=eigen || !!(alt && alt.fremd && (!k || (vorher && vorher.k===k)));     // dieselbe Party wie bisher: Haken behalten
    if(alt && !alt.fremd && !eigen) schreib('sj.eigen.'+thema, {party:alt, plan:plan(thema)});   // eigene Party sichern, nicht überschreiben
    if(o.party){
      o.party.erledigt=(gleich&&alt.erledigt)||{}; o.party.einkauf=(gleich&&alt.einkauf)||{}; o.party.aufgebaut=(gleich&&alt.aufgebaut)||{};
      delete o.party.server; delete o.party.fremd;
      if(eigen) o.party.server=alt.server; else o.party.fremd=true;
      if(gleich&&alt.telefon&&!o.party.telefon) o.party.telefon=alt.telefon;
      schreib('sj.party.'+thema, o.party);
    }
    delete o.party; schreib('sj.plan.'+thema, o); return o;
  }
  function fremd(thema){ var p=lesen(thema); return !!(p && p.fremd); }
  function eigeneGesichert(thema){ var e=lies('sj.eigen.'+thema); return !!(e && e.party && e.party.thema===thema); }
  // Zur eigenen Party zurück: gesicherte Fassung zurücklegen. false = keine da, dann holt konto.js sie vom Server.
  function eigeneZurueck(thema){
    var e=lies('sj.eigen.'+thema);
    ['sj.party.','sj.plan.','sj.link.','sj.eigen.','sj.konto.stand.','sj.gaeste.'].forEach(function(k){ try{ localStorage.removeItem(k+thema); }catch(x){} });
    if(!e || !e.party || e.party.thema!==thema) return false;
    schreib('sj.party.'+thema, e.party); if(e.plan) schreib('sj.plan.'+thema, e.plan);
    return true;
  }
  // Reparatur für Geräte, auf denen eine fremde Party schon mit den eigenen server-Angaben vermischt wurde
  // (alter Stand von ausLinkUebernehmen): Link-Schlüssel gehört nicht zur Party → server entfernen, als fremd markieren.
  // Die eigene Party liegt unverändert auf dem Server und kommt über „Meine Party öffnen“ zurück.
  function reparieren(){
    try{
      var keys=[]; for(var i=0;i<localStorage.length;i++) keys.push(localStorage.key(i));
      keys.forEach(function(key){
        var m=/^sj\.party\.([a-z0-9-]+)$/.exec(key||''); if(!m) return;
        var th=m[1], p=lies(key), l=lies('sj.link.'+th);
        if(p && p.server && !p.fremd && l && l.k && !eigenerSchluessel(p, l.k)){
          delete p.server; p.fremd=true; schreib(key, p);
          localStorage.removeItem('sj.konto.stand.'+th); localStorage.removeItem('sj.gaeste.'+th);
        }
      });
    }catch(e){}
  }
  reparieren();

  // Vorbereitung nach Station (UNICORN-67): eine Liste je Spielart, jedes Ding zeigt auf noetig/extras (Notlösung, Einkauf).
  // Haken-Schlüssel: Spielart (Extra „Hinweise am Weg“ teilt die Haken mit Draußen) + Text, wie bisher.
  // Packliste in der Party (UNICORN-109): dieselben Haken wie im Spiel (localStorage „<speicher>.liste“, gleiches Gerät)
  function packHaken(tour){ try{ return JSON.parse(root.localStorage.getItem(((tour&&tour.speicher)||'sj.einhorn')+'.liste')||'{}')||{}; }catch(e){ return {}; } }
  function packSetzen(tour, key, an){ var h=packHaken(tour); h[key]=!!an; try{ root.localStorage.setItem(((tour&&tour.speicher)||'sj.einhorn')+'.liste', JSON.stringify(h)); }catch(e){} }
  function packStand(p, tour){ materialListen(p, tour); var l=vorbereitungsListe(tour, variante(p), p.kinder), h=packHaken(tour); var n=l.schluessel.filter(function(k){ return h[k]; }).length; return {liste:l, haken:h, gepackt:n, noetig:l.schluessel.length}; }
  // Was sowieso jeder dabeihat oder im Haus findet, ist keine Aufgabe zum Abhaken (UNICORN-478, Felix): keine Schere, keine Stifte, keine Becher.
  // Die Daten in tour.json bleiben, gezeigt wird es in keiner Liste.
  var NEBENBEI=/^(Wasser(, | und )Becher(, Decke)?|Decke|Picknickdecke, feuchte Tücher|Schere( und \S+)?|Buntstifte|Nichts aufbauen\b.*)$/;
  // „Wer mag: ein Schatz von zu Hause“ sagt selbst, dass es freiwillig ist (UNICORN-552)
  var WER_MAG=/^Wer mag\b/;
  // Urkunden in der Packliste (UNICORN-544): in jedem Thema von hier, nicht aus den Daten. „Extra“, weil die Tour auch ohne Drucker geht: Sie zählen nicht bei
  // „n von m nötigen gepackt“, die Zahl bleibt überall gleich und eine schon gepackte Party bleibt gepackt. Ohne Anzahl im Text, sonst ginge der Haken mit der Kinderzahl verloren.
  var URKUNDEN={x:'Urkunden, für jedes Kind eine', extra:true, notfalls:'Nach der Party kommen sie mit dem Danke-Link.', druck:'urkunden'};
  // Merkt an der Tour, ob der Plan dieser Party sie verspricht (nicht aufzählbar, wandert in keinen Speicher). Ohne angelegte Party gibt es keinen Plan.
  function urkundenMerken(p, tour){
    if(!tour || !p || p.stellvertreter) return;
    Object.defineProperty(tour, '__urkunden', {value:!!p.datum && urkundenGedruckt(p, tour), enumerable:false, configurable:true, writable:true});
  }
  function vorbereitungsListe(tour, v, kinder){
    var vb=(tour&&tour.vorbereitung)||{}, l=(vb.liste||{})[v]||(vb.liste||{}).a; if(!l) return {gruppen:[], noetig:0, extras:0, schluessel:[]};
    var hv=v==='b'?'a':v, n={}, e={};
    function f(t){ return String(t||'').replace(/\{kinder\}/g, kinder!=null ? kinder : '{kinder}'); }
    (vb.noetig||[]).forEach(function(x){ n[f(x.x)]=x; n[x.x]=x; }); (vb.extras||[]).forEach(function(x){ e[f(x.x)]=x; e[x.x]=x; });
    // Extras der Grundfassung (UNICORN-552): Ein Material-Weg leert vb.extras, und seine Listen nennen bei „Mitnehmen“ kein „ding“.
    // Vorher zählten darum Powerbank und Snack in jeder Party mit Material-Weg als nötig. Gefragt wird hier nur, ob etwas freiwillig ist.
    var eg={}; ((tour.__grund && tour.__grund.vorbereitung && tour.__grund.vorbereitung.extras)||[]).forEach(function(x){ eg[f(x.x)]=x; eg[x.x]=x; });
    // „ding“ kann fehlen (Listen der Material-Wege bei „Mitnehmen“), dann zählt der Name der Zeile. Steht „ding“ da und ist nötig, bleibt die Zeile nötig.
    function frei(i){
      if(WER_MAG.test(i.x)) return true;
      var d=i.ding && i.ding!=='undefined' ? i.ding : '';
      if(d && (n[d] || n[f(d)])) return false;
      return [d, i.x].some(function(w){ return !!w && !n[w] && !n[f(w)] && !!(eg[w] || eg[f(w)]); });
    }
    var r={gruppen:[], noetig:0, extras:0, schluessel:[]};
    function dinge(d){ return (d||[]).filter(function(i){ return !NEBENBEI.test(i.x); }).map(function(i){
      // haken: früherer Text der Zeile. Der Text ist der Schlüssel des Hakens; wechselt ein Wort, bleibt der Schlüssel so der alte (UNICORN-561).
      var ding=i.ding, extra=!!i.extra || !n[ding] && !!e[ding] || frei(i), q=n[ding]||e[ding]||{}, x=f(i.x), hk=hv+'|'+(i.haken ? f(i.haken) : x);
      if(extra) r.extras++; else { r.noetig++; r.schluessel.push(hk); }
      return {x:x, notfalls:i.notfalls||(extra?'':q.notfalls||''), extra:extra, key:hk, druck:i.druck||'', wo:f(i.wo||'')};   // wo: wohin das Ding kommt (UNICORN-561). Eigenes Feld, weil „x“ der Schlüssel des Hakens ist.
    }); }
    if(l.vorher&&l.vorher.length) r.gruppen.push({art:'vorher', titel:'Vorher', items:dinge(l.vorher)});
    (l.stationen||[]).forEach(function(g){ r.gruppen.push({art:'station', s:g.s, ort:g.ort, wer:g.wer, items:dinge(g.d)}); });
    if(l.mit&&l.mit.length) r.gruppen.push({art:'mit', titel:'Mitnehmen', items:dinge(l.mit)});
    if(tour.__urkunden) r.gruppen.push({art:'zuhause', titel:'Zu Hause bereitlegen', items:dinge([URKUNDEN])});
    return r;
  }
  // Besorgen (UNICORN-69): dasselbe Material wie in der Party (Artikel, Packungen, Preise, „erledigt“),
  // dazu je Artikel „wofür“ und die nötigen Dinge ohne Einkauf. Eine Quelle für Party und Spiel.
  function wofuerVon(tour, v, id){
    var vb=tour.vorbereitung||{}, w='';
    function passt(x){ return !x.nur || x.nur.indexOf(v)>=0; }
    (vb.noetig||[]).forEach(function(x){ if(!w && passt(x) && (x.u||[]).indexOf(id)>=0) w=x.wofuer||''; });
    (vb.extras||[]).forEach(function(x){ if(!w && (x.u||[]).indexOf(id)>=0) w=x.wofuer||''; });
    return w;
  }
  // Material nach Ablauf sortiert und nach Stationen gruppiert (UNICORN-124)
  function einkaufOrt(tour, v, x){
    var w=wofuerVon(tour, v, x.id)||'', m=/^Station (\d+):\s*/.exec(w), n=m ? +m[1] : 0, wann=String(x.wann||'');
    if(m) return {ord:n, titel:'Station '+n, text:w.slice(m[0].length)};
    if(/bis Station (\d+)/.test(w)) return {ord:+RegExp.$1-0.5, titel:'Weg zu Station '+RegExp.$1, text:w};
    if(/^Station (\d+)/.test(wann)) return {ord:+RegExp.$1, titel:'Station '+RegExp.$1, text:w};
    if(/^Stationen/.test(wann)) return {ord:0.5, titel:'Ganze Tour', text:w};
    if(/^Ankommen/.test(wann)) return {ord:0, titel:'Ankommen', text:w};
    if(/^Schatz/.test(wann)) return {ord:99, titel:'Schatz', text:w};
    return {ord:50, titel:wann||'Sonstiges', text:w};
  }
  function einkaufGruppen(l, tour, v){
    var g={}, o=[];
    l.forEach(function(x, i){ var a=einkaufOrt(tour, v, x); if(!g[a.titel]){ g[a.titel]={titel:a.titel, ord:a.ord, i:i, items:[]}; o.push(g[a.titel]); } g[a.titel].items.push({x:x, text:a.text}); });
    return o.sort(function(a, b){ return a.ord-b.ord || a.i-b.i; });
  }
  function preisText(x){                         // gleiche Preiszeile in Party und Spiel
    if(x.zuHause) return 'Hat man meist zu Hause';
    if(!x.asin) return '';
    if(x.preis==null || x.summe==null) return x.preis==null ? 'Gerade nicht lieferbar' : '';
    return (x.packungen>1?x.packungen+' Packungen':'1 Packung')+(x.packung>1?' à '+x.packung+' Stück':'')+' · '+euro(x.summe);
  }
  function besorgen(p, tour){
    materialListen(p, tour);
    var v=variante(p), vb=tour.vorbereitung||{}, ek=einkauf(p, tour);
    ek.forEach(function(x){ x.wofuer=wofuerVon(tour, v, x.id); });
    function f(t){ return String(t||'').split('{kinder}').join(p.kinder); }
    var ohne=(vb.noetig||[]).filter(function(x){ return (!x.nur || x.nur.indexOf(v)>=0) && !(x.u||[]).length; })
      .filter(function(x){ return !NEBENBEI.test(x.x); }).map(function(x){ return {x:f(x.x), wofuer:f(x.wofuer), notfalls:f(x.notfalls), key:(v==='b'?'a':v)+'|b|'+f(x.haken||x.x)}; });
    return {noetig:ek.filter(function(x){ return x.noetig; }), extras:ek.filter(function(x){ return !x.noetig; }), ohne:ohne, summen:wegeSummen(ek)};
  }
  // Von zu Hause (UNICORN-92): was niemand kauft, aber da sein muss. Haken wie „Besorgen“ im Spiel (gleiche Liste, gleiche Schlüssel).
  function vonZuHause(p, tour){
    materialListen(p, tour);
    var v=variante(p), hv=v==='b'?'a':v, vb=tour.vorbereitung||{}, h=packHaken(tour);
    function f(t){ return String(t||'').split('{kinder}').join(p.kinder); }
    function passt(x){ return x.haus && !NEBENBEI.test(x.x) && (!x.nur || x.nur.indexOf(v)>=0); }
    return (vb.noetig||[]).filter(passt).map(function(x){ return {x:f(x.x), wofuer:f(x.wofuer), extra:false, key:hv+'|b|'+f(x.haken||x.x)}; })
      .concat((vb.extras||[]).filter(passt).map(function(x){ return {x:f(x.x), wofuer:f(x.wofuer), extra:true, key:hv+'|b|'+f(x.haken||x.x)}; }))
      .map(function(x){ x.da=!!h[x.key]; return x; });
  }
  // „Jonas’“, „Max’“, „Emmas“ (UNICORN-117): überall dieselbe Regel
  // Material-Variante (UNICORN-272): zweite Achse neben der Spielart. „digital“, „kauf“ oder „gemischt“ (je Station).
  // Greift nur, wenn das Thema sie einschaltet (tour.material.an). Ohne Angabe gilt die Fassung wie bisher.
  // Vorschau (UNICORN-270): Mit „?vorschau=material“ in der Adresse gelten die Material-Wege auf diesem Gerät auch dort, wo der Schalter noch aus ist
  // (Einhorn: anhören und durchklicken vor dem Freischalten). „?vorschau=aus“ beendet sie. Bleibt auf dem Gerät, geht nie ins Netz und nicht in die Party.
  var VORSCHAU='sj.vorschau.material';
  (function(){ try{ var q=/[?&]vorschau=(material|aus)(&|#|$)/.exec(String((root.location||{}).search||'')); if(!q) return;
    if(q[1]==='material') localStorage.setItem(VORSCHAU,'1'); else localStorage.removeItem(VORSCHAU); }catch(e){} })();
  function materialVorschau(){ try{ return localStorage.getItem(VORSCHAU)==='1'; }catch(e){ return false; } }
  function materialAn(tour){ var m=tour && tour.material; return !!(m && (m.an===true || (m.an!==false && m.digital && m.kauf && m.gemischt && materialVorschau()))); }
  function material(p, tour){ if(!p || !materialAn(tour)) return ''; var m=p.material==='gekauft' ? 'kauf' : p.material; if(m==='selbst') return selbstDa(tour) ? m : 'kauf'; return m==='digital' || m==='kauf' || m==='gemischt' || m==='papier' ? m : ''; }
  // „Alles selbst machen“ (UNICORN-368, UNICORN-359, HPM-2 F1, F2): wählbar, sobald das Thema material.selbst.dinge hat.
  // Im Spiel ist es die Fassung „kauf“ (material.selbst.fassung): gleiche Texte, Aufgaben und Sprecher. Anders sind nur die Listen.
  function selbstDa(tour){ var s=tour && tour.material && tour.material.selbst; return !!(s && s.dinge && s.dinge.length); }
  function spielWeg(tour, w){ return w==='selbst' ? ((((tour||{}).material||{}).selbst||{}).fassung||'kauf') : w; }
  // Weg fürs Spiel: „selbst“ läuft wie „kauf“ (spiel.html, tour-laden.js)
  function spielMaterial(p, tour){ return spielWeg(tour, material(p, tour)); }
  // Stationen, an denen ein Ding zum Selbermachen steht (1-basiert)
  function selbstStationen(tour){ var r={}; if(selbstDa(tour)) tour.material.selbst.dinge.forEach(function(d){ (d.s||[]).forEach(function(n){ r[n]=1; }); }); return r; }
  // „Auf Papier“ (UNICORN-349, HPM-2 F1): ohne Tablet, für jedes Thema mit „papier“ im Katalog (app/themen/index.json).
  // Wer eine Tour lädt und den Katalog kennt, meldet das mit papierMerken(tour, eintrag). Eine gespeicherte Wahl „papier“ gilt immer.
  function papierMerken(tour, eintrag){ if(tour && typeof tour==='object') try{ Object.defineProperty(tour, '__papier', {value:!!(eintrag && eintrag.papier), enumerable:false, configurable:true, writable:true}); }catch(e){} return tour; }
  function papierDa(tour){ return !!(tour && tour.__papier); }
  // Vorauswahl einer neuen Party (Felix, 28.12., UNICORN-506): „Mit Tablet“, und zwar „Gemischt“, denn „Ganze Party planen“ verspricht die sprechende Figur.
  // Ohne Tablet ist der Schnellstart da. ohneTablet: der Weg „Auf Papier“, wo es ihn gibt (Schnellstart und Blätter zum Ausdrucken).
  function materialVorwahl(tour, ohneTablet){ return !materialAn(tour) ? '' : ohneTablet && papierDa(tour) ? 'papier' : 'gemischt'; }
  function materialStation(p, tour, i){ var m=material(p, tour); if(m!=='gemischt') return spielWeg(tour, m); var w=(p.materialJe||{})[i]; return w==='digital' ? 'digital' : (w==='echt' || w==='kauf' || w==='selbst') ? 'kauf' : ''; }
  // Weg je Station für die Listen: „kauf“, „selbst“ oder „digital“ (bei „Gemischt“ die Wahl je Station, wie materialJeVoll)
  function stationWeg(p, tour, i){ var m=material(p, tour); if(m!=='gemischt') return m; return materialJeVoll(p, tour)[i]; }
  // Was an Station i von der Grundfassung abweicht. Reihenfolge: Spielart (varianten.x.st), dann Block der Variante, darin die Spielart.
  // nurBlock: ohne die Spielart (für gesprochene Sätze, die die Spielart nie überschreibt).
  function abweichung(p, tour, i, ort, nurBlock){
    var s=(tour.stationen||[])[i]||{}, v=(tour.varianten||{})[ort], o=(!nurBlock && v && v.st && v.st[i]) || null, m=materialStation(p, tour, i), b=m && s[m];
    if(!b) return o||{};
    var r={}, k; for(k in o||{}) r[k]=o[k];
    for(k in b) if(!/^[abc]$/.test(k)) r[k]=b[k];
    var bo=b[ort] || (ort==='b' ? b.a : null); for(k in bo||{}) r[k]=bo[k];
    return r;
  }
  // Stufe „Einfach“ oder „Knifflig“ (UNICORN-420, HPM-20 Regel L2): nur in Abenteuern mit einem Block „knifflig“ an mindestens einer Station.
  // Gewählt in „So spielt ihr“ (p.stufe). Ohne Wahl ein Vorschlag aus „Wird“: bis 6 Jahre „Einfach“, ab 7 „Knifflig“. Ohne Alter „Einfach“.
  var STUFEN={einfach:'Einfach', knifflig:'Knifflig'};
  var STUFE_SATZ='Einfach: ohne Lesen, für 5 bis 6 Jahre. Knifflig: mit Rechnen, Lesen und Rätseln, für 7 bis 9 Jahre.';
  function stufeDa(tour){ return !!(tour && (tour.stationen||[]).some(function(s){ return s && s.knifflig; })); }
  function stufeVorschlag(p){ var a=parseInt(((p||{}).kind||{}).alter, 10); return a>=7 ? 'knifflig' : 'einfach'; }
  function stufe(p, tour){ if(!stufeDa(tour)) return 'einfach'; var s=p && p.stufe; return STUFEN[s] ? s : stufeVorschlag(p); }
  function stufeName(s){ return STUFEN[s]||''; }
  // Listen folgen der Stufe: Zeilen mit „stufe“ ({"x": "Rechenblatt", "stufe": "knifflig"}) stehen nur in dieser Stufe.
  // Gilt für Packliste (vorbereitung.gemeinsam, .variante), Material (noetig, extras), „Basteln und drucken“ (basteln) und druckvorlagen. Ohne solche Zeilen bleibt die Tour unberührt.
  function stufeZeilenDa(tour){ var g=tour.__stufeGrund || {vorbereitung:tour.vorbereitung, druckvorlagen:tour.druckvorlagen}; return /"stufe":/.test(JSON.stringify([g.vorbereitung, g.druckvorlagen])); }
  function stufeListen(p, tour){
    if(!stufeDa(tour) || !stufeZeilenDa(tour)) return tour;   // ohne Zeilen mit „stufe“ bleibt die Tour, wie sie ist
    var mitMat=!!(tour.material && tour.utensilien);   // dort setzt materialListen die Listen jedes Mal neu, sonst die eigene Kopie
    if(!tour.__stufeGrund) Object.defineProperty(tour, '__stufeGrund', {value:{vorbereitung:tour.vorbereitung, druckvorlagen:tour.druckvorlagen}, enumerable:false});
    var g=mitMat ? {vorbereitung:tour.vorbereitung, druckvorlagen:tour.__stufeGrund.druckvorlagen} : tour.__stufeGrund, st=stufe(p, tour);
    function passt(x){ return !(x && typeof x==='object' && x.stufe) || x.stufe===st; }
    function zeile(x, text){ if(!x || typeof x!=='object' || !x.stufe) return x; var c=kopie(x); delete c.stufe; var k=Object.keys(c); return text && k.length===1 && k[0]==='x' ? c.x : c; }   // in der Packliste wird {x} wieder zur Textzeile
    function liste(l, text){ return Array.isArray(l) ? l.filter(passt).map(function(x){ return zeile(x, text); }) : l; }
    function gruppen(l){ return Array.isArray(l) ? l.filter(passt).map(function(gr){ var c=kopie(gr); if(Array.isArray(gr.items)) c.items=liste(gr.items, true); return c; }) : l; }
    var vb=kopie(g.vorbereitung||{});
    vb.gemeinsam=gruppen(vb.gemeinsam);
    if(vb.variante){ var v={}; Object.keys(vb.variante).forEach(function(k){ v[k]=gruppen(vb.variante[k]); }); vb.variante=v; }
    ['noetig','extras','basteln'].forEach(function(k){ if(vb[k]) vb[k]=liste(vb[k]); });
    tour.vorbereitung=vb;
    if(g.druckvorlagen) tour.druckvorlagen=liste(g.druckvorlagen);
    return tour;
  }
  // Block „knifflig“ einer Station über die Fassung legen, darin „a“/„c“ je Spielart (wie bei den Material-Wegen)
  function stufeBlock(r, s, ort){
    var b=s.knifflig, k; for(k in b) if(!/^[abc]$/.test(k)) r[k]=b[k];
    var bo=b[ort] || (ort==='b' ? b.a : null); for(k in bo||{}) r[k]=bo[k];
    delete r.knifflig; r.stufe='knifflig';
    return r;
  }
  // Die geltende Fassung einer Station für diese Party (Spiel, Vorausgeher und Listen nutzen dieselbe).
  // ohneStufe: ohne den Block „knifflig“ (für den Vergleich der Sätze, UNICORN-420).
  function fassung(p, tour, i, ort, nurBlock, ohneStufe){
    var f=fassungMaterial(p, tour, i, ort, nurBlock), s=(tour.stationen||[])[i];
    if(ohneStufe || !s || !s.knifflig || stufe(p, tour)!=='knifflig') return f;
    var r={}, k; for(k in f) r[k]=f[k];
    return stufeBlock(r, s, ort);
  }
  function fassungMaterial(p, tour, i, ort, nurBlock){
    var s=(tour.stationen||[])[i], o=abweichung(p, tour, i, ort, nurBlock), r={}, k, da=false;
    for(k in o){ da=true; break; }
    if(!s || !da) return s;
    for(k in s) r[k]=s[k];
    for(k in o) r[k]=o[k];
    var m=materialStation(p, tour, i);
    if(m && s[m]){
      delete r.digital; delete r.kauf; r.material=m;
      if(s.ohne){ var oh={}; for(k in s.ohne) if(!(k in o)) oh[k]=s.ohne[k]; r.ohne=oh; }   // eigener Satz der Variante geht vor „ohne Ausdrucke“
    }
    return r;
  }
  // Was der Planer zu einer Station sagt (UNICORN-316): „planer“ in tour.json ist die Grundfassung, darin „digital“, „kauf“ und „offen“ je Material-Weg.
  // „offen“: „Gemischt“, solange die Station nicht gewählt ist, also nur, was immer stimmt. „Versteckt“ gibt es nur bei „kauf“ und ohne Wahl.
  function planerText(p, tour, i){
    // „Alles selbst machen“ spielt wie „Alles kaufen“ (spielWeg), also gilt auch dessen Text. Vorher zeigte der Planer dort die Grundfassung
    // (Piraten: Socken-Kugeln und Kronen-Schild) und kein Versteck (UNICORN-562). Was ihr selbst macht, heißt wie in den Listen (selbstText).
    var g=(((tour||{}).stationen||[])[i]||{}).planer||{}, m=material(p, tour), w=m==='gemischt' ? (materialStation(p, tour, i)||'offen') : spielWeg(tour, m), x=(w && g[w])||{};
    var selbst=m==='selbst' || (m==='gemischt' && stationWeg(p, tour, i)==='selbst'), s=function(t){ return selbst ? selbstText(tour, t) : t; };
    return {was:s(x.was||g.was||''), ort:x.ort||g.ort||'', versteck:!w || w==='kauf' ? s(x.versteck||g.versteck||'') : ''};
  }
  // Feste Texte der Variante (material.<variante>.spiel und .texte) über die Tour legen. Gibt zurück, welche „texte“ sich geändert haben.
  // Bei „gemischt“ nur die Texte zum Schluss, nach der Wahl an der letzten Station.
  var SCHLUSS={spiel:['ende','bunt','urkunde','endeTitel','endeTun','foto'], texte:['ende','ende2']};   // was zum Schluss der Tour gehört
  // Welcher Weg am Schluss gilt. Bei „Gemischt“ die Wahl der letzten Station (UNICORN-270); ist sie noch nicht gewählt, gilt wie bisher die Grundfassung.
  // Ausnahme (UNICORN-563): Die letzte Station ist „Digital“, der Schatz ist aber an einer früheren Station gekauft dabei, beim Dino Ei und kleine Dinos
  // ab Station 6. Dann endet die Tour wie „Alles kaufen“, sonst trägt die Gruppe ein Ei mit, das am Schluss niemand öffnet.
  // Welche Dinge der Schatz sind, sagt „wann: Schatz“ in den Utensilien. Es zählt nur eine gewählte Station, keine Vorwahl.
  function schlussWeg(p, tour){
    var m=material(p, tour); if(m!=='gemischt') return spielWeg(tour, m);
    var n=(tour.stationen||[]).length, letzte=materialStation(p, tour, n-1); if(letzte!=='digital') return letzte;
    var schatz={}, G=gemischtStationen(tour), i;
    (grund(tour).utensilien||[]).concat(((tour.material||{}).kauf||{}).neu||[]).forEach(function(x, k){ if(x.wann==='Schatz') schatz[x.id||('u'+k)]=1; });
    for(i=0;i<n-1;i++) if(materialStation(p, tour, i)==='kauf' && ((G[i]||{}).kauf||[]).some(function(id){ return schatz[id]; })) return 'kauf';
    return letzte;
  }
  function materialFest(p, tour){
    materialListen(p, tour);   // Listen folgen der Wahl (UNICORN-276)
    // „Gemischt“ (UNICORN-270): Der Schluss folgt der Wahl an der letzten Station, sonst kleben die Kinder am Ende auf etwas, das es nicht gibt.
    var m=material(p, tour), gem=m==='gemischt', mf=schlussWeg(p, tour), f=mf && tour.material[mf], anders={};
    if(!f) return anders;
    ['spiel','texte'].forEach(function(g){ var q=f[g]||{}; tour[g]=tour[g]||{}; Object.keys(q).forEach(function(x){ if(gem && SCHLUSS[g].indexOf(x)<0) return; if(g==='texte' && tour.texte[x]!==q[x]) anders[x]=true; tour[g][x]=q[x]; }); });
    return anders;
  }
  // Material-Weg (UNICORN-276): Die Listen folgen der Wahl. Namen auf dem Bildschirm nach HPM-2 B3; „digital“, „kauf“, „gemischt“ sind Namen im Code.
  var WEG_NAMEN={digital:'Ganz digital', selbst:'Alles selbst machen', gemischt:'Gemischt', kauf:'Alles kaufen', papier:'Auf Papier'};
  var PAPIER_KURZ='Ohne Tablet. Ein Erwachsener liest vor, alle Blätter zum Ausdrucken.';
  function materialName(m){ return WEG_NAMEN[m]||''; }
  function passtArt(x, v){ return !x.nur || x.nur.indexOf(v)>=0 || (v==='b' && x.nur.indexOf('a')>=0); }
  function kopie(o){ var r={}, k; for(k in o||{}) r[k]=o[k]; return r; }
  // Die Listen der Grundfassung merken, damit ein Wechsel der Wahl sie wiederfindet (nicht aufzählbar, wandert in keinen Speicher)
  function grund(tour){
    if(!tour.__grund) Object.defineProperty(tour, '__grund', {value:{utensilien:tour.utensilien, vorbereitung:tour.vorbereitung, gaben:tour.gaben}, enumerable:false});
    return tour.__grund;
  }
  // Je Station: läuft sie bei dieser Wahl mit gekauften Dingen (true) oder nur mit dem Tablet (false)?
  function materialKaufStationen(p, tour){
    var m=material(p, tour), n=(tour.stationen||[]).length, r=[], i;
    for(i=0;i<n;i++) r.push(m==='kauf' || m==='selbst' || (m==='gemischt' && materialStation(p, tour, i)!=='digital'));
    return r;
  }
  function gemischtStationen(tour){ var r=[]; ((((tour.material||{}).gemischt||{}).stationen)||[]).forEach(function(g, i){ r[g.s!=null ? g.s-1 : i]=g; }); return r; }
  function materialIds(p, tour){
    var m=material(p, tour), ids={};
    if(m==='kauf') (((tour.material.kauf||{}).utensilien)||[]).forEach(function(id){ ids[id]=1; });
    if(m==='gemischt'){ var je=materialJeVoll(p, tour); gemischtStationen(tour).forEach(function(g, i){ if(g && je[i]==='kauf') (g.kauf||[]).forEach(function(id){ ids[id]=1; }); }); }
    return ids;
  }
  // Dinge zum Selbermachen, die diese Wahl braucht: an einer Station mit „selbst“, und nicht schon für eine gekaufte Station bestellt
  function selbstIds(p, tour){
    var m=material(p, tour), r={}; if(!selbstDa(tour) || (m!=='selbst' && m!=='gemischt')) return r;
    var ids=materialIds(p, tour), n=(tour.stationen||[]).length, w=[], i;
    for(i=0;i<n;i++) w.push(stationWeg(p, tour, i));
    tour.material.selbst.dinge.forEach(function(d){
      if(!(d.s||[]).some(function(s){ return w[s-1]==='selbst'; })) return;
      if((d.statt||[]).length && d.statt.every(function(u){ return ids[u]; })) return;
      r[d.id]=1;
    });
    return r;
  }
  // Texte der Listen für Stationen zum Selbermachen: material.selbst.ersetzen {"Graue Box": "Grauer Bau aus Schuhkarton", …}, längste zuerst
  function selbstText(tour, t){
    var e=(((tour||{}).material||{}).selbst||{}).ersetzen; if(!e || t==null) return t;
    var r=String(t); Object.keys(e).sort(function(a, b){ return b.length-a.length; }).forEach(function(k){ r=r.split(k).join('\u0000'+Object.keys(e).indexOf(k)+'\u0000'); });
    return r.replace(/\u0000(\d+)\u0000/g, function(_, n){ return e[Object.keys(e)[+n]]; });
  }
  // „Packen“ je Wahl: Eine Zeile gehört zu Stationen, entweder als Feld „s“ ({x:'Malerband (Flur)', s:[2]}) oder im Text („(Station 2)“, „(Stationen 2 bis 6)“).
  // Sie bleibt, wenn eine ihrer Stationen mit gekauften Dingen läuft (mit „alle“: nur wenn alle). „{stationen}“ im Text nennt die Stationen, die bleiben.
  // Zeilen ohne Station (Tablet, Wasser) bleiben immer. „ohne“ ({x:'Ei ins Nest legen', ohne:[6]}): Die Zeile steht nur da, wenn eine dieser Stationen ohne Kauf läuft,
  // also nie bei „Alles kaufen“; gilt auch für die Zeilen einer Station in der Packliste (liste.<art>.stationen[].d). Gibt den Text zurück oder null, wenn die Zeile wegfällt.
  function packStationen(x){
    if(x && typeof x==='object') return x.s||null;
    var q=/\(Station(en)? (\d+)(?: bis (\d+))?\)/.exec(String(x||'')); if(!q) return null;
    var r=[], i, bis=+(q[3]||q[2]); for(i=+q[2]; i<=bis; i++) r.push(i);
    return r;
  }
  function stationenText(l){
    if(l.length===1) return 'die Station '+l[0];
    if(l.length>2 && l[l.length-1]-l[0]===l.length-1) return 'die Stationen '+l[0]+' bis '+l[l.length-1];   // am Stück: „2 bis 7“
    return 'die Stationen '+l.slice(0,-1).join(', ')+' und '+l[l.length-1];
  }
  function packZeile(x, ks){
    var s=packStationen(x), t=x && typeof x==='object' ? x.x : x;
    if(x && x.ohne && !x.ohne.some(function(n){ return !ks[n-1]; })) return null;   // „ohne“: nur, wenn eine dieser Stationen ohne Kauf läuft (UNICORN-281)
    if(!s) return t;
    var da=s.filter(function(n){ return ks[n-1]; });
    if(!da.length || (x.alle && da.length<s.length)) return null;
    if(da.length===1 && x.eins) t=x.eins;   // nur eine Station gekauft: Zeile in der Einzahl (UNICORN-276)
    var nr=stationenText(da).replace(/^die Station(en)? /, '');   // „3“, „2 bis 6“, „2, 4 und 5“
    return String(t).replace(/\{stationen\}/g, stationenText(da)).replace(/\{nummern\}/g, nr)
      .replace(/\{teile\}/g, da.map(function(n){ return (x.teile||{})[n]; }).filter(Boolean).join(', '));
  }
  function packGruppen(l, ks){
    return (l||[]).map(function(g){ return {t:g.t, items:(g.items||[]).map(function(x){ return packZeile(x, ks); }).filter(function(x){ return x!=null; })}; }).filter(function(g){ return g.items.length; });
  }
  // Legt Material, „Basteln und drucken“, Packliste und Gaben der gewählten Variante über die Tour. Ohne Wahl (oder Schalter aus) steht wieder die Grundfassung da.
  function materialListen(p, tour){ var r=materialListenWahl(p, tour); stufeListen(p, tour); urkundenMerken(p, tour); return r; }   // danach die Stufe (UNICORN-420) und die Urkunden (UNICORN-544)
  function materialListenWahl(p, tour){
    if(!tour || !tour.material || !tour.utensilien) return tour;
    var g=grund(tour), m=material(p, tour);
    tour.utensilien=g.utensilien; tour.vorbereitung=g.vorbereitung; tour.gaben=g.gaben;
    if(!m) return tour;
    if(m==='papier') return papierListen(p, tour, g);
    var K=tour.material.kauf||{}, D=tour.material.digital||{}, Q=m==='digital' ? D : K, v=variante(p), ids=materialIds(p, tour), ks=materialKaufStationen(p, tour), vb=kopie(g.vorbereitung), gv=g.vorbereitung||{};
    function digitaleStation(t){ var q=/^Station (\d+)(?: und (\d+))?/.exec(String(t||'')); return !!q && !ks[+q[1]-1] && !(q[2] && ks[+q[2]-1]); }   // „Station 5 und 7“: fällt nur weg, wenn beide ohne Kauf laufen (UNICORN-334)
    tour.utensilien=(g.utensilien||[]).map(function(u, i){ if(u.id) return u; var c=kopie(u); c.id='u'+i; return c; })
      .concat(K.neu||[]).filter(function(u){ return ids[u.id] && passtArt(u, v); });   // „nur“ gilt je Spielart, auch für Artikel der Grundliste (UNICORN-269: Kreide draußen, Malerband drinnen)
    if(m==='digital') vb.noetig=(D.haus||[]).map(function(x){ var c=kopie(x); c.haus=true; return c; });
    else if(K.dinge) vb.noetig=K.dinge.filter(function(x){ return m==='kauf' || ((x.u||[]).length ? x.u.some(function(id){ return ids[id]; }) : !digitaleStation(x.wofuer)); });
    else vb.noetig=(gv.noetig||[]).filter(function(x){ return (x.u||[]).length && x.u.some(function(id){ return ids[id]; }); })   // Thema noch ohne „kauf.dinge“: gekaufte Dinge der Grundfassung, dazu „kauf.haus“
      .concat((K.haus||[]).filter(function(x){ return m==='kauf' || !digitaleStation(x.wofuer); }).map(function(x){ var c=kopie(x); c.haus=true; return c; }));
    vb.extras=[]; vb.basteln=Q.basteln||[];
    // „Alles selbst machen“ (UNICORN-359, HPM-2 F4): statt der gekauften Dinge die Dinge zum Selbermachen. Von zu Hause unter „Material“,
    // Drucken und Basteln unter „Basteln und drucken“. In Pack- und Aufbau-Liste heißen die Dinge so wie das, was ihr macht (material.selbst.ersetzen).
    var sid=selbstIds(p, tour), sl=selbstDa(tour) ? selbstDinge(p, tour).filter(function(d){ return sid[d.id]; }) : [], wj=[], ii;
    for(ii=0; ii<ks.length; ii++) wj.push(stationWeg(p, tour, ii));
    var mitSelbst=m==='selbst' || wj.indexOf('selbst')>=0;
    if(sl.length){
      vb.noetig=vb.noetig.concat(sl.filter(function(d){ return d.art==='haus'; }).map(function(d){ return {x:d.x, wofuer:d.wofuer, haus:true, nur:d.nur, selbst:d.id}; }));
      vb.basteln=vb.basteln.concat(sl.filter(function(d){ return d.art!=='haus'; }).map(function(d){ return {x:d.x, min:d.minuten, noetig:true, wie:d.satz, braucht:d.art==='druck' || d.vorlage ? 'Zum Drucken' : '', nur:d.nur, selbst:d.id}; }));
    }
    function selbstHier(st){ if(m==='selbst') return true; if(!mitSelbst || !st || !st.length) return false; var da=st.filter(function(n){ return ks[n-1]; }); return da.length>0 && da.every(function(n){ return wj[n-1]==='selbst'; }); }
    function sZeile(x, st){ if(!mitSelbst || !selbstHier(st)) return x; if(x==null || typeof x!=='object') return selbstText(tour, x); var c=kopie(x); ['x','eins','wo'].forEach(function(k){ if(c[k]!=null) c[k]=selbstText(tour, c[k]); }); return c; }
    function sGruppen(l){ return mitSelbst ? (l||[]).map(function(g){ var c=kopie(g); c.items=(g.items||[]).map(function(x){ return sZeile(x, packStationen(x)); }); return c; }) : l; }
    function listenZeilen(l, st){ return (l||[]).filter(function(x){ return (!x.s && !x.ohne) || packZeile(x, ks)!=null; }).map(function(x){ return sZeile(x, st || x.s); }); }
    if(Q.liste && m!=='digital'){ vb.liste={}; Object.keys(Q.liste).forEach(function(k){ var e=Q.liste[k]; vb.liste[k]={vorher:listenZeilen(e.vorher), mit:e.mit,
      stationen:(e.stationen||[]).filter(function(s){ return ks[s.s-1]; }).map(function(s){ var c=kopie(s); c.d=listenZeilen(s.d, [s.s]); return c; })}; }); }
    else if(Q.liste) vb.liste=Q.liste;
    else if(m==='digital') vb.liste={a:{vorher:[], stationen:[], mit:[]}};
    if(Q.packen){ vb.gemeinsam=packGruppen(sGruppen(Q.packen.gemeinsam), ks); vb.variante={}; Object.keys(Q.packen.variante||{}).forEach(function(k){ vb.variante[k]=packGruppen(sGruppen(Q.packen.variante[k]), ks); }); }
    else if(m==='digital'){ vb.gemeinsam=[]; vb.variante={}; }
    tour.vorbereitung=vb;
    if(Q.gaben) tour.gaben=Q.gaben;
    // „Gemischt“ (UNICORN-311): Was es an einer Station ohne Kauf nicht gibt, steht auch nicht unter „Was die Kinder bekommen“. Zum Schluss gilt die Wahl der letzten Station.
    var endeKauf=m==='gemischt' && (ks[ks.length-1] || schlussWeg(p, tour)==='kauf');   // der Schatz zählt auch, wenn er an einer früheren Station gekauft dabei ist (UNICORN-563)
    if(m==='gemischt') tour.gaben=(tour.gaben||[]).filter(function(x){ return x.i==='ende' ? endeKauf : ks[x.i==='start' ? 0 : x.i]; })
      .concat(endeKauf ? [] : (D.gaben||[]).filter(function(x){ return x.i==='ende'; }));
    if(mitSelbst) tour.gaben=(tour.gaben||[]).map(function(x){ var i=x.i==='start' ? 0 : x.i==='ende' ? ks.length-1 : x.i; if(!selbstHier([i+1])) return x; var c=kopie(x); c.was=selbstText(tour, c.was); c.wie=selbstText(tour, c.wie); return c; });
    return tour;
  }
  // „Auf Papier“ (UNICORN-349, UNICORN-478): nichts kaufen, nichts aufbauen, nichts besorgen. Alles steht auf den Blättern.
  // Ein Thema kann in material.papier trotzdem etwas nennen (haus, packen, gaben, kurz).
  function papierListen(p, tour, g){
    var P=tour.material.papier||{}, vb=kopie(g.vorbereitung);
    var haus=P.haus || [];   // Schere, Stifte und Umschlag sind keine Aufgaben (UNICORN-478)
    tour.utensilien=[];
    vb.noetig=haus.map(function(x){ var c=kopie(x); c.haus=true; return c; }); vb.extras=[]; vb.basteln=[];
    vb.liste={a:{vorher:[], stationen:[], mit:[]}};
    vb.gemeinsam=P.packen || [];
    vb.variante={};
    tour.vorbereitung=vb;
    tour.gaben=P.gaben || [{i:'ende', was:'Urkunde', wie:'Zum Ausdrucken, für jedes Kind eine. Ihr verteilt sie zum Schluss.', art:'Schatz'}];
    return tour;
  }
  // „Gemischt“ je Station ausgefüllt: gespeicherte Wahl, sonst der Vorschlag des Themas (gemischt.stationen[].vor), sonst „kauf“. Ohne Ding zum Kaufen: „digital“.
  function materialJeVoll(p, tour){
    var G=gemischtStationen(tour), je=(p && p.materialJe)||{}, r={}, i, n=(tour.stationen||[]).length, S=selbstStationen(tour);
    for(i=0;i<n;i++){ var g=G[i]||{}, w=je[i]; r[i]=!(g.kauf||[]).length ? 'digital' : w==='digital' ? 'digital' : w==='selbst' && S[i+1] ? 'selbst' : (w==='kauf' || w==='echt' || w==='selbst') ? 'kauf' : g.vor==='digital' ? 'digital' : 'kauf'; }
    return r;
  }
  function mitWahl(p, m, je){ var q=kopie(p); q.material=m; if(je) q.materialJe=je; return q; }
  function preisVon(x){ return x.zuHause ? 0 : x.summe!=null ? x.summe : x.schaetz!=null ? x.schaetz : null; }
  // Die Karten der Wahl (HPM-2 F3, UNICORN-359): Reihenfolge fest („Ganz digital“, „Alles selbst machen“, „Gemischt“, „Alles kaufen“, dann „Auf Papier“).
  // Preis für die eingestellte Kinderzahl aus derselben Rechnung wie die Material-Liste (UNICORN-131), Minuten fürs Vorbereiten aus dem Plan (aufgaben, a.min).
  function wegMinuten(p, tour, w){
    var q=mitWahl(p, w, w==='gemischt' ? materialJeVoll(p, tour) : null), von=0, bis=0;
    if(!q.datum) q.datum='2027-06-12'; if(!q.erledigt) q.erledigt={}; if(!q.einkauf) q.einkauf={};   // Minuten hängen nicht vom Tag ab
    try{ aufgaben(q, tour, null).forEach(function(a){ if(a.id==='route') return; if(a.min){ von+=a.min[0]; bis+=a.min[1]; } (a.teile||[]).forEach(function(x){ if(x.min){ von+=x.min[0]; bis+=x.min[1]; } }); }); }catch(e){ return null; }   // ohne Browser-Umgebung (z. B. Preis-Prüfliste): keine Minuten. Teile mit Minuten zählen mit: Packen (UNICORN-419). Ohne „route“: Ablaufen steht überall für sich (UNICORN-491)
    return [von, bis];
  }
  function minText(m){ return m[0]===m[1] ? String(m[0]) : m[0]+' bis '+m[1]; }   // nie „70 bis 70“ (UNICORN-375)
  function zeitText(m){ if(!m) return ''; return 'ca. '+minText(m)+' Min. vorbereiten'; }
  // Der Preis ist die Obergrenze: alle Artikel dieses Wegs in ganzen Packungen für eure Kinderzahl, ohne Versand. Was schon da ist oder weggelassen wird, macht es billiger.
  // Deshalb „bis rund 163 €“ wie auf der Landingpage (UNICORN-544). Fehlt bei einem Artikel der Preis, kommt noch etwas dazu: dann „ab“.
  function materialWege(p, tour){
    if(!materialAn(tour)) return [];
    var jetzt=material(p, tour), ids=['digital'].concat(selbstDa(tour) ? ['selbst'] : [], ['gemischt','kauf'], papierDa(tour) || jetzt==='papier' ? ['papier'] : []);
    var r=ids.map(function(id){
      var q=mitWahl(p, id, id==='gemischt' ? materialJeVoll(p, tour) : null), ek=einkauf(q, tour).filter(function(x){ return !x.zuHause; }), s=0, offen=0, mi=wegMinuten(p, tour, id);
      ek.forEach(function(x){ var e=preisVon(x); if(e==null) offen++; else s+=e; });
      var kurz=(tour.material[id]||{}).kurz||(id==='papier' ? PAPIER_KURZ : '');
      if(id==='gemischt' && selbstDa(tour)) kurz=kurz.replace('Kaufen oder Digital', 'Kaufen, Selbst machen oder Digital');   // dritte Möglichkeit je Station (UNICORN-359)
      return {id:id, name:WEG_NAMEN[id], kurz:kurz, gruppe:id==='papier' ? 'ohne' : 'mit', an:jetzt===id, summe:s, artikel:ek.length, ohnePreis:offen,
        preis:!ek.length ? '0 €' : s>0 ? (offen ? 'ab ' : 'bis rund ')+Math.round(s)+' €' : 'Preis folgt', min:mi, zeit:zeitText(mi)};
    });
    // „Gemischt“ kostet so viel wie „Alles kaufen“, solange jede Station auf „Kaufen“ steht. Dann zeigt die Karte die Spanne (UNICORN-293):
    // kleinster Preis = alles digital, größter = alles kaufen. Sobald eine Station anders gewählt ist, steht dort wieder der genaue Preis.
    var w=function(id){ return r.filter(function(x){ return x.id===id; })[0]; }, D=w('digital'), G=w('gemischt'), K=w('kauf');
    var von=Math.round(D.summe), mitte=Math.round(G.summe), bis=Math.round(K.summe);
    if(bis>0 && mitte===bis && von<bis && !G.ohnePreis && !K.ohnePreis){ G.preis=von+' bis '+bis+' €'; G.spanne=[von, bis]; }
    materialListen(p, tour);
    return r;
  }
  // „Alles selbst machen“ (UNICORN-368, HPM-2 F1, F2): je Ding von „Alles kaufen“ eine Fassung, gedruckt, gebastelt oder von zu Hause.
  // Daten in tour.material.selbst.dinge (Form dort im „hinweis“). Liefert die Dinge für Spielart und Kinderzahl, mit Minuten.
  function selbstDinge(p, tour){
    var m=tour && tour.material && tour.material.selbst, v=variante(p||{}), n=Math.max(1, +(p && p.kinder) || (tour && tour.kinder && tour.kinder.standard) || 10);
    if(!m || !m.dinge) return [];
    return m.dinge.filter(function(x){ return passtArt(x, v); }).map(function(x){
      var r=kopie(x); r.x=String(x.x||'').replace(/\{kinder\}/g, n); r.minuten=(x.min||0)+(x.minJeKind||0)*n; return r;
    });
  }
  // Kosten und Minuten fürs Vorbereiten je Weg, an einer Stelle (HPM-2 F6): Karten der Wahl, Steckbrief und Landingpage lesen hier.
  //   euro: was das Material kostet (wie die Karten), min: [von, bis] Minuten aller Schritte vor der Party (wie der Plan).
  //   „selbst“: nichts kaufen, das Drucken und Basteln aus selbstDinge steht im Schritt „Basteln und drucken“.
  function wegZahlen(p, tour){
    var r={}; materialWege(p, tour).forEach(function(w){ r[w.id]={euro:Math.round(w.summe), min:w.min ? w.min.slice() : null}; });
    return r;
  }
  // Gruppen der Wahl (HPM-2 F3): „Mit Tablet“ und „Ohne Tablet“. Ohne Weg auf Papier nur eine Gruppe ohne Titel.
  function wegGruppen(w){
    var mit=w.filter(function(x){ return x.gruppe!=='ohne'; }), ohne=w.filter(function(x){ return x.gruppe==='ohne'; });
    return ohne.length ? [{titel:'Ohne Tablet', wege:ohne}, {titel:'Mit Tablet', wege:mit}] : [{titel:'', wege:mit}];   // „Ohne Tablet“ zuerst, wie auf der Startseite (UNICORN-486, UNICORN-506)
  }
  // „Gemischt“: je Station das Ding und was „Kaufen“ dort kostet. Die Summe der gekauften Stationen ist der Preis der Karte; an einer digitalen Station steht, was „Kaufen“ dazu kostet.
  function materialStationen(p, tour){
    if(!materialAn(tour)) return [];
    var G=gemischtStationen(tour), je=materialJeVoll(p, tour), art={}, SD=selbstDinge(p, tour);
    einkauf(mitWahl(p, 'kauf'), tour).forEach(function(x){ art[x.id]=x; });
    var r=(tour.stationen||[]).map(function(st, i){
      var ids=((G[i]||{}).kauf||[]).filter(function(id){ return art[id]; }), sonst={}, plus=0, offen=0;
      G.forEach(function(g, j){ if(g && j!==i && je[j]==='kauf' && (j<i || je[i]!=='kauf')) (g.kauf||[]).forEach(function(id){ sonst[id]=1; }); });   // geteiltes Ding zählt bei der ersten gekauften Station
      ids.forEach(function(id){ if(sonst[id]) return; var e=preisVon(art[id]); if(e==null) offen++; else plus+=e; });
      // „Selbst machen“ (UNICORN-359): Minuten der Dinge an dieser Station; ein Ding für mehrere Stationen zählt bei der ersten, die selbst macht.
      // Ist es für eine andere Station schon gekauft, macht es niemand noch einmal: „schon dabei“, wie bei „Kaufen“ und in selbstIds (UNICORN-375)
      var da={}; G.forEach(function(g, j){ if(g && j!==i && je[j]==='kauf') (g.kauf||[]).forEach(function(id){ da[id]=1; }); });
      var sd=SD.filter(function(d){ return (d.s||[]).indexOf(i+1)>=0; }), sMin=0;
      var sDort=0; sd.forEach(function(d){ if((d.statt||[]).length && d.statt.every(function(u){ return da[u]; })){ sDort++; return; } if((d.s||[]).some(function(n){ return n-1!==i && je[n-1]==='selbst' && (n-1<i || je[i]!=='selbst'); })){ sDort++; return; } sMin+=d.minuten; });
      var mit=ids.length>0 && sd.length>0;
      return {i:i, s:i+1, name:st.title||st.name||'', wahl:je[i], waehlbar:ids.length>0, dinge:ids.map(function(id){ return String(art[id].name).replace(/\s*\(.*\)$/, ''); }), plus:plus, ohnePreis:offen,
        preis:!ids.length ? '' : plus>0 ? Math.round(plus)+' €' : offen ? 'Preis folgt' : 'schon dabei',
        selbst:mit, selbstMin:sMin, selbstDinge:sd.map(function(d){ return d.x; }),
        wahlen:!ids.length ? [] : [{id:'kauf', name:'Kaufen', wert:!ids.length ? '' : plus>0 ? Math.round(plus)+' €' : offen ? 'Preis folgt' : 'schon dabei'}]
          .concat(mit ? [{id:'selbst', name:'Selbst machen', wert:sMin>0 ? sMin+' Min.' : sDort===sd.length ? 'schon dabei' : 'von zu Hause'}] : [], [{id:'digital', name:'Digital', wert:'0 €'}])};
    });
    materialListen(p, tour);
    return r;
  }
  // Wechsel der Wahl bei einer bestehenden Party (HPM-2 F3): Sätze, was dazukommt und wegfällt. Leer, wenn sich nichts ändert.
  function materialWechsel(alt, neu, tour){
    function stand(q){
      var v=variante(q), ek=einkauf(q, tour).filter(function(x){ return !x.zuHause; }).map(function(x){ return String(x.name).replace(/\s*\(.*\)$/, ''); });
      return {d:ek, b:basteln(q, tour).length, m:material(q, tour), v:v};
    }
    var a=stand(alt), n=stand(neu), l=[];
    materialListen(neu, tour);
    var dazu=n.d.filter(function(x){ return a.d.indexOf(x)<0; }), weg=a.d.filter(function(x){ return n.d.indexOf(x)<0; });
    if(dazu.length) l.push('Kommt dazu: '+dazu.join(', '));
    if(weg.length) l.push('Fällt weg: '+weg.join(', '));
    if(a.b && !n.b && n.m!=='papier') l.push('Zu basteln gibt es nichts mehr.');
    var ohneKauf=function(m){ return m==='digital' || m==='papier'; };
    if(n.m==='selbst' && a.m!=='selbst') l.push('Ihr kauft nichts. Was ihr druckt und bastelt, steht unter „Basteln und drucken“.');
    if(ohneKauf(n.m) && !ohneKauf(a.m)) l.push('Der Schritt „Material besorgen“ entfällt.');
    if(ohneKauf(a.m) && !ohneKauf(n.m)) l.push('Der Schritt „Material besorgen“ kommt dazu.');
    if(n.m==='papier' && a.m!=='papier') l.push('Das Tablet braucht ihr nicht. Die Blätter druckt ihr unter „Basteln und drucken“.');
    if(a.m==='papier' && n.m!=='papier') l.push('Der Schritt „Tablet startklar machen“ kommt dazu.');
    if(!l.length) return l;
    l.push(n.m==='papier' ? 'Eure Haken bleiben.' : 'Eure Haken bleiben. Ist das Tablet schon eingerichtet, dort den Spiel-Link einmal neu öffnen.');
    return l;
  }
  function genitiv(n){ n=String(n||''); return /[sßxz]$/i.test(n) ? n+'’' : n+'s'; }
  // Fahrplan der Schatzsuche (UNICORN-287, UNICORN-290): dieselben Schritte und dieselbe Zählung in der Übersicht, im Planer und in der Party.
  // Vor den Schritten aus aufgaben() stehen „Route“ und „Party“ (VOR), danach „Abschluss“ (NACH). Kurzname je Schritt: fahrplanName.
  // Der Schritt „Karten“ kommt aus aufgaben(), steht im Fahrplan aber gleich nach der Route und vor der Party (UNICORN-478): schrittNr zählt so.
  // Ohne Party gilt die Vorauswahl „Mit Tablet“ (UNICORN-506): 9 Schritte wie danach mit Party. „Auf Papier“ gibt es nichts zu besorgen und kein Tablet, also 7.
  var FAHRPLAN=['Route','Karten','Party','Material','Einladung','Generalprobe','Tablet','Partytag','Abschluss'], VOR=2, NACH=1;
  var FAHRPLAN_PAPIER=FAHRPLAN.filter(function(x){ return x!=='Material' && x!=='Tablet'; });
  function schrittNr(l, i){ return l[i] && l[i].id==='karten' ? VOR : i+1+VOR; }
  var FP_KURZ={karten:'Karten', bestellen:'Material', einladen:'Einladung', basteln:'Basteln', geraet:'Tablet', partytag:'Partytag'};
  function fahrplanName(a, p){ return FP_KURZ[a.id] || (a.id==='route' ? (p && p.ort==='drinnen' ? 'Räume' : 'Generalprobe') : a.titel); }
  // „Schritt n von m“ für einen Schritt aus aufgaben(), gezählt wie im Fahrplan
  function schrittZahl(l, a){ var i=l.indexOf(a); return i<0 ? null : {n:schrittNr(l, i), von:l.length+VOR+NACH}; }
  // Stand einer Schatzsuche aus einer Quelle (UNICORN-353, HPM-2 G1 bis G3): Übersicht (Handy und Rechner), Party-Seite und
  // Kachel zeigen nur, was hier steht. Die Stufe kommt aus stand.js (Stand.party), damit Startadresse und Landingpages sie auch kennen.
  // Nach dem Ende haben alle Schritte vor „Abschluss“ einen Haken, offene Schritte der Vorbereitung zählen nicht mehr (G2).
  // Sprungmarke eines Schritts auf der Party-Seite (wie der Fahrplan der Übersicht)
  function anker(id){ return {einladen:'einladung', bestellen:'einkauf'}[id] || 's-'+id; }
  // Was am Partytag zuerst kommt: das Gerät starten, daneben die Prüfung. „Auf Papier“ öffnet das Vorlesen am Handy, Station für Station (kein Tablet, UNICORN-478).
  // Ziel aus Stand.partytag (UNICORN-454): Startadresse und Übersicht führen dorthin, wohin diese Seite führt; fehlt die Route, zuerst in den Planer.
  function partytagHeute(p, tour, l, pl){
    var papier=!!tour && material(p, tour)==='papier', t=p.thema, S=root.Stand || (typeof require==='function' ? require('./weitermachen.js').Stand : null);
    var z=S && S.partytag ? S.partytag(p, pl, papier) : {routeFehlt:false, ziel:(papier ? 'vorlesen.html' : 'spiel.html')+'?thema='+t};
    var offen=l.filter(function(a){ return !a.fertig && a.id!=='partytag' && a.id!=='geraet' && !(z.routeFehlt && (a.id==='route' || a.id==='karten')); }).map(function(a){ return a.titel; });
    return {papier:papier, uhr:tourUhr(p, 0), offen:offen, routeFehlt:z.routeFehlt,
      text:z.routeFehlt ? z.text : papier ? 'Tour starten' : geraet(tour, 'kurz')+' starten', ziel:z.ziel,
      neben:papier ? {text:'Ablauf ansehen', ziel:'party.html?thema='+t+'#s-partytag'} : {text:'Startklar prüfen', ziel:'bereit.html?thema='+t}};
  }
  // Tablet-Link (UNICORN-446): führt zuerst zu „Startklar“ (dort auch die Generalprobe). Läuft die Tour schon oder ist am Partytag alles geprüft, geht es gleich ins Spiel.
  function tabletZiel(thema){
    var p=lesen(thema), s=lies('sj.'+thema+'.v1'), ph=s && s.phase;
    return !p || (ph && ph!=='start' && ph!=='end') || (p.erledigt && p.erledigt.geraet && tageBis(p)===0) ? 'spiel.html' : 'bereit.html';
  }
  function gespeichert(p, pl){
    try{ return JSON.stringify(p)===JSON.stringify(lesen(p.thema)) && JSON.stringify(pl||null)===JSON.stringify(plan(p.thema)); }catch(e){ return false; }
  }
  function stand(p, tour, pl, jetzt){
    var S=root.Stand || (typeof require==='function' ? require('./weitermachen.js').Stand : null);
    var l=aufgaben(p, tour, pl), st=S ? S.party(p, jetzt) : {stufe:'laeuft', ende:false}, von=l.length+VOR+NACH, ziel='party.html?thema='+p.thema;
    var r={stufe:st.stufe, ende:st.ende, aufgaben:l, naechste:null, boegen:l.length, von:von, voll:true};
    if(!st.ende){
      var n=naechste(l), f=l.filter(function(a){ return a.fertig; }).length, z=n ? schrittZahl(l, n) : null;
      // Draußen ohne Route (UNICORN-380): „Route“ ist noch nicht erledigt und zählt nicht mit. Ist die Generalprobe dran, geht es zuerst um die Route:
      // Stand-Zeile, Knopf und Ziel meinen dann den Planer, nicht die Probe.
      r.routeFehlt=p.ort!=='drinnen' && !(pl && pl.stationen && pl.stationen.length); r.erledigt=f+VOR-(r.routeFehlt?1:0);
      r.routeDran=!!(r.routeFehlt && n && (n.id==='route' || n.id==='karten')); if(r.routeDran) z={n:1, von:von};
      var titel=n ? (r.routeDran ? 'Route planen' : n.titel) : ''; r.titel=titel;
      r.naechste=n; r.fertig=f; r.boegen=f; r.voll=!n; r.zahl=z || {n:von-NACH, von:von};
      r.text=z ? 'Schritt '+z.n+' von '+z.von+' · als Nächstes: '+titel : 'Alles bereit für den Partytag';
      // „Weiter“ nennt die Stelle aus der Stand-Zeile und führt genau dorthin (UNICORN-347, HPM-2 A9 Punkt 6)
      r.weiter=n ? {text:'Weiter: '+titel, ziel:r.routeDran ? 'planer.html?thema='+p.thema : ziel+'#'+anker(n.id)} : {text:'Zur Party', ziel:ziel};
      // Partytag (UNICORN-446): „Weiter“ startet die Tour, auch wenn noch etwas offen ist. Offenes steht dabei, hält aber nicht auf.
      if(tageBis(p)===0){
        // Fehlt die Route, bleibt es Partytag (UNICORN-454, G1): der Knopf nennt, was vorher noch nötig ist, und führt in den Planer.
        // Im Fahrplan ist „Partytag“ dran (Schritt von-1 von von), nicht die Route.
        r.heute=partytagHeute(p, tour, l, pl); r.routeDran=false; r.titel=r.heute.routeFehlt ? 'Route planen, dann Tour starten' : 'Tour starten';
        r.naechste=l.filter(function(a){ return a.id==='partytag'; })[0] || r.naechste;
        r.zahl={n:von-NACH, von:von}; r.text='Heute ist Partytag'; r.weiter={text:r.heute.text, ziel:r.heute.ziel};
      }
      // Für das Menü der Startseite merken (UNICORN-551): nur mit echter Zeit und nur, wenn Party und Route genau die gespeicherten sind
      // (ein Entwurf im Formular oder im Planer zählt nicht)
      if(S && S.standMerken && !jetzt && gespeichert(p, pl)) S.standMerken(p.thema, r, partyTitel(p, tour));   // mit dem Namen der Party, wie er auf den Karten steht (UNICORN-556)
      return r;
    }
    l.forEach(function(a){ a.fertig=true; });
    r.fertig=l.length; r.erledigt=l.length+VOR; r.zahl={n:von, von:von}; r.gefeiert=st.gefeiert;
    if(st.stufe==='abschluss'){
      r.text='Schritt '+von+' von '+von+' · Abschluss';
      r.weiter={text:'Weiter: Danke an die Gäste', ziel:ziel+'#nach-der-party'};
    } else {
      // Gelöscht wird nur auf dem Server, also nur angemeldet (wie auf der Party-Seite)
      var K=root.Konto, an=false; try{ an=!!(K && K.angemeldet && K.angemeldet()); }catch(e){}
      r.text=st.gefeiert+(an ? ' · '+st.loeschen : '');
      r.weiter={text:'Ansehen', ziel:ziel};
    }
    return r;
  }
  // ---------- Zeichen für den Fortschritt je Schatzsuche (UNICORN-355, HPM-2 H2 bis H4, Muster HPM-15) ----------
  // tour.fortschritt.form wählt die Form: schatzkarte, nest, kessel, keksdose. Ohne Angabe bleibt der Regenbogen (Einhorn).
  // teile: je Schritt {an, neu}; so viele Teile wie Schritte (6, bei „Ganz digital“ 5). Zeichenfläche 236 × 132.
  // Jeder Teil ist ein <g class="t"> (an: gefunden, neu: gerade dazugekommen); die Bewegung macht die Seite per CSS.
  var ZEICHEN_FORMEN=['schatzkarte','nest','kessel','keksdose'], zeichenNr=0;
  var ZUTAT_FARBEN=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'];   // Gelb, Blau, Lila, Rot, Grün, Orange (Zutat 1 bis 6)
  function zeichenForm(tour){ var f=tour && tour.fortschritt && tour.fortschritt.form; return ZEICHEN_FORMEN.indexOf(f)>=0 ? f : ''; }
  // Satz zum Stand: „1 von 7 Keksen ist …“, ab zwei „sind“ (Themen-Text in tour.fortschritt.stand)
  function zeichenStand(F, n, m){ var t=String((F||{}).stand||'{f} von {l}').replace('{f}', n).replace('{l}', m); return n===1 ? t.replace(/ sind /,' ist ').replace(/ liegen /,' liegt ') : t; }
  function zf(x){ return (Math.round(x*10)/10).toString(); }
  function tg(t, i, innen){ return '<g class="t'+(t.an?' an':'')+(t.neu?' neu':'')+'" data-teil="'+i+'">'+innen+'</g>'; }
  // Schatzkarte: Fetzen in einer oder zwei Reihen, gezackte Kanten. Gefundene liegen an ihrem Platz, fehlende nur als Umriss.
  function karteFetzen(n){
    var reihen=n<=3 ? [n] : [Math.ceil(n/2), Math.floor(n/2)], L=12, R=224;
    var oben=function(x){ return 9+1.2*Math.sin(x/9); }, mitte=function(x){ return 66+4*Math.sin(x/11); }, unten=function(x){ return 123+1.2*Math.sin(x/8); };
    var kanten=reihen.length===1 ? [oben, unten] : [oben, mitte, unten], l=[];
    var kante=function(f, x0, x1){ var p=[], s=x1>x0?1:-1, x=x0; p.push([x0, f(x0)]); for(x=x0+s*22; s>0?x<x1-6:x>x1+6; x+=s*22) p.push([x, f(x)]); p.push([x1, f(x1)]); return p; };
    reihen.forEach(function(c, r){
      var fo=kanten[r], fu=kanten[r+1], xs=[];
      for(var k=0;k<=c;k++) xs.push(k===0?L:k===c?R:L+(R-L)*k/c+(r?7:-5));
      var trenner=function(k){ var x=xs[k], ya=fo(x), yb=fu(x), z=(k+r)%2?6:-6; return k===0||k===c ? [] : [[x+z, ya+(yb-ya)*.34], [x-z*.7, ya+(yb-ya)*.68]]; };
      for(var j=0;j<c;j++){
        var p=kante(fo, xs[j], xs[j+1]).concat(trenner(j+1), kante(fu, xs[j+1], xs[j]), trenner(j).reverse());
        l.push(p.map(function(q){ return zf(q[0])+','+zf(q[1]); }).join(' '));
      }
    });
    return l;
  }
  var ZEICHEN={
    schatzkarte:function(teile, id){
      var P=karteFetzen(teile.length), h='<defs><clipPath id="'+id+'">'+P.filter(function(p, i){ return teile[i].an; }).map(function(p){ return '<polygon points="'+p+'"/>'; }).join('')+'</clipPath></defs>';
      h+=teile.map(function(t, i){ return tg(t, i, t.an ? '<polygon points="'+P[i]+'" fill="#EAD7A8" stroke="#A9864A" stroke-width="1.6" stroke-linejoin="round"/>'
        : '<polygon points="'+P[i]+'" style="fill:color-mix(in srgb,var(--akzent) 7%,transparent);stroke:var(--leise)" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 4" stroke-linejoin="round"/>'); }).join('');
      return h+'<g clip-path="url(#'+id+')"><path d="M26 104C44 84 40 52 70 44S120 60 140 40 190 44 206 96" fill="none" stroke="#8A5A2B" stroke-width="2.6" stroke-dasharray="5 5" stroke-linecap="round"/>'+
        '<path d="M40 30q4 -8 10 -4M40 30q-2 -9 -9 -7M40 30q-9 -2 -12 4M40 30q2 12 1 18" fill="none" stroke="#3F7D4E" stroke-width="2.4" stroke-linecap="round"/>'+
        '<path d="M96 30q6 -5 12 0t12 0M102 46q6 -5 12 0t12 0" fill="none" stroke="#3E8FA3" stroke-width="2.2" stroke-linecap="round"/>'+
        '<path d="M200 90l12 12m0 -12l-12 12" stroke="#C0392B" stroke-width="4" stroke-linecap="round"/></g>';
    },
    // Nest: Farnblätter als Fächer. Gelegte Blätter sind grün, fehlende blass. Das Ei ist verloren: in der Mitte steht nur sein Umriss,
    // bis alle Blätter liegen, dann liegt es darin.
    nest:function(teile){
      var n=teile.length, h=teile.map(function(t, i){ var w=n>1 ? -72+144*i/(n-1) : 0;
        return tg(t, i, '<image href="themen/dino/bilder/farnblatt.webp" x="58" y="-8" width="120" height="126" preserveAspectRatio="xMidYMax meet" transform="rotate('+zf(w)+' 118 118)" style="opacity:'+(t.an?1:.22)+(t.an?'':';filter:grayscale(1) brightness(1.6)')+'"/>'); }).join('');
      return h+'<path d="M50 104q68 44 136 0" fill="none" stroke="#6E4A26" stroke-width="15" stroke-linecap="round"/><path d="M54 110q64 34 128 -3M60 100q58 38 116 3M72 119q46 16 92 0M66 114q20 14 50 15" fill="none" stroke="#B08355" stroke-width="2.4" stroke-linecap="round"/>'+
        (n && teile.every(function(t){ return t.an; }) ? '<ellipse cx="118" cy="92" rx="19" ry="24" fill="#F4ECD6" stroke="#C9B98F" stroke-width="1.5"/><circle cx="110" cy="84" r="4.4" fill="#86A957"/><circle cx="125" cy="94" r="5.2" fill="#86A957"/><circle cx="114" cy="104" r="3.4" fill="#86A957"/><circle cx="126" cy="80" r="3" fill="#86A957"/>' : '<ellipse class="ei-fehlt" cx="118" cy="92" rx="19" ry="24" style="fill:color-mix(in srgb,var(--panel,var(--surface)) 70%,transparent);stroke:var(--leise)" stroke-width="1.8" stroke-dasharray="4 4"/>');
    },
    // Kessel: Was fehlt, steht als Umriss im Bogen darüber. Was drin ist, schwimmt im Kessel, in der Farbe seiner Zutat (wie auf Papier, UNICORN-374), die Flamme wächst mit.
    // Die Farben stehen in papier.json „zutaten.liste“ (Ritter) und gleich in spiel.html (ZUTAT_FARBEN, Skala).
    kessel:function(teile, id){
      var n=teile.length, an=teile.filter(function(t){ return t.an; }).length, s=.45+.55*an/Math.max(1,n), hinten=Math.ceil(n/2);
      var h='<defs><radialGradient id="'+id+'" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#FFD98A"/><stop offset="1" stop-color="#FF8A5B"/></radialGradient></defs>';
      h+='<g class="flamme" transform="translate(118 133) scale('+zf(s*100)/100+') translate(-118 -133)"><path d="M118 133c-12 0-17-8-13-16 3-5 7-7 7-13 5 4 7 8 6 12 3-4 3-8 2-12 8 5 13 12 12 18-1 7-7 11-14 11z" fill="#FF8A5B"/><path d="M118 133c-5 0-8-4-6-8 1-4 4-4 5-8 4 4 7 7 7 11 0 3-3 5-6 5z" fill="#FFD98A"/></g>'+
        '<ellipse cx="118" cy="62" rx="49" ry="13" fill="#3A3442"/><ellipse cx="118" cy="63" rx="43" ry="9.5" style="fill:color-mix(in srgb,#FF8A5B '+Math.round(20+40*an/Math.max(1,n))+'%,#26222D)"/>';
      h+=teile.map(function(t, i){
        if(t.an){ var r=i<hinten ? 0 : 1, c=r ? n-hinten : hinten, k=r ? i-hinten : i, x=118+(k-(c-1)/2)*(r ? 21 : 20), y=r ? 62 : 54;   // zwei Reihen auf der Suppe
          return tg(t, i, '<circle cx="'+zf(x)+'" cy="'+y+'" r="9.6" fill="'+(t.farbe||ZUTAT_FARBEN[i%ZUTAT_FARBEN.length])+'" stroke="#FFE7B0" stroke-width="1.5"/><circle cx="'+zf(x-3)+'" cy="'+(y-3)+'" r="2.4" fill="#FFFFFF" fill-opacity=".8"/>'); }
        var a=(n>1 ? -66+132*i/(n-1) : 0)*Math.PI/180;
        return tg(t, i, '<circle cx="'+zf(118+92*Math.sin(a))+'" cy="'+zf(66-52*Math.cos(a))+'" r="11" fill="none" style="stroke:var(--leise)" stroke-opacity=".7" stroke-width="1.6" stroke-dasharray="4 4"/>'); }).join('');
      return h+'<path d="M69 62c-3 36 13 58 49 58s52-22 49-58c-4 7.5-24 13-49 13s-45-5.5-49-13z" fill="#26222D"/><path d="M80 78c1 15 8 28 19 35" fill="none" stroke="#FFFFFF" stroke-opacity=".16" stroke-width="5" stroke-linecap="round"/>'+
        '<path d="M69 62c4 7.5 24 13 49 13s45-5.5 49-13" fill="none" stroke="#4A4354" stroke-width="3.4" stroke-linecap="round"/><path d="M69 70c-12-1-15 12-5 15M167 70c12-1 15 12 5 15" fill="none" stroke="#3A3442" stroke-width="5" stroke-linecap="round"/>';
    },
    // Keksdose (Detektiv): die rote Blechdose der Kommissarin (bilder/dose.webp) von oben, der Deckel liegt dahinter. Was zurück ist, ist ein Keks, sonst nur ein Umriss.
    keksdose:function(teile){
      var n=teile.length, mitte=n>5 ? 1 : 0, ring=n-mitte, punkte='', i;
      for(i=0;i<20;i++) punkte+='<circle cx="'+zf(100+59.5*Math.sin(i*Math.PI/10))+'" cy="'+zf(66-59.5*Math.cos(i*Math.PI/10))+'" r="1.5"/>';
      var h='<circle cx="164" cy="70" r="55" fill="#B93A2C" stroke="#7E2219" stroke-width="2"/><circle cx="164" cy="70" r="45" fill="none" stroke="#E9B44C" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>'+
        '<circle cx="100" cy="66" r="63.5" fill="#CF4636" stroke="#7E2219" stroke-width="2"/><g fill="#F0C060">'+punkte+'</g><circle cx="100" cy="66" r="55" fill="#4A423C" stroke="#8D8378" stroke-width="2"/>';
      return h+teile.map(function(t, i){ var w=(i-mitte)*2*Math.PI/Math.max(1,ring), innen=mitte && i===0, x=innen ? 100 : 100+36.5*Math.sin(w), y=innen ? 66 : 66-36.5*Math.cos(w);
        return tg(t, i, t.an ? '<circle cx="'+zf(x)+'" cy="'+zf(y)+'" r="16" fill="#D79A56" stroke="#8E5A2A" stroke-width="1.6"/><g fill="#4A2C17"><circle cx="'+zf(x-5)+'" cy="'+zf(y-5)+'" r="2.7"/><circle cx="'+zf(x+5)+'" cy="'+zf(y-2)+'" r="2.4"/><circle cx="'+zf(x-2)+'" cy="'+zf(y+7)+'" r="2.5"/><circle cx="'+zf(x+7)+'" cy="'+zf(y+7)+'" r="1.7"/></g>'
          : '<circle cx="'+zf(x)+'" cy="'+zf(y)+'" r="15" fill="none" stroke="#D8CDBF" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="4 4"/>'); }).join('');
    }
  };
  // Das ganze Zeichen als SVG; klasse für die Größe an der Stelle (Party-Kopf, Übersicht, „Geschafft“).
  function zeichen(form, teile, klasse){
    if(!ZEICHEN[form] || !teile || !teile.length) return '';
    var id='z'+form.charAt(0)+(++zeichenNr);
    return '<svg class="zeichen form-'+form+(klasse?' '+klasse:'')+'" viewBox="0 0 236 132" aria-hidden="true" data-teile="'+teile.length+'" data-an="'+teile.filter(function(t){ return t.an; }).length+'">'+ZEICHEN[form](teile, id)+'</svg>';
  }
  root.Party={einladungSatz:einladungSatz, schlussWeg:schlussWeg, FAHRPLAN_PAPIER:FAHRPLAN_PAPIER, ablaufen:ablaufen, materialVorwahl:materialVorwahl, nachRoute:nachRoute, hatKarten:hatKarten, kartenGesehen:kartenGesehen, schrittNr:schrittNr, stufe:stufe, stufeDa:stufeDa, stufeName:stufeName, stufeVorschlag:stufeVorschlag, stufeListen:stufeListen, STUFE_SATZ:STUFE_SATZ, tabletZiel:tabletZiel, schmuck:schmuck, partyTitel:partyTitel, zeichen:zeichen, zeichenForm:zeichenForm, zeichenStand:zeichenStand, selbstDruck:selbstDruck, selbstDa:selbstDa, spielMaterial:spielMaterial, stationWeg:stationWeg, selbstText:selbstText, papierMerken:papierMerken, papierDa:papierDa, wegGruppen:wegGruppen, stand:stand, anker:anker, selbstSuchen:selbstSuchen, zumGeraet:zumGeraet, planerText:planerText, FAHRPLAN:FAHRPLAN, VOR:VOR, NACH:NACH, fahrplanName:fahrplanName, schrittZahl:schrittZahl, materialListen:materialListen, materialWege:materialWege, selbstDinge:selbstDinge, wegZahlen:wegZahlen, materialVorschau:materialVorschau, materialStationen:materialStationen, materialJeVoll:materialJeVoll, materialWechsel:materialWechsel, materialName:materialName, materialAn:materialAn, aufbau:aufbau, material:material, materialStation:materialStation, abweichung:abweichung, fassung:fassung, materialFest:materialFest, figur:figur, geraet:geraet, partyWort:partyWort, themaText:themaText, druckFarben:druckFarben, einkaufOrt:einkaufOrt, einkaufGruppen:einkaufGruppen, vonZuHause:vonZuHause, kreide:kreide, kreideText:kreideText, packHaken:packHaken, packSetzen:packSetzen, packStand:packStand, einerBeiGruppe:einerBeiGruppe, vorOrt:vorOrt, treffpunkt:treffpunkt, tourVersatz:tourVersatz, tourUhr:tourUhr, dauer:dauer, abholVorschlag:abholVorschlag, abholen:abholen, genitiv:genitiv, antwortBis:antwortBis, besorgen:besorgen, preisText:preisText, wofuerVon:wofuerVon, vorbereitungsListe:vorbereitungsListe, wegeSummen:wegeSummen, basteln:basteln, artikelWahl:artikelWahl, imKorb:imKorb, einkaufSumme:einkaufSumme, euro:euro, warenkorbLink:warenkorbLink, lesen:lesen, plan:plan, fremd:fremd, eigeneGesichert:eigeneGesichert, eigeneZurueck:eigeneZurueck, eigenerSchluessel:eigenerSchluessel, speichern:speichern, loeschen:loeschen, planLoeschen:planLoeschen, planZurueck:planZurueck, variante:variante, datum:datum, tageBis:tageBis, uhr:uhr, datumText:datumText, aufgaben:aufgaben, naechste:naechste, abhaken:abhaken, einkauf:einkauf, ics:ics, code:code, decode:decode, spielLink:spielLink, vorausgeherLink:vorausgeherLink, einladungsLink:einladungsLink, einladungsDaten:einladungsDaten, dankeLink:dankeLink, planKern:planKern, ausLinkUebernehmen:ausLinkUebernehmen, gaesteHinweis:gaesteHinweis, routeSchluessel:routeSchluessel, probeStand:probeStand, aufwand:aufwand, zusatzZeiten:zusatzZeiten};
})(this);
