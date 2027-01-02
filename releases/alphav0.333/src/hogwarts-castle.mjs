import {paintAOSeam,ambientOcclusionStrength,paintAmbientContact} from './ambient-occlusion.mjs';
import {CASTLE_PLAN_SIZE, CASTLE_SCALE, CASTLE_ROOFS, HOGWARTS_CASTLE_PLANS} from './hogwarts-castle-plans.mjs';
import {drawHogwartsFloor, drawHogwartsPlan, hogwartsDecoration, paintHogwartsSubject} from './hogwarts-castle-art.mjs';
import {hogwartsArchitecture,paintHogwartsWall} from './hogwarts-castle-architecture.mjs';
import {HOGWARTS_THEMED_ROOMS} from './hogwarts-themed-props.mjs';
import {paintHogwartsThemedProp} from './hogwarts-themed-prop-art.mjs';
import {HOGWARTS_DUELLING_CLUB as club} from './hogwarts-duelling-club-layout.mjs';
import {hogwartsLocalPoint} from './hogwarts-coordinates.mjs';
import {starGlobeBlocks} from './starglobe-layout.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {paintHogwartsMainDoor} from './hogwarts-main-door-art.mjs';

const toWorld = ({ x, y }) => ({ x: x * CASTLE_SCALE, y: y * CASTLE_SCALE });
const width = CASTLE_PLAN_SIZE * CASTLE_SCALE;
const floorEntry = ([id, plan]) => [id, {
  id, name: plan.name, width, height: width,
  ports: plan.ports.map(port => ({...port, ...toWorld(port), arrival:toWorld(port.arrival)})),
  hearths: plan.hearths.map(hearth => ({...hearth, ...toWorld(hearth), room:id,
    approach:toWorld(hearth.approach), landing:toWorld(hearth.landing)})),
}];
export const HOGWARTS_FLOORS = Object.freeze(Object.fromEntries(Object.entries(HOGWARTS_CASTLE_PLANS).map(floorEntry)));

const CELL = 2;
const COLS = Math.ceil(CASTLE_PLAN_SIZE / CELL);
const masks = new Map();
const structures = new Map(), structuralFloor = new Map(), architecture = new Map();
const plans = Object.entries(HOGWARTS_CASTLE_PLANS);
const decoration = new Map(plans.map(([id,plan]) => [id,hogwartsDecoration(plan,contains)]));
const roomLabels = new Map(plans.map(([id,plan]) => [id,[...plan.voids,...plan.rooms.toReversed()]]));
const themedProps = new Map();
const editedDecorations=new WeakMap(), editedThemed=new WeakMap(), editedMasks=new WeakMap();
const furnitureKinds=new Set(['desk','prep','bench','shelves','readingChair','bookCart','globe','orrery','vitrine','crates',
  'barrels','dining','plant','harpsichord','bedsideChest','linenTrolley','privacyScreen','coldChest','signalChest','alchemyBench','copper','knight']);
function setRoomRecords(cache,design,room,records){
  if(!cache.has(design))cache.set(design,new Map());
  cache.get(design).set(room,records);
}
const movableClubKinds=new Set(['duelling-club-brazier','duelling-club-bench']);
const clubFixture=prop=>prop.kind?.startsWith('duelling-club-');
const roomDecoration=(id,design)=>editedDecorations.get(design)?.get(id)||decoration.get(id);

export function hogwartsClubFixtures(design){
 return roomDecoration(club.room,design).filter(clubFixture);
}

export const canMoveHogwartsClubFixture=prop=>movableClubKinds.has(prop.kind);

const protectedClubPoints=[club.entrance,club.spectator,club.keeper,
 club.deskApproach,club.rewardApproach,club.eventBoardApproach,...club.rivals];

export function moveHogwartsClubFixture(design,id,world){
 const original=decoration.get(club.room).find(prop=>prop.id===id&&canMoveHogwartsClubFixture(prop));
 if(!design||!original||!Number.isFinite(world.x+world.y))return false;
 const local=hogwartsLocalPoint(world),x=local.x/CASTLE_SCALE,y=local.y/CASTLE_SCALE;
 const {w,h}=original,from=roomDecoration(club.room,design);
 const native=x===original.x&&y===original.y;
 if(!native){
  const ring=club.ring,edge=6;
  if(world.x<ring.x+ring.w+edge&&world.x+w*CASTLE_SCALE>ring.x-edge&&
   world.y<ring.y+ring.h+edge&&world.y+h*CASTLE_SCALE>ring.y-edge)return false;
  if(protectedClubPoints.some(point=>Math.hypot(point.x-Math.max(world.x,Math.min(world.x+w*CASTLE_SCALE,point.x)),
   point.y-Math.max(world.y,Math.min(world.y+h*CASTLE_SCALE,point.y)))<12))return false;
  const inside=[[x+1,y+1],[x+w-1,y+1],[x+1,y+h-1],[x+w-1,y+h-1]];
  const mask=structureMask(club.room,HOGWARTS_CASTLE_PLANS[club.room]);
  if(inside.some(([px,py])=>!contains(original.shape,px,py)||!open(mask,px*CASTLE_SCALE,py*CASTLE_SCALE)))return false;
  if(from.some(prop=>prop.id!==id&&prop.blocks&&x<prop.x+prop.w+1&&x+w+1>prop.x&&y<prop.y+prop.h+1&&y+h+1>prop.y))return false;
 }
 setRoomRecords(editedDecorations,design,club.room,from.map(prop=>prop.id===id?native?original:{...original,x,y}:prop));
 return true;
}

function contains(shape, x, y) {
  if (x < shape.x1 || x > shape.x2 || y < shape.y1 || y > shape.y2) return false;
  if (shape.type === 'rect') return true;
  if (shape.type === 'circle') return ((x-shape.x)/shape.rx)**2 + ((y-shape.y)/shape.ry)**2 <= 1;
  let inside = false;
  const p = shape.points;
  for (let i = 0, j = p.length-1; i < p.length; j = i++) {
    // Only edges crossing this scanline need an X intersection. Preserve
    // the original half-open vertex rule and order of floating point operations.
    const a=p[i], b=p[j], ay=a[1], by=b[1];
    if ((ay > y) === (by > y)) continue;
    if (x < a[0] + (y-ay)*(b[0]-a[0])/(by-ay)) inside = !inside;
  }
  return inside;
}

function stamp(mask, x1, y1, x2, y2, accepts, value) {
  const left=Math.max(0,Math.floor(x1/CELL)), top=Math.max(0,Math.floor(y1/CELL));
  const right=Math.min(COLS,Math.ceil(x2/CELL)), bottom=Math.min(COLS,Math.ceil(y2/CELL));
  for (let row=top; row<bottom; row++) {
    const y=(row+.5)*CELL;
    for (let col=left; col<right; col++) {
      const x=(col+.5)*CELL;
      if (accepts(x,y)) mask[row*COLS+col]=value;
    }
  }
}

function stampShape(mask, shape, value, inset=0) {
  const {x1,y1,x2,y2}=shape;
  stamp(mask,x1,y1,x2,y2,(x,y)=>contains(shape,x,y) && (!inset || (
    contains(shape,x-inset,y) && contains(shape,x+inset,y) && contains(shape,x,y-inset) && contains(shape,x,y+inset)
  )), value);
}

function stampPassage(mask, {points, width:passageWidth}) {
  const span=passageWidth/2, squared=span*span;
  for(let n=1;n<points.length;n++) {
    const [x0,y0]=points[n-1], [x1,y1]=points[n];
    const vx=x1-x0,vy=y1-y0,length=vx*vx+vy*vy;
    stamp(mask,Math.min(x0,x1)-span,Math.min(y0,y1)-span,Math.max(x0,x1)+span,Math.max(y0,y1)+span,(x,y)=>{
      const projection=Math.max(0,Math.min(1,((x-x0)*vx+(y-y0)*vy)/length));
      return (x-x0-vx*projection)**2+(y-y0-vy*projection)**2<=squared;
    },1);
  }
}

function structureMask(id,plan) {
  let mask=structures.get(id);
  if(mask) return mask;
  mask=new Uint8Array(COLS*COLS);
  for(const floor of plan.rooms.filter(room=>room.material==='grass')) stampShape(mask,floor.shape,1);
  for(const roof of CASTLE_ROOFS) stampShape(mask,roof.shape,0);
  for(const floor of plan.rooms) {
    if(floor.material==='grass' && floor.name!=='Courtyard') continue;
    stampShape(mask,floor.shape,0);
    stampShape(mask,floor.shape,1,3);
  }
  structuralFloor.set(id,mask.slice());
  for(const passage of plan.paths) stampPassage(mask,passage);
  for(const opening of plan.voids) stampShape(mask,opening.shape,0);
  structures.set(id,mask);
  return mask;
}

function walkMask(id,plan,design) {
  const room=roomDecoration(id,design),edited=room!==decoration.get(id);
  const cache=edited?editedMasks:masks, key=edited?room:id;
  let mask=cache.get(key);
  if(mask) return mask;
  mask=structureMask(id,plan).slice();
  for(const prop of room) {
    if(!prop.blocks) continue;
    const {x,y,w,h}=prop;
    stamp(mask,x,y,x+w,y+h,(px,py)=>px>=x&&px<x+w&&py>=y&&py<y+h,0);
  }
  cache.set(key,mask);
  return mask;
}

function open(mask,x,y) {
  const col=Math.floor(x/(CASTLE_SCALE*CELL)), row=Math.floor(y/(CASTLE_SCALE*CELL));
  return col>=0&&row>=0&&col<COLS&&row<COLS&&mask[row*COLS+col]===1;
}

// Raycast through structure only. Furniture is omitted, as are open doorways.
export function hogwartsAcousticBlocked(id,x1,y1,x2,y2) {
  const plan=HOGWARTS_CASTLE_PLANS[id];
  if(!plan) return true;
  const mask=structureMask(id,plan);
  const dx=x2-x1,dy=y2-y1;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(CASTLE_SCALE*CELL/2)));
  for(let step=0;step<=steps;step++) {
    const ratio=step/steps;
    if(!open(mask,x1+dx*ratio,y1+dy*ratio)) return true;
  }
  return false;
}

export function hogwartsCastleBlocked(id,x,y,radius=0,design) {
  const plan=HOGWARTS_CASTLE_PLANS[id];
  if(!plan) return true;
  // The mask is four-world-pixel cells; explicitly cover the projected stone
  // lip so a walker does not penetrate its two-pixel front edge.
  if(HOGWARTS_FLOORS[id].hearths.some(h=>hearthBlocks(h,x,y,radius,null,{halfWidth:24,back:24,front:2})))return true;
  if(starGlobeBlocks(id,x,y,radius))return true;
  const mask=walkMask(id,plan,design);
  if(!open(mask,x,y)) return true;
  if(radius<=0) return false;
  const diagonal=radius*Math.SQRT1_2;
  return !(open(mask,x+radius,y) && open(mask,x-radius,y) && open(mask,x,y+radius) && open(mask,x,y-radius) &&
    open(mask,x+diagonal,y+diagonal) && open(mask,x-diagonal,y+diagonal) &&
    open(mask,x+diagonal,y-diagonal) && open(mask,x-diagonal,y-diagonal));
}

function hogwartsRoomRecord(id,x,y) {
  const px=x/CASTLE_SCALE, py=y/CASTLE_SCALE;
  return roomLabels.get(id)?.find(room=>contains(room.shape,px,py))??null;
}
export const hogwartsCastleRoomAt=(id,x,y)=>hogwartsRoomRecord(id,x,y)?.name??null;
export const hogwartsCastleRoomDisplayName=(id,x,y)=>hogwartsRoomRecord(id,x,y)?.displayName??null;

const supports={desk:6,prep:6,bench:5,vitrine:8,crates:5};
const directions=[[0,1],[1,0],[-1,0],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
const insideProp=(object,x,y,pad=0)=>x>=object.x-pad&&x<=object.x+object.w+pad&&y>=object.y-pad&&y<=object.y+object.h+pad;
const lowThemedModels=new Set(['book','crest','box','pillow','target','scroll','coil','instrument','vial','bowl','weight']);

function placeThemedRoom(id,plan,set) {
  const {shape}=plan.rooms.find(room=>room.name===set.room);
  const {x1,y1,x2,y2}=shape,cx=(x1+x2)/2,cy=(y1+y2)/2;
  const width=x2-x1,height=y2-y1;
  const objects=decoration.get(id).filter(prop=>prop.dynamic && prop.x+prop.w>=x1-8 && prop.x<=x2+8 && prop.y+prop.h>=y1-8 && prop.y<=y2+8);
  const adjacentLabels=roomLabels.get(id).filter(({shape:other})=>other.x2>=x1&&other.x1<=x2&&other.y2>=y1&&other.y1<=y2);
  const mounts=objects.filter(prop=>prop.shape===shape&&supports[prop.kind]);
  const fixed=[...plan.ports.flatMap(port=>[port,port.arrival]),...plan.hearths.flatMap(hearth=>[hearth,hearth.approach,hearth.landing])];
  const passageEdges=plan.paths.flatMap(({points,width})=>points.slice(1).map(([bx,by],index)=>{
    const [ax,ay]=points[index],dx=bx-ax,dy=by-ay,clearance=width/2+8;
    return {ax,ay,dx,dy,lengthSquared:dx*dx+dy*dy,clearanceSquared:clearance*clearance,
      left:Math.min(ax,bx)-clearance,right:Math.max(ax,bx)+clearance,top:Math.min(ay,by)-clearance,bottom:Math.max(ay,by)+clearance};
  })).filter(edge=>edge.right>=x1&&edge.left<=x2&&edge.bottom>=y1&&edge.top<=y2);
  const besidePassage=(x,y)=>passageEdges.some(({ax,ay,dx,dy,lengthSquared,clearanceSquared,left,right,top,bottom})=>{
    if(x<left||x>right||y<top||y>bottom) return false;
    const ratio=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared));
    return (x-ax-ratio*dx)**2+(y-ay-ratio*dy)**2<clearanceSquared;
  });
  const containsRoom=(x,y)=>contains(shape,x,y)&&adjacentLabels.find(room=>contains(room.shape,x,y))?.name===set.room;
  const candidates=[];
  for(let y=y1+7;y<=y2-7;y+=5)for(let x=x1+7;x<=x2-7;x+=5) {
    if(!containsRoom(x,y) || hogwartsCastleBlocked(id,x*CASTLE_SCALE,y*CASTLE_SCALE,3)) continue;
    if(besidePassage(x,y)) continue;
    candidates.push({x,y,altitude:0,mount:null});
  }
  for(const mount of mounts) {
    const y=mount.y+mount.h*.66;
    for(let x=mount.x+5;x<=mount.x+mount.w-5;x+=8) candidates.push({x,y,altitude:supports[mount.kind],mount});
  }
  const available=candidates.filter(({x,y})=>fixed.every(point=>Math.hypot(point.x-x,point.y-y)>18));
  const placed=set.props.filter(prop=>prop.mount).map(definition=>{
    const {asset:{size,index},mount:[x,y,altitude]}=definition;
    return Object.freeze({...definition,x:x-size/2,y:y-size/4,w:size,h:size/2,center:{x,y},altitude,angle:index%3*Math.PI/10,anchor:null});
  });
  const byPlacementPriority=set.props.filter(prop=>!prop.mount).sort((a,b)=>Number(Boolean(b.animation))-Number(Boolean(a.animation)) ||
    (a.animation?0:b.asset.size-a.asset.size));
  for(const definition of byPlacementPriority) {
    const {asset,interaction}=definition,size=asset.size,index=asset.index;
    const phase=(index*5%13)/13*Math.PI*2;
    const tx=cx+width*(interaction?set.focus[0]:Math.cos(phase)*.37);
    const ty=cy+height*(interaction?set.focus[1]:Math.sin(phase)*.36);
    const small=size<=10&&!interaction;
    const valid=available.filter(({x,y,mount})=>{
      if(mount&&!small) return false;
      const half=size/2;
      if(![[x-half,y-3],[x+half,y-3],[x-half,y+3],[x+half,y+3]].every(([px,py])=>containsRoom(px,py))) return false;
      if(objects.some(object=>object!==mount&&insideProp(object,x,y,half*.6))) return false;
      return placed.every(prop=>{
        const northernAsset=y<prop.center.y?asset:prop.asset;
        const clearance=lowThemedModels.has(northernAsset.model)?9:15;
        return Math.abs(x-prop.center.x)>(size+prop.w)/2+3 || Math.abs(y-prop.center.y)>clearance;
      });
    });
    const score=({x,y,mount})=>Math.hypot((x-tx)/width,(y-ty)/height)-(mount?.kind==='desk' ? .21 : mount ? .10 : 0);
    valid.sort((a,b)=>score(a)-score(b));
    for(const point of valid) {
      const {x,y,altitude}=point;
      const stand=directions.map(([dx,dy])=>({x:x+dx*12,y:y+dy*12})).find(anchor=>
        containsRoom(anchor.x,anchor.y)&&!hogwartsCastleBlocked(id,anchor.x*CASTLE_SCALE,anchor.y*CASTLE_SCALE,10)&&
        fixed.every(port=>Math.hypot(port.x-anchor.x,port.y-anchor.y)>12));
      if(!stand&&interaction) continue;
      const angle=(index%3-1)*Math.PI/10 + (x>cx?.035:-.035);
      placed.push(Object.freeze({...definition,x:x-size/2,y:y-size/4,w:size,h:size/2,center:{x,y},altitude,angle,
        anchor:stand?toWorld(stand):null}));
      break;
    }
  }
  return placed.sort((a,b)=>a.asset.index-b.asset.index);
}

export function hogwartsThemedProps(id,design) {
  const edited=editedThemed.get(design)?.get(id);
  if(edited)return edited;
  if(!themedProps.has(id)) {
    const plan=HOGWARTS_CASTLE_PLANS[id];
    themedProps.set(id,Object.freeze(plan?HOGWARTS_THEMED_ROOMS.filter(set=>set.floor===id).flatMap(set=>placeThemedRoom(id,plan,set)):[]));
  }
  return themedProps.get(id);
}

const fixtureKey=prop=>prop.editorKey||`${prop.kind}:${prop.x}:${prop.y}`;
export function castleEditorFixtures(room,design){
  return (roomDecoration(room,design)||[]).filter(prop=>prop.dynamic&&!prop.id&&furnitureKinds.has(prop.kind));
}
export {fixtureKey as castleFixtureKey};

export function moveCastleProp(design,key,world,themed){
  const room=design.activeRoom,plan=HOGWARTS_CASTLE_PLANS[room];
  if(!plan)return false;
  const records=themed?hogwartsThemedProps(room,design):roomDecoration(room,design);
  const prop=records.find(item=>themed?item.id===key:fixtureKey(item)===key);
  if(!prop)return false;
  const at=hogwartsLocalPoint(world),x=at.x/CASTLE_SCALE,y=at.y/CASTLE_SCALE;
  const dx=x-prop.x,dy=y-prop.y;
  const shape=themed?plan.rooms.find(item=>item.name===prop.room)?.shape:prop.shape;
  if(!shape||!contains(shape,x+prop.w/2,y+prop.h/2))return false;
  const moved={...prop,x,y};
  if(themed){
    moved.center={x:prop.center.x+dx,y:prop.center.y+dy};
    if(prop.anchor)moved.anchor={x:prop.anchor.x+dx*CASTLE_SCALE,y:prop.anchor.y+dy*CASTLE_SCALE};
  }else moved.editorKey=key;
  setRoomRecords(themed?editedThemed:editedDecorations,design,room,records.map(item=>item===prop?moved:item));
  return true;
}

export function drawHogwartsCastleGround(c,id,bounds,ambient=true) {
  const plan=HOGWARTS_CASTLE_PLANS[id];
  if(plan){
    const architecture=architectureFor(id);
    drawHogwartsFloor(c,id,plan,decoration.get(id),bounds,architecture);
    // Cached floor is always unchanged. Only the current frame receives the
    // additional ambient rim, so a settings toggle never invalidates art.
    if(ambient&&ambientOcclusionStrength()){
      c.save();c.scale(CASTLE_SCALE,CASTLE_SCALE);
      for(const wall of architecture.walls){if(wall.kind==='rail'||wall.kind==='jamb'||wall.kind==='threshold'||bounds&&(wall.bounds.right*CASTLE_SCALE<bounds.left-16||wall.bounds.left*CASTLE_SCALE>bounds.right+16||wall.bounds.bottom*CASTLE_SCALE<bounds.top-16||wall.bounds.top*CASTLE_SCALE>bounds.bottom+16))continue;
        c.save();c.translate(wall.x,wall.y);c.rotate(wall.angle);paintAOSeam(c,0,3,wall.length/CASTLE_SCALE,'top',{material:'stone',depth:7,opacity:.8});c.restore();
      }
      c.restore();
    }
  }
}

function architectureFor(id) {
  if(!architecture.has(id)){
    const plan=HOGWARTS_CASTLE_PLANS[id], mask=structureMask(id,plan);
    const untouched=structuralFloor.get(id);
    architecture.set(id,hogwartsArchitecture(plan,(x,y)=>open(mask,x*CASTLE_SCALE,y*CASTLE_SCALE),
      (x,y)=>open(untouched,x*CASTLE_SCALE,y*CASTLE_SCALE),contains));
  }
  return architecture.get(id);
}

export function hogwartsPortraitWallFaces(id) {
  if(!Object.hasOwn(HOGWARTS_CASTLE_PLANS,id))return [];
  return architectureFor(id).walls.filter(wall=>wall.kind==='inside'&&wall.profile==='rear'&&Math.abs(wall.angle)<.08);
}

export function hogwartsCastleSubjects(id,time,flooGreen,bounds,propActive,design,ambient=true) {
  const objects=roomDecoration(id,design);
  if(!objects) return [];
  const inView=prop=>!bounds || (
    (prop.x+prop.w)*CASTLE_SCALE>=bounds.left-100 && prop.x*CASTLE_SCALE<=bounds.right+100 &&
    (prop.y+prop.h)*CASTLE_SCALE>=bounds.top-100 && prop.y*CASTLE_SCALE<=bounds.bottom+100
  );
  const props=objects.filter(prop=>prop.dynamic&&inView(prop)).map(prop=>({depth:(prop.y+prop.h)*CASTLE_SCALE,paint:c=>{
    c.save();c.scale(CASTLE_SCALE,CASTLE_SCALE);
    if(ambient&&prop.w>0&&prop.h>0&&!['rug','sconce','banner','painting'].includes(prop.kind))paintAmbientContact(c,{x:prop.x+prop.w/2,y:prop.y+prop.h*.7,rx:prop.w/2+3,ry:Math.min(22,prop.h*.35+4),box:true,material:'stone',opacity:.75});
    paintHogwartsSubject(c,prop,time,flooGreen,prop.id&&propActive?.(prop.id));
    c.restore();
  }}));
  for(const prop of hogwartsThemedProps(id,design).filter(inView)) {
    const depth=(prop.y+prop.h+(prop.altitude?5:0))*CASTLE_SCALE;
    props.push({depth,paint:c=>{
      c.save();c.scale(CASTLE_SCALE,CASTLE_SCALE);
      paintHogwartsThemedProp(c,prop,time,propActive?.(prop.id));
      c.restore();
    }});
  }
  // The main entrance is an open architectural subject, not paint that can
  // obscure the player. Sort its upper silhouette behind arrivals at the
  // existing gate; the centre stays clear and collision remains unchanged.
  const mainDoor=id==='hogwarts-floor-1'&&HOGWARTS_CASTLE_PLANS[id].ports.find(p=>p.id==='grounds');
  if(mainDoor&&inView({x:mainDoor.x-23,y:mainDoor.y-46,w:46,h:54}))props.push({
    depth:(mainDoor.y-24)*CASTLE_SCALE,
    paint:c=>{c.save();c.scale(CASTLE_SCALE,CASTLE_SCALE);paintHogwartsMainDoor(c,mainDoor);c.restore();}
  });
  const walls=architectureFor(id)?.walls||[];
  const visible=wall=>!bounds || wall.bounds.right*CASTLE_SCALE>=bounds.left && wall.bounds.left*CASTLE_SCALE<=bounds.right &&
    wall.bounds.bottom*CASTLE_SCALE>=bounds.top && wall.bounds.top*CASTLE_SCALE<=bounds.bottom;
  return [...props,...walls.filter(visible).map(wall=>({depth:wall.depth*CASTLE_SCALE,paint:c=>paintHogwartsWall(c,wall)}))];
}

export function drawHogwartsCastleMinimap(c,id) {
  const plan=HOGWARTS_CASTLE_PLANS[id];
  if(plan) drawHogwartsPlan(c,plan);
}
