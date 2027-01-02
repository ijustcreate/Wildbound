import {meleeCanHit} from './melee-geometry.mjs';
import {clearShot} from './navigation.mjs';
import {swordDashContact} from './sword-feel.mjs';
import {isCharmed} from './succubus-charm.mjs';
export const SILKFALL_NESTS=Object.freeze([[8040,5338],[8530,5170],[8420,4728],[7536,4780],[7446,4280],[8144,4080],[7800,3420],[8190,3372],[8338,3808],[7740,3830]]);
export const SILKFALL_EGGS=Object.freeze(SILKFALL_NESTS.flatMap(([nx,ny],nest)=>[[-16,-5],[12,-12],[3,10]].map(([dx,dy],index)=>Object.freeze({id:nest*3+index,nest,index,nx,ny,x:nx+dx,y:ny+dy,hitRadius:11}))));
const active=g=>g.trainTest?.design?.activeRoom==='silkfall';
const plane=g=>g.trainTest.activeTwilightReality===true?'twilight':'ordinary';
export const silkfallEggBroken=(g,egg)=>g.trainTest?.silkfallFloorEggs?.[plane(g)]?.includes(egg.id)===true;
function smash(g,egg,source){
 if(silkfallEggBroken(g,egg))return false;
 const state=g.trainTest.silkfallFloorEggs??={},broken=state[plane(g)]??=[];
 broken.push(egg.id);
 (g.effects??=[]).push({silkfallEggBurst:egg.id,x:egg.x,y:egg.y,life:.55,duration:.55});
 g.onSound?.('hit',source||egg);return true;
}
export function hitSilkfallEggsMelee(g,p,profile){
 if(!active(g)||p.room||p.hp<=0||isCharmed(p))return false;
 const visible=q=>!g.projectileBlocked(q.x,q.y,.5,false,p)&&clearShot(g,p,q,.5);
 let changed=false;
 for(const egg of SILKFALL_EGGS){
  if(silkfallEggBroken(g,egg))continue;
  const swept=p.swordDash?swordDashContact(p,egg):null;
  if(p.swordDash?swept&&visible(swept):meleeCanHit(p,egg,profile,visible))changed=smash(g,egg,p)||changed;
 }
 if(changed)g.persist?.();return changed;
}
export function hitSilkfallEggProjectile(g,shot,radius=2,height=16){
 if(!active(g)||shot.hostile||shot.healing||shot.friendship||!(shot.damage>0)||height<0||height>29)return false;
 const owner=g.players.find(p=>p.id===shot.owner);
 if(!owner||isCharmed(owner))return false;
 const egg=SILKFALL_EGGS.find(e=>!silkfallEggBroken(g,e)&&Math.hypot(e.x-shot.x,e.y-shot.y)<e.hitRadius+radius&&clearShot(g,shot,e,.5));
 if(!egg||!smash(g,egg,owner))return false;
 g.persist?.();return true;
}
export function drawBrokenSilkfallEgg(c,egg,time=0,burst=null){
 c.save();c.translate(Math.round(egg.x),Math.round(egg.y));
 for(let i=0;i<9;i++){
  const a=(i*2.399+egg.id*.7),r=3+(i%4)*3,x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r*.45+7);
  c.fillStyle='#433d56';c.fillRect(x-1,y+1,4,2);
  c.fillStyle=i%3===0?'#f0e7df':'#aea5bd';c.fillRect(x,y,3,2);
 }
 if(burst){const t=Math.max(0,1-burst.life/burst.duration);c.globalAlpha*=1-t;
  for(let i=0;i<12;i++){
   const a=i*2.399+egg.id,reach=6+t*(18+i%4*5),x=Math.round(Math.cos(a)*reach),y=Math.round(Math.sin(a)*reach*.55-Math.sin(t*Math.PI)*(12+i%3*4));
   c.fillStyle=i%3===0?'#fcf4e5':i%2?'#a59ab9':'#77718e';c.fillRect(x,y,2+i%3,2);
  }
 }
 c.restore();
}
