// Szenen der Trailer (UNICORN-507): je Satz der Figur ein bis drei Bilder, geschnitten auf den Takt der Musik.
// Zeiten kommen aus zeiten4, Texte und Zahlen aus daten4 (stimmen/trailer-daten.cjs), Größen und Bilder je Schatzsuche aus dem Drehbuch
// (stimmen/trailer/fassung4/<thema>.json, Feld „buehne“). Hier steht kein Satz und keine Zahl.
// Jede Szene meldet mit sfx() auch ihre Geräusche an, so stehen Bild und Ton an einer Stelle (Namen in ton.py, klang()).
import * as Q from './bausteine.js';
const {el,teil,setz,bild,wort,strahlen,himmel,figur,bande,strasse,knall,regen,funkeln,wolke,stoss,wurf,klemm,anteil,raus,rein,io,feder,mix}=Q;

// Regenbogen beim Einhorn: Ausschnitt bis zum Bogen mit Radius r
const bogenPfad=r=>{ const m=900/800, x=405*m, y=490*m, u=613*m, R=r*m; return r<=0 ? 'circle(0)' : `path("M ${x-R} ${u} L ${x-R} ${y} A ${R} ${R} 0 0 1 ${x+R} ${y} L ${x+R} ${u} Z")`; };
// Zeile in zwei etwa gleich lange Hälften teilen
const teilen=txt=>{ const W=txt.split(' '); let best=[1e9,txt]; for(let i=1;i<W.length;i++){ const a=W.slice(0,i).join(' '), b=W.slice(i).join(' '), m=Math.max(a.length,b.length); if(m<best[0]) best=[m,a,b]; } return best.slice(1); };

export async function bauen(){
  const F=await (await fetch('/aufnahme/film.json')).json(), D=F.daten, Z=F.zeit, K=F.buehne, TH=D.thema, takt=Z.schlag, huelle=Z.huelle||[], AUF='/aufnahme/', TP='themen/'+TH+'/';
  const T={}, PH={}; D.tafeln.forEach(t=>{ T[t.art]=t; }); Z.phrasen.forEach(p=>{ PH[p.k]=p; });
  const FIG=await Q.figurLaden(TH), [truheZu,truheOffen]=TH==='piraten' ? await Promise.all(['truhe-zu','truhe-offen'].map(n=>Q.freistellen(TP+'bilder/'+n+'.webp'))) : [];
  const A=k=>PH[k].start, L=k=>PH[k].laenge;
  // Zeit eines Wortes; hat die Phrase keine Wortzeiten, ein Anteil ihrer Länge
  const w=(k,anfang,ersatz=0)=>{ const x=PH[k].worte.find(q=>q[0].toLowerCase().startsWith(anfang.toLowerCase())); return x ? Math.max(A(k),x[1]) : A(k)+ersatz*L(k); };
  const welt=document.getElementById('welt'), S=[], MARKEN=[];
  const sfx=(t,s,l=1,p=0,mehr)=>MARKEN.push(Object.assign({t:+t.toFixed(3),s,l,p},mehr||{}));   // Zeit, Geräusch, Lautstärke, links/rechts
  // art = Übergang: links, rechts, hoch (schieben), iris (Kreis), stich (Ruck nach vorn)
  const szene=(name,von,art,mach)=>{ const sec=el(welt,'section','b-szene'); sec.dataset.name=name; S.push({name,von,art,sec,male:mach(sec,von)}); };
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
  szene('ruf',0,'',s=>{
    const g=strahlen(s,'var(--a1)','var(--a2)','50% 62%'), f=spricht(s,K.nah.h), W=T.geschichte.ruf.map((x,i)=>wort(s,x,K.ruf[i][1],K.ruf[i][2],i%2?'gelb':'')), Y=W.length>1 ? [212,392] : [262];
    const ab=K.ruf.map(([x])=>x===0 ? 0 : Array.isArray(x) ? w('ruf',x[0],.4)+x[1] : w('ruf',x,.45)), blase=K.vorher ? wort(s,K.vorher,300,260,'gelb') : null, letztes=ab[ab.length-1];
    sfx(0,'schlag',.9); ab.forEach((x,i)=>i&&sfx(x,'schlag',.7)); if(blase) sfx(ab[0],'schlag',1);
    return t=>{ g(t,360,790,34); Q.tempo(t); const a=stoss(t,0,20,.4), b=stoss(t,letztes,20,.4);
      f.male(t,{lid:0,offen:blase&&t<ab[0]-.02 ? .75 : -1}); setz(f,{x:K.nah.x+a[0]+b[0],y:K.nah.y+a[1]+b[1]-Math.abs(Math.sin(t*9))*7,s:.88+.12*feder(t+.08,2.2,7)+.045*t,r:-3+3*Math.sin(t*8)});
      if(blase) setz(blase,{x:560,y:250,s:t<ab[0]?feder(t+.04,3,8):0,r:14});
      W.forEach((e,i)=>{ const v=stoss(t,ab[i],10,.3); setz(e,{x:360+v[0],y:Y[i]+v[1],s:feder(t-ab[i]+.075,2.7,12.5)*(1+.03*Math.sin(t*20)*Math.exp(-3*(t-ab[i]))),r:i%2?3.5:-4.5,o:t>=ab[i]-.075?1:0}); }); }; });

  // ───────── 1b nur Ritter: Pfff. Musik weg, alles grau, das Feuer geht nicht an
  if(PH.pfff) szene('pfff',A('pfff'),'',(s,t0)=>{
    el(s,'div').style.cssText='position:absolute;inset:0;background:radial-gradient(circle at 50% 60%,#D7DEE4 0,#9AA7B2 80%)';
    const f=spricht(s,980), e=wort(s,PH.pfff.text,340,150,'dunkel'), tp=w('pfff','Pfff',.5); f.style.filter='grayscale(.45)'; sfx(tp,'pfff',.9);
    return t=>{ f.male(t,{lid:t<tp-.05?0:1,offen:t<tp?.15:t<tp+.3?.8:0}); setz(f,{x:400,y:800-(t<tp?(t-t0)*40:-22*raus((t-tp)/.2)),sx:1,sy:t<tp?1+.05*anteil(t,t0,tp):1-.03*raus((t-tp)/.15)});
      for(let i=0;i<4;i++) wolke(t,tp+i*.05,122-i*26-70*(t-tp),606-i*30-50*(t-tp),18+i*8,'#EEF2F5',7,.6);
      setz(e,{x:214,y:318-34*raus((t-tp)/.6),s:t<tp?0:.7+.3*feder(t-tp,2,6),r:-8+4*Math.sin(t*9)}); }; });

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
  szene('weg',A('weg'),'stich',(s,t0)=>{ const tw=w('weg',K.weg.wort,.6), male=FEHLT[TH](s,t0,tw), kl=wort(s,T.geschichte.fehlt[0],620,70), gr=wort(s,T.geschichte.fehlt[1],620,K.weg.max,'gelb');
    return t=>{ male(t); const u=feder(t-t0+.05,2.8,9), v=stoss(t,tw,12,.3); setz(kl,{y:196-(1-u)*70,s:u,r:-2}); setz(gr,{x:360+v[0],y:330+v[1],s:t<tw-.04?0:.4+.6*feder(t-tw+.06,2.5,7),r:-4}); }; });

  // ───────── 1d Wer?: Frage an die Eltern
  szene('wer',A('wer'),'stich',(s,t0)=>{ const g=strahlen(s,'var(--a3)','var(--a1)','50% 60%'), f=spricht(s,K.nah.h*1.02), W=T.geschichte.frage.map((x,i)=>wort(s,x,590,150,i?'gelb':'')), fr=[230,170,200,150].map((px,i)=>wort(s,'?',200,px,i%2?'':'gelb'));
    const ort=[[102,560,-18],[640,520,16],[70,860,-10],[655,800,14]]; sfx(t0,'wusch',.5); ort.forEach((p,i)=>sfx(t0+.08+i*.13,'plopp',.5,i%2?.55:-.55,{ton:i}));
    return t=>{ g(t,360,800,-30); f.male(t); const u=raus((t-t0)/.24); setz(f,{x:K.nah.x,y:K.nah.y+60,s:mix(1.22,1.06,u)+.05*(t-t0),r:mix(9,-4,u)+2*Math.sin(t*6)});
      ort.forEach((p,i)=>popp(fr[i],t,t0+.08+i*.13,{x:p[0],y:p[1]+10*Math.sin(t*6+i),r:p[2]})); W.forEach((e,i)=>popp(e,t,t0-.03+i*.16,{y:[206,342][i],r:[-2,2][i],hoch:-60})); }; });

  // ───────── 1e Eure Geburtstagsbande!
  szene('bande',A('bande'),'hoch',(s,t0)=>{ const h=himmel(s), str=strasse(s,TH), W=T.geschichte.antwort.map((x,i)=>wort(s,x,[300,640,560][i],[92,150,196][i],['dunkel','','gelb'][i])), tg=w('bande','Geburt',.2), ab=[t0,tg-.03,tg+.24];
    const B=bande(s,[{i:3,x:92,y:1168,s:1.18,ph:.1,hut:1},{i:0,x:628,y:1172,s:1.2,ph:.6},{i:4,x:246,y:1196,s:1.3,ph:.42},{i:2,x:490,y:1200,s:1.32,ph:.85,hut:1},{i:1,x:368,y:1236,s:1.46,ph:0,hut:TH!=='piraten'}],TH);
    sfx(t0+.02,'jubel',.7); sfx(t0,'wusch',.6); sfx(tg,'schlag',.8);
    return t=>{ h(t); str(t,t0); B(t,takt,0,feder(t-t0+.1,1.9,6.5)); W.forEach((e,i)=>popp(e,t,ab[i],{y:[166,284,434][i],r:[-3,-3,3][i],hoch:-50})); regen(t,t0-.1,t0+1.2,{n:80,farben:FARBEN,v:900}); }; });

  // ───────── 2a Der Schatz? Die Karte mit dem Fragezeichen dreht sich um
  szene('schatz',A('schatz'),'iris',(s,t0)=>{ const ti=A('ist'), g=strahlen(s,'#F2B632','#FFF1B8','50% 54%'), hin=teil(s,'b-karte','<div style="width:100%;height:100%;display:grid;place-items:center;background:radial-gradient(circle,var(--a2),var(--a1));color:#fff;font-size:330px;line-height:1;text-shadow:0 14px 0 rgba(0,0,0,.22)">?</div>'), vor=teil(s,'b-karte','<img src="'+TP+K.schatz+'">');
    [hin,vor].forEach(e=>{ e.style.width=e.style.height='530px'; }); const k1=wort(s,T.ziel.frage,540,120), k2=wort(s,T.ziel.kopf,640,120), ta=tafel(s,T.ziel.text,600,54), gold=TH==='piraten'||TH==='ritter';
    sfx(t0,'wusch',.6); sfx(t0+.02,'trommel',.7,0,{dauer:ti-t0}); sfx(ti,'schlag',1); sfx(ti,'funkeln',1); sfx(ti+.02,gold?'muenzen':'pling',.8);
    return t=>{ g(t,360,690,24+(t>ti?26:0)); const ry=io(anteil(t,ti-.09,ti+.2))*180, zit=t<ti?Math.sin(t*46)*(2+7*anteil(t,t0+.2,ti)):0, k=t<ti?.3+.7*feder(t-t0+.06,2.3,7):1+.16*Math.exp(-7*(t-ti))*Math.cos((t-ti)*20)+.025*(t-ti);
      setz(hin,{x:360+zit*.4,y:690,s:k,r:zit*.4-2,ry,o:ry<90?1:0}); setz(vor,{y:690,s:k,r:2,ry:ry-180,o:ry>=90?1:0}); setz(k1,{y:236,s:t<ti-.04?feder(t-t0+.05,2.8,8):0,r:-3}); popp(k2,t,ti-.01,{y:236,r:-2,hoch:-40}); popp(ta,t,ti+.2,{y:1090,hoch:70});
      knall(t,ti,{y:690,n:64,art:gold?'taler':TH==='dino'?'blatt':'stern',farben:FARBEN,kraft:1500,g0:12,g1:28,dauer:1.35,ring:200}); if(t>ti) funkeln(t,[[120,470,30,0],[610,500,36,.3],[96,900,26,.55],[640,880,30,.8],[360,372,24,.45]]); }; });

  // ───────── 2b Sieben Stationen: ein Bild je Station, im Tempo der Silben. Station ohne Bild: Fragezeichen
  szene('sieben',A('sieben'),'stich',(s,t0)=>{ const g=strahlen(s), n=T.ziel.zahl, dt=L('sieben')*.95/n, P=K.stationen.slice(0,n), wo=wort(s,T.ziel.einheit,600,150), Nr=P.map((p,i)=>wort(s,String(i+1),260,260,'gelb'));
    const Kt=P.map(p=>{ const e=teil(s,'b-klein',p ? '<img src="'+TP+p+'">' : '<div style="width:100%;height:100%;border-radius:20px;display:grid;place-items:center;background:var(--hauch);color:var(--a1);font-size:230px;line-height:1">?</div>'); e.style.width=e.style.height='410px'; return e; });
    P.forEach((p,i)=>sfx(t0+i*dt,'karte7',.75,i%2?.35:-.35,{ton:i}));
    return t=>{ g(t,360,720,40); const jetzt=klemm(Math.floor((t-t0)/dt),0,n-1); popp(wo,t,t0+.05,{y:1010,r:-3,hoch:80});
      Kt.forEach((e,i)=>{ const ab=t0+i*dt-.05, u=raus((t-ab)/.15), seite=i%2?1:-1; setz(e,{x:360+(1-u)*seite*620+(wurf(i)-.5)*60,y:690+(1-u)*-160+(wurf(i+3)-.5)*50,s:mix(1.35,1,u),r:(wurf(i+5)-.5)*22+(1-u)*seite*40,o:t<ab?0:1}); });
      Nr.forEach((e,i)=>setz(e,{y:300,s:i===jetzt?.86+.14*feder(t-(t0+i*dt)+.04,3.5,10):0,r:-4})); }; });

  // ───────── 2c Sammeln bis zum Schatz, je Schatzsuche ein eigenes Bild
  const SAMMELN={
    einhorn(s,t0){ s.style.background='radial-gradient(circle at 50% 54%,#F0EEFA 0,#F0EEFA 52%,#C9C0EE 100%)'; const ts=w('weg2','wieder',.62), grau=bild(s,TP+'bilder/bau-grau.webp',900,900,'b-weich'), bunt=bild(s,TP+'bilder/bau-bunt.webp',900), f=spricht(s,560), R=[96,140,182,222,262,302,338], tb=R.map((r,i)=>t0+.02+i*(ts-t0)/6.2);
      tb.forEach((x,i)=>sfx(x,'ton',.8,0,{ton:i})); sfx(ts,'funkeln',1); sfx(ts,'schlag',.8); sfx(ts+.1,'jubel',.55);
      return t=>{ const n=tb.filter(x=>t>=x).length-1, puls=1+(n>=0?.035*Math.exp(-9*(t-tb[n])):0)+(t>ts?.05*feder(t-ts,2,5):0); bunt.style.clipPath=bogenPfad(n<0?0:mix(n?R[n-1]:70,R[n],raus((t-tb[n])/.12))); [grau,bunt].forEach(e=>setz(e,{x:362,y:690,s:puls}));
        knall(t,ts,{y:520,n:60,art:'stern',farben:Q.BUNT,kraft:1500,dauer:1.2,ring:150}); if(t>ts) funkeln(t,[[110,520,34,0],[610,560,40,.3],[360,300,34,.6],[210,360,26,.8],[520,380,28,.15]]); f.male(t); setz(f,{y:1500-raus((t-ts+.32)/.3)*360-16*Math.abs(Math.sin(t*10)),r:5*Math.sin(t*9)}); }; },
    piraten(s,t0){ const g=strahlen(s), W2=teil(s), R=Q.fetzen(W2,AUF+'schatzkarte.jpg',690,488), tx=w('x','das',.16), tr=w('x','zeigt',.46), tf=R.map((e,i)=>t0+.03+i*(A('x')-t0)/7.4), X=teil(s,'',Q.KREUZ), zu=bild(s,truheZu,760,760,'b-boden'), offen=bild(s,truheOffen,760,760,'b-boden'), ziel=F.karte.stationen[6];
      tf.forEach((x,i)=>sfx(x,'karte7',.7,i%2?.3:-.3,{ton:i})); sfx(tx,'stempel',1); sfx(tr-.12,'truhe',.9); sfx(tr,'muenzen',1); sfx(tr,'schlag',.7);
      return t=>{ g(t,360,740,20); const zo=io(anteil(t,tx-.05,tx+.3)), k=mix(1,2.1,zo), mx=(ziel[0]/1588-.5)*690, my=(ziel[1]/1123-.5)*488, auf=t>=tr, v=stoss(t,tr,16,.35); setz(W2,{x:360-mx*k*zo,y:760-my*k*zo,s:k,o:1-anteil(t,tr-.08,tr+.04)});
        R.forEach((e,i)=>{ const u=raus((t-tf[i]+.06)/.2), a=Math.atan2(e.o.my-.5,e.o.mx-.5); setz(e,{x:Math.cos(a)*(1-u)*760,y:Math.sin(a)*(1-u)*820,s:mix(1.7,1,u),r:(1-u)*(wurf(i)-.5)*220,o:t<tf[i]-.06?0:1}); });
        setz(X,{y:760,s:t<tx-.03||t>tr?0:(.5+.5*feder(t-tx+.05,2.6,7))*(1+.1*Math.sin(t*22)),r:-6}); setz(zu,{y:800,s:t<tr-.16?0:.75+.25*feder(t-tr+.2,3,9),r:Math.sin(t*50)*2,o:auf?0:1}); setz(offen,{x:360+v[0],y:790+v[1],s:auf?1+.12*Math.exp(-7*(t-tr))*Math.cos((t-tr)*18):0});
        for(let i=0;i<3;i++) knall(t,tr+i*.09,{x:350,y:700,n:34,art:'taler',kraft:1700,g0:18,g1:36,von:40,bis:140,dauer:1.4,saat:i+2,schwere:2300,ring:120}); if(auf) funkeln(t,[[150,560,34,0],[600,600,40,.3],[330,420,30,.6]]); }; },
    dino(s,t0){ const g=strahlen(s,'#E08A1E','#FFE3A3'), tn=w('weg2','Nest',.78), tk=w('knack','knack',.1), ts=Math.max(tk+.26,A('knack')+.5), Bl=[0,1,2,3,4,5,6].map(()=>{ const e=bild(s,TP+'bilder/farnblatt.webp',380); e.style.filter='saturate(1.6) brightness(.78)'; return e; }), ei=bild(s,TP+'bilder/dinoei.webp',400), ri=teil(s,'',Q.RISS), pi=bild(s,TP+'figuren/pieps.webp',680), wp=wort(s,'Pieps!',420,150,'gelb'), tb=Bl.map((e,i)=>t0+.05+i*(tn-t0)/6.6);
      tb.forEach((x,i)=>sfx(x,'karte7',.65,i%2?.3:-.3,{ton:i})); sfx(tk,'knack',1); sfx(tk+.02,'schlag',.6); sfx(ts,'schlag',.9); sfx(ts+.08,'pieps',1); sfx(ts,'funkeln',.7);
      return t=>{ g(t,360,800,22); const auf=t>=ts-.02, v=stoss(t,tk,14,.3), wackel=t>tn?Math.sin(t*34)*(t>tk?6:3):0, n=tb.filter(x=>t>=x+.06).length-1, puls=n>=0?.07*Math.exp(-9*(t-tb[n]-.06)):0; Bl.forEach((e,i)=>{ const u=raus((t-tb[i]+.06)/.22), wi=-150+i*50, a=(wi-90)*Math.PI/180; setz(e,{x:360+Math.cos(a)*(150+(1-u)*700),y:940+Math.sin(a)*(60+(1-u)*700),r:wi*.62+(1-u)*160,o:auf||t<tb[i]-.06?0:1}); });
        setz(ei,{x:360+v[0],y:750+v[1]-puls*300,s:auf?0:(.6+.4*feder(t-t0+.1,2.4,7))*(1+puls),r:wackel}); setz(ri,{x:360+v[0],y:750+v[1],r:wackel,o:!auf&&t>=tk?1:0}); setz(pi,{y:800,s:auf?.5+.5*feder(t-ts+.05,2.2,6):0,r:3*Math.sin(t*9)}); popp(wp,t,ts+.12,{y:1180,r:-5});
        wolke(t,ts,360,860,120,'#FFFDF2',12,.3); knall(t,ts,{y:720,n:50,art:'blatt',farben:['#7CC46A','#4FA552','#A9DB8F','#FFD23F'],kraft:1500,g0:16,g1:32,ring:150}); }; },
    ritter(s,t0){ const g=strahlen(s,'#4A1230','#A3214A','50% 70%'), tw=w('wusch','wusch',.12), tv=w('wusch','zeigt',.58), topf=bild(s,TP+'karte/topf.webp',600,538), FA=['#F2B90F','#2563EB','#9333EA','#DC2626','#16A34A','#F97316'], suppe=teil(s), fl=bild(s,TP+'bilder/flamme.webp',560,834), fl2=bild(s,TP+'bilder/flamme.webp',330,490), dodo=bild(s,TP+'bilder/dodostrahlt.webp',560), sch=teil(s,'b-karte','<img src="'+TP+K.schatz+'">');
      const St=FA.map(c=>teil(s,'','<svg width="150" height="150" viewBox="0 0 100 100"><path d="M50 6l12 27 30 3-22 20 6 29-26-15-26 15 6-29L8 36l30-3z" fill="'+c+'" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>')), tb=FA.map((c,i)=>t0+.03+i*(tw-t0)/6.3); sch.style.width=sch.style.height='500px'; suppe.style.cssText+='width:360px;height:96px;border-radius:50%';
      tb.forEach((x,i)=>sfx(x+.09,'platsch',.75,i%2?.3:-.3,{ton:i})); sfx(tw,'feuer',1); sfx(tw,'schlag',.9); sfx(tv,'muenzen',1); sfx(tv,'funkeln',.8);
      return t=>{ g(t,360,980,16); const n=tb.filter(x=>t>=x+.1).length-1, auf=t>=tw, v=stoss(t,tw,18,.4), hoch=raus((t-tv+.05)/.25), u=auf?raus((t-tw)/.22):0, fk=1+.07*Math.sin(t*29);
        setz(topf,{x:360+v[0],y:1010+v[1]+hoch*150,s:1+(n>=0?.05*Math.exp(-10*(t-tb[n]-.1))*Math.cos((t-tb[n])*30):0)}); suppe.style.background=n<0?'#F6EAD7':`radial-gradient(ellipse,#fff 0,${FA[n]} 70%)`; setz(suppe,{x:353+v[0],y:868+v[1]+hoch*150});
        St.forEach((e,i)=>{ const q=anteil(t,tb[i]-.12,tb[i]+.1); setz(e,{x:mix([80,640,200,560,110,610][i],360,q),y:mix(-90,850,q*q),s:mix(1.1,.7,q),r:q*400*(i%2?1:-1),o:q<=0||q>=1?0:1}); }); for(let i=0;i<=n;i++) knall(t,tb[i]+.1,{x:353,y:860,n:12,art:'funke',farben:[FA[i],'#fff'],kraft:620,von:40,bis:140,g0:14,g1:26,dauer:.5,schwere:2200,saat:i});
        setz(fl,{x:353,y:900-330*u,sx:u*fk*(1-.25*hoch),sy:u*(1+.09*Math.sin(t*37))*(1-.25*hoch),o:auf?1-.2*hoch:0}); setz(fl2,{x:353,y:900-120*u,sx:u*(1-.06*Math.sin(t*33)),sy:u*fk,o:auf?1:0}); setz(dodo,{x:mix(1100,560,raus((t-tw-.12)/.3)),y:1010,s:1+.02*Math.sin(t*12),o:auf?1:0}); setz(sch,{y:mix(980,640,hoch),s:t<tv-.05?0:.4+.6*feder(t-tv+.05,2.2,6.5),r:-3});
        knall(t,tw,{x:353,y:820,n:50,art:'funke',farben:['#FFD23F','#FF7A3D','#fff'],kraft:1500,von:30,bis:150,g0:8,g1:20,dauer:1,schwere:500}); knall(t,tv,{y:560,n:46,art:'taler',kraft:1500,g0:16,g1:32,von:20,bis:160,dauer:1.4,schwere:2300,ring:150}); }; }};
  szene('sammeln',A('weg2'),'',(s,t0)=>{ const male=SAMMELN[TH](s,t0), kl=tafel(s,T.ziel.klein,620,42); return t=>{ male(t); popp(kl,t,t0+.04,{y:236,hoch:-90}); }; });

  // ───────── 3 Mit Tablet: das Gerät wacht auf, die Figur spricht daraus
  szene('tablet',A('mit'),'links',(s,t0)=>{ const ti=A('ich'), tf=A('fuehre'), h=himmel(s), M=F.tablet, k=.93, B=600*k, H=800*k, KOPF=teilen(T.geraet.kopf);
    const dev=teil(s,'',`<div style="position:relative;width:${B+44}px;height:${H+44}px;border-radius:54px;background:#101318;box-shadow:0 0 0 3px #3A4350,0 40px 90px rgba(18,38,58,.5)"><div style="position:absolute;left:22px;top:22px;width:${B}px;height:${H}px;border-radius:34px;overflow:hidden;background:#05070B"><img src="${AUF}tablet.png" style="position:absolute;inset:0;width:100%;height:100%"><div class="platz" style="position:absolute;inset:0"></div><div class="aus" style="position:absolute;inset:0;background:#05070B"></div><div class="glanz" style="position:absolute;left:-60%;top:-20%;width:50%;height:150%;transform:rotate(18deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)"></div></div></div>`);
    const f=spricht(dev.querySelector('.platz'),M.hoehe*k), aus=dev.querySelector('.aus'), glanz=dev.querySelector('.glanz'), kopf=kopfzeile(s,KOPF,158,660,78,'dunkel'), mk=pille(s,T.geraet.marke,'gelb weg-marke mit'), W=T.geraet.worte.map((x,i)=>i===2 ? wort(s,x,600,118,'gelb') : pille(s,x,'akz',44)), C=T.geraet.chips.map(c=>pille(s,c,'',34)), tw=[w('fuehre','erzähle',.1),w('fuehre','führe',.42),w('fuehre','ihr',.66)];
    const B2=bande(s,[{i:3,x:70,y:1196,s:1.02,ph:.1,hut:1},{i:0,x:652,y:1198,s:1.04,ph:.6},{i:4,x:214,y:1226,s:1.1,ph:.42},{i:2,x:508,y:1228,s:1.12,ph:.85,hut:1},{i:1,x:362,y:1250,s:1.2,ph:0,hut:TH!=='piraten'}],TH);
    f.style.webkitMaskImage=f.style.maskImage='linear-gradient(#000 88%,transparent 99%)'; sfx(tw[2],'jubel',.7); sfx(tw[2],'schlag',.6); sfx(t0,'wusch',.8); sfx(ti-.05,'an',.9); sfx(ti,'funkeln',.6); tw.forEach((x,i)=>sfx(x,'plopp',.8,[-.4,.4,0][i],{ton:i+2}));
    return t=>{ h(t); const u=feder(t-t0+.05,1.9,6), an=t>=ti-.05, z=io(anteil(t,tf-.1,tf+.35)), g=raus((t-t0)/.45), fest=raus(anteil(t,tw[2]-.08,tw[2]+.22)), ruck=[0,1,2].reduce((a,i)=>a+(t>tw[i]-.03 ? .055*Math.exp(-8*(t-tw[i]+.03)) : 0),0), kipp=[-1,1,0].reduce((a,q,i)=>t>tw[i]-.03 ? q*2.2*Math.exp(-3*(t-tw[i]+.03)) : a,0);   // Ruck und Kippen bei jedem Wort
      setz(dev,{y:mix(1500,700,u)-z*18-fest*26,s:mix(mix(.86,.93,z),.9,fest)+.012*(t-t0)+ruck,ry:mix(-62,0,g)+3*Math.sin(t*1.7)*(1-z),r:mix(14,0,g)+kipp});
      aus.style.opacity=an?1-raus((t-ti+.05)/.14):.94; glanz.style.left=mix(-60,150,anteil(t,ti-.05,ti+.45))+'%'; f.male(t); setz(f,{x:M.mitte[0]*k,y:M.mitte[1]*k-5*Math.sin(t*6),s:1+.05*f.laut(t),r:-1.5+2.5*Math.sin(t*3.3)});
      if(an) funkeln(t,[[90,420,30,0],[640,470,34,.35],[110,980,26,.7],[610,1000,28,.5]]); knall(t,ti-.05,{y:600,n:26,art:'stern',farben:['#FFD23F','#fff'],kraft:1200,dauer:.8,schwere:300,ring:300}); kopf(t,ti-.02); popp(mk,t,t0+.12,{x:178,y:330,r:-7,s:1.08});
      W.forEach((e,i)=>popp(e,t,tw[i]-.03,{x:[196,452,360][i],y:[1098,1098,912][i],o:i<2?1-anteil(t,tw[2]-.06,tw[2]):1,r:[-4,3,-4][i],hoch:i===2?60:0})); C.forEach((c,i)=>popp(c,t,tf+.3+i*.14,{x:[190,520][i],y:1218}));
      if(t>tw[2]-.1){ B2(t,takt,0,feder(t-tw[2]+.1,1.9,6.5)); regen(t,tw[2]-.05,tw[2]+1,{n:70,farben:FARBEN,v:900}); } else B2(t,takt,900,0); }; });

  // ───────── 4a Adresse eintippen: der echte Planer, Buchstabe für Buchstabe (adr00 leer, adr01 bis adr11, adr12 mit Vorschlag)
  szene('adresse',A('adresse'),'hoch',(s,t0)=>{ const tz=A('zack'), g=strahlen(s,'#7CC7EC','#D6F0FC'), k=1.62, n=13, dt=(tz-t0)*.62/11, M=F.planer, oben=M.adresse[1]-150, B=390*k, H=720*k, v=[M.vorschlag[0]*k-90,(M.vorschlag[1]-oben)*k-8];
    const dev=teil(s,'',`<div style="position:relative;width:${B+36}px;height:${H+36}px;border-radius:70px;background:#101318;box-shadow:0 0 0 3px #3A4350,0 40px 90px rgba(18,38,58,.45)"><div style="position:absolute;left:18px;top:18px;width:${B}px;height:${H}px;border-radius:54px;overflow:hidden;background:var(--bg)">${Array.from({length:n},(_,i)=>`<img src="${AUF}adr${String(i).padStart(2,'0')}.png" style="position:absolute;left:0;top:${-oben*k}px;width:100%;visibility:hidden">`).join('')}<i style="position:absolute;left:${v[0]}px;top:${v[1]}px;width:86px;height:86px;margin:-43px;border-radius:50%;background:rgba(18,38,58,.28);border:5px solid var(--tinte)"></i></div></div>`);
    const Bi=[...dev.querySelectorAll('img')], tipp=dev.querySelector('i'), kopf=kopfzeile(s,teilen(T.ort.text),176,560,112,''); for(let i=0;i<11;i++) sfx(t0+.03+i*dt,'taste',.55+.2*wurf(i),(wurf(i+4)-.5)*.5,{ton:i}); sfx(tz-.17,'plopp',.7,0,{ton:3});
    return t=>{ g(t,360,760,14); const i=t<t0+.03 ? 0 : t>t0+.03+11.3*dt ? 12 : klemm(Math.floor((t-t0-.03)/dt)+1,0,11), zo=io(anteil(t,t0,tz)), q=mix(.9,1.04,zo)*(.95+.05*feder(t-t0+.08,2.4,8)), u=anteil(t,tz-.24,tz-.02); Bi.forEach((e,j)=>{ e.style.visibility=j===i?'visible':'hidden'; });
      setz(dev,{y:392+(H+36)*q/2-10*zo,s:q,r:mix(-2.4,.4,zo)}); tipp.style.transform=`scale(${1.5-.7*raus(u*2)+.35*klemm(u*2-1)})`; tipp.style.opacity=u<=0?0:1-klemm(u*2-1); kopf(t,t0-.03); }; });

  // ───────── 4b „Zack!“ Aus der Stadtkarte wird vor den Augen die Schatzkarte (beide deckungsgleich, siehe aufnahme.cjs)
  szene('karte',A('zack'),'stich',(s,t0)=>{ const tk=A('karte'), te=w('karte','eure',.4), td=w('karte','drei',.08), ts=w('karte','Schatzkarte',.72), m0=tk+.1, m1=te+.32, h=himmel(s), M=F.karte, P=M.stationen, FARB=['#8E4EC6','#E23A3F','#F28C1B','#B9860B','#C2410C','#3A9D4B','#2B6FE0'], quer=M.gedreht;   // quer: im Planer hochkant, die gemalte Karte dreht sich beim Verwandeln in ihre Lage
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
      f.male(t); setz(f,{x:196,y:mix(1700,1120,raus((t-ts+.3)/.35))-12*Math.abs(Math.sin(t*8)),r:3*Math.sin(t*7)}); knall(t,ts,{y:640,n:46,art:'stern',farben:FARBEN,kraft:1500,dauer:1.1,ring:260}); if(t>ts-.1) funkeln(t,[[70,470,30,.1],[660,500,34,.4],[90,860,28,.7],[640,840,30,.9]]); }; });

  // ───────── 5a Ohne Tablet: ihr lest vor
  szene('papier',A('ohne'),'rechts',(s,t0)=>{ const ti=A('ihr'), h=himmel(s), w3=blatt(s,'wegkarte3.png',330,451), w2=blatt(s,'wegkarte2.png',330,451), w1=blatt(s,'wegkarte1.png',350,478), le=blatt(s,'lesen.png',470,665), mk=pille(s,T.papier.marke,'gelb weg-marke ohne'), kopf=kopfzeile(s,teilen(T.papier.kopf),158,660,88,'dunkel'), lv=wort(s,T.papier.text,600,140,'gelb');
    sfx(t0,'papier',1); sfx(t0,'wusch',.6); sfx(ti,'schlag',.7); sfx(ti,'papier',.6);
    return t=>{ h(t); const U=i=>feder(t-t0-i*.07+.05,1.9,6.5), vor=io(anteil(t,ti-.05,ti+.3)), l=feder(t-t0-.12,1.9,6.5); setz(w3,{x:mix(1000,572,U(2)),y:mix(1300,770,U(2)),r:mix(60,15,U(2))}); setz(w2,{x:mix(1000,500,U(1)),y:mix(1300,740,U(1)),r:mix(50,7,U(1))}); setz(w1,{x:mix(1000,430,U(0)),y:mix(1300,730,U(0)),r:mix(40,0,U(0))});
      setz(le,{x:mix(-500,mix(232,318,vor),l),y:mix(1200,mix(800,745,vor),l),r:mix(-50,mix(-8,-3,vor),l),s:mix(1,1.16,vor)}); popp(mk,t,t0+.1,{x:190,y:372,r:-7,s:1.1}); kopf(t,t0+.02); popp(lv,t,ti+.05,{y:1140,r:-3,hoch:80}); }; });

  // ───────── 5b Ausdrucken, verstecken, losgehen: drei Wörter, drei Bilder
  szene('druck',A('druck'),'stich',(s,t0)=>{ const g=strahlen(s), wo=wort(s,T.papier.worte[0],610,170), bl=blatt(s,'wegkarte3.png',370,506), dr=teil(s,'',Q.DRUCKER); sfx(t0,'drucker',.9); sfx(t0,'schlag',.6);
    return t=>{ g(t,360,800,26); const u=raus((t-t0)/.5), y=mix(520,1010,Math.floor(u*7)/14+u*.5); setz(bl,{y}); bl.style.clipPath=`inset(${Math.max(0,(735-y+253)/5.06)}% 0 0 0)`; setz(dr,{x:360+Math.sin(t*70)*2.4*(1-u),y:640,s:.94+.06*feder(t-t0+.05,3,9)}); popp(wo,t,t0-.02,{y:270,r:-4,hoch:-70}); }; });
  szene('versteck',A('versteck'),'stich',(s,t0)=>{ const h=himmel(s), wo=wort(s,T.papier.worte[1],610,170,'gelb'), bl=blatt(s,'wegkarte2.png',300,410), bu=teil(s,'',Q.BUSCH), au=teil(s,'',Q.AUGEN); sfx(t0,'wusch',.7); sfx(t0+.3,'rascheln',.9);
    return t=>{ h(t); const u=io(anteil(t,t0+.02,t0+.36)), n=Math.max(0,t-t0-.3), q=Math.exp(-7*n)*Math.sin(n*34)*.05; setz(bl,{x:mix(560,392,u),y:mix(520,860,u),r:mix(30,-9,u),s:mix(1.1,1,u)}); setz(bu,{y:1040,sx:1+q,sy:1-q}); setz(au,{x:300,y:1010,s:t<t0+.36?0:1.35*feder(t-t0-.34,3,9)}); popp(wo,t,t0-.02,{y:270,r:3,hoch:-70}); }; });
  szene('los',A('los'),'stich',(s,t0)=>{ const h=himmel(s), str=strasse(s,TH), wo=wort(s,T.papier.worte[2],600,190), B=bande(s,[{i:5,x:92,y:1176,s:1.02,ph:.2,hut:1},{i:4,x:634,y:1180,s:1.04,ph:.7},{i:1,x:252,y:1236,s:1.2,ph:.45},{i:0,x:474,y:1240,s:1.22,ph:.95,hut:1}],TH); sfx(t0,'schlag',.7); sfx(t0,'rennen',.9); sfx(t0+.03,'jubel',.6);
    return t=>{ h(t); str(t,t0,1); B(t,takt*.62,20-(t-t0)*46,1); popp(wo,t,t0-.02,{y:280,r:-4,hoch:-70}); }; });

  // ───────── 5c Material? 0 €
  szene('material',A('material'),'stich',(s,t0)=>{ const tn=A('null'), g=strahlen(s,'#7CC7EC','#E4F5FD'), [mat,...zeiten]=T.papier.chips, k1=wort(s,T.papier.frage,590,170,'dunkel'), schild=teil(s,'',Q.ETIKETT), fr=wort(s,'?',300,330), nu=wort(s,mat.replace(/^Material\s*/,''),470,300), C=zeiten.map((c,i)=>pille(s,c,'',i?34:42));
    sfx(t0,'wusch',.6); C.forEach((c,i)=>sfx(t0+.12+i*.2,'plopp',.7,i?.3:-.3,{ton:i+1})); sfx(tn,'kasse',1); sfx(tn,'schlag',1.1); sfx(tn+.04,'jubel',.35);
    return t=>{ g(t,360,690,20); popp(k1,t,t0-.02,{y:250,r:-3,hoch:-70}); const v=stoss(t,tn,20,.35), auf=t>=tn-.03; setz(schild,{x:360+v[0],y:650+v[1],s:(.6+.4*feder(t-t0+.05,2.3,7))*(auf?1+.14*Math.exp(-7*(t-tn))*Math.cos((t-tn)*20):1),r:auf?-5+Math.sin(t*5)*2:Math.sin(t*14)*5});
      setz(fr,{x:372,y:668,s:auf?0:1+.05*Math.sin(t*16),r:6*Math.sin(t*12)}); setz(nu,{x:378+v[0],y:668+v[1],s:auf?.35+.65*feder(t-tn+.06,2.4,6.5):0,r:-5}); C.forEach((c,i)=>popp(c,t,t0+.12+i*.2,{y:[1010,1110][i],hoch:60})); knall(t,tn,{y:650,n:56,farben:FARBEN,kraft:1700,dauer:1.2,ring:220}); }; });

  // ───────── 6 Start: Preis, Adresse, Knopf, Finale. Bleibt stehen und füllt sich
  szene('start',A('preis'),'iris',(s,t0)=>{ const ta=A('auf'), te=A('ende'), tz=Z.schluss, [preis,konto]=T.start.preis.split(' · '), pw=preis.split(' '), zwei=pw.length>1, tk=w('preis','kostenlos',.22), to=w('preis','ohne',.5), tb=to+.3, tt=ta+.62, g=strahlen(s,'var(--a1)','var(--a2)','50% 30%');
    const me=teil(s,'','<div style="width:430px;height:430px;border-radius:50%;background:radial-gradient(circle,#fff,var(--hauch));border:16px solid var(--gold-a);box-shadow:0 0 0 9px var(--gold-b),0 26px 60px rgba(18,38,58,.45)"></div>'), kap=teil(s,'','<div style="position:relative;width:640px;height:760px"></div>'), f=spricht(kap.firstChild,K.schluss.h); kap.style.clipPath='path("M0 0 H640 V480 H519 A199 199 0 0 1 121 480 H0 Z")';   // Figur schaut oben aus dem Medaillon
    const P=pw.map((q,i)=>wort(s,q,zwei&&!i?420:640,zwei?(i?160:104):180,'gelb')), ko=pille(s,konto,'',40), ad=wort(s,T.start.adresse,486,128), rg=teil(s,'','<span class="b-ring" style="width:88px;height:88px;box-shadow:0 0 0 9px #fff,0 8px 20px rgba(18,38,58,.35)"></span>'), kn=teil(s,'b-vorn',`<div style="display:flex;align-items:center;justify-content:center;width:630px;height:126px;border-radius:999px;background:var(--sonne);color:var(--tinte);font-size:43px;box-shadow:0 12px 0 #D9A400,0 26px 50px rgba(18,38,58,.4);padding-top:6px">${T.start.knopf}</div>`), fi=teil(s,'b-vorn',Q.FINGER);
    const B=bande(s,[{i:3,x:60,y:1372,s:1.02,ph:.1,hut:1},{i:0,x:662,y:1372,s:1.02,ph:.6},{i:4,x:212,y:1392,s:1.06,ph:.42},{i:2,x:512,y:1392,s:1.06,ph:.85,hut:1},{i:1,x:362,y:1404,s:1.1,ph:0}],TH);
    sfx(t0,'wusch',.7); sfx(t0,'schlag',.9); sfx(to,'plopp',.9,0,{ton:3}); sfx(ta+.02,'schlag',.8); sfx(tb+.02,'plopp',.9,0,{ton:5}); sfx(tt+.18,'klick',1); sfx(te,'wusch',.5); sfx(tz-.12,'jubel',.9); sfx(tz,'schlag',1.2); sfx(tz,'funkeln',1);
    return t=>{ g(t,360,360,20); const huepf=t>=te?Math.abs(Math.sin((t-te)/takt*Math.PI))*34*(1-anteil(t,tz,tz+.4)):Math.abs(Math.sin(t/takt*Math.PI))*8, m=feder(t-t0+.05,2.1,6.5)*(1+(t>tz?.05*Math.exp(-5*(t-tz))*Math.cos((t-tz)*20):0)), puls=1+(t>tb+.4?.045*Math.max(0,Math.sin((t-ta)/takt*Math.PI*2)):0), q=anteil(t,tt-.25,tt+.15), ab=anteil(t,tt+.35,tt+.6), druck=t>tt+.1&&t<tt+.3;
      setz(me,{y:334,s:m}); setz(kap,{y:334-100*m,s:m}); f.male(t,{offen:t>tz+.05?.5:-1}); setz(f,{x:320+K.schluss.x,y:K.schluss.y-huepf*.7,s:1+.03*f.laut(t),r:4*Math.sin(t*6)*(t>te?1.4:1)});
      P.forEach((e,i)=>popp(e,t,(i?tk-.03:t0-.02),{y:zwei?[590,694][i]:650,r:-3,hoch:50})); popp(ko,t,to-.03,{y:zwei?800:778,r:2}); popp(kn,t,tb,{y:926,s:druck?.95:puls,hoch:80}); popp(ad,t,ta+.02,{x:424,y:1062,hoch:60}); popp(rg,t,ta+.1,{x:112,y:1064,dr:-200});
      setz(fi,{x:mix(900,718,raus(q))+ab*220,y:mix(1010,946,raus(q))+(druck?8:0),s:1.05,r:-80,o:q<=0||ab>=1?0:1});   // von rechts, damit Knopf und Adresse lesbar bleiben
      B(t,takt,mix(46,0,io(anteil(t,te-.2,te+.1))),feder(t-t0-.12,1.8,6)); regen(t,te-.05,tz-.5,{n:110,farben:FARBEN,v:900}); knall(t,tz,{y:360,n:70,art:TH==='piraten'||TH==='ritter'?'taler':'stern',farben:FARBEN,kraft:1800,dauer:1.05,ring:220}); }; });

  // ───────── Zusammenspiel: Übergänge, Teilchen, Leiste oben (sechs Teile wie die sechs Tafeln)
  S.sort((a,b)=>a.von-b.von); S.forEach((o,i)=>{ o.bis=i+1<S.length ? S[i+1].von : 1e9; });
  const TEIL=['ruf','schatz','tablet','adresse','papier','start'].map(n=>S.find(o=>o.name===n).von), LEISTE=TEIL.map(()=>el(el(document.getElementById('leiste'),'i'),'b')), TE=document.getElementById('teilchen');
  await document.fonts.load('800 100px "Baloo 2"'); await document.fonts.ready; await Promise.all([...document.images].map(i=>i.complete ? i.decode().catch(()=>{}) : new Promise(r=>{ i.onload=i.onerror=r; })));
  const fehlt=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src); if(fehlt.length) throw new Error('Bild fehlt: '+fehlt.join(', ')); Q.anpassen();
  window.MARKEN=MARKEN.sort((a,b)=>a.t-b.t); window.SZENEN=S.map(o=>({name:o.name,von:+o.von.toFixed(3)})); window.GESAMT=Z.gesamt;
  return function seek(t){ Q.leeren(); const jetzt=S.find(o=>t>=o.von-1e-6&&t<o.bis-1e-6)||S[0]; if(TE.parentNode!==jetzt.sec) jetzt.sec.appendChild(TE);
    S.forEach((o,i)=>{ const n=S[i+1], darunter=n && /links|rechts|hoch|iris/.test(n.art) && t<n.von+.24, da=t>=o.von-1e-6 && (t<o.bis-1e-6||darunter); o.sec.style.display=da?'block':'none'; if(!da) return;
      const u=raus((t-o.von)/.22), weg=1-u; o.sec.style.zIndex=i; o.sec.style.clipPath=o.art==='iris'&&u<1 ? `circle(${(u*860).toFixed(1)}px at 360px 660px)` : 'none';
      o.sec.style.transform=o.art==='links' ? `translateX(${weg*720}px)` : o.art==='rechts' ? `translateX(${-weg*720}px)` : o.art==='hoch' ? `translateY(${weg*1280}px)` : o.art==='stich' ? `scale(${(1+.09*(1-raus((t-o.von)/.2))).toFixed(4)})` : '';
      Q.stummschalten(o!==jetzt); o.male(t); }); Q.stummschalten(false);
    const teilNr=TEIL.filter(x=>t>=x-1e-6).length-1; LEISTE.forEach((b,i)=>{ b.style.width=(i<teilNr?100:i>teilNr?0:100*anteil(t,TEIL[i],TEIL[i+1]??Z.schluss)).toFixed(1)+'%'; }); }; }
