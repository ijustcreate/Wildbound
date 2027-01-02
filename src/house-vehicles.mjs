import {applyTimedStatus} from './timed-status.mjs';
import {tickCarTireTracks} from './car-tire-tracks.mjs';
import {damageDebug,traceCircle,traceContact} from './damage-range-debug.mjs';
import {rvEntry,useRv,enterCabin} from './rv-cabin.mjs';
import {pickup,hasDeck,onRvRoof,ladderEntry,beginRvClimb,rearEntry,deckHeight,carryDeck} from './car-surface.mjs';
import {carProject} from './car-projection.mjs';
const previousPose=new WeakMap();
const pushScenery=new WeakMap();
const contactFrames=new WeakMap(),ramPressure=new WeakMap(),motionFrames=new WeakMap(),bodyImpactTimes=new WeakMap();
const RAM_INTERVAL=.12;
import {onCourt} from './maple-court.mjs';
import {crossTimeSpeed,sameCarEra,mapleWestActive} from './car-time.mjs';
import {tickTimeBarrierVisual,TIME_CROSSING_SPEED} from './car-time-speed.mjs';
import {driveSpeed,handlingFor,steerCar,roadVehicle,recordRoadGroundSpeed} from './car-handling.mjs';
import {mailboxLoot,openWorldChest} from './world-chest.mjs';
import {tickVehicleIceLoad} from './vehicle-ice-load.mjs';
import {releaseMysteryMachineScooby} from './scooby-pet.mjs';
import {isMysteryMachine} from './mystery-machine.mjs';
import {groundVehicleSurface,vehicleWaterTarget,startVehicleSplash,tickVehicleWaterParticles} from './vehicle-water.mjs';
import {waterAt,isShallow,propBase} from './environment.mjs';
import {setTreeFallDirection} from './tree-fall.mjs';
import {damageStructureVehicle,damageStructureVehicleContact,vehicleRamDamage,vehicleRamTarget,VEHICLE_PUSH_DAMAGE} from './structure-destruction.mjs';
import {nearbyScenery} from './performance.mjs';
import {footprintHit} from './world.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {stationaryCreature} from './stationary-creatures.mjs';
import {mysteryMachineFootprintWet} from './mystery-machine.mjs';
import {setHouseDoorOpen} from './house-door-motion.mjs';
import {vehicleBodyBlocked} from './vehicle-collision.mjs';
import {vehicleGroundIntrusion} from './vehicle-ground-footprint.mjs';

export const VEHICLE_SEATS=Object.freeze([
 {id:'driver',label:'Driver',side:'left',x:-22,y:-34},
 {id:'front',label:'Front passenger',side:'right',x:22,y:-34},
 {id:'rear-left',label:'Rear left',side:'left',x:-22,y:30},
 {id:'rear-right',label:'Rear right',side:'right',x:22,y:30},
]);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const seatPoint=(v,seat)=>{const s=VEHICLE_SEATS.find(q=>q.id===seat)||VEHICLE_SEATS[0],a=v.heading||0,c=Math.cos(a),d=Math.sin(a);return {x:v.x+c*s.x-d*s.y,y:v.y+d*s.x+c*s.y};};
const occupiedSeats=v=>v.seats||(v.seats={});
const hoodPoint=v=>({x:v.x+Math.sin(v.heading||0)*(v.h||128)*.62,y:v.y-Math.cos(v.heading||0)*(v.h||128)*.62});
export function houseChestFor(g,p){return (g.house?.furniture||[]).find(f=>(f.kind==='chest'||f.kind==='mailbox')&&!f.destroyed&&!f.broken&&distance(p,{x:f.x+f.w/2,y:f.y+f.h/2})<62)||null;}
export function openHouseChest(g,p){const chest=houseChestFor(g,p);if(!chest)return false;
 if(chest.kind==='mailbox')mailboxLoot(chest);
 // Old opened chests already dropped their authored loot; do not duplicate it.
 if(!chest.containerOpened){if(chest.opened)chest.loot=[];chest.containerOpened=true;}
 chest.loot??=[];chest.opened=true;
 openWorldChest(g,p,{kind:'house',index:g.house.furniture.indexOf(chest)},chest.kind==='mailbox'?'Mailbox':'House chest');
 g.onSound?.('loot',chest);g.persist?.();return true;}
export function vehicleForPoint(g,p){return (g.house?.vehicles||[]).find(v=>sameCarEra(g,p,v)&&(distance(p,v)<Math.max(72,(v.w||80)*.8)||distance(p,hoodPoint(v))<70))||null;}
// Door selection is shared by entry and its visible prompt. A point at the
// car centre retains legacy entry for restored saves and scripted spawns.
export function vehicleDoorPoint(v,seat){return carProject(v,(seat.side==='left'?-1:1)*(v.w||96)*.54,v.kind==='rv'?-51:seat.y*(v.h||144)/144);}
export function houseVehicleEntry(g,p){
 if(p.rvClimb)return null;
 const roof=g.house?.vehicles?.find(v=>sameCarEra(g,p,v)&&onRvRoof(v,p));
 if(roof)return ladderEntry(roof,p)||null;
 if(p.rvCabin){
  const v=g.house.vehicles.find(v=>v.id===p.rvCabin&&sameCarEra(g,p,v));
  return v?rvEntry(g,v,p):null;
 }
 const candidates=[];
 for(const v of g.house?.vehicles||[]){if(!sameCarEra(g,p,v)||v.occupiable===false||v.submerging||v.sink>0)continue;
  if(v.iceCream){
   if(v.seats.driver==null&&v.stop){
    for(const side of [-1,1]){
     const point=carProject(v,side*54,-53),d=distance(p,point);
     if(d<49)candidates.push({vehicle:v,seat:VEHICLE_SEATS[0],point,distance:d});
    }
   }
   continue;
  }
  const ladder=ladderEntry(v,p);
  if(ladder){candidates.push(ladder);continue;}
  if(v.kind==='rv'){
   const door=rvEntry(g,v,p);if(door)candidates.push(door);
   continue;
  }
  const rear=rearEntry(v,p);
  if(rear){candidates.push(rear);continue;}
  const seats=hasDeck(v)||v.kind==='time-machine'?VEHICLE_SEATS.slice(0,2):VEHICLE_SEATS;
  for(const seat of seats){if((v.seats||{})[seat.id]||(seat.id==='driver'&&v.occupiedBy!=null))continue;
   const point=vehicleDoorPoint(v,seat),d=distance(p,point);if(d<54)candidates.push({vehicle:v,seat,point,distance:d});
  }
  if(distance(p,v)<24||distance(p,hoodPoint(v))<36){const seat=seats.find(s=>!(v.seats||{})[s.id]&&!(s.id==='driver'&&v.occupiedBy!=null));if(seat)candidates.push({vehicle:v,seat,point:vehicleDoorPoint(v,seat),distance:-1});}
 }
 return candidates.sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function interactHouseVehicle(g,p){return enterOrExitHouseVehicle(g,p);}
export function tryInstallVehiclePart(g,p,index){const item=p.inventory?.[index],v=vehicleForPoint(g,p);if(item?.type!=='car_engine_part'||!v||!v.hoodOpen||v.enginePartInstalled)return false;item.qty--;if(item.qty<=0)p.inventory[index]=null;v.enginePartInstalled=true;g.message('Optional engine spare fitted. The car is ready to drive.');g.onSound?.('repairDone',v);g.persist?.();return true;}
export function houseVehicleForPlayer(g,p){
 const skiff=g.trainTest?.voidSkiff;
 if(skiff&&p.vehicleId===skiff.id&&Object.values(skiff.seats).includes(p.id))return skiff;
 return (g.house?.vehicles||[]).find(v=>sameCarEra(g,p,v)&&(Object.values(v.seats||{}).includes(p.id)||v.occupiedBy===p.id))||
  (!mapleWestActive(g,p)&&p.vehicleId&&(g.relicHovercars||[]).find(v=>v.id===p.vehicleId&&(v.occupiedBy===p.id||Object.values(v.seats||{}).includes(p.id))))||null;
}
export function vehicleDriver(g,v){const id=occupiedSeats(v).driver||v.occupiedBy;return (g.players||[]).find(p=>p.id===id)||null;}
export function vehicleSeatForPlayer(v,p){return Object.entries(v.seats||{}).find(([,id])=>id===p.id)?.[0]||null;}
export function vehiclePassengers(g,v){return Object.entries(v.seats||{}).filter(([seat])=>seat!=='driver').map(([,id])=>g.players.find(p=>p.id===id)).filter(Boolean);}
export function enterOrExitHouseVehicle(g,p){
 const current=houseVehicleForPlayer(g,p);
 if(current?.submerging){g.message('The car is going under…');return true;}
 if(current){
  if(Math.abs(current.speed||0)>18){g.message('Stop the car before getting out.');return true;}
  const seat=VEHICLE_SEATS.find(s=>s.id===vehicleSeatForPlayer(current,p))||VEHICLE_SEATS[0],a=current.heading||0;
  const preferred=seat.side==='left'?-1:1;
  // The driver exits the coach through the front-side cab, not the living area.
  // Passenger disembarking retains its existing explicit interior route.
  const rvDriver=current.kind==='rv'&&seat.id==='driver';
  const cabExit=rvDriver?[preferred,-preferred].flatMap(side=>[20,30,40].map(extra=>carProject({...current,sprung:false},side*((current.w||96)*.5+extra),-51))).find(q=>vehicleGroundIntrusion(current,q.x,q.y,10)<=1e-6&&!g.blocked(q.x,q.y,10,false,false,false,0)):null;
  const exit=rvDriver?cabExit:current.kind==='rv'?current:[preferred,-preferred].map(side=>[20,30,40].map(extra=>carProject(current,side*((current.w||96)*.5+extra),seat.y*(current.h||144)/144)).find(q=>vehicleGroundIntrusion(current,q.x,q.y,10)<=1e-6)).find(q=>q&&!g.blocked(q.x,q.y,10,false,false,false,0));
  if(!exit){g.message('There is no room to get out here.');return true;}
  delete occupiedSeats(current)[seat.id];current.occupants={...current.seats};
  Object.assign(p,{vehicleId:null,vehicleSeat:null,x:exit.x,y:exit.y,moving:false,interactTime:0,interactUsed:true});
  if(seat.id==='driver'){current.speed=0;current.throttle=0;current.moving=false;if(!current.hover&&!current.voidSkiff){current.engineOn=false;current.engineStart=0;current.braking=false;}}
  current.occupiedBy=occupiedSeats(current).driver||null;
  if(rvDriver){
   // Restore ordinary ground movement even for an older restored cab occupant.
   delete p.rvCabin;delete p.rvRest;delete p.rvClimb;delete p.rvLoftClimb;
   Object.assign(p,{groundHeight:0,jumpHeight:0,jumpVelocity:0,jumpHeld:false,walking:false});
  }
  if(current.kind==='rv'&&!rvDriver)enterCabin(current,p,true);else g.message('You got out of the car.');return true;
 }
 const entry=houseVehicleEntry(g,p);if(!entry)return false;
 const vehicle=entry.vehicle,seats=occupiedSeats(vehicle);
 if(entry.cab&&vehicle.kind==='rv'&&Math.abs(vehicle.speed||0)>1){g.message?.('Stop the RV first.');return true;}
 if(entry.rv)return useRv(g,p,entry);
 if(entry.ladder)return beginRvClimb(g,p,entry);
 if(entry.rear){
  const v=vehicle;
  if(entry.riding&&Math.abs(v.speed||0)>18)return true;
  const point=carProject(v,0,v.h*(entry.riding ? .5 : .32)+(entry.riding?24:0));
  if(entry.riding&&g.blocked(point.x,point.y,9,false,false,false,0))return true;
  Object.assign(p,point,{groundHeight:entry.riding?0:deckHeight(v),jumpHeight:0,jumpVelocity:0,moving:false});
  return true;
 }
 // The first explorer can take the wheel from either sidewalk.
 const seat=vehicle.courtCar&&vehicle.kind!=='rv'&&seats.driver==null&&vehicle.occupiedBy==null?'driver':entry.seat.id;
 if(vehicle.iceCream)g.trainTest.finalGame.playerTruck=vehicle;
 if(entry.cab){delete p.rvCabin;delete p.rvLoftClimb;delete p.rvRest;}
 seats[seat]=p.id;p.vehicleId=vehicle.id;p.vehicleSeat=seat;p.x=vehicle.x;p.y=vehicle.y;p.moving=false;vehicle.occupiedBy=seats.driver||null;if(seat==='driver'){vehicle.hoodOpen=false;vehicle.engineOn=true;vehicle.engineWarning=false;vehicle.keyWarning=false;vehicle.engineStart=.35;g.onSound?.('engineStart',vehicle);}p.groundHeight=0;p.jumpHeight=0;p.jumpVelocity=0;p.jumpHeld=false;p.dashTime=0;p.dashRecovery=0;p.charge=0;p.bowAiming=false;p.swimming=false;delete p.queuedAttack;g.message(seat==='driver'?'You are driving. Stick left/right: steer. Bottom face: gas. Left face: reverse gas. Opposite pedal brakes before changing direction. Keyboard: W/S gas and brake/reverse; A/D steer.':'Passenger seat occupied. Aim and fire through the window.');return true;
}
export function toggleGarageDoor(g,p){if(mapleWestActive(g,p))return false;const b=(g.house?.furniture||[]).find(f=>f.kind==='garage_button'&&distance(p,{x:f.x+f.w/2,y:f.y+f.h/2})<58);if(!b)return false;const d=(g.house?.doors||[]).find(d=>d.kind==='garage'&&!d.destroyed);if(!d)return false;setHouseDoorOpen(d,!d.open,g.time||0);g.message(d.open?'Garage door opened.':'Garage door closed.');g.onSound?.(d.open?'doorOpen':'doorClose',p);return true;}
export function vehicleMotion(g,p,input,dt,deferTravel=false){
 const v=houseVehicleForPlayer(g,p);if(!v||vehicleDriver(g,v)!==p)return {dx:0,dy:0};
 v.bodyContact=false;contactFrames.delete(v);motionFrames.delete(v);
 if(v.submerging){v.speed=0;v.engineOn=false;return {dx:0,dy:0};}
 const pad=p.device?.startsWith('pad:'),keyboard=clamp(-(input.y||0),-1,1);
 const gas=pad?clamp(input.vehicleGas||0,0,1):Math.max(0,keyboard);
 const brake=pad?clamp(input.vehicleBrake||0,0,1):Math.max(0,-keyboard);
 const reversing=pad?brake>gas:keyboard<0;
 const steer=clamp(input.x||0,-1,1),water=groundVehicleSurface(g,v.x,v.y),deep=water==='water',shallow=isShallow(water);
 v.speed??=0;v.heading??=0;v.wheelAngle??=0;
 const wantsPower=pad?gas>0||brake>0:keyboard!==0;
 if(wantsPower&&!v.engineOn){
  v.engineOn=true;v.engineWarning=false;v.keyWarning=false;v.engineStart=.35;g.onSound?.('engineStart',v);g.message('The engine starts.');
 }
 // Each face position accelerates its direction; opposing power brakes first.
 const both=pad&&gas>0&&brake>0;
 const power=pad?Math.abs(gas-brake):reversing?brake:gas,targetSign=reversing?-1:1;
 const opposing=power>0&&v.speed*targetSign<0;
 v.braking=both||opposing||(!pad&&reversing&&v.speed>0);v.throttle=power>0&&!v.braking?power:0;
 const oldSpeed=v.speed;
 const wheelBase=v.wheelBase||((v.h||144)*.58),oldHeading=v.heading;
 const profile=v.voidSkiff?null:handlingFor(v);
 if(profile){
  const braking=both?Math.max(gas,brake):opposing?power:0;
  v.speed=driveSpeed(v,profile,targetSign,v.engineOn?power:0,braking,dt,wheelBase);
 }else if(both||opposing){
  const strength=both?Math.max(gas,brake):power;
  v.speed=Math.sign(v.speed)*Math.max(0,Math.abs(v.speed)-(v.brakePower||270)*strength*dt);
 }else if(power>0&&v.engineOn){
  const forward=v.acceleration||150;
  const acceleration=reversing?(v.reverseAcceleration||95):forward;
  v.speed=clamp(v.speed+targetSign*acceleration*power*dt,-(v.reverseSpeed||105),v.maxSpeed||280);
 }else v.speed*=Math.exp(-(v.coastDrag||1.8)*dt);
 // Keep sub-tenth-unit propulsion at high refresh rates: light RV throttle can start below .1.
 if(Math.abs(v.speed)<.1&&(v.braking||power<=0||!v.engineOn))v.speed=0;
 if(!v.hover&&(shallow||deep))v.speed*=Math.exp(-(deep?3.5:1.8)*dt);
 if(!deferTravel&&!roadVehicle(v))crossTimeSpeed(g,p,v,oldSpeed);
 v.reverse=v.speed<-.1;
 if(profile)v.wheelAngle=steerCar(v,profile,wheelBase,steer,dt);
 else{
  const maxSteer=(v.maxSteer??.58)/(1+Math.abs(v.speed)/240);
  v.wheelAngle+=(steer*maxSteer-v.wheelAngle)*(1-Math.exp(-dt*(v.steeringResponse||8)));
 }
 // Front-wheel traction drives a bicycle model. Move the rear axle, then
 // reconstruct the body center: the rear follows the steered front wheels.
 if(hasDeck(v)){
  previousPose.set(v,{x:v.x,y:v.y,heading:v.heading,w:v.w,h:v.h,kind:v.kind});
  const roll=clamp(v.wheelAngle*v.speed*v.speed/5300,-2.6,2.6);
  const pitch=clamp((oldSpeed-v.speed)/Math.max(.001,dt)*.009,-2.5,2.5);
  for(const [key,target] of [['roll',pickup(v)?roll:roll*.52],['pitch',pickup(v)?pitch:pitch*.52]]){
   const rate=key+'Rate';
   let left=Math.min(.1,dt);
   while(left>0){
    const step=Math.min(left,1/90);
    v[rate]=((v[rate]||0)+(target-(v[key]||0))*145*step)*Math.exp(-9*step);
    v[key]=(v[key]||0)+v[rate]*step;left-=step;
   }
  }
 }
 const travel=(oldSpeed+v.speed)*.5*Math.cos(v.wheelAngle)*dt;
 const wheelBefore=v.wheelRotation||0;v.wheelRotation=wheelBefore+travel/(pickup(v)?14:10);
 const turn=travel/wheelBase*Math.tan(v.wheelAngle),mid=oldHeading+turn*.5;
 v.heading=oldHeading+turn;v.steer=steer;v.moving=Math.abs(v.speed)>5;v.wet=shallow;
 if(!v.voidSkiff&&Math.abs(v.speed)>125&&Math.abs(steer)>.72&&(v.skidSoundCooldown||0)<=0){g.onSound?.('vehicleSkid',v);v.skidSoundCooldown=.62;}
 v.skidSoundCooldown=Math.max(0,(v.skidSoundCooldown||0)-dt);
 const motion={dx:Math.sin(mid)*travel+(Math.sin(v.heading)-Math.sin(oldHeading))*wheelBase*.5,
  dy:-Math.cos(mid)*travel-(Math.cos(v.heading)-Math.cos(oldHeading))*wheelBase*.5};
 if(roadVehicle(v))motionFrames.set(v,{oldSpeed,intendedSpeed:v.speed,oldHeading,oldWheel:wheelBefore,turn,deferTravel});return motion;
}
export function vehicleColliderBlocked(g,p,x,y){
 const v=houseVehicleForPlayer(g,p);if(!v)return false;
 if(vehicleBodyBlocked(g,v,p,x,y)){v.bodyContact=true;return true;}
 const a=v.heading||0,r=(v.w||96)*.42,axle=(v.h||144)*.24;
 if(v.groundOnly&&mysteryMachineFootprintWet(g,x,y,a,v.w,v.h))return true;
 // Record only probes rejected by the authoritative collision predicate. Each
 // axle contributes at most its latest failed substep; successful motion has no trace.
 for(let i=0;i<3;i++){
  const offset=(i-1)*axle,px=x-Math.sin(a)*offset,py=y+Math.cos(a)*offset;
  if(!g.blocked(px,py,r,false,true,false,0,0,false,p))continue;
  let contacts=contactFrames.get(v);
  if(!contacts){contacts=[];contactFrames.set(v,contacts);}
  contacts[i]={x:px,y:py,r};
  return true;
 }
 return false;
}
// Keep momentum only when the same authoritative rejected probes now clear.
function clearedRamContact(g,p,contacts){
 return !!contacts?.some(Boolean)&&contacts.every(q=>!q||!g.blocked(q.x,q.y,q.r,false,true,false,0,0,false,p));
}
export function hitVehicleTree(g,p,oldX,oldY,dt=0,requested=0){
 if(onCourt(g.trainTest))return false; // The court tests its own visible trunks in courtBlocked.
 const v=houseVehicleForPlayer(g,p),speed=Math.abs(v?.speed||0);if(!v)return false;
 const contacts=contactFrames.get(v),pushing=dt>0&&v.throttle&&requested>0&&contacts?.length;
 if(!pushing)pushScenery.delete(v);
 if(v.bodyContact||dt>0&&!contacts?.length||(speed<14&&!pushing)||v.effects?.hitCooldown>0)return false;
 const a=v.heading||0,c=Math.cos(a),s=Math.sin(a),collides=t=>{
  if(!vehicleRamTarget(t)||t.beachCliff)return false;
  if(dt>0)return contacts.some(q=>q&&footprintHit(t,g.trainTest?.spriteLibrary?.[t.kind]||g.spriteLibrary?.[t.kind],q.x,q.y,q.r,p,0));
  const b=propBase(t),dx=b.x-v.x,dy=b.y-v.y,r=Math.max(8,(t.size||64)*.1);
  return Math.abs(c*dx+s*dy)<(v.w||96)*.5+r+6&&Math.abs(-s*dx+c*dy)<(v.h||144)*.5+r+6;
 };
 // Native Wilds props can collide before they enter the current render list.
 // Consult already-loaded collision buckets as well, without streaming new regions.
 const candidates=nearbyScenery(g.scenery||[],v.x,v.y,Math.max(v.h||144,v.w||96));
 if(dt>0&&g.trainTest?.nativeCollision)for(const q of contacts)if(q){
  for(let cy=Math.floor((q.y-100)/256);cy<=Math.floor((q.y+100)/256);cy++)
   for(let cx=Math.floor((q.x-160)/256);cx<=Math.floor((q.x+160)/256);cx++)
    for(const prop of g.trainTest.nativeCollision.get(cx+':'+cy)||[])if(!candidates.includes(prop))candidates.push(prop);
 }
 const tree=candidates.find(t=>!t.falling&&!t.fallen&&!t.depleted&&['tree','snow_tree','palm','leafless_tree','grave_forest_tree'].includes(t.kind)&&collides(t));
 const rock=tree?null:candidates.find(t=>['rock','ice_rock','ice_spire'].includes(t.kind)&&!t.depleted&&collides(t));if(!tree&&!rock){pushScenery.delete(v);return false;}
 const sign=Math.sign(v.speed)||1,dx=p.x-oldX||s*sign,dy=p.y-oldY||-c*sign;
 if(pushing&&speed<45){
  const target=tree||rock,prior=pushScenery.get(v),elapsed=(prior?.target===target?prior.elapsed:0)+dt*v.throttle;
  pushScenery.set(v,{target,elapsed});v.speed=sign*Math.min(speed,18);
  if(elapsed<RAM_INTERVAL)return true;
  pushScenery.set(v,{target,elapsed:0});
  // Use the existing harvest gauge so sustained pressure visibly chips the
  // obstacle before it gives way. Retain earlier weapon/vehicle damage.
  const max=tree?(tree.maxHarvest??=Math.max(1,Math.round((tree.size||64)*.85))):(rock.maxHarvest=36);
  target.harvest=(target.harvest||0)+max*elapsed*1.5;target.hitAt=g.time;
  if(damageDebug.player){for(const q of contacts)if(q)traceCircle(g,'player',q.x,q.y,q.r,'Vehicle scenery contact',p);traceContact(g,'player',propBase(target),'Vehicle scenery damaged');}
  if(target.harvest<max){g.onSound?.(tree?'harvest':'mine',target);return true;}
  pushScenery.delete(v);
  if(tree){tree.falling=.001;setTreeFallDirection(tree,dx,dy);tree.harvest=max;tree.logCount=Math.max(2,Math.round(tree.size/32));g.onSound?.('treeBreak',tree);}
  else {rock.chunks??=Math.max(2,Math.round((rock.size||48)/16));rock.maxChunks??=rock.chunks;rock.chunks--;rock.chipped=(rock.chipped||0)+1;rock.harvest=0;if(rock.chunks<=0)rock.depleted=true;g.dropLoot?.(rock.x,rock.y+12,['ice_rock','ice_spire'].includes(rock.kind)?'raw_ice':'stone',1,'Smashed by car',true);g.onSound?.('rockBreak',rock);g.persist?.();}
  return true;
 }
 if(damageDebug.player){if(contacts)for(const q of contacts)if(q)traceCircle(g,'player',q.x,q.y,q.r,'Vehicle scenery contact',p);if(rock||tree&&speed>=14)traceContact(g,'player',propBase(tree||rock),'Vehicle scenery damaged');}
 if(tree){const max=tree.maxHarvest??=Math.max(1,Math.round((tree.size||64)*.85));
  tree.harvest=Math.min(max,(tree.harvest||0)+vehicleRamDamage(speed)*.65);tree.hitAt=g.time;
  if(tree.harvest>=max||speed>110){tree.falling=.001;setTreeFallDirection(tree,dx,dy);tree.harvest=max;tree.logCount=Math.max(2,Math.round((tree.size||64)/32));g.onSound?.('treeBreak',tree);}
  else g.onSound?.('harvest',tree);
 }
 if(rock){rock.chunks??=Math.max(2,Math.round((rock.size||48)/16));const pieces=Math.min(rock.chunks,Math.max(1,Math.floor(speed/55)));rock.chunks-=pieces;rock.chipped=(rock.chipped||0)+pieces;rock.harvest=0;rock.hitAt=g.time;if(rock.chunks<=0)rock.depleted=true;g.dropLoot?.(rock.x,rock.y+12,['ice_rock','ice_spire'].includes(rock.kind)?'raw_ice':'stone',pieces,'Smashed by car',true);g.onSound?.('rockBreak',rock);g.persist?.();}
 const clear=dt>0&&clearedRamContact(g,p,contacts);
 v.effects??={tracks:[],splashes:[],hitCooldown:0};v.effects.hitCooldown=.45;v.damage=(v.damage||0)+speed*.025;
 // A breakable trunk/rock can give way, while a surviving obstacle still slows us.
 v.speed*=clear?.86:dt>0?.55:roadVehicle(v)?0:-.12;g.onSound?.('carHit',v);return true;
}
export function syncHouseVehicle(g,p){const v=houseVehicleForPlayer(g,p);if(!v)return;v.x=p.x;v.y=p.y;if(previousPose.has(v)){carryDeck(g,v,previousPose.get(v));previousPose.delete(v);}v.moving=Math.abs(v.speed||0)>5;p.faceX=Math.sin(v.heading||0);p.faceY=-Math.cos(v.heading||0);v.occupants={...occupiedSeats(v)};}
export function tickVehicleEffects(g,v,dt){
 if(v.kind==='time-machine')tickTimeBarrierVisual(v,dt);
 if(hasDeck(v)&&v.seats?.driver==null){
  for(const key of ['pitch','roll']){
   v[key]=(v[key]||0)*Math.exp(-10*dt);
   if(Math.abs(v[key])<.01)v[key]=0;
   v[key+'Rate']=0;
  }
 }
 if(v.kind==='rv'){
  const smoke=v.exhaust??=[];
  for(const puff of smoke){
   puff.age+=dt;puff.x+=dt*(8+puff.dx);puff.y+=dt*(puff.dy-24);
  }
  while(smoke[0]?.age>1.35)smoke.shift();
  v.exhaustWait=(v.exhaustWait||0)-dt;
  if(v.engineOn&&!v.submerging&&v.exhaustWait<=0){
   const power=v.throttle||0,a=v.heading||0;
   smoke.push({...carProject(v,32,108,10),age:0,dx:-Math.sin(a)*18,dy:Math.cos(a)*12});
   v.exhaustWait=.29-.18*power;
  }
 }
 const iceLoad=tickVehicleIceLoad(g,v,dt);
 if(iceLoad==='water'&&!v.submerging){
  v.waterEntry={fromX:v.x,fromY:v.y,fromHeading:v.heading||0,x:v.x,y:v.y,heading:v.heading||0,progress:0,ice:true};
  v.submerging=true;v.occupiable=false;v.engineOn=false;v.moving=false;v.speed=0;
  g.message?.('The ice broke beneath the vehicle!');
 }
 v.waterProbe=Math.max(0,(v.waterProbe||0)-dt);
 if(v.waterProbe===0&&v.occupiable!==false&&(v.submerging||groundVehicleSurface(g,v.x,v.y)==='water')){
  const target=vehicleWaterTarget(g,v);v.waterProbe=.3;if(target){v.waterEntry={fromX:v.x,fromY:v.y,fromHeading:v.heading||0,...target,progress:0};v.submerging=true;v.occupiable=false;v.engineOn=false;v.moving=false;}
  if(v.submerging)g.message?.('The car is sinking…');
 }
 let sinkingDt=dt;
 if(v.waterEntry&&v.waterEntry.progress<1){const e=v.waterEntry,remaining=(1-e.progress)*.55;e.progress=Math.min(1,e.progress+dt/.55);const t=e.progress*e.progress*(3-2*e.progress);v.x=e.fromX+(e.x-e.fromX)*t;v.y=e.fromY+(e.y-e.fromY)*t;const turn=Math.atan2(Math.sin(e.heading-e.fromHeading),Math.cos(e.heading-e.fromHeading));v.heading=e.fromHeading+turn*t;for(const id of Object.values(v.seats||{})){const rider=g.players?.find(p=>p.id===id);if(rider){rider.x=v.x;rider.y=v.y;}}sinkingDt=Math.max(0,dt-remaining);if(e.progress===1){startVehicleSplash(v);g.onSound?.('splash',v);}}
 if(v.submerging){v.sink=Math.min(1,(v.sink||0)+sinkingDt/3);v.speed=0;
  if(v.sink>=1&&!v.ridersEjected){
  const riders=Object.entries(v.seats||{});if(v.occupiedBy!=null&&!riders.some(([,id])=>id===v.occupiedBy))riders.push(['driver',v.occupiedBy]);
  for(const [seat,id]of riders){const p=g.players?.find(p=>p.id===id);if(!p)continue;let exit=seatPoint(v,seat);if(v.waterEntry?.ice&&waterAt(g,exit.x,exit.y)!=='water'&&waterAt(g,v.x,v.y)==='water')exit={x:v.x,y:v.y};Object.assign(p,{vehicleId:null,vehicleSeat:null,x:exit.x,y:exit.y,moving:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,diving:false,diveDepth:0,underWildIce:false});p.swimming=waterAt(g,p.x,p.y)==='water';if(isMysteryMachine(v))releaseMysteryMachineScooby(g,p);}
  v.seats={};v.occupants={};v.occupiedBy=null;g.message?.('The car has gone under. Swim to safety!');v.ridersEjected=true;
  }
 }
 v.effects??={tracks:[],splashes:[],hitCooldown:0};v.effects.hitCooldown=Math.max(0,v.effects.hitCooldown-dt);v.effects.structureCooldown=Math.max(0,(v.effects.structureCooldown||0)-dt);v.engineStart=Math.max(0,(v.engineStart||0)-dt);if(!v.submerging)v.sink=Math.max(0,(v.sink||0)-dt*.35);if(v.submerging&&v.sink<1){v.effects.sinkRipple=(v.effects.sinkRipple||0)-dt;if(v.effects.sinkRipple<=0){v.effects.sinkRipple=.3;v.effects.splashes.push({x:v.x,y:v.y,life:.6});}}tickCarTireTracks(g,v);if(v.effects.tracks?.length)v.effects.tracks=[];if(v.wet&&Math.abs(v.speed||0)>12){v.effects.splashTimer=(v.effects.splashTimer||0)-dt;if(v.effects.splashTimer<=0){v.effects.splashTimer=.12;v.effects.splashes.push({x:v.x,y:v.y,life:.6});}}tickVehicleWaterParticles(v,dt);for(const s of v.effects.splashes)s.life-=dt;v.effects.splashes=v.effects.splashes.filter(s=>s.life>0).slice(-60);}
export function vehicleBumper(v,sign=Math.sign(v.speed)||1){
 const fx=Math.sin(v.heading||0)*sign,fy=-Math.cos(v.heading||0)*sign;
 return {x:v.x+fx*(v.h||144)*.5,y:v.y+fy*(v.h||144)*.5,faceX:fx,faceY:fy};
}
function settleRoadMotion(g,p,v,oldX,oldY,dt,requested){
 const frame=motionFrames.get(v);if(!roadVehicle(v)||!frame||!(dt>0))return;
 motionFrames.delete(v);
 const moved=Math.hypot(p.x-oldX,p.y-oldY),fraction=requested>.00001?clamp(moved/requested,0,1):1;
 const contacts=contactFrames.get(v),clear=clearedRamContact(g,p,contacts),solid=v.bodyContact||((contacts?.length||fraction<.06)&&!clear);
 if(solid&&requested>.00001){
  const before=Math.abs(frame.intendedSpeed),retained=fraction<.06?0:Math.min(.92,fraction*(.65+.35*fraction));v.speed=Math.sign(v.speed||frame.intendedSpeed)*Math.min(Math.abs(v.speed||0),before*retained);
  if(Math.abs(v.speed)<.45)v.speed=0;
  // Do not integrate wheel rotation or steering from rejected displacement.
  // Correct deck/roof riders via the existing real pose transform.
  const previous={x:v.x,y:v.y,heading:v.heading,w:v.w,h:v.h,kind:v.kind};
  v.heading=frame.oldHeading+frame.turn*fraction;v.wheelRotation=frame.oldWheel+(v.wheelRotation-frame.oldWheel)*fraction;
  if(hasDeck(v)&&Math.abs(previous.heading-v.heading)>.00001)carryDeck(g,v,previous);
  p.faceX=Math.sin(v.heading);p.faceY=-Math.cos(v.heading);
  if(before-Math.abs(v.speed)>18&&before>25&&(g.time||0)-(bodyImpactTimes.get(v)??-Infinity)>.28){bodyImpactTimes.set(v,g.time||0);if(!(v.effects?.hitCooldown>0)&&!(v.effects?.structureCooldown>0))g.onSound?.('carHit',v);}
 }else if(fraction<.99&&requested>.00001){
  // A cleared obstruction may retain momentum but tires still follow the
  // distance actually traveled on that contact frame.
  v.wheelRotation=frame.oldWheel+(v.wheelRotation-frame.oldWheel)*fraction;
 }
 // The drive request includes the bicycle-model center shift and wheel
 // angle; movement can additionally be shortened by terrain or collisions.
 // Read the actual accepted world-space displacement, not engine momentum.
 const signedSpeed=moved>.00001?Math.sign(frame.intendedSpeed||frame.oldSpeed)*moved/dt:0;
 recordRoadGroundSpeed(v,signedSpeed,dt);v.reverse=v.speed<-.1;v.moving=Math.abs(v.speed)>5;
 // Generic interior/classic-world callers formerly crossed before movement
 // was accepted. Wilds retains its own post-contact crossing call.
 if(v.kind==='time-machine'&&!frame.deferTravel&&fraction>=.8&&requested>.00001)crossTimeSpeed(g,p,v,frame.oldSpeed);
}
export function resolveVehicleImpact(g,p,oldX,oldY,dt=0,requested=0){
 const v=houseVehicleForPlayer(g,p);if(!v)return;const speed=Math.abs(v.speed||0);
 if(v.bodyContact){if(roadVehicle(v)&&dt>0)settleRoadMotion(g,p,v,oldX,oldY,dt,requested);else v.speed=speed>70?-Math.sign(v.speed)*speed*.08:0;ramPressure.delete(v);v.bodyContact=false;return;}
 const contacts=contactFrames.get(v),touching=dt>0&&requested>0&&contacts?.length;
 const stopped=touching&&Math.hypot(p.x-oldX,p.y-oldY)<requested*.55;
 const bumper=vehicleBumper(v),fx=bumper.faceX,fy=bumper.faceY;
 // Real driving: repeat a bounded, time-scaled contact pulse while power is
 // applied, even if the last movement step was entirely rejected. No collision
 // bypass, no damage to a distant object, and no work off contact.
 if(touching){
  if(v.throttle&&speed<45){
   const pressure=(ramPressure.get(v)||0)+dt*v.throttle;
   let clear=false;
   if(pressure>=RAM_INTERVAL){
    ramPressure.set(v,0);
    if(damageStructureVehicleContact(g,contacts,bumper,VEHICLE_PUSH_DAMAGE*pressure,p))clear=clearedRamContact(g,p,contacts);
   }else ramPressure.set(v,pressure);
   if(stopped&&!clear)v.speed=Math.sign(v.speed||1)*Math.min(speed,18);
  }else{
   ramPressure.delete(v);
   if(speed>=14&&(v.effects?.structureCooldown||0)<=0&&damageStructureVehicleContact(g,contacts,bumper,vehicleRamDamage(speed),p)){
    const clear=clearedRamContact(g,p,contacts);
    v.effects??={tracks:[],splashes:[],hitCooldown:0};v.effects.structureCooldown=.12;
    v.damage=(v.damage||0)+speed*.018;v.speed*=clear?.88:speed>160?.72:.60;g.onSound?.('carHit',v);
   }
  }
 }else ramPressure.delete(v);
 if(roadVehicle(v)&&dt>0)settleRoadMotion(g,p,v,oldX,oldY,dt,requested);
 if(speed<14)return;
 v.effects??={tracks:[],splashes:[],hitCooldown:0};
 // Retain explicit legacy bumper impact callers (editor/tests); live motion
 // always supplies dt and uses the actual collision probes above.
 if(!dt&&(v.effects.structureCooldown||0)<=0&&damageStructureVehicle(g,bumper,speed,(v.w||96)*.47)){
  v.effects.structureCooldown=.18;v.damage=(v.damage||0)+speed*.018;
  v.speed*=speed>160?.68:.35;g.onSound?.('carHit',v);
 }
 if(v.effects.hitCooldown>0)return;
 if(damageDebug.player){traceCircle(g,'player',bumper.x,bumper.y,(v.w||96)*.5+18,'Vehicle bumper',p,'sample');traceCircle(g,'player',p.x,p.y,(v.w||96)*.5,'Vehicle body',p,'sample');}
 const enemy=(g.enemies||[]).find(e=>e.hp>0&&!e.room&&Math.hypot(e.x-bumper.x,e.y-bumper.y)<(v.w||96)*.5+18||e.hp>0&&!e.room&&Math.hypot(e.x-p.x,e.y-p.y)<(v.w||96)*.5);
 if(enemy){v.effects.hitCooldown=.35;const amount=5+speed*.12+speed*speed*.002;
  damageEnemy(enemy,amount,'physical',{g,p});if(!stationaryCreature(enemy)){enemy.x+=fx*Math.min(70,speed*.22);enemy.y+=fy*Math.min(70,speed*.22);}applyTimedStatus(enemy,'stun',.15+speed/900);g.effects?.push({x:enemy.x,y:enemy.y,text:'CAR HIT',color:'#ffd58a',life:.5});g.onSound?.('carHit',v);if(roadVehicle(v)&&dt>0)v.speed*=.90;
 }
}
