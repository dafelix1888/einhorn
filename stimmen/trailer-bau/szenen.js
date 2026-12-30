// Szenen der Trailer (UNICORN-507): je Satz der Figur ein bis drei Bilder, geschnitten auf den Takt der Musik.
// Zeiten kommen aus zeiten4, Texte und Zahlen aus daten4 (stimmen/trailer-daten.cjs), Größen und Bilder je Schatzsuche aus dem Drehbuch
// (stimmen/trailer/fassung4/<thema>.json, Feld „buehne“). Hier steht kein Satz und keine Zahl.
// Jede Szene meldet mit sfx() auch ihre Geräusche an, so stehen Bild und Ton an einer Stelle (Namen in ton.py, klang()).
import * as Q from './bausteine.js';
import {werkzeug,bogenPfad} from './szenen-teile.js';   // Ruf und „weg!“ teilt sich der Trailer mit dem Start-Trailer (szenen-start.js)
import {aufgaben} from './szenen-aufgaben.js';
const {el,teil,setz,bild,wort,strahlen,himmel,figur,bande,strasse,knall,regen,funkeln,wolke,stoss,wurf,klemm,anteil,raus,rein,io,feder,mix}=Q;

export async function bauen(){
  const F=await (await fetch('/aufnahme/film.json')).json(), D=F.daten, Z=F.zeit, K=F.buehne, TH=D.thema, takt=Z.schlag, huelle=Z.huelle||[], AUF='/aufnahme/', TP='themen/'+TH+'/';
  const T={}, PH={}; D.tafeln.forEach(t=>{ T[t.art]=t; }); Z.phrasen.forEach(p=>{ PH[p.k]=p; });
  const FIG=await Q.figurLaden(TH), [truheZu,truheOffen]=TH==='piraten' ? await Promise.all(['truhe-zu','truhe-offen'].map(n=>Q.freistellen(TP+'bilder/'+n+'.webp'))) : [];
  const FREI=Object.fromEntries(await Promise.all(({piraten:['kugel'],ritter:['buchoffen','buchzu','katze']}[TH]||[]).map(async n=>[n,await Q.freistellen(TP+'bilder/'+n+'.webp')])));   // Bilder ohne Papiergrund für szenen-aufgaben.js
  const welt=document.getElementById('welt'), S=[], MARKEN=[];
  const {A,L,w,sfx,spricht,pille,tafel,popp,FARBEN,ruf,weg}=werkzeug({TH,AUF,PH,K,T,F,takt,huelle,FIG,MARKEN});
  // art = Übergang: links, rechts, hoch (schieben), iris (Kreis), stich (Ruck nach vorn)
  const szene=(name,von,art,mach)=>{ const sec=el(welt,'section','b-szene'); sec.dataset.name=name; S.push({name,von,art,sec,male:mach(sec,von)}); };
  // ───────── 1a Ruf: ganz nah, großes Wort (szenen-teile.js)
  szene('ruf',0,'',ruf);

  // ───────── 1b nur Ritter: Pfff. Musik weg, alles grau, das Feuer geht nicht an
  if(PH.pfff) szene('pfff',A('pfff'),'',(s,t0)=>{
    el(s,'div').style.cssText='position:absolute;inset:0;background:radial-gradient(circle at 50% 60%,#D7DEE4 0,#9AA7B2 80%)';
    const f=spricht(s,980), e=wort(s,PH.pfff.text,340,150,'dunkel'), tp=w('pfff','Pfff',.5); f.style.filter='grayscale(.45)'; sfx(tp,'pfff',.9);
    return t=>{ f.male(t,{lid:t<tp-.05?0:1,offen:t<tp?.15:t<tp+.3?.8:0}); setz(f,{x:400,y:800-(t<tp?(t-t0)*40:-22*raus((t-tp)/.2)),sx:1,sy:t<tp?1+.05*anteil(t,t0,tp):1-.03*raus((t-tp)/.15)});
      for(let i=0;i<4;i++) wolke(t,tp+i*.05,122-i*26-70*(t-tp),606-i*30-50*(t-tp),18+i*8,'#EEF2F5',7,.6);
      setz(e,{x:214,y:318-34*raus((t-tp)/.6),s:t<tp?0:.7+.3*feder(t-tp,2,6),r:-8+4*Math.sin(t*9)}); }; });

  // ───────── 1c Weg!: was fehlt (szenen-teile.js)
  szene('weg',A('weg'),'stich',weg);

  // ───────── 1d Wer?: Frage an die Eltern
  szene('wer',A('wer'),'stich',(s,t0)=>{ const g=strahlen(s,'var(--a3)','var(--a1)','50% 60%'), f=spricht(s,K.nah.h*1.02), W=T.geschichte.frage.map((x,i)=>wort(s,x,590,150,i?'gelb':'')), fr=[230,170,200,150].map((px,i)=>wort(s,'?',200,px,i%2?'':'gelb'));
    const ort=[[102,560,-18],[640,520,16],[78,860,-10],[655,800,14]]; sfx(t0,'wusch',.5); ort.forEach((p,i)=>sfx(t0+.08+i*.13,'plopp',.5,i%2?.55:-.55,{ton:i}));
    return t=>{ g(t,360,800,-30); f.male(t); const u=raus((t-t0)/.24); setz(f,{x:K.nah.x,y:K.nah.y+60,s:mix(1.22,1.06,u)+.05*(t-t0),r:mix(9,-4,u)+2*Math.sin(t*6)});
      ort.forEach((p,i)=>popp(fr[i],t,t0+.08+i*.13,{x:p[0],y:p[1]+10*Math.sin(t*6+i),r:p[2]})); W.forEach((e,i)=>popp(e,t,t0-.03+i*.16,{y:[206,342][i],r:[-2,2][i],hoch:-60})); }; });

  // ───────── 1e Eure Geburtstagsbande!
  szene('bande',A('bande'),'hoch',(s,t0)=>{ const h=himmel(s), str=strasse(s,TH), W=T.geschichte.antwort.map((x,i)=>wort(s,x,[300,640,560][i],[92,150,196][i],['dunkel','','gelb'][i])), tg=w('bande','Geburt',.2), ab=[t0,tg-.03,tg+.24];
    const B=bande(s,[{i:3,x:92,y:1168,s:1.18,ph:.1,hut:1},{i:0,x:628,y:1172,s:1.2,ph:.6},{i:4,x:246,y:1196,s:1.3,ph:.42},{i:2,x:490,y:1200,s:1.32,ph:.85,hut:1},{i:1,x:368,y:1236,s:1.46,ph:0,hut:TH!=='piraten'}],TH);
    sfx(t0+.02,'jubel',.7); sfx(t0,'wusch',.6); sfx(tg,'schlag',.8);
    return t=>{ h(t); str(t,t0); B(t,takt,0,feder(t-t0+.1,1.9,6.5)); W.forEach((e,i)=>popp(e,t,ab[i],{y:[166,284,434][i],r:[-3,-3,3][i],hoch:-50})); regen(t,t0-.1,t0+1.2,{n:80,farben:FARBEN,v:900}); }; });

  // ───────── 5a Der Schatz? Die Karte mit dem Fragezeichen dreht sich um
  szene('schatz',A('schatz'),'iris',(s,t0)=>{ const ti=A('ist'), g=strahlen(s,'#F2B632','#FFF1B8','50% 54%'), hin=teil(s,'b-karte','<div style="width:100%;height:100%;display:grid;place-items:center;background:radial-gradient(circle,var(--a2),var(--a1));color:#fff;font-size:330px;line-height:1;text-shadow:0 14px 0 rgba(0,0,0,.22)">?</div>'), vor=teil(s,'b-karte','<img src="'+TP+K.schatz+'">');
    [hin,vor].forEach(e=>{ e.style.width=e.style.height='530px'; }); const k1=wort(s,T.ziel.frage,540,120), k2=wort(s,T.ziel.kopf,640,120), ta=tafel(s,T.ziel.text,600,54), gold=TH==='piraten'||TH==='ritter';
    sfx(t0,'wusch',.6); sfx(t0+.02,'trommel',.7,0,{dauer:ti-t0}); sfx(ti,'schlag',1); sfx(ti,'funkeln',1); sfx(ti+.02,gold?'muenzen':'pling',.8);
    return t=>{ g(t,360,690,24+(t>ti?26:0)); const ry=io(anteil(t,ti-.09,ti+.2))*180, zit=t<ti?Math.sin(t*46)*(2+7*anteil(t,t0+.2,ti)):0, k=t<ti?.3+.7*feder(t-t0+.06,2.3,7):1+.16*Math.exp(-7*(t-ti))*Math.cos((t-ti)*20)+.025*(t-ti);
      setz(hin,{x:360+zit*.4,y:690,s:k,r:zit*.4-2,ry,o:ry<90?1:0}); setz(vor,{y:690,s:k,r:2,ry:ry-180,o:ry>=90?1:0}); setz(k1,{y:236,s:t<ti-.04?feder(t-t0+.05,2.8,8):0,r:-3}); popp(k2,t,ti-.01,{y:236,r:-2,hoch:-40}); popp(ta,t,ti+.2,{y:1090,hoch:70});
      knall(t,ti,{y:690,n:64,art:gold?'taler':TH==='dino'?'blatt':'stern',farben:FARBEN,kraft:1500,g0:12,g1:28,dauer:1.35,ring:200}); if(t>ti) funkeln(t,[[120,470,30,0],[610,500,36,.3],[96,900,26,.55],[640,880,30,.8],[360,372,24,.45]]); }; });

  // ───────── 5b Sieben Stationen: ein Bild je Station, im Tempo der Silben. Station ohne Bild: Fragezeichen
  szene('sieben',A('sieben'),'stich',(s,t0)=>{ const g=strahlen(s), n=T.ziel.zahl, dt=L('sieben')*.95/n, P=K.stationen.slice(0,n), wo=wort(s,T.ziel.einheit,600,150), Nr=P.map((p,i)=>wort(s,String(i+1),260,260,'gelb'));
    const Kt=P.map(p=>{ const e=teil(s,'b-klein',p ? '<img src="'+TP+p+'">' : '<div style="width:100%;height:100%;border-radius:20px;display:grid;place-items:center;background:var(--hauch);color:var(--a1);font-size:230px;line-height:1">?</div>'); e.style.width=e.style.height='410px'; return e; });
    P.forEach((p,i)=>sfx(t0+i*dt,'karte7',.75,i%2?.35:-.35,{ton:i}));
    return t=>{ g(t,360,720,40); const jetzt=klemm(Math.floor((t-t0)/dt),0,n-1); popp(wo,t,t0+.05,{y:1010,r:-3,hoch:80});
      Kt.forEach((e,i)=>{ const ab=t0+i*dt-.05, u=raus((t-ab)/.15), seite=i%2?1:-1; setz(e,{x:360+(1-u)*seite*620+(wurf(i)-.5)*60,y:690+(1-u)*-160+(wurf(i+3)-.5)*50,s:mix(1.35,1,u),r:(wurf(i+5)-.5)*22+(1-u)*seite*40,o:t<ab?0:1}); });
      Nr.forEach((e,i)=>setz(e,{y:300,s:i===jetzt?.86+.14*feder(t-(t0+i*dt)+.04,3.5,10):0,r:-4})); }; });

  // ───────── 5c Sammeln bis zum Schatz, je Schatzsuche ein eigenes Bild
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

  // ───────── 2 bis 4 Was die Kinder machen: je Schatzsuche eigene Bilder (szenen-aufgaben.js, UNICORN-528)
  aufgaben({TH,TP,T,A,L,w,sfx,spricht,pille,popp,FARBEN,takt,FIG,FREI}).forEach(o=>szene(o.name,A(o.name),o.art,o.mach));

  // ───────── 6 Start: Preis, Adresse, Knopf, Finale. Bleibt stehen und füllt sich
  szene('start',A('preis'),'iris',(s,t0)=>{ const tv=A('auf'), ta=w('auf','schatzweg',.55), te=A('ende'), tz=Z.schluss, [preis,konto]=T.start.preis.split(' · '), pw=preis.split(' '), zwei=pw.length>1, tk=w('auf','kostenlos',.25), to=t0+.16, tb=t0+.62, tt=tb+.75, g=strahlen(s,'var(--a1)','var(--a2)','50% 30%');
    const me=teil(s,'','<div style="width:430px;height:430px;border-radius:50%;background:radial-gradient(circle,#fff,var(--hauch));border:16px solid var(--gold-a);box-shadow:0 0 0 9px var(--gold-b),0 26px 60px rgba(18,38,58,.45)"></div>'), kap=teil(s,'','<div style="position:relative;width:640px;height:760px"></div>'), f=spricht(kap.firstChild,K.schluss.h); kap.style.clipPath='path("M0 0 H640 V480 H519 A199 199 0 0 1 121 480 H0 Z")';   // Figur schaut oben aus dem Medaillon
    const P=pw.map((q,i)=>wort(s,q,zwei&&!i?420:640,zwei?(i?160:104):180,'gelb')), ko=pille(s,konto,'',40), ad=wort(s,T.start.adresse,486,128), rg=teil(s,'','<span class="b-ring" style="width:88px;height:88px;box-shadow:0 0 0 9px #fff,0 8px 20px rgba(18,38,58,.35)"></span>'), kn=teil(s,'b-vorn',`<div style="display:flex;align-items:center;justify-content:center;width:630px;height:126px;border-radius:999px;background:var(--sonne);color:var(--tinte);font-size:43px;box-shadow:0 12px 0 #D9A400,0 26px 50px rgba(18,38,58,.4);padding-top:6px">${T.start.knopf}</div>`), fi=teil(s,'b-vorn',Q.FINGER);
    const B=bande(s,[{i:3,x:60,y:1372,s:1.02,ph:.1,hut:1},{i:0,x:662,y:1372,s:1.02,ph:.6},{i:4,x:212,y:1392,s:1.06,ph:.42},{i:2,x:512,y:1392,s:1.06,ph:.85,hut:1},{i:1,x:362,y:1404,s:1.1,ph:0}],TH);
    sfx(t0,'wusch',.7); sfx(t0,'schlag',.9); sfx(to,'plopp',.9,0,{ton:3}); sfx(tk,'schlag',.9); sfx(ta+.02,'plopp',.8,0,{ton:6}); sfx(tb+.02,'plopp',.9,0,{ton:5}); sfx(tt+.18,'klick',1); sfx(te,'wusch',.5); sfx(tz-.12,'jubel',.9); sfx(tz,'schlag',1.2); sfx(tz,'funkeln',1);
    return t=>{ g(t,360,360,20); const huepf=t>=te?Math.abs(Math.sin((t-te)/takt*Math.PI))*34*(1-anteil(t,tz,tz+.4)):Math.abs(Math.sin(t/takt*Math.PI))*8, m=feder(t-t0+.05,2.1,6.5)*(1+(t>tz?.05*Math.exp(-5*(t-tz))*Math.cos((t-tz)*20):0)), puls=1+(t>tb+.4?.045*Math.max(0,Math.sin((t-ta)/takt*Math.PI*2)):0), q=anteil(t,tt-.25,tt+.15), ab=anteil(t,tt+.35,tt+.6), druck=t>tt+.1&&t<tt+.3;
      setz(me,{y:334,s:m}); setz(kap,{y:334-100*m,s:m}); f.male(t,{offen:t>tz+.05?.5:-1}); setz(f,{x:320+K.schluss.x,y:K.schluss.y-huepf*.7,s:1+.03*f.laut(t),r:4*Math.sin(t*6)*(t>te?1.4:1)});
      P.forEach((e,i)=>popp(e,t,(i||!zwei?tk-.03:tv-.03),{y:zwei?[590,694][i]:650,r:-3,hoch:50})); popp(ko,t,to-.03,{y:zwei?800:778,r:2}); popp(kn,t,tb,{y:926,s:druck?.95:puls,hoch:80}); popp(ad,t,ta+.02,{x:424,y:1062,hoch:60}); popp(rg,t,ta+.1,{x:112,y:1064,dr:-200});
      setz(fi,{x:mix(900,718,raus(q))+ab*220,y:mix(1010,946,raus(q))+(druck?8:0),s:1.05,r:-80,o:q<=0||ab>=1?0:1});   // von rechts, damit Knopf und Adresse lesbar bleiben
      B(t,takt,mix(46,0,io(anteil(t,te-.2,te+.1))),feder(t-t0-.12,1.8,6)); regen(t,te-.05,tz-.5,{n:110,farben:FARBEN,v:900}); knall(t,tz,{y:360,n:70,art:TH==='piraten'||TH==='ritter'?'taler':'stern',farben:FARBEN,kraft:1800,dauer:1.05,ring:220}); }; });

  // ───────── Zusammenspiel: Übergänge, Teilchen, Leiste oben (sechs Teile wie die sechs Tafeln)
  const PH_ERSTE=a=>Z.phrasen.find(p=>p.tafel===a).start;
  S.sort((a,b)=>a.von-b.von); S.forEach((o,i)=>{ o.bis=i+1<S.length ? S[i+1].von : 1e9; });
  const TEIL=D.tafeln.map(x=>PH_ERSTE(x.art)), LEISTE=TEIL.map(()=>el(el(document.getElementById('leiste'),'i'),'b')), TE=document.getElementById('teilchen');
  await document.fonts.load('800 100px "Baloo 2"'); await document.fonts.ready; await Promise.all([...document.images].map(i=>i.complete ? i.decode().catch(()=>{}) : new Promise(r=>{ i.onload=i.onerror=r; })));
  const fehlt=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src); if(fehlt.length) throw new Error('Bild fehlt: '+fehlt.join(', ')); Q.anpassen();
  window.MARKEN=MARKEN.sort((a,b)=>a.t-b.t); window.SZENEN=S.map(o=>({name:o.name,von:+o.von.toFixed(3)})); window.GESAMT=Z.gesamt;
  return function seek(t){ Q.leeren(); const jetzt=S.find(o=>t>=o.von-1e-6&&t<o.bis-1e-6)||S[0]; if(TE.parentNode!==jetzt.sec) jetzt.sec.appendChild(TE);
    S.forEach((o,i)=>{ const n=S[i+1], darunter=n && /links|rechts|hoch|iris/.test(n.art) && t<n.von+.24, da=t>=o.von-1e-6 && (t<o.bis-1e-6||darunter); o.sec.style.display=da?'block':'none'; if(!da) return;
      const u=raus((t-o.von)/.22), weg=1-u; o.sec.style.zIndex=i; o.sec.style.clipPath=o.art==='iris'&&u<1 ? `circle(${(u*860).toFixed(1)}px at 360px 660px)` : 'none';
      o.sec.style.transform=o.art==='links' ? `translateX(${weg*720}px)` : o.art==='rechts' ? `translateX(${-weg*720}px)` : o.art==='hoch' ? `translateY(${weg*1280}px)` : o.art==='stich' ? `scale(${(1+.09*(1-raus((t-o.von)/.2))).toFixed(4)})` : '';
      Q.stummschalten(o!==jetzt); o.male(t); }); Q.stummschalten(false);
    const teilNr=TEIL.filter(x=>t>=x-1e-6).length-1; LEISTE.forEach((b,i)=>{ b.style.width=(i<teilNr?100:i>teilNr?0:100*anteil(t,TEIL[i],TEIL[i+1]??Z.schluss)).toFixed(1)+'%'; }); }; }
