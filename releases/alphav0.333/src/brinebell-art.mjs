import {drawBrinebellArch,brinebellArchVisible} from './brinebell-stone-arch.mjs';
import {iriDreamGeometry,iriDreamVisible,iriDreamActors,iriDreamDiscovered,IRI_PRIMARY} from './iri-dream.mjs';
import {drawIriCircle,drawIriCandle} from './iri-dream-art.mjs';
import {railwaySurface} from './railway-water.mjs';
import {drawSupportWake} from './static-support-wake.mjs';
import {drawBedSleeper} from './house-living.mjs';
import {shadeHarborFloor,dressWindow} from './brinebell-room-art.mjs';
import {drawHarborPlant} from './brinebell-flora.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {deckPosition,drawSchooner,drawSchoonerWake} from './brinebell-schooner.mjs';
import {drawBush} from './forest.mjs';
import {drawBeachGull} from './beach-art.mjs';
import {drawFiddleNotes} from './brinebell-fiddle.mjs';
import {paintHouseAO} from './ambient-occlusion.mjs';
import {drawHouseWall,drawHouseFloor,houseFenceBands,drawHouseFenceBand,isVerticalHouseFence} from './house-architecture-art.mjs';
import {stoneBridgeDeck,BRINEBELL_FIELD_FENCES,BRINEBELL_WOOD_PIERS,brinebellSurface,BRINEBELL_DOCKS,OWNED_PIER,BRINEBELL_ROADS,brinebellBuildings,townScale,surveyPoint} from './brinebell-layout.mjs';
import {BRINEBELL_REFERENCE as frame} from './brinebell-reference-plan.mjs';
import {chimneySmoke,yardPlanting,harborGardenSubjects} from './brinebell-gardens.mjs';
import {drawHarborBuilding} from './brinebell-buildings-art.mjs';
import {brinebellLampStrength,drawBrinebellFacadeLight} from './brinebell-lighting.mjs';
import {drawHarborGround,drawHarborTree,harborWoodland,harborCrownOccludes} from './brinebell-ground-art.mjs';
import {drawBrinebellFixture} from './brinebell-fixture-art.mjs';
import {timeOfDay} from './night-cycle.mjs';
import {brinebellActors,brinebellSheep} from './brinebell.mjs';
import {brinebellBoats} from './brinebell-boats.mjs';
const visible=(b,x,y,r)=>x+r>b.left&&x-r<b.right&&y+r>b.top&&y-r<b.bottom;
const occupied=(h,g)=>g.players.some(p=>!p.room&&h.floors.some(f=>p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h));
const overlaps=(b,r)=>r.x+r.w>b.left&&r.x<b.right&&r.y+r.h>b.top&&r.y<b.bottom;
function paintDock(c,d,g,bounds){
 const water=(x,y)=>railwaySurface(g.trainTest.design,x,y);
 const vertical=d.x===d.pierX,length=Math.hypot(d.pierX-d.x,d.pierY-d.y),steps=Math.ceil(length/11);
 const left=Math.min(d.x,d.pierX)-(vertical?24:5),top=Math.min(d.y,d.pierY)-(vertical?5:24);
 const width=vertical?48:length+10,height=vertical?length+10:48;
 c.fillStyle='#14283666';c.fillRect(left+4,top+7,width,height);
 c.fillStyle='#493832';c.fillRect(left,top,width,height+3);
 for(let i=0;i<=steps;i++){
  const x=d.x+(d.pierX-d.x)*i/steps,y=d.y+(d.pierY-d.y)*i/steps;
  c.fillStyle=i%3?'#9c7a50':'#af8c5d';c.fillRect(x-(vertical?24:5),y-(vertical?5:24),vertical?48:10,vertical?10:48);
  c.fillStyle='#654735';
  for(const side of [-1,1])c.fillRect(x+(vertical?side*18:0),y+(vertical?0:side*18),2,2);
  if(i%8===0||i===steps)for(const side of [-1,1]){
   const px=x+(vertical?side*24:0)-3,py=y+(vertical?0:side*24)-6;
   const foot={x:px+3,y:py+11,halfWidth:4,halfDepth:3};
   const edgeX=foot.x+(vertical?side*8:0),edgeY=foot.y+(vertical?0:side*8);
   drawSupportWake(c,foot,g.time,water,{bounds,wet:water(edgeX,edgeY)!=='grass'});
   c.fillStyle='#493832';c.fillRect(px,py,7,11);
   c.fillStyle='#886042';c.fillRect(px+1,py+3,3,7);
   c.fillStyle='#d3b27a';c.fillRect(px,py,7,3);
  }
 }
}
export function drawBrinebellPierWater(c,g,bounds){
 for(const d of BRINEBELL_WOOD_PIERS){if(!overlaps(bounds,d))continue;
  for(let y=d.y+9;y<d.y+d.h;y+=46)for(const x of [d.x+3,d.x+d.w-3]){
   const water=(a,b)=>brinebellSurface(a,b,true)??railwaySurface(g.trainTest.design,a,b);
   if(water(x,y)==='grass')continue;
   drawSupportWake(c,{x,y:y+3,halfWidth:3,halfDepth:3},g.time,water,{bounds});
   c.fillStyle='#493832';c.fillRect(Math.round(x-2),Math.round(y-d.height),5,d.height+3);
   c.fillStyle='#8c704a';c.fillRect(Math.round(x-1),Math.round(y-d.height),2,d.height);
  }
 }
}
export function drawBrinebellWoodPiers(c,g,bounds){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return;
 for(const d of BRINEBELL_WOOD_PIERS){if(!overlaps(bounds,d))continue;
  const x=Math.round(d.x),y=Math.round(d.y-d.height),w=Math.round(d.w),h=Math.round(d.h);
  c.fillStyle='#45372c';c.fillRect(x,y,w,h+5);c.fillStyle='#70513b';c.fillRect(x+2,y+2,w-4,h);
  for(let j=0;j<h;j+=12){
   const n=Math.min(11,h-j);c.fillStyle=j%48?'#9c7a50':'#af8c5d';c.fillRect(x+4,y+j,w-8,n);
   c.fillStyle='#c4a572';c.fillRect(x+10,y+j+1,Math.round(w*.45),1);
   c.fillStyle='#654735';for(const dx of [8,w-12])c.fillRect(x+dx,y+j+4,2,2);
  }
  for(let j=9;j<h;j+=46)for(const dx of [3,w-3]){
   c.fillStyle='#493832';c.fillRect(x+dx-5,y+j-13,10,17);
   c.fillStyle='#886042';c.fillRect(x+dx-3,y+j-10,6,12);
   c.fillStyle='#d3b27a';c.fillRect(x+dx-5,y+j-13,10,4);
  }
 }
}
export function drawBrinebellGround(c,g,bounds){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return;
 const dream=iriDreamGeometry(g);
 // The Void is an alternate reality of the same village; keep the authored
 // geometry in the base scene so the shared Twilight grade and Dreamember
 // masks can recolor it. Do not replace the town with the single Iri room.
 for(const d of BRINEBELL_DOCKS.slice(1))if(visible(bounds,d.x,d.y,600)){
  paintDock(c,d,g,bounds);
  const x=d.pierX??d.x,y=d.pierY??d.y;
  if(!visible(bounds,x,y,50))continue;
  const vertical=Math.abs(d.x-x)<Math.abs(d.y-y);
  for(const side of [-1,1]){
   const a=x+(vertical?side*23:0),b=y+(vertical?0:side*23);
   const water=(px,py)=>railwaySurface(g.trainTest.design,px,py);
   drawSupportWake(c,{x:a,y:b+4,halfWidth:6,halfDepth:4},g.time,water,{bounds,wet:water(a+(vertical?side*10:0),b+4+(vertical?0:side*10))!=='grass'});
   c.fillStyle='#3e302c';c.fillRect(a-6,b-26,12,30);
   c.fillStyle='#ae7945';c.fillRect(a-4,b-23,6,25);
   c.fillStyle='#e9c27b';c.fillRect(a-7,b-27,14,5);
   for(const h of [11,15])c.fillRect(a-6,b-h,12,2);
  }
 }
 if(!visible(bounds,frame.x+frame.w/2,frame.y+frame.h/2,frame.w/2+750))return;
 drawHarborGround(c,bounds);
 for(const h of brinebellBuildings(g.trainTest.design)){
  const inside=occupied(h,g);
  if(overlaps(bounds,h.base)){
   yardPlanting(c,h);
   if(h.key==='forge'){
    const {x,y}=h;
    for(let row=0;row<13;row++){
     const half=Math.round(15-row*.7+Math.sin(row*2.1));
     c.fillStyle=row<4?'#f5b65f66':row<8?'#e9a75541':'#f0a14f22';
     c.fillRect(Math.round(x)-half,Math.round(y)+row,half*2,1);
    }
   }
  }
  if(inside&&h.floors.some(f=>overlaps(bounds,f))){
   drawHouseFloor(c,h);shadeHarborFloor(c,h);if(g.liveEditView?.shadows!==false)paintHouseAO(c,h,{bounds,material:'wood'});if(h.key==='herbs'&&iriDreamVisible(g,g.players,dream))drawIriCircle(c,dream,g.time||0);
  }
  for(const f of h.furniture)if(f.ground&&f.brinebellPart!=='stonebridge'&&f.brinebellPart!=='patiofence'&&(!f.brinebellHouse||inside)&&overlaps(bounds,f))drawBrinebellFixture(c,f,f.brinebellPart==='bell'?g:undefined);
 }
}
// The arch is composited after the lower water actors and before upper walkers.
function activeStoneArch(g){return brinebellBuildings(g.trainTest.design).some(h=>h.furniture.some(f=>f.brinebellPart==='stonebridge'&&!f.destroyed));}
export function drawBrinebellStoneBridge(c,g,bounds){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom||!brinebellArchVisible(stoneBridgeDeck,bounds)||!activeStoneArch(g))return;
 drawBrinebellArch(c,stoneBridgeDeck);
}
function iriSubjects(g,bounds,animator,owners){
 const geom=iriDreamGeometry(g),result=[];
 if(!geom||!overlaps(bounds,{x:geom.floor.x-80,y:geom.floor.y-180,w:geom.floor.w+160,h:geom.floor.h+260}))return result;
 const party=g.players.filter(p=>!owners?.length||owners.includes(p.id));
 // The common building/cutaway pass draws Sedge & Salve exactly once.
 if(!iriDreamVisible(g,party,geom))return result;
 result.push({depth:geom.candle.y,brinebellPaint:c=>drawIriCandle(c,geom,g.time||0)});
 for(const a of iriDreamActors(g,geom))result.push({depth:a.y,brinebellPaint:c=>animator.draw(c,a,g.time,48*(a.brinebellSpec.scale||1))});
 return result;
}
export function brinebellSubjects(g,bounds,animator,owners,treeOpacity=()=>1){
 if(!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return [];
 const twilight=!!g.trainTest.activeTwilightReality;
 const treePaint=(c,tree,apple=false)=>{
  const alpha=treeOpacity(tree,harborCrownOccludes);
  if(alpha===1){drawHarborTree(c,tree,g,apple);return;}
  c.save();c.globalAlpha*=alpha;drawHarborTree(c,tree,g,apple);c.restore();
 };
 const result=harborWoodland(bounds).map(tree=>({depth:tree.rootY,brinebellPaint:c=>treePaint(c,tree)}));
 if(brinebellArchVisible(stoneBridgeDeck,bounds)&&activeStoneArch(g))result.push({depth:stoneBridgeDeck.y+stoneBridgeDeck.h-2,brinebellPaint:c=>drawBrinebellArch(c,stoneBridgeDeck,true)});
 result.push(...harborGardenSubjects(bounds,g.time||0),...iriSubjects(g,bounds,animator,owners));
 const night=timeOfDay(g)==='night';
 const lampStrength=brinebellLampStrength(g);
 const clock=g.time||0;
 for(const [i,[u,v]] of [[210,520],[431,533],[720,456],[291,491]].entries()){
  const q=surveyPoint(u,v),phase=clock*.21+i*1.8,x=q.x+Math.sin(phase)*62,y=q.y+Math.cos(phase)*17;
  if(!twilight&&!night&&visible(bounds,x,y,35))result.push({depth:y+32,brinebellPaint:c=>drawBeachGull(c,{x,y:y-15},clock,i)});
 }
 for(const [i,[u,v]] of [[154,115],[198,107],[712,119],[332,274],[683,418]].entries()){
  const q=surveyPoint(u,v);
  if(!visible(bounds,q.x,q.y,80))continue;
  result.push({depth:q.y+15,brinebellPaint:c=>{
   for(let j=0;j<5;j++){const age=(clock*(night?.16:.19)+j*.231+i*.17)%1;
    const x=Math.round(q.x+Math.sin(age*4+i+j)*20+j*6),y=Math.round(q.y-age*32+Math.cos(clock+j)*3);
    c.save();c.globalAlpha*=Math.sin(age*Math.PI)*.93;c.fillStyle=night?'#f4d78a':i===2?'#d3b2cf':'#f4deb2';c.fillRect(x,y,2,2);c.restore();}
  }});
 }
 for(const h of brinebellBuildings(g.trainTest.design)){
  const f=h.floors[0],bottom=Math.max(...h.floors.map(f=>f.y+f.h)),lit=night||twilight&&h.key==='herbs';
  if(visible(bounds,f.x+f.w/2,(f.y+bottom)/2,Math.max(f.w,bottom-f.y)/2+85)&&!occupied(h,g))
   result.push({depth:bottom,brinebellPaint:c=>{drawHarborBuilding(c,h,lit);drawBrinebellFacadeLight(c,h,lampStrength);if(!twilight)chimneySmoke(c,h,g.time||0);}});
  if(overlaps(bounds,h.base)&&occupied(h,g)){
   for(const a of h.walls)if(a.kind==='window'&&!a.destroyed)result.push({
    depth:a.y+a.h+1,brinebellPaint:c=>dressWindow(c,a,h.key,lit)
   });
  }
  for(const tree of h.trees)if(!tree.depleted&&visible(bounds,tree.x,tree.y,190)){
   result.push({depth:tree.rootY,brinebellPaint:c=>tree.harborPlant?drawHarborPlant(c,tree,g):tree.kind==='bush'?drawBush(c,tree,g.time):treePaint(c,tree,tree.id.startsWith('apple-'))});
  }
 }
 for(const fence of BRINEBELL_FIELD_FENCES)if(visible(bounds,fence.x,fence.y,550)){
  if(isVerticalHouseFence(fence)){
   for(const band of houseFenceBands(fence))result.push({depth:band.depth,brinebellPaint:c=>drawHouseFenceBand(c,fence,band)});
  }else result.push({depth:fence.y+fence.h,brinebellPaint:c=>drawHouseWall(c,fence)});
 }
 // The inn's patio fence was previously painted below every actor as floor
 // decor. Sort the existing raster on its post-foot axis, like the other rails.
 for(const h of brinebellBuildings(g.trainTest.design))for(const f of h.furniture)
  if(f.brinebellPart==='patiofence'&&!f.destroyed&&overlaps(bounds,f))
   result.push({depth:f.y+f.h-6,brinebellPaint:c=>drawBrinebellFixture(c,f)});
 // Alternate village residents belong in the Void scene, but ordinary
 // livestock, trade routines and scheduled ferry behavior remain separate.
 if(twilight){
  for(const a of brinebellActors(g))if(visible(bounds,a.x,a.y,90))
   result.push({depth:a.y,brinebellPaint(c){c.fillStyle='#25352b50';c.fillRect(a.x-9,a.y-1,18,3);animator.draw(c,a,g.time,48*(a.brinebellSpec?.scale||1));}});
  return result;
 }
 const boats=brinebellBoats(g),actors=brinebellActors(g);
 const ferryUnderway=boats.some(b=>b.ferry&&b.route);
 for(const a of [...actors,...brinebellSheep(g)])if(!(a.id===IRI_PRIMARY&&iriDreamDiscovered(g)&&iriDreamVisible(g))&&!(ferryUnderway&&a.id==='brinebell_tam')&&visible(bounds,a.x,a.y,90)){
  const scale=a.kind==='sheep'?38:48*(a.brinebellSpec?.scale||1);
  if(a.sleepBedId&&a.bedRest){
   const house=brinebellBuildings(g.trainTest.design).find(h=>h.id===a.sleepHouseId),bed=house?.furniture.find(f=>f.id===a.sleepBedId&&!f.destroyed);
   if(bed&&occupied(house,g))result.push({depth:bed.y+bed.h+1,brinebellPaint:c=>drawBedSleeper(c,a,g.time,animator,scale)});
   continue;
  }
  result.push({depth:a.y,brinebellPaint(c){c.fillStyle='#25352b50';c.fillRect(a.x-9,a.y-1,18,3);animator.draw(c,a,g.time,scale);if(a.animationAction==='play_violin')drawFiddleNotes(c,a,g.time);}});
 }
 const focus=g.players.find(p=>owners?.includes(p.id))||g.players[0];
 const vessels=[...boats];
 if(focus&&focus.npcQuests?.brinebell?.ship!=='owned'){
  const stage=focus.npcQuests?.brinebell?.repairStage||0;
  const cradle=stage<4?surveyPoint(277,452):{x:OWNED_PIER.seaX,y:OWNED_PIER.seaY};
  vessels.push({...cradle,heading:-.12,stage});
 }
 for(const boat of vessels)if(visible(bounds,boat.x,boat.y,340)){
  result.push({depth:boat.y-90,brinebellPaint:c=>drawSchoonerWake(c,boat,(x,y)=>railwaySurface(g.trainTest.design,x,y))});
  result.push({depth:boat.y-2,brinebellPaint:c=>{
   const crew=[],seat=(actor,along,across,size)=>{if(actor)crew.push({along,across,draw:q=>animator.draw(c,{...actor,...q,kind:actor.kind||'player',moving:false,swimming:false,jumpHeight:0,groundHeight:0,trainVisualLift:0},g.time,size)});};
   if(boat.ferry&&boat.route)seat(actors.find(a=>a.id==='brinebell_tam'),-43,0,46);
   if(boat.id)g.players.filter(p=>p.brinebellBoat===boat.id).forEach((p,i)=>seat(p,boat.ferry?5-Math.floor(i/2)*13:-36,boat.ferry?(i%2?1:-1)*11:0,43));
   const berth=boat.dock&&!boat.route&&[OWNED_PIER,...BRINEBELL_DOCKS].find(d=>d.id===boat.dock);
   if(berth){
    const end={x:berth.pierX??berth.x,y:(berth.pierY??berth.y)-3};
    const stern=deckPosition(boat,-50,-7),bow=deckPosition(boat,44,-6);
    const cleat=Math.hypot(stern.x-end.x,stern.y-end.y)<Math.hypot(bow.x-end.x,bow.y-end.y)?stern:bow;
    cleat.y-=12;
    if(boat.ferry){
     const n=Math.ceil(Math.hypot(cleat.x-end.x,cleat.y-end.y)/6);
     pixelLine(c,end,cleat,'#493328',19);
     for(let i=0;i<n;i++){
      const at=u=>({x:end.x+(cleat.x-end.x)*u/n,y:end.y+(cleat.y-end.y)*u/n});
      pixelLine(c,at(i),at(i+.8),i%2?'#bd8650':'#a77044',15);
     }
    }const slack={x:(cleat.x+end.x)/2,y:(cleat.y+end.y)/2+5};
    pixelLine(c,cleat,slack,'#896f48',2);pixelLine(c,slack,end,'#c5a575',2);
   }
   drawSchooner(c,boat,g.time,boat.stage??5,crew);
  }});
 }
 return result;
}
export function drawBrinebellMap(c){
 drawHarborGround(c,{left:frame.x,top:frame.y,right:frame.x+frame.w,bottom:frame.y+frame.h});
 for(const h of brinebellBuildings(mapDesign))drawHarborBuilding(c,h);
}
const mapDesign={wildLands:true};
