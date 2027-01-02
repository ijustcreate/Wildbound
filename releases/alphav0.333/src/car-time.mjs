import {drawPixelChatText} from './pixel-chat-font.mjs';
import {roadGaugeSpeed,roadVehicle} from './car-handling.mjs';
import {CAR_SPEED_PER_MPH as speedPerMph,DISPLAY_SPEED_PER_MPH,TIME_CROSSING_SPEED as threshold} from './car-time-speed.mjs';

// Arcade scale shared by the instrument and the crossing detector.
const flashes=new WeakMap();
const wheelFires=new WeakMap(),paths=new WeakMap(),fires=new WeakMap();
export const wheelFireAge=(v,time)=>time-(wheelFires.get(v)??-Infinity);
export const mapleActive=g=>!!g.trainTest?.finalGame?.neighborhood&&!g.trainTest.finalGame.opened&&!g.trainTest.design?.activeRoom;
export const mapleWestActive=(g,p)=>mapleActive(g)&&!!(p?.mapleWest??g.trainTest.finalGame.western);
export const sameCarEra=(g,p,v)=>!mapleActive(g)||(v.kind==='time-machine'?!!v.mapleWest===mapleWestActive(g,p):!mapleWestActive(g,p));

// A pane may show the same coordinates at a different date.
export function withMapleView(g,p,paint){
 if(!mapleActive(g)||!p)return paint();
 const state=g.trainTest.finalGame,players=g.players,cars=state.courtCars,house=g.house,vehicles=house?.vehicles;
 const western=state.western;
 try{
  state.western=!!p.mapleWest;
  g.players=players.filter(q=>!!q.mapleWest===state.western);
  if(cars)state.courtCars=cars.filter(v=>sameCarEra(g,p,v));
  if(vehicles)house.vehicles=vehicles.filter(v=>sameCarEra(g,p,v));
  return paint();
 }finally{
  state.western=western;g.players=players;
  if(cars)state.courtCars=cars;
  if(vehicles)house.vehicles=vehicles;
 }
}

export function burningTracks(g){
 const list=fires.get(g.trainTest?.finalGame);
 if(!list)return [];
 while(list.length&&g.time-list[0].start>3.6)list.shift();
 return list;
}

// Record actual rear axle positions, including turns. Never extend across a teleport.
export function sampleTires(g,v){
 if(v.kind!=='time-machine'||!mapleActive(g))return;
 let path=paths.get(v);
 if(!path){path=[];paths.set(v,path);}
 const last=path.at(-1),distance=last?Math.hypot(v.x-last.x,v.y-last.y):0;
 if(last&&distance<6)return;
 if(distance>48||last&&g.time-last.time>.4)path.length=0;
 const point={x:v.x,y:v.y,heading:v.heading||0,time:g.time};
 path.push(point);
 if(path.length>22)path.shift();
 const fire=burningTracks(g).find(f=>f.car===v&&f.arrival===!!v.mapleWest&&f.remaining>0);
 if(fire&&g.time-fire.start<.85&&distance<=48){
  fire.after.push(point);fire.remaining-=distance;
 }
}
export const carMph=v=>Math.floor(Math.abs(v.speed||0)/speedPerMph);
// All road HUDs use the same display calibration. The special time car
// now crosses precisely at displayed 88; ordinary mechanics stay unchanged.
// At low/mid forward speeds the previous scale overstated the perceived
 // world travel. Interpolate the requested calibration, keeping 50+ and
 // reverse linear; the special DeLorean's real 88 threshold is unchanged.
export function roadDisplayCalibration(v,signed){
 const mph=Math.abs(signed)/DISPLAY_SPEED_PER_MPH;
 if(!roadVehicle(v)||signed<0||v.kind==='time-machine'||mph>=50)return mph;
 if(mph<=25)return mph*.6;
 if(mph<=40)return 15+(mph-25);
 return 30+(mph-40)*2;
}
export const carDisplayMph=v=>Math.floor(roadDisplayCalibration(v,roadVehicle(v)?roadGaugeSpeed(v):Number(v.speed)||0)+1e-7);
export function roadSpeedometerState(v){const signed=roadVehicle(v)?roadGaugeSpeed(v):Number(v.speed)||0,speed=carDisplayMph(v),reverse=signed<-.45;return {speed,reverse,stopped:Math.abs(signed)<.45,braking:!!v.braking,gear:reverse?'R':Math.abs(signed)<.45&&!v.throttle?'N':'D'};}

import {togetherParty} from './party-travel.mjs';
export function crossTimeSpeed(g,p,v,previous){
 if(v.kind!=='time-machine'||previous>=threshold||v.speed<threshold)return;
 if(togetherParty(g)&&mapleActive(g)){g.message?.('Time travel is unavailable while playing on one shared screen.');return;}
 flashes.set(v,g.time);
 const t=g.trainTest,state=t?.finalGame;
 if(mapleActive(g)){
  const arrival=!(p.mapleWest??state.western);
  v.mapleWest=arrival;
  for(const rider of g.players)if(rider===p||Object.values(v.seats||{}).includes(rider.id))rider.mapleWest=arrival;
  state.western=g.players.every(q=>q.mapleWest);
  const list=burningTracks(g);
  for(const f of list)if(f.car===v)f.remaining=0;
  list.push({car:v,arrival,start:g.time,before:paths.get(v)?.slice()||[],after:[],remaining:155});
  fires.set(state,list.slice(-6));
 }else if(t?.design?.wildLands)wheelFires.set(v,g.time);
 if(p.device?.startsWith('pad:'))g.onTimeRumble?.(Number(p.device.slice(4)));
}

export function flashCar(c,v,g){
 const start=flashes.get(v);
 if(start===undefined)return;
 const age=g.time-start;
 if(age>=.46){flashes.delete(v);return;}
 c.save();c.translate(v.x,v.y-18);c.rotate(v.heading||0);
 c.globalAlpha*=Math.max(0,1-age/.46);
 c.globalCompositeOperation='lighter';
 const glow=c.createRadialGradient(0,0,16,0,0,133);
 glow.addColorStop(0,'#ffffff');glow.addColorStop(.45,'#65dcff');glow.addColorStop(1,'#398aff00');
 c.fillStyle=glow;c.fillRect(-134,-134,268,268);
 for(let i=0;i<12;i++){
  c.rotate(Math.PI/6);c.fillStyle='#ccfaff';
  c.fillRect(-2,54+age*90,4,14+(i%3)*10);
 }
 c.restore();
}

export function drawSpeedometer(c,g,w,h,owners,paneAnchor=null){
 const shown=new Set();
 for(const p of g.players){
  if(!p.vehicleId||p.ui||p.room||owners?.length&&!owners.includes(p.id)||shown.has(p.vehicleId))continue;
  const v=g.house?.vehicles?.find(car=>car.id===p.vehicleId);
  if(!v)continue;
  const gauge=roadSpeedometerState(v),speed=gauge.speed,text=String(speed),ordinary=!v.hover&&!v.voidSkiff;
  // The split renderer has a safe interior anchor for irregular diagonal panes.
  // Keep the entire compact readout within that safe area rather than a clipped pane corner.
  const x=paneAnchor?Math.max(10,Math.min(w-86,paneAnchor.x-38)):12;
  const y=paneAnchor?Math.max(10,Math.min(h-36,paneAnchor.y+12))-shown.size*29:h-36-shown.size*29;
  c.save();c.translate(x,y);
  c.fillStyle='#101c21dc';c.fillRect(0,0,76,24);
  const accent=v.kind==='time-machine'&&v.speed>=threshold?'#79efff':'#f3ca7e';
  c.fillStyle=ordinary&&gauge.braking?'#ee9570':accent;c.fillRect(0,0,2,24);
  if(g.players.length>1){c.fillStyle=p.color||accent;c.fillRect(4,4,3,16);}
  drawPixelChatText(c,'MPH',52,11,accent);if(ordinary){const gear=gauge.braking?'BRK':gauge.gear;c.fillStyle='#25363e';c.fillRect(52,3,20,7);drawPixelChatText(c,gear,53,4,gauge.reverse?'#ffb18c':gauge.braking?'#ffb18c':'#d7e5cc');}
  c.scale(2,2);drawPixelChatText(c,text,23-6*text.length,2,'#fff6dc');
  c.restore();shown.add(v.id);
 }
}
