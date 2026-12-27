# Bögen für die App: 8 Mundstufen und 2 Lidstufen als Ausschnitte neben dem Grundbild
from lider import *
ST=[0,.08,.18,.32,.48,.65,.82,1]
base=ganz(0); fr=[ganz(t) for t in ST]; li=[lid(base,.5),lid(base,1)]
d=np.any(np.abs(np.stack(fr).astype(int)-base.astype(int))>2,axis=(0,3)); y,x=np.where(d); MB=[x.min()-2,y.min()-2,x.max()+3,y.max()+3]
d=np.any(np.abs(np.stack(li).astype(int)-base.astype(int))>2,axis=(0,3)); y,x=np.where(d); AB=[x.min()-2,y.min()-2,x.max()+3,y.max()+3]
MB=[int(v) for v in MB]; AB=[int(v) for v in AB]; print('Mund',MB,'Augen',AB)
def bogen(fs,b,name):
    w,h=b[2]-b[0],b[3]-b[1]; c=Image.new('RGBA',(w,h*len(fs)))
    for i,f in enumerate(fs): c.paste(Image.fromarray(f).crop(b),(0,i*h))
    c.save(name,quality=88,method=6,exact=True); return c.size
import os
Z=ORDNER+'/../../app/themen/einhorn/figuren/'
Image.fromarray(base).save(Z+'funkel.webp',quality=90,method=6)
print(bogen(fr[1:],MB,Z+'funkel-mund.webp'),bogen(li,AB,Z+'funkel-lider.webp')); print([ (n,os.path.getsize(Z+n)) for n in ('funkel.webp','funkel-mund.webp','funkel-lider.webp')])
