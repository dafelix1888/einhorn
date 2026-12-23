# Ton für Reel 3 (UNICORN-396): Emilias Aufnahme (stimme.mp3, Tempo 1,1), nach „Geschichte“ Funkel im Original aus dem Trailer, leise Geräusche.
import numpy as np,subprocess,wave
R=44100;ENDE=28.5;v=lambda s:s/1.1 if s<12.42 else s/1.1+2.91
def roh(d,a,b,tempo=1.1):
    p=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i',d,'-af',f'atempo={tempo},afade=t=in:d=0.01,afade=t=out:st={(b-a)/tempo-0.03}:d=0.03','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True);return np.frombuffer(p.stdout,np.float32)
x=np.zeros(int(ENDE*R)+R)
def leg(t,s):
    i=int(t*R);x[i:i+len(s)]+=s[:max(0,len(x)-i)]
def ton(f,d,l,fall=0):
    t=np.arange(int(d*R))/R;return l*np.sin(2*np.pi*(f*t-fall*t*t/2))*np.exp(-t*6/d)
rng=np.random.default_rng(3)
def rauschen(d,l,hell=1):
    n=rng.standard_normal(int(d*R));n=np.convolve(n,np.ones(4 if hell else 30)/(4 if hell else 30),'same');return l*n*np.exp(-np.arange(len(n))/R*3/d)
leg(0,roh('stimme.mp3',0,12.42))
leg(11.44,roh('funkel-trailer.mp3',0.05,2.66,1.0))
leg(v(12.42),roh('stimme.mp3',12.42,27.3))
leg(.45,ton(1500,.08,.08))                                   # Uhr springt
t=.5
while t<v(3.75): leg(t,ton(110,.25,.025)); t+=.2              # Laminiergerät brummt
leg(v(3.75),ton(400,.12,.06,800))                             # aus
t=v(5.1)
while t<v(7.95): leg(t,rauschen(.06,.05,0)); t+=1/5.2/2*2      # Schritte
leg(v(7.95)+.05,rauschen(.35,.05))                            # Papier
for j,f in enumerate((1320,1760,2090,2640)): leg(11.3+j*.07,ton(f,.5,.05))   # Funken bei Funkel
for j in range(7): leg(v(15.65)+.5+j*.06,ton(520+60*j,.1,.06,900))         # Punkte
for f,d in((880,0),(1320,.09)): leg(v(19.68)+d,ton(f,.6,.07))             # 0 €
leg(v(25.03)+.55,rauschen(.05,.12,0)+0)                                   # Stecker
x=x[:int(ENDE*R)];w=wave.open('ton.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
