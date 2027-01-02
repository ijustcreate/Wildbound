import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {drawCastleWallSpan} from './wild-castle-interior-art.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';

const thresholdStamps=new Map();
const interior=room=>!room.name.endsWith('Grounds');

function vertices(shape){
  if(shape.type==='polygon')return shape.points;
  if(shape.type==='rect')return [[shape.x1,shape.y1],[shape.x2,shape.y1],[shape.x2,shape.y2],[shape.x1,shape.y2]];
  const length=Math.ceil(Math.PI*(shape.rx+shape.ry)/8);
  return Array.from({length},(_,i)=>{
    const turn=i/length*Math.PI*2;
    return [shape.x+shape.rx*Math.cos(turn),shape.y+shape.ry*Math.sin(turn)];
  });
}

function buildSpan(input,start,end,kind,profileOverride){
  const {ax,ay,tx,ty,nx,ny}=input;
  const x=ax+tx*start,y=ay+ty*start,tailX=ax+tx*end,tailY=ay+ty*end;
  const profile=profileOverride??(ny>.63?'rear':ny<-.63?'cutaway':'side');
  return {x:x-nx*1.5,y:y-ny*1.5,angle:Math.atan2(ty,tx),length:Math.max(2,Math.round((end-start)*CASTLE_SCALE)),kind,profile,
    bounds:{left:Math.min(x,tailX)-4,top:Math.min(y,tailY)-17,right:Math.max(x,tailX)+4,bottom:Math.max(y,tailY)+4},
    depth:Math.max(y,tailY)+1.5};
}

function spansAlong(ax,ay,bx,by,kind,classify,profile){
  const scale=Math.hypot(bx-ax,by-ay);
  if(scale<1)return [];
  const tx=(bx-ax)/scale,ty=(by-ay)/scale,nx=-ty,ny=tx;
  const edge={ax,ay,tx,ty,nx,ny};
  const steps=Math.ceil(scale/2), results=[];
  const step=scale/steps;
  const types=Array.from({length:steps},(_,index)=>{
    const distance=(index+.5)*step;
    return classify?classify(ax+tx*distance,ay+ty*distance,nx,ny):kind;
  });
  for(let cursor=0;cursor<types.length;){
    const before=cursor,type=types[cursor];
    while(++cursor<types.length&&types[cursor]===type){}
    if(!type)continue;
    const start=before*step,end=cursor*step;
    if(type==='threshold'){
      if(end-start>=8&&types[before-1]==='inside'&&types[cursor]==='inside'){
        results.push(buildSpan(edge,start,end,type));
      }
      continue;
    }
    if(type==='inside'&&end-start<3&&before>0&&cursor<types.length)continue;
    const spanSize=Math.abs(ty)>.28?18:64;
    for(let from=start;from<end;from+=spanSize) {
      const to=Math.min(from+spanSize,end);
      // Neighboring masonry sections overlap by one rendered pixel at their joints.
      results.push(buildSpan(edge,from-(from===0?.35:0),to+(to===scale||to<end?.35:0),type,profile));
    }
    if(types[before-1]==='threshold'&&end-start>=3)results.push(buildSpan(edge,start,start+2.5,'jamb',profile));
    if(types[cursor]==='threshold'&&end-start>=3)results.push(buildSpan(edge,end-2.5,end,'jamb',profile));
  }
  return results;
}

function passageContacts(paths) {
  const segments=paths.flatMap(({width,points})=>points.slice(1).map(([x,y],index)=>{
    const [ax,ay]=points[index],dx=x-ax,dy=y-ay,reach=width*.5;
    return {ax,ay,dx,dy,reach,squared:dx*dx+dy*dy};
  }));
  return (x,y)=>segments.some(({ax,ay,dx,dy,reach,squared})=>{
    const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/squared));
    return (x-ax-dx*u)**2+(y-ay-dy*u)**2<=reach**2;
  });
}

function passageOutline({width,points}){
  const radius=width/2, headings=points.slice(1).map(([x,y],index)=>{
    const [px,py]=points[index];
    return Math.atan2(y-py,x-px);
  });
  const rim=(heading,side)=>points.map(([x,y],index)=>{
    const before=heading[Math.max(0,index-1)],after=heading[Math.min(index,heading.length-1)];
    const turn=Math.atan2(Math.sin(after-before),Math.cos(after-before));
    const normal=before+Math.PI/2+turn/2;
    const reach=side*radius/Math.max(.62,Math.cos(turn/2));
    return [x+reach*Math.cos(normal),y+reach*Math.sin(normal)];
  });
  const cap=([x,y],heading)=>Array.from({length:5},(_,index)=>{
    const angle=heading+(index+1)*Math.PI/6;
    return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)];
  });
  return [...rim(headings,-1),...cap(points.at(-1),headings.at(-1)-Math.PI/2),
    ...rim(headings,1).reverse(),...cap(points[0],headings[0]+Math.PI/2)];
}

export function hogwartsArchitecture(plan,open,floor,contains){
  const architecture=[];
  function add(contour,kind,classify,profile){
    for(let i=0;i<contour.length;i++){
      const [ax,ay]=contour[i], [bx,by]=contour[(i+1)%contour.length];
      architecture.push(...spansAlong(ax,ay,bx,by,kind,classify,profile));
    }
  }
  const rooms=plan.rooms.filter(interior), crossesPassage=passageContacts(plan.paths);
  for(const [index,room] of rooms.entries()){
    const {x1,y1,x2,y2}=room.shape;
    const overlaps=rooms.slice(index+1).map(next=>next.shape).filter(shape=>
      shape.x1<x2 && shape.x2>x1 && shape.y1<y2 && shape.y2>y1);
    add(vertices(room.shape),'inside',(x,y,nx,ny)=>{
      // A later room takes over masonry where its floor overlaps this contour.
      if(overlaps.some(shape=>contains(shape,x+4*nx,y+4*ny)&&contains(shape,x-4*nx,y-4*ny)))return null;
      // Plan contacts determine openings. A single alias in a round wall cell never becomes a door.
      if(crossesPassage(x,y)&&open(x,y)&&open(x+4*nx,y+4*ny)&&open(x-4*nx,y-4*ny))return 'threshold';
      return 'inside';
    });
  }
  for(const opening of plan.voids){
    add(vertices(opening.shape).toReversed(),opening.feature==='overlook'?'rail':'inside');
  }
  for(const passage of plan.paths){
    const crossing=passage.material==='bridge'||passage.material==='viaduct';
    if(passage.material==='gravel'||plan.outdoors&&!crossing)continue;
    // Only exposed hallway edges receive walls. Where the path joins a room, the room owns the jamb.
    const kind=crossing?'rail':'inside';
    add(passageOutline(passage),kind,(x,y,nx,ny)=>{
      const innerX=x+4*nx,innerY=y+4*ny;
      return open(innerX,innerY)&&!open(x-4*nx,y-4*ny)&&!floor(innerX,innerY)?kind:null;
    },crossing?null:'cutaway');
  }
  const wallList=[], thresholds=[], used=new Set();
  for(const span of architecture){
    const {bounds,kind}=span;
    const key=[bounds.left,bounds.top,bounds.right,bounds.bottom].map(v=>Math.round(v*2)/2).join(',');
    if(used.has(key))continue;
    used.add(key);
    if(kind==='threshold')thresholds.push(span);
    else wallList.push(span);
  }
  return {walls:wallList,thresholds};
}

function threshold(c,{x,y,length,angle}){
  let layers=thresholdStamps.get(length);
  if(!layers){
    const base=[[-1,-2,length+2,10,'#22232ea6'],[0,-1,length,8,'#534b42']];
    const ledge=[[0,-1,length,7,'#837865'],[1,0,length-2,1,'#b9a789'],
      [1,4,length-2,2,'#544a40'],[2,3,length-4,1,'#a69880']];
    const noses=[[0,-2,3,8,'#a4977d'],[length-3,-2,3,8,'#a4977d'],
      [1,-2,2,1,'#ccbb98'],[length-3,-2,2,1,'#ccbb98']];
    for(let i=9;i<length-3;i+=12){
      ledge.push([i,1,1,3,'#5a5145']);
      if(i%24===9)ledge.push([i+2,2,3,1,'#aba080']);
    }
    layers=[base,ledge,noses];thresholdStamps.set(length,layers);
  }
  drawCastleStack(c,x*CASTLE_SCALE,y*CASTLE_SCALE,layers,{angle});
}

export function paintHogwartsThresholds(c,thresholds){
  c.save();c.scale(1/CASTLE_SCALE,1/CASTLE_SCALE);
  for(const opening of thresholds)threshold(c,opening);
  c.restore();
}

export function paintHogwartsWall(c,p){
  drawCastleWallSpan(c,{...p,x:p.x*CASTLE_SCALE,y:p.y*CASTLE_SCALE});
}

export function drawHogwartsWallShade(c,{x,y,length,angle,kind}){
  c.save();c.translate(x,y);c.rotate(angle);
  const w=length/CASTLE_SCALE;
  c.fillStyle='#1e202b53';c.fillRect(0,2,w,kind==='rail'?4:6);
  c.fillStyle='#29252b85';c.fillRect(0,2,w,2);
  if(kind==='jamb'){
    c.fillStyle='#b6a17d88';c.fillRect(0,2,w,1);
  }
  c.restore();
}
