// A little seasonal wildlife, not gameplay actors. Bounded view-local groups,
// no persistence, navigation objects or network state. Rendering a split-screen
// second time never advances a flock twice.
import {eastWoodlandTerrain} from './wild-lands-geography.mjs';
import {treeBase,treeStructure,forestTreeForm} from './forest-tree-art.mjs';
import {forestSettings} from './forest-settings.mjs';
import {leafClusterMotion,vegetationWindStrength} from './vegetation-motion.mjs';
import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {drawEasterButterfly} from './woodland-butterfly-art.mjs';
const STEP=.10,MAX_FLOCKS=2,ACTIVE_PAD=200,MAX_PERCHED=4;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sq=(x,y)=>x*x+y*y;
const hash=(a,b)=>{let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
export const EAST_YELLOW_HABITATS=Object.freeze([
 [15700,4780,34],[14840,5310,38],[16100,5120,26],
 [14820,6420,36],[14465,6875,24],[13980,7380,30],
].map(([x,y,count],i)=>Object.freeze({id:i,x,y,count})));
const states=new WeakMap();
const palette=Object.freeze({outline:'#5a492a',dark:'#99702c',apricot:'#eab641',light:'#ffdf71',tail:'#dbad36',vein:'#fff2ad',body:'#5c472a'});
const spriteCache=new Map();
function sprite(phase,heading,flying){
 const p=flying?Math.floor(((phase%(Math.PI*2)+Math.PI*2)%(Math.PI*2))*8/(Math.PI*2)):Math.round(phase*2)%3;
 const h=heading<-.32?-1:heading>.32?1:0;
 const key=[flying,p,h].join(':');let c=spriteCache.get(key);
 if(c)return c;
 const cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(18,14):globalThis.document?.createElement?.('canvas');if(!cv)return null;
 cv.width=18;cv.height=14;c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.translate(9,8);c.scale(.74,.74);
 drawEasterButterfly(c,{x:0,y:0,altitude:0,phase:flying?(p+.5)*Math.PI/4:p*.7,heading:h,flying},palette);
 spriteCache.set(key,cv);return cv;
}
function spawn(site,time){
 const birds=Array.from({length:site.count},(_,i)=>{
  const a=hash(site.id+91,i*13+1)*Math.PI*2,r=25+Math.sqrt(hash(site.id+17,i*23+2))*100;
  const x=site.x+Math.cos(a)*r,y=site.y+Math.sin(a)*r*.67,h=16+hash(site.id+49,i*11+3)*20;
  return {id:i,x,y,h,px:x,py:y,ph:h,vx:-Math.sin(a)*22,vy:Math.cos(a)*17,phase:hash(i,site.id+18)*15,perch:null,rest:0,alarm:0};
 });
 return {site,birds,at:time,seen:time,trees:[],treeAt:-Infinity,stepCount:0};
}
function plantAnchor(tree,i,g,time){
 const shape=treeStructure(tree),crowns=forestTreeForm(tree,shape).crowns;if(!crowns?.length)return null;
 // The lower crown's side, rather than trunk center, gives a real leaf perch.
 const k=i%Math.min(3,crowns.length),[cx,cy,rx,ry]=crowns[k];
 const u=cx+(i%2?1:-1)*rx*.64,v=cy+ry*.22;
 const mv=leafClusterMotion(tree.artSourceX??tree.x,tree.artSourceY??tree.y,time,k,vegetationWindStrength(g)*forestSettings.wind);
 const dx=u+Math.round(mv.x*forestSettings.canopySway),dy=v+Math.round(mv.y*forestSettings.canopySway);
 const base=treeBase(tree),s=tree.size/64;
 return {x:base.x+s*(shape.width*dx+shape.lean*dy),y:base.y,h:-s*shape.height*dy,depth:base.y+1.5};
}
function siteTrees(f,forest,time){
 if(time-f.treeAt<1.25)return;f.treeAt=time;
 const {x,y}=f.site;const best=[];
 for(const t of forest||[]){
  if(t.kind!=='tree'||!t.procedural||t.depleted||t.fallen||t.falling||t.realmPalette==='forbiddenForest'||!Number.isFinite(t.size)||t.size<27)continue;
  const d=sq(t.x-x,t.y-y);if(d>175*175)continue;
  best.push({tree:t,d});
 }
 best.sort((a,b)=>a.d-b.d);f.trees=best.slice(0,4).map(a=>a.tree);
}
function danger(b,players){
 let dx=0,dy=0,alarmed=false;
 for(const p of players){
  const x=b.x-p.x,y=b.y-p.y,attack=!!(p.attack>0||p.dashTime>0||p.swordDash||p.casting||p.charge>0);
  const r=attack?175:p.moving?115:37,d2=sq(x,y);
  if(d2>=r*r)continue;
  const d=Math.max(Math.sqrt(d2),1),force=(1-d/r)*(attack?155:130)+22;
  dx+=x/d*force;dy+=y/d*force;alarmed=true;
 }
 return {dx,dy,alarmed};
}
function advance(f,g,forest,players,time){
 siteTrees(f,forest,time);f.stepCount++;
 const centerX=f.site.x+Math.sin(time*.14+f.site.id)*36,centerY=f.site.y+Math.cos(time*.17+f.site.id)*27;
 const a=f.birds,acc=a.map(b=>{
  const scare=danger(b,players);
  let near=0,vx=0,vy=0,mx=0,my=0,sx=0,sy=0;
  for(const other of a){
   if(other===b||other.perch)continue;
   const dx=other.x-b.x,dy=other.y-b.y,d=sq(dx,dy);if(d>90*90||d<.01)continue;
   near++;vx+=other.vx;vy+=other.vy;mx+=dx;my+=dy;
   if(d<22*22){sx-=dx*44/(d+9);sy-=dy*44/(d+9);}
  }
  let ax=(centerX-b.x)*.22+sx*18+Math.cos(time*1.7+b.phase)*19;
  let ay=(centerY-b.y)*.25+sy*18+Math.sin(time*1.9+b.phase)*17;
  if(near){ax+=(vx/near-b.vx)*.48+mx/near*.18;ay+=(vy/near-b.vy)*.48+my/near*.18;}
  return {ax,ay,scare};
 });
 let resting=a.reduce((n,b)=>n+!!b.perch,0);
 for(let i=0;i<a.length;i++){
  const b=a[i],{ax,ay,scare}=acc[i];b.px=b.x;b.py=b.y;b.ph=b.h;
  b.alarm=scare.alarmed?2.15:Math.max(0,b.alarm-STEP);
  if(b.perch){
   const t=b.perch.tree;
   if(scare.alarmed||b.rest<=0||t.depleted||t.fallen||t.falling){b.perch=null;resting--;b.vx+=scare.dx*.28+12;b.vy+=scare.dy*.28;b.rest=2.5;}
   else {
    const target=plantAnchor(t,b.perch.index,g,time);
    if(target){
     b.x+=(target.x-b.x)*.26;b.y+=(target.y-b.y)*.26;b.h+=(target.h-b.h)*.27;
     if(sq(b.x-target.x,b.y-target.y)<10&&Math.abs(b.h-target.h)<3){b.x=target.x;b.y=target.y;b.h=target.h;b.rest-=STEP;b.perch.landed=true;}
     continue;
    }
    b.perch=null;resting--;
   }
  }
  b.rest=Math.max(0,b.rest-STEP);
  if(!b.alarm&&resting<MAX_PERCHED&&b.rest===0&&f.trees.length&&hash(b.id+f.stepCount*17,f.site.id+40)<.013){
   const candidates=f.trees.filter(t=>!t.depleted&&!t.fallen&&!t.falling&&sq(t.x-b.x,t.y-b.y)<160*160);
   if(candidates.length){const t=candidates[Math.floor(hash(b.id,f.stepCount)*candidates.length)];b.perch={tree:t,index:i%6,landed:false};b.rest=1.6+hash(i,f.stepCount)*3.4;resting++;}
  }
  const dist=Math.sqrt(sq(b.x-f.site.x,b.y-f.site.y));
  // Flight accelerates away from disturbance; habitat attraction eventually
  // brings the group back, never teleports an individual.
  const leash=dist>190?(dist-190)*.65:0,friend=b.alarm?.25:1;
  b.vx=(b.vx+(ax*friend+scare.dx+(f.site.x-b.x)/(dist||1)*leash)*STEP)*.97;
  b.vy=(b.vy+(ay*friend+scare.dy+(f.site.y-b.y)/(dist||1)*leash)*STEP)*.97;
  const speed=Math.hypot(b.vx,b.vy),max=b.alarm?74:43,min=b.alarm?21:11;
  if(speed>max){b.vx*=max/speed;b.vy*=max/speed;}else if(speed<min){b.vx+=Math.cos(b.phase+time*.9)*4;b.vy+=Math.sin(b.phase+time*.9)*4;}
  b.x+=b.vx*STEP;b.y+=b.vy*STEP;
  const targetH=(b.alarm?38:22)+Math.sin(time*2.1+b.phase)*10;
  b.h+=(targetH-b.h)*.19;
 }
}
const inView=(b,x,y,pad=0)=>x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
function eligible(g,bounds,dark,weather){
 const d=g.trainTest?.design;
 return !!d?.wildLands&&!d.activeRoom&&!g.trainTest.wildLandsOverview&&!expeditionReality(g)&&dark<.32&&!(weather?.rain>.27||weather?.snow>.03)&&bounds.right>=13200&&bounds.left<=16500&&bounds.bottom>=3900&&bounds.top<=7950;
}
export function eastYellowButterflySubjects(g,bounds,forest,dark=0,weather=null){
 if(!eligible(g,bounds,dark,weather))return [];
 const time=g.time||0;let state=states.get(g);if(!state||time<state.time){state={time,flocks:new Map()};states.set(g,state);}state.time=time;
 const centerX=(bounds.left+bounds.right)*.5,centerY=(bounds.top+bounds.bottom)*.5;
 const sites=EAST_YELLOW_HABITATS.filter(s=>inView(bounds,s.x,s.y,ACTIVE_PAD)&&eastWoodlandTerrain(s.x,s.y)==='forest')
  .sort((a,b)=>sq(a.x-centerX,a.y-centerY)-sq(b.x-centerX,b.y-centerY)).slice(0,MAX_FLOCKS);
 if(!sites.length)return [];
 const players=(g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.trainRide&&!p.swimming&&!p.nothingDesktop&&!expeditionReality(g,p)&&!expeditionRoom(g,p));
 const result=[];
 for(const site of sites){
  let f=state.flocks.get(site.id);
  if(!f){
   if(state.flocks.size>=MAX_FLOCKS){
    const oldest=[...state.flocks.values()].filter(o=>o.seen!==time).sort((a,b)=>a.seen-b.seen)[0];if(!oldest)continue;state.flocks.delete(oldest.site.id);
   }
   f=spawn(site,time);state.flocks.set(site.id,f);
  }
  if(time-f.seen>1){f.at=time;for(const b of f.birds){b.px=b.x;b.py=b.y;b.ph=b.h;}}
  f.seen=time;let n=0;
  while(time-f.at>=STEP&&n++<2){f.at+=STEP;advance(f,g,forest,players,f.at);}
  if(time-f.at>STEP*2)f.at=time;
  const alpha=clamp((time-f.at)/STEP,0,1);
  for(const b of f.birds){
   const x=b.px+(b.x-b.px)*alpha,y=b.py+(b.y-b.py)*alpha,h=b.ph+(b.h-b.ph)*alpha;
   if(!inView(bounds,x,y-h,16))continue;
   const landed=!!b.perch?.landed,phase=time*(landed?1.7:22)+b.phase,heading=clamp(b.vx/35,-1,1);
   const target=landed?plantAnchor(b.perch.tree,b.perch.index,g,time):null;
   const paintX=target?.x??x,paintY=target?target.y-target.h:y-h;
   result.push({depth:target?.depth??y,x:paintX,y:paintY,butterflyFlock:true,courtPaint(c){
    const stamp=sprite(phase,heading,!landed);
    if(stamp)c.drawImage(stamp,Math.round(paintX)-9,Math.round(paintY)-8);
    else drawEasterButterfly(c,{x:paintX,y:paintY,altitude:0,phase,heading,flying:!landed},palette);
   }});
  }
 }
 return result;
}
// Focused QA access only; nothing goes into the world save or actor lists.
export function inspectEastYellowButterflies(g){
 const state=states.get(g);return state?[...state.flocks.values()].map(f=>({site:f.site,steps:f.stepCount,birds:f.birds.map(b=>({x:b.x,y:b.y,h:b.h,vx:b.vx,vy:b.vy,alarm:b.alarm,perched:!!b.perch?.landed,targetTree:b.perch?.tree?.id||null}))})):[];
}
