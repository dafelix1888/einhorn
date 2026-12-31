// Übersicht, Baustein „start“: Startseite am Rechner und am Handy (UNICORN-428).
// Stile und Code dieses Bausteins stehen nur hier. app/index.html lädt die Datei im Kopf und ruft den Baustein auf,
// sobald alle Helfer da sind. Zustand der Übersicht (THEMEN, TOUR, SAISON) liest er über U.
(function(css){ for(var k in css){ var s=document.querySelector('style[data-teil="'+k+'"]'); if(s) s.textContent=css[k]; } })({
  'start-1':
    '/* Start */\n'+
    '.inhalt{padding:20px 24px 40px}\n'+
    '.gruss{font-size:1.9rem;font-weight:800;margin:4px 0 14px}\n'+
    '.nur-hier{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--raum-3);margin:0 0 18px}\n'+
    '.nur-hier span{flex:1 1 240px;min-width:0;color:var(--leise)} .nur-hier b{display:block;color:var(--text)}\n'+
    '.handy .nur-hier{margin:0}',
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
    '/* Am Handy zeigt .handy, sonst .desk; beide haben denselben Aufbau (neuHtml) */\n'+
    '.handy{display:none}\n'+
    '@media (max-width:640px){\n'+
    '  .handy{display:flex;flex-direction:column;gap:18px}\n'+
    '  .desk{display:none}\n'+
    '}\n'+
    '.meine{background:radial-gradient(130% 90% at 50% 0,color-mix(in srgb,var(--akzent) 28%,transparent),transparent 70%),linear-gradient(130deg,var(--schein,#2B2147),var(--schein-tief,#1F1929));border-radius:22px;padding:14px 16px 16px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--akzent) 22%,transparent)}\n'+
    '.meine:not([data-welt="einhorn"]){--leise:color-mix(in srgb,var(--text) 80%,var(--rand))}   /* Nebentext bleibt auf dem farbigen Schein lesbar (C2) */\n'+
    '.m-oben{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}\n'+
    '.m-oben h2{margin:0;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--leise)}\n'+
    '.m-status{background:color-mix(in srgb,var(--akzent) 20%,transparent);color:var(--text);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800;white-space:nowrap}\n'+
    '.m-status.gut{background:var(--gut);color:var(--auf-gut)}\n'+
    '.m-kopf{display:flex;gap:14px;align-items:center;text-decoration:none;color:inherit}',
  'start-5':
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
    '.meinung-karte{margin:26px 0 6px;padding:18px 16px;border-radius:20px;background:var(--karte);text-align:center}\n'+
    '.meinung-karte b{display:block;font-size:1.1rem}\n'+
    '.meinung-karte span{display:block;color:var(--leise);font-size:.9rem}\n'+
    '.mk-sterne{display:flex;justify-content:center;gap:2px;margin:8px 0 6px}\n'+
    '.mk-sterne button{width:52px;height:52px;padding:5px;border:0;background:none;color:color-mix(in srgb,var(--leise) 35%,var(--karte));border-radius:14px;cursor:pointer;transition:transform var(--dauer-kurz),color var(--dauer-kurz)}\n'+
    '.mk-sterne button.an{color:var(--stern,#FFD166)}\n'+
    '.mk-sterne button:hover,.mk-sterne button:focus-visible{color:var(--stern,#FFE3A1)}\n'+
    '.mk-sterne button:active{transform:scale(1.15)}\n'+
    '.mk-sterne svg{display:block;width:100%;height:100%}\n'+
    '.desk .meinung-karte{max-width:420px}',
  'start-6':
    '.reihe-bald h2{font-size:1.15rem;margin:6px 0 12px}\n'+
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
    '.sn-wer .w-fig img{flex:0 1 auto;min-width:0;max-width:34%;max-height:88%;object-fit:contain;object-position:bottom;margin-left:-6%}.sn-wer .w-fig img:first-child{margin-left:0}.sn-wer .w-fig img:nth-child(2){max-height:100%;position:relative;z-index:1}\n'+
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
  var $=U['$'], BOGENFARBEN=U.BOGENFARBEN, begonnen=U.begonnen, esc=U.esc, fahrplan=U.fahrplan, fahrplanStellen=U.fahrplanStellen, geschafft=U.geschafft, kachel=U.kachel, lies=U.lies, miniBogen=U.miniBogen, mitFahrplan=U.mitFahrplan, onStand=U.onStand, party=U.party, partyName=U.partyName, sichtbar=U.sichtbar, stand=U.stand, standVon=U.standVon, thema=U.thema, verfuegbar=U.verfuegbar, ziel=U.ziel;
  function saisonKarte(){ var x=U.SAISON, tw=x && x.welt && thema(x.welt); if(tw && geschafft(tw)) return '';   // geschafft steht schon unter „Geschafft“ (UNICORN-495)
    return mitFahrplan(saisonHtml(), tw && verfuegbar(tw) ? tw : null); }
  function saisonHtml(){
    var x=U.SAISON; if(!x) return '';
    var tw=x.welt && thema(x.welt), st=tw && verfuegbar(tw) ? stand(tw) : '';   // Stand aus der Katalog-Kachel wandert hierher
    // Schon begonnen? Dann direkt auf die eigene Seite statt in die Werbung (UNICORN-204)
    var ziel=x.ziel; if(x.zielMitStand && x.stand && !(tw && geschafft(tw))){ try{ var w=JSON.parse(localStorage.getItem(x.stand)); if(x.welt==='wichtel' ? Stand.wichtelBegonnen(w) : w && +w.schritt>0) ziel=x.zielMitStand; }catch(e){} }
    var drin=ziel!==x.ziel;   // schon begonnen: Knopf „Weiter“ statt „Ansehen“
    return '<a class="saison"'+(x.welt?' data-welt="'+esc(x.welt)+'"':'')+' href="'+esc(ziel)+'">'+(x.bild?'<img src="'+esc(x.bild)+'" alt="">':'')+
      '<span class="s-text"><b>'+esc(x.titel)+'</b><span class="s-zeile">'+esc(x.zeile||'')+'</span>'+
      (st?'<span class="s-stand">'+esc(st)+'</span>':'')+(tw && verfuegbar(tw) ? onStand(tw) : '')+
      '<span class="s-unten"><span class="s-knopf">'+esc(drin?'Weiter':(x.knopf||'Ansehen'))+'</span>'+(x.klein?'<small>'+esc(x.klein)+'</small>':'')+'</span></span></a>';
  }
  function startZeigen(){
    var h=new Date().getHours(), gruss=h<11?'Guten Morgen':h<18?'Hallo':'Guten Abend', art=neuArt();
    $('haupt').innerHTML='<div class="inhalt"><div class="handy">'+neuHtml(art, true)+'</div><div class="desk"><p class="gruss">'+gruss+'</p>'+geraetHinweis()+neuHtml(art)+'</div></div>';
    fahrplanStellen();
  }
  // Abgemeldet, aber Eigenes auf dem Gerät (UNICORN-296): sagen, wo es liegt. Ins Konto kommen nur Partys (mit ihrer Route) und Wichtel (konto.js, sync),
  // darum verspricht der Knopf „sichern“ nur, wenn davon etwas da ist (UNICORN-545). Liegt nur eine Route ohne Party da, steht dort, wie sie doch mitkommt.
  function geraetHinweis(){
    if(!window.Konto || !Konto.nurHier || !Konto.nurHier()) return '';
    var kopf='<div class="hinweis nur-hier" role="note"><span><b>Nur auf diesem Gerät</b> ', da=U.THEMEN.filter(function(t){ var p=t.id!=='wichtel' && party(t.id); return p && !p.fremd; }).length || Stand.wichtelBegonnen(lies('sj.wichtel'), lies('sj.wichtel.gespielt'));
    if(da) return kopf+'Ihr seid nicht angemeldet. Mit der Anmeldung kommen Partys und Wichtel ins Konto. Routen ohne Party bleiben auf diesem Gerät.</span>'+
      '<button type="button" class="knopf klein leer" data-nur-hier>Anmelden und sichern</button></div>';
    // nur eine fremde Party, Wichtel bloß geöffnet oder nur geschaffte Routen (UNICORN-556): Dann gibt es nichts mehr zu sichern
    var l=U.THEMEN.map(function(t){ return t.id==='wichtel' || party(t.id) ? null : U.plan(t.id); }).filter(function(p){ return p && !p.geschafft; }); if(!l.length) return '';
    var innen=l.every(function(p){ return p.variante==='c'; }), viele=l.length>1;
    // „Link schicken“ gibt es auf der Druckseite des Schnellstarts, draußen und am Handy (papier.html, UNICORN-492)
    var link=l.some(function(p){ return p.weg==='schnell' && p.variante!=='c' && !p.geschafft; }) && (innerWidth<760 || !!(window.matchMedia && matchMedia('(pointer:coarse)').matches));
    return kopf+(innen ? 'Eure Planung liegt' : viele ? 'Eure Routen liegen' : 'Eure Route liegt')+' nur in diesem Browser. Ins Konto '+(viele && !innen ? 'kommen sie' : 'kommt sie')+' erst mit einer Party.'+
      (link ? ' Zum Drucken am Rechner: auf „Ausdrucken“ tippen, dort auf „Link schicken“.' : '')+'</span></div>';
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
  // Ohne Party: „Wer feiert als Nächstes?“ mit Auswahl nach Alter und Ort, auch ganz neu und abgemeldet (UNICORN-541).
  var WAHL={alter:'', ort:''};
  function naechste(wm){
    var l=wm.filter(function(t){ var st=t.id!=='wichtel' && party(t.id) ? standVon(t) : null; return !!(st && st.weiter && st.stufe!=='geschafft'); });
    l.sort(function(a, b){ return (+Party.datum(party(a.id))||0)-(+Party.datum(party(b.id))||0); });   // früheste zuerst, eine vorbeie mit offenem Abschluss also vorn
    return l[0] || null;
  }
  function neuArt(){ return naechste(begonnen()) ? 'party' : 'wer'; }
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
      '<div class="h-knoepfe"><a class="knopf m-weiter h-los" data-welt="'+t.id+'" href="'+esc(la.ziel)+'">'+esc(la.knopf)+'</a>'+(la.neben ? '<a class="knopf h-party" href="'+esc(la.neben.ziel)+'">'+esc(la.neben.text)+'</a>' : '')+'<span class="h-reihe">'+(la.ziel==='party.html?thema='+t.id ? '' : '<a class="knopf h-party" href="party.html?thema='+t.id+'">Party öffnen</a>')+U.papierkorb(t)+'</span></div>'+
      '</div>'+(t.heldBild?'<img class="h-fig" src="'+esc(t.heldBild)+'" alt="'+esc(t.held||'')+'">':'')+'</div>'+weg(t, st, la)+'</div></section>';
  }
  function auchHtml(l, titel){
    titel=titel || 'Auch angefangen';
    var k=window.Karte && Karte.klein; if(!l.length || !k) return '';
    // „Ohne Internet bereit“ (UNICORN-181) unter Stand, Straße und Länge, wie früher auf der Karte unter „Weitermachen“
    return '<section class="auch" aria-label="'+titel+'"><h2 class="sn-titel">'+titel+'</h2><div class="kk-liste">'+l.map(function(t){ var o=onStand(t), h=k(t); return o ? h.replace(/<\/span><\/a>/, function(x){ return o+x; }) : h; }).join('')+'</div></section>';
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
  // Sind alle spielbaren Abenteuer schon begonnen, bleiben nur Kacheln mit „Bald“. Darüber stand „Diese Abenteuer passen“ (UNICORN-556).
  function mehrTitel(wm, art){ var l=offene(wm, art); return l.length && !l.some(verfuegbar) ? 'Kommt bald' : art==='wer' ? 'Diese Abenteuer passen' : 'Noch mehr Abenteuer'; }
  function mehrHtml(wm, art){
    var titel=mehrTitel(wm, art);
    return '<section class="noch-mehr-neu" aria-label="'+titel+'"><div class="sn-kopf"><h2 class="sn-titel" data-mehr-titel>'+titel+'</h2>'+
      '<a class="sn-alle" href="#/alle">Alle ansehen</a></div><div class="sn-kacheln">'+kachelnHtml(wm, art)+'</div></section>';
  }
  function werHtml(){
    var knopf=function(feld, id, name){ return '<button type="button" class="chip" data-wer="'+feld+'" data-wert="'+id+'" aria-pressed="'+(WAHL[feld]===id)+'">'+name+'</button>'; };
    var gruppen=U.altersWahl();   // leer, solange alle Schatzsuchen für dasselbe Alter sind (UNICORN-538)
    var fig=U.THEMEN.filter(function(t){ return verfuegbar(t) && t.heldBild && t.id!=='wichtel'; }).slice(0, 4);
    return '<section class="sn-wer" aria-label="Neue Party"><div class="w-text"><h2>Wer feiert als Nächstes?</h2><p>Sucht unten ein Abenteuer für das Geburtstagskind aus. Mit '+(gruppen.length ? 'Alter und Ort' : '„Draußen“ oder „Drinnen“')+' bleiben nur die stehen, die passen.</p>'+   // sagt, was zu tun ist (UNICORN-570)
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
      [].forEach.call(document.querySelectorAll('.start-neu[data-start="wer"] [data-mehr-titel]'), function(h){ var t=mehrTitel(wm, 'wer'); h.textContent=t; var se=h.closest('section'); if(se) se.setAttribute('aria-label', t); });
    });
  }
  return {saisonHtml:saisonHtml, saisonKarte:saisonKarte, startZeigen:startZeigen, geraetHinweis:geraetHinweis, geschafftHtml:geschafftHtml, meinungKarte:meinungKarte, STERN:STERN};
});
