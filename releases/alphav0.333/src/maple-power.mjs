import {applyTimedStatus} from './timed-status.mjs';
import {poles,X,Y,poleBroken,courtStructures} from './maple-court.mjs';

// Eight headings in the same screen projection for timber, insulators and wires.
export const headings=Array.from({length:8},(_,i)=>{
 const a=i*Math.PI/4;
 return {x:Math.round(26*Math.cos(a)),y:Math.round(15*Math.sin(a))};
});
export const poleView=i=>headings[[6,2,1,3,4,0,5,7,0,4][i]];
export const spans=poles.slice(1).map(([a,b],index)=>{
 const [u,v]=poles[index],x=X(u),y=Y(v),dx=X(a)-x,dy=Y(b)-y;
 return {index,x,y,dx,dy,length:Math.hypot(dx,dy)};
});
export const cableHeight=(length,t)=>147-4*Math.min(74,length*.075)*t*(1-t);
export const severed=(g,i)=>poleBroken(g,i)||poleBroken(g,i+1);
export const sway=(time,index,t,side)=>Math.sin(t*Math.PI)*1.6*Math.sin(3*time+index+side+t*6);
export function anchor(s,t,side){
 const a=poleView(s.index),b=poleView(s.index+1);
 // Label the two conductors consistently even when the transformer changes sides.
 const align=h=>s.dx*h.y-s.dy*h.x<0?-1:1;
 const u=side*align(a)*(1-t),v=side*align(b)*t;
 return {x:s.x+s.dx*t+a.x*u+b.x*v,y:s.y+s.dy*t+a.y*u+b.y*v};
}
// A span loses tension at the broken support. Ground and rendering share
// the same recoiling tips. A span with neither feed left goes cold.
export function tip(g,s,end,side){
 const i=s.index+end,p=courtStructures(g.trainTest.finalGame).poles[i];
 const age=Math.max(0,g.time-(p.brokenAt??-1)),u=Math.min(1,age/.48);
 const along=(1-2*end)*(35+8*side+Math.sin(age*18)*5*(1-u));
 const across=side*(13+2*Math.sin(g.time*6+i));
 const x=s.x+s.dx*end+(along*s.dx-across*s.dy)/s.length;
 const y=s.y+s.dy*end+(along*s.dy+across*s.dx)/s.length;
 const a=anchor(s,end,side);
 return {x:a.x+(x-a.x)*u,y:a.y+(y-a.y)*u,z:147*(1-u*u),live:!poleBroken(g,s.index+1-end)};
}
export function shockContact(g,p){
 if(p.mapleWest)return;
 if(!g.trainTest.finalGame.courtDamage||p.hp<=0||p.vehicleId||p.room||p.invuln>0||p.stun>0||p.jumpHeight>8||p.broomMount||g.time<p.wireSafeUntil)return;
 for(const s of spans){
  if(!severed(g,s.index))continue;
  for(const end of [0,1]){
   if(!poleBroken(g,s.index+end))continue;
   for(const side of [-1,1]){
    const q=tip(g,s,end,side),dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
    if(!q.live||q.z>8||d>16)continue;
    const before=p.hp;
    const damage=(p.maxHp||100)*(.15+Math.random()*.15);
    g.hurt(p,damage,null,{shieldChecked:true,unmitigated:true});
    if(p.hp>=before||p.hp<=0)return;
    applyTimedStatus(p,'stun',1,true);p.stunMax=p.stun;p.wireShockUntil=g.time+1;p.wireSafeUntil=g.time+1.65;
    p.dashTime=0;p.charge=0;p.moving=false;
    delete p.swordDash;delete p.swordStrike;
    for(let j=0;j<6;j++)g.moveActor(p,d?dx/d*4:0,d?dy/d*4:4);
    return;
   }
  }
 }
}
