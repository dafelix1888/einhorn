import numpy as np,wave,subprocess
R=44100;V=lambda t:3+(t-8.32)/1.1
def roh(a,b):
    p=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i','stimme.mp3','-af','atempo=1.1,afade=t=in:d=0.01','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True);return np.frombuffer(p.stdout,np.float32)
def ton(f,d,l,fall=0):
    t=np.arange(int(d*R))/R;return l*np.sin(2*np.pi*(f*t-fall*t*t/2))*np.exp(-t*6/d)
for F in(1,2):
    x=np.zeros(int(24.4*R)+R)
    def leg(t,s):
        i=int(t*R);x[i:i+len(s)]+=s[:max(0,len(x)-i)]
    leg(.03,roh(0,3.28) if F==1 else roh(4.42,7.62))
    leg(3,roh(8.32,28.7));leg(21.8,roh(29.55,31.86))
    t=3.0
    while t<18.6: leg(t,ton(2100,.03,.035)); t+=.5
    for j in range(7):
        leg(6.15+j*.3+.3,ton(520+60*j,.12,.10,900))
        if F==2: leg(.12+j*.26+.3,ton(520+60*j,.12,.09,900))
    if F==1: leg(.75,ton(300,.16,.14,900))
    for f,d in((880,0),(1320,.09)): leg(V(25.6)+d,ton(f,.6,.09))
    x=x[:int(24.4*R)];w=wave.open(f't{F}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
