from mund import *
K=4
def pre_(r): p=r.astype(np.float32); p[...,:3]*=p[...,3:]/255; return p
def linien(h,w):
    ov=np.zeros((h*K,w*K),np.uint8)
    def strich(P,dicke):
        for i in range(len(P)-1): cv2.line(ov,tuple(int(round(v*K*16)) for v in P[i]),tuple(int(round(v*K*16)) for v in P[i+1]),255,max(1,int(round(dicke((i+.5)/(len(P)-1))*K))),cv2.LINE_AA,4)
    return ov,strich,lambda:cv2.resize(ov,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255
def bez(p,q,r,n=16): return [tuple((1-t)**2*np.array(p,float)+2*t*(1-t)*np.array(q,float)+t*t*np.array(r,float)) for t in np.linspace(0,1,n)]
def form(h,w,zeichne,weich=1.2):
    m=np.zeros((h,w),np.uint8); zeichne(m); return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),weich)[...,None]
def auf(o,farbe,al): return o*(1-al)+np.concatenate([np.ones(o.shape[:2]+(3,),np.float32)*np.array(farbe,np.float32),np.full(o.shape[:2]+(1,),255,np.float32)],2)*al
AUGEN=[dict(c=(162,284),r=(23,34),k=(143,184),y=297,tief=6,w=[((147,299),(141,304),(133,303)),((151,302),(147,309),(140,311))],hoch=277),
       dict(c=(318,320),r=(37,37),k=(285,354),y=326,tief=10,w=[((352,328),(360,331),(368,327)),((348,332),(355,339),(363,339)),((341,335),(346,343),(353,347))],hoch=312)]
def haut(rgba):
    o=pre_(rgba); h,w=o.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    Ly=np.array([225,231,237,240,256,274,282,290,298,302,310]);Lx=np.array([152,149.2,147.2,146.1,142.4,137.6,135.2,132.8,130,128.3,124.3]); rand=np.interp(yy[:,0],Ly,Lx)[:,None]
    m=np.zeros((h,w),np.uint8)
    cv2.ellipse(m,(318,317),(44,46),0,0,360,255,-1); cv2.fillPoly(m,[np.array([(340,285),(366,288),(376,300),(375,328),(345,335)])],255)
    cv2.ellipse(m,(163,282),(31,45),0,0,360,255,-1); cv2.fillPoly(m,[np.array([(128,238),(160,238),(160,285),(128,285)])],255)
    m[361:]=0
    links=(xx<rand+1)&(xx>112)&(yy>230)&(yy<304)                      # außerhalb vom Gesicht: Wimpern weg
    rgb=o[...,:3].copy(); rgb[links]=[250,247,240]
    tief=cv2.inpaint(rgb.clip(0,255).astype(np.uint8),m,9,cv2.INPAINT_TELEA).astype(np.float32); tief=cv2.GaussianBlur(tief,(0,0),7)
    # rundherum heller Papierton statt eingezogener Farben
    ton=np.array([252,250,244],np.float32); mm=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),3)[...,None]
    fl=o[245:330,195:275,:3]; hoch=fl-cv2.GaussianBlur(fl,(0,0),6); kach=np.concatenate([np.concatenate([hoch,hoch[:,::-1]],1)]*1,0); kach=np.concatenate([kach,kach[::-1]],0)
    T=np.tile(kach,(h//kach.shape[0]+1,w//kach.shape[1]+1,1))[:h,:w]
    neu=ton*.75+tief*.25+T; 
    o[...,:3]=o[...,:3]*(1-mm)+neu*mm; o[...,3:]=np.where(mm>.02,np.maximum(o[...,3:],255*(mm>.3)),o[...,3:])
    # Kontur links neu ziehen, außen durchsichtig
    aus=np.clip(rand-xx+.5,0,1)[...,None]*((yy>226)&(yy<306))[...,None]*(xx>112)[...,None]; o*=1-aus
    ov,strich,al=linien(h,w); P=[(float(np.interp(y,Ly,Lx))+1.5,y) for y in np.linspace(232,304,44)]; strich(P,lambda f:3.5)
    a=al()*.9; a*=np.clip((yy[...,None]-234)/6,0,1)*np.clip((302-yy[...,None])/6,0,1); return auf(o,(143,98,74),a)
def lid(rgba,b):
    roh=pre_(rgba); o=haut(rgba); h,w=o.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    for a in AUGEN:
        cx,cy=a['c']; rx,ry=a['r']; x0,x1=a['k']; q=(xx-(x0+x1)/2)/((x1-x0)/2)
        if b<.9:   # halb zu: untere Hälfte vom Auge bleibt, Lid hängt darüber
            lk=a['hoch']-7*(1-q**2)
            sicht=form(h,w,lambda m:cv2.ellipse(m,(cx,cy+2),(rx+3,ry+4),0,0,360,255,-1),.8)*np.clip(yy-lk,0,1)[...,None]
            o=o*(1-sicht)+roh*sicht; lin=lambda X,m:a['hoch']-7*(1-m**2)
        else: lin=lambda X,m:a['y']+a['tief']*(1-m**2)-a['tief']*.4
        # Lid leicht rosig
        X=np.linspace(x0,x1,60); mq=(X-(x0+x1)/2)/((x1-x0)/2); P=list(zip(X,lin(X,mq)))
        l2=np.interp(xx[0],X,[p[1] for p in P]); obl=form(h,w,lambda m:cv2.ellipse(m,(cx,cy),(rx+1,ry+1),0,0,360,255,-1),4)*np.clip(l2-yy+1,0,1)[...,None]*.5
        o=auf(o,(247,218,208),obl*(o[...,3:]/255))
        ov,strich,al=linien(h,w); strich(P,lambda f:2.4+3.0*np.sin(np.pi*f)**.6)
        dy=0 if b>=.9 else lin(0,1.)-(a['y']-a['tief']*.4)
        for (p,qq,r) in a['w']:
            v=[(p[0],p[1]+dy),(qq[0],qq[1]+dy-(4 if b<.9 else 0)),(r[0],r[1]+dy-(9 if b<.9 else 0))]; strich(bez(*v),lambda f:3.4-2.2*f)
        o=auf(o,(44,22,28),al()*.95)
    A=o[...,3:].clip(0,255); return np.concatenate([np.where(A>0,o[...,:3]*255/np.maximum(A,1),0).clip(0,255),A],2).round().astype(np.uint8)
if __name__=='__main__':
    bg=(236,230,250); c=Image.new('RGB',(3*620,560),bg); base=ganz(0)
    for i,b in enumerate((0,.5,1)):
        a=Image.fromarray(lid(base,b) if b else base); s=Image.new('RGBA',a.size,bg+(255,)); s.alpha_composite(a); c.paste(s.crop((90,200,400,480)).resize((620,560)).convert('RGB'),(i*620,0))
    c.save('lider.png')
