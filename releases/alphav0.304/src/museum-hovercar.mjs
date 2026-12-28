import {charonFerryVehicle,openCharonFerry} from './charon-ferry.mjs';
import {boardSkiffPets,releaseSkiffPets,visibleSkiff,canPilotSkiff,flySkiff,tickSkiffEncounter} from './void-skiff.mjs';
import {HOVER_BRIEFCASE,VOID_DEED,hasHoverFuel} from './museum-relic-items.mjs';
import {take,clearSlot} from './items.mjs';
import {waterAt} from './environment.mjs';
import {VEHICLE_SEATS,vehicleMotion,syncHouseVehicle,hitVehicleTree,resolveVehicleImpact,tickVehicleEffects} from './house-vehicles.mjs';
import {currentExpeditionRoom} from './expedition-player-layers.mjs';
import {isMysteryMachine,useMysteryMachineKey} from './mystery-machine.mjs';
import {boardMysteryMachineScooby,releaseMysteryMachineScooby} from './scooby-pet.mjs';
import {mapleVehicleScene,mapleOutdoor,portableSpawnPoints,mapleVehicleFree} from './portable-vehicle-ground.mjs';

const fuelSeconds=30;
const scene=g=>mapleVehicleScene(g)?'maple:surface':g.trainTest?'wilds:'+(currentExpeditionRoom(g)||'surface'):
  (g.mapMode||'boundless')+':'+(g.generatedEnvironment||g.environment)+':'+g.seed;
const ready=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.jumpHeight;
const seatOwner=(vehicle,id)=>vehicle.seats?.[id]??(id==='driver'?vehicle.occupiedBy:null);
const freeSeat=vehicle=>VEHICLE_SEATS.find(seat=>seatOwner(vehicle,seat.id)==null);
const hasRider=(vehicle,p)=>VEHICLE_SEATS.some(seat=>seatOwner(vehicle,seat.id)===p.id);
const inSeat=(g,vehicle,seat)=>g.players.find(player=>player.id===seatOwner(vehicle,seat.id));
const riders=(g,vehicle)=>VEHICLE_SEATS.map(seat=>({seat,player:inSeat(g,vehicle,seat)})).filter(({player})=>player);
export function hovercarsFor(g){
  const cars=(g.relicHovercars||[]).filter(vehicle=>vehicle.scene===scene(g));
  const skiff=visibleSkiff(g),ferry=charonFerryVehicle(g);return [...cars,...(ferry?[ferry]:[]),...(skiff?[skiff]:[])];
}

export function nearHovercar(g,p){
  if(!ready(p)||p.vehicleId)return null;
  return hovercarsFor(g).find(vehicle=>vehicle.fading==null&&!vehicle.submerging&&vehicle.occupiable!==false&&Math.abs(vehicle.speed||0)<18&&freeSeat(vehicle)&&
    Math.hypot(vehicle.x-p.x,vehicle.y-p.y)<(isMysteryMachine(vehicle)?77:58));
}

export const portableVehicleName=vehicle=>vehicle?.voidSkiff?'Charon':isMysteryMachine(vehicle)?'Mystery Machine':'hover car';

export function hovercarPrompt(vehicle,p){
  if(vehicle.ferryService)return vehicle.twilight?'Charon - return to the lighthouse':'Charon - ferry to the Void';
  if(vehicle.voidSkiff&&!vehicle.claimed)return vehicle.captainDefeated?'Collect the captain’s deed':'Defeat the Ferryman';
  if(vehicle.voidSkiff&&freeSeat(vehicle)?.id==='driver'&&!canPilotSkiff(vehicle,p))return 'Charon · deed required';
  const seat=freeSeat(vehicle);
  return seat?.id==='driver'?'Drive '+portableVehicleName(vehicle):seat?'Ride as a passenger':'';
}

export function usePortableVanKey(g,p,index){
  return useMysteryMachineKey(g,p,index,scene(g),ready(p)&&!g.openingBoard);
}

export function useHoverBriefcase(g,p,index){
  const item=p.inventory[index];
  if(item?.type!==HOVER_BRIEFCASE)return false;
  const notice=text=>{if(p.ui)p.ui.notice=text;else g.message?.(text);};
  if(!hasHoverFuel(p)){notice('Carry blue Magic Essence to power the case.');return true;}
  if(!ready(p)||p.swimming||p.vehicleId||g.openingBoard||!mapleOutdoor(g,p.x,p.y)){notice('Find solid ground before unfolding the case.');return true;}
  const angle=Math.atan2(p.faceX||0,-(p.faceY??1));
  const spawn=portableSpawnPoints(g,p,angle,mapleVehicleScene(g)?[65,95,120]:[39],mapleVehicleScene(g)?[0,.7,-.7,Math.PI,-Math.PI/2,Math.PI/2]:[0,.7,-.7,Math.PI]).find(point=>!g.blocked(point.x,point.y,26,false,true,false,0)&&mapleVehicleFree(g,p,point,angle,60,84)&&(!mapleVehicleScene(g)||!hovercarsFor(g).some(v=>Math.hypot(v.x-point.x,v.y-point.y)<(v.h+84)*.48)));
  if(!spawn){notice('There is no room for the hover car here.');return true;}
  (g.relicHovercars??=[]).push({
    ...spawn,id:'hover-'+g.nextId++,hover:true,scene:scene(g),energyOwner:p.id,carryItem:HOVER_BRIEFCASE,
    fuelTime:fuelSeconds,w:60,h:84,heading:angle,speed:0,engineOn:true,maxSpeed:235,
    acceleration:146,coastDrag:1.9,occupiedBy:null,seats:{},powerPulse:.75,
  });
  clearSlot(p.inventory,index);
  p.ui=null;p.consumeInput=true;
  g.onSound?.('engineStart',p);g.persist?.();
  return true;
}

function wet(g,x,y){
  const kind=waterAt(g,x,y);
  return kind==='water'||kind==='shallow';
}

function dismount(g,p,vehicle,at){
  Object.assign(p,at,{vehicleId:null,vehicleSeat:null,moving:false,groundHeight:0,jumpHeight:0,jumpVelocity:0,
    trainDeck:false,trainGround:0,trainVisualLift:0,underBridge:false,swimming:waterAt(g,at.x,at.y)==='water',charge:0});
  if(vehicle.voidSkiff)releaseSkiffPets(p);
  if(isMysteryMachine(vehicle))releaseMysteryMachineScooby(g,p);
  vehicle.seats??={};
  for(const seat of VEHICLE_SEATS)if(seatOwner(vehicle,seat.id)===p.id)delete vehicle.seats[seat.id];
  if(vehicle.occupiedBy===p.id)vehicle.occupiedBy=null;
  vehicle.occupants={...vehicle.seats};
}

function exitPoint(g,vehicle,seat){
  const cos=Math.cos(vehicle.heading),sin=Math.sin(vehicle.heading);
  const preferred=seat.side==='left'?-1:1,offset=seat.y*.43;
  for(const side of [preferred,-preferred]){
    const lateral=side*(vehicle.w/2+15);
    const point={x:vehicle.x+cos*lateral-sin*offset,y:vehicle.y+sin*lateral+cos*offset};
    if((!vehicle.groundOnly||waterAt(g,point.x,point.y)!=='water')&&!g.blocked(point.x,point.y,9,false,true,false,0))return point;
  }
  return null;
}

function fold(g,vehicle){
  for(const {seat,player} of riders(g,vehicle))dismount(g,player,vehicle,exitPoint(g,vehicle,seat)??{x:vehicle.x,y:vehicle.y});
  const item=g.dropLoot?.(vehicle.x,vehicle.y,HOVER_BRIEFCASE,1,'Folded hover car',true);
  if(item)Object.assign(item,{x:vehicle.x,y:vehicle.y,floatingBriefcase:wet(g,vehicle.x,vehicle.y)});
  g.relicHovercars=g.relicHovercars.filter(car=>car!==vehicle);
  g.onSound?.('magic',vehicle);
  g.persist?.();
}

export function tickHovercars(g,dt){
  for(const vehicle of hovercarsFor(g)){
    for(const seat of VEHICLE_SEATS){
      const id=seatOwner(vehicle,seat.id);
      if(id==null)continue;
      const owner=g.players.find(p=>p.id===id&&p.vehicleId===vehicle.id);
      if(!owner){
        delete vehicle.seats?.[seat.id];
        if(vehicle.occupiedBy===id)vehicle.occupiedBy=null;
      }else if(owner.hp<=0)dismount(g,owner,vehicle,exitPoint(g,vehicle,seat)??{x:vehicle.x,y:vehicle.y});
    }
    if(vehicle.ferryService)continue;
    if(vehicle.voidSkiff){tickSkiffEncounter(g,vehicle);if(vehicle.occupiedBy==null)vehicle.speed=0;continue;}
    vehicle.powerPulse=Math.max(0,(vehicle.powerPulse||0)-dt);
    if(vehicle.effects){
      vehicle.effects.hitCooldown=Math.max(0,(vehicle.effects.hitCooldown||0)-dt);
      vehicle.effects.structureCooldown=Math.max(0,(vehicle.effects.structureCooldown||0)-dt);
    }
    if(isMysteryMachine(vehicle)){
      if(seatOwner(vehicle,'driver')==null){
        vehicle.speed=0;vehicle.moving=false;vehicle.engineOn=false;vehicle.braking=false;
      }
      tickVehicleEffects(g,vehicle,dt);
      continue;
    }
    const p=g.players.find(player=>player.id===(seatOwner(vehicle,'driver')??vehicle.energyOwner));
    if(!p||!hasHoverFuel(p)){fold(g,vehicle);continue;}
    vehicle.fuelTime-=dt;
    if(vehicle.fuelTime>0)continue;
    vehicle.fuelTime+=fuelSeconds;
    take(p.inventory,'magic_essence',1);
    vehicle.powerPulse=.75;
    g.onSound?.('magic',vehicle);
    if(!hasHoverFuel(p))fold(g,vehicle);
    else g.persist?.();
  }
}

export function tickHovercarPlayer(g,p,input,use,dt){
  const cars=hovercarsFor(g);
  const ridden=cars.find(vehicle=>vehicle.id===p.vehicleId&&hasRider(vehicle,p));
  if(!ridden){
    const vehicle=use&&nearHovercar(g,p);
    if(!vehicle)return false;
    if(vehicle.ferryService)return openCharonFerry(g,p);
    const seat=freeSeat(vehicle);
    if(vehicle.voidSkiff&&(!vehicle.claimed||seat.id==='driver'&&!canPilotSkiff(vehicle,p))){
      const deed=vehicle.captainDefeated&&!vehicle.claimed&&g.loot.find(l=>l.type===VOID_DEED&&l.source==='Ferryman of the Veil');
      if(deed&&g.collect(p,deed))return true;
      g.message?.(hovercarPrompt(vehicle,p));return true;
    }
    if(seat.id==='driver'&&!vehicle.voidSkiff&&!isMysteryMachine(vehicle)&&!hasHoverFuel(p)){g.message?.('Carry blue Magic Essence to drive.');return true;}
    (vehicle.seats??={})[seat.id]=p.id;
    vehicle.occupants={...vehicle.seats};
    if(seat.id==='driver'){vehicle.occupiedBy=p.id;vehicle.energyOwner=p.id;}
    Object.assign(p,{x:vehicle.x,y:vehicle.y,vehicleId:vehicle.id,vehicleSeat:seat.id,swimming:false,
      groundHeight:0,jumpHeight:0,dashTime:0,charge:0,consumeInput:true});
    if(vehicle.voidSkiff)boardSkiffPets(p);
    if(isMysteryMachine(vehicle))boardMysteryMachineScooby(g,p);
    g.persist?.();
    return true;
  }
  const seat=VEHICLE_SEATS.find(seat=>seatOwner(ridden,seat.id)===p.id);
  if(ridden.submerging){Object.assign(p,{x:ridden.x,y:ridden.y,moving:false});return true;}
  if(use){
    if(Math.abs(ridden.speed)>=18){g.message?.('Stop the '+portableVehicleName(ridden)+' to get out.');return true;}
    const exit=exitPoint(g,ridden,seat);
    if(exit){dismount(g,p,ridden,exit);g.persist?.();}
    else g.message?.('There is no room to step out.');
    return true;
  }
  if(seat.id!=='driver'){
    Object.assign(p,{x:ridden.x,y:ridden.y,moving:false,swimming:false,bowAiming:false});
    return true;
  }
  if(p.ui||p.hp<=0){ridden.speed=0;return true;}
  const oldX=p.x,oldY=p.y,motion=vehicleMotion(g,p,input,dt);
  if(ridden.voidSkiff){flySkiff(g,ridden,p,motion);syncHouseVehicle(g,p);p.swimming=false;p.moving=false;return true;}
  g.moveActor(p,motion.dx,motion.dy);
  syncHouseVehicle(g,p);
  for(const {seat,player} of riders(g,ridden))if(seat.id!=='driver'){
    Object.assign(player,{x:ridden.x,y:ridden.y,faceX:p.faceX,faceY:p.faceY,moving:false,swimming:false});
  }
  const requested=Math.hypot(motion.dx,motion.dy);
  hitVehicleTree(g,p,oldX,oldY,dt,requested);
  resolveVehicleImpact(g,p,oldX,oldY,dt,requested);
  ridden.damage=0;
  p.swimming=false;p.moving=false;p.bowAiming=false;
  return true;
}

