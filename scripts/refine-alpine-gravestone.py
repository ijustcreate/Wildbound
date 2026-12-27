"""Remove the native Alpine gravestone's misleading bright foot rim only."""
from PIL import Image
from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:3]);im=Image.open(src).convert('RGBA');out=im.copy();box=(32,16,48,32)
base=im.crop(box);stone=base.copy();ink=(48,44,64,255);dark=(57,69,64,255);face=(76,83,80,255)
for y in (13,14):
 for x in range(3,13):
  c=base.getpixel((x,y))
  if c[3] and c!=ink:stone.putpixel((x,y),dark if y==14 or x>=11 else face)
out.paste(stone,box[:2]);assert out.tobytes()!=im.tobytes();out.save(dst,optimize=True)
