// Übersicht, Baustein „start“: Startseite am Rechner und am Handy (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON, suche, filter, bibFilter) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'start-1':
    '/* Start */\n'+
    '.inhalt{padding:20px 24px 40px}\n'+
    '.gruss{font-size:1.9rem;font-weight:800;margin:4px 0 14px}\n'+
    '.nur-hier{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--raum-3);margin:0 0 18px}\n'+
    '.nur-hier span{flex:1 1 240px;min-width:0;color:var(--leise)} .nur-hier b{display:block;color:var(--text)}\n'+
    '.handy .nur-hier{margin:0}\n'+
    'h2.abschnitt{font-size:1.45rem;margin:30px 0 14px}',
  'start-2':
    '/* Produkt der Saison vorn (UNICORN-146): kommt aus themen/index.json „saison“, ohne Eintrag keine Kachel */\n'+
    '.saison{display:flex;gap:14px;align-items:center;text-decoration:none;color:var(--text);background:var(--karte);border:1px solid var(--linie);border-radius:14px;padding:12px;margin:0 0 20px;min-width:0}\n'+
    '.saison:hover{background:var(--hover)}\n'+
    '.saison img{width:84px;height:112px;object-fit:cover;object-position:50% 30%;border-radius:10px;flex:0 0 84px;display:block}\n'+
    '.saison .s-text{min-width:0;flex:1}\n'+
    '.saison .on-stand{margin:-6px 0 10px}\n'+
    '.saison b{display:block;font-size:1.15rem}\n'+
    '.saison .s-zeile{display:block;color:var(--leise);font-size:.95rem;margin:2px 0 8px}\n'+
    '.saison .s-stand{display:block;color:var(--text);font-weight:600;font-size:.95rem;margin:-4px 0 10px}\n'+
    '.saison .s-unten{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n'+
    '.saison .s-knopf{background:var(--akzent);color:var(--auf-akzent);border-radius:999px;padding:7px 16px;font-weight:600;font-size:.92rem}\n'+
    '.saison small{color:var(--leise);font-size:.8rem}',
  'start-3':
    '/* Handy-Start: eigene Party zuerst, dann das spielbare Abenteuer groß */\n'+
    '.handy{display:none}\n'+
    '@media (max-width:640px){\n'+
    '  .inhalt:not(.sucht) .handy{display:flex;flex-direction:column;gap:18px}\n'+
    '  .inhalt:not(.sucht) .desk{display:none}\n'+
    '}\n'+
    '.meine{background:radial-gradient(130% 90% at 50% 0,color-mix(in srgb,var(--akzent) 28%,transparent),transparent 70%),linear-gradient(130deg,var(--schein,#2B2147),var(--schein-tief,#1F1929));border-radius:22px;padding:14px 16px 16px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--akzent) 22%,transparent)}\n'+
    '.meine:not([data-welt="einhorn"]){--leise:color-mix(in srgb,var(--text) 80%,var(--rand))}   /* Nebentext bleibt auf dem farbigen Schein lesbar (C2) */\n'+
    '.m-oben{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}\n'+
    '.m-oben h2{margin:0;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--leise)}\n'+
    '.m-status{background:color-mix(in srgb,var(--akzent) 20%,transparent);color:var(--text);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800;white-space:nowrap}\n'+
    '.m-status.gut{background:var(--gut);color:var(--auf-gut)}\n'+
    '.m-kopf{display:flex;gap:14px;align-items:center;text-decoration:none;color:inherit}',
  'start-4':
    '.weitermachen>h2,.noch-mehr>h2{font-size:1.15rem;margin:0 0 12px}',
  'start-5':
    '.neu{display:flex;align-items:center;gap:12px;background:var(--karte);border:1px solid var(--linie);border-radius:var(--ecke-karte);padding:10px 12px 10px 10px;margin:0 0 10px}\n'+
    '.noch-mehr .neu>a.neu-text{flex:1 1 auto;display:flex;align-items:center;gap:12px;min-width:0;min-height:44px;text-decoration:none;color:inherit}\n'+
    '.noch-mehr .neu img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:0 0 auto;filter:none}\n'+
    '.neu b{display:block;font-size:1rem}\n'+
    '.noch-mehr .neu b{white-space:normal;overflow:visible;line-height:1.25;overflow-wrap:break-word}   /* ganzer Name, zweizeilig (UNICORN-380) */\n'+
    '.neu-text>span>span{display:block;color:var(--leise);font-size:.85rem;line-height:1.3}\n'+
    '.noch-mehr .neu .knopf{flex:0 0 auto}\n'+
    '.desk .weitermachen{margin:0 0 18px}\n'+
    '.g-zeile{display:flex;align-items:center;gap:12px;min-height:44px;padding:8px 10px;margin:0 0 8px;border-radius:14px;background:var(--karte);border:1px solid var(--linie);color:inherit;text-decoration:none}\n'+
    '.g-zeile .m-bogen{width:56px;height:31px;flex:none;margin:0;color:var(--leise)}\n'+
    '.g-zeile b{display:block;color:var(--text)}.g-zeile span span{display:block;color:var(--leise);font-size:.88rem}\n'+
    '.m-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}\n'+
    '.m-chips span{background:var(--mulde,rgba(0,0,0,.28));border-radius:999px;padding:4px 11px;font-size:.84rem;color:var(--text-weich,#D9D2E8);white-space:nowrap}\n'+
    '.m-kopf b{display:block;font-size:1.3rem;line-height:1.15;margin-bottom:3px}\n'+
    '.meine .unter0{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.m-weiter{display:flex;align-items:center;justify-content:center;min-height:52px;font-size:1.05rem;margin-top:14px}\n'+
    '.meine .dran0{margin-top:10px;background:var(--mulde,rgba(0,0,0,.25));border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:.92rem;min-height:48px;text-decoration:none;color:inherit}\n'+
    '.meine .dran0 em{font-style:normal;color:var(--leise)}\n'+
    '.meine .dran0 svg{width:20px;height:20px;color:var(--akzent);flex:0 0 auto}\n'+
    '.kompakt{display:flex;align-items:center;gap:10px;background:var(--karte);border-radius:16px;padding:10px 12px 10px 10px}\n'+
    '.reihe-bald .kompakt a{flex:1;display:flex;align-items:center;gap:12px;min-width:0;text-decoration:none;color:inherit}\n'+
    '.reihe-bald .kompakt img{width:72px;height:72px;border-radius:12px;filter:none;flex:0 0 auto}\n'+
    '.reihe-bald .kompakt b{display:block;font-size:1.02rem;margin:0;white-space:normal;color:var(--text)}\n'+
    '.reihe-bald .kompakt span span{display:block;color:var(--leise);font-size:.84rem;line-height:1.3}\n'+
    '.kompakt .probeknopf{border-color:var(--leise);color:var(--text)}\n'+
    '.bald-unter{margin:-6px 0 12px;color:var(--leise);font-size:.9rem}\n'+
    '.meinung-karte{margin:26px 0 6px;padding:18px 16px;border-radius:20px;background:var(--karte);text-align:center}\n'+
    '.meinung-karte b{display:block;font-size:1.1rem}\n'+
    '.meinung-karte span{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.mk-sterne{display:flex;justify-content:center;gap:2px;margin:8px 0 6px}\n'+
    '.mk-sterne button{width:52px;height:52px;padding:5px;border:0;background:none;color:color-mix(in srgb,var(--leise) 35%,var(--karte));border-radius:14px;cursor:pointer;transition:transform var(--dauer-kurz),color var(--dauer-kurz)}\n'+
    '.mk-sterne button.an{color:var(--stern,#FFD166)}\n'+
    '.mk-sterne button:hover,.mk-sterne button:focus-visible{color:var(--stern,#FFE3A1)}\n'+
    '.mk-sterne button:active{transform:scale(1.15)}\n'+
    '.mk-sterne svg{display:block;width:100%;height:100%}\n'+
    '.desk .meinung-karte{max-width:420px}\n'+
    '.buehne{border-radius:18px;overflow:hidden;background:linear-gradient(180deg,color-mix(in srgb,var(--farbe,#7C5BD6) var(--anteil-oben,100%),var(--panel)),var(--buehne-tief,#2A2140))}\n'+
    '.buehne .b-oben{display:flex;gap:14px;align-items:center;padding:14px 14px 0}\n'+
    '.buehne .b-oben > a{flex:0 0 auto}\n'+
    '.buehne .b-oben img{width:112px;height:112px;border-radius:14px;object-fit:cover;display:block}\n'+
    '.buehne .b-text{min-width:0}\n'+
    '.buehne .b-unten{padding:12px 14px 14px}\n'+
    '.start-k{font-size:1.15rem;margin:4px 0 -8px}.start-k span{color:var(--leise);font-size:.85rem;font-weight:400;margin-left:6px}\n'+
    '.buehne .frei{background:var(--gut);color:var(--auf-gut);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800}\n'+
    '.buehne .frei.vorerst{background:transparent;color:var(--text);box-shadow:inset 0 0 0 1.5px var(--gut)}\n'+
    '.buehne{color:var(--text)}.buehne h1{font-size:1.35rem;line-height:1.1;margin:6px 0 4px}\n'+
    '.buehne p{margin:0;color:var(--text-weich,#E2DAF2);font-size:.92rem;line-height:1.35}\n'+
    '.buehne .knoepfe{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n'+
    '.buehne .voll{min-height:48px;display:inline-flex;align-items:center}\n'+
    '.probeknopf{width:48px;height:48px;border-radius:50%;border:1.5px solid var(--text-weich,#E2DAF2);background:none;display:grid;place-items:center;flex:0 0 auto}\n'+
    '.probeknopf svg{width:20px;height:20px}',
  'start-6':
    '.buehne .klein0{color:var(--text-weich,#E2DAF2);font-size:.85rem}\n'+
    '.reihe-bald h2{font-size:1.15rem;margin:6px 0 12px}\n'+
    '.reihe-bald .band{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x mandatory}\n'+
    '.reihe-bald a{flex:0 0 130px;text-decoration:none;scroll-snap-align:start}\n'+
    '.reihe-bald img{width:130px;height:130px;border-radius:10px;display:block;filter:saturate(.6) brightness(.75)}\n'+
    '.reihe-bald b{display:block;font-size:.9rem;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
    '.reihe-bald span{color:var(--leise);font-size:.8rem}\n'+
    /* Startseite mit einer großen Karte (UNICORN-430): nächste Party groß, Weg mit Haken, „Auch angefangen“, „Noch mehr Abenteuer“, „Wer feiert als Nächstes?“ */
    '.start-neu{display:flex;flex-direction:column;gap:28px}\n'+
    '.start-neu a:focus-visible,.start-neu button:focus-visible{outline:3px solid var(--text);outline-offset:2px;border-radius:12px}\n'+
    '.start-neu .weitermachen{margin:0}.wm.sn-held{padding:0;margin:0;border:0}\n'+
    '.start-neu .auch .klein-karte{margin:0}\n'+   // Umbruch am Handy steht im Baustein (app/ueb-karte.js, UNICORN-443)
    '.start-neu .auch .klein-karte .knopf{background:none;color:var(--akzent);border:1.5px solid var(--akzent);padding:0 18px}\n'+
    '.sn-held{position:relative;border-radius:18px;overflow:hidden;background:radial-gradient(90% 140% at 85% 0%,var(--schein-karte,color-mix(in srgb,var(--akzent-tief) 55%,var(--karte))) 0%,var(--karte) 62%)}\n'+
    '.sn-held .h-oben{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px;padding:26px 32px 0}\n'+
    '.sn-held .h-text{display:flex;flex-direction:column;gap:16px;padding-bottom:24px;min-width:0}\n'+
    '.sn-held h2{margin:0;font-size:clamp(1.7rem,4.4vw,2.7rem);line-height:1.06;font-weight:900;letter-spacing:-.01em;overflow-wrap:anywhere}\n'+
    '.sn-held .h-wann{margin:6px 0 0;color:var(--leise)}\n'+
    '.sn-held .h-als{margin:0;max-width:460px}.sn-held .h-als b{display:block;font-size:1.2rem;font-weight:800}.sn-held .h-als span{color:var(--leise)}\n'+
    '.sn-held .wm-stand{display:block;font-size:.9rem;color:var(--leise)}\n'+
    '.sn-held .h-gaeste{display:block;font-size:.9rem;color:var(--leise)}\n'+
    '.sn-held .wm-kopf{display:block;min-width:0;text-decoration:none}.start-neu .on-stand{display:block}\n'+
    '.sn-held .h-knoepfe{display:flex;flex-wrap:wrap;gap:10px;align-items:center}\n'+
    '.sn-held .h-knoepfe .knopf{box-sizing:border-box;min-height:52px;margin:0;padding:0 26px}   /* .m-weiter bringt sonst 14 px Abstand oben mit (UNICORN-441) */\n'+
    '.sn-held .h-knoepfe .h-party{background:none;color:var(--text);border:1.5px solid var(--rand)}\n'+
    '.sn-held .h-reihe{display:flex;gap:10px;align-items:center}\n'+   // „Party öffnen“ und Papierkorb (UNICORN-491), am Handy zusammen eine Zeile
    '.sn-held .h-fig{width:clamp(120px,22vw,260px);align-self:end;display:block;margin-bottom:-6px;object-fit:contain}\n'+
    '.sn-held .weg{background:color-mix(in srgb,var(--bg) 70%,transparent);padding:16px 14px 12px}\n'+
    '.weg ol{position:relative;list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));overflow:visible}\n'+   // hier rollt nichts; „auto“ aus .fahrplan schnitt den Ring um den aktuellen Schritt oben ab (UNICORN-513)
    '.weg ol::before,.weg ol::after{content:"";position:absolute;top:21px;left:calc(50% / var(--n));height:0;border-top:3px dotted var(--rand);right:calc(100% / var(--n))}\n'+   // endet vor dem Zeichen, statt durch es hindurch zu laufen
    '.weg ol::after{border-top:4px solid var(--akzent);right:auto;width:calc((100% - 100% / var(--n)) * var(--bis))}\n'+
    '.weg li{position:relative;z-index:1;min-width:0;display:flex;justify-content:center}\n'+
    '.weg .fp{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:44px;min-width:44px;max-width:100%;padding:0;hyphens:auto;text-decoration:none;color:var(--leise);font-size:.82rem;font-weight:600;text-align:center}\n'+
    '.weg .fp i{font-style:normal;flex:none;display:grid;place-items:center;width:36px;height:36px;margin-top:4px;box-sizing:border-box;border-radius:50%;background:var(--karte);border:2px solid var(--rand);color:var(--text);font-weight:800}\n'+
    '.weg .fp i svg{width:18px;height:18px}\n'+
    '.weg .fp.fertig{color:var(--text)}.weg .fp.fertig i{background:var(--akzent);border-color:var(--akzent);color:var(--auf-akzent)}\n'+
    '.weg .fp.dran{color:var(--akzent);font-weight:800}.weg .fp.dran i{width:44px;height:44px;margin-top:0;background:var(--akzent);border-color:var(--akzent);color:var(--auf-akzent);box-shadow:0 0 0 5px color-mix(in srgb,var(--akzent) 28%,transparent)}\n'+
    '.weg .fp.ziel i{width:100%;max-width:52px;height:44px;margin-top:0;border:0;background:none;border-radius:0}\n'+
    '.weg .fp.ziel i svg{width:100%;height:30px}.weg .fp.ziel.grau i svg{filter:var(--zeichen-grau,grayscale(1) brightness(1.3));opacity:.85}\n'+
    '.weg .fp-stand{display:none}\n'+
    '.weg .wl{display:block;max-width:100%;overflow-wrap:anywhere;line-height:1.15}\n'+
    '.weg .sr,.start-neu .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n'+
    '.start-neu h2.sn-titel{margin:0 0 12px;font-size:1.35rem;font-weight:800}\n'+
    '.start-neu .sn-kopf{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px}.start-neu .sn-kopf h2{margin:0}\n'+
    '.start-neu .sn-alle{min-height:44px;display:inline-flex;align-items:center;font-weight:700;color:var(--text);white-space:nowrap;flex:none}\n'+   // einzeilig (UNICORN-443)
    '.start-neu .auch .kk-liste{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:14px}\n'+
    '.sn-wer{position:relative;border-radius:18px;overflow:hidden;background:var(--karte);display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:0 20px;padding:0 24px 0 32px}\n'+
    '.sn-wer .w-text{padding:30px 0}.sn-wer h2{margin:0;font-size:clamp(1.7rem,4.4vw,2.7rem);line-height:1.06;font-weight:900}\n'+
    '.sn-wer p{margin:10px 0 18px;max-width:520px;color:var(--leise)}\n'+
    '.sn-wer .w-wahl{display:flex;flex-wrap:wrap;gap:16px 32px}.sn-wer .w-gruppe{display:flex;flex-direction:column;gap:8px}.sn-wer .w-gruppe b{font-size:.95rem}\n'+
    '.sn-wer .w-gruppe div{display:flex;flex-wrap:wrap;gap:8px}\n'+
    '.sn-wer .chip{min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid var(--rand);background:none;color:var(--text);font:inherit;font-size:.95rem;font-weight:700;cursor:pointer}\n'+
    '.sn-wer .chip[aria-pressed="true"]{background:var(--text);color:var(--bg);border-color:var(--text)}\n'+
    '.sn-wer .w-fig{align-self:end;height:220px;min-width:0;overflow:hidden;display:flex;justify-content:flex-end;align-items:flex-end;gap:0}\n'+
    '.sn-wer .w-fig img{flex:0 1 auto;min-width:0;max-width:34%;max-height:88%;object-fit:contain;object-position:bottom;margin-left:-6%}.sn-wer .w-fig img:nth-child(2){max-height:100%;position:relative;z-index:1}\n'+
    '.start-neu .sn-nichts{color:var(--leise)}\n'+
    '@media (max-width:640px){\n'+
    '  .start-neu{gap:22px}\n'+
    '  .sn-held .h-oben{grid-template-columns:minmax(0,1fr) 76px;padding:18px 16px 0;gap:8px}.sn-held .h-text{gap:12px;padding-bottom:16px}\n'+
    '  .sn-held h2{font-size:1.6rem}.sn-held .h-fig{width:76px;align-self:start;margin:0}\n'+
    '  .sn-held .wm-stand{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n'+
    '  .sn-held .h-knoepfe{flex-direction:column;margin-right:-84px}.sn-held .h-knoepfe .knopf{width:100%;box-sizing:border-box;min-height:48px}.sn-held .h-reihe{width:100%}.sn-held .h-reihe .knopf{flex:1;width:auto}.sn-held .h-reihe .wm-weg{flex-basis:48px;min-width:48px;min-height:48px}\n'+
    '  .sn-held .weg{padding:10px 10px 8px}.weg .fp.ziel i{max-width:min(36px,9vw)}\n'+
    '  .weg .wl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n'+
    '  .weg .fp-stand{display:block;margin:0 0 6px 8px;font-size:.85rem;color:var(--leise)}\n'+
    '  .weg .fp i{width:30px;height:30px;font-size:.85rem}.weg .fp.dran i{width:38px;height:38px}\n'+
    '  .sn-wer{grid-template-columns:1fr;padding:0 18px}.sn-wer .w-text{padding:22px 0}.sn-wer .w-fig{display:none}\n'+
    '}'
});
(window.UebTeile=window.UebTeile||[]).push(function(U){
  'use strict';
  var $=U['$'], BOGENFARBEN=U.BOGENFARBEN, PLAY=U.PLAY, begonnen=U.begonnen, esc=U.esc, fahrplan=U.fahrplan, fahrplanStellen=U.fahrplanStellen, figurReihe=U.figurReihe, figuren=U.figuren, geschafft=U.geschafft, hatTour=U.hatTour, jetztHtml=U.jetztHtml, kachel=U.kachel, leerHtml=U.leerHtml, lies=U.lies, miniBogen=U.miniBogen, mitFahrplan=U.mitFahrplan, onStand=U.onStand, party=U.party, partyName=U.partyName, passt=U.passt, preisKlasse=U.preisKlasse, probeName=U.probeName, produktHtml=U.produktHtml, sichtbar=U.sichtbar, stand=U.stand, standVon=U.standVon, thema=U.thema, verfuegbar=U.verfuegbar, weitermachenHtml=U.weitermachenHtml, zeigen=U.zeigen, ziel=U.ziel;
  function saisonKarte(){ var x=U.SAISON, tw=x && x.welt && thema(x.welt); if(tw && geschafft(tw)) return '';   // geschafft steht schon unter „Geschafft“ (UNICORN-495)
    return mitFahrplan(saisonHtml(), tw && verfuegbar(tw) ? tw : null); }
  // Noch nicht begonnen: eine Zeile je Abenteuer (Bild, Titel, eine Zeile, ein Knopf). Geschaffte stehen nur unter „Geschafft“.
  function neuZeile(t){
    var knopf=t.ziel ? 'Ansehen' : 'Route planen', wohin=(U.SAISON && U.SAISON.welt===t.id && U.SAISON.ziel) || t.ziel || ziel(t.id);   // in der Saison auf die Landingpage wie die Saison-Kachel
    return '<div class="neu" data-welt="'+t.id+'"><a class="neu-text" href="#/abenteuer/'+t.id+'"><img src="'+t.cover+'" alt="" loading="lazy"><span style="min-width:0"><b>'+esc(t.titel)+'</b>'+
      '<span>'+esc(t.alter)+(t.preis?' · '+esc(t.preis):'')+'</span>'+onStand(t)+'</span></a>'+
      '<a class="knopf klein" data-welt="'+t.id+'" href="'+esc(wohin)+'" aria-label="'+esc(t.titel)+': '+knopf+'">'+knopf+'</a></div>';
  }
  function nochMehrHtml(wm){
    var l=U.THEMEN.filter(function(t){ return verfuegbar(t) && wm.indexOf(t)<0 && !geschafft(t); }); if(!l.length) return '';
    return '<section class="reihe-bald noch-mehr" aria-label="Abenteuer"><h2>'+(wm.length?'Noch mehr Abenteuer':'Jetzt spielbar')+'</h2>'+l.map(neuZeile).join('')+'</section>';
  }
  // Das Abenteuer der Saison-Kachel steht nicht noch einmal im Katalog, solange die Saison läuft (UNICORN-183, COO 25.11.).
  // Beim Suchen ist die Saison-Kachel weg, dann steht es wieder in der Liste.
  function inSaison(t){ return !!(U.SAISON && !U.suche && U.SAISON.welt===t.id); }
  function saisonHtml(){
    var x=U.SAISON; if(!x || U.suche) return '';
    var tw=x.welt && thema(x.welt), st=tw && verfuegbar(tw) ? stand(tw) : '';   // Stand aus der Katalog-Kachel wandert hierher
    // Schon begonnen (Stand mit Schritt > 0)? Dann direkt auf die eigene Seite statt in die Werbung (UNICORN-204)
    var ziel=x.ziel; if(x.zielMitStand && x.stand && !(tw && geschafft(tw))){ try{ var w=JSON.parse(localStorage.getItem(x.stand)); if(w && +w.schritt>0) ziel=x.zielMitStand; }catch(e){} }
    var drin=ziel!==x.ziel;   // schon begonnen: Knopf „Weiter“ statt „Ansehen“
    return '<a class="saison"'+(x.welt?' data-welt="'+esc(x.welt)+'"':'')+' href="'+esc(ziel)+'">'+(x.bild?'<img src="'+esc(x.bild)+'" alt="">':'')+
      '<span class="s-text"><b>'+esc(x.titel)+'</b><span class="s-zeile">'+esc(x.zeile||'')+'</span>'+
      (st?'<span class="s-stand">'+esc(st)+'</span>':'')+(tw && verfuegbar(tw) ? onStand(tw) : '')+
      '<span class="s-unten"><span class="s-knopf">'+esc(drin?'Weiter':(x.knopf||'Ansehen'))+'</span>'+(x.klein?'<small>'+esc(x.klein)+'</small>':'')+'</span></span></a>';
  }
  function startZeigen(){
    var h=new Date().getHours(), gruss=h<11?'Guten Morgen':h<18?'Hallo':'Guten Abend';
    var art=U.suche ? '' : neuArt();   // UNICORN-430: eine große Karte für die nächste Party, sonst „Wer feiert als Nächstes?“
    if(art){
      $('haupt').innerHTML='<div class="inhalt"><div class="handy">'+neuHtml(art, true)+'</div><div class="desk"><p class="gruss">'+gruss+'</p>'+geraetHinweis()+neuHtml(art)+'</div></div>';
      fahrplanStellen(); return;
    }
    var wm=U.suche ? [] : begonnen();   // „Weitermachen“ oben, auch am Rechner (UNICORN-347); diese stehen nicht noch einmal darunter
    var spielbar=U.THEMEN.filter(function(t){ return verfuegbar(t) && hatTour(t) && sichtbar(t) && !inSaison(t) && wm.indexOf(t)<0; });   // je Schatzsuche eine Karte mit Fahrplan (UNICORN-287)
    var l=U.THEMEN.filter(passt).filter(function(t){ return !inSaison(t); }), da=l.filter(verfuegbar), bald=l.filter(function(t){ return !verfuegbar(t); });
    var chips=U.filterWahl();
    $('haupt').innerHTML='<div class="inhalt'+(U.suche?' sucht':'')+'">'+handyHtml()+'<div class="desk">'+
      '<p class="gruss">'+gruss+'</p>'+geraetHinweis()+weitermachenHtml(wm)+(U.SAISON && wm.indexOf(thema(U.SAISON.welt))>=0 ? '' : saisonKarte())+
      (!U.suche ? spielbar.map(produktHtml).join('')+geschafftHtml() : '')+
      (l.length?'<h2 class="abschnitt">Alle Abenteuer</h2>':'')+
      '<div class="chips" style="margin:0 0 18px">'+chips.map(function(c){ return '<button class="chip" data-f="'+c[0]+'" aria-pressed="'+(U.filter===c[0])+'">'+c[1]+'</button>'; }).join('')+'</div>'+
      (l.length?'<div class="kacheln">'+da.concat(bald).map(kachel).join('')+'</div>':'')+
      (!l.length?leerHtml('suche-weg', 'Nichts gefunden', U.suche ? 'Zu „'+$('suche').value.trim()+'“ gibt es noch kein Abenteuer.' : 'Zu diesem Filter gibt es noch kein Abenteuer.', 'Alle Abenteuer zeigen'):'')+
      (!U.suche && U.filter==='alle'?'<h2 class="abschnitt">Figuren</h2>'+figurReihe(figuren()):'')+
      '<div class="mobil-jetzt" style="margin-top:30px">'+jetztHtml()+'</div>'+
      (!U.suche?meinungKarte():'')+
    '</div></div>';
    fahrplanStellen();
  }
  // Abgemeldet, aber Eigenes auf dem Gerät (UNICORN-296): sagen, wo es liegt, und das Sichern anbieten.
  function geraetHinweis(){
    if(!window.Konto || !Konto.nurHier || !Konto.nurHier()) return '';
    return '<div class="hinweis nur-hier" role="note"><span><b>Nur auf diesem Gerät</b> Ihr seid nicht angemeldet. Was ihr hier seht, liegt nur in diesem Browser.</span>'+
      '<button type="button" class="knopf klein leer" data-nur-hier>Anmelden und sichern</button></div>';
  }
  function handyHtml(){
    var h=geraetHinweis(), wm=begonnen(), gl=U.THEMEN.filter(function(x){ return verfuegbar(x) && geschafft(x); });
    // Begonnen oder geschafft (UNICORN-347, Muster HPM-14): oben „Weitermachen“, dann was noch nicht gespielt ist, dann „Geschafft“.
    if(wm.length || gl.length) return '<div class="handy">'+h+weitermachenHtml(wm, true)+nochMehrHtml(wm)+geschafftHtml()+baldUndFiguren()+'</div>';
    // Nichts begonnen, nichts geschafft: Startseite wie bisher (Zustand „leer“)
    h+=saisonKarte();   // ganz vorn
    var t=U.THEMEN.filter(verfuegbar).filter(hatTour)[0];
    if(t){
      // kompakt (UNICORN-128): nimmt nicht mehr den ganzen Bildschirm ein; „Jetzt spielbar · 1 Abenteuer“ und „Bald“ direkt darunter zeigen, dass es das eine ist
      var anzahl=U.THEMEN.filter(verfuegbar).filter(function(x){ return !inSaison(x); }).length;   // Saison-Abenteuer steht oben in der Saison-Kachel, zählt hier nicht (UNICORN-214)
      h+='<h2 class="start-k">Jetzt spielbar'+(anzahl>1?' <span>'+anzahl+' Abenteuer</span>':'')+'</h2>'+
        '<section class="buehne" data-welt="'+t.id+'" style="--farbe:'+esc(t.farbe||'#7C5BD6')+'"><div class="b-oben"><a href="#/abenteuer/'+t.id+'" aria-label="'+esc(t.titel)+': mehr erfahren"><img src="'+t.cover+'" alt=""></a><div class="b-text">'+
        (t.preis?'<span class="frei'+(preisKlasse(t)===' vorerst'?' vorerst':'')+'">'+esc(t.preis)+'</span>':'')+'<h1>'+esc(t.titel)+'</h1><p>'+esc(t.untertitel)+'. '+esc(t.alter)+', '+(t.orte.indexOf('draussen')>=0?'ab eurer Haustür.':'in der Wohnung.')+'</p></div></div>'+
        '<div class="b-unten"><div class="knoepfe"><a class="voll" href="'+ziel(t.id)+'">Route planen</a>'+
        (t.trailer||t.hoerprobe?'<button type="button" class="probeknopf" data-probe="'+t.id+'" aria-label="'+probeName(t)+'">'+PLAY+'</button><span class="klein0">'+(t.trailer?'Trailer, '+(t.trailerSek||40):'Hörprobe, '+(t.hoerprobeSek||21))+' Sek.</span>':'')+'</div></div></section>'+
        '<div class="fp-karte solo">'+fahrplan(t)+'</div>';
    }
    // Weitere spielbare Abenteuer (Wichtel, UNICORN-183) kompakt darunter, mit Stand; ein Tipp führt hinein.
    var weitere=U.THEMEN.filter(function(x){ return verfuegbar(x) && x!==t && !inSaison(x); });
    if(weitere.length) h+='<section class="reihe-bald" aria-label="Weitere Abenteuer"><h2>Auch spielbar</h2>'+weitere.map(function(x){ var st=stand(x);
      return '<div class="kompakt" data-welt="'+x.id+'" style="margin-bottom:10px"><a href="'+esc(x.ziel||'#/abenteuer/'+x.id)+'"><img src="'+x.cover+'" alt=""><span style="min-width:0"><b>'+esc(x.titel)+'</b><span>'+esc(x.untertitel)+'</span><span class="'+(st?'stand':'')+'">'+esc(st||(x.alter+' · '+(x.preis||'')))+'</span>'+onStand(x)+'</span></a></div>'; }).join('')+'</section>';
    h+=geschafftHtml();
    return '<div class="handy">'+h+baldUndFiguren()+'</div>';   // „Bald“ immer direkt unter dem spielbaren Abenteuer (UNICORN-128)
  }
  function baldUndFiguren(){
    var bald=U.THEMEN.filter(function(x){ return !verfuegbar(x); });
    var baldHtml=bald.length ? '<section class="reihe-bald"><h2>Bald auf Schatzweg</h2><p class="bald-unter">'+bald.length+' weitere Abenteuer sind in Arbeit. Tippt drauf und schaut, was kommt.</p><div class="band">'+bald.map(function(x){
      return '<a href="#/abenteuer/'+x.id+'"><img src="'+x.cover+'" alt="" loading="lazy"><b>'+esc(x.titel)+'</b><span>'+esc(x.alter)+'</span></a>';
    }).join('')+'</div></section>' : '';
    return baldHtml+'<section class="reihe-bald"><h2>Figuren</h2>'+figurReihe(figuren())+'</section>'+meinungKarte();
  }
  // „Geschafft“ (UNICORN-353, HPM-2 G3): je geschafftem Abenteuer eine Zeile unter den Abenteuern, Zeichen ganz gefüllt,
  // ein Tipp öffnet die Eltern-Seite. Kein Hauptknopf, kein Fahrplan.
  function geschafftHtml(){
    var l=U.THEMEN.filter(function(t){ return verfuegbar(t) && geschafft(t); }); if(!l.length) return '';
    return '<section class="reihe-bald geschafft" aria-label="Geschafft"><h2>Geschafft</h2>'+l.map(function(t){
      var st=standVon(t), pa=t.id==='wichtel' ? null : party(t.id), zeichen;
      if(pa) zeichen=miniBogen(st.aufgaben, t.id);
      else if(t.id!=='wichtel') zeichen=miniBogen([1,2,3,4,5,6,7].map(function(){ return {fertig:true}; }), t.id);   // Schnellstart (UNICORN-495): sieben Stationen
      else { zeichen='<svg class="m-bogen" viewBox="0 0 160 88" aria-hidden="true"><path d="M8 20Q80 70 152 20" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/>';
        for(var i=0;i<st.von;i++){ var x=16+i*(128/Math.max(1,st.von-1)), y=20+25*(1-Math.pow((x-80)/72,2)); zeichen+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="11" style="fill:'+BOGENFARBEN[i%6]+'"/>'; }
        zeichen+='</svg>'; }
      return '<a class="g-zeile" data-welt="'+t.id+'" href="'+esc(st.weiter.ziel)+'">'+zeichen+'<span style="min-width:0"><b>'+esc(pa ? partyName(pa) : t.titel)+'</b><span>'+esc(st.text)+'</span></span></a>';
    }).join('')+'</section>';
  }
  // Feedback zur App (UNICORN-30): Tipp auf einen Stern öffnet das Fenster mit dieser Wahl
  var STERN='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  function meinungKarte(){
    if(!window.Konto || !Konto.meinung || !Konto.aktiv()) return '';
    var alt=lies('sj.meinung'), n=alt && alt.sterne || 0, h='';
    for(var i=1;i<=5;i++) h+='<button type="button" data-meinung="'+i+'" class="'+(i<=n?'an':'')+'" aria-label="'+i+(i===1?' Stern':' Sterne')+' geben">'+STERN+'</button>';
    return '<section class="meinung-karte" aria-label="Feedback"><b>'+(alt?'Danke für euer Feedback!':'Wie gefällt euch Schatzweg?')+'</b><div class="mk-sterne">'+h+'</div>'+
      '<span>'+(alt?'Noch ein Wunsch? Tippt auf einen Stern.':'Tippt auf einen Stern und sagt uns, was ihr euch wünscht.')+'</span></section>';
  }
  // ---------- Startseite mit einer großen Karte (UNICORN-430, HPM-2 A7, G1) ----------
  // Mit Party: die nächste Party groß (Farbwelt, Hauptfigur, Name, Termin, „Als Nächstes“, ein gefüllter Hauptknopf, „Party öffnen“),
  // darunter ihr Weg mit Haken und am Ende das Zeichen des Abenteuers. Alle anderen begonnenen Abenteuer als kleine Karte (Karte.klein).
  // Ohne Party, aber angemeldet oder mit Entwurf oder Wichtel: „Wer feiert als Nächstes?“ mit Auswahl nach Alter und Ort.
  // Ganz neu und abgemeldet bleibt die Startseite wie bisher (Bühne mit dem ersten Abenteuer, UNICORN-128).
  var WAHL={alter:'', ort:''};
  function angemeldet(){ try{ return !!(window.Konto && Konto.angemeldet && Konto.angemeldet()); }catch(e){ return false; } }
  function naechste(wm){
    var l=wm.filter(function(t){ var st=t.id!=='wichtel' && party(t.id) ? standVon(t) : null; return !!(st && st.weiter && st.stufe!=='geschafft'); });
    l.sort(function(a, b){ return (+Party.datum(party(a.id))||0)-(+Party.datum(party(b.id))||0); });   // früheste zuerst, eine vorbeie mit offenem Abschluss also vorn
    return l[0] || null;
  }
  function neuArt(){ var wm=begonnen(); return naechste(wm) ? 'party' : (wm.length || angemeldet()) ? 'wer' : ''; }
  // Was die große Karte als Nächstes nennt. Stelle und Knopf wie auf der Party-Seite (G1): am Partytag die Tour, nach der Party das Danke.
  function lage(t){
    var pa=party(t.id), st=standVon(t), n=st.naechste;
    if(st.stufe==='abschluss') return {art:'abschluss', titel:'Danke sagen', text:'Ein Link mit einem Dankeschön für alle Gäste.', knopf:'Danke-Link schicken', ziel:st.weiter.ziel};
    if(st.heute) return {art:'partytag', titel:st.titel, text:'Um '+st.heute.uhr+' Uhr geht es los.'+(st.heute.offen.length ? ' Noch offen: '+st.heute.offen.join(', ')+'.' : ''), knopf:st.heute.text, ziel:st.heute.ziel, neben:st.heute.neben};   // Partytag (UNICORN-446)
    return {art:'planung', titel:st.titel || 'Partytag', text:n ? (n.kurz || '') : 'Alles erledigt. Am Partytag öffnet ihr nur noch „Startklar“.', knopf:st.weiter.text, ziel:st.weiter.ziel};
  }
  // Der Weg: dieselben Schritte und Direktlinks wie der Fahrplan (Karte: schritte), letzter Schritt ist das Zeichen des Abenteuers.
  function weg(t, st, la){
    var l=U.schritte(t); if(!l.length) return '';
    var dr=-1; l.forEach(function(x, i){ if(x.dran && dr<0) dr=i; });
    var bis=dr>=0 ? dr : l.every(function(x){ return x.fertig; }) ? l.length-1 : 0, farbig=st.stufe==='abschluss' || st.stufe==='geschafft';
    var wo=dr>=0 ? 'Schritt '+(dr+1)+' von '+l.length : 'Alle '+l.length+' Schritte erledigt';
    return '<nav class="fahrplan weg" data-welt="'+t.id+'" aria-label="Schritte bis zur Party"><p class="fp-stand">'+wo+'</p><ol style="--n:'+l.length+';--bis:'+(l.length>1 ? (bis/(l.length-1)).toFixed(3) : 0)+'">'+l.map(function(x, i){
      var letzt=i===l.length-1, kl='fp'+(x.fertig?' fertig':'')+(x.dran?' dran':'')+(letzt?' ziel'+(farbig?'':' grau'):'');
      var punkt=letzt ? U.miniBogen(st.aufgaben||[], t.id) : x.fertig ? U.HAKEN : (i+1);
      var innen='<i>'+punkt+'</i><span class="wl">'+esc(x.titel)+'</span>', ansage=x.titel+', Schritt '+(i+1)+' von '+l.length+(x.fertig?', erledigt':x.dran?', jetzt dran':'');
      return '<li>'+(x.link ? '<a class="'+kl+'" href="'+esc(x.link)+'" aria-label="'+esc(ansage)+'"'+(x.dran?' aria-current="step"':'')+'>'+innen+'</a>' : '<span class="'+kl+' spaeter">'+innen+'<span class="sr">, kommt später</span></span>')+'</li>';
    }).join('')+'</ol></nav>';
  }
  function heldHtml(t, handy){
    var pa=party(t.id), st=standVon(t), la=lage(t), gt=U.gaesteStand ? U.gaesteStand(t.id) : '';
    var wann=Party.datumText(Party.datum(pa))+' um '+pa.start+' Uhr · '+U.countdown(pa);   // nach der Party: „· gefeiert“
    return '<section class="weitermachen held-reihe" aria-label="Eure nächste Party"><div class="wm sn-held" data-welt="'+t.id+'" data-lage="'+la.art+'"><div class="h-oben"><div class="h-text">'+
      '<div class="wm-kopf"><h2>'+esc(U.partyName(pa))+'</h2><p class="h-wann">'+esc(wann)+'</p><span class="wm-stand">'+esc(st.text)+'</span>'+onStand(t)+'<span class="h-gaeste"'+(handy?' id="m-gaeste"':'')+(gt?'':' hidden')+'>'+esc(gt)+'</span></div>'+
      '<p class="h-als"><b>Als Nächstes: '+esc(la.titel)+'</b>'+(la.text?'<span>'+esc(la.text)+'</span>':'')+'</p>'+
      '<div class="h-knoepfe"><a class="knopf m-weiter h-los" data-welt="'+t.id+'" href="'+esc(la.ziel)+'">'+esc(la.knopf)+'</a>'+(la.neben ? '<a class="knopf h-party" href="'+esc(la.neben.ziel)+'">'+esc(la.neben.text)+'</a>' : '')+'<span class="h-reihe"><a class="knopf h-party" href="party.html?thema='+t.id+'">Party öffnen</a>'+U.papierkorb(t)+'</span></div>'+
      '</div>'+(t.heldBild?'<img class="h-fig" src="'+esc(t.heldBild)+'" alt="'+esc(t.held||'')+'">':'')+'</div>'+weg(t, st, la)+'</div></section>';
  }
  function auchHtml(l, titel){
    titel=titel || 'Auch angefangen';
    var k=window.Karte && Karte.klein; if(!l.length || !k) return '';
    // „Ohne Internet bereit“ (UNICORN-181) unter der Stand-Zeile, wie früher auf der Karte unter „Weitermachen“
    return '<section class="auch" aria-label="'+titel+'"><h2 class="sn-titel">'+titel+'</h2><div class="kk-liste">'+l.map(function(t){ var o=onStand(t), h=k(t); return o ? h.replace(/(<span class="kk-stand">[^<]*<\/span>)/, function(x){ return x+o; }) : h; }).join('')+'</div></section>';
  }
  function passtWahl(t){ return (!WAHL.ort || t.orte.indexOf(WAHL.ort)>=0) && (!WAHL.alter || t.altersgruppen.indexOf(WAHL.alter)>=0); }
  // Kacheln der Abenteuer, die noch nicht begonnen sind: spielbare zuerst, dann „Bald“.
  function offene(wm, art){
    var l=U.THEMEN.filter(function(t){ return wm.indexOf(t)<0 && !geschafft(t) && sichtbar(t) && (art!=='wer' || (t.id!=='wichtel' && passtWahl(t))); });
    l=l.filter(verfuegbar).concat(l.filter(function(t){ return !verfuegbar(t); }));
    return art==='wer' ? l.slice(0, 8) : l.slice(0, 4);
  }
  function kachelnHtml(wm, art){
    var l=offene(wm, art);
    return l.length ? '<div class="kacheln">'+l.map(kachel).join('')+'</div>' : '<p class="sn-nichts">Dazu passt noch kein Abenteuer. Wählt etwas anderes oder schaut euch alle an.</p>';
  }
  function mehrHtml(wm, art){
    return '<section class="noch-mehr-neu" aria-label="'+(art==='wer'?'Diese Abenteuer passen':'Noch mehr Abenteuer')+'"><div class="sn-kopf"><h2 class="sn-titel">'+(art==='wer'?'Diese Abenteuer passen':'Noch mehr Abenteuer')+'</h2>'+
      '<a class="sn-alle" href="#/alle">Alle ansehen</a></div><div class="sn-kacheln">'+kachelnHtml(wm, art)+'</div></section>';
  }
  function werHtml(){
    var knopf=function(feld, id, name){ return '<button type="button" class="chip" data-wer="'+feld+'" data-wert="'+id+'" aria-pressed="'+(WAHL[feld]===id)+'">'+name+'</button>'; };
    var gruppen=U.altersWahl();   // leer, solange alle Schatzsuchen für dasselbe Alter sind (UNICORN-538)
    var fig=U.THEMEN.filter(function(t){ return verfuegbar(t) && t.heldBild && t.id!=='wichtel'; }).slice(0, 4);
    return '<section class="sn-wer" aria-label="Neue Party"><div class="w-text"><h2>Wer feiert als Nächstes?</h2><p>Sagt uns, '+(gruppen.length ? 'wie alt die Kinder sind und ' : '')+'wo ihr feiert. Unten bleiben die Abenteuer stehen, die passen.</p>'+
      '<div class="w-wahl">'+(gruppen.length ? '<div class="w-gruppe"><b>Alter</b><div>'+gruppen.map(function(g){ return knopf('alter', g, g.replace('-',' bis ')+' Jahre'); }).join('')+'</div></div>' : '')+
      '<div class="w-gruppe"><b>Ort</b><div>'+knopf('ort','draussen','Draußen')+knopf('ort','drinnen','Drinnen')+'</div></div></div></div>'+
      '<div class="w-fig" aria-hidden="true">'+fig.map(function(t){ return '<img src="'+esc(t.heldBild)+'" alt="">'; }).join('')+'</div></section>';
  }
  function neuHtml(art, handy){
    var wm=begonnen(), t=art==='party' ? naechste(wm) : null, rest=wm.filter(function(x){ return x!==t; });
    var sa=!t && U.SAISON && !wm.some(function(x){ return x.id===U.SAISON.welt; }) ? saisonKarte() : '';   // Saison-Kachel bleibt für alle (A0), solange ihr Abenteuer nicht begonnen ist
    // Am Handy steht „Nur auf diesem Gerät“ unter der Karte der eigenen Party (UNICORN-459): Die Party ist das Zuhause, der Hinweis Nebensache.
    // Ohne eigene Party bleibt er oben, am Rechner auch (dort steht er neben dem Gruß und drängt nichts weg).
    var hw=handy ? geraetHinweis() : '';
    // Etwas angefangen, keine Party (UNICORN-492): Weitermachen steht vor „Wer feiert als Nächstes?“. Gilt für Schnellstart und Entwurf gleich, zuletzt Benutztes zuerst (UNICORN-530)
    var vorn=t ? [] : rest.filter(function(x){ return x.id!=='wichtel' && !party(x.id); });
    return '<div class="start-neu" data-start="'+art+'">'+(t ? heldHtml(t, handy)+hw+auchHtml(rest) : vorn.length ? auchHtml(vorn, 'Weitermachen')+hw+werHtml()+sa+auchHtml(rest.filter(function(x){ return vorn.indexOf(x)<0; })) : hw+werHtml()+sa+auchHtml(rest))+mehrHtml(wm, art)+geschafftHtml()+meinungKarte()+'</div>';
  }
  // Auswahl nach Alter und Ort: die Kacheln darunter filtern sofort mit, ohne die Seite neu zu zeichnen.
  if(!window.__werWahl){ window.__werWahl=true;
    document.addEventListener('click', function(ev){
      var b=ev.target.closest && ev.target.closest('[data-wer]'); if(!b) return;
      var f=b.getAttribute('data-wer'), w=b.getAttribute('data-wert'); WAHL[f]=WAHL[f]===w ? '' : w;
      [].forEach.call(document.querySelectorAll('[data-wer]'), function(x){ x.setAttribute('aria-pressed', String(WAHL[x.getAttribute('data-wer')]===x.getAttribute('data-wert'))); });
      var wm=begonnen(); [].forEach.call(document.querySelectorAll('.start-neu[data-start="wer"] .sn-kacheln'), function(k){ k.innerHTML=kachelnHtml(wm, 'wer'); });
    });
  }
  return {neuZeile:neuZeile, nochMehrHtml:nochMehrHtml, inSaison:inSaison, saisonHtml:saisonHtml, saisonKarte:saisonKarte, startZeigen:startZeigen, geraetHinweis:geraetHinweis, handyHtml:handyHtml, baldUndFiguren:baldUndFiguren, geschafftHtml:geschafftHtml, meinungKarte:meinungKarte, STERN:STERN};
});
