"""Original procedural sports/arcade groove for Wildbound; no samples."""
import numpy as np
from pathlib import Path
import wave
r=32000; beat=.5; N=r*32; a=np.zeros(N); rng=np.random.default_rng(42073)
def note(at,d,amp,kind,n=50):
 t=np.arange(round(d*r))/r; f=440*2**((n-69)/12); p=t*f*2*np.pi
 env=np.minimum(1,t/.006)*np.minimum(1,(t[-1]-t)/.018)
 noise=rng.uniform(-1,1,len(t))
 if kind=='kick': v=np.sin(2*np.pi*(50*t+2.5*(1-np.exp(-t/.028))))*np.exp(-t/.061)
 elif kind=='snare': v=(.68*(noise-np.r_[0,noise[:-1]]*.65)+.23*np.sin(2*np.pi*165*t))*np.exp(-t/.037)
 elif kind=='hat': v=(noise-np.r_[0,noise[:-1]]*.85)*np.exp(-t/.016)
 elif kind=='bass': v=(.73*np.sin(p)+.20*np.sin(2*p)+.09*np.sin(3*p))*np.exp(-t/.31)
 else: v=(.71*np.sin(p)+.18*np.sin(2*p)+.07*np.sin(3*p))*np.exp(-t/.082)
 np.add.at(a,(round(at*beat*r)+np.arange(len(t)))%N,v*amp*env)
roots=[43,43,48,48,43,43,50,48,43,43,48,48,46,48,50,43]
chords={43:[59,65,69,74],48:[60,64,70,74],50:[60,66,69,76],46:[62,65,68,72]}
motifs=[[74,76,71],[72,74,70,67],[71,74,69,76],[74,72,67],[76,74,69],[72,74,77,76],[72,76,70,67],[74,71,67]]
for i,root in enumerate(roots):
 b=i*4
 for k in ([0,1.5,2.5] if i%2==0 else [0,1.75,2.5,3.5]): note(b+k,.18,.28 if k==0 else .21,'kick')
 for k in [1,3]: note(b+k,.12,.105,'snare')
 if i%4==3: note(b+3.75,.09,.043,'snare')
 for h in range(8): note(b+h*.5,.046,.025 if h%2 else .016,'hat')
 for k,n,d in [(0,0,.32),(.75,12,.12),(1.25,7,.17),(2,0,.22),(2.75,10,.13),(3.5,7,.17)]: note(b+k,d,.165,'bass',root+n)
 for k in ([.5,1.75,2.5,3.25] if i%2==0 else [.75,1.5,2.75,3.5]):
  for n in chords[root]: note(b+k,.16,.023,'chord',n)
 if i%2:
  for j,n in enumerate(motifs[i//2]): note(b+1.25+j*.66,.18,.067,'lead',n)
a-=a.mean(); a=np.tanh(a*1.6); a*=.65/np.max(np.abs(a)); f=round(.008*r);a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f)
dest=Path(__file__).resolve().parents[1]/'assets/music/arcade-air-hockey.wav'
with wave.open(str(dest),'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((a*32767).astype('<i2').tobytes())
print(dest,len(a)/r,'seconds RMS',np.sqrt(np.mean(a**2)))
