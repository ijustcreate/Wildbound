import {forestTreeForm,treeBase,treeStructure} from './forest-tree-art.mjs';
import {treeStemAt} from './forest-tree-form.mjs';
import {nearbyScenery} from './performance.mjs';
import {sketchGround,sketchBiome,sketchSurface} from './wild-lands-geography.mjs';
import {frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
import {WILDS_OVERLOOK,inOverlookNorthApron} from './overlook-maze-layout.mjs';
import {tickSquirrelForage,cancelSquirrelForage,squirrelForageCheckpoint} from './squirrel-foraging.mjs';
import {foxThreatForSquirrel} from './fox-squirrel-chase.mjs';
import {timeOfDay} from './day-clock-phase.mjs';
import {coastalRockPerch} from './beach-rock-perch.mjs';
import {FOSSIL_SQUIRREL_SLOTS,fossilWildlifeSurface,fossilSquirrelState,tickFossilSquirrel,fossilSquirrelDepth,fossilSquirrelAngle} from './fossil-hollow-wildlife.mjs';

// Native tree surface, independent of screen visibility. Keep the existing
// actor definition, charm, health and animations; only wild navigation changes.
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const mix=(a,b,u)=>a+(b-a)*u;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=u=>u*u*(3-2*u);
const TAU=Math.PI*2,THREAT_ENTER=142,THREAT_EXIT=185;
const anchorTrees=new WeakMap();
const TREE_KINDS=new Set(['tree','snow_tree','leafless_tree']);
const ROCK_KINDS=new Set(['rock','peat_boulder','limestone_shelf']);
const goodTree=p=>p&&p.procedural&&TREE_KINDS.has(p.kind)&&p.size>=48&&!p.fallen&&!p.falling&&!p.depleted&&!p.destroyed&&!p.burning&&!p.forestAsset;
const treeKey=p=>String(p.id??p.kind+':'+Math.round(p.x)+':'+Math.round(treeBase(p).y));
const hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const surface=g=>g.trainTest?g.trainTest.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality&&!g.trainTest.wildLandsOverview:!g.localWorld&&!g.interiorWorld;
const validPlayer=p=>p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.trainRide&&!p.pirateRide;
const liveTree=p=>goodTree(p)&&Number.isFinite(p.x)&&Number.isFinite(treeBase(p).y);
const snowKinds=new Set(['ice','snow','snowy','frost','frozen-water']);
export const isNaturalSquirrel=a=>a?.kind==='squirrel'&&a.faction!=='ally'&&a.allyOwner==null&&a.controlledBy==null&&!a.hunterPet&&!a.heroFollower&&a.owner==null&&a.petOwner==null;
/** Use the same native tile classifier as the rendered snow terrain. Snap to
 * a cell centre so its existing biome page cache handles repeated checks. */
export function squirrelSnowHabitat(g,x,y,tree=null){
 if(tree&&(tree.kind==='snow_tree'||snowKinds.has(tree._biome)||snowKinds.has(tree.nativeSource)))return true;
 const d=g?.trainTest?.design;
 if(d?.wildLands&&d.activeRoom)return false;
 if(d?.wildLands){
  const cx=Math.floor(x/32)*32+16,cy=Math.floor(y/32)*32+16;
  const biome=g.squirrelBiomeAt?.(cx,cy)??sketchGround(cx,cy);
  return snowKinds.has(biome)||inOverlookNorthApron(WILDS_OVERLOOK,cx,cy)||frostmereFrozenLakeDepthAt(cx,cy)>=0;
 }
 return snowKinds.has(g?.generatedEnvironment)||snowKinds.has(g?.environment);
}
// The surface helper matches native water, including actual shallow shores.
export function squirrelGroundSurface(g,x,y){
 if(typeof g.squirrelSurfaceAt==='function')return g.squirrelSurfaceAt(x,y);
 if(g.trainTest?.design?.wildLands&&!Number.isFinite(g.trainTest.design.width))return 'grass';
 if(g.trainTest?.design?.wildLands)return sketchSurface(x,y);
 const tx=Math.floor(x/32),ty=Math.floor(y/32);return tx>=0&&tx<50&&ty>=0&&ty<50?g.terrain?.[ty*50+tx]||'grass':'water';
}
export function squirrelDryGround(g,x,y){return !['water','shallow','quicksand'].includes(squirrelGroundSurface(g,x,y))&&!squirrelSnowHabitat(g,x,y);}
export function squirrelGroundStep(g,a,x,y,allowShallow=false){
 const surface=squirrelGroundSurface(g,x,y);return surface!=='water'&&surface!=='quicksand'&&(allowShallow||surface!=='shallow')&&!squirrelSnowHabitat(g,x,y);
}
// Bounded local obstacle recovery for natural ground squirrels. Movement
// remains native collision movement (including tents, bodies and water).
// Weak state is intentionally transient and never alters saved actors.
const groundDetours=new WeakMap();
export function squirrelGroundPointOpen(g,a,x,y,allowShallow=false,escaping=false){
 return squirrelGroundStep(g,a,x,y,allowShallow)&&!g.blocked?.(x,y,8,false,false,false,0,0,false,escaping?a:null);
}
export function moveNaturalSquirrelGround(g,a,dx,dy,dt,mode='roam',allowShallow=false){
 const step=Math.hypot(dx,dy);if(step<.0001)return 0;
 if(!isNaturalSquirrel(a))return g.moveActor?.(a,dx,dy)||0;
 const angle=Math.atan2(dy,dx),originX=a.x,originY=a.y;
 let detour=groundDetours.get(a);
 if(detour?.game!==g||detour?.mode!==mode||Number.isFinite(g.time)&&g.time-detour.lastTime>1)detour=null;
 if(detour){detour.remaining-=dt;if(detour.remaining<=0)detour=null;}
 const approachShallow=allowShallow&&mode==='approach';
 const attempt=(heading,budget,shallow=approachShallow)=>{
  if(budget<.001)return 0;
  const x=Math.cos(heading)*budget,y=Math.sin(heading)*budget;
  if(!squirrelGroundStep(g,a,a.x+x,a.y+y,shallow))return 0;
  const ox=a.x,oy=a.y;
  if(g.moveActor)g.moveActor(a,x,y);else if(squirrelGroundPointOpen(g,a,a.x+x,a.y+y,shallow,true)){a.x+=x;a.y+=y;}
  return Math.hypot(a.x-ox,a.y-oy);
 };
 // Try a committed short detour instead of oscillating toward the same
 // blocking tent every tick. On open ground retain the original route.
 let heading=detour?.heading??angle;
 let travel=attempt(heading,step);
 if(travel>=step*.3){
  if(detour){detour.lastTime=g.time;groundDetours.set(a,detour);}else groundDetours.delete(a);
  return Math.hypot(a.x-originX,a.y-originY);
 }
 const remaining=Math.max(0,step-travel);
 const side=(Math.abs(Number(a.id)||0)&1)?1:-1;
 // Test only after a failed movement. Longer lookahead ranks a path around
 // an edge over a one-pixel nudge straight back into the obstruction.
 for(const turn of [.72,-.72,1.35,-1.35,2.12,-2.12,Math.PI]){
  const candidate=angle+turn*side,probe=Math.max(remaining,Math.min(12,step*4));
  if(!squirrelGroundPointOpen(g,a,a.x+Math.cos(candidate)*probe,a.y+Math.sin(candidate)*probe,approachShallow,true))continue;
  const moved=attempt(candidate,Math.max(0,remaining));travel+=moved;
  if(moved>remaining*.12){groundDetours.set(a,{game:g,mode,heading:candidate,remaining:.7,lastTime:g.time});break;}
  // Never exceed the requested movement budget even when an axis slides.
  if(moved>.001)break;
 }
 // Only the threat-driven fallback can cross shallows when dry movement failed.
 if(travel<.001&&allowShallow&&!approachShallow)travel=attempt(angle,step,true);
 if(travel<step*.12)groundDetours.delete(a);
 return Math.hypot(a.x-originX,a.y-originY);
}
function dryBank(g,a,threat){
 let best=null;
 for(const r of [12,24,40,60,84,112,144]){
  for(let i=0;i<12;i++){const angle=i*TAU/12,p={x:a.x+Math.cos(angle)*r,y:a.y+Math.sin(angle)*r};
   if(!squirrelDryGround(g,p.x,p.y)||g.blocked?.(p.x,p.y,8,false,false,false,0,0,false,a))continue;
   if(Array.from({length:Math.ceil(r/8)},(_,j)=>(j+1)/Math.ceil(r/8)).some(t=>!squirrelGroundStep(g,a,mix(a.x,p.x,t),mix(a.y,p.y,t),true)))continue;
   const cost=r+(threat?Math.max(0,Math.sqrt(sq(a,threat))-Math.sqrt(sq(p,threat)))*.6:0);
   if(!best||cost<best.cost)best={...p,cost};
  }
  if(best)return best;
 }return null;
}
function snowPath(g,a,b){
 return [0,.25,.5,.75,1].some(t=>squirrelSnowHabitat(g,mix(a.x,b.x,t),mix(a.y,b.y,t)));
}
// A gray squirrel belongs to the cemetery habitat for its lifetime. Old
// untagged actors already inside it migrate on the next natural-world tick;
// a woodland squirrel that crosses into cemetery habitat becomes the local
// variant once, never recolors with animation/facing or a later boundary exit.
export function squirrelCemeteryHabitat(g,x,y,tree=null){
 if(tree&&(tree._biome==='graveyard'||tree.nativeSource==='graveyard'||tree.graveyard===true))return true;
 const d=g?.trainTest?.design;if(d?.wildLands&&d.activeRoom)return false;
 if(d?.wildLands){const cx=Math.floor(x/32)*32+16,cy=Math.floor(y/32)*32+16;return (g.squirrelBiomeAt?.(cx,cy)??sketchBiome(cx,cy))==='graveyard';}
 return g?.generatedEnvironment==='graveyard'||g?.environment==='graveyard';
}
export function squirrelBeachHabitat(g,x,y,tree=null){
 if(tree&&(tree._biome==='beach'||tree.nativeSource==='beach'))return true;
 const d=g?.trainTest?.design;if(d?.wildLands&&d.activeRoom)return false;
 if(d?.wildLands){const cx=Math.floor(x/32)*32+16,cy=Math.floor(y/32)*32+16;return (g.squirrelBiomeAt?.(cx,cy)??sketchBiome(cx,cy))==='beach';}
 return g?.generatedEnvironment==='beach'||g?.environment==='beach';
}
const variantCells=new WeakMap();
export function assignSquirrelHabitatVariant(g,a,tree=null){
 if(!isNaturalSquirrel(a))return a.squirrelVariant||'red';
 if(a.squirrelVariant==='coastal')return 'coastal';
 const cell=Math.floor(a.x/32)+':'+Math.floor(a.y/32),old=variantCells.get(a);
 if(old?.cell===cell&&old.game===g&&a.squirrelVariant&&!tree)return a.squirrelVariant;
 const homeGray=old?.game===g?old.homeGray:squirrelCemeteryHabitat(g,a.homeX??a.x,a.homeY??a.y,tree);
 const homeBeach=old?.game===g?old.homeBeach:squirrelBeachHabitat(g,a.homeX??a.x,a.homeY??a.y,tree);
 if(homeBeach||squirrelBeachHabitat(g,a.x,a.y,tree))a.squirrelVariant='coastal';
 else if(a.squirrelVariant==='gray'||homeGray||squirrelCemeteryHabitat(g,a.x,a.y,tree))a.squirrelVariant='gray';
 else a.squirrelVariant='red';
 variantCells.set(a,{cell,game:g,homeGray,homeBeach});
 return a.squirrelVariant;
}
export const SQUIRREL_TREE_LIMITS=Object.freeze({maxActive:6,maxLocal:2,wakeRadius:540,sleepRadius:950,approachRadius:235,hopDistance:108});
export function nearbySquirrelTrees(g,x,y,radius=235){
 const t=g.trainTest, candidates=[];
 if(t?.design?.wildLands){
  // Existing collision buckets are populated by movement and accepted native
  // chunks, not by whichever co-op camera drew last. No far LOD list dependency.
  if(t.nativeCollisionRoom==='surface'&&t.nativeCollision)for(let cy=Math.floor((y-radius-100)/256);cy<=Math.floor((y+radius+100)/256);cy++)
   for(let cx=Math.floor((x-radius)/256);cx<=Math.floor((x+radius)/256);cx++)
    candidates.push(...(t.nativeCollision.get(cx+':'+cy)||[]));
  // Authored homestead trees are outside native collision buckets.
  for(const p of g.scenery||[])if(typeof p.id==='string'&&p.id.startsWith('homestead:'))candidates.push(p);
 }else candidates.push(...nearbyScenery(g.scenery||[],x,y,radius));
 const result=new Map(),point={x,y};
 for(const p of candidates)if(liveTree(p)&&sq(treeBase(p),point)<=radius*radius&&!squirrelSnowHabitat(g,treeBase(p).x,treeBase(p).y,p))result.set(treeKey(p),p);
 return [...result.values()];
}
const rockBase=p=>({x:p.x,y:Number.isFinite(p.rootY)?p.rootY:p.y+p.size*.19});
const rockKey=p=>String(p.id??p.kind+':'+Math.round(p.x)+':'+Math.round(rockBase(p).y));
const goodRock=p=>p&&ROCK_KINDS.has(p.kind)&&(p.procedural||p.realm)&&p.size>=40&&p.size<=130&&!p.depleted&&!p.destroyed&&!p.falling&&!p.fallen;
export function nearbySquirrelRocks(g,x,y,radius=135){
 const t=g.trainTest,candidates=[];
 if(t?.design?.wildLands){
  if(t.nativeCollisionRoom==='surface'&&t.nativeCollision)for(let cy=Math.floor((y-radius-100)/256);cy<=Math.floor((y+radius+100)/256);cy++)for(let cx=Math.floor((x-radius-100)/256);cx<=Math.floor((x+radius+100)/256);cx++)candidates.push(...(t.nativeCollision.get(cx+':'+cy)||[]));
  for(const p of g.scenery||[])if(typeof p.id==='string'&&p.id.startsWith('homestead:'))candidates.push(p);
 }else candidates.push(...nearbyScenery(g.scenery||[],x,y,radius));
 const result=new Map(),point={x,y};
 for(const p of candidates)if(goodRock(p)&&sq(rockBase(p),point)<=radius**2&&!squirrelSnowHabitat(g,rockBase(p).x,rockBase(p).y,p))result.set(rockKey(p),p);
 return [...result.values()];
}
// Same crown silhouette used by environment's ordinary rock (native y=-24)
// and faceted realm rock (64px top face around rows 24-30). Resource shrink
// is included, so a depleted/chipped perch is not retained in midair.
export function squirrelRockAnchor(g,p){
 if(!goodRock(p))return null;
 if(p.coastal&&p.kind==='rock'){const contact=coastalRockPerch(p);if(!contact)return null;const y=contact.y+2,lift=contact.lift+2,root={x:p.x,y},a={x:contact.x,y,lift,stem:{x:contact.x,y,lift},elbow:null,root,tree:rockKey(p),kind:'rock',side:1,branch:0};anchorTrees.set(a,p);return a;}
 const b=rockBase(p),max=p.maxChunks??Math.max(2,Math.round(p.size/16)),remain=clamp(((p.chunks??max)-(p.harvest||0)/36)/max,.2,1);
 const faceted=p.kind!=='rock'||p.nativeSource==='forest'||p._biome==='forest'||g.generatedEnvironment==='forest'||g.environment==='forest';
 const lift=remain*p.size*(faceted?.48:24/64);
 if(lift<14||lift>72)return null;
 const y=b.y+2,root={x:b.x,y},a={x:b.x,y,lift:lift+2,stem:{x:b.x,y,lift:lift+2},elbow:null,root,tree:rockKey(p),kind:'rock',side:1,branch:0};
 anchorTrees.set(a,p);return a;
}
function chooseRock(g,a,threat,radius=135){
 let best=null;
 for(const p of nearbySquirrelRocks(g,a.x,a.y,radius).sort((p,q)=>sq(rockBase(p),a)-sq(rockBase(q),a)).slice(0,6)){
  const anchor=squirrelRockAnchor(g,p);if(!anchor)continue;const root=rockBase(p),side=a.x<root.x?-1:1,r=p.size*.42+9;
  for(const [dx,dy] of [[side*r,r*.4],[0,r],[-side*r,r*.4],[side*r,0],[-side*r,0]]){
   const ground={x:root.x+dx,y:root.y+dy};
   if(!squirrelDryGround(g,ground.x,ground.y)||snowPath(g,ground,anchor)||g.blocked?.(ground.x,ground.y,8,false,false,false,0,0,false,a))continue;
   const dist=Math.sqrt(sq(a,ground)),cost=dist+18+(threat?Math.max(0,Math.sqrt(sq(a,threat))-Math.sqrt(sq(ground,threat)))*1.4:0);
   if(!best||cost<best.cost)best={anchor,ground,cost,treeHarvest:Number(p.harvest)||0};break;
  }
 }
 return best;
}
function projectTree(p,x,y){const s=treeStructure(p),scale=p.size/64,b=treeBase(p);return {x:Math.round(b.x)+scale*(s.width*x+s.lean*y),y:b.y+2,lift:2-scale*s.height*y};}
export function squirrelTreeAnchors(p){
 const {trunk,branches}=forestTreeForm(p),b=treeBase(p);
 return branches.filter(v=>v.thickness>=2).map((branch,index)=>{
  // Perch on the branch *inside* the leafy crown, rather than the old
  // exposed fork halfway to the elbow. The stem/elbow remain real supports.
  const u=.74,point=projectTree(p,mix(branch.elbowX,branch.tipX,u),mix(branch.elbowY,branch.tipY,u));
  const legacy=projectTree(p,mix(branch.x,branch.elbowX,.71),mix(branch.y,branch.elbowY,.71));
  const elbow=projectTree(p,branch.elbowX,branch.elbowY);
  const stem=projectTree(p,branch.x,branch.y);
  const anchor={...point,stem,elbow,legacy,root:{x:b.x,y:b.y+2},tree:treeKey(p),branch:index,crown:branch.crown,side:point.x>=stem.x?1:-1,localY:branch.y};anchorTrees.set(anchor,p);return anchor;
 }).filter(a=>a.lift>=16&&a.lift<=160);
}
function approachPoint(g,p,actor){
 const rock=ROCK_KINDS.has(p.kind),root=rock?rockBase(p):treeBase(p),side=actor.x<root.x?-1:1,r=rock?p.size*.42+9:p.size*.11+14;
 for(const [x,y] of [[0,r],[side*r,8],[-side*r,8],[side*r,r],[-side*r,r],[r,0],[-r,0]]){
  const point={x:root.x+x,y:root.y+y};
  if(squirrelDryGround(g,point.x,point.y)&&!g.blocked?.(point.x,point.y,8,false,false,false,0,0,false,actor))return point;
 }
 return null;
}
const stateFor=a=>a.squirrelTree??= {phase:'ground',wait:0,serial:0};
function face(a,dx,dy){const d=Math.hypot(dx,dy);if(d>.01){a.faceX=dx/d;a.faceY=dy/d;}}
function pose(a,action,moving){a.animationAction=action;a.moving=moving;a.walking=action==='walk';a.state=moving?'roam':'idle';a.attack=0;delete a.poseTime;}
function plant(a,x,y,lift=0){a.x=x;a.y=y;a.groundHeight=Math.max(0,lift);a.jumpHeight=0;a.jumpVelocity=0;a.swimming=false;}
function grounded(a){delete a.squirrelTree;a.groundHeight=0;a.jumpHeight=0;a.jumpVelocity=0;delete a.poseTime;a.animationAction=null;a.moving=false;}
function findTree(g,anchor){if(!anchor)return null;if(anchor.kind==='rock'){const rock=nearbySquirrelRocks(g,anchor.root.x,anchor.root.y,28).find(p=>rockKey(p)===anchor.tree)||null;anchorTrees.set(anchor,rock);return rock;}const p=nearbySquirrelTrees(g,anchor.root.x,anchor.root.y,28).find(p=>treeKey(p)===anchor.tree)||null;anchorTrees.set(anchor,p);return p;}
function validAnchor(g,anchor){
 const p=findTree(g,anchor);if(!p||squirrelSnowHabitat(g,anchor.x,anchor.y))return null;
 if(anchor.kind==='rock'){const now=squirrelRockAnchor(g,p);return now&&Math.abs(now.lift-anchor.lift)<6?p:null;}
 const current=squirrelTreeAnchors(p).find(a=>a.branch===anchor.branch);
 if(current&&Math.hypot(current.x-anchor.x,current.lift-anchor.lift)<8)return p;
 // Old checkpoints may contain the previous, shallower fork anchor,
 // including a tall branch whose new leafy end is above the height cap.
 const branch=forestTreeForm(p).branches.filter(b=>b.thickness>=2)[anchor.branch];
 if(!branch)return null;
 const legacy=projectTree(p,mix(branch.x,branch.elbowX,.71),mix(branch.y,branch.elbowY,.71));
 return Math.hypot(legacy.x-anchor.x,legacy.lift-anchor.lift)<8?p:null;
}
function nearestTarget(a,targets,radius=THREAT_ENTER){let best=null,d=radius**2;for(const p of targets||[]){if(!validPlayer(p))continue;const n=sq(a,p);if(n<d){best=p;d=n;}}return best;}
function dryApproach(g,a,b){
 const steps=Math.max(1,Math.ceil(Math.sqrt(sq(a,b))/8));
 for(let i=1;i<=steps;i++){const x=mix(a.x,b.x,i/steps),y=mix(a.y,b.y,i/steps);
  if(!squirrelDryGround(g,x,y)||g.blocked?.(x,y,8,false,false,false,0,0,false,a))return false;
 }return true;
}
function chooseAnchor(g,a,threat,treeOnly=false,nightRoost=false){
 let best=null;const s=stateFor(a);
 for(const p of nearbySquirrelTrees(g,a.x,a.y,nightRoost?315:SQUIRREL_TREE_LIMITS.approachRadius).sort((p,q)=>sq(treeBase(p),a)-sq(treeBase(q),a)).slice(0,8)){
  const ground=approachPoint(g,p,a);if(!ground||nightRoost&&!dryApproach(g,a,ground))continue;
  const anchors=squirrelTreeAnchors(p).filter(anchor=>!snowPath(g,ground,anchor.stem)&&!snowPath(g,anchor.stem,anchor));if(!anchors.length)continue;
  const anchor=anchors[Math.floor(hash(a.id+':'+s.serial+':'+treeKey(p))*anchors.length)];
  const d=Math.sqrt(sq(a,ground)),preference=threat?Math.max(0,Math.sqrt(sq(a,threat))-Math.sqrt(sq(ground,threat)))*1.4:0;
  const cost=d+preference+(s.lastTree===anchor.tree?55:0);
  if(!best||cost<best.cost)best={anchor,ground,cost,treeHarvest:Number(p.harvest)||0};
 }
 const rock=treeOnly?null:chooseRock(g,a,threat);return rock&&(!best||rock.cost<best.cost)?rock:best;
}
function setPhase(s,phase,time){s.phase=phase;s.elapsed=0;s.duration=Math.max(.10,time);}
function beginClimb(a,s){s.from={x:a.x,y:a.y,lift:a.groundHeight||0};s.safeFor=0;setPhase(s,'climb',s.anchor.kind==='rock'?Math.max(.42,Math.abs(s.anchor.lift-s.from.lift)/75):Math.max(.30,Math.abs(s.anchor.stem.lift-s.from.lift)/92));if(s.anchor.kind==='rock'){pose(a,'leap',true);a.poseTime=0;}}
function beginDescend(a,s){s.from={x:a.x,y:a.y,lift:a.groundHeight||0};setPhase(s,'descend',Math.max(.35,s.from.lift/100));}
function chooseHop(g,a,s){
 let best=null;
 for(const p of nearbySquirrelTrees(g,s.anchor.root.x,s.anchor.root.y,240).sort((p,q)=>sq(treeBase(p),a)-sq(treeBase(q),a)).slice(0,10)){
  for(const anchor of squirrelTreeAnchors(p)){
   if(anchor.tree===s.anchor.tree||anchor.tree===s.lastTree||snowPath(g,a,anchor))continue;
   const d=Math.hypot(anchor.x-a.x,anchor.y-a.y,anchor.lift-(a.groundHeight||0));
   if(d>108||d<12||Math.abs(anchor.lift-a.groundHeight)>44)continue;
   const ground=approachPoint(g,p,a);if(!ground)continue;
   if(!best||d<best.d)best={anchor,ground,d};
  }
 }
 return best;
}
function chooseLeapLanding(g,a,s,threat){
 const hazard=threat||s.anchor?.root||{x:a.x-8,y:a.y};
 const dx=a.x-hazard.x,dy=a.y-hazard.y,angle=Math.hypot(dx,dy)>.2?Math.atan2(dy,dx):hash(a.id+':escape')*TAU;
 for(const radius of [76,60,44,28])for(const turn of [0,.6,-.6,1.2,-1.2,Math.PI]){
  const p={x:a.x+Math.cos(angle+turn)*radius,y:a.y+Math.sin(angle+turn)*radius};
  if(squirrelDryGround(g,p.x,p.y)&&!snowPath(g,a,p)&&!g.blocked?.(p.x,p.y,8,false,false,false,0,0,false,a))return p;
 }
 return safeLanding(g,a,s);
}
function beginDrop(g,a,s,treeLost=false,threat){
 delete s.landing;s.from={x:a.x,y:a.y,lift:a.groundHeight||0};s.leapOut=treeLost;
 if(treeLost)s.landing=chooseLeapLanding(g,a,s,threat);
 setPhase(s,'drop',Math.max(treeLost?.55:.22,Math.sqrt(2*s.from.lift/380)+(treeLost?.16:0)));
}
/** Called by a valid damaging trunk contact, before harvest/felling changes
 * the tree. Leave the real squirrel actor alive and visible, detach from its
 * canopy now, and reuse the already bounded safe leap/escape trajectory. */
export function startSquirrelTreeHitEscape(g,tree,attacker){
 if(!g||!tree||!TREE_KINDS.has(tree.kind))return 0;
 const key=treeKey(tree),root=treeBase(tree);let count=0;
 for(const a of g.enemies||[]){
  if(!isNaturalSquirrel(a)||a.hp<=0)continue;
  if(sq(a,root)<125**2)cancelSquirrelForage(a);
  const s=a.squirrelTree;if(!s||['ground','drop','escape'].includes(s.phase))continue;
  const active=s.phase==='hop'&&s.next&&(s.elapsed||0)/(s.duration||1)>.65?s.next:s.anchor;
  if(active?.tree!==key)continue;
  cancelSquirrelForage(a);
  if(a.groundHeight>0){beginDrop(g,a,s,true,attacker||root);pose(a,'leap',true);a.poseTime=0;count++;}
  else {const dx=a.x-(attacker?.x??root.x),dy=a.y-(attacker?.y??root.y);
   a.squirrelTree={phase:'escape',elapsed:0,duration:1.45,escapeAngle:Math.atan2(dy,dx),serial:s.serial,lastTree:key};
   pose(a,'scamper',true);count++;}
 }
 return count;
}
function safeLanding(g,a,s){
 const point=s.ground||{x:a.x,y:a.y};if(squirrelDryGround(g,point.x,point.y)&&!g.blocked?.(point.x,point.y,8,false,false,false,0,0,false,a))return point;
 for(let r=16;r<=64;r+=16)for(let i=0;i<8;i++){
  const x=a.x+Math.cos(i*TAU/8)*r,y=a.y+Math.sin(i*TAU/8)*r;
  if(squirrelDryGround(g,x,y)&&!g.blocked?.(x,y,8,false,false,false,0,0,false,a))return {x,y};
 }
 const home={x:a.homeX??a.x,y:a.homeY??a.y};return squirrelDryGround(g,home.x,home.y)?home:{x:a.x,y:a.y};
}
export function clearSquirrelCanopy(g,a){
 cancelSquirrelForage(a);
 if(!a.squirrelTree)return;
 if(a.groundHeight>0){const at=safeLanding(g,a,a.squirrelTree);plant(a,at.x,at.y);}
 grounded(a);
}
// Returns true when this state machine owns the frame; false lets the
// existing skittish wildlife roam/flee logic continue on ordinary ground.
export function tickSquirrelTree(g,a,dt,targets=[]){
 if(a.kind!=='squirrel')return false;
 if(isNaturalSquirrel(a))assignSquirrelHabitatVariant(g,a);
 if(isNaturalSquirrel(a)&&squirrelSnowHabitat(g,a.x,a.y)){cancelSquirrelForage(a);suspendSnowSquirrel(g,a);if(g.enemies)g.enemies=g.enemies.filter(e=>e!==a);return true;}
 if(a.hp<=0||a.faction==='ally'||a.allyOwner!=null||a.controlledBy!=null||!surface(g)){
  if(a.hp<=0&&a.squirrelHomeKey){const records=populationRecords(g);if(records&&records[a.squirrelHomeKey]?.defeatedAt==null)records[a.squirrelHomeKey]={home:{x:a.homeX,y:a.homeY},defeatedAt:g.trainTest?.time??g.time??0};}
  clearSquirrelCanopy(g,a);return false;
 }
 const s=stateFor(a),fox=foxThreatForSquirrel(g,a),threat=nearestTarget(a,targets)||fox,alert=nearestTarget(a,targets,THREAT_EXIT)||fox,
 night=isNaturalSquirrel(a)&&timeOfDay(g)==='night';
 if(isNaturalSquirrel(a)&&(!night||fossilSquirrelState(s))&&tickFossilSquirrel(g,a,dt,{threat,alert,
  safePoint:(x,y)=>squirrelDryGround(g,x,y)&&!g.blocked?.(x,y,8,false,false,false,0,0,false,a),
  dryGround:squirrelDryGround,groundStep:squirrelGroundStep,cancelForage:cancelSquirrelForage}))return true;
 // A failed/deselected fossil episode is returned to safe ground before the
 // ordinary forest state machine can treat it as a tree anchor.
 if(fossilSquirrelState(a.squirrelTree)){clearSquirrelCanopy(g,a);return false;}
 if(a.squirrelTree!==s)return false;
 if(fox&&s.phase==='ground'){s.wait=0;cancelSquirrelForage(a);}
 // Ordinary wildlife owns all ground timers until a real threat can
 // start a refuge episode; don't decrement them again in that update.
 if(s.phase==='ground'){
  s.wait=Math.max(0,(s.wait||0)-dt);s.retry=Math.max(0,(s.retry||0)-dt);
  const safePoint=(x,y)=>squirrelDryGround(g,x,y)&&!g.blocked?.(x,y,8,false,false,false,0,0,false,a);
  // A shallow-water arrival (knockback, saved position, etc.) exits toward
  // a nearby dry bank rather than idling or foraging in water.
  if(isNaturalSquirrel(a)&&squirrelGroundSurface(g,a.x,a.y)==='shallow'&&!a.frozen&&!a.stun&&!a.rooted){
   cancelSquirrelForage(a);s.bankRetry=Math.max(0,(s.bankRetry||0)-dt);
   if(!s.bank&&s.bankRetry<=0){s.bank=dryBank(g,a,threat);s.bankRetry=.6;}
   if(s.bank){const dx=s.bank.x-a.x,dy=s.bank.y-a.y,d=Math.hypot(dx,dy),step=Math.min(d,(a.speed||112)*dt*.72);
    if(d>.1&&squirrelGroundStep(g,a,a.x+dx/d*step,a.y+dy/d*step,true)){const moved=g.moveActor?.(a,dx/d*step,dy/d*step)||0;face(a,dx,dy);pose(a,'scamper',moved>0);if(moved<step*.1)s.bank=null;for(const key of ['frozen','stun','rooted','hit','flash','cooldown','invuln'])a[key]=Math.max(0,(a[key]||0)-dt);return true;}s.bank=null;
   }
  }else delete s.bank;
  const chooseTree=()=>{
   const trees=nearbySquirrelTrees(g,a.x,a.y,160).sort((p,q)=>sq(treeBase(p),a)-sq(treeBase(q),a)).slice(0,5);
   const point=trees.map(p=>approachPoint(g,p,a)).find(pt=>pt&&sq(pt,a)>15**2&&sq(pt,a)<110**2&&!snowPath(g,a,pt));
   return {habitat:trees.length>0,point};
  };
  const decrementTimers=()=>{for(const key of ['frozen','stun','rooted','hit','flash','cooldown','invuln'])a[key]=Math.max(0,(a[key]||0)-dt);};
  if(night&&!alert&&!a.hit&&!a.flash&&!a.frozen&&!a.stun&&!a.rooted&&!a.attack&&!a.swimming&&!a.jumpHeight&&safePoint(a.x,a.y)){
   cancelSquirrelForage(a);
   if(s.wait<=0&&s.retry<=0){
    s.serial++;const choice=chooseAnchor(g,a,null,true,true);
    if(choice){Object.assign(s,choice);s.nightRoost=true;s.rockCasual=false;s.hops=0;s.stuck=0;s.safeFor=0;setPhase(s,'approach',6);decrementTimers();return true;}
    s.retry=3+hash(a.id+':roost:'+s.serial)*3;
   }
   // On an isolated dry patch, rest without crossing a shore or collision.
   if(s.wait<=0){pose(a,'sleep',false);decrementTimers();return true;}
  }
  if(a.animationAction==='sleep')a.animationAction=null;
  if(!night&&isNaturalSquirrel(a)&&tickSquirrelForage(g,a,dt,{threat:!!alert,allowed:s.wait<=0&&s.retry<=0,chooseTree,safePoint,decrementTimers}))return true;
  // Calm rock perches are rarer than normal woodland wandering. This never
  // competes with an active nut episode or causes repeated tree climbs.
  s.rockWait=Math.max(0,(s.rockWait??(38+hash(a.id+':rock')*47))-dt);
  if(!night&&!alert&&s.wait<=0&&s.retry<=0&&s.rockWait<=0&&isNaturalSquirrel(a)&&!a.hit&&!a.flash&&!a.frozen&&!a.stun&&!a.rooted&&!a.attack&&!a.swimming&&!a.jumpHeight){
   const rock=chooseRock(g,a,null,100);s.rockWait=55+hash(a.id+':rock:'+s.serial)*45;
   if(rock){Object.assign(s,rock);s.rockCasual=true;s.serial++;s.hops=0;s.safeFor=0;s.stuck=0;setPhase(s,'approach',4);return true;}
  }
  if(!threat||s.wait>0||s.retry>0)return false;
 }
 const impaired=a.frozen>0||a.stun>0||a.rooted>0,injured=a.hit>0||a.flash>0;
 for(const key of ['frozen','stun','rooted','hit','flash','cooldown','invuln'])a[key]=Math.max(0,(a[key]||0)-dt);
 if(impaired||injured&&a.groundHeight>0){
  if(a.groundHeight>0&&s.phase!=='drop')beginDrop(g,a,s,false,threat);
  else if(!a.groundHeight){s.phase='ground';s.wait=.4;pose(a,'freeze',false);return true;}
 }
 if(s.phase==='ground'){

  s.serial++;s.hops=0;s.safeFor=0;s.rockCasual=false;s.nightRoost=false;
  const choice=chooseAnchor(g,a,threat,!!fox);
  if(!choice){if(fox){a.squirrelTree={phase:'escape',elapsed:0,duration:1.45,escapeAngle:Math.atan2(a.y-fox.y,a.x-fox.x),serial:s.serial};pose(a,'scamper',true);return true;}s.retry=2.5;return false;}
  Object.assign(s,choice);setPhase(s,'approach',5);s.stuck=0;return true;
 }
 if(s.phase==='escape'){
  s.elapsed+=dt;const angle=s.escapeAngle??0,step=(a.speed||112)*dt;
  const ox=a.x,oy=a.y;
  const moved=moveNaturalSquirrelGround(g,a,Math.cos(angle)*step,Math.sin(angle)*step,dt,'escape',!!threat);
  if(moved>.01)face(a,a.x-ox,a.y-oy);
  pose(a,'scamper',moved>0);
  if(s.elapsed>=s.duration){a.squirrelTree={phase:'ground',wait:3,serial:s.serial,lastTree:s.lastTree};return false;}
  return true;
 }
 if(s.phase!=='drop'){
  s.check=(s.check||0)-dt;
  if(s.check<=0){s.check=.25;
   const refuge=validAnchor(g,s.anchor);
   // Non-melee tree damage routes (fire, vehicle, area effects) can update
   // native harvest progress outside environment.harvest. The regular hit
   // hook is immediate; this bounded existing validation catches those too.
   const damaged=refuge&&a.groundHeight>0&&Number.isFinite(s.treeHarvest)&&(Number(refuge.harvest)||0)>s.treeHarvest;
   if(refuge&&!Number.isFinite(s.treeHarvest))s.treeHarvest=Number(refuge.harvest)||0;
   if(damaged){beginDrop(g,a,s,true,threat||alert||treeBase(refuge));pose(a,'leap',true);a.poseTime=0;}
   else if(!refuge||s.phase==='hop'&&!validAnchor(g,s.next)){
    if(a.groundHeight>0)beginDrop(g,a,s,true,threat||alert);else{setPhase(s,'ground',.1);s.retry=2;return false;}
   }else if(s.phase==='perch'&&s.anchor.kind==='rock'&&refuge.coastal){
    const updated=squirrelRockAnchor(g,refuge);if(updated){s.anchor=updated;plant(a,updated.x,updated.y,updated.lift);}
   }else if(s.phase==='perch'&&s.anchor.kind!=='rock'&&!s.anchor.elbow){
    const updated=squirrelTreeAnchors(refuge).find(q=>q.branch===s.anchor.branch);
    if(updated){s.from={x:a.x,y:a.y,lift:a.groundHeight};s.anchor=updated;setPhase(s,'branch',.48);}
   }
  }
 }
 s.elapsed=s.phase==='sleep'?Math.min(1,(s.elapsed||0)+dt):s.elapsed+dt;const u=clamp(s.elapsed/s.duration,0,1),anchor=s.anchor;
 if(s.phase==='approach'){
  if(!alert&&!s.rockCasual&&!(night&&s.nightRoost)){setPhase(s,'ground',.1);s.wait=.4;return false;}
  const dx=s.ground.x-a.x,dy=s.ground.y-a.y,d=Math.hypot(dx,dy),step=Math.min(d,(a.speed||112)*dt*(threat?1.2:.65));
  if(d<3){beginClimb(a,s);return true;}
  const ox=a.x,oy=a.y;
  const moved=moveNaturalSquirrelGround(g,a,dx/d*step,dy/d*step,dt,'approach',!!threat);
  // A detour must not keep an unreachable refuge episode alive forever.
  if(moved<step*.15)s.stuck+=dt;else s.stuck=0;
  if(s.stuck>.7||u===1){setPhase(s,'ground',.1);s.retry=2;s.lastTree=anchor.tree;return false;}
  face(a,a.x-ox,a.y-oy);pose(a,'scamper',moved>0);return true;
 }
 if(s.phase==='climb'&&anchor.kind==='rock'){
  const t=ease(u),arc=Math.sin(u*Math.PI)*10;
  plant(a,mix(s.from.x,anchor.x,t),mix(s.from.y,anchor.y,t),mix(s.from.lift||0,anchor.lift,t)+arc);
  face(a,anchor.x-s.from.x,anchor.y-s.from.y);pose(a,'leap',true);a.poseTime=u;
  if(u===1){setPhase(s,'perch',2.2+hash(a.id+':rockperch:'+s.serial)*3);s.serial++;}
  return true;
 }
 if(s.phase==='climb'){
  const t=ease(u),stem=anchor.stem;plant(a,mix(s.from.x,stem.x,t),mix(s.from.y,stem.y,t),mix(s.from.lift||0,stem.lift,t));
  face(a,anchor.side,.1);pose(a,'scamper',true);
  if(u===1){s.from={...stem};setPhase(s,'branch',.34);}
  return true;
 }
 if(s.phase==='branch'){
  const bend=anchor.elbow,from=bend&&u>.48?bend:s.from,to=bend&&u<=.48?bend:anchor,v=bend?(u<=.48?u/.48:(u-.48)/.52):u;plant(a,mix(from.x,to.x,v),mix(from.y,to.y,v),mix(from.lift,to.lift,v));face(a,anchor.side,0);pose(a,'walk',true);
  if(u===1){setPhase(s,'perch',1.8+hash(a.id+':'+s.serial)*3.1);s.serial++;}
  return true;
 }
 if(s.phase==='sleep'){
  if(!night||alert){setPhase(s,'perch',2);s.nightRoost=false;s.safeFor=0;
   if(!night&&!alert){s.lastTree=anchor.tree;setPhase(s,'return',.3);pose(a,'walk',true);}
   else pose(a,'freeze',false);
   return true;
  }
  plant(a,anchor.x,anchor.y,anchor.lift);pose(a,'sleep',false);return true;
 }
 if(s.phase==='perch'){
  if(night&&!alert&&anchor.kind!=='rock'){s.nightRoost=true;setPhase(s,'sleep',1);plant(a,anchor.x,anchor.y,anchor.lift);pose(a,'sleep',false);return true;}
  plant(a,anchor.x,anchor.y,anchor.lift);pose(a,u>.42&&u<.85?'idle_groom':'freeze',false);
  s.safeFor=alert?0:(s.safeFor||0)+dt;
  if(s.safeFor>=5+hash(a.id+':calm:'+s.serial)*4){s.lastTree=anchor.tree;if(anchor.kind==='rock')beginDescend(a,s);else setPhase(s,'return',.3);return true;}
  if(u===1){
   // Remain in the refuge while a player hangs around. Only occasionally
   // change branches if that danger is very near, and cap the episode at two.
   const close=anchor.kind!=='rock'&&threat&&sq(a,threat)<100**2&&(s.hops||0)<2;
   const hop=close&&hash(a.id+':hop:'+s.serial)>.28?chooseHop(g,a,s):null;
   if(hop){s.hops=(s.hops||0)+1;s.next=hop.anchor;s.nextGround=hop.ground;s.from={x:a.x,y:a.y,lift:a.groundHeight};setPhase(s,'hop',Math.max(.32,hop.d/165));}
   else{setPhase(s,'perch',2.5+hash(a.id+':stay:'+s.serial)*2.2);s.serial++;}
  }return true;
 }
 if(s.phase==='hop'){
  const next=s.next,t=ease(u),arc=Math.sin(u*Math.PI)*Math.min(28,12+Math.hypot(next.x-s.from.x,next.y-s.from.y)*.16);
  plant(a,mix(s.from.x,next.x,t),mix(s.from.y,next.y,t),mix(s.from.lift,next.lift,t)+arc);
  face(a,next.x-s.from.x,next.y-s.from.y);pose(a,'leap',true);a.poseTime=u;
  if(u===1){s.lastTree=anchor.tree;s.anchor=next;s.ground=s.nextGround;s.treeHarvest=Number(findTree(g,next)?.harvest)||0;delete s.next;delete s.nextGround;setPhase(s,'perch',1.8+hash(a.id+':'+s.serial)*2.7);s.serial++;}
  return true;
 }
 if(s.phase==='return'){
  if(threat){s.from={x:a.x,y:a.y,lift:a.groundHeight};s.safeFor=0;setPhase(s,'branch',.34);return true;}
  const bend=anchor.elbow,from=bend&&u>.52?bend:anchor,to=bend&&u<=.52?bend:anchor.stem,v=bend?(u<=.52?u/.52:(u-.52)/.48):u;plant(a,mix(from.x,to.x,v),mix(from.y,to.y,v),mix(from.lift,to.lift,v));
  face(a,-anchor.side,0);pose(a,'walk',true);if(u===1)beginDescend(a,s);return true;
 }
 if(s.phase==='descend'||s.phase==='drop'){
  if(s.phase==='descend'&&threat){beginClimb(a,s);return true;}
  const landing=s.phase==='drop'?(s.landing??=safeLanding(g,a,s)):s.ground;
  const falling=s.phase==='drop',leaping=falling&&s.leapOut,rockJump=anchor?.kind==='rock',t=leaping||rockJump?ease(u):falling?u*u:ease(u);
  const lift=falling?s.from.lift*(1-u*u)+(leaping?Math.sin(u*Math.PI)*15:0):s.from.lift*(1-t)+(rockJump?Math.sin(u*Math.PI)*8:0);
  plant(a,mix(s.from.x,landing.x,t),mix(s.from.y,landing.y,t),lift);
  if(leaping||rockJump){face(a,landing.x-s.from.x,landing.y-s.from.y);pose(a,'leap',true);a.poseTime=u;}
  else{face(a,-(anchor?.side||1),0);pose(a,'scamper',true);}
  if(u===1){
   grounded(a);
   if(leaping)a.squirrelTree={phase:'escape',elapsed:0,duration:1.45,escapeAngle:Math.atan2(landing.y-s.from.y,landing.x-s.from.x),serial:s.serial,lastTree:anchor?.tree};
   else a.squirrelTree={phase:'ground',wait:1.4+hash(a.id+':ground:'+s.serial)*2.6,serial:s.serial,lastTree:anchor?.tree,rockWait:s.rockWait};
  }
  return true;
 }
 grounded(a);return false;
}
/** Current refuge foliage for visual layering. No broad per-frame tree search:
 * anchors carry a weak tree reference populated by the existing validation. */
export function squirrelRefugeTree(g,a){
 const s=a?.squirrelTree;if(a?.kind!=='squirrel'||a.hp<=0||!(a.groundHeight>12)||!s)return null;
 let anchor=s.anchor;
 if(s.phase==='hop'){
  const u=clamp((s.elapsed||0)/Math.max(.1,s.duration||.1),0,1);
  if(u>.80)anchor=s.next;else if(u>.20)return null;
 }else if(!['branch','perch','sleep','return'].includes(s.phase))return null;
 if(!anchor||anchor.kind==='rock')return null;
 const p=anchorTrees.has(anchor)?anchorTrees.get(anchor):findTree(g,anchor);
 return liveTree(p)?p:null;
}
export function squirrelCanopyDepth(a,depth){return a?.kind==='squirrel'&&a.groundHeight>0&&a.squirrelTree?fossilSquirrelDepth(a,Math.max(depth,a.y+.3)):depth;}
export function squirrelClimbAngle(a){
 if(fossilSquirrelState(a?.squirrelTree))return fossilSquirrelAngle(a);
 const phase=a?.squirrelTree?.phase;if(a?.squirrelTree?.anchor?.kind==='rock'||!['climb','descend'].includes(phase))return 0;
 // Mouse's real side-facing scamper is rotated along the trunk, not a new
 // animation or floating sideways walk. East faces right; west faces left.
 const east=a.faceX>=0;
 return (phase==='climb'?(east?-1:1):(east?1:-1))*Math.PI/2;
}

// Stable sparse habitat slots, at most one per 480px cell; no global spawn
// sweep. Store sleeping actor snapshots in the existing Wilds progress map
// (which is persisted and reality-scoped) or Classic wild-fauna state.
const scans=new WeakMap(),CELL=480,PREFIX='squirrel-canopy:';
function populationRecords(g){
 if(g.trainTest)return g.trainTest.wildBiomeSpawns??={};
 if(g.wildFaunaState)return g.wildFaunaState.squirrelCanopy??={};
 return null;
}
function suspendSnowSquirrel(g,a){
 if(!a.squirrelHomeKey)return;
 const records=populationRecords(g),home={x:a.homeX??a.x,y:a.homeY??a.y};if(!records)return;
 if(squirrelSnowHabitat(g,home.x,home.y)){delete records[a.squirrelHomeKey];return;}
 const now=g.trainTest?.time??g.time??0;
 // A wandering woodland animal that strayed into a snowy cell goes dormant
 // at its valid home; it isn't killed or rerolled, and doesn't pop back in.
 records[a.squirrelHomeKey]={home,squirrelActor:{x:home.x,y:home.y,faceX:a.faceX,faceY:a.faceY,hp:a.hp,groundHeight:0,squirrelTree:null,squirrelVariant:a.squirrelVariant||'red'},seenAt:now,snowRestUntil:now+30};
}function habitatKey(p){const b=ROCK_KINDS.has(p.kind)?rockBase(p):treeBase(p);return PREFIX+Math.floor(b.x/CELL)+':'+Math.floor(b.y/CELL);}
function restorePopulationActor(g,record,key,spot){
 const saved=record?.squirrelActor??{},savedSurface=squirrelGroundSurface(g,saved.x??spot.x,saved.y??spot.y),p=(squirrelSnowHabitat(g,saved.x??spot.x,saved.y??spot.y)||savedSurface==='water'||savedSurface==='quicksand')?{hp:saved.hp}:saved,treeState=p.squirrelTree&&structuredClone(p.squirrelTree);
 const a={id:g.nextId++,kind:'squirrel',skin:'squirrel',wildlife:true,wildlifePackKind:'squirrel',squirrelHomeKey:key,
  x:p.x??spot.x,y:p.y??spot.y,homeX:spot.x,homeY:spot.y,faceX:p.faceX??0,faceY:p.faceY??1,squirrelVariant:['gray','coastal'].includes(p.squirrelVariant)?p.squirrelVariant:'red',
  hp:22,maxHp:22,speed:112,damage:0,faction:'neutral',step:0,flash:0,frozen:0,attack:0,cooldown:1,moving:false,state:'idle'};
 g.configureCreature?.(a,false);
 a.faction='neutral';assignSquirrelHabitatVariant(g,a);a.hp=Math.max(1,Math.min(a.maxHp||22,p.hp??a.hp));a.groundHeight=p.groundHeight||0;
 if(treeState){a.squirrelTree=treeState;if(fossilSquirrelState(treeState)){plant(a,spot.x,spot.y);grounded(a);}else if(a.groundHeight>0&&!validAnchor(g,treeState.anchor))clearSquirrelCanopy(g,a);}
 if(p.squirrelForage&&Number.isFinite(p.squirrelForage.cooldown))a.squirrelForage={phase:'idle',serial:Math.max(0,Math.floor(p.squirrelForage.serial||0)),cooldown:Math.max(0,Math.min(100,p.squirrelForage.cooldown))};
 g.enemies.push(a);return a;
}
function sleepingRecord(a,time){
 // A distant fossil devotee wakes on real ground, never suspended on a
 // remembered rib after its scene has changed. HP and home stay persistent.
 if(fossilSquirrelState(a.squirrelTree))return {home:{x:a.homeX,y:a.homeY},squirrelActor:{x:a.homeX,y:a.homeY,faceX:a.faceX,faceY:a.faceY,hp:a.hp,groundHeight:0,squirrelTree:null,squirrelVariant:a.squirrelVariant||'red'},seenAt:time};
 return {home:{x:a.homeX,y:a.homeY},squirrelActor:{x:a.x,y:a.y,faceX:a.faceX,faceY:a.faceY,hp:a.hp,groundHeight:a.groundHeight||0,squirrelTree:a.squirrelTree?structuredClone(a.squirrelTree):null,squirrelForage:squirrelForageCheckpoint(a),squirrelVariant:a.squirrelVariant||'red'},seenAt:time};
}
export function tickSquirrelPopulation(g,dt){
 if(!surface(g)||g.phase!=='play'&&g.phase!=='won'||g.paused)return 0;
 // Expedition layer swap keeps separate arrays; throttle by world / scene
 // rather than by the currently selected camera.
 const key=g.trainTest?.design??g;
 let cadence=scans.get(key);if(!cadence){cadence={elapsed:1};scans.set(key,cadence);}
 cadence.elapsed+=dt;if(cadence.elapsed<.75)return 0;cadence.elapsed=0;
 const players=(g.players||[]).filter(validPlayer),records=populationRecords(g);
 if(!records||!players.length)return 0;
 const now=g.trainTest?.time??g.time??0,remove=new Set(),active=new Set(),actors=[];
 for(const a of g.enemies||[]){
  if(a.kind!=='squirrel')continue;
  if(isNaturalSquirrel(a)&&squirrelSnowHabitat(g,a.x,a.y)){suspendSnowSquirrel(g,a);remove.add(a);continue;}
  if(!a.squirrelHomeKey){if(a.hp>0&&isNaturalSquirrel(a))actors.push(a);continue;}
  if(!isNaturalSquirrel(a)){
   records[a.squirrelHomeKey]={home:{x:a.homeX,y:a.homeY},defeatedAt:now};delete a.squirrelHomeKey;continue;
  }
  active.add(a.squirrelHomeKey);
  if(a.hp<=0){records[a.squirrelHomeKey]??={home:{x:a.homeX,y:a.homeY},defeatedAt:now};continue;}
  if(!players.some(p=>sq(p,a)<950**2)){records[a.squirrelHomeKey]=sleepingRecord(a,now);remove.add(a);}
  else actors.push(a);
 }
 if(remove.size)g.enemies=g.enemies.filter(a=>!remove.has(a));
 if(actors.length>=SQUIRREL_TREE_LIMITS.maxActive)return 0;
 // Native collision chunks are generated by movement, so no artificial
 // terrain generation or renderer cache mutation is necessary.
 let count=0;
 // The hollow gets two stable ground-based habitat slots, prioritized only
 // near the landmark, within the ordinary global/local cap and wake radius.
 // Existing woodland animals count too; no camera-dependent duplicate flock.
 if(fossilWildlifeSurface(g))for(const slot of FOSSIL_SQUIRREL_SLOTS){
  if(active.has(slot.key))continue;
  const r=records[slot.key];
  if(r?.snowRestUntil>now||r?.defeatedAt!=null&&now-r.defeatedAt<600)continue;
  const spots=r?.home?[r.home,...slot.points]:slot.points;
  for(const point of spots){
   const p=players.find(p=>sq(p,point)<=SQUIRREL_TREE_LIMITS.wakeRadius**2&&actors.filter(a=>sq(p,a)<SQUIRREL_TREE_LIMITS.wakeRadius**2).length<SQUIRREL_TREE_LIMITS.maxLocal);
   if(!p||players.some(other=>sq(other,point)<145**2)||actors.some(a=>sq(a,point)<115**2)||!squirrelDryGround(g,point.x,point.y)||g.blocked?.(point.x,point.y,8,false,false,false,0))continue;
   const actor=restorePopulationActor(g,r,slot.key,point);
   actors.push(actor);active.add(slot.key);return 1;
  }
 }
 for(const p of players){
  if(actors.filter(a=>sq(p,a)<SQUIRREL_TREE_LIMITS.wakeRadius**2).length>=SQUIRREL_TREE_LIMITS.maxLocal)continue;
  const candidates=new Map();
  const habitatProps=[...nearbySquirrelTrees(g,p.x,p.y,540),...nearbySquirrelRocks(g,p.x,p.y,540).filter(r=>squirrelBeachHabitat(g,rockBase(r).x,rockBase(r).y,r))];
  for(const tree of habitatProps){
   const home=ROCK_KINDS.has(tree.kind)?rockBase(tree):treeBase(tree),distance=Math.sqrt(sq(p,home));if(distance<145||distance>540)continue;
   const key=habitatKey(tree);if(active.has(key)||(!records[key]?.squirrelActor&&hash(key+':'+g.seed)<.55))continue;
   if(players.some(other=>sq(other,home)<145**2))continue;
   const previous=candidates.get(key);
   if(!previous||hash(treeKey(tree))<hash(treeKey(previous)))candidates.set(key,tree);
  }
  const ordered=[...candidates.entries()].sort(([a],[b])=>Number(!!records[b]?.squirrelActor)-Number(!!records[a]?.squirrelActor)||a.localeCompare(b));
  for(const [key,tree] of ordered){
   if(actors.length>=SQUIRREL_TREE_LIMITS.maxActive||actors.filter(a=>sq(p,a)<SQUIRREL_TREE_LIMITS.wakeRadius**2).length>=SQUIRREL_TREE_LIMITS.maxLocal)break;
   if(active.has(key))continue;
   const r=records[key];if(r?.snowRestUntil>now||r?.defeatedAt!=null&&now-r.defeatedAt<600)continue;
   const point=r?.home&&squirrelDryGround(g,r.home.x,r.home.y)&&!g.blocked?.(r.home.x,r.home.y,8,false,false,false,0)?r.home:approachPoint(g,tree,p);
   if(!point||!squirrelDryGround(g,point.x,point.y)||players.some(other=>sq(other,point)<135**2)||actors.some(a=>sq(a,point)<215**2))continue;
   const actor=restorePopulationActor(g,r,key,point);
   active.add(key);actors.push(actor);count++;
   if(count>=1)return count;
  }
 }
 return count;
}









