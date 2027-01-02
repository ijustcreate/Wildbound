import {cancelConductorDestination,nextTrainStation} from './train-autostop.mjs';
import {playTrainAudio} from './train-audio.mjs';
import {onCurrentRailService} from './railway-dual-service.mjs';
export function trainCarName(car,short=false){return (short?{engine:'Cab',tender:'Tender',compartments:'Rooms',seats:'Seating',caboose:'Caboose'}:{engine:'Locomotive',tender:'Coal tender',compartments:'Compartment coach',seats:'Seating coach',caboose:'Caboose'})[car?.kind]||'Carriage';}
export function emergencyTrainBrake(g,p,car){
 const t=g.trainTest;if(!t||!p.trainRide?.driving||t.driver!==p.id)return false;
 cancelConductorDestination(t);t.engine=false;t.throttle=0;t.emergencyBrake=true;delete t.autoStationStop;delete t.requestedStop;
 t.notice='Emergency brake applied. Restart the engine at the console to release it.';t.noticeUntil=t.time+6;playTrainAudio(g.trainAudio,'brake',car||p,t.speed,g);return true;
}
// All manual/arrival bells share the same short damped motion epoch and cue.
export function ringTrainBell(g,engine){const t=g.trainTest;if(!t)return false;t.bellStartedAt=t.time;playTrainAudio(g.trainAudio,'bell',engine,t.speed,g);return true;}
export function trainBellAngle(time,startedAt){const age=time-startedAt;if(!Number.isFinite(age)||age<0||age>=1.2)return 0;return Math.round(Math.sin(age*Math.PI*7)*.38*(1-age/1.2)*20)/20;}
export function trainBrakingPower(t){return t.design.brakePower*(t.emergencyBrake?3:1);}
export function tickTrainJourney(g,dt,previousDistance,previousRoute,engine){
 const t=g.trainTest;
 if(t.derailed){delete t.conductorWhistles;return;}
 const arrival=t.conductorWhistles;
 if(arrival&&engine&&t.time>=arrival.next){
  playTrainAudio(g.trainAudio,'whistle',engine,t.speed,g);
  if(--arrival.remaining>0)arrival.next=t.time+1.8;
  else delete t.conductorWhistles;
 }
 if(previousRoute!==t.route||t.distance<=previousDistance)return;
 const stop=nextTrainStation(t,previousDistance,.00001);if(!stop||t.distance<stop.distance-.001)return;
 const key=t.route.id+':'+stop.id+':'+Math.round(stop.distance*10);if(t.lastArrivalKey===key)return;
 t.lastArrivalKey=key;
 if(t.conductorDestination&&stop.distance<t.conductorDestination.distance-.005){
  t.stationCallout={name:stop.name,passing:true,until:t.time+5};
  playTrainAudio(g.trainAudio,'whistle',engine,t.speed,g);
  return;
 }
 t.arrivalBellCount=(t.arrivalBellCount||0)+1;t.stationCallout={name:stop.name,until:t.time+5};ringTrainBell(g,engine);
}
export function tickTrainRest(g,dt,cs){
 const t=g.trainTest;t.passengerRest??={};
 for(const p of g.players){const r=p.trainRide,input=t.previous.get(p.id)||{},c=r&&cs[r.car],old=t.passengerRest[p.id],damaged=old&&p.hp<old.hp-.001;
  if(r&&!onCurrentRailService(t,r))continue;
  if(!r?.seat||!c||!['seats','compartments','caboose'].includes(c.kind)||p.hp<=0||p.hit>0||p.attack>0||!p.ui&&(input.attack||input.dodge||input.trap)||damaged){delete t.passengerRest[p.id];continue;}
  const state=t.passengerRest[p.id]??={seat:r.seat,elapsed:0,clock:0,hp:p.hp};if(state.seat!==r.seat){delete t.passengerRest[p.id];continue;}
  state.elapsed+=dt;if(state.elapsed>=3){state.resting=true;state.clock+=dt;if(state.clock>=2){state.clock-=2;if(p.hp<p.maxHp){p.hp=Math.min(p.maxHp,p.hp+1);g.effects??=[];g.effects.push({x:p.x,y:p.y-20-c.z-35,text:'+1',color:'#bbdea2',life:.8});}}}state.hp=p.hp;
 }
}
export function trainJourneyText(t,maxName=20){
 if(t.emergencyBrake)return 'EMERGENCY BRAKE · Restart at the cab console';
 if(!t.engine&&t.speed<1&&t.lastStationStop&&Math.abs(t.distance-t.lastStationStop.distance)<3)return 'At '+t.lastStationStop.name+' · Ready to depart';
 if(t.stationCallout?.until>t.time)return (t.stationCallout.passing?'Passing ':'Arriving at ')+t.stationCallout.name;
 const stop=t.autoStationStop||nextTrainStation(t);if(!stop)return 'No station on this line';
 const remaining=Math.max(0,stop.distance-t.distance),seconds=t.speed>2?Math.ceil(remaining/t.speed+(t.autoStationStop?t.speed/(2*trainBrakingPower(t)):0)):null,eta=seconds===null?'--':seconds>=60?Math.floor(seconds/60)+'m '+seconds%60+'s':seconds+'s',distance=remaining>=1000?(remaining/1000).toFixed(1)+'k px':Math.ceil(remaining)+' px',name=stop.name.length>maxName?stop.name.slice(0,maxName-1)+'…':stop.name;
 return (stop.requested?'Stop: ':'Next: ')+name+' · '+distance+' · '+(seconds===null?'--':'~'+eta);
}
export function resetTrainJourney(t){for(const key of ['stationStopCache','requestedStop','emergencyBrake','lastStationStop','lastArrivalKey','arrivalBellCount','stationCallout','passengerRest','conductorDestination','conductorWhistles'])delete t[key];}
