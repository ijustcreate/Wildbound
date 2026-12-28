"""Pixel After Hours — original 1980s-inspired Wildbound arcade room loop.
Synthesized from authored notes and deterministic noise; no samples or external music.
"""
from pathlib import Path
import numpy as np
import wave
RATE=24000
BPM=120
BEAT=60/BPM
BARS=24
N=round(RATE*BEAT*4*BARS)
a=np.zeros(N,dtype=np.float64)
rng=np.random.default_rng(78137)
def voice(beat,length,note,volume,kind):
    t=np.arange(round(length*BEAT*RATE))/RATE
    if not len(t): return
    p=2*np.pi*440*2**((note-69)/12)*t
    env=np.minimum(1,t/.011)*np.minimum(1,np.maximum(0,(t[-1]-t)/.027))
    if kind=='lead':
        # Soft detuned, band-limited pulse, with an unhurried vibrato.
        vib=.095*np.sin(2*np.pi*4.5*t)
        v=(np.sin(p+vib)+.22*np.sin(2*p+.18)+.16*np.sin(3*p+vib)+.12*np.sin(p*1.004+vib))*.70
        env*=.74+.26*np.exp(-t/.14)
    elif kind=='pad':
        v=(np.sin(p)+.35*np.sin(p*.996)+.34*np.sin(p*1.004)+.13*np.sin(2*p))*.47
        env=np.minimum(1,t/.065)*np.minimum(1,np.maximum(0,(t[-1]-t)/.095))
    elif kind=='pluck':
        v=(np.sin(p)+.23*np.sin(2*p)+.13*np.sin(3*p))*.72
        env*=np.exp(-t/.125)
    elif kind=='bass':
        v=(.85*np.sin(p)+.19*np.sin(2*p)+.09*np.sin(3*p))
        env*=.66+.34*np.exp(-t/.085)
    elif kind=='kick':
        v=np.sin(2*np.pi*(52*t+1.7*(1-np.exp(-t/.038))))*np.exp(-t/.073)
    else:
        noise=rng.uniform(-1,1,len(t))
        v=noise-.72*np.r_[0,noise[:-1]]
        if kind=='snare': v=.75*v+.28*np.sin(2*np.pi*151*t)
        v*=np.exp(-t/(.027 if kind=='hat' else .060))
    idx=(round(beat*BEAT*RATE)+np.arange(len(t)))%N
    np.add.at(a,idx,v*volume*env)
# 24 distinct authored measures. Major-seventh colors and suspended turnarounds,
# spacious melody, restrained drum-machine accents, middle breakdown then reprise.
roots=[45,41,48,43,45,46,41,43, 38,43,48,45,38,40,41,43, 45,41,48,43,45,46,41,43]
chords=[
 [57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,69],
 [57,60,64,71],[58,62,65,69],[53,57,60,64],[55,62,65,69],
 [50,53,57,60],[55,59,62,65],[60,64,67,69],[57,60,64,67],
 [50,53,57,64],[52,55,59,62],[53,57,60,64],[55,59,62,65],
 [57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,69],
 [57,60,64,71],[58,62,65,69],[53,57,60,64],[55,62,65,69]]
phrases=[
 [(.25,76,.65),(1.25,72,.35),(2,79,.65),(3,77,.4)],
 [(0,76,.45),(.75,69,.58),(2,72,.45),(3.25,74,.33)],
 [(.5,76,.55),(1.5,79,.38),(2.25,83,.70),(3.5,81,.24)],
 [(0,79,.72),(1.25,74,.45),(2.5,76,.5)],
 [(.25,76,.65),(1.25,72,.35),(2,79,.65),(3,83,.38)],
 [(0,81,.68),(1.25,77,.45),(2.25,74,.70)],
 [(.5,76,.4),(1.25,72,.45),(2.25,69,.65),(3.5,72,.25)],
 [(0,74,.5),(1.25,77,.65),(2.75,79,.5)],
 [(0,65,.9),(1.75,69,.6),(3,72,.5)],
 [(.5,74,.65),(2,71,.8)],
 [(0,72,.6),(1.25,76,.9),(3,79,.5)],
 [(0,76,.65),(1.25,72,.6),(2.75,69,.5)],
 [(.25,69,.7),(1.75,72,.9)],
 [(0,71,.65),(1.5,67,.6),(3,74,.55)],
 [(.25,72,.8),(2,76,.9)],
 [(0,74,.5),(1.25,77,.5),(2.5,79,.75)],
 [(.25,76,.65),(1.25,72,.35),(2,79,.65),(3,77,.4)],
 [(0,76,.45),(.75,69,.58),(2,72,.45),(3.25,74,.33)],
 [(.5,76,.55),(1.5,79,.38),(2.25,83,.70),(3.5,81,.24)],
 [(0,79,.72),(1.25,74,.45),(2.5,76,.5)],
 [(.25,76,.65),(1.25,72,.35),(2,79,.65),(3,83,.38)],
 [(0,81,.68),(1.25,77,.45),(2.25,74,.7)],
 [(.5,76,.5),(1.75,72,.6),(2.75,69,.66)],
 [(0,74,.6),(1.5,77,.6),(2.75,74,.52),(3.5,71,.27)]]
for bar,(root,chord,phrase) in enumerate(zip(roots,chords,phrases)):
    b=bar*4
    bridge=8<=bar<16
    for pitch in chord: voice(b,3.86,pitch,.032 if bridge else .027,'pad')
    for offset,pitch,duration in phrase: voice(b+offset,duration,pitch,.105 if bridge else .135,'lead')
    for k,idx in [(.5,0),(1.5,2),(2.5,1),(3.25,3)]:
        voice(b+k,.32,chord[idx]+12,.034,'pluck')
    for k,interval,length in [(0,0,.62),(.75,12,.24),(1.5,7,.35),(2,0,.66),(3,12,.29),(3.5,7,.31)]:
        voice(b+k,length,root+interval,.16 if bridge else .185,'bass')
    for k in (0,2,3.5 if bar%4==3 else 2.75): voice(b+k,.32,30,.105,'kick')
    for k in (1,3): voice(b+k,.23,0,.047,'snare')
    for k in (.5,1.5,2.5,3.5): voice(b+k,.13,0,.018,'hat')
# Mild wraparound slapback echo, seamless cycle, conservative room mix.
a+=np.roll(a,round(.19*RATE))*.13+np.roll(a,round(.38*RATE))*.045
a=np.tanh(a*1.33)
a*=.58/np.max(np.abs(a))
# Preserve the loop boundary with a tiny, imperceptible release.
f=round(.004*RATE);a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f)
dest=Path(__file__).resolve().parents[1]/'assets/music/felix-arcade-after-hours.wav'
with wave.open(str(dest),'wb') as out:
    out.setnchannels(1);out.setsampwidth(2);out.setframerate(RATE)
    out.writeframes((a*32767).astype('<i2').tobytes())
print(dest,'seconds',N/RATE,'peak',np.max(np.abs(a)),'RMS',np.sqrt(np.mean(a*a)))
