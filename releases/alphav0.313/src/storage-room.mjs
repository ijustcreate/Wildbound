import {bodyStepClear,relieveRoomOverlap,roomContacts} from './enemy-separation.mjs';
import {locationMarker} from './location-designs.mjs';
import {catchChocolateFrog} from './chocolate-frogs.mjs';
import {roomBlocked,ROOM_STATIONS,storageChestPoints} from './shops.mjs';
import {nearOutfitKeeper} from './outfit-keeper-station.mjs';
import {tickRobotRepair,storageOwner,robotOnline,nearStorageRobot,openRobotIntroduction,ROBOT_REPAIR_SECONDS} from './storage-repair.mjs';
import {storageRoomLoot} from './room-loot-data.mjs';
import {frightenRoomLootScavengers} from './room-loot-scavengers.mjs';
import {collectRoomLoot,nearbyRoomLoot} from './room-loot.mjs';
export function nearbyStorageChest(p){
  if(p.ui||p.roomJumpHeight>0||p.hp<=0)return -1;
  return storageChestPoints().findIndex(c=>Math.hypot(c.x-p.roomX,c.y-p.roomY)<=50);
}

// Room-local height avoids ticking expedition physics twice, and also works
// in the lobby where the expedition clock is stopped. Floor coordinates stay
// unchanged for shadows, furniture collisions, depth sorting and stations.
export function resetStorageJump(p){
  p.roomJumpHeight=0;p.roomJumpVelocity=0;p.roomJumpAge=0;p.roomLandTime=0;p.roomJumpHeld=false;
}
export function storageVisualActor(p){
  const repair=p.robotRepair,repairing=repair&&repair.room===p.room&&p.hp>0&&!p.ui&&!p.roomJumpHeight&&repair.visualAge>0&&nearStorageRobot(p);
  const visual={...p,x:p.roomX,y:p.roomY,moving:!!p.roomMoving||!!(repair?.room===p.room&&repair?.visualMoving),step:p.roomStep||0,
    jumpHeight:p.roomJumpHeight||0,jumpVelocity:p.roomJumpVelocity||0,jumpAge:p.roomJumpAge||0,
    groundHeight:0,landTime:p.roomLandTime||0,swimming:false,wingHover:false};
  return repairing?{...visual,moving:false,animationAction:'idle',playerFrame:0,poseTime:undefined,
    locomotionTransition:undefined,locomotionVisualDirection:undefined,locomotionHeadDirection:undefined,
    attack:0,charge:0,blocking:false,bowAiming:false,equipment:{...p.equipment,hand1:null,hand2:null},
    storageRepairPose:{age:repair.visualAge,progress:repair.progress,duration:ROBOT_REPAIR_SECONDS,
      distance:Math.hypot(ROOM_STATIONS.robot.x-p.roomX,ROOM_STATIONS.robot.y-p.roomY)}}:visual;
}
function tickStorageJump(game,p,input,dt){
  p.roomLandTime=Math.max(0,(p.roomLandTime||0)-dt);
  if(p.hp<=0){resetStorageJump(p);return;}
  if(input.jump&&!p.roomJumpHeld&&!(p.roomJumpHeight>0)&&!(p.stun>0)&&!(p.rooted>0)&&p.state!=='snared'){
    p.roomJumpHeight=.01;p.roomJumpVelocity=125*(1+(p.field?.skills?.long_jump||0)*.15);p.roomJumpAge=0;p.roomLandTime=0;
    game.onSound?.('jump',p);
  }
  p.roomJumpHeld=!!input.jump;
  if(p.roomJumpHeight>0){
    p.roomJumpAge=(p.roomJumpAge||0)+dt;p.roomJumpVelocity-=360*dt;
    p.roomJumpHeight=Math.max(0,p.roomJumpHeight+p.roomJumpVelocity*dt);
    if(!p.roomJumpHeight){p.roomJumpVelocity=0;p.roomLandTime=.22;}
  }
}

// The expedition and lobby use the same room movement and station interactions.
export function tickStorageRoom(game,p,input,dt,interact=false,loot=input.loot&&!p.previousInput?.loot){
  if(input.attack&&!p.previousInput?.attack){if(!catchChocolateFrog(game,p)){frightenRoomLootScavengers(game,p);p.attack=.3;game.onSound?.('swing',p);}}
  tickStorageJump(game,p,input,dt);
  const bodies=roomContacts(game,p,p.room);
  relieveRoomOverlap(game,p,bodies,(x,y)=>x<25||x>295||y<45||y>218||roomBlocked(x,y),dt);
  const beforeX=p.roomX,beforeY=p.roomY;
  const nx=Math.max(25,Math.min(295,p.roomX+(input.x||0)*90*dt));
  const ny=Math.max(45,Math.min(218,p.roomY+(input.y||0)*90*dt));
  if(bodyStepClear(bodies,{x:p.roomX,y:p.roomY},nx,p.roomY)&&!roomBlocked(nx,p.roomY))p.roomX=nx;
  if(bodyStepClear(bodies,{x:p.roomX,y:p.roomY},p.roomX,ny)&&!roomBlocked(p.roomX,ny))p.roomY=ny;
  const dx=p.roomX-beforeX,dy=p.roomY-beforeY,distance=Math.hypot(dx,dy);
  p.roomMoving=distance>.001;p.roomStep=(p.roomStep||0)+distance*.13;
  if(p.roomMoving){p.faceX=dx/distance;p.faceY=dy/distance;}
  if(p.roomJumpHeight>0)return;
  if(interact||loot){
    const door=game.portals?.find(door=>door.id===p.room);
    if(door){
      const items=storageRoomLoot(game,door);
      if(collectRoomLoot(game,p,items,nearbyRoomLoot(items,p)))return;
    }
  }
  if(interact&&nearStorageRobot(p)&&openRobotIntroduction(game,p))return;
  if(tickRobotRepair(game,p,!!(input.interact||input.lobbyInteract||p.robotRepairPointer),dt)){
    // Movement remains available during the hold. Do not paint a crouching
    // hero sliding across the floor; start the squat when their feet settle.
    if(p.robotRepair){
      p.robotRepair.visualMoving=distance>.05;
      p.robotRepair.visualAge=p.robotRepair.visualMoving?0:(p.robotRepair.visualAge||0)+Math.max(0,Math.min(.1,dt));
    }
    return;
  }
  const exit=locationMarker('storage','exit',{x:160,y:214});
  if(Math.hypot(p.roomX-exit.x,p.roomY-exit.y)<18){game.leaveRoom(p);return;}
  if(!interact)return;
  if(Math.hypot(p.roomX-exit.x,p.roomY-exit.y)<22)game.leaveRoom(p);
  else if(Math.hypot(p.roomX-ROOM_STATIONS.robot.x,p.roomY-ROOM_STATIONS.robot.y)<35){
    if(robotOnline(storageOwner(game,p)))game.openShop(p,'robot');
    else game.message('SCRAP-9 is offline. Hold Interact nearby to repair it.');
  }
  else if(nearOutfitKeeper(p)){if(storageOwner(game,p)===p)game.openOutfitKeeper(p);else game.message('Hemming manages outfits in your own storage room.');}
  else if(Math.hypot(p.roomX-ROOM_STATIONS.vending.x,p.roomY-ROOM_STATIONS.vending.y)<35)game.openShop(p,'vending');
  else{
    const n=nearbyStorageChest(p);
    if(n>=0)game.openInventory(p,n);
  }
}
