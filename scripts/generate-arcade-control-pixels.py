"""Native 1-pixel arcade hardware art. Frames share one fixed socket attachment."""
from pathlib import Path
from PIL import Image,ImageDraw
from math import sqrt
OUT=Path(__file__).resolve().parents[1]/'assets/felix-arcade'
pal={
 'red':('#3f293d','#783947','#b65469','#d87980','#eea59a','#ffe6c5'),
 'blue':('#203344','#2c586e','#488b9c','#75b2bf','#aad7da','#e8f6db'),
 'green':('#163f40','#24605c','#3a8c78','#69b89d','#9bdbc1','#f7edcf'),
 'gold':('#4d3926','#856330','#b08b44','#daba65','#f3db92','#fff2c9')}
def oval(draw,cx,cy,rx,ry,color):
 for dy in range(-ry,ry+1):
  n=int(rx*sqrt(max(0,1-(dy/(ry+.4))**2)))
  draw.line((cx-n,cy+dy,cx+n,cy+dy),fill=color)
def cap(draw,x,y,r,col):
 dark,edge,base,mid,lit,glint=pal[col]
 oval(draw,x,y+2,r,r,dark);oval(draw,x,y,r,r,edge);oval(draw,x-1,y-1,r-1,r-1,base)
 # Broad crescent pigment cluster with stepped upper-left material highlights.
 draw.polygon([(x-r+3,y-r+4),(x-r+6,y-r+2),(x+2,y-r+1),(x+5,y-r+3),(x+3,y-3),(x,y+1),(x-r+3,y+1),(x-r+2,y-2)],fill=mid)
 draw.polygon([(x-r+4,y-r+4),(x-r+7,y-r+4),(x-r+5,y-r+7),(x+1,y-r+7),(x+1,y-r+5),(x-2,y-r+3),(x-5,y-r+2),(x-r+6,y-r+1)],fill=lit)
 draw.rectangle((x-r+5,y-r+4,x-r+7,y-r+5),fill=glint)
 draw.point((x-r+4,y-r+3),fill=glint)
 # Bottom-right shade and thin reflected plane are not radial stripes.
 draw.polygon([(x+r-2,y-2),(x+r-2,y+4),(x+r-5,y+r-2),(x+1,y+r-1),(x-3,y+r-2),(x+2,y+r-4),(x+r-4,y+3)],fill=edge)
def stick(dx,dy,col):
 im=Image.new('RGBA',(48,46));d=ImageDraw.Draw(im)
 # Eight transparent rows above the original 38px panel keep a forward
 # knob fully visible; the mounting socket stays at original panel (24,26).
 x,y=24,34; bx=x+dx*3;by=20+dy*(5 if dy<0 else 3)
 # opaque mounting plate and steel socket, fixed projected center
 oval(d,x+1,y+2,12,6,'#10232a');oval(d,x,y,12,7,'#26383e')
 oval(d,x,y-1,11,6,'#667976');oval(d,x,y,9,5,'#3e5051')
 oval(d,x,y,6,3,'#101c25')
 d.line((x-8,y-3,x+2,y-5),fill='#a3b3aa',width=1)
 # Steel cylinder uses exact pivot at the center of the bore, not rotating a DOM rect.
 d.line((x,y,bx,by+2),fill='#16242c',width=5)
 d.line((x,y,bx,by+2),fill='#627c7c',width=3)
 d.line((x-1,y-1,bx-1,by+2),fill='#c3caca',width=1)
 # Socket's near inner rim overdraws the shaft tip; the rest is visibly recessed.
 d.line((x-4,y+2,x+4,y+2),fill='#1c2c32',width=1)
 d.line((x-4,y+3,x+4,y+3),fill='#506665',width=1)
 d.point((x-6,y+1),fill='#85988e');d.point((x+6,y+1),fill='#344a4d')
 cap(d,bx,by,7,col)
 return im
for color in ['red','blue']:
 atlas=Image.new('RGBA',(48*5,46*5))
 for y in range(5):
  for x in range(5):atlas.paste(stick(x-2,y-2,color),(48*x,46*y))
 atlas.save(OUT/f'control-stick-{color}.png')
glyph={
 'A':['010','101','111','101','101'],'B':['110','101','110','101','110'],'X':['101','101','010','101','101'],'Y':['101','101','010','010','010'],
 'L':['100','100','100','100','111'],'P':['110','101','110','100','100'],'M':['101','111','111','101','101'],'H':['101','101','111','101','101'],'K':['101','101','110','101','101'],
 'R':['110','101','110','101','101'],'T':['111','010','010','010','010'],'S':['011','100','010','001','110']}
def label(draw,txt,cy,scale):
 width=(len(txt)*4-1)*scale;x=(32-width)//2
 for idx,ch in enumerate(txt):
  for j,row in enumerate(glyph[ch]):
   for i,v in enumerate(row):
    if v=='1':
     a=x+(idx*4+i)*scale;b=cy+j*scale
     draw.rectangle((a+1,b+1,a+scale,b+scale),fill='#243437')
     draw.rectangle((a,b,a+scale-1,b+scale-1),fill='#fff2d4')
def button(name,col,lines):
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
 oval(d,16,17,15,14,'#10242c');cap(d,15,14,13,col)
 if len(lines)==1 and lines[0]:label(d,lines[0],10,2)
 elif len(lines)==2:label(d,lines[0],8,1);label(d,lines[1],15,1)
 im.save(OUT/f'control-cap-{name}.png')
for name,col in [('a','green'),('b','red'),('x','gold'),('y','gold')]:button(name,col,[name.upper()])
for name,col,lines in [('lp','red',['X','LP']),('mp','red',['Y','MP']),('hp','red',['RB','HP']),('lk','blue',['A','LK']),('mk','blue',['B','MK']),('hk','blue',['RT','HK']),('sp','gold',['LB','SP'])]:button(name,col,lines)
for col in pal:button(col,col,[''])
