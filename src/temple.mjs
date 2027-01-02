import {trainCombatSheltered,trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {charmSlotOccupied,summonedSlotOccupied,ownedWorldPets} from './pet-limits.mjs';
import {paintRoomContact} from './ground-contact-art.mjs';
import {ARCHIVE,CROWN,archiveAction,descendCrown,finishRainwright,tickRainwright,useSummitValve} from './rainwheel-temple.mjs';
import {drawRainwright,drawRainwrightSurge,drawTempleClues} from './rainwheel-art.mjs';
import {rainwheelSite,templeFoot} from './rainwheel-site.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {templeFixtures} from './temple-fixtures.mjs';
import {drawRoomVillagerFollowers} from './villager-followers-render.mjs';
import {activeLocationDesign,locationFloorBlocked,locationMarker} from './location-designs.mjs';
import {hasAimWeapon,updateBowAimBlend} from './ranged-aim.mjs';
import {storageVisualActor} from './storage-room.mjs';
import {collectTempleLoot,drawTempleLoot} from './temple-loot.mjs';
import {bodyStepClear,roomContacts,relieveRoomOverlap,separateRoomEnemyBodies} from './enemy-separation.mjs';
import {drawDeathSteps} from './death-steps.mjs';
import {drawParticleEffect} from './particles.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {tickJump} from './jumping.mjs';
import {hasSetSkill} from './items.mjs';
import {drawBansheeSteps} from './banshee-steps.mjs';
import {drawBreakable} from './structure-destruction.mjs';
import {drawTempleWallFinish} from './house-interior-art.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {drawLegacyRainCrown} from './rainwheel-terrain-art.mjs';
import {drawUpperSanctum} from './temple-upper-art.mjs';
import {drawStorageChest} from './storage-art.mjs';
import {drawNightLight} from './night-cycle.mjs';
import {templeCombatInput,tickTempleBolts,drawTempleBolts} from './temple-combat.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
export const TEMPLE_STAIRS={get x(){const f=activeLocationDesign('temple')?.house?.furniture?.find(f=>f.locationKind==='temple_stairs');return f?f.x+f.w/2:1040;},get y(){const f=activeLocationDesign('temple')?.house?.furniture?.find(f=>f.locationKind==='temple_stairs');return f?f.y+f.h/2:590;}};
export function templeLayout({authored=true}={}){
 const design=authored&&activeLocationDesign('temple');if(design?.house)return {...structuredClone(design.house),temple:true};
 return {temple:true,floors:[{x:480,y:450,w:640,h:670}],paths:[],pools:[],trees:[],rooms:[{name:'THE JADE SANCTUM',x:800,y:510}],furniture:templeFixtures(),doors:[{x:752,y:1104,w:96,h:16,open:true}],walls:[{x:480,y:450,w:640,h:24},{x:480,y:450,w:24,h:670},{x:1096,y:450,w:24,h:670},{x:480,y:1104,w:272,h:16},{x:848,y:1104,w:272,h:16},...[[560,560],[984,560],[560,960],[984,960]].map(([x,y])=>({x,y,w:40,h:40}))]};
}
export function ensureTemple(g){
 if(g.generatedEnvironment!=='temple')return;
 g.templeChest??=[{type:'ritual_dagger',qty:1},...Array(23).fill(null)];
 // Repair older saves where merely opening the chest woke the guardians.
 if(g.templeTigersSummoned&&g.templeChest.some(i=>i?.type==='ritual_dagger')){
  g.ghosts=(g.ghosts||[]).filter(a=>!a.ritualTiger);g.templeTigersSummoned=false;
 }
 const stairs=g.portals.find(d=>d.id===ARCHIVE);if(stairs){stairs.x=TEMPLE_STAIRS.x;stairs.y=TEMPLE_STAIRS.y;}
 if(!g.portals.some(d=>d.temple))g.portals.push({id:'temple-upper',temple:true,...TEMPLE_STAIRS,owner:null,closing:null,entryReady:[]});
}
export function templeRoomStep(g,p,i,dt){
 const d=g.portals.find(d=>d.id===p.room);if(!d?.temple)return false;
 const summit=p.room===CROWN;
 const bodies=roomContacts(g,p,p.room);
 const blocked=(x,y)=>x<28||x>292||y<48||y>214||(summit?(x<47||x>273||y<83):locationFloorBlocked('temple-upper',x,y));
 relieveRoomOverlap(g,p,bodies,blocked,dt);
 const held=!!(i.block||i.holdPosition),x=p.roomX,y=p.roomY,length=Math.hypot(i.x||0,i.y||0),norm=Math.max(1,length),nx=Math.max(28,Math.min(292,x+(held?0:i.x||0)/norm*90*dt)),ny=Math.max(48,Math.min(214,y+(held?0:i.y||0)/norm*90*dt));
 if(!blocked(nx,p.roomY)&&bodyStepClear(bodies,{x,y},nx,p.roomY))p.roomX=nx;
 if(!blocked(p.roomX,ny)&&bodyStepClear(bodies,{x:p.roomX,y},p.roomX,ny))p.roomY=ny;
 p.roomMoving=x!==p.roomX||y!==p.roomY;p.roomStep=(p.roomStep||0)+Math.hypot(p.roomX-x,p.roomY-y)*.13;
 p.walking=p.roomMoving&&length<.6;p.movementGait=p.roomMoving?(p.walking?'walk':'run'):'idle';
 const movedLength=Math.hypot(p.roomX-x,p.roomY-y)||1;
 templeCombatInput(g,p,{...i,x:(p.roomX-x)/movedLength,y:(p.roomY-y)/movedLength},dt);
 p.bowAiming=!!i.block&&hasAimWeapon(p);updateBowAimBlend(p,i,dt);
 const exit=locationMarker('temple-upper','exit',null),chest=locationMarker('temple-upper','chest',{x:160,y:78});
 if(summit){
  if(p.roomY>200&&Math.abs(p.roomX-160)<27){descendCrown(g,p);return true;}
  if((i.interact&&!p.previousInput?.interact||i.loot&&!p.previousInput?.loot)&&!collectTempleLoot(g,p))useSummitValve(g,p);
  return true;
 }
 if(exit?Math.hypot(p.roomX-exit.x,p.roomY-exit.y)<10:p.roomY>202&&Math.abs(p.roomX-160)<24){g.leaveRoom(p);return true;}
 const nearChest=Math.hypot(p.roomX-chest.x,p.roomY-chest.y)<68;
 if((i.interact&&!p.previousInput?.interact||i.loot&&!p.previousInput?.loot||i.pick&&!p.previousInput?.pick)&&collectTempleLoot(g,p))return true;
 if(i.summon&&!p.previousInput?.summon)g.raiseSkeleton?.(p);
 if(i.interact&&!p.previousInput?.interact&&archiveAction(g,p))return true;
 if(i.interact&&!p.previousInput?.interact&&nearChest){g.openInventory(p,'temple');g.onSound('inventory',p);g.message('Ritual chest opened.');}
 return true;
}
export function summonGhost(g,e){
 const owner=g.players.find(p=>p.id===e.killedBy);if(!owner||!e.ritualKill||e.ghost||charmSlotOccupied(g,owner))return;
 g.ghosts??=[];
 g.ghosts.push({...e,id:g.nextId++,owner:owner.id,faction:'ally',ghost:true,hp:1,life:30,cooldown:0,damage:Math.min(30,Math.max(8,e.damage||10)),speed:100,state:'hunt',attack:0,defeated:false,deathTimer:0,frozen:0,burning:0,rooted:0,stun:0,sink:0,timer:0,step:0,moving:false,jumpHeight:0,jumpVelocity:0,animationAction:null});g.onSound('magic',e);
}
export function summonTempleTigers(g,p){
 g.ghosts??=[];
 const portal=g.portals.find(d=>d.temple),room=!!p.room,chest=locationMarker('temple-upper','chest',{x:160,y:78});
 const site=!room&&rainwheelSite(g.trainTest?.design),anchor=site?templeFoot(site.focus.coffer):null;
 for(let n=0;n<2;n++)g.ghosts.push({id:g.nextId++,kind:'werewolf',jaguarSkin:n?'nightglass':'sunspot',name:n?'Nightglass':'Sunspot',ritualTiger:true,wildTiger:true,ghost:true,faction:'hostile',targetPlayerId:p.id,owner:null,hp:120,maxHp:120,life:Infinity,speed:92,damage:12,cooldown:0,scareCooldown:0,attack:0,state:'hunt',moving:false,step:0,faceX:n?1:-1,faceY:0,x:room?chest.x+(n?17:-17):anchor?anchor.x+(n?65:-65):(portal?.x||p.x),y:room?chest.y+(n?2:-2):anchor?anchor.y+22:(portal?.y||p.y),room:room?'temple-upper':null,roomX:chest.x+(n?17:-17),roomY:chest.y+(n?2:-2)});
 g.message('The jade brake slips free. Sunspot and Nightglass rise to guard the wheel.');g.onSound('magic',p);g.persist();
}
export function summonNecromancerPet(g,owner){
 if(!owner||owner.hp<=0||owner.room)return false;
 g.ghosts??=[];
 if(summonedSlotOccupied(g,owner)){g.message('Your temporary skeleton summon slot is already occupied.');return false;}
 const faceX=owner.faceX||1,faceY=owner.faceY||0;
 const pet={id:g.nextId++,kind:'skeleton',owner:owner.id,pet:true,faction:'ally',ghost:true,hp:120,maxHp:120,life:Infinity,cooldown:0,damage:20,speed:78,state:'hunt',attack:0,x:owner.x-faceX*38,y:owner.y-faceY*38,faceX,faceY,equipment:{hand1:'sword'},moving:false,step:0};
 g.ghosts.push(pet);owner.necromancerCooldown=18;g.message('Raise Skeleton: your sword-wielding companion answers the call.');g.onSound('magic',pet);return true;
}
function crownRecord(owner){return owner?.npcQuests?.hornedKingSkeleton;}
function makeCrownSkeleton(g,owner,hp=120){
 const faceX=owner.faceX||1,faceY=owner.faceY||0;
 const pet={id:g.nextId++,kind:'skeleton',name:'Royal Skeleton',owner:owner.id,pet:true,crownSkeleton:true,faction:'ally',ghost:true,hp:Math.min(120,hp),maxHp:120,life:Infinity,cooldown:0,damage:20,speed:78,state:'hunt',attack:0,x:owner.x-faceX*38,y:owner.y-faceY*38,faceX,faceY,equipment:{hand1:'sword'},moving:false,step:0};
 (g.ghosts??=[]).push(pet);return pet;
}
export function syncCrownSkeletonDamage(g,actor){
 if(!actor.crownSkeleton)return;
 const owner=g.players.find(p=>p.id===actor.owner);if(!owner)return;
 owner.npcQuests??={};
 if(actor.hp>0){owner.npcQuests.hornedKingSkeleton={hp:actor.hp};return;}
 delete owner.npcQuests.hornedKingSkeleton;actor.defeated=true;g.persist?.();
}
function reconcileCrownSkeletons(g){
 // JSON checkpoints cannot retain Infinity. The living HP record is durable across
 // profile selection and new expeditions; actual combat death alone clears it.
 for(const pet of g.ghosts||[])if(pet.crownSkeleton&&pet.hp<=0&&!pet.defeated)syncCrownSkeletonDamage(g,pet);
 for(const owner of g.players){
  const record=crownRecord(owner);if(!(record?.hp>0)||owner.hp<=0||owner.room)continue;
  const living=ownedWorldPets(g,owner).find(e=>e.actor.crownSkeleton);
  if(!living){makeCrownSkeleton(g,owner,record.hp);continue;}
  const actor=living.actor;actor.life=Infinity;
  if(living.list!==g.ghosts){const i=living.list.indexOf(actor);if(i>=0)living.list.splice(i,1);
   Object.assign(actor,{x:owner.x-38,y:owner.y,room:null,roomX:undefined,roomY:undefined,moving:false,state:'idle'});(g.ghosts??=[]).push(actor);
  }
  if(actor.hp!==record.hp)record.hp=actor.hp;
 }
}
export function summonNecromancerOnKill(g,enemy){
 if(enemy.hp>0||enemy.practiceTarget||enemy.ghost||enemy.faction==='ally')return false;
 const owner=g.players.find(p=>p.id===enemy.killedBy);
 if(!owner||owner.hp<=0)return false;
 for(const pet of g.ghosts||[])if(pet.crownSkeleton&&pet.owner===owner.id&&pet.hp<=0&&!pet.defeated)syncCrownSkeletonDamage(g,pet);
 if(summonedSlotOccupied(g,owner))return false;
 if(owner.equipment?.head==='horned_king_crown'&&!enemy.wasSnared&&enemy.state!=='snared'&&g.random()<.25){
  (owner.npcQuests??={}).hornedKingSkeleton={hp:120};
  const pet=owner.room?null:makeCrownSkeleton(g,owner);
  g.message('The Horned King’s Crown raises a Royal Skeleton.');g.onSound('magic',pet||owner);g.persist?.();return true;
 }
 if(!hasSetSkill(owner,'necromancer_pet'))return false;
 return summonNecromancerPet(g,owner);
}
export function tickGhosts(g,dt){
 reconcileCrownSkeletons(g);
 tickFear(g,dt);
 tickTempleBolts(g,dt);
 for(const a of g.ghosts||[]){if(a.rainwright){if(a.hp<=0)finishRainwright(g,a);else tickRainwright(g,a,dt);continue;}if(a.hp<=0)continue;a.hit=Math.max(0,(a.hit||0)-dt);a.invuln=Math.max(0,(a.invuln||0)-dt);a.life=a.wildTiger||a.crownSkeleton?Infinity:a.life-dt;a.cooldown=Math.max(0,a.cooldown-dt);a.attack=Math.max(0,(a.attack||0)-dt);tickJump(a,dt,g);
 if(a.wildTiger){
  if(a.ritualTiger&&!a.jaguarSkin){a.kind='werewolf';a.jaguarSkin=a.id%2?'nightglass':'sunspot';}
  const target=g.players.find(p=>p.id===a.targetPlayerId&&p.hp>0&&!trainOutsideCombatBlocked(g,a,p)&&!p.underBridge&&!p.quicksandUnder&&!(p.swimming&&p.diveDepth>.12)),portal=g.portals.find(d=>d.temple);a.moving=false;
  if(!target){a.attack=0;a.animationAction=null;continue;}
  if(target.room==='temple-upper'){
   if(a.room!=='temple-upper'){
    if(a.room){a.room=null;a.x=portal?.x||a.x;a.y=portal?.y||a.y;}
    else {a.room='temple-upper';a.roomX=160;a.roomY=210;}
   }
   if(a.room==='temple-upper'){
    const dx=target.roomX-a.roomX,dy=target.roomY-a.roomY,d=Math.hypot(dx,dy)||1;
    a.faceX=dx/d;a.faceY=dy/d;
    if(d>28){a.roomX+=a.faceX*Math.min(d-20,a.speed*dt);a.roomY+=a.faceY*Math.min(d-20,a.speed*dt);a.moving=true;}
   }
  }else if(!target.room){
   if(a.room==='temple-upper'){a.room=null;a.x=portal?.x||target.x;a.y=portal?.y||target.y;}
   const dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy)||1;
   a.faceX=dx/d;a.faceY=dy/d;
   if(d>40){const step=Math.min(d-32,a.speed*dt);g.moveActor(a,a.faceX*step,a.faceY*step);}
  }
  const separation=target.room==='temple-upper'&&a.room==='temple-upper'?Math.hypot(target.roomX-a.roomX,target.roomY-a.roomY):!target.room&&!a.room?Math.hypot(target.x-a.x,target.y-a.y):Infinity;
  if(separation<42&&a.cooldown<=0){if(damageDebug.enemy)traceCircle(g,'enemy',a.room?a.roomX:a.x,a.room?a.roomY:a.y,42,'Temple creature strike',a);a.cooldown=1.2;a.attack=.34;if(target.room){if(!(target.invuln>0)){target.hp=Math.max(0,target.hp-12);target.invuln=.7;}}else g.hurt(target,12,a);}
  if(a.moving)a.step=(a.step||0)+a.speed*dt*.13;
  a.state='hunt';a.timer=a.attack;a.animationAction=a.attack>0?(a.jaguarSkin?'pounce':'bite'):null;continue;
 }
 const owner=g.players.find(p=>p.id===a.owner);if(!owner||owner.hp<=0||owner.room||trainCombatSheltered(g,owner)){a.moving=false;a.attack=0;a.animationAction=null;continue;}
 const candidates=g.enemies.filter(e=>e.hp>0&&e.faction!=="ally"&&e.faction!=="neutral"&&Math.hypot(e.x-owner.x,e.y-owner.y)<=(a.pet?180:260));
 const target=candidates.sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0];
 const siblings=g.ghosts.filter(q=>q.owner===owner.id),index=siblings.indexOf(a),angle=index*Math.PI*2/Math.max(3,siblings.length);
 const goal=target||{x:owner.x+Math.cos(angle)*46,y:owner.y+Math.sin(angle)*46};
 const d=Math.hypot(goal.x-a.x,goal.y-a.y)||1;a.faceX=(goal.x-a.x)/d;a.faceY=(goal.y-a.y)/d;a.moving=false;
 if(d>(target?38:12)){
   if(clearShot(g,a,goal))g.moveActor(a,a.faceX*Math.min(d,a.speed*dt),a.faceY*Math.min(d,a.speed*dt));
   if(!a.moving)navigateEnemy(g,a,goal,dt);
 }
 if(target&&d<60&&a.cooldown<=0&&clearShot(g,a,target)){if(damageDebug.player)traceCircle(g,'player',a.x,a.y,60,'Summoned skeleton attack',a);damageEnemy(target,a.damage,'spectral');target.ritualKill=false;target.killedBy=null;target.flash=.2;a.attack=.3;a.cooldown=1;g.onSound('magic',a);}
 a.state=a.attack>0?'charge':'hunt';a.timer=a.attack;a.animationAction=a.attack>0?(a.crownSkeleton?'slash':'attack'):a.moving?'walk':'idle';
 }separateRoomEnemyBodies(g,'temple-upper',dt);g.ghosts=(g.ghosts||[]).filter(a=>a.life>0&&a.hp>0);
}
function scarePlayer(g,p,source){
 p.scaredTime=3+g.random()*2;p.scaredDirectionTime=0;p.scaredBy=source.id;p.ui=null;
 g.message(`${p.name} recoils from a jaguar guardian!`);g.onSound('lose',p);
}
function tickFear(g,dt){
 for(const p of g.players){if(!(p.scaredTime>0))continue;p.scaredTime=Math.max(0,p.scaredTime-dt);p.scaredDirectionTime=(p.scaredDirectionTime||0)-dt;
  if(p.scaredDirectionTime<=0){const angle=g.random()*Math.PI*2;p.scaredDx=Math.cos(angle);p.scaredDy=Math.sin(angle);p.scaredDirectionTime=.4+g.random()*.45;}
  p.faceX=p.scaredDx;p.faceY=p.scaredDy;
  if(p.room==='temple-upper'){
   p.roomX=Math.max(26,Math.min(294,p.roomX+p.scaredDx*120*dt));p.roomY=Math.max(44,Math.min(216,p.roomY+p.scaredDy*120*dt));
   if(p.roomY>202&&Math.abs(p.roomX-160)<24)g.leaveRoom(p);
  }else if(!p.room)g.moveActor(p,p.scaredDx*130*dt,p.scaredDy*130*dt);
  if(!p.scaredTime){delete p.scaredDx;delete p.scaredDy;delete p.scaredBy;}
 }
}
export function tickGorilla(g,e,dt,visiblePlayers=g.players){
 if(e.kind!=='gorilla'&&e.kind!=='gorilla_modern')return false;e.cooldown=Math.max(0,(e.cooldown||0)-dt);e.attack=Math.max(0,(e.attack||0)-dt);e.flash=Math.max(0,(e.flash||0)-dt);
 const p=visiblePlayers.filter(p=>p.hp>0&&!p.room).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];if(!p){e.moving=false;return true;}
 const d=Math.hypot(p.x-e.x,p.y-e.y)||1;e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;
 if(e.state==='windup'){e.timer-=dt;if(e.timer<=0){e.attack=.5;if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,105,'Gorilla slam',e);for(const q of visiblePlayers)if(g.players.includes(q)&&!q.room&&q.hp>0&&Math.hypot(q.x-e.x,q.y-e.y)<105&&clearShot(g,e,q))g.hurt(q,26,e);e.state='recover';e.timer=1.1;e.cooldown=2.5;g.onSound('hit',e);}return true;}
 if(e.state==='recover'){e.timer-=dt;if(e.timer<=0)e.state='hunt';return true;}
 if(d<100&&e.cooldown<=0&&clearShot(g,e,p)&&requestEnemyGroupTurn(g,e,p)){e.state='windup';e.timer=.85;e.moving=false;return true;}navigateEnemy(g,e,p,dt);return true;
}
export function drawGorilla(c,a,time){c.save();c.translate(a.x,a.y);const swing=a.moving?Math.sin(time*8)*5:0;c.fillStyle='#202b28';c.fillRect(-25,-50,50,42);c.fillRect(-38,-42+swing,17,44);c.fillRect(21,-42-swing,17,44);c.fillRect(-22,-10,17,23);c.fillRect(5,-10,17,23);c.fillStyle='#68716b';c.fillRect(-17,-39,34,28);c.fillStyle='#303c34';c.fillRect(-20,-65,40,30);c.fillStyle='#999681';c.fillRect(-14,-55,28,20);c.fillStyle='#161e19';c.fillRect(-10,-51,6,4);c.fillRect(4,-51,6,4);if(a.nightWildEyes){paintWildEye(c,a,-8,-50);paintWildEye(c,a,6,-50);}c.fillStyle="#161e19";c.fillRect(-6,-41,12,4);c.fillStyle='#d6b651';c.fillRect(-22,-65,44,5);for(let x=-18;x<=18;x+=9)c.fillRect(x,-72,5,9);if(a.state==='windup'){c.strokeStyle='#f7b362';c.lineWidth=3;c.beginPath();c.arc(0,0,100,0,Math.PI*2);c.stroke();}c.restore();}
export function drawTemple(c,g,animator,{lightPaint=null}={}){
 if(g.generatedEnvironment==='temple'){
  c.save();
  // Stepped stone borders and geometric jade inlays frame the temple halls.
  for(const wall of g.house.walls){const paint=ctx=>drawBreakable(ctx,g,wall,drawTempleWallFinish,'temple');if(lightPaint)lightPaint(c,wall,paint);else paint(c);}
  for(const x of [518,1082])for(let y=490;y<1100;y+=48){c.strokeStyle='#c5ae62';c.lineWidth=2;c.strokeRect(x-7,y,14,14);c.fillStyle='#5f956d';c.fillRect(x-3,y+4,6,6);}
  for(let x=490;x<1110;x+=28){c.strokeStyle='#315d3b';c.lineWidth=3;c.beginPath();c.moveTo(x,455);c.lineTo(x+7,485+(x%4)*8);c.stroke();c.fillStyle='#4d7b41';c.fillRect(x+2,471,11,5);}
  c.restore();
 }
 if(g.generatedEnvironment==='temple'){const s=TEMPLE_STAIRS;
  c.save();c.fillStyle='#24372feb';c.fillRect(s.x-119,s.y-165,238,20);
  c.fillStyle='#bdae74';c.fillRect(s.x-117,s.y-165,234,1);
  c.fillStyle='#ffe9ad';c.font='12px sans-serif';c.textAlign='center';c.fillText('WATERFALL COURT · ECHO ARCHIVE ↑',s.x,s.y-150);c.restore();}
}
export function drawTempleRoom(c,g,p,animator){
 const summit=p.room===CROWN;
 if(summit){drawLegacyRainCrown(c,g);for(const boss of g.ghosts||[])if(boss.rainwright&&boss.room===CROWN)drawRainwrightSurge(c,boss);}
 else drawUpperSanctum(c,g);
 drawTempleLoot(c,g,p);
 drawBansheeSteps(c,g,{room:p.room});drawDeathSteps(c,g,{room:p.room});
 drawRoomVillagerFollowers(c,g,p.room,animator,48);
 const chest=locationMarker('temple-upper','chest',{x:160,y:78});
 if(!summit)drawStorageChest(c,chest.x,chest.y+8,0,!!g.players.find(q=>q.room===p.room&&q.ui?.storage==='temple'),Math.hypot(p.roomX-chest.x,p.roomY-chest.y)<68);
 c.fillStyle='#e8e6b5';c.font='10px sans-serif';c.textAlign='center';
 if(!summit&&g.players.some(q=>q.room===p.room&&!q.ui&&Math.hypot(q.roomX-chest.x,q.roomY-chest.y)<68)){c.fillStyle='#ffe6a3';c.font='bold 8px sans-serif';c.fillText('INTERACT · RITUAL CHEST',chest.x,chest.y-28);}
 c.fillStyle='#f2d78e';c.font='9px sans-serif';c.fillText('↓ Return downstairs',160,236);
 const actors=[...(g.enemies||[]).filter(a=>a.holidayReindeer&&a.hp>0&&a.room===p.room).map(a=>({...a,x:a.roomX,y:a.roomY})),...(g.ghosts||[]).filter(a=>a.room===p.room).map(a=>({...a,x:a.roomX,y:a.roomY,spectral:!a.jaguarSkin&&!a.rainwright&&!a.crownSkeleton})),...g.players.filter(q=>q.room===p.room).map(q=>({...storageVisualActor(q),roomRenderSize:PLAYER_RENDER_SIZE,bowAiming:!!q.bowAiming,blocking:!!q.blocking}))];
 for(const a of actors.sort((a,b)=>a.y-b.y)){
  if(a.roomRenderSize){if(g.liveEditView?.shadows!==false)animator.drawPlayerShadow(c,a,g.time,a.roomRenderSize);}
  else paintRoomContact(c,a,a.spectral?36:a.roomRenderSize??40);if(a.rainwright){drawRainwright(c,a,g.time);continue;}c.save();if(a.spectral){c.globalAlpha=.78;c.filter='sepia(.6) hue-rotate(155deg) saturate(1.7)';}animator.draw(c,a,g.time,a.spectral?36:a.roomRenderSize??40);c.restore();if(a.scaredTime>0)drawFearFace(c,a.x,a.y-30);}
 drawTempleBolts(c,g,p.room);
 for(const q of g.players.filter(q=>q.room===p.room))for(const companion of [q.hunterPet,q.ritualPet].filter(a=>a?.spiritGhost)){paintRoomContact(c,companion,36,companion.roomX??q.roomX+25,companion.roomY??q.roomY+15);c.save();c.globalAlpha=.8;c.filter='sepia(.6) hue-rotate(155deg) saturate(1.7)';animator.draw(c,{...companion,room:p.room,x:companion.roomX??q.roomX+25,y:companion.roomY??q.roomY+15},g.time,36);c.restore();}
 drawNightLight(c,g,{x:160,y:120,zoom:1},320,240,p.room);
 drawTempleClues(c,g,p);
}
export function drawFearFace(c,x,y){c.save();c.fillStyle='#f5d76c';c.strokeStyle='#52341f';c.lineWidth=1.5;c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#34271e';c.fillRect(x-3,y-2,1.5,2);c.fillRect(x+2,y-2,1.5,2);c.beginPath();c.arc(x,y+3,1.5,0,Math.PI*2);c.fill();c.restore();}
