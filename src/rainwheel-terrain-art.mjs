import {drawTorchFlame} from './torch-flame.mjs';
import {paintForestAsset} from './forest-props.mjs';
import {inTempleTier,rainwheelOpen,templeFoot} from './rainwheel-site.mjs';
import {stone,metal,box,panel,tileSeed,stoneBand,blockFace,vine,fern,catMask,ring,sunWheel,glyph,shrine,column,spout,waterDrops,jungleBed,gatePier,lintel,turret,jadeChest} from './rainwheel-masonry.mjs';

const floorColors=['#737d69','#798470','#7d8874','#828a74','#889179','#7a8473','#717e6d'];
const floors=new Map(),props=new Map();
function raster(cache,key,width,height,paint){
  let image=cache.get(key);
  if(image)return image;
  if(typeof OffscreenCanvas!=='undefined')image=new OffscreenCanvas(Math.ceil(width/2),Math.ceil(height/2));
  else if(typeof document!=='undefined'){
    image=document.createElement('canvas');image.width=Math.ceil(width/2);image.height=Math.ceil(height/2);
  }else return null;
  const pen=image.getContext('2d');pen.scale(.5,.5);paint(pen);cache.set(key,image);
  return image;
}
const outline=(w,h,k)=>[[k,0],[w-k,0],[w,k],[w,h-k],[w-k,h],[k,h],[0,h-k],[0,k]];
function slabs(c,w,h,tone){
  const unit=32,rh=16;
  for(let row=0;row*rh<h;row++){
    const y=row*rh;
    for(let j=-1;j<w/unit+1;j++){
      const n=tileSeed(j+tone,row),x=j*unit+(row%2)*16;
      const gap=n>.88?3:2;
      box(c,x+1,y+1,unit-gap,rh-2,floorColors[Math.floor(n*floorColors.length)]);
      box(c,x+2,y+1,n>.7?8:21,2,'#939b81');
      if(n>.81){
        box(c,x+1,y+2,3,2,'#556850');box(c,x+4,y+4,4,2,'#687963');
        box(c,x+23,y+11,4,2,'#8d967e');
      }
      if(n<.12){box(c,x+12,y+7,6,2,'#677565');box(c,x+17,y+9,4,2,'#677565');}
    }
  }
}
function mosaic(c,x,y,r){
  c.save();c.translate(x,y);c.scale(1,.67);
  ring(c,0,0,r,r,7,'#586c5c');ring(c,0,0,r-3,r-3,3,'#a6aa82');
  ring(c,0,0,r-7,r-7,3,'#638f7d');
  for(let i=0;i<8;i++){
    c.save();c.rotate(i*Math.PI/4);box(c,-3,-r-3,6,6,metal.body);c.restore();
  }
  panel(c,[[-17,9],[-14,-2],[-4,-9],[4,-9],[14,-2],[17,9],[11,15],[-11,15]],'#4a7567');
  for(const [dx,dy] of [[-18,-7],[-7,-17],[7,-17],[18,-7]]){
    box(c,dx-3,dy-3,6,7,'#4a7567');box(c,dx-3,dy-4,4,2,'#90a989');
  }
  c.restore();
}
function wornBorder(c,w,h,k){
  // Exposed joints and little islands of lichen collect along the outer paving.
  for(let n=0;n<Math.floor(w/9);n++){
    const rand=tileSeed(n,Math.round(w)),x=k+Math.round(tileSeed(n,53)*(w-2*k));
    const y=(n%2?h-12:9)+(n%2?-1:1)*Math.round(tileSeed(n,9)*14);
    box(c,x,y,3+rand*9,2,'#617552');
    if(rand>.4){box(c,x+2,y-2,4,2,'#899568');box(c,x+4,y+2,3,2,'#768753');}
  }
}
function paintTier(c,f){
  const {w,h,corner:k,height:z}=f,points=outline(w,h,k),rim=outline(w-12,h-12,k-4);
  c.save();c.translate(6,z+4);panel(c,points,'#22382f44');c.restore();
  panel(c,points.map(([x,y])=>[x,y+z]),stone.shade);
  // Individual masonry courses follow the front, including the two broken corners.
  c.save();panel(c,points.map(([x,y])=>[x,y+z]),stone.shade);c.clip();
  blockFace(c,0,h-k,w,k+z,29);c.restore();
  panel(c,points,stone.light);
  c.save();c.translate(6,6);panel(c,rim,'#5c6e61');c.clip();slabs(c,w,h,f.name==='crown'?2:6);c.restore();
  c.save();panel(c,points,'#00000000');c.clip();
  box(c,k,0,w-2*k,3,'#b2b696');box(c,k,h-7,w-2*k,3,'#657763');
  for(let x=k+22;x<w-k;x+=28){
    box(c,x,h-6,2,6,stone.shade);
    if(tileSeed(x,5)>.7){box(c,x-8,h-5,10,2,'#728051');box(c,x-3,h-3,5,3,'#7f8d5f');}
  }
  wornBorder(c,w,h,k);
  const dx=w/2;
  for(const x of [dx-61,dx+59]){
    box(c,x,12,3,h-22,'#606f5c');box(c,x+3,12,2,h-22,'#b1a777');
    for(let y=25;y<h-14;y+=29)box(c,x+1,y,5,5,'#8a9d7d');
  }
  if(f.name==='court')mosaic(c,dx,h*.52,40);
  if(f.name==='archive'){
    for(const x of [48,w-49]){
      box(c,x-3,13,7,h-22,stone.shade);box(c,x-1,13,3,h-22,'#648f7d');
    }
    for(const x of [w*.25,w*.75])for(const y of [32,105]){
      panel(c,[[x-9,y],[x,y-5],[x+9,y],[x,y+5]],'#657866');
      box(c,x-2,y-1,4,2,'#aaa37b');
    }
  }
  if(f.name==='crown'){
    ring(c,dx,h*.59,62,32,4,'#526e61');ring(c,dx,h*.59,56,28,2,'#a6a17b');
    for(const x of [dx-89,dx+87])box(c,x,17,3,h-29,'#47756a');
  }
  c.restore();
}
function drawFloor(c,f){
  const key=f.name+':'+[f.w,f.h,f.corner,f.height].join(',');
  const w=f.w+10,h=f.h+f.height+10;
  const image=raster(floors,key,w,h,pen=>paintTier(pen,f));
  c.save();c.translate(f.x,f.y-f.height);
  if(image)c.drawImage(image,0,0,image.width*2,image.height*2);else paintTier(c,f);
  c.restore();
}
function stepRun(c,w,h,z,low){
  box(c,-3,-z,w+6,h+z-low,stone.deep);
  const n=7,step=(h+z-low)/n;
  for(let i=0;i<n;i++){
    const y=-z+i*step;
    box(c,0,y,w,step-1,i%3===0?'#90977c':'#859079');
    box(c,0,y,w,2,'#b4b798');box(c,w-8,y+2,6,step-2,stone.side);
    if(i%2===0){box(c,w*.23+i*3,y+2,2,step-3,stone.face);box(c,w*.74,y+2,2,step-3,stone.face);}
  }
}
function drawStair(c,s){
  c.save();c.translate(s.x,s.y);
  if(s.axis==='north'){
    stepRun(c,s.w,s.h,s.high,s.low);
    for(const x of [-10,s.w+2])for(let n=0;n<4;n++){
      const drop=(s.h+s.high-s.low)/4;
      stoneBand(c,x,-s.high-5+n*drop,8,drop+3,3);
    }
  }
  else{
    const n=8;
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,up=s.axis==='east'?t:1-t,x=i*s.w/n,z=s.low+up*(s.high-s.low);
      box(c,x,-z,s.w/n+1,s.h+z,stone.side);
      box(c,x,-z,s.w/n,s.h,'#89917a');box(c,x,-z,2,s.h,'#b3b496');
    }
  }
  c.restore();
}
function trailStones(c,court){
  // Follow the existing northwest Jungle Ruins path into the west stair.
  const route=[[87,5],[70,31],[52,76],[49,135],[31,188],[26,239],[12,292],[8,337],[21,339]];
  let n=0;
  for(let i=1;i<route.length;i++){
    const [ax,ay]=route[i-1],[bx,by]=route[i],length=Math.hypot(bx-ax,by-ay);
    for(let step=0;step<length;step+=15,n++){
      const f=step/length,j=(tileSeed(n,64)-.5)*13;
      const x=Math.round(court.x+ax+(bx-ax)*f+j),y=Math.round(court.y-453+ay+(by-ay)*f);
      const w=8+Math.round(tileSeed(n,3)*7);
      panel(c,[[x-w,y],[x-w+3,y-4],[x+4,y-5],[x+w,y-2],[x+w-3,y+3],[x-5,y+4]],'#69765c');
      box(c,x-w+4,y-4,w,2,'#9ca688');if(n%3===0)box(c,x+w-3,y-1,5,2,'#839150');
    }
  }
}
function drawRunnel(c,source,basin,t){
  const start=templeFoot(source),end=templeFoot(basin);
  const y1=start.y+9,y2=end.y-23,dist=y2-y1;
  if(dist<=0)return;
  const pts=u=>[start.x+(end.x-start.x)*u,y1+dist*u];
  for(const [width,ink] of [[32,'#475e52'],[26,'#8a9780'],[20,'#356b70'],[12,'#609891']]){
    c.lineWidth=width;c.strokeStyle=ink;c.beginPath();c.moveTo(...pts(0));c.lineTo(...pts(1));c.stroke();
  }
  for(let i=0;i<4;i++){const [x,y]=pts((i/4+t*.25)%1);box(c,x-5,y,7,2,'#a4caba');}
}
export function drawSurfaceTempleGround(c,site,time=0){
  c.save();c.imageSmoothingEnabled=false;
  trailStones(c,site.floors[0]);
  for(const f of site.floors)drawFloor(c,f);
  // Cast shadows stay on the supporting terrace, below the walking player.
  c.fillStyle='#283d3438';
  for(const b of site.furniture){
    if(b.destroyed||!['wheel','turret','pier','column','broken','brazier','stele','spout'].includes(b.rainPart))continue;
    const {x,y}=templeFoot(b),base=y-fittingHeight(site,b),w=b.w*.5;
    const length=b.rainPart==='wheel'?39:b.rainPart==='broken'?8:18;
    panel(c,[[x-w,base-2],[x+w,base-2],[x+w+length,base+length*.39],[x-w+length,base+length*.39]],'#2a3e343a');
  }
  const spouts=site.furniture.filter(f=>f.rainPart==='spout');
  const basins=site.furniture.filter(f=>f.rainPart==='basin');
  spouts.forEach((f,i)=>{if(!f.destroyed&&!basins[i].destroyed)drawRunnel(c,f,basins[i],time);});
  for(const s of site.stairs)drawStair(c,s);
  c.restore();
}
function paintFitting(c,b,opened){
  const {w,h,rainPart:part,variant=0}=b;
  switch(part){
    case 'parapet':
      blockFace(c,-w/2,-b.rise,w,b.rise);
      stoneBand(c,-w/2-2,-b.rise-h,w+4,h+2,5);
      for(let x=12;x<w-4;x+=24)box(c,x-w/2,-b.rise-h+1,2,h,stone.side);
      if(w>60){vine(c,-w*.34,-b.rise+2,10,4);vine(c,w*.18,-b.rise+2,7,1);}
      break;
    case 'wheel':shrine(c);break;
    case 'turret':turret(c,variant);break;
    case 'arch':lintel(c,124,57,true);break;
    case 'gallery':lintel(c,88,57,false);break;
    case 'pier':gatePier(c,57);break;
    case 'jungle_bed':
      c.save();c.translate(-23,-40);c.scale(.72,.72);paintForestAsset(c,'forest_moss_rock_cluster',variant);c.restore();
      jungleBed(c,variant);fern(c,-17,1,.62,variant);break;
    case 'column':case 'broken':column(c,variant,part==='broken');break;
    case 'spout':spout(c);break;
    case 'brazier':
      stoneBand(c,-11,-5,22,6,3);stoneBand(c,-7,-24,14,19,4);
      box(c,-6,-25,12,5,metal.dark);box(c,-10,-29,20,5,metal.body);
      box(c,-12,-32,24,4,metal.lit);box(c,-9,-33,18,2,'#754c36');break;
    case 'stele':
      stoneBand(c,-21,-6,42,7,3);stoneBand(c,-17,-13,34,8,3);
      blockFace(c,-13,-47,26,34);stoneBand(c,-16,-52,32,7,4);catMask(c,0,-52,1.5);
      glyph(c,0,-23,variant);vine(c,-13,-45,16,variant+2);break;
    case 'lectern':
      stoneBand(c,-15,-4,30,5,2);blockFace(c,-10,-17,20,13);
      panel(c,[[-17,-18],[-12,-29],[16,-29],[17,-18]],'#614c38');
      panel(c,[[-13,-19],[-10,-27],[0,-26],[-1,-18]],'#dbc79a');
      panel(c,[[0,-18],[1,-26],[13,-27],[12,-19]],'#ebd7a9');
      box(c,-8,-24,6,1,metal.shade);box(c,3,-23,6,1,metal.shade);box(c,2,-20,2,6,'#a65243');break;
    case 'valve':
      stoneBand(c,-17,-6,34,7,3);blockFace(c,-12,-22,24,16);
      sunWheel(c,0,-25,11);break;
    case 'coffer':jadeChest(c,opened);break;
    case 'fern':
      c.save();c.translate(-19,-33);c.scale(.6,.6);paintForestAsset(c,'forest_moss_rock_pair',variant);c.restore();
      fern(c,0,0,.8+variant*.15,variant);break;
    case 'basin':
      panel(c,[[-24,-33],[-14,-42],[15,-42],[24,-33],[24,-10],[14,-3],[-14,-3],[-24,-10]],stone.shade);
      panel(c,[[-20,-32],[-12,-38],[12,-38],[20,-32],[20,-12],[12,-7],[-12,-7],[-20,-12]],'#52898a');
      box(c,-13,-11,21,2,'#89b5a5');box(c,-18,-28,4,12,'#3e7a7b');
      box(c,9,-16,9,3,'#788e58');box(c,10,-17,5,2,'#a0ab76');
      box(c,-13,-36,16,3,'#b2b693');box(c,-18,-7,9,3,stone.light);
      fern(c,20,-5,.52,variant);break;
  }
}
function fittingSprite(c,b,opened){
  const w=Math.max(160,b.w+16),h=Math.max(176,b.h+48);
  const key=[b.rainPart,b.w,b.h,b.rise,b.variant,opened].join(':');
  const image=raster(props,key,w,h+12,pen=>{pen.translate(w/2,h);paintFitting(pen,b,opened);});
  if(image)c.drawImage(image,-w/2,-h,image.width*2,image.height*2);
  else paintFitting(c,b,opened);
}
export function drawTempleFitting(c,g,b,z){
  if(b.destroyed)return;
  const {x,y}=templeFoot(b),part=b.rainPart,t=g?.time||0;
  c.save();c.translate(Math.round(x),Math.round(y-z));c.imageSmoothingEnabled=false;
  if(part==='seal'){
    if(!rainwheelOpen(g||{})){
      box(c,-54,-31,108,6,metal.dark);box(c,-54,-32,108,3,metal.lit);
      for(let i=-50;i<=50;i+=10){box(c,i,-29,4,28,metal.shade);box(c,i,-29,2,26,metal.lit);}
      glyph(c,0,-24,1);
    }
    c.restore();return;
  }
  const heights={arch:105,gallery:92,turret:89,pier:57,wheel:144,column:75,broken:39,spout:49,stele:54,parapet:(b.rise||0)+b.h,brazier:40};
  const visualH=heights[part],visualW=part==='wheel'?144:b.w;
  const overhead=part==='arch'||part==='gallery';
  const covered=visualH&&g?.players?.some(p=>!p.room&&p.y<y&&p.y>=y-visualH-12&&(!overhead||y-p.y>29)&&Math.abs(p.x-x)<visualW/2+6);
  if(covered)c.globalAlpha*=.39;
  const opened=part==='coffer'&&!!g?.players?.some(p=>p.ui?.storage==='temple');
  fittingSprite(c,b,opened);
  if(part==='wheel'){
    sunWheel(c,0,-87,33,g?.rainwheelTemple?.defeated?t*.17:0);
    catMask(c,0,-93,1.7,true);
    if(g?.rainwheelTemple?.defeated)waterDrops(c,0,-56,-20,t,2);
  }
  if(part==='brazier')drawTorchFlame(c,0,-34,t,x);
  if(part==='spout')waterDrops(c,0,-20,34,t,x%13);
  if(part==='basin')ring(c,0,-22,6+(t*6)%9,2+(t*2)%3,2,'#a6cbb6');
  c.restore();
}
// The standalone expedition keeps its authored room coordinates. Use the same
// masonry and shrine pieces there at the room camera's scale.
export function drawLegacyRainCrown(c,g){
  c.fillStyle='#33493c';c.fillRect(0,0,320,240);
  drawFloor(c,{name:'crown',x:30,y:70,w:260,h:155,corner:12,height:9});
  c.save();c.translate(160,70);c.scale(.62,.62);
  fittingSprite(c,{w:120,h:43,rainPart:'wheel'},false);sunWheel(c,0,-87,33,g.rainwheelTemple?.defeated?g.time*.17:0);c.restore();
  for(const x of [44,276]){
    c.save();c.translate(x,195);c.scale(.52,.52);column(c,1);c.restore();
  }
  drawStair(c,{x:140,y:217,w:40,h:15,axis:'north',low:0,high:9});
}
export function fittingHeight(site,b){
  const {x,y}=templeFoot(b);
  if(b.rainPart==='seal')return 42;
  for(const f of site.floors)if(inTempleTier(f,x,y-1))return f.height;
  return 0;
}
