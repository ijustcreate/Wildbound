import {timeOfDay} from './day-clock-phase.mjs';

// Road lamps are independent of the train/hover/skiff lighting pipelines.
// Historical saves may lack engineOn; only a real seated driver or a live
// scheduled moving truck may then supply ignition. Passenger seats alone do not.
export function roadHeadlampState(v,g){
 if(timeOfDay(g||{})!=='night')return 'day';
 if(v.submerging||v.sink>0)return 'off';
 if(v.engineOn===true)return 'on';
 const driver=v.seats?.driver??v.occupiedBy;
 const driving=driver!=null&&g?.players?.some(p=>p.id===driver&&p.vehicleId===v.id&&!(p.hp<=0));
 if(driving&&(v.engineOn!==false||Math.abs(v.speed||0)>1))return 'on';
 if(v.iceCream&&v.engineOn==null&&Number.isFinite(v.age)&&!v.stop&&!v.walking&&g?.trainTest?.finalGame?.playerTruck?.id!==v.id)return 'on';
 return 'off';
}
