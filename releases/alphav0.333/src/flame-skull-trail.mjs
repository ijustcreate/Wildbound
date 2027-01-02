// Bounded world-space particles. No stored facing-aligned ribbon and no
// renderer-driven simulation, so rotating in place cannot swing old smoke.
const state=new WeakMap(),TAU=Math.PI*2;
export function flameSkullCharge(e){
 const s=e.flameSkull;if(!s)return 0;
 if(s.mode==='windup')return Math.max(0,Math.min(1,1-s.timer/(s.windupDuration||1.3-s.phase*.19)));
 if(s.mode==='recover')return Math.max(0,Math.min(1,(s.timer-(s.recoverDuration||1.35-s.phase*.22)+.25)/.25));
 return 0;
}
export function flameSkullLift(e){const s=e.flameSkull;if(!s)return 0;const q=flameSkullCharge(e);return s.mode==='windup'?12*q*q:s.mode==='recover'?12*q:0;}
export function tickFlameSkullParticles(e,dt,time=0){
 if(!Number.isFinite(dt)||dt<=0)return;
 let a=state.get(e);if(!a){a={items:Array.from({length:40},()=>({life:0})),cursor:0,acc:0,seed:Number(e.id)||1,count:0};state.set(e,a);}
 const rnd=()=>{a.seed=(Math.imul(a.seed,1664525)+1013904223)>>>0;return a.seed/4294967296};
 for(const p of a.items)if(p.life>0){p.life=Math.max(0,p.life-dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*1.4);}
 if(e.hp<=0)return;
 const fx=e.faceX||0,fy=e.faceY||0,charge=flameSkullCharge(e),speed=e.moving?32:24,headY=e.y-26+Math.sin(time*2.6)*3-flameSkullLift(e);
 a.acc=Math.min(4,a.acc+dt*(speed+charge*10));
 while(a.acc>=1){a.acc--;const p=a.items[a.cursor];a.cursor=(a.cursor+1)%a.items.length;a.count++;const theta=rnd()*TAU,rr=3+rnd()*13;
  p.x=e.x-fx*9+Math.cos(theta)*rr;p.y=headY-fy*6+Math.sin(theta)*rr;
  p.life=p.max=.62+rnd()*.56;p.vx=-fx*(4+rnd()*11)+(rnd()-.5)*31;p.vy=-7-rnd()*25-fy*6+(rnd()-.5)*10;p.r=3+rnd()*7;p.hot=charge>.45;p.front=rnd()<.68;
 }
}
export function flameSkullParticleSnapshot(e){return (state.get(e)?.items||[]).filter(p=>p.life>0).map(p=>({...p}));}
export function paintFlameSkullParticles(c,e,t,head,front){
 const particles=state.get(e)?.items||[],parentAlpha=c.globalAlpha;c.save();
 for(const p of particles){if(!(p.life>0))continue;const u=1-p.life/p.max,near=Math.hypot(p.x-head.x,p.y-head.y)<23,behind=(p.x-head.x)*(e.faceX||0)+(p.y-head.y)*(e.faceY||0)<1,isFront=p.front&&near&&behind;if(front!==isFront)continue;
  const r=Math.round(p.r*(.7+u*.85)),x=Math.round(p.x),y=Math.round(p.y),fade=Math.sin(Math.PI*Math.min(.5,u+.13))*(1-u),a=front?((e.faceY||0)<-.45?.80:.63):.52;
  c.globalAlpha=parentAlpha*a*fade;c.fillStyle=p.hot?'#60efa2':'#319d80';const half=Math.max(1,Math.round(r*.72)),band=Math.max(1,Math.round(r*.52));c.fillRect(x-r,y-band,2*r,2*band);c.fillRect(x-half,y-r,2*half,r-band+1);c.fillRect(x-half,y+band-1,2*half,r-band+1);c.fillRect(x-band,y-r-1,band+1,2);
  c.globalAlpha=parentAlpha*a*.92*fade;c.fillStyle=p.hot?'#a1ff77':'#71dba8';c.fillRect(x-r+2,y-r+3,Math.max(1,r),Math.max(1,r-1));
  if(u<.38){c.globalAlpha=parentAlpha*.65*fade;c.fillStyle='#c4ffad';c.fillRect(x,y-1,1,2);}
 }
 c.restore();
}
