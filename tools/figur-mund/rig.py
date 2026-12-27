# Gemalte Funkel: Mundstufen und Lider aus dem fertigen Bild rechnen (ohne neue Bilder)
import numpy as np, cv2
from PIL import Image
S=3; ORDNER=__import__('os').path.dirname(__import__('os').path.abspath(__file__))
SRC=ORDNER+'/funkel-vorlage.webp'
im=np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)
OY=266
crop=im[OY:560,0:434]; H,W=crop.shape[:2]
big=cv2.resize(crop,(W*S,H*S),interpolation=cv2.INTER_CUBIC).clip(0,255)
L=np.array([505.,637.]); R=np.array([735.,530.]); ch=R-L; n=np.linalg.norm(ch); e=ch/n; f=np.array([-e[1],e[0]])   # u entlang des Mundes, v nach unten
# gedrehtes Bild: u von -U0..U1, v von -V0..V1
U0,U1,V0,V1=260,420,150,330
def dreh(img,back=False):
    # rot(u,v)=big(L+u e+v f)
    A=np.array([[e[0],f[0],L[0]-U0*e[0]-V0*f[0]],[e[1],f[1],L[1]-U0*e[1]-V0*f[1]]],np.float32)
    if not back: return cv2.warpAffine(img,A,(U0+U1,V0+V1),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_CONSTANT)
    return cv2.warpAffine(img,A,(W*S,H*S),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
pre=big.copy(); pre[...,:3]*=pre[...,3:]/255
rot=dreh(pre)
if __name__=='__main__':
    bg=np.array([250,230,236],np.float32); a=rot[...,3:]/255; v=(rot[...,:3]+(1-a)*bg).clip(0,255).astype(np.uint8)
    for k in range(-200,401,50): cv2.line(v,(U0+k,0),(U0+k,8),(0,0,255),2); cv2.putText(v,str(k),(U0+k-12,22),0,.4,(0,0,255),1)
    for k in range(-100,301,50): cv2.line(v,(0,V0+k),(8,V0+k),(0,0,255),2); cv2.putText(v,str(k),(10,V0+k+4),0,.4,(0,0,255),1)
    Image.fromarray(v).save('rot.png'); print(v.shape,n)
