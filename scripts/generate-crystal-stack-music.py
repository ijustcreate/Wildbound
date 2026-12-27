"""Glassworks - original Wildbound Crystal Stack cue. No external samples or melodies."""
from pathlib import Path
import numpy as np
import wave
RATE=32000
BPM=144
BEAT=60/BPM
N=round(64*BEAT*RATE)
a=np.zeros(N,dtype=np.float64)
rng=np.random.default_rng(814317)
def voice(beat,length,note,volume,kind):
    t=np.arange(round(length*BEAT*RATE))/RATE
    p=2*np.pi*440*2**((note-69)/12)*t
    env=np.minimum(1,t/.005)*np.minimum(1,np.maximum(0,(t[-1]-t)/.018))
    if kind=='pulse':
        # Band-limited pulse; variable harmonic weights rather than hard square alias.
        v=(np.sin(p)+.26*np.sin(2*p)+.17*np.sin(3*p)+.12*np.sin(5*p))*.73
        env*=.74+.26*np.exp(-t/.09)
    elif kind=='arp':
        v=(np.sin(p)+.30*np.sin(3*p)+.11*np.sin(5*p))*.72
        env*=np.exp(-t/.095)
    elif kind=='bass':
        v=(.78*np.sin(p)+.18*np.sin(2*p)+.08*np.sin(3*p))*np.exp(-t/.24)
    elif kind=='kick':
        v=np.sin(2*np.pi*(56*t+2.3*(1-np.exp(-t/.027))))*np.exp(-t/.062)
    else:
        noise=rng.uniform(-1,1,len(t)); v=noise-.82*np.r_[0,noise[:-1]]
        v*=np.exp(-t/(.025 if kind=='hat' else .045))
    np.add.at(a,(round(beat*BEAT*RATE)+np.arange(len(t)))%N,v*volume*env)
# Bright original, slightly jazzy harmony: Dmaj9, Bm7, Gmaj7, E7sus4.
roots=[38,47,43,40,38,47,43,45,42,47,43,40,38,47,43,45]
chords=[[62,66,69,73],[59,62,66,69],[67,71,74,78],[64,69,71,74],[62,66,69,76],[59,62,66,69],[67,71,74,78],[64,69,73,76],[61,66,69,73],[59,62,66,69],[67,71,74,78],[64,68,71,74],[62,66,69,73],[59,62,66,69],[67,71,74,76],[64,69,73,76]]
# Distinct syncopated melodic cells; tuple=(beat offset,MIDI pitch,duration in beats).
melody=[
[(.25,78,.40),(1,81,.22),(1.5,85,.34),(2.25,83,.50),(3.5,81,.25)],
[(0,78,.48),(.75,74,.36),(1.75,76,.22),(2.25,78,.34),(3,69,.65)],
[(.5,79,.24),(1,83,.28),(1.75,86,.48),(3,81,.24),(3.5,83,.25)],
[(0,76,.55),(1,74,.25),(1.5,71,.42),(2.75,74,.24),(3.25,76,.55)],
[(.25,78,.35),(.75,81,.25),(1.5,85,.33),(2.25,86,.46),(3.5,85,.25)],
[(0,81,.45),(.75,78,.28),(1.5,74,.40),(2.25,76,.25),(3,78,.6)],
[(.5,79,.22),(1,83,.23),(1.75,86,.44),(2.5,90,.26),(3,88,.6)],
[(0,85,.54),(1,81,.38),(2,76,.35),(3.5,73,.23)],
[(.25,81,.31),(1,85,.25),(1.5,90,.36),(2.25,88,.42),(3.5,85,.25)],
[(0,83,.37),(.75,81,.29),(1.5,78,.38),(2.5,74,.4),(3.5,78,.22)],
[(0,83,.28),(.5,86,.34),(1.5,90,.48),(2.5,86,.36),(3.25,83,.42)],
[(.25,80,.27),(.75,83,.26),(1.5,86,.35),(2.25,88,.45),(3.5,86,.25)],
[(.25,78,.4),(1,81,.22),(1.5,85,.34),(2.25,83,.50),(3.5,81,.25)],
[(0,78,.48),(.75,74,.36),(1.75,76,.22),(2.25,78,.34),(3,81,.6)],
[(.5,79,.24),(1,83,.28),(1.75,86,.48),(2.5,88,.24),(3.5,86,.24)],
[(0,85,.34),(.75,81,.38),(1.5,76,.31),(2.25,73,.3),(3,76,.5)],
]
for bar,(root,chord,phrase) in enumerate(zip(roots,chords,melody)):
    b=bar*4
    for k,pitch,length in phrase: voice(b+k,length,pitch,.145,'pulse')
    seq=[0,2,1,3,1,2,0,3,2,1,3,1,0,2,1,3]
    for i,num in enumerate(seq):
        if i in (3,11) and bar%2: continue
        voice(b+i*.25,.20,chord[num]+12,.034 if i%4 else .045,'arp')
    for k,interval,length in [(0,0,.48),(.75,12,.23),(1.25,7,.25),(2,0,.40),(2.75,12,.24),(3.25,7,.28)]:
        voice(b+k,length,root+interval,.19,'bass')
    for k in (0,2,3.5 if bar%2 else 2.75): voice(b+k,.34,30,.115,'kick')
    for k in (1,3): voice(b+k,.22,0,.034,'snare')
    for k in (.5,1.5,2.5,3.5): voice(b+k,.125,0,.02,'hat')
a=np.tanh(a*1.38)
a*=.56/np.max(np.abs(a))
# The composition has no note tails crossing the boundary. Tiny zero crossing taper
# guards the encoded PCM splice without introducing a perceptible pause.
f=round(.004*RATE)
a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f)
dest=Path(__file__).resolve().parents[1]/'assets/music/arcade-crystal-stack.wav'
with wave.open(str(dest),'wb') as out:
    out.setnchannels(1);out.setsampwidth(2);out.setframerate(RATE)
    out.writeframes((a*32767).astype('<i2').tobytes())
print(dest, 'seconds',len(a)/RATE,'peak',np.max(np.abs(a)),'RMS',np.sqrt(np.mean(a*a)))
