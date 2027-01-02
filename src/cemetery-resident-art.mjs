import {drawPip} from './pip-motion.mjs';
import {drawSpirit} from './regions/cemetery/cemetery-spirit-art.mjs';
import {spirits} from './cemetery-spirit-motion.mjs';
import {drawKeeper,lanternOffset} from './keeper-humanoid.mjs';
export function residentLights(people,dark,time){
 if(!dark)return [];
 return people.filter(a=>a.id!=='dog').map(a=>{
  const lamp=a.id==='keeper'?lanternOffset(a,time):null;
  return {owner:'churchyard:'+a.id,x:a.x+(lamp?.x??0),y:a.y,
   height:lamp?-lamp.y:20,radius:lamp?164:85,intensity:dark*(lamp?.98:.38),
   color:lamp?'#ffb353':spirits[a.id].colors[1],flicker:.96+.04*Math.sin(time*8)};
 });
}
export function drawCemeteryResident(c,a,t,dark){
 if(typeof a.id==='number')return drawSpirit(c,a,t);
 c.save();c.translate(Math.round(a.x),Math.round(a.y));
 if(!a.home){
  c.fillStyle='#0d18245c';c.fillRect(-8,-2,16,3);
  c.fillStyle='#0d182433';c.fillRect(-6,-3,12,5);
 }
 if(a.id==='keeper')drawKeeper(c,a,t,dark);
 else if(a.id==='dog')drawPip(c,a,t);
 c.restore();
}
