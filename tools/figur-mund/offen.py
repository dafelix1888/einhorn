# Kringel und Knochenfeld lachen auf ihrem Bild mit offenem Mund: Hier wird der Mund stufenweise zugemacht.
# Dodo spitzt auf seinem Bild den Mund: Hier geht er rund auf. Lider wie bei den Erzählern (figuren.py).
# Aufruf: python3 tools/figur-mund/offen.py          schreibt die Streifen neben das Grundbild und die Kästen in figuren/<name>.js
#         python3 tools/figur-mund/offen.py probe     nur ein Probebild probe.png
import numpy as np, cv2, sys, os, re
from PIL import Image
from figuren import lid, glatt, rgba, O
S=4; rng=np.random.default_rng(11); APP=O+'/../../app/themen/'
def linie(p,w,s=S): p=np.array(p,np.float32); return cv2.GaussianBlur(np.interp(np.arange(w),p[:,0]*s,p[:,1]*s).reshape(1,-1).astype(np.float32),(4*s+1,1),0).ravel()
ZU=dict(
 kringel=dict(ort='piraten', dick=.8, augen=[(239,226,22,21),(355,221,21,20)], x=(257,342), c=392,
   oben=[(240,322),(257,317),(268,310),(280,307),(292,305),(300,304),(310,305),(322,307),(333,308),(342,318),(360,322)],
   zu=[(240,322),(257,316),(268,314.5),(278,316.5),(290,319),(300,320),(311,319),(322,316.5),(332,314.5),(342,317),(360,322)],   # Lächeln mit Zähnen statt schmaler Lippen
   zahn=[(257,317),(268,311.5),(285,313.5),(300,314),(315,313),(328,310),(342,318)],
   unten=[(240,318),(257,317),(260,326),(265,334),(272,340),(285,346),(300,347.5),(312,346.5),(325,340),(333,333),(339,324),(342,318),(360,318)]),
 knochenfeld=dict(ort='dino', dick=.62, augen=[(273,230,14,12),(354,221,13,11)], x=(287,342), c=338,
   oben=[(270,279),(287,279),(296,284),(306,287),(316,288),(326,288),(335,286),(342,283),(360,283)], zahn=None,
   unten=[(270,279),(287,279),(289,287),(292,295),(297,302),(304,308),(311,311.5),(318,312.5),(326,309),(332,302),(337,293),(342,283),(360,283)]))
def zumachen(im,f,t):
    """t=1: wie gemalt, t=0: zu"""
    h,w=im.shape[:2]; big=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).clip(0,255).astype(np.float32); big[...,:3]*=big[...,3:]/255
    H,W=big.shape[:2]; vv,uu=np.mgrid[0:H,0:W].astype(np.float32); B=lambda a:np.broadcast_to(a.astype(np.float32),(H,W))
    M=linie(f['oben'],W); T=linie(f.get('zu') or f['oben'],W); U=np.maximum(linie(f['unten'],W),T); C=np.full(W,f['c']*S,np.float32); L=T+t*(U-T); d=U-L; r=2.6*S
    knie=L+r; ys=np.where(vv<=B(knie), vv+B(d), B(U+r)+(vv-B(knie))*B((C-U-r)/np.maximum(C-knie,1))); ys=np.where(vv>=B(C),vv,ys)
    out=cv2.remap(big,uu,ys.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    oben=T+1.2*S if f['zahn'] is None else np.maximum(linie(f['zahn'],W),T+1.2*S)
    fest=np.minimum(oben,L-.8*S)                       # Oberlippe und obere Zähne bleiben stehen, davor schiebt sich der Unterkiefer
    m=np.clip((vv-B(np.maximum(fest,T)))/S+.5,0,1); m=np.where(B(d)<.4,0,m); m*=((uu>=(f['x'][0]-1)*S)&(uu<=(f['x'][1]+1)*S)&(vv<=C[0])); m=cv2.GaussianBlur(m.astype(np.float32),(5,5),0)[...,None]
    if 'zu' in f:                                      # Kringel: Die Spitzen vom Schnurrbart hängen über Lippe und Zähnen
        bart=((big[...,2]<150)&(vv<B(M)+1.5*S)).astype(np.float32); m=m*(1-cv2.GaussianBlur(bart,(5,5),0)[...,None])
    o=rgba(cv2.resize(big*(1-m)+out*m,(w,h),interpolation=cv2.INTER_AREA)); nah=cv2.resize((m[...,0]>0).astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
    nah=cv2.GaussianBlur(cv2.dilate(nah,np.ones((3,3))),(3,3),0).clip(0,1)[...,None]                    # alles neben dem Mund bleibt Punkt für Punkt wie gemalt
    return (im*(1-nah)+o*nah).clip(0,255).round().astype(np.uint8)
DODO=dict(ort='ritter', dick=.62, augen=[(176,90,10,12),(235,101,13,13)], m=(143,177), ab=(15,20), einfluss=(34,38), weg=[(138,163,17,14),(146,183,17,14),(152,160,8,6)])
def aufmachen(im,f,t):
    if t<=0: return im.copy()
    h,w=im.shape[:2]; m=np.zeros((h,w),np.uint8)
    for (x,y,a,b) in f['weg']: cv2.ellipse(m,(x,y),(a-3,b-3),0,0,360,255,-1)
    p=im.astype(np.float32).copy(); fl=cv2.GaussianBlur(cv2.inpaint(im[...,:3],m,6,cv2.INPAINT_TELEA).astype(np.float32),(0,0),2.2)+cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),1.1)[...,None]*4
    q=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),1.5)[...,None]; p[...,:3]=p[...,:3]*(1-q)+fl*q
    big=cv2.resize(p,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).clip(0,255); big[...,:3]*=big[...,3:]/255; H,W=big.shape[:2]; vv,uu=np.mgrid[0:H,0:W].astype(np.float32)
    cx,cy=f['m'][0]*S,(f['m'][1]+3*t)*S; a,b=f['ab'][0]*S*(.45+.55*t),f['ab'][1]*S*t; dx,dy=uu-cx,vv-cy; win=np.arctan2(dy,dx); r=np.hypot(dx,dy)+1e-3
    ri=1/np.sqrt((np.cos(win)/a)**2+(np.sin(win)/b)**2); ra=1/np.sqrt((np.cos(win)/(f['einfluss'][0]*S))**2+(np.sin(win)/(f['einfluss'][1]*S))**2)
    schub=ri*.62; k=np.clip((ra-r)/np.maximum(ra-ri,1),0,1); neu=np.where(r<ra, r-schub*glatt(k), r); g=np.maximum(neu,0)/r
    out=cv2.remap(big,(cx+dx*g).astype(np.float32),(cy+dy*g).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    ell=np.sqrt((dx/a)**2+(dy/b)**2); rand=np.minimum(a,b); drin=np.clip((1-ell)*rand/2+.5,0,1)[...,None]
    hoe=np.array([104,36,46],np.float32)*(1-.22*np.clip((cy-vv)/b*.5+.5,0,1))[...,None]; zu=np.sqrt((dx/(a*.86))**2+((dy-b*.62)/(b*.62))**2); zu=np.clip((1-zu)*rand/3+.5,0,1)[...,None]*min(1,t*1.8)
    inn=hoe*(1-zu)+np.array([232,132,138],np.float32)*zu+cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),2.4)[...,None]*7
    out[...,:3]=out[...,:3]*(1-drin)+inn*drin; out[...,3:]=np.maximum(out[...,3:],drin*255)
    st=np.clip((1.25*S-np.abs(ell-1)*rand)/2+.5,0,1)[...,None]*.95; out[...,:3]=out[...,:3]*(1-st)+np.array([74,46,26],np.float32)*st; out[...,3:]=np.maximum(out[...,3:],st*255)
    o=rgba(cv2.resize(out,(w,h),interpolation=cv2.INTER_AREA)); alt=im.astype(np.float32); ein=np.hypot((np.arange(w)[None,:]-f['m'][0])/(f['einfluss'][0]+4),(np.arange(h)[:,None]-f['m'][1]-3*t)/(f['einfluss'][1]+4)); ein=np.clip((1.05-ein)/.08,0,1)[...,None]
    return (alt*(1-ein)+o*ein).clip(0,255).round().astype(np.uint8)
def stufen(n):
    f=ZU.get(n) or DODO; im=np.array(Image.open(APP+f['ort']+'/figuren/'+n+'.webp').convert('RGBA'))
    if n=='dodo': return f,im,[aufmachen(im,f,t) for t in (.14,.28,.42,.56,.7,.85,1)]
    return f,im,[zumachen(im,f,t) for t in (0,.12,.26,.42,.58,.74,.88)]   # Stufe 0 bis 6, ganz offen ist das Grundbild
def kasten(ims,im):
    d=np.any(np.abs(np.stack(ims).astype(int)-im.astype(int))>3,axis=(0,3)); y,x=np.where(d); return [int(max(0,x.min()-2)),int(max(0,y.min()-2)),int(min(im.shape[1],x.max()+3)),int(min(im.shape[0],y.max()+3))]
def streifen(ims,b,name): c=np.concatenate([i[b[1]:b[3],b[0]:b[2]] for i in ims],0); Image.fromarray(c).save(name,quality=88,method=6,exact=True)
if __name__=='__main__':
    N=('kringel','knochenfeld','dodo')
    if len(sys.argv)>1:
        A=dict(kringel=(150,150,460,420),knochenfeld=(190,170,400,370),dodo=(70,40,300,240)); c=Image.new('RGB',(8*230,3*230),(200,190,230))
        for j,n in enumerate(N):
            f,im,mu=stufen(n); wahl=[mu[0],mu[1],mu[3],mu[5],(im if n!='dodo' else mu[6]),lid(im,f,n,True),lid(im,f,n,False),im]
            for i,a in enumerate(wahl): a=Image.fromarray(a).crop(A[n]); a.thumbnail((226,226),Image.LANCZOS); c.paste(a,(i*230,j*230),a)
        c.save('probe.png')
    else:
        for n in N:
            f,im,mu=stufen(n); li=[lid(im,f,n,True),lid(im,f,n,False)]; z=APP+f['ort']+'/figuren/'+n; bm,bl=kasten(mu,im),kasten(li,im); streifen(mu,bm,z+'-mund.webp'); streifen(li,bl,z+'-lider.webp')
            js=open(z+'.js',encoding='utf8').read()
            for art,b in (('mund',bm),('lider',bl)): js=re.sub(r"(-"+art+r"\.webp'\), box: )\[[^\]]*\]",lambda m:m[1]+str(b),js)
            open(z+'.js','w',encoding='utf8').write(js); print(n,'mund',bm,'lider',bl,[os.path.getsize(z+x+'.webp')//1000 for x in('-mund','-lider')],'KB')
