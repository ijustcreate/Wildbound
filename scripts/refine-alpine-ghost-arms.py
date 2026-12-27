"""Redraw only living ghost arms in the native Alpine atlas; keep heads/tails and death wisps."""
from PIL import Image, ImageDraw
from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:3]); im=Image.open(src).convert('RGBA'); out=im.copy()
ink=(52,42,61,255); shade=(116,156,134,255); body=(186,217,185,255); shine=(237,255,229,255)
changed=[]
for d in range(8):
 for f in range(12):
  box=(f*32,(40+d)*32,(f+1)*32,(41+d)*32); base=im.crop(box); ghost=base.copy()
  _,top,_,_=base.getbbox(); head=base.crop((0,top,32,top+7)).getbbox(); cx=round((head[0]+head[2]-1)/2); sy=top+10
  # Preserve the face, central robe and trailing tail; remove only skinny legacy arm tips.
  for y in range(sy, min(sy+6,32)):
   for x in range(32):
    if abs(x-cx)>4:ghost.putpixel((x,y),(0,0,0,0))
  # Remove the original attack-tip pixels that project past the head contour.
  for y in range(top+5,sy):
   for x in range(32):
    if (x<head[0] or x>=head[2]) and ghost.getpixel((x,y)) in (shine,body,shade):ghost.putpixel((x,y),(0,0,0,0))
  # Every arm has a continuous broad shoulder, curved forearm and tapering spectral tip.
  phase=[0,1,0,-1][f%4]; walking=f>=4 and f<8; attack=f>=8
  sideview=d in (2,6); back=d in (3,4,5); facing=-1 if d in (1,2,3) else 1
  arms=([(-facing,True),(facing,False)] if sideview else [(-1,d in (1,3,5)),(1,d in (7,3,5))])
  for s,far in sorted(arms,key=lambda a:not a[1]):
   if sideview and far:continue
   a=(cx+s*(2 if sideview else 3),sy); reach=(2 if far else 4)+(2 if attack and f%4<2 else 0)
   bend=(a[0]+s*(2 if far else 3),sy+2+(phase if walking else 0))
   tip=(a[0]+s*reach,sy+4+phase if not attack else sy+1+(f%4))
   if sideview:tip=(a[0]+s*(4+(2 if attack else 0)),sy+3+phase);bend=(a[0]+s*2,sy+2)
   # silhouette first, broad shoulder connection plus restrained sage undersurface.
   layer=Image.new('RGBA',(32,32)); D=ImageDraw.Draw(layer)
   D.line([a,bend,tip],fill=ink,width=4 if not far else 3); D.line([a,bend,tip],fill=shade,width=2 if not far else 1)
   if not far:
    D.line([(a[0],a[1]-1),(bend[0],bend[1]-1),tip],fill=body,width=1)
    D.point(tip,fill=shine)
   if far or back: # body occludes the shoulder on receding/back-facing arms
    layer.alpha_composite(ghost);ghost=layer
   else:ghost.alpha_composite(layer)
  out.paste(ghost,box[:2]); changed.append(sum(a!=b for a,b in zip(base.getdata(),ghost.getdata())))
assert all(changed) and out.size==im.size
out.save(dst,optimize=True); print('96 living frames changed; pixels:',sum(changed))
