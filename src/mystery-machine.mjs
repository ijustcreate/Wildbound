import {groundVehicleSurface} from './vehicle-water.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';
import {MYSTERY_MACHINE_KEY} from './mystery-machine-items.mjs';
import {mapleVehicleScene,mapleOutdoor,portableSpawnPoints,mapleVehicleFree} from './portable-vehicle-ground.mjs';

const turns=[0,-.7,.7,-Math.PI/2,Math.PI/2,Math.PI];
const width=65,height=102,entryRange=77;
export const isMysteryMachine=vehicle=>vehicle?.carryItem===MYSTERY_MACHINE_KEY;

export function mysteryMachineFootprintWet(g,x,y,heading,w,h){
  const sine=Math.sin(heading),cosine=Math.cos(heading);
  for(const along of [-h*.43,0,h*.43]){
    for(const across of [-w*.38,0,w*.38]){
      if(groundVehicleSurface(g,x+across*cosine-along*sine,y+across*sine+along*cosine)==='water')return true;
    }
  }
  return false;
}

function freeGround(g,point,heading){
  if(mysteryMachineFootprintWet(g,point.x,point.y,heading,width,height))return false;
  return [-height*.26,0,height*.26].every(offset=>
    !g.blocked(point.x-Math.sin(heading)*offset,point.y+Math.cos(heading)*offset,width*.43,false,true,false,0));
}

export function useMysteryMachineKey(g,p,index,scene,available){
  if(p.inventory[index]?.type!==MYSTERY_MACHINE_KEY)return false;
  const notice=message=>{if(p.ui)p.ui.notice=message;else g.message?.(message);};
  const cars=g.relicHovercars??=[];
  if(p.vehicleId?.startsWith?.('mystery-machine-')&&!cars.some(car=>car.id===p.vehicleId)){
    p.vehicleId=null;p.vehicleSeat=null;
  }
  if(!available||p.swimming||p.vehicleId||p.nothingDesktop||p.trainDeck||(g.trainTest&&scene!=='wilds:surface'&&scene!=='maple:surface')||!mapleOutdoor(g,p.x,p.y)){
    notice('Find open ground outdoors to call the Mystery Machine.');return true;
  }
  const owner=p.profileId||p.id;
  const van=cars.find(car=>isMysteryMachine(car)&&car.summonedBy===owner);
  if(van&&expeditionPlayers(g).some(rider=>rider.vehicleId===van.id)){
    notice('The Mystery Machine is in use. Park and let everyone out first.');return true;
  }
  if(van?.scene===scene&&Math.hypot(van.x-p.x,van.y-p.y)<entryRange){
    g.relicHovercars=cars.filter(car=>car!==van);
    g.onSound?.('doorClose',van);
    notice('Mystery Machine parked away. Use the key to call it back.');
    return true;
  }
  const heading=Math.atan2(p.faceX||0,-(p.faceY??1));
  const point=portableSpawnPoints(g,p,heading,mapleVehicleScene(g)?[70,95,120]:[70],turns).find(point=>freeGround(g,point,heading)&&mapleVehicleFree(g,p,point,heading,width,height)&&!cars.some(car=>car!==van&&car.scene===scene&&
    Math.hypot(car.x-point.x,car.y-point.y)<(car.h+height)*.48));
  if(!point){notice('The van needs a clear, dry patch of ground.');return true;}
  const parked={...point,scene,heading,w:width,h:height,carryItem:MYSTERY_MACHINE_KEY,summonedBy:owner,
    speed:0,maxSpeed:228,acceleration:140,reverseSpeed:78,coastDrag:2.25,engineOn:false,occupiedBy:null,seats:{},
    occupants:{},effects:null,sink:0,submerging:false,occupiable:true,waterEntry:null,ridersEjected:false,waterProbe:0,waterEffectTime:0,wheelAngle:0,wheelRotation:0,braking:false};
  if(van)Object.assign(van,parked);
  else cars.push({...parked,id:'mystery-machine-'+g.nextId++});
  p.ui=null;p.consumeInput=true;
  g.onSound?.('doorOpen',point);
  g.message?.('The Mystery Machine is ready. Accelerate with W or the bottom face button.');
  g.persist?.();
  return true;
}
