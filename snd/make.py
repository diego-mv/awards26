# Sonidos de la gala: orquesta FluidR3 GM (licencia MIT). Uso: python3 make.py
import mido, random, subprocess
random.seed(7)
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
TR,TB,HN,TU,BR,ST,CH,BE,HP,TI,AP,DR=0,1,2,3,4,5,6,7,8,10,11,9
PROG={TR:56,TB:57,HN:60,TU:58,BR:61,ST:48,CH:52,BE:14,HP:46,TI:47,AP:126,DR:48}
PAN={TR:80,TB:92,HN:44,TU:86,BR:64,ST:64,CH:64,BE:36,HP:30,TI:58,AP:64,DR:66}
class S:
    def __init__(s): s.e=[]
    def n(s,c,p,t,d,v):
        t+=random.uniform(0,.008); s.e+=[(t,1,mido.Message('note_on',channel=c,note=p,velocity=max(1,min(127,int(v))))),(t+d,0,mido.Message('note_off',channel=c,note=p))]
    def cc(s,c,k,t,v): s.e.append((t,0,mido.Message('control_change',channel=c,control=k,value=int(v))))
    def chord(s,c,ps,t,d,v): [s.n(c,p,t,d,v) for p in ps]
    def out(s,name,dur,vol,fade,gain=.55,fx=''):
        m=mido.MidiFile(ticks_per_beat=500);tr=mido.MidiTrack();m.tracks.append(tr)
        for c,p in PROG.items():
            tr.append(mido.Message('program_change',channel=c,program=p));tr.append(mido.Message('control_change',channel=c,control=10,value=PAN[c]));tr.append(mido.Message('control_change',channel=c,control=91,value=70))
            tr.append(mido.Message('control_change',channel=c,control=7,value=vol.get(c,100)))
        now=0
        for t,_,x in sorted(s.e,key=lambda e:(e[0],e[1])):
            k=round(t*1000);tr.append(x.copy(time=max(0,k-now)));now=max(now,k)
        m.save(name+'.mid')
        subprocess.run(['fluidsynth','-ni','-q','-g',str(gain),'-r','44100','-o','synth.reverb.active=1','-o','synth.reverb.room-size=0.78','-o','synth.reverb.level=0.55','-o','synth.reverb.damp=0.25','-o','synth.reverb.width=0.9','-F',name+'.wav',SF,name+'.mid'],check=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i',name+'.wav','-t',str(dur),'-af',fx+f'afade=t=out:st={dur-fade}:d={fade},alimiter=limit=0.93:level=false','-c:a','libmp3lame','-b:a','128k',name+'.mp3'],check=True)

# Redoble: caja + timbal + bombo que crecen durante 3 s y cortan justo en la revelación
s=S();T=3.0;t=0
s.n(DR,36,0,.6,70)
while t<T-.03:
    x=t/T;v=52+70*x**1.4
    s.n(DR,38 if random.random()<.5 else 40,t,.12,v+random.uniform(-7,7));t+=.052-.012*x
t=0
while t<T-.04:
    x=t/T;s.n(TI,43,t,.2,44+64*x**1.5+random.uniform(-5,5));t+=.085-.02*x
s.n(DR,57,T-1.5,1.5,30)
for i in range(14): s.n(DR,59,T-1.2+i*.085,.3,12+i*5)
s.chord(ST,[31,43,50,55],.2,T-.25,60);s.cc(ST,11,0,25)
for i in range(30): s.cc(ST,11,.2+i*.09,25+i*3.3)
s.out('redoble',3.25,{DR:127,TI:84,ST:72},.2,.8,'highpass=f=70,treble=g=4:f=2500,acompressor=threshold=-26dB:ratio=3:attack=8:release=90:makeup=4,volume=0.2+0.8*pow(t/3\\,1.7):eval=frame,')

# Tercer y segundo lugar: golpe de timbal, cornos y cuerdas. Fa y Sol, que preparan el Do del ganador
for name,r in (('tercero',41),('segundo',43)):
    s=S();s.n(TI,r,0,1.2,110);s.n(DR,36,0,.8,95);s.n(DR,59,0,2,58)
    s.chord(ST,[r-12,r,r+7,r+12,r+16,r+19],0,1.7,88);s.chord(HN,[r+7,r+12,r+16],0,1.5,92);s.chord(TB,[r,r+7],0,1.3,74)
    for i,p in enumerate([0,4,7,12,16,19,24,28,31]): s.n(HP,r+12+p,.05+i*.055,1.5,72+i*3)
    s.out(name,3.0,{HP:112},.9,.6)

# Ganador: tutti en Do, fanfarria de trompetas Do / La b / Si b / Do y aplausos
s=S();b=.52
def tutti(root,ch,t,d,v):
    s.chord(TB,[root+12,root+19],t,d,v);s.n(TU,root,t,d,v);s.chord(HN,[x-12 for x in ch],t,d,v-6);s.chord(ST,[root-0,root+12]+ch+[ch[0]+12],t,d,v-8);s.chord(CH,ch,t,d,v-14);s.chord(BR,[x-12 for x in ch],t,d,v-22)
C=[60,64,67];Ab=[60,63,68];Bb=[62,65,70]
tutti(36,C,0,b*3.9,112);tutti(32,Ab,b*4,b*1.95,108);tutti(34,Bb,b*6,b*1.95,112);tutti(36,[60,64,67,72],b*8,b*5.6,122)
mel=[(67,0,.95),(72,1,.45),(74,1.5,.45),(76,2,.95),(79,3,.95),(80,4,1.4),(79,5.5,.45),(77,6,.95),(82,7,.95),(84,8,5.4)]
for p,t,d in mel: s.n(TR,p,t*b,d*b,114);s.n(TR,p-(5 if p in(72,84) else 3 if p in(79,) else 4),t*b,d*b,92)
for t,p in ((0,48),(1,43),(2,48),(3,43),(3.5,43),(4,44),(5,44),(6,46),(7,46),(8,48)): s.n(TI,p,t*b,.8,122);s.n(DR,36,t*b,.6,84 if t%4 else 120)
t=7*b
while t<8*b-.03: s.n(TI,43,t,.15,70+50*(t/b-7));s.n(DR,38,t,.1,45+60*(t/b-7));t+=.06
t=8.2*b
while t<11.5*b: s.n(TI,48,t,.15,88-10*(t/b-8.2));t+=.075
for t,v in ((0,122),(4,96),(8,127)): s.n(DR,57,t*b,3,v);s.n(DR,59,t*b,3,v-10)
for t,p in ((8,72),(9,79),(10,76),(11,84)): s.n(BE,p,t*b,3,96)
s.out('ganador',12,{AP:88,CH:92,TR:112,TI:118,DR:112,BE:84,BR:80},2.5,.42)

# Aplausos: 90 personas aplaudiendo, cada una con su ritmo, timbre y lugar en la sala
import numpy as np
R=44100;N=12*R;g=np.random.default_rng(3);A=np.zeros((N+R,2))
for k in range(90):
    f0=g.uniform(900,2600);q=g.uniform(500,1500);L=int(.03*R);tt=np.arange(L)/R
    f=np.fft.rfftfreq(L,1/R);H=np.exp(-((f-f0)/q)**2)+.25*np.exp(-((f-f0*2.1)/(q*1.6))**2)
    far=g.uniform(.25,1);pan=g.uniform(.15,.85);per=1/g.uniform(3.6,5.6);t=g.uniform(.25,1.8);end=g.uniform(8.5,12)
    while t<end:
        c=np.fft.irfft(np.fft.rfft(g.standard_normal(L)*np.exp(-tt/.006))*H,L)*far*g.uniform(.6,1)
        i=int(t*R)
        if i+L<N: A[i:i+L,0]+=c*(1-pan);A[i:i+L,1]+=c*pan
        t+=per*g.normal(1,.07)
ir=g.standard_normal((int(.9*R),2))*np.exp(-np.arange(int(.9*R))/R/.22)[:,None]
n=1<<20;wet=np.fft.irfft(np.fft.rfft(A,n,0)*np.fft.rfft(ir,n,0),n,0)[:N]
A=A[:N];mix=A/np.abs(A).std()+wet/wet.std()*.7
e=np.interp(np.arange(N)/R,[0,.4,1.8,5,7.5,9.5,12],[0,0,.6,.6,1,.7,0])[:,None]
mix=mix*e;mix=np.tanh(mix/mix.std()*.25)*.75
import wave
w=wave.open('aplausos.wav','wb');w.setparams((2,2,R,0,'NONE',''));w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i','ganador.wav','-i','aplausos.wav','-filter_complex','[0]volume=0.95[a];[1]volume=0.42[b];[a][b]amix=2:normalize=0:duration=longest,atrim=0:12,afade=t=out:st=9.5:d=2.5,alimiter=limit=0.93:level=false','-c:a','libmp3lame','-b:a','128k','ganador.mp3'],check=True)
