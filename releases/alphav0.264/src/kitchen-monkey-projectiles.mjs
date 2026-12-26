
import {advanceShot,clearShot} from './navigation.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';

export function tickBoardBananas(g,dt){
 for(const b of g.bananas||[]){
  if(b.life<=0||!advanceShot(g,b,dt,3))continue;
  b.z+=b.vz*dt-90*dt*dt;b.vz-=180*dt;b.life-=dt;
  if(b.z<30&&damageDebug.enemy)traceCircle(g,'enemy',b.x,b.y,18,b.kitchenProp?'Kitchen toss':'Banana',b,'sample');
  if(b.z>0&&b.z<30)for(const p of g.players){
   if(p.hp<=0||p.room||isCharmed(p)||Math.hypot(p.x-b.x,p.y-b.y)>=18||!clearShot(g,b,p))continue;
   g.hurt(p,b.damage,b);b.life=0;break;
  }
  if(b.z<=0)b.life=0;
 }
 if(g.bananas?.length)g.bananas=g.bananas.filter(b=>b.life>0);
}
export function drawBoardBananas(c,g,visible=()=>true){
 for(const b of g.bananas||[]){
  if(b.life<=0||!visible(b,48))continue;
  c.save();c.translate(Math.round(b.x),Math.round(b.y-b.z));c.rotate(g.time*9+(b.spin||0));
  if(b.kitchenProp==='apple'){
   c.fillStyle='#5d2930';c.fillRect(-5,-4,10,9);c.fillStyle='#cf4f38';c.fillRect(-4,-4,8,7);
   c.fillStyle='#f28b53';c.fillRect(-3,-3,3,2);c.fillStyle='#577438';c.fillRect(0,-6,4,2);
  }else if(b.kitchenProp==='roll'){
   c.fillStyle='#70472d';c.fillRect(-7,-3,14,7);c.fillStyle='#c58c48';c.fillRect(-6,-3,12,5);
   c.fillStyle='#f1ca7d';c.fillRect(-4,-3,3,2);c.fillRect(1,-3,3,2);
  }else{
   c.strokeStyle='#71512d';c.lineWidth=5;c.beginPath();c.arc(0,0,5,0,Math.PI);c.stroke();
   c.strokeStyle='#f4cd5f';c.lineWidth=3;c.beginPath();c.arc(0,0,5,0,Math.PI);c.stroke();
  }
  c.restore();
 }
}

