// Szenen und Handgriffe, die der Trailer je Schatzsuche (szenen.js) und der Start-Trailer der Plattform (szenen-start.js, UNICORN-522) gemeinsam nutzen.
// werkzeug(…) gibt sie für eine Figur zurück: TH = Schatzsuche, AUF = Ordner der Aufnahmen aus der App, PH = Phrasen nach Namen (ruf, weg, adresse, zack, karte),
// K = „buehne“ aus dem Drehbuch, T = Texte der Tafeln nach Art, F = Maße der Aufnahmen, huelle = Lautstärke der Stimme für den Mund, FIG = geladene Figur, MARKEN = Liste der Geräusche.
// ruf, weg, adresse und karte sind Szenen: (Bereich, Beginn) → male(t).
import * as Q from './bausteine.js';
const {el,teil,setz,bild,wort,strahlen,himmel,figur,knall,funkeln,wolke,stoss,wurf,klemm,anteil,raus,rein,io,feder,mix}=Q;

// Regenbogen beim Einhorn: Ausschnitt bis zum Bogen mit Radius r
export const bogenPfad=r=>{ const m=900/800, x=405*m, y=490*m, u=613*m, R=r*m; return r<=0 ? 'circle(0)' : `path("M ${x-R} ${u} L ${x-R} ${y} A ${R} ${R} 0 0 1 ${x+R} ${y} L ${x+R} ${u} Z")`; };
// Zeile in zwei etwa gleich lange Hälften teilen
export const teilen=txt=>{ const W=txt.split(' '); let best=[1e9,txt]; for(let i=1;i<W.length;i++){ const a=W.slice(0,i).join(' '), b=W.slice(i).join(' '), m=Math.max(a.length,b.length); if(m<best[0]) best=[m,a,b]; } return best.slice(1); };

export function werkzeug({TH,AUF,PH,K,T,F,takt,huelle,FIG,MARKEN}){
  const TP='themen/'+TH+'/';
  const A=k=>PH[k].start, L=k=>PH[k].laenge;
  // Zeit eines Wortes; hat die Phrase keine Wortzeiten, ein Anteil ihrer Länge
  const w=(k,anfang,ersatz=0)=>{ const x=PH[k].worte.find(q=>q[0].toLowerCase().startsWith(anfang.toLowerCase())); return x ? Math.max(A(k),x[1]) : A(k)+ersatz*L(k); };
  const sfx=(t,s,l=1,p=0,mehr)=>MARKEN.push(Object.assign({t:+t.toFixed(3),s,l,p},mehr||{}));   // Zeit, Geräusch, Lautstärke, links/rechts
  const spricht=(s,hoehe)=>figur(s,FIG,huelle,hoehe), pille=(s,txt,cls='',px)=>{ const e=teil(s,'b-pille '+cls,txt); if(px) e.style.fontSize=px+'px'; return e; };
  const tafel=(s,txt,breite,px)=>{ const e=teil(s,'b-tafel',txt); e.style.width=breite+'px'; e.style.fontSize=px+'px'; return e; };
  const blatt=(s,name,b,h)=>{ const e=teil(s,'b-blatt','<img src="'+AUF+name+'">'); e.style.width=b+'px'; e.style.height=h+'px'; return e; };
  // Runder Aufkleber in drei Zeilen, die Zahl groß: „etwa / 3 Min. / planen“
  const aufkleber=(s,txt)=>{ const W=txt.split(' '); return teil(s,'b-aufkleber',`<i>${W[0]}</i><b>${W.slice(1,-1).join(' ')}</b><i>${W[W.length-1]}</i>`); };
  // Aufpoppen mit Federn
  const popp=(e,t,t0,{x=360,y=640,s=1,r=0,dr=0,o=1,hoch=0,von=.3}={})=>{ const u=feder(t-t0,2.7,11.5); setz(e,{x,y:y+hoch*(1-u),s:s*(von+(1-von)*u),r:r+dr*(1-u),o:t<t0?0:anteil(t,t0-.01,t0+.05)*o}); };
  // Überschrift aus mehreren Zeilen, eine nach der anderen
  const kopfzeile=(s,zeilen,y,breite,max,cls)=>{ const E=zeilen.map(z=>wort(s,z,breite,max,cls)); return (t,t0)=>E.forEach((e,i)=>{ const u=feder(t-t0-i*.07,2.6,8); setz(e,{y:y+i*max*.98-(1-u)*60,s:.55+.45*u,o:anteil(t,t0+i*.07,t0+i*.07+.06)}); }); };
  const FARBEN={einhorn:Q.BUNT, piraten:['#F4B52E','#FFD23F','#E05A4E','#fff','#5BC4D6'], dino:['#7CC46A','#4FA552','#F2A93B','#fff','#FFD23F'], ritter:['#F4B52E','#FF7A3D','#FFD23F','#fff','#E04B63']}[TH];

  // ───────── 1a Ruf: ganz nah, großes Wort, sofort Bewegung
  const ruf=(s,t0)=>{
    const g=strahlen(s,'var(--a1)','var(--a2)','50% 62%'), f=spricht(s,K.nah.h), W=T.geschichte.ruf.map((x,i)=>wort(s,x,K.ruf[i][1],K.ruf[i][2],i%2?'gelb':'')), Y=W.length>1 ? [212,392] : [262];
    const ab=K.ruf.map(([x])=>x===0 ? t0 : Array.isArray(x) ? w('ruf',x[0],.4)+x[1] : w('ruf',x,.45)), blase=K.vorher ? wort(s,K.vorher,300,260,'gelb') : null, letztes=ab[ab.length-1];
    sfx(t0,'schlag',.9); ab.forEach((x,i)=>i&&sfx(x,'schlag',.7)); if(blase) sfx(ab[0],'schlag',1);
    return t=>{ g(t,360,790,34); Q.tempo(t); const a=stoss(t,t0,20,.4), b=stoss(t,letztes,20,.4);
      f.male(t,{lid:0,offen:blase&&t<ab[0]-.02 ? .75 : -1}); setz(f,{x:K.nah.x+a[0]+b[0],y:K.nah.y+a[1]+b[1]-Math.abs(Math.sin(t*9))*7,s:.88+.12*feder(t-t0+.08,2.2,7)+.045*(t-t0),r:-3+3*Math.sin(t*8)});
      if(blase) setz(blase,{x:560,y:250,s:t<ab[0]?feder(t-t0+.04,3,8):0,r:14});
      W.forEach((e,i)=>{ const v=stoss(t,ab[i],10,.3); setz(e,{x:360+v[0],y:Y[i]+v[1],s:feder(t-ab[i]+.075,2.7,12.5)*(1+.03*Math.sin(t*20)*Math.exp(-3*(t-ab[i]))),r:i%2?3.5:-4.5,o:t>=ab[i]-.075?1:0}); }); }; };

  // ───────── 1c Weg!: was fehlt, je Schatzsuche ein eigenes Bild
  const FEHLT={
    einhorn(s,t0,tw){ s.style.background='radial-gradient(circle at 50% 58%,#F0EEFA 0,#F0EEFA 52%,#C9C0EE 100%)';
      const grau=bild(s,TP+'bilder/bau-grau.webp',900,900,'b-weich'), bunt=bild(s,TP+'bilder/bau-bunt.webp',900), f=spricht(s,470); bunt.style.clipPath=bogenPfad(338); sfx(tw,'weg',1); sfx(tw+.02,'schlag',.6);
      return t=>{ const u=rein(anteil(t,tw-.06,tw+.34)), v=stoss(t,tw,16,.35), puls=1+.02*Math.sin(t*6); setz(grau,{x:362+v[0],y:760+v[1],s:puls}); setz(bunt,{x:362+u*430,y:760-u*860,s:puls*(1-.35*u),r:u*50,o:u>=1?0:1});
        f.style.filter=t>tw ? `saturate(${mix(1,.45,raus((t-tw)/.4))})` : 'none'; knall(t,tw,{x:480,y:620,n:34,art:'stern',farben:Q.BUNT,kraft:1100,g0:8,g1:18,von:20,bis:100,dauer:.8,schwere:300}); f.male(t,{lid:0}); setz(f,{x:176,y:1130+8*Math.sin(t*8),r:-6+5*raus((t-tw)/.2)}); }; },
    piraten(s,t0,tw){ const g=strahlen(s), R=Q.fetzen(s,AUF+'schatzkarte.jpg',690,488), schnitt=[.18,.42,.66].map(x=>t0+x*(tw-t0)+.12), sch=teil(s,'',Q.SCHERE), klingen=[...sch.querySelectorAll('.kl')];
      schnitt.forEach((x,i)=>sfx(x,'schere',.9,i%2?.3:-.3)); sfx(tw,'reissen',1); sfx(tw,'schlag',.8);
      return t=>{ g(t,360,740); const n=schnitt.filter(x=>t>=x).length, u=raus((t-tw)/.75), v=stoss(t,tw,18,.35);
        R.forEach((e,i)=>{ const o=e.o, spalt=n>=o.nach?15:0, a=Math.atan2(o.my-.5,o.mx-.5)+(wurf(i)-.5)*.5; setz(e,{x:360+(o.mx-.5)*spalt+v[0]+Math.cos(a)*u*(250+170*wurf(i+4)),y:770+(o.my-.5)*spalt+v[1]+Math.sin(a)*u*(330+180*wurf(i+9))+Math.pow(Math.max(0,t-tw),2)*330,r:-3+u*(wurf(i+2)-.5)*150,s:1+.18*u}); });
        const q=schnitt.findIndex(x=>t<x+.1), j=q<0?2:q; setz(sch,{x:[250,470,360][j]+30*Math.sin(t*30),y:[640,700,860][j],s:1.15,r:[80,100,20][j],o:t>=t0+.04&&t<tw?1:0}); klingen.forEach((k,i)=>{ k.style.transform=`rotate(${(i?-1:1)*Math.abs(Math.sin((t-t0)*16))*17}deg)`; }); }; },
    dino(s,t0,tw){ s.style.background='#FDF5DC'; const vi=bild(s,TP+'bilder/vitrine.webp',1180), ei=bild(s,TP+'bilder/dinoei.webp',250), f=spricht(s,500); sfx(tw,'weg',1); sfx(tw,'schlag',.7); [0,1].forEach(i=>sfx(t0+.12+i*.34,'stampf',.8,i?.4:-.4));
      return t=>{ const k=mix(1,1.09,anteil(t,t0,t0+1.4)), v=stoss(t,tw,18,.4), a=stoss(t,t0+.12,12,.22), b=stoss(t,t0+.46,12,.22), dx=v[0]+a[0]+b[0], dy=v[1]+a[1]+b[1], u=anteil(t,tw-.05,tw+.16); setz(vi,{x:430+dx,y:850+dy,s:k});
        setz(ei,{x:318+(k-1)*-110+dx,y:806+(k-1)*-60+dy,s:u<=0?1+.02*Math.sin(t*26):u<.35?1+u:Math.max(0,1.35*(1-(u-.35)/.65)),r:u*50}); wolke(t,tw,318,800,95,'#fff',11,.5); knall(t,tw,{x:318,y:800,n:18,art:'stern',farben:['#FFD23F','#7CC46A','#fff'],kraft:900,dauer:.7,schwere:400}); f.male(t,{lid:0}); setz(f,{x:560,y:1120+6*Math.sin(t*9),r:4*Math.sin(t*7)}); }; },
    ritter(s,t0,tw){ const g=strahlen(s,'#7C8894','#B9C3CC'), fl=bild(s,TP+'bilder/flamme.webp',300,446), f=spricht(s,840), maul=[262,724]; f.style.filter='saturate(.85)'; sfx(t0+.05,'feuer',.45); sfx(tw,'weg',.8);   // Dodo speit Feuer, dann bleibt nur Rauch
      return t=>{ g(t,360,760,8); const u=raus((t-tw+.05)/.3), lang=(1-u)*(.3+.7*raus((t-t0)/.16))*(1+.08*Math.sin(t*23)), v=stoss(t,tw,10,.3); f.male(t,{lid:t<tw?0:1}); setz(f,{x:490+v[0],y:890+10*raus((t-tw)/.3),r:-2-3*u});
        setz(fl,{x:maul[0]+16-142*lang,y:maul[1]-6*Math.sin(t*19),sx:.62*(1+.08*Math.sin(t*31))*(1-.8*u),sy:.68*lang,r:-86,o:u<.99?1:0}); for(let i=0;i<5;i++) wolke(t,tw+.02+i*.07,maul[0]-30-i*34-90*(t-tw),maul[1]-14-i*30-70*(t-tw),24+i*6,'#F2F6F8',7,.7); }; }};
  const weg=(s,t0)=>{ const tw=K.weg.zeit??w('weg',K.weg.wort,.6), male=FEHLT[TH](s,t0,tw), kl=wort(s,T.geschichte.fehlt[0],620,70), gr=wort(s,T.geschichte.fehlt[1],620,K.weg.max,'gelb');
    return t=>{ male(t); const u=feder(t-t0+.05,2.8,9), v=stoss(t,tw,12,.3); setz(kl,{y:196-(1-u)*70,s:u,r:-2}); setz(gr,{x:360+v[0],y:330+v[1],s:t<tw-.04?0:.4+.6*feder(t-tw+.06,2.5,7),r:-4}); }; };

  // ───────── 4a Adresse eintippen: der echte Planer, Buchstabe für Buchstabe (adr00 leer, adr01 bis adr11, adr12 mit Vorschlag)
  const adresse=(s,t0)=>{ const tz=A('zack'), g=strahlen(s,'#7CC7EC','#D6F0FC'), k=1.62, n=13, dt=(tz-t0)*.62/11, M=F.planer, oben=M.adresse[1]-150, B=390*k, H=720*k, v=[M.vorschlag[0]*k-90,(M.vorschlag[1]-oben)*k-8];
    const dev=teil(s,'',`<div style="position:relative;width:${B+36}px;height:${H+36}px;border-radius:70px;background:#101318;box-shadow:0 0 0 3px #3A4350,0 40px 90px rgba(18,38,58,.45)"><div style="position:absolute;left:18px;top:18px;width:${B}px;height:${H}px;border-radius:54px;overflow:hidden;background:var(--bg)">${Array.from({length:n},(_,i)=>`<img src="${AUF}adr${String(i).padStart(2,'0')}.png" style="position:absolute;left:0;top:${-oben*k}px;width:100%;visibility:hidden">`).join('')}<i style="position:absolute;left:${v[0]}px;top:${v[1]}px;width:86px;height:86px;margin:-43px;border-radius:50%;background:rgba(18,38,58,.28);border:5px solid var(--tinte)"></i></div></div>`);
    const Bi=[...dev.querySelectorAll('img')], tipp=dev.querySelector('i'), kopf=kopfzeile(s,teilen(T.ort.text),176,560,112,''); for(let i=0;i<11;i++) sfx(t0+.03+i*dt,'taste',.55+.2*wurf(i),(wurf(i+4)-.5)*.5,{ton:i}); sfx(tz-.17,'plopp',.7,0,{ton:3});
    return t=>{ g(t,360,760,14); const i=t<t0+.03 ? 0 : t>t0+.03+11.3*dt ? 12 : klemm(Math.floor((t-t0-.03)/dt)+1,0,11), zo=io(anteil(t,t0,tz)), q=mix(.9,1.04,zo)*(.95+.05*feder(t-t0+.08,2.4,8)), u=anteil(t,tz-.24,tz-.02); Bi.forEach((e,j)=>{ e.style.visibility=j===i?'visible':'hidden'; });
      setz(dev,{y:392+(H+36)*q/2-10*zo,s:q,r:mix(-2.4,.4,zo)}); tipp.style.transform=`scale(${1.5-.7*raus(u*2)+.35*klemm(u*2-1)})`; tipp.style.opacity=u<=0?0:1-klemm(u*2-1); kopf(t,t0-.03); }; };

  // ───────── 4b „Zack!“ Aus der Stadtkarte wird vor den Augen die Schatzkarte (beide deckungsgleich, siehe aufnahme.cjs)
  const karte=(s,t0)=>{ const tk=A('karte'), te=w('karte','eure',.4), td=w('karte','drei',.08), ts=w('karte','Schatzkarte',.72), m0=tk+.1, m1=te+.32, h=himmel(s), M=F.karte, P=M.stationen, FARB=['#8E4EC6','#E23A3F','#F28C1B','#B9860B','#C2410C','#3A9D4B','#2B6FE0'], quer=M.gedreht;   // quer: im Planer hochkant, die gemalte Karte dreht sich beim Verwandeln in ihre Lage
    const mitte=[0,1].map(i=>(Math.min(...P.map(p=>p[i]))+Math.max(...P.map(p=>p[i])))/2), haus='<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"><path d="M4 11 12 4l8 7v9H4z"/></svg>', lk=teil(s); lk.style.width='1588px'; lk.style.height='1123px';
    lk.innerHTML=`<div style="position:absolute;inset:0;border-radius:14px;box-shadow:0 60px 140px rgba(18,38,58,.6)"></div><img class="plan" src="${AUF}stadtplan.svg" style="position:absolute;left:${-M.umland}px;top:${-M.umland}px;width:${1588+2*M.umland}px;height:${1123+2*M.umland}px"><svg width="1588" height="1123" style="position:absolute;inset:0"><polyline points="${M.weg.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--akzent)" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></svg>${P.map((p,i)=>`<div class="b-teil pin" style="width:74px;height:74px;border-radius:50%;background:${FARB[i]};border:6px solid #fff;color:#fff;display:grid;place-items:center;font-size:42px;line-height:1;box-shadow:0 8px 18px rgba(18,38,58,.45)">${i?i+1:haus}</div>`).join('')}<img class="gemalt" src="${AUF}schatzkarte.jpg" style="position:absolute;inset:0;width:100%;height:100%;border-radius:14px"><div class="ring" style="position:absolute;border-radius:50%;border:16px solid #FFE48A;box-shadow:0 0 60px 26px rgba(255,214,90,.9),inset 0 0 60px 20px rgba(255,255,255,.8)"></div>`;
    const plan=lk.querySelector('.plan'), linie=lk.querySelector('polyline'), pins=[...lk.querySelectorAll('.pin')], gemalt=lk.querySelector('.gemalt'), ring=lk.querySelector('.ring'), zs=teil(s,'',Q.ZACKEN), za=wort(s,T.ort.ausruf,520,260,'gelb'), kopf=kopfzeile(s,teilen(T.ort.kopf),172,610,86,'dunkel'), dauer=aufkleber(s,T.ort.chips[0]), schleier=el(s,'div'), f=spricht(s,K.stand), achse=quer?1:0, s0=Math.min(quer?.86:1.16, 560/(Math.max(...P.map(p=>p[achse]))-Math.min(...P.map(p=>p[achse])))*(quer?1.6:1));   // alle Stationen im Bild
    schleier.style.cssText='position:absolute;left:0;right:0;top:0;height:380px;z-index:15;background:linear-gradient(#8FD3F4,#ACDFF7 78%,rgba(172,223,247,0))';   // freier Himmel hinter der Überschrift, solange die Karte noch groß ist
    sfx(t0-.42,'anlauf',.8,0,{dauer:.42}); sfx(t0,'schlag',1.1); sfx(t0,'wusch',.7); P.forEach((p,i)=>sfx(t0+.05+i*.062,'ton',.7,(i-3)*.12,{ton:i})); sfx(m0,'zauber',1,0,{dauer:m1-m0}); sfx(ts,'funkeln',.9); sfx(ts,'papier',.7); sfx(td,'stempel',.9);
    return t=>{ h(t); const zo=io(anteil(t,te-.12,ts+.18)), v=stoss(t,t0,20,.35), k=mix(s0*(1.08-.08*raus((t-t0)/.3)),.437,zo)*(1+.02*Math.sin(Math.PI*zo)), dr=mix(quer?90:-2,-2.4,zo), r=dr*Math.PI/180, dx=(794-mix(mitte[0],794,zo))*k, dy=(561.5-mix(mitte[1],561.5,zo))*k;
      setz(lk,{x:360+dx*Math.cos(r)-dy*Math.sin(r)+v[0],y:mix(quer?532:724,632,zo)+dx*Math.sin(r)+dy*Math.cos(r)+v[1],s:k,r:dr}); linie.style.strokeDashoffset=1-raus((t-t0-.02)/.42);
      pins.forEach((e,i)=>{ const ab=t0+.05+i*.062, u=anteil(t,ab,ab+.13), n=Math.max(0,t-ab-.13), fall=(1-u*u)*260; setz(e,{x:P[i][0]-(quer?fall:0),y:P[i][1]-(quer?0:fall),r:-dr,s:u<=0?0:1.44/s0*(1+.35*Math.exp(-9*n)*Math.sin(n*24)),o:u<=0?0:1}); });
      const R=t<m0?0:(rein(anteil(t,m0,m1)*.62+.38)-rein(.38))*1900, [hx,hy]=P[0]; gemalt.style.clipPath=`circle(${R.toFixed(1)}px at ${hx}px ${hy}px)`; gemalt.style.visibility=R>0?'visible':'hidden'; plan.style.visibility=t>m1?'hidden':'visible'; plan.style.maskImage=plan.style.webkitMaskImage=R>0 ? `radial-gradient(circle at ${hx+M.umland}px ${hy+M.umland}px,transparent ${R.toFixed(1)}px,#000 ${(R+2).toFixed(1)}px)` : 'none';   // der Ring verwandelt die Karte und verschluckt die Stadt ringsum
      Object.assign(ring.style,{left:hx-R+'px',top:hy-R+'px',width:2*R+'px',height:2*R+'px',opacity:R>4&&t<m1+.05?1:0});
      const aus=anteil(t,tk-.04,tk+.1); setz(zs,{y:300,s:(.5+.5*feder(t-t0+.06,2.6,7))*(1+.4*aus),r:8*Math.sin(t*5),o:1-aus}); setz(za,{x:360+v[0],y:300+v[1],s:(.45+.55*feder(t-t0+.07,2.7,7))*(1+.4*aus),r:-6,o:1-aus}); schleier.style.opacity=anteil(t,te-.12,te+.08)*(1-anteil(t,ts+.1,ts+.35)); kopf(t,te-.05); popp(dauer,t,td-.02,{x:532,y:1082,r:-8+3*Math.sin(t*4),s:1+.05*Math.max(0,Math.sin((t-td)/takt*Math.PI*2))*(t>ts?1:0),von:2.2});
      f.male(t); setz(f,{x:196,y:mix(1700,1120,raus((t-ts+.3)/.35))-12*Math.abs(Math.sin(t*8)),r:3*Math.sin(t*7)}); knall(t,ts,{y:640,n:46,art:'stern',farben:FARBEN,kraft:1500,dauer:1.1,ring:260}); if(t>ts-.1) funkeln(t,[[70,470,30,.1],[660,500,34,.4],[90,860,28,.7],[640,840,30,.9]]); }; };

  return {A,L,w,sfx,spricht,pille,tafel,blatt,aufkleber,popp,kopfzeile,FARBEN,ruf,weg,adresse,karte};
}
