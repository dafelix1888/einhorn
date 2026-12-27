from rig import *
rng=np.random.default_rng(5)
hh,ww=rot.shape[:2]; u=np.arange(ww)-U0; vv,uu=np.mgrid[0:hh,0:ww].astype(np.float32); uu-=U0; vv-=V0
glatt=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
# Mundlinie: dunkelster Punkt je Spalte zwischen 5 und 240, glatt gemacht
lum=rot[...,:3].mean(2)+(255-rot[...,3])
M=np.zeros(ww); 
us=np.arange(6,244); ys=[]
for q in us:
    s=lum[V0-20:V0+75,U0+q]; ys.append(np.argmin(cv2.GaussianBlur(s.reshape(-1,1),(1,9),0).ravel())-20)
p=np.polyfit(us,ys,6); MU=lambda q:np.polyval(p,np.clip(q,2,248))
M=np.where((u>=2)&(u<=248),MU(u),np.where(u<2,MU(2)+(u-2)*.15,MU(248)-(u-248)*.15))
# Kinnlinie: dunkle Kontur von unten gesucht
C=np.zeros(ww); xs=[];cs=[]
for q in range(-150,240,3):
    col=rot[:,U0+q]; al=np.where(col[:,3]>128)[0]
    if q<215:  # Außenrand = unterste deckende Zeile vor der Lücke
        z=V0+int(np.interp(q,[-150,0,215],[40,140,170])); 
        o=[k for k in range(V0-60,hh-1) if col[k,3]>128 and col[k+1,3]<=128]
        if o: xs.append(q); cs.append(o[0]-V0)
xs+= [250,300,350,415]; cs+=[166,166,170,182]
C=np.interp(u,xs,cv2.GaussianBlur(np.array(cs,np.float32).reshape(-1,1),(1,9),0).ravel()); 
C=cv2.GaussianBlur(C.reshape(1,-1).astype(np.float32),(31,1),0).ravel()
HL=7   # halbe Strichdicke der Mundlinie
def stufe(t,G=112):
    g=G*t*np.clip(np.sin(np.pi*np.clip((u-4)/240,0,1)),0,1)**.62          # Öffnung
    c=.74*G*t*glatt((u+120)/170)*glatt((345-u)/170)                        # Kinn geht mit
    lip=M+HL; unt=np.maximum(C,lip+20)
    # Zielkoordinaten -> Quelle, nur im Kieferbereich
    G2=np.broadcast_to(g,(hh,ww)); C2=np.broadcast_to(c,(hh,ww)); L2=np.broadcast_to(lip,(hh,ww)); Un=np.broadcast_to(unt,(hh,ww))
    oben=L2+G2; ende=Un+C2; k=(vv-oben)/np.maximum(ende-oben,1)
    q=L2+k*(Un-L2); q=np.where(vv>ende,vv-C2,q)
    src_x=(uu+U0).astype(np.float32); src_y=(q+V0).astype(np.float32)
    j=cv2.remap(rot,src_x,src_y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    kiefer=((vv>=oben)&(vv<=ende)).astype(np.float32)*(C2+G2>.3)
    kiefer=cv2.GaussianBlur(kiefer,(3,3),0)
    out=rot.copy(); out=out*(1-kiefer[...,None])+j*kiefer[...,None]
    # Mundhöhle mit Zunge
    if t>0:
        loch=((vv>L2-2)&(vv<oben+1)&(uu>3)&(uu<246)).astype(np.float32); loch=cv2.GaussianBlur(loch,(5,5),0)
        tief=np.clip((vv-L2)/np.maximum(G2,1),0,1)
        hoehle=np.array([112,38,48],np.float32)*(1-.25*(1-tief))[...,None]+np.array([0,0,0],np.float32)
        gm=g.max(); zu=(uu-128)/88; zunge_o=(M[U0+128]+HL+gm*.52)+26*zu**2
        zunge=cv2.GaussianBlur(((vv>zunge_o)&(np.abs(uu-128)<92)).astype(np.float32),(7,7),0)*min(1,t*2.2)
        zf=np.array([238,140,146],np.float32)*(1-.10*np.clip((vv-zunge_o)/50,0,1))[...,None]; zf=zf-18*np.exp(-((uu-128)/5)**2)[...,None]*np.clip((vv-zunge_o-6)/14,0,1)[...,None]
        inn=hoehle*(1-zunge[...,None])+zf*zunge[...,None]
        korn=cv2.GaussianBlur(rng.normal(0,1,(hh,ww)).astype(np.float32),(0,0),2.2); inn=inn+korn[...,None]*9
        out[...,:3]=out[...,:3]*(1-loch[...,None])+inn*loch[...,None]; out[...,3]=np.maximum(out[...,3],loch*255)
        # Unterlippe als gemalter Strich
        lin=np.zeros((hh,ww),np.float32); w=np.clip(2.2+3.2*np.sin(np.pi*np.clip(u/250,0,1)),2,6)*min(1,.35+t*1.6)
        d=np.abs(vv-oben); lin=np.clip((np.broadcast_to(w,(hh,ww))-d)+.5,0,1)*((uu>4)&(uu<246))
        lin=cv2.GaussianBlur(lin.astype(np.float32),(3,3),0)*.92
        out[...,:3]=out[...,:3]*(1-lin[...,None])+np.array([112,44,32],np.float32)*lin[...,None]
        # Mundlinie oben bleibt wie gemalt
        ob=np.clip(1-(np.abs(vv-np.broadcast_to(M,(hh,ww)))-HL),0,1)*((uu>-6)&(uu<256)); ob=np.where((vv<L2),1,0)*ob
        ob=cv2.GaussianBlur(ob.astype(np.float32),(3,3),0)[...,None]; out=out*(1-ob)+rot*ob
    return out,(kiefer>0)|((vv>L2-6)&(vv<oben+8)&(uu>-4)&(uu<256)&(t>0))
def ganz(t):
    o,m=stufe(t); z=dreh(o,True); mm=dreh(cv2.dilate(m.astype(np.float32),np.ones((9,9))),True); mm=cv2.GaussianBlur(np.clip(mm,0,1),(5,5),0)[...,None]
    g=pre*(1-mm)+z*mm; k=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA)
    mk=cv2.resize(mm[...,0],(W,H),interpolation=cv2.INTER_AREA)
    r=im.copy(); p0=im.copy(); p0[...,:3]*=p0[...,3:]/255
    t0=p0[OY:560,0:434]; t0=t0*(1-mk[...,None])+k*mk[...,None]; p0[OY:560,0:434]=t0
    al=p0[...,3:].clip(0,255); rgb=np.where(al>0,p0[...,:3]*255/np.maximum(al,1),0).clip(0,255)
    return np.concatenate([rgb,al],2).round().astype(np.uint8)
if __name__=='__main__':
    T=[0,.12,.28,.5,.75,1]; bg=(236,230,250)
    c=Image.new('RGB',(3*470,2*560),bg)
    for i,t in enumerate(T):
        a=Image.fromarray(ganz(t)); s=Image.new('RGBA',a.size,bg+(255,)); s.alpha_composite(a); c.paste(s.crop((0,150,560,700)).resize((465,456+0)).convert('RGB'),((i%3)*470,(i//3)*560))
    c.save('stufen.png')
