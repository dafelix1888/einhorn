# Die sechs Erzähler: Mundstufen und Lider aus dem gemalten Bild rechnen (Gesicht von vorn, darum ohne Drehen).
# Maße in Punkten der Vorlage (720 x 900): Mundwinkel, tiefster Punkt der Mundlinie, Kinn, größte Öffnung, Augen.
import numpy as np, cv2, os, sys
from PIL import Image
S=3; O=os.path.dirname(os.path.abspath(__file__)); rng=np.random.default_rng(7)
F=dict(
 kakapups=dict(l=(327,529),r=(397,524),m=543,k=(362,621,.0016),g=36,c=.45,b=(215,505),augen=[(262,411,31,30),(457,411,31,30)],strich=(92,44,24),hoehle=(84,30,30)),
 rudi=dict(l=(285,645),r=(439,641),m=684,k=(362,748,.0016),g=50,c=.40,b=(220,505),augen=[(253,498,37,38),(466,498,37,38)],strich=(84,48,34),hoehle=(112,40,50)),
 alfonso=dict(l=(261,568),r=(461,568),m=616,k=(360,720,.0018),g=64,c=.40,b=(190,530),augen=[(243,483,33,34),(481,483,33,34)],strich=(98,44,24),hoehle=(112,30,34)),
 bruno=dict(l=(276,520),r=(446,518),m=568,k=(362,649,.0022),g=54,c=.38,b=(225,500),augen=[(262,391,35,33),(459,391,35,33)],strich=(74,42,28),hoehle=(104,36,42)),
 charly=dict(l=(299,468),r=(422,467),m=493,k=(362,560,.0024),g=42,c=.40,b=(225,500),augen=[(265,375,41,37),(454,375,41,37)],strich=(98,54,30),hoehle=(122,40,48)),
 dagobert=dict(l=(291,474),r=(430,473),m=506,k=(361,602,.0026),g=48,c=.32,b=(225,500),augen=[(237,327,51,50),(482,327,51,50)],strich=(90,52,34),hoehle=(112,40,50)))
glatt=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def mund(im,f,t):
    x0,x1=f['b']; y0=int(min(f['l'][1],f['r'][1])-20); y1=int(f['k'][1]+f['g']*f['c']+30); big=cv2.resize(im[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).clip(0,255).astype(np.float32)
    big[...,:3]*=big[...,3:]/255; h,w=big.shape[:2]; vv,uu=np.mgrid[0:h,0:w].astype(np.float32); u=np.arange(w,dtype=np.float32)
    L,R=[((p[0]-x0)*S,(p[1]-y0)*S) for p in (f['l'],f['r'])]; mt=(f['m']-y0)*S; q=np.clip((u-L[0])/(R[0]-L[0]),0,1); G=f['g']*S
    # Mundlinie im Bild suchen, dann glätten
    lum=big[...,:3].mean(2)+(255-big[...,3]); soll=L[1]+(R[1]-L[1])*q+(mt-(L[1]+R[1])/2)*4*q*(1-q); us=np.arange(int(L[0])+4,int(R[0])-3,2); ys=[]
    for k in us:
        a=int(soll[k])-22; s=cv2.GaussianBlur(lum[max(a,0):a+44,max(0,k-1):k+2].mean(1).reshape(-1,1),(1,9),0).ravel(); s=s+np.abs(np.arange(len(s))-22)*1.1; ys.append(max(a,0)+int(np.argmin(s)))
    p=np.polyfit(us,ys,5); rand=lambda z:np.polyval(p,z); M=np.where((u>=us[0])&(u<=us[-1]),rand(np.clip(u,us[0],us[-1])),np.where(u<us[0],rand(us[0])-(us[0]-u)*.2,rand(us[-1])-(u-us[-1])*.2)).astype(np.float32)
    C=((f['k'][1]-y0)-f['k'][2]*((u/S+x0)-f['k'][0])**2)*S+5; HL=6.
    if t<=0: return big,None,(x0,y0,x1,y1)
    g=G*t*np.sin(np.pi*np.clip((u-L[0]-3)/(R[0]-L[0]-6),0,1)).clip(0,1)**.62
    br=(R[0]-L[0]); c=f['c']*G*t*glatt((u-(L[0]-.30*br))/(.62*br))*glatt(((R[0]+.30*br)-u)/(.62*br))
    lip=M+HL; unt=np.maximum(C,lip+24); B=lambda a:np.broadcast_to(a.astype(np.float32),(h,w))
    oben=B(lip+g); ende=B(unt+c); k=(vv-oben)/np.maximum(ende-oben,1); quelle=B(lip)+k*(B(unt)-B(lip))
    j=cv2.remap(big,uu,quelle.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    kf=((vv>=oben)&(vv<=ende)&(B(c+g)>.3)).astype(np.float32); kf=cv2.GaussianBlur(kf,(3,3),0)[...,None]; out=big*(1-kf)+j*kf
    loch=((vv>B(lip)-2)&(vv<oben+1)&(uu>L[0]+2)&(uu<R[0]-2)).astype(np.float32); loch=cv2.GaussianBlur(loch,(5,5),0)[...,None]
    tief=np.clip((vv-B(lip))/np.maximum(B(g),1),0,1); hoe=np.array(f['hoehle'],np.float32)*(1-.25*(1-tief))[...,None]
    cx=(L[0]+R[0])/2; zb=br*.36; zo=(rand(cx)+HL+g.max()*.55)+zb*.28*((uu-cx)/zb)**2; zu=cv2.GaussianBlur(((vv>zo)&(np.abs(uu-cx)<zb*1.06)).astype(np.float32),(7,7),0)*min(1,t*2.2); zu=zu[...,None]
    zf=np.array([238,140,146],np.float32)*(1-.1*np.clip((vv-zo)/50,0,1))[...,None]-18*np.exp(-((uu-cx)/5)**2)[...,None]*np.clip((vv-zo-6)/14,0,1)[...,None]
    inn=hoe*(1-zu)+zf*zu+cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),2.2)[...,None]*9
    out[...,:3]=out[...,:3]*(1-loch)+inn*loch; out[...,3:]=np.maximum(out[...,3:],loch*255)
    dw=B(np.clip(1.8+2.6*np.sin(np.pi*q),1.6,5)*min(1,.35+t*1.6)); lin=np.clip(dw-np.abs(vv-oben)+.5,0,1)*((uu>L[0]+3)&(uu<R[0]-3)); lin=cv2.GaussianBlur(lin.astype(np.float32),(3,3),0)[...,None]*.92
    out[...,:3]=out[...,:3]*(1-lin)+np.array(f['strich'],np.float32)*lin
    ob=np.clip(1-(np.abs(vv-B(M))-HL),0,1)*((uu>L[0]-6)&(uu<R[0]+6)&(vv<B(lip)+1)); ob=cv2.GaussianBlur(ob.astype(np.float32),(3,3),0)[...,None]; out=out*(1-ob)+big*ob
    return out,None,(x0,y0,x1,y1)
def rgba(p): A=p[...,3:].clip(0,255); return np.concatenate([np.where(A>0,p[...,:3]*255/np.maximum(A,1),0).clip(0,255),A],2)
def ganz(im,f,t):
    if t<=0: return im.copy()
    o,_,(x0,y0,x1,y1)=mund(im,f,t); k=cv2.resize(o,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); r=im.astype(np.float32).copy(); neu=rgba(k); alt=r[y0:y1,x0:x1]
    # nur übernehmen, was sich wirklich ändert (sonst flimmert das Bild beim Wechseln)
    b0=cv2.resize(mund(im,f,0)[0],(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); d=np.abs(rgba(b0)-neu).max(2); d=cv2.dilate((d>6).astype(np.uint8),np.ones((3,3)))[...,None]; d=cv2.GaussianBlur(d.astype(np.float32),(3,3),0)[...,None]
    r[y0:y1,x0:x1]=alt*(1-d)+neu*d; return r.clip(0,255).round().astype(np.uint8)
def lid(im,f,n,halb):
    dick=f.get('dick',1)   # Strichstärke der Lider: kleine Augen, dünner Strich
    r=im.astype(np.float32).copy(); K=4; h,w=r.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    for (cx,cy,rx,ry) in f['augen']:
        y0,y1,x0,x1=cy-ry-26,cy+ry+26,cx-rx-26,cx+rx+26; T=r[y0:y1,x0:x1]; m=np.zeros(T.shape[:2],np.uint8); cv2.ellipse(m,(cx-x0,cy-y0),(rx+3,ry+4),0,0,360,255,-1)
        fl=cv2.inpaint(T[...,:3].astype(np.uint8),m,7,cv2.INPAINT_TELEA).astype(np.float32); fl=cv2.GaussianBlur(fl,(0,0),6)
        # Farbe rund ums Auge als Grund, ohne dunkle Lidstriche hineinzuziehen
        ring=cv2.dilate(m,np.ones((17,17)))-cv2.dilate(m,np.ones((7,7))); px=T[...,:3][ring>0]; ton=np.median(px,0); fl=fl*.35+ton*.65
        fl+=cv2.GaussianBlur(rng.normal(0,1,T.shape[:2]).astype(np.float32),(0,0),1.2)[...,None]*4
        dunkel=ton.mean()<110; schatten=np.zeros(T.shape[:2],np.float32); cv2.ellipse(schatten,(cx-x0,cy-y0),(rx-2,ry-2),0,0,360,1.,-1); schatten=cv2.GaussianBlur(schatten,(0,0),4)[...,None]; fl=fl*(1+(.22 if dunkel else -.07)*schatten)
        mm=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),1.4)[...,None]
        Y,X=np.mgrid[0:T.shape[0],0:T.shape[1]].astype(np.float32); q=np.clip((X-(cx-x0))/(rx*.92),-1,1)
        lin=(cy-y0)-ry*.12-ry*.22*(1-q**2) if halb else (cy-y0)+ry*.02+ry*.30*(1-q**2)
        if halb: mm=mm*np.clip(lin-Y+1,0,1)[...,None]
        T[...,:3]=T[...,:3]*(1-mm)+fl*mm
        ov=np.zeros((T.shape[0]*K,T.shape[1]*K),np.uint8); P=[(x,float(((cy-y0)-ry*.12-ry*.22*(1-((x-(cx-x0))/(rx*.92))**2)) if halb else ((cy-y0)+ry*.02+ry*.30*(1-((x-(cx-x0))/(rx*.92))**2)))) for x in np.linspace(cx-x0-rx*.92,cx-x0+rx*.92,50)]
        for i in range(49): dd=dick*(2.0+3.0*np.sin(np.pi*(i+.5)/49)**.6); cv2.line(ov,tuple(int(v*K*16) for v in P[i]),tuple(int(v*K*16) for v in P[i+1]),255,int(round(dd*K)),cv2.LINE_AA,4)
        al=cv2.resize(ov,(T.shape[1],T.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255*.95
        T[...,:3]=T[...,:3]*(1-al)+np.array((26,18,18) if dunkel else (62,32,24),np.float32)*al
    return r.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='probe':
        c=Image.new('RGB',(6*250,6*312),(200,190,230))
        for i,(n,f) in enumerate(F.items()):
            im=np.array(Image.open(O+'/'+n+'-vorlage.webp'))
            for j,a in enumerate((ganz(im,f,.25),ganz(im,f,.6),ganz(im,f,1),lid(im,f,n,True),lid(im,f,n,False),im)):
                a=Image.fromarray(a).resize((248,310),Image.LANCZOS); c.paste(a,(i*250,j*312),a)
        c.save('probe.png')
