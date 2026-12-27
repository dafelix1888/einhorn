# Erzähler fertig machen: Grundbild, Mundstreifen, Lidstreifen und masse.json (Lage der Streifen im SVG, stehen so in app/spiel.html #kaka). Aufruf: python3 tools/figur-mund/bau_erzaehler.py
from figuren import *
import json
Z=O+'/../../app/themen/einhorn/figuren/'; ST=[.10,.22,.36,.52,.68,.84,1]; V=6; P=6   # V: Raster, damit alles auf ganze Punkte fällt (720 -> 600), P: Rand je Stufe
def streifen(ims,b,name,q):
    x0,y0,x1,y1=b; w,h=(x1-x0)*5//6,(y1-y0)*5//6; pad=P*5//6; c=np.zeros(((h+2*pad)*len(ims),w,4),np.uint8)
    for i,a in enumerate(ims):
        k=np.array(Image.fromarray(a[y0:y1,x0:x1]).resize((w,h),Image.LANCZOS)); c[i*(h+2*pad):(i+1)*(h+2*pad)]=cv2.copyMakeBorder(k,pad,pad,0,0,cv2.BORDER_REPLICATE)
    Image.fromarray(c).save(name,quality=q,method=6,exact=True)
    return dict(x=x0/3,y=y0/3,b=(x1-x0)/3,h=(y1-y0)/3,p=P/3)
def kasten(ims,im):
    d=np.any(np.abs(np.stack(ims).astype(int)-im.astype(int))>3,axis=(0,3)); y,x=np.where(d); return [int(max(0,(x.min()-3)//V*V)),int(max(0,(y.min()-3)//V*V)),int(min(720,-(-(x.max()+4)//V)*V)),int(min(900,-(-(y.max()+4)//V)*V))]
M={}
for n,f in F.items():
    im=np.array(Image.open(O+'/'+n+'-vorlage.webp')); mu=[ganz(im,f,t) for t in ST]; li=[lid(im,f,n,True),lid(im,f,n,False)]
    Image.fromarray(im).resize((600,750),Image.LANCZOS).save(Z+n+'.webp',quality=86,method=6)
    M[n]=dict(mund=streifen(mu,kasten(mu,im),Z+n+'-mund.webp',84),lid=streifen(li,kasten(li,im),Z+n+'-lider.webp',84))
    print(n,[os.path.getsize(Z+n+x+'.webp')//1000 for x in('','-mund','-lider')])
json.dump(M,open(O+'/masse.json','w'),indent=1)
