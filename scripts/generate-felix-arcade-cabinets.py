"""Generate original 8-heading Wildbound cabinet sprites from an integer voxel model.
No external artwork. 1 art pixel = 1 world pixel; source facing S, pivot at floor center."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,math
ROOT=Path(__file__).resolve().parents[1]
W,H=58,71
PX,PY=29,62
DEPTH=.57
FONT={
'A':('010','101','111','101','101'),'B':('110','101','110','101','110'),
'C':('111','100','100','100','111'),'D':('110','101','101','101','110'),
'E':('111','100','110','100','111'),'F':('111','100','110','100','100'),
'G':('111','100','101','101','111'),'H':('101','101','111','101','101'),
'I':('111','010','010','010','111'),'J':('001','001','001','101','111'),
'K':('101','101','110','101','101'),'L':('100','100','100','100','111'),
'M':('101','111','111','101','101'),'N':('101','111','111','111','101'),
'O':('111','101','101','101','111'),'P':('110','101','110','100','100'),
'Q':('111','101','101','111','001'),'R':('110','101','110','101','101'),
'S':('111','100','111','001','111'),'T':('111','010','010','010','010'),
'U':('101','101','101','101','111'),'V':('101','101','101','101','010'),
'W':('101','101','111','111','101'),'X':('101','101','010','101','101'),
'Y':('101','101','010','010','010'),'Z':('111','001','010','100','111')}
THEMES={
'night':('#5b3058','#ef794c','#ffd391','#7a4c8e','HUNTR'),
'star':('#294766','#43d7de','#fff4b2','#477b92','STAR'),
'circuit':('#543c64','#e76cba','#ffe6e7','#916f9c','ROBOT'),
'moss':('#3d504c','#98e899','#f5d47f','#59887a','FOREST'),
'race':('#59444b','#f37c76','#ffe1a0','#ac6553','RALLY'),
'treasure':('#605537','#d69f47','#ffdf8a','#92834d','GOLD'),
'ice':('#38435c','#87a9ee','#f6f6d7','#606f91','ICE'),
'burrow':('#5a3c31','#e89d59','#ffe5a3','#a4714b','BURROW'),
'bubble':('#4b355f','#b395f6','#d8f6fe','#7766a4','BUBBLE'),
'frog':('#2d5244','#8cdb7f','#e8f7a7','#518b79','FROG'),
'duel':('#583741','#ee737e','#ffe0b5','#a55f57','DUEL'),
'claw':('#34475d','#79ccd9','#f7d398','#64859d','CLAW')}
# Each bespoke cabinet carries its own original five-pixel-high attract icon.
ICON={
'BURROW':('0011100','0111110','0101010','1111111','0110110'),
'BUBBLE':('0011100','0100010','1000101','1000001','0111110'),
'FROG':  ('0100010','1110111','1111111','0111110','1100011'),
'DUEL':  ('1000001','0100010','0010100','0001000','0111110'),
}
def icon_at(word,x,z):
    row=37-z
    return word in ICON and 0<=row<5 and -3<=x<=3 and ICON[word][row][x+3]=='1'
def glass_panel(horizontal,z):
    # Cabinet glass and visible prizes drawn into each projected face, so the
    # machine still reads as a prize claw from a rear three-quarter angle.
    if z in (23,43): return rgb('#a4c3bf')
    if abs(horizontal)>=8:return rgb('#6595a0')
    if z>=41:return rgb('#406573')
    if z==39:return rgb('#91aca9')
    if horizontal==0 and 34<=z<=39:return rgb('#e7e8d5')
    if z in (33,34) and abs(horizontal)<=2:return rgb('#cad2c5')
    if z in (30,31,32) and abs(horizontal)==3:return rgb('#b9d8d7')
    if z==29 and abs(horizontal)==2:return rgb('#d7e6ce')
    if 25<=z<=27:
        return rgb('#eea2b4' if horizontal<-2 else '#9cdda2' if horizontal<3 else '#f6c470')
    if horizontal==-6 and 34<=z<=38:return rgb('#a3bec7')
    return rgb('#2c4a5c' if z%4 else '#34566a')
def rgb(s):return tuple(int(s[i:i+2],16) for i in [1,3,5])
def shade(c,v):return tuple(max(0,min(255,round(x*v))) for x in c)
def mix(c,d,t):return tuple(round(x+(y-x)*t) for x,y in zip(c,d))
def title(x,z,label):
    start=-(len(label)*4-1)//2; u=x-start; v=48-z
    return v>=0 and v<5 and u>=0 and u//4<len(label) and u%4<3 and FONT[label[u//4]][v][u%4]=='1'
def voxels():
    v={}
    for z in range(0,53):
        # CRT cabinet cross section: tall tapered shoulders; sloped monitor;
        # protruding controls; plinth base. Integer two-sided symmetry.
        if z<3: lo,hi,w=-10,9,14
        elif z<18:lo,hi,w=-9,8,13
        elif z<22:lo,hi,w=-9,10,13
        elif z<25:lo,hi,w=-9,12,14
        elif z<28:lo,hi,w=-9,9,13
        elif z<42:lo,hi,w=-9,8-(z-28)//5,13
        elif z<45:lo,hi,w=-10,8,13
        elif z<51:lo,hi,w=-10,9,14
        else:lo,hi,w=-9,8,13
        for x in range(-w,w+1):
            for y in range(lo,hi+1):
                v[x,y,z]='body'
    # Controls on the three-dimensional deck; their own colors read from all angles.
    for z in range(25,28):v[-6,11,z]='stick'
    for x in range(-7,-4):
        for y in range(10,13): v[x,y,28]='ball'
    v[-6,11,29]='ball'
    for x in (3,7,11):
        for y in (9,11):
            v[x,y,25]='button' if x<11 else 'button2'
    return v
V=voxels()
N=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1)]
normalverts={
(1,0,0):((.5,-.5,-.5),(.5,.5,-.5),(.5,.5,.5),(.5,-.5,.5)),
(-1,0,0):((-.5,-.5,-.5),(-.5,.5,-.5),(-.5,.5,.5),(-.5,-.5,.5)),
(0,1,0):((-.5,.5,-.5),(.5,.5,-.5),(.5,.5,.5),(-.5,.5,.5)),
(0,-1,0):((-.5,-.5,-.5),(.5,-.5,-.5),(.5,-.5,.5),(-.5,-.5,.5)),
(0,0,1):((-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5))}
EXPOSED=[(x,y,z,n,kind) for (x,y,z),kind in V.items() for n in N if (x+n[0],y+n[1],z+n[2]) not in V]
def color(x,y,z,n,k,themed):
    shell,accent,light,mid,word=themed
    shell,accent,light,mid=map(rgb,(shell,accent,light,mid))
    dark=rgb('#21202b'); bezel=rgb('#172530')
    if k=='stick':return rgb('#c8b7c4')
    if k=='ball':return rgb('#ff9b9c') if n[2] else rgb('#b74861')
    if k.startswith('button'):return light if k=='button2' else shade(accent,1.14)
    # Newly distinct glass cabinet forms. The outer frame carries exactly
    # the same native volume and collision dimensions as the inherited body.
    if word=='CLAW' and not n[2]:
        h=x if n[1] else y
        if 23<=z<=43 and abs(h)<=9:
            return glass_panel(h,z)
    if n[1]==1:
        if z<3:return shade(dark,.72)
        if z<=18:
            # A recessed coin-door lower plate; inset kickplate and a pair of brass slots.
            if abs(x)<=8 and 5<=z<=16:
                if abs(x)==8 or z in (5,16):return rgb('#72727c') if z==16 else dark
                if x in (-4,-2,2,4) and 11<=z<=14:return light if z>11 else rgb('#755c43')
                if x in (-4,-3,3,4) and z==7:return rgb('#524858')
                return rgb('#34343c')
            if z==3 or abs(x)==12:return mid
            return shade(shell,.84)
        if z<28:
            if z in (21,24,26):return accent if z==24 else shade(mid,.92)
            return dark if abs(x)<11 else shell
        if z<=41:
            if abs(x)>=12:return accent if z in (29,30,40,41) else shell
            if abs(x)>=10 or z in (28,29,41) or (abs(x)>=8 and z in (30,40)):
                return rgb('#6c6876') if z==41 else dark
            # Tiny original attract panel. Blue-black screen with stars, mini slash/moon/sprites.
            if z in (30,40):return shade(mid,.72)
            if 32<=z<=38:
                if icon_at(word,x,z):return light if (x+z)%3 else accent
                if word=='HUNTR':
                    if (x+4)**2+(z-36)**2<=12 and not ((x+2)**2+(z-37)**2<=8):return rgb('#f9dc96')
                    if abs(x-4)<=1 and z in (33,34,35):return accent
                    if abs(x-5)<=3 and z==33:return rgb('#b67977')
                elif word=='STAR':
                    if (z==35 and abs(x)<=3) or (x==0 and 32<=z<=38):return light
                    if (x+z)%11==0:return accent
                elif word=='RALLY':
                    if z==32 or abs(x)<=(z-32)//2:return rgb('#918aab')
                    if z>=34 and abs(x-3)<=2:return accent
                elif word=='ROBOT':
                    if abs(x)<=4 and 33<=z<=37:return accent if not (z==36 and abs(x)==2) else light
                elif word=='FOREST':
                    if abs(x)<=(38-z)//2:return accent
                    if x in (-6,5) and z<35:return light
                elif word=='GOLD':
                    if 33<=z<=36 and abs(x)<=5:return accent if z<36 else light
                elif word=='ICE':
                    if abs(x)==abs(z-35) or x==0 or z==35:return light
            return mix(bezel,accent,.085 if z%2 else .135)
        if z>=51:return mid
        if 43<=z<=50:
            if z in (43,50) or abs(x)>=13:return dark if z==43 else accent
            return shade(shell,.52)
        return dark
    if n[1]==-1:
        if z<3:return dark
        if abs(x)>=12 or z==50:return mid
        if 29<=z<=39 and abs(x)<=8:
            return rgb('#262733') if z%3 else shade(mid,.78)
        if 6<=z<=16 and abs(x)<7:
            if abs(x)==6 or z in (6,16):return shade(mid,.87)
            if x==4 and z in (10,11):return light
            return shade(shell,.75)
        return shade(shell,.79)
    if n[2]:
        return accent if z in (18,24,50) else mid if z>=44 else shade(shell,.9)
    # Broad, deliberate color clusters on side planes.
    if z<3:return dark
    if y<=-8 or z>=50:return mid
    if z in (24,25,43,44) and y>=-5:return accent
    if z in (8,9) and -6<=y<=5:return shade(mid,.9)
    if 7<=z<=42 and -6<=y<=5:
        if word=='HUNTR':
            # diagonal slash and crescent, integrated into cabinet livery
            if abs(y-(z-22)*.34)<1.35:return accent
            if (y+1)**2+(z-34)**2<17 and not (y-1)**2+(z-35)**2<11:return light
        elif word=='STAR':
            if abs(y)<1 and 26<=z<=40 or z in (32,33) and abs(y)<6:return accent
            if abs(y+4)+abs(z-29)==2:return light
        elif word=='RALLY':
            if abs(y-(z-20)*.36)<1 or abs(y-(z-23)*.36)<1:return accent
        elif word=='ROBOT':
            if z in (18,19,31,32) or y in (-4,-3) and 19<=z<=31:return accent
            if abs(y-3)<2 and 29<=z<=32:return light
        elif word=='FOREST':
            if abs(y)<(z-12)*.27 and z<26 or abs(y)<(z-21)*.30 and 22<=z<=36:return accent
        elif word=='GOLD':
            if abs(y)+abs(z-29)/1.8<5:return light if abs(y)+abs(z-29)/1.8<2 else accent
        elif word=='ICE':
            if abs(y*1.6)==abs(z-30) or y==0 or z==30:return accent
        elif word=='BURROW':
            # Terraced burrow tunnels and a little sunburst pick.
            if z in (18,19,28,29,39) or (y in (-4,-3) and 20<=z<=29) or (y in (2,3) and 29<=z<=39):return accent
            if abs(y-1)+abs(z-15)<=3:return light
        elif word=='BUBBLE':
            if any(5<=(y-a)**2+(z-b)**2<=12 for a,b in [(-3,16),(2,26),(-2,36)]):return accent
            if (y+3)**2+(z-37)**2<=3:return light
        elif word=='FROG':
            if abs(y)<=4 and abs(z-29)<=4 or abs(y-3)==1 and z in (33,34,35):return accent
            if (y-3)**2+(z-34)**2<=2 or (y+3)**2+(z-34)**2<=2:return light
            if z in (15,16,20) and abs(y)<=5:return mid
        elif word=='DUEL':
            if abs(y-(z-27)*.39)<1.1 or abs(y+(z-27)*.39)<1.1:return accent if z<28 else light
            if z in (16,17) and abs(y)<5:return mid
    return shell
def sprite(theme,d):
    im=Image.new('RGBA',(W,H)); dr=ImageDraw.Draw(im)
    th=d*math.pi/4;co,si=math.cos(th),math.sin(th)
    f=[]
    for x,y,z,n,k in EXPOSED:
        # Camera looks from +Y and above. Project visible integer surfaces;
        # sort from rear/lower to front/upper so face detail remains solid.
        nx,ny,nz=n
        weight=nx*si+ny*co+nz*.6
        if weight<=1e-6:continue
        dep=(x+nx*.5)*si+(y+ny*.5)*co+(z+nz*.5)*DEPTH
        f.append((dep,x,y,z,n,k))
    f.sort(key=lambda a:a[0])
    for dep,x,y,z,n,k in f:
        poly=[]
        for dx,dy,dz in normalverts[n]:
            qx,qy,qz=x+dx,y+dy,z+dz
            poly.append((round(PX+qx*co-qy*si),round(PY+(qx*si+qy*co)*DEPTH-qz)))
        col=color(x,y,z,n,k,THEMES[theme]); factor=1.10 if n[2] else 1 if n[1]==1 else .88 if n[0]==1 else .80 if n[0]==-1 else .65
        dr.polygon(poly,fill=shade(col,factor)+(255,))
    # Marquee characters are deliberately placed on the projected top facade
    # rather than overdrawn voxel faces, preserving crisp labels at S and
    # readable banded shapes at the two quarter-turns.
    label={'HUNTR':'HUNT','STAR':'STAR','ROBOT':'STACK','FOREST':'SIEGE','RALLY':'RACE','GOLD':'GOLD','ICE':'ICE','BURROW':'DIG','BUBBLE':'POP','FROG':'HOP','DUEL':'DUEL','CLAW':'PRIZE'}[THEMES[theme][4]]
    if co>.5:
        # Screen glass reflections and chamfered bezel: one broad sweep,
        # never noise or antialiased lines.
        light=rgb(THEMES[theme][2]);accent=rgb(THEMES[theme][1])
        def point(x,y,z,col):
            u=round(PX+x*co-y*si);v=round(PY+(x*si+y*co)*DEPTH-z)
            dr.point((u,v),fill=col+(255,))
        for row in range(5):
            for i,ch in enumerate(label):
                for j,bit in enumerate(FONT[ch][row]):
                    if bit=='1':point(-(len(label)*4-1)//2+i*4+j,9.6,48-row,light)
        for pos in [(-7,5.8,39),(-6,5.8,39),(-7,6,38)]:point(*pos,shade(accent,.72))
        # Coin bezel lip highlight, joystick highlight, action button tops.
        for i in (-4,-3,3,4):point(i,8.6,14,light)
        point(-6,11,29,rgb('#ffd1b3'))
        point(3,11,26,accent);point(7,11,26,light);point(11,11,26,rgb('#ef9b9b'))
    # A single dark outline only around outer silhouette, with no isolated noise.
    a=im.getchannel('A')
    silhouette=Image.new('RGBA',(W,H))
    sd=ImageDraw.Draw(silhouette)
    coords=[(x,y) for y in range(H) for x in range(W) if a.getpixel((x,y))]
    for x,y in coords:
        for dx,dy in [(-1,0),(1,0),(0,-1),(0,1)]:
            if 0<=x+dx<W and 0<=y+dy<H:sd.point((x+dx,y+dy),fill=(24,22,33,255))
    silhouette.alpha_composite(im)
    return silhouette
def encode(im):
    palette=[];indices={}
    rows=[]
    for y in range(H):
        row=[];x=0
        while x<W:
            col=im.getpixel((x,y))
            if not col[3]: x+=1;continue
            n=1
            while x+n<W and im.getpixel((x+n,y))==col:n+=1
            if col not in indices:indices[col]=len(palette);palette.append('#%02x%02x%02x'%col[:3])
            row += [x,n,indices[col]];x+=n
        rows.append(row)
    return [palette,rows]
def main():
    data={}
    sheet=Image.new('RGBA',(8*W,len(THEMES)*H),(33,32,49,255))
    for j,name in enumerate(THEMES):
        data[name]=[]
        for d in range(8):
            im=sprite(name,d);data[name].append(encode(im));sheet.alpha_composite(im,(d*W,j*H))
    out=ROOT/'src/felix-arcade-cabinet-pixels.mjs'
    out.write_text('// Generated by scripts/generate-felix-arcade-cabinets.py; original art.\nexport const CABINET_SPRITE_SIZE=Object.freeze({w:%d,h:%d,x:%d,y:%d});\nexport const CABINET_SPRITE_ROWS='% (W,H,PX,PY)+json.dumps(data,separators=(',',':'))+';\n')
    sheet.resize((sheet.width*2,sheet.height*2),Image.Resampling.NEAREST).save(ROOT/'cabinet-contact.png')
    print(out.stat().st_size)
if __name__=='__main__':main()
