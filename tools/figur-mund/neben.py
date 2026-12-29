# Nebenfiguren, die an einzelnen Stellen selbst sprechen (UNICORN-523): Rabe Rupert (Ritter) und Pieps (Dino).
# Rupert: Der Unterschnabel klappt um den Schnabelwinkel auf. Pieps lacht auf dem Bild mit offenem Mund, hier geht er stufenweise zu (offen.py).
# Anders als bei den Hauptfiguren steht im Streifen nur, was sich ändert, der Rest ist durchsichtig: So passt derselbe Streifen auch auf das Stationsbild,
# auf dem die Figur schon zu sehen ist (tour.json „figuren“ → „auftritt“ → „imBild“).
# Aufruf: python3 tools/figur-mund/neben.py          schreibt <name>-mund.webp und <name>-lider.webp neben das Grundbild und nennt die Werte für tour.json
#         python3 tools/figur-mund/neben.py probe     nur ein Probebild probe.png
import numpy as np, cv2, sys, os, json
from PIL import Image, ImageDraw
from figuren import lid, glatt, rgba, O
from offen import zumachen
S=4; P=2; rng=np.random.default_rng(5); APP=O+'/../../app/themen/'
# Punkte in Bildpunkten des Grundbilds (600 x 600): Schnabelspalt von rechts nach links, Unterkante des Unterschnabels von links nach rechts
RUPERT=dict(ort='ritter', art='schnabel', dick=.5, augen=[(241,160,8,13),(354,160,12,14)], winkel=(340,216), grad=17,
  spalt=[(339,214.5),(331,213.8),(323,215.5),(315,218.5),(305,224.5),(295,231),(285,239),(275,247),(265,257),(261.5,261)],
  unten=[(261.5,261.5),(269,259.2),(280,254),(291,248.5),(305,241),(317,234),(327,227.3),(335,224.3),(341,222.6)],
  ober=[(352,214),(339,214.5),(331,213.8),(323,215.5),(315,218.5),(305,224.5),(295,231),(285,239),(275,247),(265,257),(252,269.5),(243,278),(200,290),(200,150),(352,150)])
PIEPS=dict(ort='dino', art='zu', dick=.6, augen=[], x=(251,291), c=210, zahn=None,
  oben=[(240,178),(247,179),(254,182),(264,183.6),(274,183),(284,180),(291,177.5),(300,177.5)],
  unten=[(240,178),(250,180.5),(252,185),(255,192.5),(259,199.5),(266,204),(274,203),(282,196.5),(288,187.5),(291,178.5),(300,177.5)])
def maske(p,w,h): b=Image.new('L',(w*S,h*S)); ImageDraw.Draw(b).polygon([(x*S,y*S) for x,y in p],fill=255); return np.array(b,np.float32)/255
def schnabel(im,f,t):
    """t=0: zu wie gemalt, t=1: ganz auf"""
    h,w=im.shape[:2]; gross=lambda b:cv2.resize(b,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).clip(0,255).astype(np.float32)
    big=gross(im); big[...,:3]*=big[...,3:]/255; H,W=big.shape[:2]; weich=lambda m,s=1.6: cv2.GaussianBlur(m,(0,0),s)
    # Federn hinter dem Unterschnabel: aus der Umgebung ergänzt, mit etwas Korn
    um=maske(f['spalt']+f['unten'],w,h); loch1=cv2.dilate((cv2.resize(um,(w,h),interpolation=cv2.INTER_AREA)>.02).astype(np.uint8),np.ones((3,3)))
    schutz=cv2.resize(maske(f['ober'],w,h),(w,h),interpolation=cv2.INTER_AREA)>.5; fl=im[...,:3].copy(); fl[schutz]=fl[int(f['winkel'][1])+22,int(f['winkel'][0])-25]
    fl=cv2.inpaint(fl,loch1|schutz.astype(np.uint8),5,cv2.INPAINT_TELEA).astype(np.float32)+cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),1.1)[...,None]*8; fl=gross(fl.clip(0,255).astype(np.uint8))
    M=cv2.getRotationMatrix2D((f['winkel'][0]*S,f['winkel'][1]*S),f['grad']*t,1); dreh=lambda p:[tuple(M@np.array([x*S,y*S,1])/S) for x,y in p]
    d=cv2.warpAffine(big*weich(um)[...,None],M,(W,H),flags=cv2.INTER_CUBIC).clip(0,255); dm=d[...,3:]/255                       # der Unterschnabel, gedreht
    # Rachen: vom Spalt bis zum gedrehten Unterschnabel, vorn mit einem Bogen nach innen
    A,B=np.array(f['spalt'][-1]),np.array(dreh(f['spalt'])[-1]); C=(A+B)/2+np.array([.42,-.28])*np.hypot(*(B-A)); q=np.linspace(0,1,14)[:,None]; bogen=[tuple(p) for p in (1-q)**2*A+2*q*(1-q)*C+q*q*B]
    loch=maske(f['spalt']+bogen+dreh(f['spalt'])[::-1],w,h); vv,uu=np.mgrid[0:H,0:W].astype(np.float32); tief=cv2.GaussianBlur(loch,(0,0),9)[...,None]
    inn=np.array([112,38,46],np.float32)*(1.12-.4*tief)
    z=[(x,y-5.5*t) for x,y in dreh([(330,214.5),(318,217.5),(305,224),(293,232),(283,241),(279,246),(288,247),(304,240),(320,230),(334,220)])]; zu=weich(maske(z,w,h),2.5)[...,None]*min(1,t*2.2)      # Zunge
    inn=inn*(1-zu)+np.array([232,132,138],np.float32)*zu+cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),2.4)[...,None]*6
    rand=np.zeros((H,W),np.float32); cv2.polylines(rand,[np.array([(x*S,y*S) for x,y in bogen],np.int32)],False,1.,5,cv2.LINE_AA); inn=inn*(1-weich(rand,1.)[...,None])+np.array([70,34,24],np.float32)*weich(rand,1.)[...,None]
    leg=lambda o,farbe,m:np.concatenate([o[...,:3]*(1-m)+farbe*m,np.maximum(o[...,3:],m*255)],2)
    o=leg(big.copy(),fl,weich(cv2.dilate(um,np.ones((9,9))),1.6)[...,None]); o=leg(o,inn,np.maximum(weich(loch,1.2),weich(rand,1.))[...,None]); o=o*(1-dm)+d
    ob=weich(cv2.dilate(maske(f['ober'],w,h),np.ones((9,9))),1.)[...,None]; o=o*(1-ob)+big*ob                                      # Oberschnabel mit seinem Strich bleibt stehen
    nah=cv2.dilate(np.maximum(np.maximum(um,loch),np.maximum(dm[...,0],rand)),np.ones((13,13))); nah=cv2.GaussianBlur(cv2.resize(nah,(w,h),interpolation=cv2.INTER_AREA),(3,3),0).clip(0,1)[...,None]
    return (im*(1-nah)+rgba(cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA))*nah).clip(0,255).round().astype(np.uint8)      # alles neben dem Schnabel bleibt Punkt für Punkt wie gemalt
def stufen(n):
    f=dict(rupert=RUPERT,pieps=PIEPS)[n]; im=np.array(Image.open(APP+f['ort']+'/figuren/'+n+'.webp').convert('RGBA'))
    if f['art']=='schnabel': return f,im,[schnabel(im,f,t) for t in (.14,.28,.42,.56,.7,.85,1)]
    return f,im,[zumachen(im,f,t) for t in (0,.12,.26,.42,.58,.74,.88)]   # Reihenfolge wie bei Kringel: von zu nach auf, ganz offen ist das Grundbild (tour.json „lacht“)
def nur_neu(i,im):                                                 # alles, was gleich bleibt, durchsichtig
    d=np.abs(i.astype(int)-im.astype(int)).max(2)>7; d=cv2.morphologyEx(d.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2))); d=cv2.dilate(d,np.ones((5,5))).astype(np.float32); d=cv2.GaussianBlur(d,(3,3),0)
    r=i.copy(); r[...,3]=(r[...,3]*d).round().astype(np.uint8); return r
def kasten(ims): a=np.max([i[...,3] for i in ims],0)>0; y,x=np.where(a); return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def streifen(ims,b,name): c=np.concatenate([np.pad(i[b[1]:b[3],b[0]:b[2]],((P,P),(0,0),(0,0)),mode='edge') for i in ims],0); Image.fromarray(c).save(name,quality=90,method=6)
if __name__=='__main__':
    N=[a for a in sys.argv[1:] if a!='probe'] or ['rupert','pieps']
    for n in N:
        f,im,mu=stufen(n); li=[lid(im,f,n,True),lid(im,f,n,False)] if f['augen'] else []; mu=[nur_neu(i,im) for i in mu]; li=[nur_neu(i,im) for i in li]
        if 'probe' in sys.argv:
            A=dict(rupert=(180,20,460,300),pieps=(170,20,400,250))[n]; c=Image.new('RGB',(5*330,2*330),(200,190,230))
            for i,a in enumerate([None]+mu+li):
                g=Image.fromarray(im); 
                if a is not None: g=Image.alpha_composite(g,Image.fromarray(a))
                g=g.crop(A).resize((326,326),Image.LANCZOS); c.paste(g,((i%5)*330,(i//5)*330),g)
            c.save('probe-'+n+'.png')
        else:
            z=APP+f['ort']+'/figuren/'+n; bm=kasten(mu); streifen(mu,bm,z+'-mund.webp'); d={'mund':{'box':bm,'stufen':len(mu)}}
            if li: bl=kasten(li); streifen(li,bl,z+'-lider.webp'); d['lider']={'box':bl,'stufen':len(li)}
            print(n,json.dumps(d),[os.path.getsize(z+x+'.webp')//1000 for x in ('-mund','-lider') if os.path.exists(z+x+'.webp')],'KB')
