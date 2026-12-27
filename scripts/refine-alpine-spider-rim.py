"""Lighten only foreground spider leg attachment rims in the Alpine micro atlas.
Run from repository root, with a pristine source atlas as input and output path.
Native pose samples determine near/far limbs; only existing opaque spider pixels
are repainted, preserving actor scale, silhouette, palette and all other actors.
"""
from PIL import Image, ImageDraw
from pathlib import Path
import json, subprocess, sys
from math import hypot

source, dest = map(Path,sys.argv[1:3])
im=Image.open(source).convert("RGBA")
out=im.copy()
samples=json.loads(subprocess.check_output(["node","--input-type=module","-e", """
import { defaultSpiderMotion } from './src/spider-motion.mjs';
import { poseAt, projectPoint } from './src/player-motion.mjs';
const m=defaultSpiderMotion('spider'), frames=[];
for(let d=0;d<8;d++){
 let cells=[];
 for(const action of ['idle','walk','attack','death'])for(let f=0;f<4;f++){
  const clip=m.clips[action], t=f*(clip.loop?clip.length/4:(clip.length-1)/3);
  const pose=poseAt(m,action,t);
  cells.push(Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])));
 }
 frames.push(cells);
}
console.log(JSON.stringify(frames));
"""], text=True))
ink=(52,42,61,255); blue=(95,110,143,255); shade=(55,69,83,255)
light=(157,171,187,255)
changed=[]
for d,cells in enumerate(samples):
 for f,p in enumerate(cells[:12]):
  box=(f*32,(48+d)*32,(f+1)*32,(49+d)*32)
  base=im.crop(box); sprite=base.copy()
  pelvis=p['pelvis']
  # Align to this frame's actual hand-authored abdomen cap, rather than a
  # fixed body position; the attack/death sprites translate and collapse.
  px=16+pelvis['x']*.55; py=27+pelvis['y']*.55
  candidates=[]
  for y in range(max(4,round(py)-6),min(31,round(py)+4)):
   for x in range(max(3,round(px)-6),min(28,round(px)+5)):
    if all(base.getpixel((xx,y))==ink for xx in range(x,x+7)) and sum(base.getpixel((xx,y+1)) in (blue,light) for xx in range(x,x+7))>=4:
     candidates.append((hypot(x+3-px,y+4-py),x+3,y+4))
  dx=dy=0
  if candidates:
   _,cx,cy=min(candidates); dx=cx-px;dy=cy-py
  # Eyes, fangs, red abdomen accents, upper glint remain legible.
  def project(q,z=0):return (round(16+q['x']*.55+dx),round(27+q['y']*.55+dy-z))
  legs=[]
  for side in ('L','R'):
   for i in range(4):
    r,k,foot=(p[f'{n}{i}{side}'] for n in ('leg','knee','foot'))
    depth=(r['depth']+k['depth'])*.5
    if depth>max(pelvis['depth']-1,-1):
     legs.append((depth,r,k))
  for _,r,k in sorted(legs,key=lambda leg:leg[0]):
   # The top of each proximal segment attaches one pixel higher inside
   # the body than the existing silhouette; arc to the actual joint.
   a=project(r,2 if f<13 else 1); b=project(k,0)
   mask=Image.new('L',(32,32)); ImageDraw.Draw(mask).line((a,b),255,width=1)
   # Only interior overlap pixels, never outer contour, eyes, fangs or red accents.
   # A muted lavender rim separates each near leg from adjacent dark abdomen.
   for y in range(1,31):
    for x in range(1,31):
     if not mask.getpixel((x,y)):continue
     q=base.getpixel((x,y)); neighbors=[base.getpixel((x+ox,y+oy)) for ox,oy in ((0,-1),(-1,0),(1,0),(0,1))]
     if q in (ink,shade) and all(v[3] for v in neighbors) and any(v in (blue,light) for v in neighbors) and any(v in (ink,shade) for v in neighbors):
      sprite.putpixel((x,y),(133,119,156,255))
  changed.append(sum(a!=b for a,b in zip(base.getdata(),sprite.getdata())))
  out.paste(sprite,box[:2])
assert im.size==out.size==(512,3584)
assert changed and all(n>=0 for n in changed)
out.save(dest,optimize=True)
print(json.dumps({"cellsChanged":sum(n>0 for n in changed),"pixelsChanged":sum(changed),"perDirection":[sum(changed[d*12:d*12+12]) for d in range(8)]}))
