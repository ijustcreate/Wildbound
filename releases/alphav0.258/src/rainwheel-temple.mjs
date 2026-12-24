import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {dropTempleLoot} from './temple-loot-data.mjs';
import {rainwheelSite,inTempleTier,rainwheelOpen,templeFoot} from './rainwheel-site.mjs';

export const ARCHIVE='temple-upper';
export const CROWN='temple-rain-crown';
export const EYE='rainwheel_eye';
export const crownStairs={x:279,y:111};
export const archiveDesk={x:63,y:148};
const near=(p,point,range)=>Math.hypot(p.roomX-point.x,p.roomY-point.y)<range;

const leaves=[
 'Keeper’s log. Sunspot opened the eastern sluice at dawn. Nightglass closed the western one at dusk. Together they measured out a river.',
 'Mystery Inc. found a rubber paw on a pulley. Scooby followed the real tracks UP the stairs. The howling in the pipes was a signal.',
 'Indy’s rubbing shows the jade dagger fitting a notch in the wheel. The chest calls it a sacrifice. The old inscription calls it a brake.',
 'Data’s drawing: a spring-loaded pinch clamp. Fit it to the summit valve to buy time between pressure surges.',
];
export function readArchive(g,p){
 const n=(p.archivePage||0)%leaves.length;
 templeNotice(g,p,leaves[n],10);p.archivePage=n+1;
 if(n===3)p.rainwheelClamp=true;
 g.onSound?.('ui',p);g.persist?.();
}
export function templeNotice(g,p,text,duration=6){
 p.rainwheelNote=text;p.rainwheelNoteUntil=g.time+duration;g.message?.(text);
 if(g.trainTest&&!p.room){
  g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+duration;
 }
}
function moveFloor(g,p,room,x,y){
 Object.assign(p,{room,roomX:x,roomY:y,roomMoving:false,attack:0,charge:0,ui:null});
 for(const pet of [p.ritualPet,p.hunterPet].filter(Boolean))Object.assign(pet,{room,roomX:x+10,roomY:y});
 g.onSound?.('door',p);g.persist?.();
}
export function descendCrown(g,p){moveFloor(g,p,ARCHIVE,crownStairs.x-22,crownStairs.y+12);}
function sealedStair(g,p){
 if(rainwheelOpen(g))return false;
 templeNotice(g,p,g.templeTigersSummoned?'Two paw seals still burn. Face the guardians to release the stair.':'The wheel is locked. Its jade brake lies in the ritual chest.');
 return true;
}
function wakeRainwright(g,p,point,room){
 const state=g.rainwheelTemple??={};
 if(state.defeated||g.ghosts.some(a=>a.rainwright))return;
 const boss={id:g.nextId++,rainwright:true,name:'The Rainwright',kind:'skeleton_wizard',room,
  ...point,hp:230,maxHp:230,damage:20,faction:'hostile',life:1,cooldown:1.5,
  faceX:0,faceY:1,state:'hunt',step:0,attack:0,flash:0};
 if(room){boss.roomX=point.x;boss.roomY=point.y;}
 g.ghosts.push(boss);
 templeNotice(g,p,'The Rainwright raises his brass mask. “They gave the river away. I made it mine.”');
 g.persist?.();
}
export function archiveAction(g,p){
 if(near(p,archiveDesk,24)){readArchive(g,p);return true;}
 if(!near(p,crownStairs,24))return false;
 if(sealedStair(g,p))return true;
 const door=g.portals.find(d=>d.id===ARCHIVE);
 if(!g.portals.some(d=>d.id===CROWN))g.portals.push({...door,id:CROWN,autoEnter:false,entryReady:[]});
 moveFloor(g,p,CROWN,160,180);wakeRainwright(g,p,{x:160,y:90},CROWN);
 if(g.rainwheelTemple?.defeated)templeNotice(g,p,'The channels carry water to the valley again.');
 return true;
}
const commands={coffer:'Open ritual chest',lectern:'Read expedition notes',valve:'Turn bypass valve',seal:'Inspect paw seals',wheel:'Inspect rainwheel'};
function nearbyEye(g,p){
 if(!g.rainwheelTemple?.defeated||!g.trainTest?.design.wildLands||p.room||p.ui||p.trainRide||p.pirateRide||g.trainTest.design.activeRoom||g.trainTest.activeTwilightReality)return null;
 const item=g.nearbyLoot(p);return item?.type===EYE?item:null;
}
function surfaceFixture(g,p){
 if(!g.trainTest||p.hp<=0||p.room||p.ui||p.trainRide||p.pirateRide||p.broomMount||p.vehicleId||g.trainTest.activeTwilightReality)return null;
 const site=rainwheelSite(g.trainTest.design);
 if(!site)return null;
 for(const part of ['coffer','lectern','valve','seal','wheel']){
  if(part==='seal'&&rainwheelOpen(g))continue;
  const f=site.focus[part];
  if(Math.abs(p.x-f.x-f.w/2)<f.w/2+14&&p.y>=f.y-14&&p.y<=f.y+f.h+30)return f;
 }
 return null;
}
export function surfaceTemplePrompt(g,p){return nearbyEye(g,p)?'Take Rainwheel Eye':commands[surfaceFixture(g,p)?.rainPart]||'';}
export function interactSurfaceTemple(g,p){
 const eye=nearbyEye(g,p);if(eye){g.collect(p,eye);return true;}
 const f=surfaceFixture(g,p);if(!f)return false;
 switch(f.rainPart){
 case 'coffer':
  g.templeChest??=[{type:'ritual_dagger',qty:1},...Array(23).fill(null)];
  g.openInventory(p,'temple');g.onSound?.('inventory',p);break;
 case 'lectern':readArchive(g,p);break;
 case 'valve':operateValve(g,p);break;
 case 'seal':sealedStair(g,p);break;
 case 'wheel':templeNotice(g,p,g.rainwheelTemple?.defeated?'Both sluices run clear. The valley has its river back.':'The Rainwright’s mask feeds the wheel. Watch where its pressure falls.');break;
 }
 return true;
}
function legacyFloor(room){return room===ARCHIVE||room===CROWN;}
function onTerrace(site,room,x,y){
 // Place old indoor saves in open lanes of their corresponding outdoor tier.
 const floor=site.floors[room===CROWN?2:1];
 return {x:floor.x+floor.w/2+Math.max(-90,Math.min(90,(x-160)*.6)),
  y:floor.y+(room===CROWN?109:106)+Math.max(-18,Math.min(21,(y-130)*.2))};
}
function unfoldOldRooms(g,site){
 const moved=[];
 for(const p of g.players)if(legacyFloor(p.room)){
  const point=onTerrace(site,p.room,p.roomX,p.roomY);Object.assign(p,point,{room:null,roomMoving:false});
  for(const pet of [p.hunterPet,p.ritualPet].filter(Boolean))Object.assign(pet,{...point,room:null,x:point.x+17});
  moved.push(p);
 }
 for(const a of g.ghosts||[])if(legacyFloor(a.room)){
  const point=onTerrace(site,a.room,a.roomX,a.roomY);
  Object.assign(a,point,{room:null,windup:0,cooldown:1});
 }
 const roomDrops=(g.templeLoot||[]).filter(item=>legacyFloor(item.room));
 for(const item of roomDrops){
  const {room,...drop}=item;g.loot.push({...drop,...onTerrace(site,room,item.x,item.y)});
 }
 g.templeLoot=(g.templeLoot||[]).filter(item=>!legacyFloor(item.room));
 g.templeBolts=(g.templeBolts||[]).filter(item=>!legacyFloor(item.room));
 g.portals=g.portals.filter(portal=>!(portal.temple&&legacyFloor(portal.id)));
 for(const p of moved)templeNotice(g,p,'The Rainwheel Temple terraces open onto the Jade Courtyard.');
 g.persist?.();
}
export function tickSurfaceTemple(g){
 const t=g.trainTest;if(!t?.design.wildLands||t.design.activeRoom||t.activeTwilightReality)return;
 const site=rainwheelSite(t.design);
 if(g.portals.some(d=>d.temple&&legacyFloor(d.id))||g.players.some(p=>legacyFloor(p.room))||(g.templeLoot?.length&&g.templeLoot.some(l=>legacyFloor(l.room))))unfoldOldRooms(g,site);
 if(g.rainwheelTemple?.defeated||!rainwheelOpen(g)||g.ghosts.some(a=>a.rainwright))return;
 const hero=g.players.find(p=>p.hp>0&&!p.room&&!p.trainRide&&!p.broomMount&&inTempleTier(site.floors[2],p.x,p.y));
 if(hero){const altar=templeFoot(site.focus.wheel);wakeRainwright(g,hero,{x:altar.x,y:altar.y+38},null);}
}
export function finishRainwright(g,b){
 const state=g.rainwheelTemple??={};if(state.defeated)return;
 state.defeated=true;
 if(b.room)dropTempleLoot(g,b,EYE,1);
 else{
  g.dropLoot(b.x,b.y+9,EYE,1,'The Rainwright',true);
 }
 const message='The mask falls. Water spills into both sluices. Recover the Rainwheel Eye.';
 const witness=g.players.find(p=>p.hp>0&&(p.room||null)===(b.room||null));
 if(witness)templeNotice(g,witness,message);else g.message?.(message);
 g.persist?.();
}
export function tickRainwright(g,b,dt){
 b.rainwrightRelease=Math.max(0,(b.rainwrightRelease||0)-dt);
 b.rainwrightStagger=Math.max(0,(b.rainwrightStagger||0)-dt);
 if(b.hp<=0){finishRainwright(g,b);return;}
 const room=!!b.room,site=room?null:rainwheelSite(g.trainTest?.design);
 if(!room&&!site)return;
 const x=p=>room?p.roomX:p.x,y=p=>room?p.roomY:p.y;
 const players=g.players.filter(p=>p.hp>0&&(room?p.room===CROWN:!p.room&&inTempleTier(site.floors[2],p.x,p.y)));
 if(!players.length){b.windup=0;return;}
 if(b.windup>0){
  b.windup=Math.max(0,b.windup-dt);
  if(!b.windup){
   b.rainwrightRelease=.4;
   if(damageDebug.enemy)traceCircle(g,'enemy',b.markX,b.markY,b.radius,'Rainwright blast',b);
   for(const p of players)if(Math.hypot(x(p)-b.markX,y(p)-b.markY)<b.radius&&!(p.invuln>0)){
    if(room){p.hp=Math.max(0,p.hp-b.damage);p.invuln=.65;g.onSound?.('hurt',p);}
    else g.hurt(p,b.damage,b);
   }
   b.cooldown=b.clamped?2.3:1.45;b.clamped=false;
  }
  return;
 }
 b.cooldown-=dt;if(b.cooldown>0)return;
 const distance=p=>Math.hypot(x(p)-x(b),y(p)-y(b));
 const target=players.reduce((a,p)=>distance(a)<distance(p)?a:p);
 const dx=x(target)-x(b),dy=y(target)-y(b),length=Math.hypot(dx,dy)||1;
 b.faceX=dx/length;b.faceY=dy/length;
 b.markX=x(target);b.markY=y(target);b.radius=b.hp<b.maxHp/2?35:26;b.windup=1;b.clamped=false;
 g.onSound?.('magic',b);
}
export function brakeRainwright(g,p,b){
 if(!b.rainwright||!(b.windup>0))return;
 b.windup=0;b.cooldown=2.2;g.onSound?.('repairDone',p);
 b.rainwrightStagger=.4;b.rainwrightRelease=0;
 templeNotice(g,p,'The jade blade catches a tooth. The surge breaks.');
}
function operateValve(g,p){
 const boss=g.ghosts.find(a=>a.rainwright&&a.hp>0);
 if(!boss){templeNotice(g,p,g.rainwheelTemple?.defeated?'Both sluices run clear. The valley has its river back.':'The bypass is still. Follow the jade brake to the archive.');return;}
 if(!p.rainwheelClamp){templeNotice(g,p,'A loose bypass valve. Someone left a repair drawing in the archive.');return;}
 if(boss.windup>0&&!boss.clamped){boss.windup+=1.5;boss.clamped=true;templeNotice(g,p,'Data’s clamp holds the bypass open. Move before the pressure returns.');}
 else templeNotice(g,p,'Wait for the pressure mark, then clamp the valve.');
}
export function useSummitValve(g,p){
 if(!near(p,{x:64,y:112},22))return false;
 operateValve(g,p);return true;
}
