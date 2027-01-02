import {LEFT_NEIGHBOR_BALL_KEY} from './maple-yard-layout.mjs';
import {earlyBirdLayout,earlyBirdBlocked} from './early-bird-layout.mjs';
import {businessPlan} from './maple-businesses.mjs';
import {makeLots,lotBlocked,yardRaisedHeight} from './maple-court-lots.mjs';
import {furnitureHeight} from './house-design.mjs';
import {carBlocks} from './car-surface.mjs';
import {wagonBlocks} from './maple-wagon.mjs';
import {cottagePlan} from './maple-court-cottage.mjs';
import {sectionBlocked} from './structure-sections.mjs';
import {WILD_HOMESTEAD as home} from './overlook-maze-layout.mjs';
import {mapleRiverSurface,mapleRiverBridgeAt} from './maple-north-river.mjs';
import {creekArchBounds,creekDeckHeight,creekRailBlocked,makeCreekRocks,creekRockBlocked} from './maple-creek-features.mjs';
import {PARK_SHIFT,PARK_CARS} from './maple-park-layout.mjs';

// Reference coordinates follow the 245 x 327 street plan. Extend the north
// lots to fit the real editable house, keeping its board in world coordinates.
export const unit=14;
export const X=x=>home.x+(x-141)*unit,Y=y=>home.y+854+(y-64)*unit;
export const court={left:X(0),top:home.y-810,right:X(245),bottom:Y(327)};
export const onCourt=t=>!!t?.finalGame?.neighborhood&&!t.finalGame.opened&&!t.design.activeRoom;
export const homes=[
 [68,26,52,34,1],[196,-17+PARK_SHIFT,31,31,2],
 [215,106,23,32,3],[214,155,26,28,0],
 [97,243,28,23,1],[128,241,22,30,3],
 [20,255,28,32,2],[13,169,21,27,0]
];
export const cars=[...PARK_CARS.map(([x,y])=>[x,y,0]),[27.7,32,0],[83,204.65,-Math.PI/2],[55.42,265,Math.PI-.04]];
export const poles=[[-72,52],[42,52],[88,52],[165,58],[188,96],[186,152],[161,201],[74,223],[75,309],[75,401]];
import {woodland,bells} from './maple-woodland.mjs';
const treeSites=[[9,-44],[9,-31],[44,-49],[57,-42],[68,-47],[92,-42],[101,-30],[47,-16],[61,-12],[84,-22],[98,-9],[184,-39],[194,-29],[211,-42],[229,-32],[236,-12],[185,-9],[219,-8],[8,23],[6,44],[10,80],[11,111],[14,123],[19,135],[6,197],[22,194],[8,224],[8,288],[5,302],[85,273],[91,281],[103,276],[113,310],[223,76],[231,63],[216,87],[197,102],[199,189],[9,13],[106,14],[180,16],[230,9],[235,38],[236,99],[236,147],[189,185],[177,190],[162,208],[43,119],[47,124],[52,139],[71,154],[87,139],[81,136],[82,81],[88,82],[109,84],[118,95],[145,96],[155,122],[147,134],[140,142],[99,176],[84,181],[75,177],[102,192],[124,193],[140,180],[43,248],[39,264],[44.6,295,170,'pine'],[87,311],[110,319],[118,287],[160,239],[174,215],[218,229],[231,246],[206,255],[200,266],[235,265],[195,282],[213,310],[192,314],[200,320]];
export const creek=[[325,111],[250,165],[235,188],[221,199],[188,213],[178,224],[176,237],[177,250],[174,261],[161,276],[156,287],[156,301],[161,315],[171,332],[190,405]];
export const bridge=[156,297,26,9];
export const mapleCreekBridge=creekArchBounds(X,Y,unit,bridge);
export const mapleBridgeHeight=(x,y)=>creekDeckHeight(mapleCreekBridge,x,y);
export const mapleCreekRocks=makeCreekRocks(creek,X,Y,creekSurface);
export const parkChess={x:X(96),y:Y(159),chairs:[-1,1].map(side=>({
 id:'park-chess:'+side,x:X(96)+side*23,y:Y(159)+6,base:Y(159),side,chess:true
}))};
export const play=[[58,94,6,1.4],[59,103,13,3.6],[132,122,13,3.6],[128,168,6,1.4],[102,103,6,1.4]];
export const earlyBird=earlyBirdLayout(X,Y);
export const seats=play.flatMap(([x,y,w,h])=>[-1,1].map(side=>{
 const swing=x===59||x===132;
 return {id:x+':'+side,side,frame:x,swing,x:X(x)+side*(swing?(w*unit/2-16)*.48:19),
  y:Y(y)+h*unit/2+14,base:Y(y),
  approach:{x:X(x)+side*(swing?(w*unit/2-16)*.48:19),y:Y(y)+(swing?-36:22)}};
})).concat(parkChess.chairs,earlyBird.seats);
export function offCourt(x,y,r=0){
 return x< court.left+r||x>court.right-r||y<court.top+r||y>court.bottom-r;
}
export const cottages=homes.map(([x,y,w,h,style],index)=>{
 const cx=X(x),front=Y(y+h/2),left=X(x-w/2),right=X(x+w/2),top=Y(y-h/2);
 return cottagePlan({left,top,right,front,index,style,turn:[0,0,1,1,2,2,3,3][index]});
});
export const businesses=cottages.map(businessPlan);
export const lots=makeLots(X,Y,unit,cottages);
export const trees=treeSites.concat(woodland,[[88,286,142,'oak'],[103,286,132,'maple'],[100,307,146,'oak']]).filter(([u,v])=>mapleRiverSurface(X(u),Y(v))==="grass"&&!mapleRiverBridgeAt(X(u),Y(v))&&!lots.some(l=>X(u)>l.left-32&&X(u)<l.right+32&&Y(v)>l.top-32&&Y(v)<l.bottom+32)).concat([[220,28,142,'oak'],[160,213,138,'maple'],[164,225,152,'oak'],[158,247,128,'birch']]);
export const yardSeats=lots.flatMap(l=>l.chairs);
// Keep mutable sections out of the shared layouts and the editable home.
export const yardBroken=(g,f)=>!!g.trainTest?.finalGame?.courtDamage?.[f?.yardKey]?.destroyed;
export const poleBroken=(g,i)=>!!g.trainTest?.finalGame?.courtDamage?.['pole:'+i]?.destroyed;
const instances=new WeakMap();
export function courtStructures(state){
 if(!state)return {cottages,lots};
 let model=instances.get(state);
 if(!model){
  model={walls:[],doors:[],furniture:[]};
  model.cottages=cottages.map(b=>{
   const copy=group=>b[group].map((shape,i)=>{
    const courtKey='plans-v2:'+b.index+':'+group+':'+i;
    const asset={...shape,surfaceItems:shape.surfaceItems?.map(item=>({...item})),courtKey,...state.courtDamage?.[courtKey]};
    model[group].push(asset);
    return asset;
   });
   return {...b,doors:copy('doors'),walls:copy('walls'),furniture:copy('furniture')};
  });
  model.lots=lots.map(l=>({...l,fences:l.fences.map((shape,i)=>{
   const courtKey='fence:'+l.index+':'+(shape.layoutIndex??i);
   const fence={...shape,courtKey,...state.courtDamage?.[courtKey]};
   model.walls.push(fence);
   return fence;
  })}));
  // Keep the original job and chair identities. Only the damage proxies are mutable.
  function fixture(courtKey,kind,cx,cy,w,h,prop){
   const asset={courtKey,kind,x:cx-w/2,y:cy-h/2,w,h,prop,fixture:true,...state.courtDamage?.[courtKey]};
   model.furniture.push(asset);
   return asset;
  }
  model.poles=poles.map(([x,y],i)=>fixture('pole:'+i,'utilityPole',X(x),Y(y),18,18));
  for(const l of model.lots){
   l.fixtures=l.props.filter(f=>f.kind!=='chalk'&&f.yardKey!==LEFT_NEIGHBOR_BALL_KEY).map(f=>
    fixture(f.yardKey,f.kind,f.cx,f.cy,f.w||24,f.h||16,f));
  }
  instances.set(state,model);
 }
 return model;
}
export const inCottage=(b,p)=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.front;
export function doorNear({entry,rear},p){
 return nearOpening(entry,p)||!!rear&&nearOpening(rear,p);
}
function nearOpening(e,p){
 const dx=p.x-e.x,dy=p.y-e.y;
 return Math.abs(dx*e.ny-dy*e.nx)<36&&Math.abs(dx*e.nx+dy*e.ny)<52;
}
export function doorstep({entry:e},out,side=0){
 return {x:e.x+e.nx*out+e.ny*side,y:e.y+e.ny*out-e.nx*side};
}
export function makeCourtCars(){
 const fleet=cars.map(([x,y,heading],i)=>({courtCar:true,id:'court-car-'+i,x:X(x),y:Y(y),w:72,h:144,
  heading,sink:0,wheelRotation:0,wheelAngle:0,seats:{}}));
 for(const [kind,x,y,heading] of [
  ['pickup',121,58.85,-Math.PI/2],['pickup-red',184,169,-Math.PI/2],
  // Leave space along the driver side for the exit point and player radius.
  ['time-machine',215,127.3,-Math.PI/2],['rv',183.5,9.5+PARK_SHIFT,0]
 ]){
  fleet.push({...fleet[0],kind,id:'court-'+kind,x:X(x),y:Y(y),heading,
   w:kind==='rv'?96:80,h:kind==='rv'?208:kind==='time-machine'?144:160,seats:{}});
 }
 return fleet;
}
const parked=makeCourtCars();
export function courtYardSupport(g,x,y){
 if(!onCourt(g.trainTest))return 0;
 const st=g.trainTest.finalGame;
 for(const lot of courtStructures(st).lots){
  if(x<lot.left||x>lot.right||y<lot.top||y>lot.bottom)continue;
  let top=0;
  for(const f of lot.fixtures||[])if(!f.destroyed&&x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)top=Math.max(top,yardRaisedHeight(f));
  for(const f of courtStructures(st).cottages[lot.index]?.furniture||[])if(!f.destroyed&&['chair','table','bench'].includes(f.kind)&&x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h&&sectionBlocked(f,x,y,.1))top=Math.max(top,furnitureHeight(f));
  return top;
 }
 return 0;
}
export function courtRaisedActorDepth(g,a,depth=a.y){
 if(!onCourt(g.trainTest)||!((a.groundHeight||0)+(a.jumpHeight||0)))return depth;
 const elevation=(a.groundHeight||0)+(a.jumpHeight||0),st=g.trainTest.finalGame;
 for(const l of courtStructures(st).lots){
  if(a.x<l.left||a.x>l.right||a.y<l.top||a.y>l.bottom)continue;
  for(const f of l.fixtures||[]){const top=yardRaisedHeight(f);if(top&&!f.destroyed&&elevation>=top&&a.x>=f.x&&a.x<f.x+f.w&&a.y>=f.y&&a.y<f.y+f.h)depth=Math.max(depth,f.y+f.h+.01);}
  for(const f of courtStructures(st).cottages[l.index]?.furniture||[]){const top=['chair','table','bench'].includes(f.kind)?furnitureHeight(f):0;if(top&&!f.destroyed&&elevation>=top&&a.x>=f.x&&a.x<f.x+f.w&&a.y>=f.y&&a.y<f.y+f.h)depth=Math.max(depth,f.y+f.h+.01);}
 }
 return depth;
}
export function courtBlocked(wx,wy,r=0,vehicles=parked,from=null,state=null,height=0,flying=false,projectile=false){
 if(offCourt(wx,wy,r))return true;
 const under=from?.swimming&&!from.trainDeck&&!from.jumpHeight&&!from.wingHover&&!from.broomMount;
 const b=mapleCreekBridge,bridgeWet=under&&Math.abs(wy-b.y)<=b.h/2+r+5&&Math.abs(wx-b.x)<=b.w/2+r&&creekSurface(wx,wy)!=='grass';
 // The elevated handrails are not walls across the creek. Keep the masonry
 // abutments solid and all authored rock footprints intact for swimmers.
 if(bridgeWet&&!mapleCreekUnderpass(wx,wy,r))return true;
 if((!bridgeWet&&creekRailBlocked(b,wx,wy,r,height,from))||creekRockBlocked(mapleCreekRocks,wx,wy,r,height,from))return true;
 if((from?.mapleWest??state?.western)&&state?.mapleTeams){
  const stableX=X(117),stableY=Y(280),near=(v,d)=>Math.hypot(wx-v.x,wy-v.y)<r+d;
  if(Math.abs(wx-stableX)<88+r&&wy>stableY-45-r&&wy<stableY+8+r)return true;
  if(state.mapleTeams.horses.some(h=>h.id!==from?.mapleHorseId&&
     !(h.wagonId&&h.wagonId===from?.mapleWagonId)&&near(h,12)))return true;
  if(state.mapleTeams.wagons.some(w=>wagonBlocks(w,wx,wy,r,height,from)))return true;
 }
 const x=(wx-home.x)/unit+141,y=(wy-home.y-854)/unit+64,p=r/unit;
 const inside=([a,b,w,h])=>Math.abs(x-a)<w/2+p&&Math.abs(y-b)<h/2+p;
 if((from?.mapleWest??state?.western)?inside([29,299,14,10]):earlyBirdBlocked(earlyBird,wx,wy,r,from,height))return true;
 const mount=from?.broomMount,clearsFence=!projectile&&(flying||height>=32&&(from?.wingHover||mount&&(mount.kind!=='astral-steed'||mount.longJump)));
 if(courtStructures(state).lots.some(l=>lotBlocked(l,wx,wy,r,from?.mapleWest??state?.western,height,clearsFence)))return true;
 if(bells.some(([u,v,,i])=>Math.abs(x-u)<p+(i===3?1.45:.85)&&Math.abs(y-v)<p+.54))return true;
 if(play.some(inside))return true;
 if(Math.abs(wx-parkChess.x)<14+r&&Math.abs(wy-parkChess.y)<9+r)return true;
 const west=from?.mapleWest??state?.western;
 for(const b of west?businesses:courtStructures(state).cottages){
  if(wx<=b.left-r||wx>=b.right+r||wy<=b.top-r||wy>=b.front+(b.porch?.h||0)+r)continue;
  const blocked=shape=>shape.kind==='shower'?showerBlocked(shape,wx,wy,r):sectionBlocked(shape,wx,wy,Math.max(r,.001));
  if(b.walls.some(blocked)||b.furniture.some(f=>blocked(f)&&(!['chair','table','bench'].includes(f.kind)||!furnitureHeight(f)||height<furnitureHeight(f))))return true;
 }
 for(const v of vehicles){
  if(v.kind==='time-machine'?!!west!==!!v.mapleWest:west)continue;
  if(from?.launchVehicle===v.id&&v.id!=null)continue;
  if(carBlocks(v,wx,wy,r,height,from))return true;
 }
 for(const [i,[a,b]] of poles.entries())if(!state?.courtDamage?.["pole:"+i]?.destroyed&&(x-a)**2+(y-b)**2<(p+.65)**2)return true;
 for(const [a,b] of trees){
  if((from?.mapleWest??state?.western)&&Math.hypot(X(a)-X(117),Y(b)-Y(280))<125)continue;
  if((x-a)**2+(y-b)**2<(p+.65)**2)return true;
 }
 return false;
}
// The native arch's 23px end piers are solid; the wet central channel has
// water beneath its raised deck. r expands the entry band but clears piers.
export function mapleCreekUnderpass(x,y,r=0){
 const b=mapleCreekBridge,left=b.x-b.w/2,right=b.x+b.w/2;
 return Math.abs(y-b.y)<=b.h/2+r+5&&x-r>=left+23&&x+r<=right-23&&creekSurface(x,y)!=='grass';
}
export function mapleBridgeSwimmerDepth(p,depth){
 return p.swimming&&!p.trainDeck&&!p.jumpHeight&&mapleCreekUnderpass(p.x,p.y,8)?
  Math.min(depth,mapleCreekBridge.y-mapleCreekBridge.h/2-1.01):depth;
}
export const onCourtBridge=(x,y,r=0)=>Math.abs(y-Y(bridge[1]))<=bridge[3]*unit/2-r&&Math.abs(x-X(bridge[0]))<=bridge[2]*unit/2+r;
export function creekSurface(x,y){
 if(x<X(129)||y<Y(110))return 'grass';
 const d=creekDistance(x,y);
 return d>7*unit?'grass':d>5*unit?'shallow':'water';
}
export function courtWater(x,y){
 if(onCourtBridge(x,y)||mapleRiverBridgeAt(x,y))return 'grass'; const north=mapleRiverSurface(x,y);return north==='grass'?creekSurface(x,y):north;
}
export function creekDistance(wx,wy){
 const x=(wx-X(0))/unit,y=(wy-Y(0))/unit;
 let best=Infinity;
 for(let i=1;i<creek.length;i++){
  const [a,b]=creek[i-1],[c,d]=creek[i],dx=c-a,dy=d-b;
  const u=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  best=Math.min(best,(x-a-u*dx)**2+(y-b-u*dy)**2);
 }
 return Math.sqrt(best)*unit;
}

export function visitingCottage(g,p){
 if(!onCourt(g.trainTest))return;
 return (p.mapleWest?businesses:courtStructures(g.trainTest.finalGame).cottages).find(b=>inCottage(b,p)||
  b.porch&&p.x>b.left&&p.x<b.right&&p.y>=b.front&&p.y<b.front+b.porch.h+20);
}

// West-facing bypass door slides north behind the fixed glass.
export function showerBlocked(f,x,y,r){
 if(f.destroyed)return false;
 const u=x-f.x,v=y-f.y;
 if(u<=-r||v<=-r||u>=f.w+r||v>=f.h+r)return false;
 return u>f.w-4-r||v<4+r||v>f.h-4-r||u<4+r&&v<f.h*(1-.5*(f.slide||0))+r;
}
