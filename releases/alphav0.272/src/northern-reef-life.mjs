import {pixelPolygon} from './pixel-shapes.mjs';
import {northernAquariumRoute,squidWaterBlocked} from './northern-squid-water.mjs';

const schools=[
 {x:6810,y:-4688,rx:78,ry:54,count:13,phase:.48,kind:'silverfish',size:.7},
 {x:6900,y:-4510,rx:155,ry:85,count:20,phase:2.1,kind:'reedfish',size:.82},
 {x:7228,y:-4385,rx:151,ry:46,count:17,phase:1.18,kind:'silverfish',size:.83},
 {x:7560,y:-4388,rx:181,ry:79,count:23,phase:3.6,kind:'trout',size:.88},
 {x:7700,y:-4310,rx:116,ry:63,count:17,phase:2.7,kind:'reedfish',size:.71},
 {x:7010,y:-4180,rx:133,ry:64,count:14,phase:4.9,kind:'silverfish',size:.71},
];
const fishColors={
 silverfish:{ink:'#2a515e',fin:'#668d8d',finEdge:'#9bbcba',shade:'#5e8587',body:'#a5c2b5',back:'#d8dbbd',belly:'#9eb499',eye:'#27454e'},
 reedfish:{ink:'#36584e',fin:'#6a8d79',finEdge:'#b7b58a',shade:'#6e8e79',body:'#9ab18a',back:'#c7ca9b',belly:'#a7b49a',eye:'#32483e'},
 trout:{ink:'#424d63',fin:'#74839a',finEdge:'#a5b3b3',shade:'#75879b',body:'#a2b4bd',back:'#d2d3be',belly:'#bdc1a9',eye:'#354254'},
};
const step=1/30,vision=64,separation=17;
const worlds=new WeakMap(),rasters=new Map();
const castAngles=[.29,.54,.83,1.12,1.47,1.9,2.45,Math.PI].map(a=>[Math.cos(a),Math.sin(a)]);
const waterCell=8;
const visible=(bounds,x,y,r)=>x+r>bounds.left&&x-r<bounds.right&&y+r>bounds.top&&y-r<bounds.bottom;
const hash=(n,salt)=>((Math.imul(n+713,124385737)^Math.imul(salt+1507,135672137))>>>0)%1009/1009;
const tile=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

function reefWaterField(train){
 if(!train?.design?.wildLands||!northernAquariumRoute(train))return null;
 const cache=new Map();
 return (x,y)=>{
  const ix=Math.floor(x/waterCell),iy=Math.floor(y/waterCell),key=ix*2048+iy;
  if(!cache.has(key))cache.set(key,squidWaterBlocked(train,(ix+.5)*waterCell,(iy+.5)*waterCell,8));
  return cache.get(key);
 };
}

function schoolSpawn(blocked,site,x,y,index){
 if(!blocked||!blocked(x,y))return {x,y};
 for(let radius=8;radius<=96;radius+=8)for(let k=0;k<11;k++){
  const phase=(k+index*.29)*2*Math.PI/11;
  const nx=x+Math.cos(phase)*radius,ny=y+Math.sin(phase)*radius;
  if(Math.abs(nx-site.x)<site.rx-5&&Math.abs(ny-site.y)<site.ry-5&&!blocked(nx,ny))return {x:nx,y:ny};
 }
 return {x:site.x,y:site.y};
}

function reefWorld(train){
 let world=worlds.get(train);
 if(world)return world;
 const blocked=reefWaterField(train);
 world={clock:0,accumulator:0,blocked,groups:schools.map((site,index)=>{
  const fish=Array.from({length:site.count},(_,i)=>{
   const a=i*2.39996323+site.phase,spread=Math.sqrt((i+.5)/site.count)*(29+site.count*.9);
   const {x,y}=schoolSpawn(blocked,site,site.x+Math.cos(a)*spread,site.y+Math.sin(a)*spread*.53,i);
   const tone=hash(i,index),heading=site.phase+(tone-.5)*.9;
   return {x,y,previousX:x,previousY:y,vx:Math.cos(heading)*27,vy:Math.sin(heading)*19,
    kick:hash(i+19,index)*3,size:site.size*(.82+tone*.28),depth:tone,
    seekSide:(i+index)%2?1:-1,turning:0,alarm:0,nextAlarm:0,nextVX:0,nextVY:0};
  });
  return {site,fish};
 })};
 worlds.set(train,world);
 return world;
}

function rayRange(blocked,body,x,y,range){
 for(let point=7;point<=range;point+=7){
  if(blocked(body.x+x*point,body.y+y*point))return point-7;
 }
 return range;
}

function obstacleHeading(blocked,body,vx,vy,range){
 const speed=Math.hypot(vx,vy)||1,x=vx/speed,y=vy/speed;
 const forward=rayRange(blocked,body,x,y,range);
 if(forward===range){body.turning=Math.max(0,body.turning-step);return null;}
 let best={x:-x,y:-y,side:body.seekSide,strength:Math.max(.35,1-forward/range)},score=forward;
 for(const [ct,st] of castAngles){
  for(const side of [body.seekSide,-body.seekSide]){
   const dx=x*ct-y*st*side,dy=y*ct+x*st*side;
   const open=rayRange(blocked,body,dx,dy,range);
   const weight=open+5*ct+(body.turning>0&&side===body.seekSide?5:0);
   if(weight>score){
    best={x:dx,y:dy,side,strength:Math.max(.35,1-forward/range)};
    score=weight;
   }
  }
  if(score>=range+1)break;
 }
 body.seekSide=best.side;body.turning=.36;
 return best;
}

function steerSchool({site,fish},world,threat){
 // The tide suggests a destination for the group. Individual positions
 // emerge from local sight, alignment and separation at every fixed step.
 const time=world.clock,current=site.phase+time*.19;
 const guideX=site.x+Math.cos(current)*site.rx*.56;
 const guideY=site.y+Math.sin(current)*site.ry*.57;
 for(let i=0;i<fish.length;i++){
  const body=fish[i];
  let n=0,nearX=0,nearY=0,flowX=0,flowY=0,avoidX=0,avoidY=0,alarmNeighbor=0;
  for(let j=0;j<fish.length;j++){
   if(i===j)continue;
   const other=fish[j],dx=other.x-body.x,dy=other.y-body.y,dist=dx*dx+dy*dy;
   if(dist>=vision*vision)continue;
   n++;nearX+=other.x;nearY+=other.y;flowX+=other.vx;flowY+=other.vy;
   if(dist<44**2)alarmNeighbor=Math.max(alarmNeighbor,other.alarm);
   if(dist<separation*separation){
    const gap=Math.max(1,Math.sqrt(dist)),force=74*(separation-gap)/separation;
    avoidX-=dx/gap*force;avoidY-=dy/gap*force;
   }
  }
  const guideDistance=Math.max(18,Math.hypot(guideX-body.x,guideY-body.y));
  const cruise=site.kind==='trout'?35:site.kind==='reedfish'?26:31;
  const groupX=(guideX-body.x)/guideDistance*cruise,groupY=(guideY-body.y)/guideDistance*cruise*.83;
  const predatorDistance=threat?Math.hypot(body.x-threat.x,body.y-threat.y):Infinity;
  const threatRadius=threat?.hunting?131:88;
  const direct=Math.max(0,1-predatorDistance/threatRadius);
  const alarm=Math.max(direct,body.alarm-step*.54,alarmNeighbor*.89-step*.09);
  body.nextAlarm=alarm;
  let ax=(groupX-body.vx)*.86+avoidX*(1+alarm),ay=(groupY-body.vy)*.86+avoidY*(1+alarm);
  if(n){
   const cohesion=.42*(1-alarm*.92),align=1.86*(1-alarm*.72);
   ax+=(nearX/n-body.x)*cohesion+(flowX/n-body.vx)*align;
   ay+=(nearY/n-body.y)*cohesion+(flowY/n-body.vy)*align;
  }
  if(direct>0){
   const radius=Math.max(5,predatorDistance);
   const fx=(body.x-threat.x)/radius,fy=(body.y-threat.y)/radius;
   const flank=Math.sin(i*2.39996+site.phase)*.54;
   const burst=160*direct;
   ax+=(fx-fy*flank)*burst;ay+=(fy+fx*flank)*burst;
  }
  const edgeX=(body.x-site.x)/site.rx,edgeY=(body.y-site.y)/site.ry;
  const brake=(edge)=>Math.sign(edge)*Math.max(0,Math.abs(edge)-.72)*268;
  ax-=brake(edgeX);ay-=brake(edgeY);
  const currentNoise=site.phase+i*.7+time*.82;
  let vx=body.vx+(ax+Math.sin(currentNoise)*5)*step,vy=body.vy+(ay+Math.cos(currentNoise)*5)*step;
  if(world.blocked){
   const route=obstacleHeading(world.blocked,body,vx,vy,28+Math.hypot(vx,vy)*.86);
   if(route){
    const steering=(3.3+route.strength*2.6)*step,speed=Math.max(22,Math.hypot(vx,vy));
    vx+=(route.x*speed-vx)*steering;vy+=(route.y*speed-vy)*steering;
   }
  }
  const speed=Math.hypot(vx,vy),limit=41+alarm*22;
  if(speed>limit){vx*=limit/speed;vy*=limit/speed;}
  body.nextVX=vx;body.nextVY=vy;
 }
 // Updating after every neighbor was read keeps the school independent of
 // the display order and of whether two players share the aquarium view.
 for(const body of fish){
  body.previousX=body.x;body.previousY=body.y;
  body.vx=body.nextVX;body.vy=body.nextVY;body.alarm=body.nextAlarm;
  const newX=Math.max(site.x-site.rx,Math.min(site.x+site.rx,body.x+body.vx*step));
  const newY=Math.max(site.y-site.ry,Math.min(site.y+site.ry,body.y+body.vy*step));
  if(!world.blocked||!world.blocked(newX,newY)){body.x=newX;body.y=newY;}
  else{
   const side=obstacleHeading(world.blocked,body,body.vx,body.vy,23);
   if(side){body.vx=side.x*18;body.vy=side.y*18;}
  }
 }
}

export function tickReefSchools(train,dt,squid=null){
 if(!Number.isFinite(dt)||dt<=0)return;
 const world=reefWorld(train);
 const threat=squid&&!squid.underTube&&!(squid.submergence>.22)&&Number.isFinite(squid.x)&&Number.isFinite(squid.y)
  ?{x:squid.x,y:squid.y,hunting:squid.mode==='windup'||squid.mode==='squeeze'}:null;
 world.accumulator+=Math.min(.1,dt);
 while(world.accumulator+1e-8>=step){
  world.accumulator=Math.max(0,world.accumulator-step);world.clock+=step;
  for(const group of world.groups)steerSchool(group,world,threat);
 }
}

export function reefSchoolPositions(train){
 return reefWorld(train).groups.map(({site,fish})=>({
  x:site.x,y:site.y,rx:site.rx,ry:site.ry,
  fish:fish.map(({x,y,vx,vy,alarm,turning})=>({x,y,vx,vy,alarm,turning})),
 }));
}

function paintFish(c,kind,direction,kick){
 const colors=fishColors[kind],a=direction*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 const orient=([x,y])=>({x:Math.round(x*co-y*si),y:Math.round(x*si+y*co)});
 const shape=(points,color)=>pixelPolygon(c,points.map(orient),color);
 const dot=(x,y,color)=>{
  const p=orient([x,y]);tile(c,p.x,p.y,1,1,color);
 };
 const tail=[-1,0,1,0][kick];
 const slender=kind==='silverfish',large=kind==='trout';
 shape([[-10,0],[-16,-4+tail],[-17,-3+tail],[-16,0],[-16,3+tail],[-17,5+tail],[-14,4+tail],[-10,2]],colors.ink);
 shape([[-10,1],[-15,-2+tail],[-15,1],[-15,3+tail],[-12,2]],colors.fin);
 dot(-16,-3+tail,colors.finEdge);dot(-15,3+tail,colors.finEdge);
 shape([[-7,-1],[-4,-5],[-1,-6],[3,-3],[7,-2],[10,-1],[11,1],[8,3],[3,large?5:4],[-3,4],[-7,3],[-11,2],[-11,0]],colors.ink);
 shape([[-9,0],[-5,-2],[-1,-3],[4,-3],[8,-1],[10,1],[6,3],[1,large?4:3],[-4,2],[-8,2]],colors.shade);
 shape([[-8,0],[-5,-1],[0,-2],[5,-2],[8,0],[6,1],[1,2],[-4,1]],colors.body);
 shape([[-5,-2],[-2,-4],[0,-5],[3,-3],[0,-3]],colors.fin);
 shape([[-2,2],[1,1],[4,2],[1,5],[-2,4]],colors.fin);
 for(const x of [-4,-2,0,2,3])dot(x,-1,colors.back);
 dot(4,2,colors.belly);dot(5,2,colors.belly);dot(7,0,colors.eye);dot(8,0,colors.eye);
 if(!slender){dot(3,0,colors.shade);dot(-3,0,colors.shade);}
 if(large){dot(0,0,'#c18a84');dot(-5,1,colors.body);}
}

export function fishRaster(kind,direction,kick,shadow=false){
 const key=kind+':'+direction+':'+kick+(shadow?':shadow':'');
 if(rasters.has(key))return rasters.get(key);
 const raster=typeof OffscreenCanvas==='function'?new OffscreenCanvas(38,38):document.createElement('canvas');
 raster.width=raster.height=38;
 const c=raster.getContext('2d');
 if(shadow){
  c.drawImage(fishRaster(kind,direction,kick),0,0);
  c.globalCompositeOperation='source-in';
  tile(c,0,0,38,38,'#101f32');
 }else{
  c.translate(19,19);paintFish(c,kind,direction,kick);
 }
 rasters.set(key,raster);
 return raster;
}

export function drawReefLife(c,bounds,time,train){
 const world=reefWorld(train),part=world.accumulator/step,visibleFish=[];
 c.save();c.imageSmoothingEnabled=false;
 for(const {site,fish}of world.groups){
  if(!visible(bounds,site.x,site.y,site.rx+40))continue;
  for(const body of fish){
   const x=body.previousX+(body.x-body.previousX)*part,y=body.previousY+(body.y-body.previousY)*part;
   if(!visible(bounds,x,y,52))continue;
   const a=Math.atan2(body.vy,body.vx),direction=(Math.round(a/(Math.PI/4))+8)%8;
   const kick=Math.floor(time*(7+body.depth*2+body.alarm*3)+body.kick)%4;
   const range=Math.round(38*body.size*(.91+body.depth*.14));
   visibleFish.push({x,y,range,kind:site.kind,direction,kick,depth:body.depth});
  }
 }
 // Seabed lighting is already in place. Reef props and the train are all
 // painted after these casts, so a shoal cannot cast onto the glass or HUD.
 for(const {x,y,range,kind,direction,kick,depth}of visibleFish){
  const shadow=fishRaster(kind,direction,kick,true);
  const w=Math.round(range*(.94+depth*.18)),h=Math.round(w*.68);
  const left=Math.round(x+5+depth*8-w/2),top=Math.round(y+15+depth*14-h/2);
  c.globalAlpha=.10;
  c.drawImage(shadow,left-1,top-1,w+2,h+2);
  c.globalAlpha=.34-depth*.10;
  c.drawImage(shadow,left,top,w,h);
 }
 for(const {x,y,range,kind,direction,kick,depth}of visibleFish){
  c.globalAlpha=.56+depth*.34;
  c.drawImage(fishRaster(kind,direction,kick),Math.round(x-range/2),Math.round(y-range/2),range,range);
 }
 c.restore();
}

export function drawReefWaterMotes(c,bounds,time){
 for(let i=0;i<49;i++){
  const x=6000+(i*313)%2240+Math.sin(time*.27+i)*14;
  const y=-4900+(i*203)%1040+(time*(2+i%3)+i*73)%47;
  if(!visible(bounds,x,y,8))continue;
  c.fillStyle=i%3===0?'#a2c2b653':'#8fb9ae31';
  c.fillRect(Math.round(x),Math.round(y),i%6===0?2:1,1);
 }
}
