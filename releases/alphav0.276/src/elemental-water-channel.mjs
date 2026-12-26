// Original locked water jet. No tracking after the windup; walls interrupt both visual and hit footprint.
import {elementalVariant} from './elemental-spirit-motion.mjs';
import {wetWeatherState,WET_ACTOR_SECONDS} from './wet-weather.mjs';
export const isWaterChannel=e=>e.kind==='water_elemental'&&elementalVariant(e,e.kind)==='water_elemental';
export const WATER_CHANNEL={range:285,width:30,active:1.05,windup:1.0};
export function wetElementalTrail(g,e){
 if(!isWaterChannel(e)||g.time<(e.speciesWetAt||0))return;
 e.speciesWetAt=g.time+.32;
 const s=wetWeatherState(g),key='elemental:'+Math.round(e.x/16)+':'+Math.round(e.y/16);
 let p=s.puddles.find(v=>v.key===key);if(p){p.life=15;return;}
 if(s.puddles.length<160)s.puddles.push({key,x:e.x,y:e.y,radius:8,life:15});
}
export function waterChannelReach(g,e,s){
 for(let r=8;r<WATER_CHANNEL.range;r+=8)if(g.projectileBlocked?.(e.x+s.dx*r,e.y+s.dy*r,2,false,e))return r-8;
 return WATER_CHANNEL.range;
}
export function waterChannelTick(g,e,s,dt,targets){
 s.channel=true;s.reach=waterChannelReach(g,e,s);s.width=WATER_CHANNEL.width;
 s.channelTicks??={};s.splashClock=Math.max(0,(s.splashClock||0)-dt);
 const wet=wetWeatherState(g);
 for(const q of targets){
  if(q.hp<=0||q.room||q.jumpHeight>20)continue;
  const x=q.x-e.x,y=q.y-e.y,along=x*s.dx+y*s.dy,perp=Math.abs(x*s.dy-y*s.dx);
  if(along<0||along>s.reach||perp>WATER_CHANNEL.width/2)continue;
  if(g.projectileBlocked&&waterChannelReach(g,e,{dx:x/Math.max(1,Math.hypot(x,y)),dy:y/Math.max(1,Math.hypot(x,y))})<Math.hypot(x,y))continue;
  if((s.channelTicks[q.id]??-Infinity)>g.time)continue;
  s.channelTicks[q.id]=g.time+.43;
  const hp=q.hp;g.hurt(q,Math.max(1,Math.round(e.damage*.34)),e);
  if(q.hp>=hp)continue;
  const state=wet.actors.get(q)||{wet:0,clock:0};state.wet=WET_ACTOR_SECONDS;wet.actors.set(q,state);
  if(s.splashClock<=0){
   s.splashClock=.12;s.impact={x:q.x,y:q.y,at:g.time};
   for(let n=0;n<5;n++)wet.drops.push({x:q.x+(n-2)*3,y:q.y-10,z:0,vy:-22-n*3,life:.36,room:null});
   wet.drops=wet.drops.slice(-240);
  }
 }
}
export function drawWaterElementalChannels(c,g,visible=()=>true){
 for(const e of g.enemies||[]){
  const s=e.speciesCombat;if(e.hp<=0||!isWaterChannel(e)||s?.phase!=='active'||!s.channel||!visible(e,320))continue;
  const reach=s.reach||0,phase=(g.time||0)*160;
  c.save();
  // The pixel ribbon reaches the same ground footprint as the hit test.
  // Separate passes keep the flowing jet contiguous rather than a string of outlined beads.
  for(let layer=0;layer<3;layer++)for(let r=8;r<reach;r+=2){
   const u=r/reach,x=e.x+s.dx*r,y=e.y+s.dy*r-24*(1-u);
   const wobble=Math.sin(r*.13-phase*.09)*Math.min(3,1+u*2),spread=layer===0?3+u*3:layer===1?2+u*2:1;
   if(layer===2&&(Math.floor((r+phase)/13)%4)>1)continue;
   c.fillStyle=['#397d9c','#66c5cc','#d5f9eb'][layer];
   c.fillRect(Math.round(x-s.dy*wobble-spread),Math.round(y+s.dx*wobble-spread),Math.ceil(spread*2),Math.ceil(spread*2));
  }
  const hit=s.impact,age=hit?(g.time-hit.at):1;
  if(age>=0&&age<.35)for(let n=0;n<10;n++){
   const a=n*2.39,f=age/.35,rx=hit.x+Math.cos(a)*f*19,ry=hit.y-15+Math.sin(a)*f*10-Math.sin(f*Math.PI)*12;
   c.fillStyle=n%2?'#a4e3e1':'#e1faf1';c.fillRect(Math.round(rx),Math.round(ry),2+(n%3===0),2);
  }
  const x=e.x+s.dx*reach,y=e.y+s.dy*reach;
  for(let n=0;n<6;n++){const f=(phase*.02+n*.17)%1,a=n*2.39; c.fillStyle=n%2?'#a0e3dd':'#519eb8';c.fillRect(Math.round(x+Math.cos(a)*f*12),Math.round(y+Math.sin(a)*f*7-6*Math.sin(f*Math.PI)),2,2);}
  c.restore();
 }
}
