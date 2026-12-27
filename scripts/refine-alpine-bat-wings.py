"""Targeted native Alpine bat wing overlap restoration, 8 facings x 12 living frames.
Reads the original 32px cells and repaints only opaque shoulder/membrane pixels.
Death cells and all other actor rows remain byte-identical.
"""
import sys,json
from pathlib import Path
from PIL import Image,ImageDraw
source,dest=map(Path,sys.argv[1:3])
im=Image.open(source).convert("RGBA");out=im.copy()
ink=(52,42,61,255); membrane=(146,103,160,255); rim=(227,145,171,255); dark=(81,64,97,255)
changed=[]
# The atlas uses native 32px, but the bat is roughly 13px tall in its cell.
# Each tuple gives the foreground wing's inner shoulder to overlap junction
# in the existing frame, corresponding to the actual raised/down flap.
# East directions mirror the west counterpart, rather than just flipping all art.
# Foreground edges are drawn on top of the existing torso, never the eyes.
for d in range(8):
 for f in range(12):
  box=(f*32,(32+d)*32,(f+1)*32,(33+d)*32)
  base=im.crop(box);sprite=base.copy()
  # Estimate torso by the connected opaque center, independent of wing beat.
  # Bat wings change height by frame, but central chest remains below the head.
  central=[y for y in range(14,31) if base.getpixel((16,y))[3]]
  if not central:continue
  cy=max(central)-4
  k=f%4
  # Direction-specific near wing advances across the chest. Flat front/back
  # directions have two symmetric shoulder seams. 3/4 has near wing on
  # the visually closer side. Frame 1 is upstroke; 3 is full downstroke.
  sides=[-1,1] if d in (0,4) else [1 if d in (1,2,5) else -1]
  for side in sides:
   if d in (0,4):
    ay=cy-2 if k==1 else cy-1 if k in (0,2) else cy+1
    start=(16+side,ay);finish=(16+side*5,ay+(-2 if k==1 else 2 if k==3 else 0))
   else:
    ay=cy-2 if k==1 else cy-1 if k in (0,2) else cy
    start=(16-side,ay);finish=(16+side*5,ay+(-3 if k==1 else 3 if k==3 else 2))
   mask=Image.new('L',(32,32));ImageDraw.Draw(mask).line((start,finish),255,width=1)
   # Draw a tiny shoulder fold and a lower attached membrane cluster.
   for y in range(15,30):
    for x in range(6,27):
     if not mask.getpixel((x,y)):continue
     q=base.getpixel((x,y))
     if q not in (ink,dark,membrane):continue
     nbr=[base.getpixel((x+ox,y+oy)) for ox,oy in ((0,-1),(-1,0),(1,0),(0,1))]
     if not all(v[3] for v in nbr):continue
     if not any(v in (membrane,rim,dark) for v in nbr):continue
     # First shoulder pixel is a dim fold; rim rises from the membrane
     # toward the existing wing's brighter edge rather than across the face.
     sprite.putpixel((x,y),rim if q in (ink,dark) and abs(x-16)>1 else membrane)
     if y+1<31 and base.getpixel((x,y+1)) in (ink,dark) and base.getpixel((x-1,y+1))[3] and base.getpixel((x+1,y+1))[3] and base.getpixel((x,y+2))[3]:
      sprite.putpixel((x,y+1),membrane)
  n=sum(a!=b for a,b in zip(base.get_flattened_data(),sprite.get_flattened_data()))
  changed.append((d,f,n));out.paste(sprite,box[:2])
assert out.size==im.size==(512,3584)
assert out.getchannel('A').tobytes()==im.getchannel('A').tobytes()
assert all(sum(n for dd,f,n in changed if dd==d)>0 for d in range(8))
assert all(im.crop((0,d*32,512,(d+1)*32)).tobytes()==out.crop((0,d*32,512,(d+1)*32)).tobytes() for d in range(112) if not 32<=d<40)
out.save(dest,optimize=True)
print(json.dumps({'changedCells':sum(n>0 for _,_,n in changed),'pixels':sum(n for _,_,n in changed),'perDirection':[sum(n for dd,_,n in changed if dd==d) for d in range(8)]}))