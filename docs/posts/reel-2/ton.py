# Schneidet die Sprecherstimme auf die Takte und legt leise Töne dazu (UNICORN-394)
import numpy as np,wave,subprocess,json
R=44100;TEMPO=1.08
TEILE=[('hook',0.00,3.45,0.10),('1',4.75,7.12,.35),('2',8.27,10.32,.2),('3',11.66,13.50,.2),('4',14.71,16.83,.2),('5',18.31,20.11,.2),
       ('witz',20.42,22.53,.25),('raeume',22.88,25.30,.3),('kfs',25.41,27.10,.05),('ende',27.37,29.92,.3)]
def roh(a,b):
    p=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i','stimme.mp3','-af',f'atempo={TEMPO},afade=t=in:d=0.01,areverse,afade=t=in:d=0.03,areverse','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True);return np.frombuffer(p.stdout,np.float32)
def ton(f,d,l,fall=0):
    t=np.arange(int(d*R))/R;return l*np.sin(2*np.pi*(f*t-fall*t*t/2))*np.exp(-t*6/d)
Z={};t=0;stuecke=[]
for n,a,b,g in TEILE:
    t+=g;s=roh(a,b);Z[n]=[round(t,3),round(t+len(s)/R,3)];stuecke.append((t,s));t+=len(s)/R
ENDE=round(t+1.2,2);Z['ende_video']=ENDE
x=np.zeros(int(ENDE*R)+R)
def leg(t,s):
    i=int(t*R);x[i:i+len(s)]+=s[:max(0,len(x)-i)]
for a,s in stuecke: leg(a,s)
# Aufklappen: kurzer heller Ton je Karte, kleines Glitzern beim Schatz
for j,n in enumerate('12345'):
    a=Z[n][0]-.05;leg(a,ton(260+40*j,.14,.12,600))
    for k,f in enumerate((1320,1760,2350)): leg(a+.55+k*.07,ton(f+80*j,.25,.045))
for k,n in enumerate(('kfs',)):
    for i,o in enumerate((.06,.62,1.1)): leg(Z[n][0]+o,ton(700+90*i,.1,.07))
for f,d in((880,0),(1320,.09)): leg(Z['ende'][0]+d,ton(f,.6,.08))
x=x[:int(ENDE*R)];w=wave.open('ton.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
json.dump(Z,open('zeiten.json','w'));print(json.dumps(Z))
