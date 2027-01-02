import {wildHomestead} from './wild-homestead-layout.mjs';
import {expeditionSceneFor,expeditionLayersActive} from './expedition-player-layers.mjs';
import {setHouseDoorOpen} from './house-door-motion.mjs';
import {breakPlantEventWindow} from './structure-destruction.mjs';
import {sectionBlocked} from './structure-sections.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const activeHome=g=>g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&g.house?wildHomestead(g.trainTest.design):null;
const identity=b=>b.id??b.kind+':'+b.x+':'+b.y;
const role=e=>e.wildPlantRole||e.boardPlantRole;
const eligibleMaw=e=>e?.kind==='carnivorous_flower'&&e.hp>0&&!!role(e)&&!e.controlledBy&&!['ally','neutral'].includes(e.faction);
const protectedAsset=b=>b.destructible===false||b.locked||b.lock||b.lockedBy||b.questId||b.progressionLocked||b.portal||b.portalId||b.floo||b.requiredItem||b.requiredKey||b.keyId||b.transition;
const allowed=(b,e)=>!b.destroyed&&!protectedAsset(b)&&
 (b.kind==='door'&&!b.open&&role(e)==='giant'||b.kind==='window');
// A legacy pane marked "broken" may still block ground-level passage.
// Section destruction opens the actual aperture instead of phasing through.
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const normal=b=>b.w>=b.h?{x:0,y:1}:{x:1,y:0};
const side=(p,c,n)=>(p.x-c.x)*n.x+(p.y-c.y)*n.y;
const sameSide=(p,c,n,sign)=>side(p,c,n)*sign>8;
const inside=(home,p)=>home.floors.some(f=>p.x>=f.x&&p.x<f.x+f.w&&p.y>=f.y&&p.y<f.y+f.h);
const sceneFor=(g,p)=>expeditionSceneFor(g,expeditionLayersActive(g)?p:undefined);
const findPlayer=(g,id)=>(g.players||[]).find(p=>p.id===id&&p.hp>0&&!p.room&&!p.disconnected&&!p.spectator&&!p.nothingDesktop&&sceneFor(g,p)===expeditionSceneFor(g));
// This exception is only for an actual occupied ordinary-home floor. It
// cannot turn a yard, street, portal room or another reality into a target.
export function mawHomeOccupant(g,p){
 const home=activeHome(g);
 return !!home&&!!p&&findPlayer(g,p.id)===p&&inside(home,p);
}
// Rooms in the ordinary authored house have named center points but not
// separate floor rectangles. Prove the adjacent room from the real aperture
// rather than picking the nearest label or matching a broad half-plane.
// Furniture does not block hearing; intervening authored walls/doors do.
function crossesRect(a,b,r){
 let lo=0,hi=1;
 for(const [start,delta,min,max]of [[a.x,b.x-a.x,r.x,r.x+r.w],[a.y,b.y-a.y,r.y,r.y+r.h]]){
  if(Math.abs(delta)<1e-7){if(start<min||start>max)return false;continue;}
  const t1=(min-start)/delta,t2=(max-start)/delta;
  lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
  if(lo>hi)return false;
 }
 return hi>=0&&lo<=1;
}
function adjacentRoom(home,asset,a,p){
 if(!inside(home,a)||!inside(home,p))return false;
 // Distinct rooms may share one giant floor tile; do not hear past another
 // authored doorway, even when it is open, or through an intact wall.
 for(const wall of [...home.walls,...home.doors]){
  if(wall===asset||wall.destroyed||!['wall','window','door'].includes(wall.kind))continue;
  if(crossesRect(a,p,wall))return false;
 }
 const samples=Math.ceil(distance(a,p)/16);for(let i=1;i<samples;i++){
  const u=i/samples;if(!inside(home,{x:a.x+(p.x-a.x)*u,y:a.y+(p.y-a.y)*u}))return false;
 }
 return true;
}
function openingGeometry(home,asset,sign){
 const c=center(asset),n=normal(asset),width=n.x?asset.w:asset.h,d=width/2+14;
 const approach={x:c.x+sign*n.x*d,y:c.y+sign*n.y*d},far={x:c.x-sign*n.x*d,y:c.y-sign*n.y*d};
 // Window breaching belongs to tendrils approaching from outside; doors
 // may separate rooms or the exterior, but the heard room must be inside.
 if(!inside(home,far)||asset.kind==='window'&&inside(home,approach))return null;
 // An apparent window overlaid by a second authored wall is not a genuine
 // traversable aperture. Prove a 9-unit radius centerline past the jamb
 // excluding this one pane/door only; other walls keep their native collision.
 const steps=Math.ceil(distance(approach,far)/3);
 for(let i=0;i<=steps;i++){
  const u=i/steps,x=approach.x+(far.x-approach.x)*u,y=approach.y+(far.y-approach.y)*u;
  if(home.walls.some(w=>w!==asset&&sectionBlocked(w,x,y,9))||home.doors.some(d=>d!==asset&&!d.open&&sectionBlocked(d,x,y,9)))return null;
 }
 return {center:c,normal:n,sign,approach,far};
}
function audibleDoorNoise(g,home,asset,opening,sourceId){
 const scene=expeditionSceneFor(g),{center:c,normal:n,sign,approach,far}=opening;
 let heard=null;
 for(const event of g.noises||[]){
  if(event.sourceId!==sourceId||event.playerSource!==true||event.scene!==scene||!(event.age>=0&&event.age<5.5)||!(event.radius>0)||distance(event,approach)>event.radius||distance(event,c)>185||!sameSide(event,c,n,-sign)||!adjacentRoom(home,asset,far,event))continue;
  if(!heard||event.age<heard.age)heard=event;
 }
 return heard;
}
export function selectMawOpening(g,e,target,from,maxLength,routeFn){
 if(!eligibleMaw(e)||target?.id==null||maxLength<25)return null;
 const home=activeHome(g),p=findPlayer(g,target.id);if(!home||!p)return null;
 const candidates=[];
 for(const asset of [...home.walls,...home.doors]){
  if(!allowed(asset,e))continue;
  const c=center(asset),n=normal(asset),sign=Math.sign(side(from,c,n));
  if(!sign||Math.abs(side(from,c,n))<8||distance(c,from)>maxLength+12)continue;
  const geometry=openingGeometry(home,asset,sign);
  if(!geometry||asset.kind==='window'&&inside(home,from))continue;
  const opening={assetId:identity(asset),kind:asset.kind,...geometry,targetId:p.id};
  if(asset.kind==='door'){
   // Eyes must not track a player through walls. Only the genuine last-heard
   // room-local event establishes the destination and remains valid under
   // pressure. A moving silent player is not a new sound.
   const noise=audibleDoorNoise(g,home,asset,opening,p.id);if(!noise)continue;
   opening.goal={x:noise.x,y:noise.y};
  }else{
   if(!sameSide(p,c,n,-sign)||distance(p,c)>185||!adjacentRoom(home,asset,geometry.far,p))continue;
   opening.goal={x:p.x,y:p.y};
  }
  candidates.push(opening);
 }
 candidates.sort((a,b)=>distance(a.approach,from)-distance(b.approach,from));
 // Bound structure probing: no house-wide navigation search each frame.
 for(const opening of candidates.slice(0,2)){
  const path=routeFn(from,opening.approach,maxLength);
  if(path.length>1&&distance(path.at(-1),opening.approach)<3)return {...opening,path};
 }
 return null;
}
export function validateMawOpening(g,e,opening){
 const home=activeHome(g),p=findPlayer(g,opening.targetId);
 if(!home||!p||!eligibleMaw(e))return null;
 const asset=(opening.kind==='door'?home.doors:home.walls).find(b=>identity(b)===opening.assetId);
 if(!asset||!allowed(asset,e)||asset.kind!==opening.kind)return null;
 const geometry=openingGeometry(home,asset,opening.sign);
 if(!geometry||distance(geometry.approach,opening.approach)>.5)return null;
 Object.assign(opening,geometry);
 if(opening.kind==='door'){
  const heard=audibleDoorNoise(g,home,asset,opening,p.id);if(!heard)return null;
  opening.goal={x:heard.x,y:heard.y};
 }else{
  if(!sameSide(p,opening.center,opening.normal,-opening.sign)||distance(p,opening.center)>185||!adjacentRoom(home,asset,geometry.far,p))return null;
  opening.goal={x:p.x,y:p.y};
 }
 return asset;
}
export function breachMawOpening(g,e,opening){
 const asset=validateMawOpening(g,e,opening);if(!asset)return false;
 if(opening.kind==='door'){
  setHouseDoorOpen(asset,true,g.time||0);
  g.onSound?.('doorOpen',opening.center);g.persist?.();return !!asset.open;
 }
 return breakPlantEventWindow(g,asset);
}
