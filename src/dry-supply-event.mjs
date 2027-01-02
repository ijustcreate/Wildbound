import {openWorldChest} from './world-chest.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';

export const isDrySupplyQuest=q=>q?.card?.id==='wild-6';
const marker='dry_supply_crate',radius=10,reach=42;
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)<d;
const insideFloor=(f,x,y)=>x>f.x&&x<f.x+f.w&&y>f.y&&y<f.y+f.h;
const floorAllowed=f=>!f.outdoor&&!f.porch&&!f.roofOnly&&f.kind!=='porch'&&f.material!=='porch';
export function drySupplyInside(house,x,y){
 const floors=house?.floors||[];
 // Every corner of the real crate must be on an enclosed playable floor.
 return [[0,0],[-radius,-radius],[-radius,radius],[radius,-radius],[radius,radius]].every(([dx,dy])=>
  floors.some(f=>floorAllowed(f)&&insideFloor(f,x+dx,y+dy)))&&!(house?.pools||[]).some(f=>insideFloor(f,x,y));
}
const insidePlayer=(h,p)=>(h?.floors||[]).some(f=>floorAllowed(f)&&insideFloor(f,p.x,p.y))&&!(h?.pools||[]).some(f=>insideFloor(f,p.x,p.y));
const onSurface=(g,p)=>p&&p.hp>0&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&!p.room&&!p.swimming&&!p.vehicleId&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.controlledFollowerId&&!p.heldChickenId&&!(p.jumpHeight>2)&&!(p.groundHeight>4);
const markerClear=p=>{if(p?.carryingItem===marker)delete p.carryingItem;};
const allQuests=g=>g.trainTest?.homesteadBoard?.quests||[];
// Seed once per crate. No new loot is generated on reopen, or after an old
// save has already awarded its original one-shot item.
export function drySupplyLoot(q,c){
 if(Array.isArray(c.loot))return c.loot;
 if(c.opened)return c.loot=[];
 const shift=((Number(q.group)||0)%3+3)%3;
 const options=['starter_sword','dagger','apple'];
 const extra=options[((c.number-1+shift)%3+3)%3];
 const rewards=[{type:'potion',qty:1},{type:extra,qty:1}];
 // Honor old unopened one-shot gold rewards; previously claimed ones never reroll.
 if(c.reward?.type==='gold'&&Number.isFinite(c.reward.qty)&&c.reward.qty>0)
  rewards.push({type:'gold',qty:Math.min(8,c.reward.qty)});
 return c.loot=rewards;
}
const chestDescriptor=(q,c)=>({kind:'dry-supply',group:q.group,number:c.number});
const viewingQuest=(g,q)=>(g.players||[]).some(p=>p.ui?.worldChest?.kind==='dry-supply'&&p.ui.worldChest.group===q.group);
function syncLootProgress(g,q){
 let changed=false;
 for(const c of q.drySupplies.crates){
  if(!c.revealed||!Array.isArray(c.loot))continue;
  const claimed=!c.loot.some(Boolean);
  if(c.opened!==claimed){c.opened=claimed;changed=true;}
 }
 const n=q.drySupplies.crates.filter(c=>c.opened).length;
 if(q.index!==n){q.index=n;changed=true;}
 if(changed)g.persist?.();
 // Home quests are retired when complete. Do not remove a container from
 // beneath an active chest UI or any unclaimed loot.
 return n===q.drySupplies.crates.length&&!viewingQuest(g,q);
}
function candidate(g,house,p,inside,used){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||used.some(other=>near(p,other,30)))return false;
 if(inside!==drySupplyInside(house,p.x,p.y))return false;
 // Don't allow a crate whose footprint crosses an interior threshold from the porch.
 if(!inside&&[[0,0],[-radius,-radius],[-radius,radius],[radius,-radius],[radius,radius]].some(([dx,dy])=>(house?.floors||[]).some(f=>floorAllowed(f)&&insideFloor(f,p.x+dx,p.y+dy))))return false;
 if(!inside&&wildLandsSurfaceAt(g.trainTest.design,p.x,p.y)!=='grass')return false;
 return !g.blocked(p.x,p.y,radius,false,false,false,0);
}
function outsideDoorSites(house){
 const found=[];
 for(const door of house.doors||[]){
  if(door.kind==='garage'||door.destroyed)continue;
  const x=door.x+door.w/2,y=door.y+door.h/2,horizontal=door.w>=door.h;
  for(const sign of [-1,1]){
   const nx=horizontal?0:sign,ny=horizontal?sign:0;
   if(insidePlayer(house,{x:x+nx*38,y:y+ny*38})||!insidePlayer(house,{x:x-nx*38,y:y-ny*38}))continue;
   found.push({x,y,nx,ny});
  }
 }
 return found;
}
export function initializeDrySupplies(g,s,q,boardLanding){
 if(q.drySupplies)return true;
 const house=wildHomestead(g.trainTest.design);if(!house)return false;
 const used=(s.quests||[]).filter(other=>other!==q&&!other.done).flatMap(other=>other.drySupplies?.crates||other.steps||[]);
 const points=[];
 const doorSites=outsideDoorSites(house).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y));
 const add=target=>{
  if(points.length>=3)return;
  const p=boardLanding(g,target,0,p=>candidate(g,house,p,false,[...used,...points]));
  if(p)points.push(p);
 };
 for(const door of doorSites){
  const {x,y,nx,ny}=door;
  for(const d of [94,136,180])for(const side of [-72,0,72]){
   add({x:x+nx*d-ny*side,y:y+ny*d+nx*side});if(points.length===3)break;
  }
  if(points.length===3)break;
 }
 if(points.length<3){
  // Edited houses may have no standard door. Choose dry locations around their
  // actual outside perimeter rather than substituting an indoor marker.
  for(const f of house.floors||[]){
   for(const point of [{x:f.x-75,y:f.y+f.h/2},{x:f.x+f.w+75,y:f.y+f.h/2},{x:f.x+f.w/2,y:f.y-75},{x:f.x+f.w/2,y:f.y+f.h+75}])add(point);
   if(points.length===3)break;
  }
 }
 if(points.length!==3)return false;
 q.drySupplies={crates:points.map((p,i)=>({...p,number:i+1,spawnX:p.x,spawnY:p.y,lastX:p.x,lastY:p.y,opened:false,carrier:null})),unlocked:false};
 for(const c of q.drySupplies.crates)drySupplyLoot(q,c);
 // Old sequential saves have no real crates or previously distributed loot.
 // Convert once, retaining the encounter ID and victory-mark state.
 delete q.carrier;delete q.dropped;delete q.heldAt;delete q.held;q.index=0;
 q.steps=[...q.drySupplies.crates.map(c=>({x:c.x,y:c.y,label:'Bring supplies indoors'}))];
 return true;
}
function countInside(g,q){
 const h=wildHomestead(g.trainTest.design);
 return q.drySupplies.crates.filter(c=>c.carrier==null&&drySupplyInside(h,c.x,c.y)).length;
}
function updateUnlock(g,q){
 const s=q.drySupplies,n=countInside(g,q);
 s.secured=n;
 if(!s.unlocked&&n===3){
  s.unlocked=true;
  g.message?.('All 3 supply crates sheltered! Open each little chest and collect its supplies.');
  g.onSound?.('magic',q);
  return true;
 }
 return false;
}
function eligible(g,p){
 return onSurface(g,p)&&!p.ui&&!p.bedRest&&!p.courtSeat&&(!p.carryingItem||p.carryingItem===marker);
}
function doorNear(g,p){
 // Carrying cannot consume the input needed to open a closed doorway.
 return (wildHomestead(g.trainTest.design)?.doors||[]).some(d=>!d.open&&!d.destroyed&&Math.hypot(p.x-d.x-d.w/2,p.y-d.y-d.h/2)<64);
}
function findDrop(g,q,p,c){
 const h=wildHomestead(g.trainTest.design),inside=insidePlayer(h,p),others=q.drySupplies.crates.filter(b=>b!==c&&b.carrier==null);
 const fx=p.faceX||0,fy=Number.isFinite(p.faceY)?p.faceY:1,a=Math.atan2(fy,fx);
 for(const d of [26,18,12,0])for(const offset of [0,-Math.PI/3,Math.PI/3,Math.PI]){
  const pos={x:Math.round(p.x+Math.cos(a+offset)*d),y:Math.round(p.y+Math.sin(a+offset)*d)};
  if(candidate(g,h,pos,inside,others))return pos;
 }
 return null;
}
function abandon(g,q,c,p){
 const h=wildHomestead(g.trainTest.design),others=q.drySupplies.crates.filter(b=>b!==c&&b.carrier==null);
 const previous={x:c.lastX,y:c.lastY};
 const last= candidate(g,h,previous,drySupplyInside(h,previous.x,previous.y),others)?previous:{x:c.spawnX,y:c.spawnY};
 Object.assign(c,last,{carrier:null});
 markerClear(p);
 updateUnlock(g,q);g.persist?.();
}
export function tickDrySupplies(g,s,q,boardLanding){
 if(!initializeDrySupplies(g,s,q,boardLanding))return false;
 if(g.trainTest.design.activeRoom||g.trainTest.activeTwilightReality)return false;
 const state=q.drySupplies,party=expeditionPlayers(g);
 for(const c of state.crates){
  if(c.carrier==null)continue;
  const p=party.find(p=>p.id===c.carrier);
  // A room change, death, mount, drop or teleport leaves the crate behind,
  // never following a character into another scene.
  if(!onSurface(g,p)||Math.hypot(p.x-c.x,p.y-c.y)>170){abandon(g,q,c,p);continue;}
  c.x=p.x;c.y=p.y;
  if(Math.hypot(p.x-c.lastX,p.y-c.lastY)>22){c.lastX=p.x;c.lastY=p.y;}
  p.carryingItem=marker;
 }
 if(updateUnlock(g,q))g.persist?.();
 return syncLootProgress(g,q);
}
function target(g,p){
 if(!eligible(g,p))return null;
 const quests=allQuests(g).filter(q=>isDrySupplyQuest(q)&&!q.done&&q.drySupplies&&(q.room||null)===(expeditionRoom(g,p)||null));
 for(const q of quests){
  const c=q.drySupplies.crates.find(c=>c.carrier===p.id);
  if(c)return doorNear(g,p)?null:{q,c,action:'place'};
 }
 let nearest=null,d=reach;
 for(const q of quests)for(const c of q.drySupplies.crates){
  if(c.carrier!=null||c.opened)continue;
  const n=Math.hypot(p.x-c.x,p.y-c.y);
  if(n<d){nearest={q,c,action:q.drySupplies.unlocked?'open':'pick'};d=n;}
 }
 return nearest;
}
export function drySupplyPrompt(g,p){
 const t=target(g,p);if(!t)return '';
 const n=t.q.drySupplies.secured??countInside(g,t.q);
 return t.action==='place'?'SET SUPPLY CRATE DOWN':t.action==='open'?'OPEN SUPPLY CHEST':n+'/3 SHELTERED - PICK UP CRATE';
}
export function interactDrySupplies(g,p){
 const t=target(g,p);if(!t)return false;
 const {q,c,action}=t,s=q.drySupplies;
 if(action==='place'){
  const pos=findDrop(g,q,p,c);if(!pos){g.message?.('No clear ground for this crate.');return true;}
  Object.assign(c,pos,{carrier:null,lastX:pos.x,lastY:pos.y});markerClear(p);
  const unlocked=updateUnlock(g,q);
  if(!unlocked)g.message?.(s.secured+'/3 supply crates sheltered.');
  g.onSound?.('pickup',c);g.persist?.();return true;
 }
 if(action==='open'){
  if(!s.unlocked||c.opened||p.fate==='ghost')return true;
  drySupplyLoot(q,c);
  if(!openWorldChest(g,p,chestDescriptor(q,c),'Dry supply chest '+c.number))return true;
  c.revealed=true;
  emitGameplayFx(g,'chest',c);
  g.onSound?.('chestOpen',c);g.persist?.();return true;
 }
 c.carrier=p.id;c.x=p.x;c.y=p.y;p.carryingItem=marker;updateUnlock(g,q);
 g.message?.('Carry this crate inside and set it down.');g.onSound?.('pickup',c);g.persist?.();return true;
}
export function drySupplyPieces(q){
 const s=q.drySupplies;if(!s)return [];
 return s.crates.map(c=>({...c,drySupply:true,secured:s.secured||0,unlocked:s.unlocked,
  label:c.opened?'Empty chest':c.carrier!=null?'Carry indoors':s.unlocked?(c.revealed?'Loot supplies':'Supply chest '+c.number):'Crate '+c.number+' - '+(s.secured||0)+'/3 sheltered'}));
}

// Runs for each scene: clean abandoned crate pose even if nobody remains in
// the surface layer. The saved crate is restored to its last real surface site.
export function reconcileDrySupplyCarry(g){
 for(const p of g.players||[]){
  if(p.carryingItem!==marker)continue;
  const q=allQuests(g).find(q=>isDrySupplyQuest(q)&&!q.done&&q.drySupplies?.crates.some(c=>c.carrier===p.id));
  if(!q){markerClear(p);continue;}
  if(onSurface(g,p))continue;
  const c=q.drySupplies.crates.find(c=>c.carrier===p.id);
  Object.assign(c,{x:c.lastX??c.spawnX,y:c.lastY??c.spawnY,carrier:null});markerClear(p);g.persist?.();
 }
}

