import {lightningRodPrompt} from './homestead-lightning-rod.mjs';
import {interactBoardLightningRod} from './wild-board-encounters.mjs';
import {mapleWestActive} from './car-time.mjs';
import {nearBench,openWorkshop} from './treasure-workshop.mjs';
import {homeChestAt} from './victory-chest.mjs';
import {tickBathroom} from './maple-court-bathroom.mjs';
import {visitingCottage,onCourt,yardSeats} from './maple-court.mjs';
import {syncCourtCars} from './maple-court-life.mjs';
import {tickDiagonCritters} from './diagon-critters.mjs';
import {teaReady} from './house-appliance-state.mjs';
import {houseLivingTarget,interactHouseLiving,tickHouseLiving,houseBedPrompt} from './house-living.mjs';
import {activeHouseSeat,houseSeatPrompt} from './house-chair-seating.mjs';
import {houseLightOn,isHouseLight,toggleWorldLight} from './house-lights.mjs';
import {interactHouseSurface,surfaceAction} from './house-surfaces.mjs';
import {
 houseChestFor,houseVehicleEntry,houseVehicleForPlayer,hitVehicleTree,interactHouseVehicle,
 openHouseChest,resolveVehicleImpact,syncHouseVehicle,tickVehicleEffects,toggleGarageDoor,
 vehicleDriver,vehicleMotion,
} from './house-vehicles.mjs';
import {wildHomesteadAt,wildHomesteadBackyardAt} from './wild-homestead-layout.mjs';
import {homesteadBoardPrompt,interactHomesteadBoard,tickHomesteadBoard} from './homestead-board.mjs';
import {interactDrySupplies,drySupplyPrompt,reconcileDrySupplyCarry} from './dry-supply-event.mjs';

const available=g=>g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom;
const nearby=(p,b,radius=60)=>Math.hypot(p.x-b.x-b.w/2,p.y-b.y-b.h/2)<radius;
const onFoot=p=>!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.room&&!p.swimming&&p.hp>0&&!(p.jumpHeight>2);

function canUseHome(g,p){
 return onFoot(p)&&(onCourt(g.trainTest)&&yardSeats.some(f=>nearby(p,f,56))||visitingCottage(g,p)||wildHomesteadAt(g.trainTest?.design,p.x,p.y,74)||wildHomesteadBackyardAt(g.trainTest?.design,p.x,p.y,16)||Boolean(houseChestFor(g,p)));
}

function nearPrize(g,p){
 const spot=homeChestAt(g.trainTest);
 return spot&&Math.hypot(p.x-spot.x,p.y-spot.y)<48;
}

export function interactWildHomestead(g,p){
 if(!available(g))return false;
 if(p.vehicleId)return interactHouseVehicle(g,p);
 if(!onFoot(p))return false;
 if(interactDrySupplies(g,p))return true;
 if(interactBoardLightningRod(g,p))return true;
 const nearHome=canUseHome(g,p);
 if(nearHome&&!mapleWestActive(g,p)&&nearBench(g,p)){openWorkshop(g,p);return true;}
 if(nearHome&&houseLivingTarget(g,p)?.kind==='shovel_mount')return interactHouseLiving(g,p);
 if(nearHome&&toggleGarageDoor(g,p))return true;
 if(houseVehicleEntry(g,p))return interactHouseVehicle(g,p);
 if(!nearHome)return false;
 if(nearPrize(g,p)){openWorkshop(g,p,true);return true;}
 return interactHomesteadBoard(g,p)||openHouseChest(g,p)||interactHouseLiving(g,p)
  ||interactHouseSurface(g,p)||toggleWorldLight(g,p);
}

export function wildHomesteadPrompt(g,p){
 if(!available(g))return '';
 if(p.vehicleId||p.bedRest)return '';
 if(activeHouseSeat(g,p))return 'STAND UP';
 if(!onFoot(p))return '';
 const crate=drySupplyPrompt(g,p);if(crate)return crate;
 const rod=lightningRodPrompt(g,p);if(rod)return rod;
 const nearHome=canUseHome(g,p);
 const furniture=g.house?.furniture||[],doors=g.house?.doors||[];
 if(nearHome&&!mapleWestActive(g,p)&&nearBench(g,p))return 'GARAGE WORKBENCH';
 if(nearHome&&houseLivingTarget(g,p)?.kind==='shovel_mount')return 'TAKE SHOVEL';
 if(nearHome&&!mapleWestActive(g,p)&&furniture.some(f=>f.kind==='garage_button'&&nearby(p,f,58)))return 'GARAGE DOOR';
 const entry=houseVehicleEntry(g,p);if(entry)return entry.ladder||entry.rv||entry.cab?entry.seat.label.toUpperCase():entry.rear?(entry.riding&&Math.abs(entry.vehicle.speed)>18?'STOP TO EXIT':entry.seat.label.toUpperCase()):'ENTER CAR';
 if(!nearHome)return '';
 if(nearPrize(g,p))return 'OPEN VICTORY CHEST';
 const board=homesteadBoardPrompt(g,p);if(board)return board;
 const box=houseChestFor(g,p);if(box)return box.kind==='mailbox'?'OPEN MAILBOX':'OPEN CHEST';
 const living=houseLivingTarget(g,p);
 if(living?.kind==='chair'||living?.kind==='sofa')return houseSeatPrompt(g,p,living);
 if(living?.kind==='practice_ball')return 'KICK BALL';
 if(living?.kind==='piano')return 'PLAY PIANO';
 if(living?.kind==='bed')return houseBedPrompt(g,p,living);
 if(living?.kind==='wrapped_gift')return 'UNWRAP GIFT';
 if(living&&teaReady(living))return 'POUR TEA';
 if(living)return (living.kind==='sink'?'TAP ':'STOVE ')+(living.applianceOn?'OFF':'ON');
 const lamp=furniture.find(f=>isHouseLight(f)&&nearby(p,f,65));
 const door=doors.find(d=>!d.destroyed&&nearby(p,d,64));
 const table=surfaceAction(g,p);
 if(table)return table.prop.lit?'EXTINGUISH CANDLE':'LIGHT CANDLE';
 if(lamp)return houseLightOn(g,lamp)?'LIGHT OFF':'LIGHT ON';
 return door?(door.open?'CLOSE DOOR':'OPEN DOOR'):'';
}

export function tickWildHomestead(g,dt,inputs){
 reconcileDrySupplyCarry(g);
 tickBathroom(g,dt);
 if(!available(g)){if(g.trainTest?.design.wildLands)tickHomesteadBoard(g,dt,inputs);return;}
 const dismissedPlayerId=tickHomesteadBoard(g,dt,inputs);
 syncCourtCars(g);
 tickHouseLiving(g,dt,inputs);
 tickDiagonCritters(g,dt);
 for(const vehicle of g.house?.vehicles||[])tickVehicleEffects(g,vehicle,dt);
 return dismissedPlayerId;
}

import {crossTimeSpeed,sampleTires} from './car-time.mjs';
import {TIME_CROSSING_SPEED} from './car-time-speed.mjs';
export function tickWildHomesteadVehicle(g,p,input,old,dt,use){
 if(!p.vehicleId||!available(g))return false;
 const vehicle=houseVehicleForPlayer(g,p);
 if(!vehicle){p.vehicleId=null;p.vehicleSeat=null;return false;}
 if(use){interactHouseVehicle(g,p);return true;}
 p.walking=false;p.moving=false;p.moveSpeed=0;
 if(vehicleDriver(g,vehicle)!==p){
  p.x=vehicle.x;p.y=vehicle.y;g.tickWeaponInput?.(p,input,old,dt);return true;
 }
 const previous=vehicle.speed||0;
 const x=p.x,y=p.y,{dx,dy}=vehicleMotion(g,p,input,dt,true);
 g.moveActor(p,dx,dy);syncHouseVehicle(g,p);const requested=Math.hypot(dx,dy);
 hitVehicleTree(g,p,x,y,dt,requested);resolveVehicleImpact(g,p,x,y,dt,requested);
 if(vehicle.kind==='time-machine'){
  // The barrier requires actual forward travel, not a spinning drivetrain
  // pressed into a solid map edge or obstacle. Only the crossing frame needs this guard.
  if(previous<TIME_CROSSING_SPEED&&vehicle.speed>=TIME_CROSSING_SPEED&&requested>0){
   const traveled=Math.hypot(p.x-x,p.y-y);
   if(traveled<requested*.8)vehicle.speed=Math.min(vehicle.speed,traveled/dt);
  }
  sampleTires(g,vehicle);
  crossTimeSpeed(g,p,vehicle,previous);
 }
 return true;
}
