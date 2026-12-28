// Übersicht, Baustein „meine“: Seite „Meine Abenteuer“ (#/meine, UNICORN-429).
// Vier Abschnitte in dieser Reihenfolge: „Läuft“ (Party, Schnellstart oder Wichtel, mit Fortschritt und einem Hauptknopf), „Entwürfe“
// (Route ohne Party, kleine Karte mit Papierkorb, UNICORN-441), „Gemerkt“, „Geschafft“. Leere Abschnitte fehlen, gibt es gar nichts: ein Satz.
// Jedes Abenteuer steht hier genau einmal. Stand, Zählung und „Weiter“ kommen aus Party.stand und WichtelKern.stand (G1):
// „Läuft“ nimmt dieselben Karten wie „Weitermachen“ (wmSchatzsuche, wmWichtel aus ueb-karte.js).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei nach ueb-start.js.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'meine-1':
    '.ma section{margin:0 0 26px;max-width:720px}\n'+
    '.ma h2{font-size:1.15rem;margin:0 0 10px}\n'+
    '.ma .m-laeuft{display:flex;flex-direction:column;gap:14px}\n'+
    '.ma .m-zeile{display:flex;align-items:center;gap:10px;border-radius:10px;background:var(--karte);padding:6px 10px 6px 6px;margin:0 0 8px}\n'+
    '.ma .m-zeile .zeile{flex:1;min-width:0;padding:6px}\n'+
    '.ma .m-zeile .zeile:hover{background:none}\n'+
    '.ma .m-zeile .knopf{flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px}\n'+
    '.ma .zeile b,.ma .zeile span{white-space:normal}\n'+
    '.ma .m-nichts{color:var(--leise);font-size:1.05rem;margin:0 0 16px}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], esc=U.esc, km=U.km, party=U.party, plan=U.plan, partyName=U.partyName, merkliste=U.merkliste, verfuegbar=U.verfuegbar, hatTour=U.hatTour, geschafft=U.geschafft;
  function zeile(t, unter, knopf, ziel, kopfZiel){
    return '<div class="m-zeile" data-welt="'+t.id+'"><a class="zeile" href="'+esc(kopfZiel)+'"><img src="'+t.cover+'" alt="" loading="lazy"><div class="txt"><b>'+esc(t.titel)+'</b><span>'+esc(unter)+'</span></div></a>'+
      (knopf ? '<a class="knopf klein" data-welt="'+t.id+'" href="'+esc(ziel)+'" aria-label="'+esc(t.titel)+': '+esc(knopf)+'">'+esc(knopf)+'</a>' : '')+'</div>';
  }
  function abschnitt(titel, inhalt){ return inhalt ? '<section aria-label="'+titel+'"><h2>'+titel+'</h2>'+inhalt+'</section>' : ''; }
  // Was in welchen Abschnitt gehört. Ein Abenteuer kommt genau einmal vor: Läuft vor Entwurf vor Geschafft vor Gemerkt.
  function gruppen(){
    var laeuft=U.begonnen().filter(function(t){ return t.id==='wichtel' || !!party(t.id) || (plan(t.id)||{}).weg==='schnell'; }), schon=laeuft.slice();
    var entwuerfe=U.THEMEN.filter(function(t){ return verfuegbar(t) && hatTour(t) && U.planOffen(t.id) && !party(t.id) && schon.indexOf(t)<0; }); schon=schon.concat(entwuerfe);
    var fertig=U.THEMEN.filter(function(t){ return verfuegbar(t) && geschafft(t) && schon.indexOf(t)<0; }); schon=schon.concat(fertig);
    var ml=merkliste(), gemerkt=U.THEMEN.filter(function(t){ return ml.indexOf(t.id)>=0 && schon.indexOf(t)<0; });
    return {laeuft:laeuft, entwuerfe:entwuerfe, gemerkt:gemerkt, geschafft:fertig};
  }
  function meineZeigen(){
    var g=gruppen(), h='';
    h+=g.laeuft.length ? '<section class="m-laeuft" aria-label="Läuft"><h2>Läuft</h2>'+g.laeuft.map(function(t){ return t.id==='wichtel' ? U.wmWichtel(t) : U.wmSchatzsuche(t); }).join('')+'</section>' : '';
    // Entwürfe als kleine Karte aus ueb-karte.js (UNICORN-441): Stand-Zeile „Entwurf, Route …“, „Party anlegen“ und Papierkorb wie überall
    h+=abschnitt('Entwürfe', g.entwuerfe.map(function(t){ return window.Karte && Karte.klein && Karte.entwurf(t) ? Karte.klein(t) :
      zeile(t, (plan(t.id).strecke ? 'Route '+km(plan(t.id).strecke) : 'Drinnen')+', noch keine Party', Party.nachRoute(t.id).text, Party.nachRoute(t.id).ziel, 'planer.html?thema='+t.id); }).join(''));
    h+=abschnitt('Gemerkt', g.gemerkt.map(function(t){
      return zeile(t, t.alter+(verfuegbar(t) ? (t.preis ? ' · '+t.preis : '') : ' · bald verfügbar'), '', '', '#/abenteuer/'+t.id); }).join(''));
    h+=abschnitt('Geschafft', g.geschafft.map(function(t){ var pa=t.id==='wichtel' ? null : party(t.id), st=U.standVon(t);   // Zeile, Knopf und Ziel aus dem Stand (G1): Schnellstart „Ausdrucken“, sonst „Ansehen“ (UNICORN-495)
      return zeile(t, pa ? partyName(pa)+' · gefeiert' : st.text, pa ? 'Ansehen' : st.weiter.text, st.weiter.ziel, st.weiter.ziel); }).join(''));
    if(!h) h='<p class="m-nichts">Noch nichts angefangen. Eure Partys stehen hier, sobald ihr eine plant.</p><a class="pille voll" href="#/alle">Abenteuer aussuchen</a>';
    $('haupt').innerHTML='<div class="seite-m ma"><h1>Meine Abenteuer</h1>'+h+'</div>';
    if(U.fahrplanStellen) U.fahrplanStellen();
  }
  return {meineZeigen:meineZeigen, meineGruppen:gruppen};
});
