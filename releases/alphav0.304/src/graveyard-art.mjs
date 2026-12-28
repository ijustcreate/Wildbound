import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {drawBriar} from './cemetery-briar.mjs';
import {vaultColors,vaultIndex} from './cemetery-vaults.mjs';
import {drawCemeteryTree} from './regions/cemetery/cemetery-tree-art.mjs';
import {drawHoneyCat} from './honey-cat.mjs';
import {boundlessTerrainAt} from './boundless-world.mjs';
import {applyTreeFall,treeFractureProfile,clipTreeFracture,paintTreeFracture} from './tree-fall.mjs';
import {graveyardHash} from './graveyard-world.mjs';
import {nearestPickablePumpkin} from './pumpkins.mjs';
import {drawPumpkinCrop} from './pumpkin-art.mjs';
import {forestNoise} from './forest-landscape.mjs';
import {wildCemeteryClearingAt,wildCemeteryGraves,nearCemeteryWalk,wildCemeteryPathDistance} from './wild-cemetery-site.mjs';

// All scenery, textures and creatures are native integer Canvas pixels.
const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const line=(c,x1,y1,x2,y2,color,width=2)=> {
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2));
  for(let n=0;n<=steps;n++)pixel(c,x1+(x2-x1)*n/steps,y1+(y2-y1)*n/steps,width,width,color);
};
const visibleRect=(r,b)=>r.x+r.w>=b.sx*32 && r.x<=b.ex*32 && r.y+r.h>=b.sy*32 && r.y<=b.ey*32;
const palettes={grass:['#202c2a','#26332d','#2d3a31','#344232'],mud:['#282c29','#30332e','#39382f','#444033'],
  path:['#3e4848','#46504e','#4c5752','#556056']};
const wildSoil=['#2c382d','#333f30','#394630','#404d35','#47543a','#505c41','#596448'];
function wildSoilTone(x,y){
  const broad=forestNoise(x/110,y/100,91),detail=forestNoise(x/29,y/24,416);
  const grain=graveyardHash(51,x,y);
  return wildSoil[Math.min(wildSoil.length-1,Math.floor((broad*.67+detail*.24+grain*.09)*wildSoil.length))];
}
function drawWildSoil(c,x,y,origin){
  const wx=x+origin.x,wy=y+origin.y;
  const pathZone=nearCemeteryWalk(wx+16,wy+16);
  for(let row=0;row<32;row+=4){
    let start=0,color=wildSoilTone(wx+2,wy+row+2);
    for(let column=4;column<=32;column+=4){
      const next=column<32?wildSoilTone(wx+column+2,wy+row+2):null;
      if(color===next)continue;
      pixel(c,x+start,y+row,column-start,4,color);
      color=next;
      start=column;
    }
  }
  if(pathZone){
    for(let row=4;row<32;row+=8)for(let column=4;column<32;column+=8){
      const distance=wildCemeteryPathDistance(wx+column,wy+row);
      const fleck=graveyardHash(816,wx+column,wy+row);
      if(distance>27+fleck*11)continue;
      const left=x+column-4,top=y+row-4;
      pixel(c,left,top,8,8,distance<24?'#44483d':'#50543e');
      if(distance>22+fleck*6||fleck<.06)continue;
      const start=(wx+column+((wy+row)&8))%16===4;
      const tone=graveyardHash(816,wx+column-(start?0:8),wy+row);
      pixel(c,left,top,8,7,tone>.72?'#767565':tone>.3?'#686b5d':'#5c6255');
      pixel(c,left+(start?1:0),top,7,1,'#898976');
      if(start)pixel(c,left,top,1,7,'#4b5147');
      if(fleck>.73)pixel(c,left+2,top+4,4,2,'#545e47');
    }
  }
  const tx=wx/32,ty=wy/32;
  for(let n=0;n<9;n++){
    const px=x+Math.floor(graveyardHash(437,tx*17+n,ty*23)*29);
    const py=y+Math.floor(graveyardHash(437,ty*13+n,tx)*30);
    pixel(c,px,py,2+n%3,1,n===0?'#82785e':n%3?'#58664a':'#33483b');
  }
  // Bake clusters into the streamed soil. Keep each tuft inside its tile.
  const lush=forestNoise(wx/84,wy/75,927);
  for(let i=0;i<2+Math.floor(lush*5);i++){
    const u=graveyardHash(942+i,wx,wy),v=graveyardHash(211+i,wy,wx);
    const px=4+Math.floor(u*24),py=9+Math.floor(v*21);
    if(pathZone&&wildCemeteryPathDistance(wx+px,wy+py)<39)continue;
    const tall=graveyardHash(54+i,wx,wy)<lush*.63,h=tall?8:4;
    const blade=v>.52?'#78804f':'#587247';
    pixel(c,x+px-4,y+py-1,8,2,'#304334');
    pixel(c,x+px-2,y+py-h+2,4,h-2,'#405839');
    pixel(c,x+px-3,y+py-h+1,2,h-2,blade);
    pixel(c,x+px,y+py-h,1,h-1,v>.52?'#95955d':'#809358');
    pixel(c,x+px+2,y+py-h+2,2,h-2,blade);
  }
}
function drawWildMound(c,plot,seed){
 const {x,y,w,h}=plot;
 const rand=n=>graveyardHash(seed+n,plot.stoneX,plot.stoneY);
 // Raised turf lip, exposed earth and the darker near face of the mound.
 for(let row=0;row<h;row+=3){
  const t=(row+1.5)/h,span=Math.round((w/2-2)*Math.pow(Math.sin(Math.PI*t),.32));
  const left=x+w/2-span+Math.floor(rand(row)*3)-1,width=span*2;
  pixel(c,left,y+row,width,Math.min(3,h-row),t>.8?'#28382c':'#536239');
  if(width<13||t>.94)continue;
  pixel(c,left+2,y+row,width-5,3,'#43392e');
  pixel(c,left+3,y+row,width-10,3,t>.78?'#584134':t<.23?'#80634a':'#705339');
  if(t<.76)pixel(c,left+4,y+row,Math.floor(width*.24),3,'#88694a');
  if(rand(row+100)>.56)pixel(c,left+1,y+row,5,2,'#849055');
 }
 for(let i=0;i<13;i++){
  const px=x+Math.floor(w*(.28+rand(200+i)*.4)),py=y+Math.floor(h*(.16+rand(300+i)*.62));
  pixel(c,px,py,3+i%4,3,'#503c30');
  pixel(c,px,py-1,2+i%3,2,i%3?'#997452':'#aba17b');
 }
 if(plot.broken){
  pixel(c,x+13,y+29,18,11,'#252b26');pixel(c,x+10,y+37,25,5,'#34362e');
  for(let n=0;n<6;n++)pixel(c,x+7+n*5,y+18+(n%3)*6,4,3,n%2?'#67705a':'#7b7d64');
 }
}
function drawPlot(c,plot,seed) {
  const {x,y,w,h}=plot;
  pixel(c,x-2,y-1,w+4,h+3,'#293730');pixel(c,x,y,w,h,'#716e5c');
  pixel(c,x+3,y+3,w-6,h-6,'#44403a');pixel(c,x+6,y+5,w-12,h-10,'#51493e');
  for(let n=0;n<18;n++) {
    const px=x+5+Math.floor(graveyardHash(seed,n+x,y)*34),py=y+5+Math.floor(graveyardHash(seed,n+y,x)*56);
    pixel(c,px,py,2+n%3,1,n%3?'#625747':'#343630');
  }
  for(let n=0;n<h;n+=12) {
    pixel(c,x,y+n,3,8,'#96917b');pixel(c,x+w-3,y+n+3,3,7,'#858573');
    if(n%24===0){pixel(c,x-2,y+n+5,5,3,'#405b43');pixel(c,x+w-3,y+n,5,2,'#657650');}
  }
  pixel(c,x+3,y+h-3,w-6,3,'#a4a08a');pixel(c,x+7,y+h-2,12,1,'#c0b59a');
  if(plot.broken) {
    pixel(c,x+11,y+30,24,12,'#2b2928');pixel(c,x+8,y+38,29,6,'#3a322d');
    for(let n=0;n<7;n++)pixel(c,x+7+n*4,y+1+(n%3)*3,5,4,n%2?'#919889':'#616e66');
  } else if(plot.variant===2) {
    // Sunken coffin outline remains physically joined to its headstone.
    pixel(c,x+11,y+8,22,44,'#5e584c');pixel(c,x+14,y+11,16,38,'#686153');
    pixel(c,x+20,y+15,3,22,'#a2977c');pixel(c,x+15,y+22,13,3,'#a2977c');
  } else {
    for(let n=0;n<4;n++)pixel(c,x+9+n*7,y+20+(n%2)*15,3,4,n%2?'#586850':'#707552');
  }
}

/** bounds are exclusive tile indices, tile32; no document/Image dependency. */
export function drawGraveyardGround(c,g,bounds,plotScale=1,wildOrigin=null) {
  if(!g?.graveyard||g.generatedEnvironment!=='graveyard'||!bounds)return false;
  const endless=g.mapMode==='boundless';
  const b={sx:endless?Math.floor(bounds.sx):Math.max(0,Math.floor(bounds.sx)),sy:endless?Math.floor(bounds.sy):Math.max(0,Math.floor(bounds.sy)),
    ex:endless?Math.ceil(bounds.ex):Math.min(50,Math.ceil(bounds.ex)),ey:endless?Math.ceil(bounds.ey):Math.min(50,Math.ceil(bounds.ey))};
  if(!Object.values(b).every(Number.isFinite)||b.ex<=b.sx||b.ey<=b.sy)return false;
  c.save();c.beginPath();c.rect(b.sx*32,b.sy*32,(b.ex-b.sx)*32,(b.ey-b.sy)*32);c.clip();
  const seed=g.graveyard.seed;
  for(let ty=b.sy;ty<b.ey;ty++)for(let tx=b.sx;tx<b.ex;tx++) {
    const x=tx*32,y=ty*32;
    if(g.phase==='won'||g.mapMode!=='boundless'&&Number.isFinite(g.bloom)&&g.bloom<3&&Math.hypot(x+16-800,y+16-800)>g.bloom*430) {
      pixel(c,x,y,32,32,'#888a8e');continue;
    }
    // Wilds paths are painted by the world map. Its soil must not pick up the
    // repeating Classic graveyard's square mud cells and rectangular safe area.
    if(wildOrigin){drawWildSoil(c,x,y,wildOrigin);continue;}
    const kind=endless?boundlessTerrainAt(g,tx,ty):g.terrain?.[ty*50+tx] || 'grass',colors=palettes[kind] || palettes.grass;
    const tone=Math.sin(x*.011)+Math.cos(y*.008)+Math.sin((x+y)*.018);
    pixel(c,x,y,32,32,colors[Math.max(0,Math.min(3,Math.floor((tone+3)*.65)))]);
    for(let n=0;n<12;n++) {
      const r=graveyardHash(seed,tx*17+n,ty*23),px=x+Math.floor(r*28),py=y+Math.floor(graveyardHash(seed,ty*13+n,tx)*29);
      if(kind==='path') {
        // Broken flagstone seams and moss make the route feel old without
        // obscuring its broad, navigable shape.
        pixel(c,px,py,3+n%4,1,n%3?'#66736a':'#343d39');
        if(n%4===0)pixel(c,px+1,py-1,2,1,'#8a927e');
        if(n%5===0)pixel(c,px+2,py+2,3,2,'#455b3f');
      } else {
        pixel(c,px,py,3+n%3,2,n%3?colors[n%4]:'#3a483c');
        if(n%4===0){pixel(c,px+1,py-3,1,4,'#526348');pixel(c,px-1,py-1,4,1,'#354837');}
        if(n===3)pixel(c,px,py,3,1,'#8d8060');
        if(n%6===2){pixel(c,px,py-2,2,3,'#536b45');pixel(c,px+2,py-3,3,2,'#687a4c');}
      }
    }
    if(graveyardHash(seed,tx,ty)>.84) {
      pixel(c,x+12,y+23,3,2,'#887a60');pixel(c,x+13,y+22,1,1,'#b59b72');
    }
  }
  if(!wildOrigin&&g.phase!=='won'&&(g.bloom>=3||endless)){
    for(const m of g.graveyard.mausoleums||[]){
      const steps=Math.ceil(Math.abs(m.x-800)/19);
      for(let i=0;i<=steps;i++){
        const t=steps?i/steps:0,x=Math.round(800+(m.x-800)*t),y=m.y+32-Math.round(3*Math.sin(t*Math.PI));
        if(x<b.sx*32-12||x>b.ex*32+12||y<b.sy*32-10||y>b.ey*32+10)continue;
        pixel(c,x-8,y-5,17,12,'#2f3837');pixel(c,x-8,y-6,16,10,i%3?'#64716c':'#74776c');
        pixel(c,x-7,y-6,11,2,'#949883');pixel(c,x+5,y,3,3,'#485752');
      }
    }
  }
  // Plots are floor art, not tall sprites or blockers. The marker is at their head.
  for(const plot of g.graveyard.plots || []) {
    if(!visibleRect(plot,b)||g.mapMode!=='boundless'&&Number.isFinite(g.bloom)&&g.bloom<3&&Math.hypot(plot.stoneX-800,plot.stoneY-800)>g.bloom*430||g.phase==='won')continue;
    if(wildOrigin&&wildCemeteryClearingAt(wildOrigin.x+(plot.stoneX??plot.x+plot.w/2),wildOrigin.y+plot.stoneY))continue;
    const brush=plotScale===1?c:smallCemeteryBrush(c,plotScale,plot.stoneX??plot.x+plot.w/2,plot.y);
    if(wildOrigin)drawWildMound(brush,plot,seed);else drawPlot(brush,plot,seed);
  }
  if(wildOrigin)for(const grave of wildCemeteryGraves()){
    const stoneX=grave.x-wildOrigin.x,stoneY=grave.y-wildOrigin.y,
      plot={x:stoneX-22,y:stoneY+2,w:44,h:68,stoneX,stoneY,variant:grave.variant,moss:grave.moss};
    if(!visibleRect(plot,b))continue;
    const brush=plotScale===1?c:smallCemeteryBrush(c,plotScale,stoneX,plot.y);
    drawWildMound(brush,plot,seed+17);
  }
  c.restore();return true;
}

function ivy(c,x,y,height,seed) {
  for(let n=0;n<height;n+=6) {
    const side=n%12?-1:1;
    pixel(c,x+side,y-n,2,7,'#304b3c');pixel(c,x+side*3,y-n-2,5,3,'#4d6950');
    pixel(c,x+side*3,y-n-2,2,1,graveyardHash(seed,n,x)>.5?'#81936a':'#657e58');
  }
}
function candle(c,x,y,time,phase=0) {
  pixel(c,x-3,y,8,2,'#303730');pixel(c,x,y-9,3,10,'#c7bd98');pixel(c,x,y-9,1,7,'#ece1b8');
  pixel(c,x+1,y-11,1,2,'#5b4835');const flick=Math.sin(time*9+phase)>0?1:0;
  pixel(c,x,y-15-flick,3,4+flick,'#d89550');pixel(c,x+1,y-15,1,3,'#ffe9a4');
}
function stone(c,p,time) {
  const tilt=p.tilt || 0,w=30,h=34,variant=p.variant || 0;
  pixel(c,-18,0,36,5,'#25342f');pixel(c,-17,-3,34,5,'#6b756b');
  if(variant===1) {
    pixel(c,-6+tilt,-43,12,40,'#56675f');pixel(c,-18+tilt,-32,36,10,'#56675f');
    pixel(c,-3+tilt,-41,7,37,'#89978a');pixel(c,-16+tilt,-30,30,5,'#89978a');pixel(c,-1+tilt,-40,2,24,'#b2b8a0');
  } else {
    pixel(c,-w/2+tilt,-h,w,h-2,'#53645d');pixel(c,-w/2+2+tilt,-h+2,w-5,h-4,'#879489');
    const cap=variant===3?6:3;
    pixel(c,-11+tilt,-h-cap,22,cap,'#849387');pixel(c,-7+tilt,-h-cap-2,14,2,'#a7b09c');
    pixel(c,-w/2+3+tilt,-h+2,2,h-6,'#b3baa4');pixel(c,10+tilt,-h+3,3,h-6,'#6d8074');
    // Weathered engraving; deliberately unreadable small lettering, no vector text.
    pixel(c,-6+tilt,-h+8,12,2,'#485d55');pixel(c,-8+tilt,-h+13,16,1,'#617167');
    for(let n=0;n<4;n++)pixel(c,-6+n*4+tilt,-h+18,2,1,'#4e625a');
    if(variant===2){pixel(c,tilt,-31,2,8,'#c1c2a8');pixel(c,-3+tilt,-28,8,2,'#c1c2a8');}
    pixel(c,7+tilt,-h,4,3,'#53645d');pixel(c,8+tilt,-h+3,1,8,'#52645b');pixel(c,6+tilt,-h+11,3,1,'#52645b');
  }
  ivy(c,-11,-2,Math.floor(12+(p.moss || 0)*20),p.x);
  for(let n=0;n<4;n++)pixel(c,-13+n*8,-3-(n%2)*2,6,2,n%2?'#72855f':'#435e46');
  if(p.hp<p.maxHp){line(c,2,-28,-3,-13,'#35433c',1);line(c,-3,-13,4,-5,'#35433c',1);}
  if(p.hp<p.maxHp && time-(p.hitAt || 0)<3) {
    pixel(c,-16,9,32,4,'#23342d');pixel(c,-15,10,30*Math.max(0,p.hp/p.maxHp),2,'#abb58c');
  }
}
function stoneRubble(c,p){
  pixel(c,-17,-1,34,5,'#2c3832');
  for(const [x,y,w,h] of [[-14,-7,11,6],[-4,-10,12,9],[8,-5,8,5],[-19,-2,5,3],[14,1,5,3]]){
    pixel(c,x,y,w,h,'#596960');
    pixel(c,x+1,y+1,w-2,Math.max(1,h-3),'#859185');
    pixel(c,x+1,y,w-3,2,'#a8ad94');
  }
  pixel(c,-4+(p.variant||0)*2,-6,2,2,'#4d6056');
  pixel(c,-10,2,3,1,'#6f875f');
}

function smallCemeteryBrush(c,scale,anchorX=0,anchorY=0){
  const fitX=x=>Math.round(anchorX+(x-anchorX)*scale);
  const fitY=y=>Math.round(anchorY+(y-anchorY)*scale);
  return {
    set fillStyle(color){c.fillStyle=color;},
    fillRect(x,y,w,h){
      if(w<=0||h<=0)return;
      const left=fitX(x),top=fitY(y);
      c.fillRect(left,top,Math.max(1,fitX(x+w)-left),Math.max(1,fitY(y+h)-top));
    },
  };
}
function fence(c,p) {
  // Native thick wrought iron: dark charcoal cores, restrained gray edge,
  // broad posts and paired rails. The root plane remains 32-unit segment.
  const vertical=p.orientation==='vertical',damage=Number.isFinite(p.hp)&&p.hp<p.maxHp,crack=damage?Math.max(1,Math.floor((1-p.hp/p.maxHp)*3)):0;
  if(vertical){
    for(const y of [-16,0,16]){pixel(c,-4,y-42,8,44,'#172324');pixel(c,-2,y-40,3,40,'#596462');pixel(c,-4,y-46,8,5,'#293335');pixel(c,-1,y-48,3,3,'#717a77');}
    pixel(c,-4,-36,8,34,'#202a2b');pixel(c,-4,-19,8,34,'#293333');pixel(c,-3,-36,2,34,'#59645e');
    if(crack)pixel(c,-1,-20+crack*5,5,2,'#a16c4b');
  }else{
    for(const yy of [-35,-17]){pixel(c,-16,yy,32,5,'#20292b');pixel(c,-16,yy,32,1,'#616968');}
    for(let x=-16;x<=16;x+=8){pixel(c,x-1,-43,5,43,'#182223');pixel(c,x,-42,2,40,'#485453');pixel(c,x-1,-47,5,4,'#283333');pixel(c,x+1,-49,2,3,'#6f7874');}
    if(crack){pixel(c,6,-29,2,crack*4,'#a16c4b');pixel(c,7,-28,4,2,'#6f5545');}
  }
  if(Math.round(p.x+p.y)%3===0)ivy(c,-10,0,23,p.x);
}
function gate(c,time,p) {
  if(p.small){
    const vertical=p.orientation==='vertical';
    for(const side of [-1,1]){
      const x=vertical?0:side*36,y=vertical?side*36:0;
      pixel(c,x-5,y-30,10,32,'#53625a');pixel(c,x-3,y-29,6,29,'#859283');
      pixel(c,x-7,y-34,14,5,'#b0b29a');pixel(c,x-1,y-27,2,24,'#c1c3a7');
      // Folded leaves sit outside the walkable aperture, not across it.
      if(vertical){pixel(c,x+4,y-22,22,5,'#263033');pixel(c,x+4,y-9,22,4,'#263033');for(let n=4;n<26;n+=6){pixel(c,x+n,y-26,4,25,'#202a2b');pixel(c,x+n,y-26,1,23,'#596462');}}
      else{pixel(c,x-3,y+5,6,22,'#202a2b');pixel(c,x-2,y+5,2,22,'#596462');}if(Number.isFinite(p.hp)&&p.hp<p.maxHp){pixel(c,x-4,y-15,7,2,'#a16c4b');}
    }
    return;
  }
  for(const side of [-1,1]) {
    const x=side*101;
    pixel(c,x-8,-54,16,57,'#53625a');pixel(c,x-6,-52,12,51,'#859283');
    pixel(c,x-11,-58,22,6,'#b0b29a');pixel(c,x-9,-59,18,2,'#d3c8a5');
    pixel(c,x-2,-48,4,22,'#576c61');ivy(c,x+4,0,28,x);
    // Leaves are folded away from the opening, along the two post footprints.
    pixel(c,x-3,8,6,47,'#202a2b');pixel(c,x-2,8,2,46,'#596462');
    for(let y=12;y<54;y+=8){pixel(c,x-4,y-24,8,4,'#596462');pixel(c,x-3,y-21,6,18,'#202a2b');}if(Number.isFinite(p.hp)&&p.hp<p.maxHp){pixel(c,x-3,-12,6,2,'#926746');pixel(c,x,-10,2,8,'#a87b54');}
    candle(c,x-1,-59,time,side);
  }
}
// Carved surrounds, a leaded wheel window and recessed steps. Keep the
// same doorway width and anchor as the original Wilds facade.
function vaultFront(c,p,w){
 const index=vaultIndex(p),[deep,glass]=vaultColors[index];
 const ink='#18272d',shade='#42534f',mid='#718176',edge='#b9baa0',lit='#e0d4a5';
 const box=(x,y,a,b,color)=>pixel(c,x,y,a,b,color);
 function disk(x,y,r,color){
  for(let j=-r;j<=r;j++){
   const span=Math.round(Math.sqrt(r*r-j*j));
   box(x-span,y+j,span*2+1,1,color);
  }
 }
 // Projecting gable with a weathered stepped coping.
 for(let j=0;j<23;j++){
  const span=4+j*2,y=-134+j*2;
  box(-span,y,span*2,2,j%5===4?shade:mid);
  box(-span-5,y,6,3,edge);box(-span-5,y,2,2,lit);
  box(span-1,y,6,3,shade);box(span,y,3,2,'#899380');
 }
 for(const side of [-1,1]){
  const x=side*38;
  // Narrow side lights set back from the face of the masonry.
  box(x-7,-61,15,36,shade);box(x-6,-62,12,35,ink);
  for(let j=0;j<5;j++)box(x-j,-67+j,1+j*2,2,ink);
  box(x-4,-60,9,29,deep);box(x-2,-63,5,5,glass);
  for(let j=0;j<3;j++){
   box(x-3,-58+j*9,7,6,glass);box(x,-58+j*9,1,7,lit);
   box(x-4,-52+j*9,9,2,ink);
  }
  box(x-8,-28,17,3,edge);box(x-7,-25,16,2,shade);
  const pier=side*(w/2-12);
  box(pier-7,-83,15,70,shade);box(pier-5,-83,10,69,mid);
  box(pier-4,-82,3,68,edge);box(pier+2,-82,2,68,'#97a38d');
  for(const y of [-87,-19,-11]){
   box(pier-10,y,21,7,shade);box(pier-10,y,21,2,edge);box(pier-8,y+2,17,3,mid);
  }
  box(pier-6,-101,13,14,shade);box(pier-4,-102,7,14,edge);
  for(let j=0;j<7;j++)box(pier-j,-113+2*j,1+j*2,2,j%2?mid:edge);
 }
 for(const [r,color] of [[20,shade],[18,edge],[16,ink],[14,deep]])disk(0,-104,r,color);
 const count=[6,8,4,5,7][index];
 for(let n=0;n<count;n++){
  const a=n*Math.PI*2/count-Math.PI/2;
  const x=Math.round(10*Math.cos(a)),y=Math.round(10*Math.sin(a));
  disk(x,y-104,4,ink);disk(x,y-104,3,glass);disk(x,y-105,1,lit);
  line(c,0,-104,x*.74,-104+y*.74,edge,1);
 }
 disk(0,-104,5,ink);disk(0,-104,3,glass);disk(-1,-105,1,'#fff3c2');
 // A pointed arch, separate blocks and a keystone above a cool stairwell.
 box(-27,-57,54,51,shade);box(-20,-58,40,52,'#0c1822');
 for(let j=0;j<11;j++){
  const span=2+j*2,y=-79+j*2;
  box(-span,y,span*2,3,'#0c1822');
  for(const s of [-1,1]){
   const x=s*span-4;
   box(x,y-4,10,6,shade);box(x,y-5,8,4,j%3?mid:edge);box(x,y-5,6,1,edge);
  }
 }
 box(-4,-85,9,10,edge);box(-2,-83,5,6,shade);box(-1,-82,3,4,glass);
 for(const x of [-27,20])for(let j=0;j<6;j++){
  box(x,-57+9*j,7,8,mid);box(x,-57+9*j,2,8,edge);
 }
 for(let j=0;j<5;j++){
  const span=9+j*2;
  box(-span,-24+j*4,span*2,2,['#1c2b34','#293c44','#384951','#52635f','#8c8a71'][j]);
 }
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const x=side*(w/2-9-i*3),length=3+Math.floor(graveyardHash(index+17,i,side)*18);
  if(side>0&&i>5)break;
  for(let j=0;j<length;j+=4){
   box(x,-98+j,3,5,'#243e37');box(x+(j%8?1:-2),-99+j,4,3,'#506a48');
   box(x+(j%8?1:-2),-99+j,2,1,'#95a061');
  }
 }
}
function mausoleum(c,p,time) {
  const w=p.width || 128,h=p.height || 120;
  pixel(c,-w/2-6,-5,w+12,9,'#243630');pixel(c,-w/2,-h+24,w,h-24,'#5d6d65');
  pixel(c,-w/2+4,-h+27,w-8,h-31,'#859287');
  for(let y=-h+32;y<-9;y+=13) {
    pixel(c,-w/2+4,y,w-8,1,'#596c60');
    for(let x=-w/2+9+(y%2)*10;x<w/2-5;x+=25)pixel(c,x,y,1,13,'#697b6b');
  }
  // Receding slate courses, ridge cap and projecting stone cornice.
  for(let row=0;row<7;row++){
    const half=w/2-16+row*4,top=-h-27+row*7;
    pixel(c,-half,top,half*2,8,'#263737');
    pixel(c,-half+2,top,half*2-4,6,row%2?'#455959':'#506362');
    for(let x=-half+6+row%2*9;x<half-4;x+=18){
      pixel(c,x,top,2,6,'#304345');pixel(c,x+2,top,1,5,'#71847a');
    }
    pixel(c,-half,top,5,7,'#98a18a');pixel(c,half-6,top,5,7,'#61726a');
  }
  pixel(c,-w/2+13,-h-32,w-26,7,'#5c736a');pixel(c,-w/2+13,-h-32,w-26,2,'#b7baa1');
  pixel(c,-w/2-9,-h+21,w+18,9,'#344740');pixel(c,-w/2-9,-h+21,w+18,4,'#b0b49c');
  pixel(c,-9,-h-28,18,5,'#364a44');
  pixel(c,-3,-h-47,6,20,'#a1ad96');pixel(c,-9,-h-42,18,4,'#a1ad96');
  pixel(c,-3,-h-47,2,19,'#d1cfab');
  for(const x of [-w/2+9,w/2-21]) {
    pixel(c,x,-h+28,12,h-35,'#b4b79e');pixel(c,x+3,-h+32,3,h-42,'#d0c9aa');
    pixel(c,x-2,-h+26,16,6,'#a2ad97');pixel(c,x-2,-12,16,7,'#687b69');
  }
  pixel(c,-24,-69,48,63,'#394e46');pixel(c,-20,-65,40,59,'#182a29');
  pixel(c,-16,-74,32,9,'#52695c');pixel(c,-10,-77,20,3,'#a3ad92');
  if(p.doorOpen) {
    pixel(c,-19,-64,3,58,'#657b65');pixel(c,17,-64,3,58,'#657b65');
    pixel(c,-13,-10,26,4,'#aa986e');pixel(c,-9,-8,18,2,'#d1bc85');
  } else {
    for(let x=-15;x<=15;x+=6){pixel(c,x,-63,2,53,'#586b60');pixel(c,x,-63,1,53,'#879680');}
    pixel(c,-18,-45,36,3,'#6c7b67');pixel(c,-18,-23,36,3,'#6c7b67');
  }
  if(p.wildCemeteryScale&&p.doorOpen)vaultFront(c,p,w);
  pixel(c,-31,-5,62,5,'#a6a58b');pixel(c,-38,0,76,5,'#707e6d');
  ivy(c,-w/2+6,-7,70,p.x);ivy(c,w/2-5,-3,42,p.y);
  candle(c,-35,-5,time,p.x);candle(c,33,-5,time,p.y);
}
const tree=drawCemeteryTree;

function leaflessStump(c) {
  for(const side of [-1,1]) {
    line(c,side*3,-5,side*18,3,'#28322f',4);
    line(c,side*4,-3,side*15,2,'#586052',2);
  }
  pixel(c,-7,-11,14,12,'#28322f');pixel(c,-5,-10,10,10,'#586052');
  pixel(c,-4,-10,2,8,'#87907b');pixel(c,-7,-13,14,4,'#9b9e80');
  pixel(c,-5,-12,10,2,'#c7bd95');pixel(c,-3,-12,6,1,'#76775f');
  pixel(c,-1,-12,2,2,'#5c6756');ivy(c,-5,1,8,3);
}

function leaflessTree(c,p,forest=false,time=0) {
  if(!p.falling&&!p.fallen&&!p.depleted){tree(c,p,forest,time);return;}
  // Keep the original roots and bark, not a replacement flat stump. Both halves
  // share the exact seed-derived fracture and stay in the active light pass.
  const cutY=-12,h=p.size||120,cut=treeFractureProfile(p,cutY,19),colors={light:'#9b9e80',mid:'#65706a',dark:'#384140'};
  c.save();clipTreeFracture(c,cut,false,h+60);tree(c,p,forest,time);paintTreeFracture(c,cut,false,colors);c.restore();
  if(p.fallen||p.depleted&&!p.falling)return;
  const progress=Math.max(0,Math.min(1,p.falling/1.1)),angle=(p.fallDirection||1)*Math.PI/2*(.08*progress+.92*progress**2.2);
  c.save();c.translate(0,cutY);applyTreeFall(c,p,angle);c.translate(0,-cutY);
  c.globalAlpha*=Math.max(0,Math.min(1,(1.5-p.falling)/.25));
  clipTreeFracture(c,cut,true,h+60);tree(c,p,forest,time);paintTreeFracture(c,cut,true,colors);c.restore();
}

export function drawGraveyardProp(c,p,time=0,g) {
  if(!p?.graveyard||!['grave_briar','gravestone','cemetery_fence','cemetery_gate','grave_fence','grave_gate','mausoleum','leafless_tree','grave_forest_tree','grave_candles','pumpkin_crop'].includes(p.kind))return false;
  const rubble=p.depleted&&p.kind==='gravestone'&&p.wildCemeteryScale;
  if(p.depleted&&!rubble&&!['leafless_tree','grave_forest_tree'].includes(p.kind))return true;
  c.save();c.translate(Math.round(p.x),Math.round(p.rootY ?? p.y));
  const brush=p.wildCemeteryScale?smallCemeteryBrush(c,p.wildCemeteryScale):c;
  if(rubble)stoneRubble(brush,p);
  else if(p.kind==='grave_briar')drawBriar(c,p,time,g);
  else if(p.kind==='gravestone'){
    stone(brush,p,time);
    if(p.flowers){
      for(let i=0;i<5;i++)line(c,3,15,-7+i*4,4+i%2*3,i%2?'#869455':'#415c37');
      for(let i=0;i<4;i++)bloom(c,-6+i*4,3+i%2*4,i%3!==0);
      pixel(c,0,12,6,2,'#d5ae64');
    }
  }
  else if(p.kind==='cemetery_fence'||p.kind==='grave_fence')fence(brush,p);
  else if(p.kind==='cemetery_gate'||p.kind==='grave_gate')gate(c,time,p);
  else if(p.kind==='pumpkin_crop')drawPumpkinCrop(c,{...p,x:0,y:0},time);
  else if(p.kind==='mausoleum')mausoleum(brush,p,time);
  else if(p.kind==='leafless_tree')leaflessTree(c,p,false,time);
  else if(p.kind==='grave_forest_tree')leaflessTree(c,p,true,time);
  else {candle(brush,-5,0,time,p.x);if(p.variant)candle(brush,4,-2,time,p.y);pixel(brush,-10,2,19,3,'#4e5d43');}
  if(p.kind==='pumpkin_crop'&&!p.picked&&(g?.players||[]).some(a=>nearestPickablePumpkin(g,a)?.id===p.id)){
    c.fillStyle='#f4dfa7';c.font='bold 7px sans-serif';c.textAlign='center';c.fillText('Pick Pumpkin',0,-28);
  }
  c.restore();return true;
}

export function drawGraveyardCritter(c,a,time=0) {
  if(!['grave_moth','crypt_beetle','graveyard_cat','runebound_cat'].includes(a?.kind))return false;
  observeBabblefishCritter(c,a,{offset:a.kind.endsWith('cat')?29:16});
  if(a.kind==='graveyard_cat'||a.kind==='runebound_cat'){c.save();c.translate(Math.round(a.x),Math.round(a.y));drawHoneyCat(c,a,time);c.restore();return true;}
  c.save();c.translate(Math.round(a.x),Math.round(a.y));
  const phase=time+(a.phase || 0),stride=Math.sin(phase*12)>0?1:-1;
  if(a.kind==='grave_moth') {
    const bob=Math.round(Math.sin(phase*2)*2),flap=Math.sin(phase*15)>0?4:1;
    pixel(c,-4,2,9,2,'#223d3155');
    for(const side of [-1,1]) {
      const x=side<0?-flap-3:2;
      pixel(c,x,-14+bob,flap+2,5,'#776d82');pixel(c,x,-13+bob,flap+1,3,'#c5b9c8');
      pixel(c,x,-8+bob,flap,3,'#a797b1');pixel(c,x+1,-12+bob,1,1,'#efe7ce');
    }
    pixel(c,-1,-14+bob,3,9,'#615768');pixel(c,0,-15+bob,1,2,'#ece2b8');
    pixel(c,-3,-16+bob,1,2,'#c0baa5');pixel(c,2,-16+bob,1,2,'#c0baa5');
  } else if(a.kind==='crypt_beetle') {
    pixel(c,-5,2,11,2,'#22372c55');
    for(let n=0;n<3;n++){pixel(c,-7,-3+n*3+stride,3,1,'#809782');pixel(c,5,-3+n*3-stride,3,1,'#809782');}
    pixel(c,-5,-5,10,8,'#253f3d');pixel(c,-4,-5,8,6,'#486f66');pixel(c,-3,-4,6,2,'#8da78a');
    pixel(c,0,-4,1,6,'#243a38');pixel(c,-3,-8,6,3,'#334c46');pixel(c,-3,-8,1,1,'#ddd0a3');pixel(c,2,-8,1,1,'#ddd0a3');
    pixel(c,-4,-10,1,2,'#6d8270');pixel(c,3,-10,1,2,'#6d8270');
  } else {
    if(a.faceX<0)c.scale(-1,1);
    pixel(c,-13,1,28,4,'#203b3055');
    if(a.idle==='run') {
      const leap=Math.sin(phase*22)>0?2:0,reach=leap?3:-2;
      pixel(c,-13,-13-leap,23,10,'#565f5d');pixel(c,-10,-14-leap,17,5,'#8d9286');
      pixel(c,-11-reach,-5-leap,4,8,'#b5b3a2');pixel(c,5+reach,-5-leap,4,8,'#b5b3a2');
      pixel(c,7,-19-leap,11,10,'#656e67');pixel(c,8,-23-leap,3,5,'#8f988c');pixel(c,14,-22-leap,3,4,'#8f988c');
      pixel(c,14,-16-leap,2,2,'#d2d795');pixel(c,15,-16-leap,1,2,'#2b3b36');pixel(c,18,-12-leap,2,1,'#c39d93');
      line(c,-12,-9-leap,-20,-14-leap,'#848d81',3);line(c,-20,-14-leap,-24,-13-leap,'#b3b5a5',2);
    } else if(a.idle==='sleep') {
      pixel(c,-10,-7,20,9,'#53595b');pixel(c,-8,-9,14,4,'#797c79');pixel(c,5,-5,8,6,'#afb0a0');
      pixel(c,7,-3,4,1,'#444b4a');pixel(c,-13,-2,12,3,'#9b9d92');
    } else {
      const walk=a.moving?stride:0;
      pixel(c,-9,-13,17,15,'#565f5d');pixel(c,-7,-14,12,8,'#8d9286');
      pixel(c,-9,-4,4,7+walk,'#b5b3a2');pixel(c,4,-4,4,7-walk,'#b5b3a2');
      pixel(c,2,-22,12,12,'#656e67');pixel(c,3,-26,4,6,'#8f988c');pixel(c,10,-25,4,6,'#8f988c');
      pixel(c,4,-24,2,3,'#c8ae9e');pixel(c,11,-23,2,3,'#c8ae9e');pixel(c,4,-17,2,2,'#d2d795');pixel(c,11,-17,2,2,'#d2d795');
      pixel(c,5,-17,1,2,'#2b3b36');pixel(c,11,-17,1,2,'#2b3b36');pixel(c,8,-13,2,1,'#c39d93');
      line(c,-9,-4,-17,-8+Math.sin(phase)*2,'#848d81',3);line(c,-17,-8,-17,-13,'#b3b5a5',2);
    }
  }
  c.restore();return true;
}

/** Callback receives (ctx, shiftedActor, time, size) in WORLD coordinates.
 * Return true even at elapsed=0, so the normal renderer never draws a second body.
 * Main must skip AI while graveEmergence exists. Clipping never mutates the actor.
 */
export function drawGraveEmergence(c,e,time=0,size=64,drawActorCallback) {
  const s=e?.graveEmergence,o=s?.origin;
  if(!s||!o||!Number.isFinite(s.elapsed)||!Number.isFinite(s.duration)||s.duration<=0||!Number.isFinite(o.x)||!Number.isFinite(o.y))return false;
  const progress=Math.max(0,Math.min(1,s.elapsed/s.duration));
  const height=Number.isFinite(size)?Math.max(24,Math.min(160,size)):64,groundY=o.groundY ?? o.y+14;
  const bodyProgress=Math.max(0,Math.min(1,progress/.78));
  const ease=1-Math.pow(1-bodyProgress,2.3);
  const tremor=Math.round(Math.sin(time*17)*(1-progress)*2);
  c.save();
  // A mound breaks apart into a deeper, jagged opening as the creature pushes
  // through. The pixel clods are deterministic in space and only animate up.
  pixel(c,o.x-25,groundY-2,50,6,'#28342d');pixel(c,o.x-21,groundY-5-tremor,42,5,'#45513e');
  pixel(c,o.x-15,groundY-7-tremor,30,4,'#596246');pixel(c,o.x-9,groundY-8-tremor,18,2,'#776d4e');
  const split=Math.round(7+ease*11);
  pixel(c,o.x-split-2,groundY-7,split,3,'#202b27');pixel(c,o.x+3,groundY-7,split,3,'#202b27');
  line(c,o.x-19,groundY-3,o.x-13,groundY-11,'#182623',1);
  line(c,o.x+17,groundY-3,o.x+11,groundY-10,'#182623',1);
  // The world-space clip is the ground surface, hiding the lower buried body.
  c.save();c.beginPath();c.rect(o.x-height,groundY-height-14,height*2,height+14);c.clip();
  if(e.kind==='ghost'){
    for(let n=0;n<5;n++){
      const drift=Math.sin(time*2+n*1.7)*8;
      pixel(c,o.x-20+drift+n*7,groundY-24-n*11,3,5,'#76b9ad55');
      pixel(c,o.x-18+drift+n*7,groundY-27-n*11,2,3,'#b6dfc877');
    }
  }
  const lift=(1-ease)*height;
  if(progress>0) {
    if(typeof drawActorCallback==='function')drawActorCallback(c,{...e,x:Math.round(o.x),y:Math.round(o.y+lift),animationAction:e.kind==='ghost'?'float':'walk'},time,size);
    else {
      c.save();c.translate(Math.round(o.x),Math.round(groundY+lift));
      const skeleton=e.kind==='skeleton',ghost=e.kind==='ghost',bone=skeleton?'#c7c8ad':ghost?'#b6d8c9':'#7e9177',shade=skeleton?'#778c7a':ghost?'#668f86':'#4f6657';
      // Crawling arms become visible first, then shoulders, torso and hips rise.
      pixel(c,-7,-height+4,14,13,shade);pixel(c,-6,-height+3,12,10,bone);
      pixel(c,-4,-height+7,3,3,'#243731');pixel(c,2,-height+7,3,3,'#243731');
      if(ghost){pixel(c,-4,-height+8,2,2,'#a9f2df');pixel(c,3,-height+8,2,2,'#a9f2df');}
      pixel(c,-2,-height+12,5,2,skeleton?'#596d61':'#393c39');
      pixel(c,-8,-height+19,16,22,skeleton?'#9caa91':'#5d6263');
      if(skeleton)for(let n=0;n<4;n++)pixel(c,-7,-height+21+n*4,14,2,bone);
      const reach=4+Math.round((1-ease)*12),crawl=Math.round(Math.sin(time*12)*3);
      for(const side of [-1,1]) {
        line(c,side*8,-height+21,side*(14+reach),-height+29+crawl,bone,4);
        line(c,side*(14+reach),-height+29+crawl,side*21,-height+18,bone,3);
        pixel(c,side*21-2,-height+20,5,4,bone);
      }
      pixel(c,-6,-height+41,5,20,shade);pixel(c,2,-height+41,5,20,shade);
      if(ghost){pixel(c,-9,-height+52,4,4,'#86b8aa');pixel(c,6,-height+56,4,4,'#86b8aa');pixel(c,-3,-height+60,7,2,'#b6d8c988');}
      c.restore();
    }
  }
  c.restore();
  // Foreground dirt overlaps wrists/hips at the clip edge, plus outward clods.
  for(let n=0;n<12;n++) {
    const phase=(time*2+n*.173)%1,x=o.x-25+n*4;
    pixel(c,x,groundY-1+(n%3),5,2,n%2?'#73634b':'#4a4235');
    if(progress>0&&progress<1){
      const side=n%2?-1:1,flight=phase*(7+n%7);
      pixel(c,x+side*flight,groundY-2-flight,2+n%2,2,n%2?'#a08a62':'#6c5943');
    }
  }
  c.restore();return true;
}

function bloom(c,x,y,pale){
 pixel(c,x-3,y-2,7,5,pale?'#866979':'#621e39');
 pixel(c,x-2,y-3,5,5,pale?'#e3babe':'#bc354d');
 pixel(c,x-2,y-2,3,2,pale?'#fff1ca':'#fc826c');
 pixel(c,x,y,2,1,pale?'#bf8673':'#812340');
}
export function cemeteryCritter(p,time){
 const rose=p.rose,beetle=p.kind==='grave_briar'&&!rose;
 if(p.depleted||!(p.flowers||rose&&p.variant%2===0||beetle&&p.variant%3===0))return null;
 const phase=(p.x*13+p.y*7)%31,t=time+phase;
 const x=p.x+Math.sin(t*.91)*(beetle?14:24)+Math.cos(t*2.4)*4;
 const y=p.y+(beetle?11:rose?-14:5)+Math.sin(t*1.82)*(beetle?4:10);
 return {kind:beetle?'crypt_beetle':'grave_moth',x,y,phase};
}
