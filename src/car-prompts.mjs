import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {houseVehicleEntry,houseVehicleForPlayer,vehicleDriver} from './house-vehicles.mjs';
import {actionInputLabel} from './action-prompts.mjs';

export function carInteractionPrompt(g,p){
 if(p.room||p.ui||p.hp<=0)return null;
 const current=houseVehicleForPlayer(g,p),entry=current?null:houseVehicleEntry(g,p);
 if(current&&vehicleDriver(g,current)===p)return null;
 if(!current&&!entry)return null;
 const key=actionInputLabel(g,p,'interact');
 const v=current||entry.vehicle,point=current?v:entry.point;
 // Optional interaction metadata must never abort the world render loop.
 if(!v||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 return {text:key+' · '+(current?(Math.abs(v.speed||0)>18?'Stop to exit':'Exit car'):entry.rear||entry.ladder||entry.cab||entry.rv?entry.seat.label:'Enter · '+entry.seat.label),x:point.x,y:entry?.ladder?point.y-(entry.down?126:32):v.y+(point.y-v.y)*.72-32};
}

export function drawCarPrompts(c,g,camera,w,h,cameraOwnerIds){
 const speakers=[];
 for(const p of g.players||[]){
  if(p.vehicleId)continue;
  const prompt=carInteractionPrompt(g,p);
  if(prompt)speakers.push({player:{...p,x:prompt.x,y:prompt.y},prompt:prompt.text});
 }
 drawInteractionPrompts(c,{camera,cameraOwnerIds},w,h,speakers);
}
