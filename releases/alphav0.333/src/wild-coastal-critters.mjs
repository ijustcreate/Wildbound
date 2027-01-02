import {TWILIGHT_LIGHTHOUSE} from './wildbound-twilight-edge.mjs';
import {lighthouseShoreRadius,twilightLighthouseSurface} from './wildbound-twilight-lighthouse.mjs';
import {sandpiperHomes,tickSandpiper,drawSandpiper} from './sandpiper-coast.mjs';
import {MAPLE_NORTH_RIVER} from './maple-north-river.mjs';
import {onCourt,courtWater,X,Y,offCourt,onCourtBridge,courtBlocked,creek} from './maple-court.mjs';
import {courtMaterial} from './maple-ground.mjs';
import {drawBeachGull} from './beach-art.mjs';
import {tickPelicanFlight,pelicanShadow} from './pelican-flight.mjs';
import {drawCoastalCritter,tickCoastalCritter} from './coastal-critters.mjs';
import {LAND_OUTLINE,PORTAL_ISLAND,wildLandsCoastDistance,wildLandsOpenOcean,wildLandsPathAt} from './wild-lands-geography.mjs';
import {TIDEGLASS_COASTLINES,tideglassEdge,tideglassIntersects,tideglassOcean,tideglassPathDistance} from './tideglass-layout.mjs';
import {wildHash,wildLandsGround,wildLandsSurface,wildLandsSurfaceAt} from './wild-lands-world.mjs';

const CELL=512, WAKE_RADIUS=980, MAX_ACTIVE=24, MAX_RELEASED=12, MAX_SHOREBIRDS=4;
const LIVE_SECONDS=360, MOVE_STEP=1/15;
const CARDINALS=[[8,0],[-8,0],[0,8],[0,-8]];
const shoreCells=new Map(), runtime=new WeakMap();
const cellKey=(x,y)=>`${x},${y}`;
const active=g=>g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.wildLandsOverview;

// The playable Maple overlay replaces the underlying ocean in BOTH eras.
// Keep coastal shoals in their original world; only locally released fish
// may occupy the actual Maple creek. The visible creek has finite bounds.
export function mapleFishHabitat(x,y){
 const margin=12;
 const north=MAPLE_NORTH_RIVER,inNorth=x>=north.left+margin&&x<=X(245)-margin&&y>=north.top+margin&&y<=north.bottom-margin; if(!inNorth&&(x<X(129)+margin||x>X(320)-margin||y<Y(110)+margin||y>Y(400)-margin))return false;
 return [-margin,0,margin].every(dx=>[-margin,0,margin].every(dy=>courtWater(x+dx,y+dy)==='water'));
}
// The town overlays unrelated Wild Lands geography. Ground crabs may
// inhabit only the visible creek or ornamental pond's grass/shallow banks.
const BANK_PROBES=[[24,0],[-24,0],[0,24],[0,-24],[17,17],[-17,17],[17,-17],[-17,-17]];
export function mapleCrabHabitat(x,y){
 if(offCourt(x,y,10)||onCourtBridge(x,y,4))return false;
 const surface=courtWater(x,y);
 if(surface==='water'||surface==='grass'&&courtMaterial(x,y)!=='grass'||courtBlocked(x,y,4))return false;
 const other=surface==='grass'?'shallow':'grass';
 return BANK_PROBES.some(([dx,dy])=>courtWater(x+dx,y+dy)===other);
}
function mapleCrabHomes(){
 const homes=[];
 const centers=[[X(168.5),Y(43.5)],...[2,4,7,10,13].map(i=>[X(creek[i][0]),Y(creek[i][1])])];
 for(const [i,[cx,cy]] of centers.entries()){
  let spot=null,best=Infinity;
  for(let dy=-144;dy<=144;dy+=16)for(let dx=-144;dx<=144;dx+=16){
   const x=cx+dx,y=cy+dy,d=Math.hypot(dx,dy);
   if(d>=best||homes.some(a=>Math.hypot(a.x-x,a.y-y)<60)||!mapleCrabHabitat(x,y))continue;
   spot={x,y};best=d;
  }
  if(spot)homes.push({...animal('crab','maple-bank-crab:'+i,spot.x,spot.y,wildHash(i+191,47)),mapleCrab:true});
 }
 return homes;
}
const activeFish=(t,a)=>a.kind!=='fish'||(onCourt(t)?a.mapleFish===true&&mapleFishHabitat(a.x,a.y):!a.mapleFish);
const activeCrab=(t,a)=>a.kind!=='crab'||(onCourt(t)?a.mapleCrab===true&&mapleCrabHabitat(a.x,a.y):!a.mapleCrab);
const activeCoastal=(t,a)=>activeFish(t,a)&&activeCrab(t,a);
const crabDestination=(t,a,x,y)=>onCourt(t)?a.mapleCrab===true&&mapleCrabHabitat(x,y):!a.mapleCrab&&wildCoastalHabitat(t.design,'crab',x,y);
const fishDestination=(t,a,x,y)=>onCourt(t)?a.mapleFish===true&&mapleFishHabitat(x,y):
 !a.mapleFish&&wildCoastalHabitat(t.design,'fish',x,y);

// Use the authored world coastline, including the outer island. A river or
// lake can be deep too, but cannot contribute an ocean home.
function indexShoreSites(){
 if(shoreCells.size)return;
 const original=[LAND_OUTLINE,PORTAL_ISLAND].map(outline=>outline.map(([x,y])=>[x*16000,y*9600]));
 for(const [island,points] of [...original,...TIDEGLASS_COASTLINES].entries()){
  for(const [edge,[ax,ay]] of points.entries()){
   const [bx,by]=points[(edge+1)%points.length],length=Math.hypot(bx-ax,by-ay);
   const tx=(bx-ax)/length,ty=(by-ay)/length,count=Math.max(1,Math.round(length/340));
   for(let i=0;i<count;i++){
    const id=`${island}-${edge}-${i}`,random=wildHash(edge+island*41,i+13);
    const distance=(i+.35+random*.3)*length/count,x=ax+tx*distance,y=ay+ty*distance;
    const key=cellKey(Math.floor(x/CELL),Math.floor(y/CELL));
    if(!shoreCells.has(key))shoreCells.set(key,[]);
    shoreCells.get(key).push({id,x,y,tx,ty,random});
   }
  }
 }
}

function lighthouseCrabHabitat(d,x,y){
 const dx=x-TWILIGHT_LIGHTHOUSE.x,dy=y-TWILIGHT_LIGHTHOUSE.y;
 if(Math.abs(dx)>255||Math.abs(dy)>230)return false;
 const radius=lighthouseShoreRadius(dx,dy),surface=twilightLighthouseSurface(x,y);
 return radius>=.80&&radius<1.15&&(surface==='grass'||surface==='shallow')&&wildLandsSurfaceAt(d,x,y)===surface;
}
function lighthouseCrabHomes(d){
 const {x,y}=TWILIGHT_LIGHTHOUSE,homes=[];
 // Three stable homes along different island beach arcs, away from the dock,
 // tower plinth and entrance path. Restrained local wildlife, not new mobs.
 for(const [i,[dx,dy]] of [[-176,74],[-38,165],[115,96]].entries()){
  const angle=Math.atan2((dy-5)/178,(dx+27)/188);
  for(const r of [.92,.98,1.04,.85]){
   const px=x-27+188*r*Math.cos(angle),py=y+5+178*r*Math.sin(angle);
   if(!lighthouseCrabHabitat(d,px,py))continue;
   homes.push({...animal('crab','lighthouse-crab-'+i,px,py,wildHash(i+320,74)),lighthouseCrab:true});break;
  }
 }
 return homes;
}
export function wildCoastalHabitat(d,kind,x,y){
 if(d?.wildLands&&!d.activeRoom&&kind==='crab'&&lighthouseCrabHabitat(d,x,y))return true;
 if(!d?.wildLands||d.activeRoom||x<12||y<12||x>d.width-12||y>d.height-12)return false;
 const tideglass=tideglassIntersects(x-1,y-1,x+1,y+1);
 const ocean=wildLandsOpenOcean(x,y)&&(!tideglass||tideglassOcean(x,y)),surface=wildLandsSurface(d,x,y);
 if(kind==='fish'){
  return ocean&&surface==='water'&&wildLandsSurfaceAt(d,x,y)==='water'&&CARDINALS.every(([dx,dy])=>
   wildLandsSurface(d,x+dx,y+dy)==='water'&&wildLandsSurfaceAt(d,x+dx,y+dy)==='water');
 }
 if((kind!=='crab'&&kind!=='sandpiper')||wildLandsGround(d,x,y)!=='beach'||wildLandsPathAt(x,y)||tideglass&&tideglassPathDistance(x,y)<32)return false;
 const range=kind==='sandpiper'?72:145;
 const nearCoast=tideglass&&Math.abs(tideglassEdge(x,y))<=range||wildLandsCoastDistance(x,y)<=range;
 if(!nearCoast)return false;
 if(kind==='sandpiper'){
  // Wet swash only: at most 24 px from real land/shallow boundary. Never inland lakes.
  const other=surface==='grass'?'shallow':surface==='shallow'?'grass':null;
  if(!other||surface==='shallow'&&!ocean||wildLandsSurfaceAt(d,x,y)!==surface)return false;
  return [[18,0],[-18,0],[0,18],[0,-18],[16,16],[-16,16],[16,-16],[-16,-16]].some(([dx,dy])=>
   wildLandsSurface(d,x+dx,y+dy)===other&&wildLandsSurfaceAt(d,x+dx,y+dy)===other&&(other!=='shallow'||wildLandsOpenOcean(x+dx,y+dy)));
 }
 return ocean?surface==='shallow'&&wildLandsSurfaceAt(d,x,y)==='shallow':surface==='grass'&&wildLandsSurfaceAt(d,x,y)==='grass';
}

function fieldFor(t){
 let field=runtime.get(t);
 if(field?.design!==t.design){
  field={design:t.design,animals:[],releases:[],homeCache:new Map(),refreshAt:0,elapsed:0};
  runtime.set(t,field);
 }
 return field;
}

function animal(kind,id,x,y,random){
 return {kind,id,x,y,homeX:x,homeY:y,phase:random*Math.PI*2,faceX:random<.5?-1:1,faceY:0,variant:Math.floor(random*3)};
}

function shoreHomes(d,site){
 const {id,x,y,tx,ty,random}=site;
 const position=(out,along=0)=>({x:x+ty*out+tx*along,y:y-tx*out+ty*along});
 const result=[];
 const fill=(kind,offsets,along=0,suffix='')=>{
  for(const distance of offsets){
   const p=position(distance,along);
   if(!wildCoastalHabitat(d,kind,p.x,p.y))continue;
   result.push(animal(kind,`${id}:${kind}${suffix}`,p.x,p.y,random));
   break;
  }
 };
 fill('crab',[-28,-52,22,-72,58]);
 fill('fish',[164+random*78,258,312,116]);
 if(random>.68)fill('fish',[184,262,330],57,'2');
 result.push(...sandpiperHomes(site,(x,y)=>wildCoastalHabitat(d,'sandpiper',x,y)));
 if(!result.length)return result;
 if(random>.45)result.push({...animal('gull',`${id}:gull`,x,y,random),tx,ty});
 if(random>.81){
  const p=position(106);
  result.push({...animal('pelican',`${id}:pelican`,p.x,p.y,random),tx,ty,hp:1,moving:true,animationAction:'fly'});
 }
 return result;
}

function refresh(t,field,players){
 indexShoreSites();
 const caught=t.wildCoastalCaught||{};
 for(const id of Object.keys(caught))if(caught[id]<=t.time)delete caught[id];
 const activeSites=new Set();
 for(const p of players){
  for(let cy=Math.floor((p.y-WAKE_RADIUS)/CELL);cy<=Math.floor((p.y+WAKE_RADIUS)/CELL);cy++){
   for(let cx=Math.floor((p.x-WAKE_RADIUS)/CELL);cx<=Math.floor((p.x+WAKE_RADIUS)/CELL);cx++){
    for(const site of shoreCells.get(cellKey(cx,cy))||[]){
     if(Math.hypot(site.x-p.x,site.y-p.y)<WAKE_RADIUS)activeSites.add(site);
    }
   }
  }
 }
 const old=new Map(field.animals.map(a=>[a.id,a]));
 const near=a=>Math.min(...players.map(p=>Math.hypot(p.x-a.homeX,p.y-a.homeY)));
 const candidates=[];
 if(players.some(p=>Math.hypot(p.x-TWILIGHT_LIGHTHOUSE.x,p.y-TWILIGHT_LIGHTHOUSE.y)<WAKE_RADIUS+250)){
  if(!field.homeCache.has('lighthouse-crabs'))field.homeCache.set('lighthouse-crabs',lighthouseCrabHomes(t.design));
  for(const home of field.homeCache.get('lighthouse-crabs'))if(!(caught[home.id]>t.time)&&near(home)<WAKE_RADIUS)candidates.push({home,distance:near(home)});
 }
 for(const site of activeSites){
  if(!field.homeCache.has(site.id))field.homeCache.set(site.id,shoreHomes(t.design,site));
  for(const home of field.homeCache.get(site.id)){
   if(caught[home.id]>t.time)continue;
   const distance=near(home);
   if(distance<WAKE_RADIUS)candidates.push({home,distance});
  }
 }
 if(onCourt(t)){
  if(!field.homeCache.has('maple-crabs'))field.homeCache.set('maple-crabs',mapleCrabHomes());
  for(const home of field.homeCache.get('maple-crabs'))if(!(caught[home.id]>t.time)&&near(home)<WAKE_RADIUS)candidates.push({home,distance:near(home)});
 }
 const sorted=candidates.filter(({home})=>activeCoastal(t,home)).sort((a,b)=>a.distance-b.distance),regular=sorted.filter(({home})=>home.kind!=='sandpiper').slice(0,MAX_ACTIVE),pipers=onCourt(t)?[]:sorted.filter(({home})=>home.kind==='sandpiper').slice(0,MAX_SHOREBIRDS);
 field.animals=[...regular,...pipers].filter(({home})=>!onCourt(t)||home.kind!=='fish').map(({home})=>old.get(home.id)||{...home});
}

function moveBird(a,time){
 const t=time*(a.kind==='gull'?.20:.14)+a.phase,along=Math.sin(t)*82,off=Math.sin(t*.7)*31;
 const x=a.homeX+a.tx*along+a.ty*off,y=a.homeY+a.ty*along-a.tx*off;
 a.faceX=x-a.x||a.faceX;a.faceY=y-a.y||a.faceY;a.x=x;a.y=y;
 a.flightHeight=a.kind==='gull'?36+Math.sin(t*1.7)*9:24+Math.sin(t*1.3)*8;
}

/** Birds are visible continuous movers; only ground walkers use ambient cadence. */
export function tickWildCoastalPelicans(g,dt){
 const t=g.trainTest;
 if(!active(g))return;
 const field=fieldFor(t);
 // Flight uses the normal simulation tick, not the crab/fish cadence.
 const flyers=field.animals.filter(a=>a.kind==='pelican');
 for(const a of field.animals)if(a.kind==='sandpiper')tickSandpiper(a,dt,t.time,g.players||[],(x,y)=>wildCoastalHabitat(t.design,'sandpiper',x,y),(x,y)=>wildLandsSurfaceAt(t.design,x,y)==='shallow');
 if(flyers.length){
  if(field.perchSource!==t.visibleForest){field.perchSource=t.visibleForest;field.perches=(t.visibleForest||[]).filter(r=>r.kind==='rock'&&r.coastal&&r.size>=125);}
  for(const a of flyers){
   const reserved=new Set(flyers.filter(b=>b!==a&&b.pelicanFlight?.rock).map(b=>b.pelicanFlight.rock.id));
   tickPelicanFlight(a,dt,(field.perches||[]).filter(r=>!reserved.has(r.id)));
  }
 }

}

export function tickWildCoastalCritters(g,dt){
 const t=g.trainTest;
 if(!active(g))return;
 const field=fieldFor(t);
 const court=onCourt(t);
 if(field.court!==court){field.court=court;field.refreshAt=0;}
 if(t.time>=field.refreshAt){
  field.refreshAt=t.time+.6;
  refresh(t,field,(g.players||[]).filter(p=>p.hp>0&&!p.room));
 }
 field.elapsed+=dt;
 if(field.elapsed<MOVE_STEP)return;
 const step=Math.min(.1,field.elapsed);
 field.elapsed=0;
 for(const a of [...field.animals,...field.releases]){
  if(!activeCoastal(t,a)){
   // Keep a release scoped to its original scene. Recover from a stale
   // position only if its original home is genuinely submerged.
   if(a.mapleFish&&onCourt(t)&&mapleFishHabitat(a.homeX,a.homeY))Object.assign(a,{x:a.homeX,y:a.homeY,moving:false});
   else if(a.mapleCrab&&onCourt(t)&&mapleCrabHabitat(a.homeX,a.homeY))Object.assign(a,{x:a.homeX,y:a.homeY,moving:false});
   else continue;
  }
  if(a.kind==='pelican')continue;
  if(a.kind==='sandpiper')continue;
  if(a.kind==='gull'){moveBird(a,t.time);continue;}
  const owner=a.releasedOwner==null?null:g.players.find(p=>p.id===a.releasedOwner&&!p.room&&p.hp>0);
  const target=owner&&Math.hypot(owner.x-a.x,owner.y-a.y)>25?owner:null;
  tickCoastalCritter(g,a,step,t.time,target,(_,kind,x,y)=>
   (a.releasedOwner!=null||Math.hypot(x-a.homeX,y-a.homeY)<84)&&(kind==='fish'?fishDestination(t,a,x,y):kind==='crab'?crabDestination(t,a,x,y):wildCoastalHabitat(t.design,kind,x,y)));
 }
}

export function wildCoastalAnimals(g){
 const field=active(g)&&runtime.get(g.trainTest);
 return field?[...field.animals,...field.releases].filter(a=>activeCoastal(g.trainTest,a)):[];
}

export function drawWildCoastalCritters(c,g,visible,animator=null){
 for(const a of wildCoastalAnimals(g)){
  const bird=a.kind==='gull'||a.kind==='pelican'||a.kind==='sandpiper'&&!!a.flight;
  if(bird!==!!animator||!visible(a,a.kind==='pelican'?145:bird?55:16))continue;
  if(a.kind==='gull')drawBeachGull(c,{x:a.x,y:a.y-(a.flightHeight||36)},g.time,a.phase);
  else if(a.kind==='pelican'){pelicanShadow(c,a);animator.draw(c,{...a,y:a.y-(a.flightHeight||24)},g.time,35);}
  else if(a.kind==='sandpiper')drawSandpiper(c,a,g.time);
  else drawCoastalCritter(c,a,g.time);
 }
}

export function catchableWildCoastalCritter(g,p){
 if(!active(g)||p.room||p.trainRide||p.vehicleId||!(p.hp>0))return null;
 let target=null,best=46;
 for(const a of wildCoastalAnimals(g)){
  if(a.kind!=='crab'&&a.kind!=='fish')continue;
  const dx=a.x-p.x,dy=a.y-p.y,distance=Math.hypot(dx,dy);
  if(distance>=best||dx*(p.faceX||0)+dy*(p.faceY||0)<-8)continue;
  target=a;best=distance;
 }
 return target;
}

export function removeWildCoastalCritter(g,a){
 const t=g.trainTest,field=fieldFor(t);
 if(a.releasedOwner!=null)field.releases=field.releases.filter(other=>other!==a);
 else{
  (t.wildCoastalCaught??={})[a.id]=t.time+LIVE_SECONDS;
  field.animals=field.animals.filter(other=>other!==a);
 }
}

export function wildCoastalReleaseSpot(g,p,kind){
 if(!active(g)||p.trainRide||p.vehicleId||fieldFor(g.trainTest).releases.length>=MAX_RELEASED)return null;
 const d=g.trainTest.design;
 let best=81,spot=null;
 for(let dy=-80;dy<=80;dy+=16)for(let dx=-80;dx<=80;dx+=16){
  const distance=Math.hypot(dx,dy),x=p.x+dx,y=p.y+dy;
  if(distance>=best||!(onCourt(g.trainTest)&&kind==='fish'?mapleFishHabitat(x,y):onCourt(g.trainTest)&&kind==='crab'?mapleCrabHabitat(x,y):wildCoastalHabitat(d,kind,x,y)))continue;
  best=distance;spot={x,y};
 }
 return spot;
}

export function releaseWildCoastalCritter(g,p,kind,{x,y}){
 const id=`released-coastal-${g.nextId++}`;
 fieldFor(g.trainTest).releases.push({...animal(kind,id,x,y,wildHash(x,y)),releasedOwner:p.id,...(onCourt(g.trainTest)?kind==='fish'?{mapleFish:true}:kind==='crab'?{mapleCrab:true}:{}:{})});
}




