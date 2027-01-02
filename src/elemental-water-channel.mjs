// Water jet: a readable windup, bounded sweep, and first-contact collision shared by the ribbon and damage.
import {elementalVariant} from './elemental-spirit-motion.mjs';
import {wetWeatherState,WET_ACTOR_SECONDS} from './wet-weather.mjs';
import {waterVoid,waterDreamSources,paintWaterRealities} from './water-reality-visual.mjs';
export const isWaterChannel=e=>e.kind==='water_elemental'&&elementalVariant(e,e.kind)==='water_elemental';
export const WATER_CHANNEL={range:285,width:30,active:1.05,windup:1.0,turnRate:1.45,pushSpeed:24,burstRatio:.52,dotRatio:.20,tick:.38};
const NORMAL_WATER=Object.freeze({ribbon:['#397d9c','#66c5cc','#d5f9eb'],impact:['#e1faf1','#a4e3e1'],end:['#519eb8','#a0e3dd'],drip:null});
const VOID_WATER=Object.freeze({ribbon:['#604478','#a477cd','#e9d6ff'],impact:['#f0ddff','#c391e7'],end:['#8660b6','#d2abf7'],drip:'#c9a0f0'});
export const waterChannelPalette=(g,e)=>waterVoid(g,e)?VOID_WATER:NORMAL_WATER;

export function wetElementalTrail(g,e){
 if(!isWaterChannel(e)||g.time<(e.speciesWetAt||0))return;
 e.speciesWetAt=g.time+.32;
 const s=wetWeatherState(g),key='elemental:'+Math.round(e.x/16)+':'+Math.round(e.y/16);
 let p=s.puddles.find(v=>v.key===key);if(p){p.life=15;return;}
 if(s.puddles.length<160)s.puddles.push({key,x:e.x,y:e.y,radius:8,life:15});
}
export function waterChannelReach(g,e,s,range=WATER_CHANNEL.range){
 if(!g.projectileBlocked)return range;
 const blocked=r=>g.projectileBlocked(e.x+s.dx*r,e.y+s.dy*r,4,false,e);
 let previous=0;
 for(let r=Math.min(8,range);r>0&&r<=range;r=Math.min(range,r+8)){
  if(blocked(r)){
   let lo=previous,hi=r;for(let i=0;i<3;i++){const mid=(lo+hi)/2;if(blocked(mid))hi=mid;else lo=mid;}
   return lo;
  }
  if(r===range)break;previous=r;
 }
 return range;
}
function trackTarget(e,s,dt,targets){
 const target=s.targetId==null?null:targets.find(q=>q.id===s.targetId&&q.hp>0&&!q.room&&!(q.jumpHeight>20));
 if(!target)return;
 const current=Math.atan2(s.dy,s.dx),desired=Math.atan2(target.y-e.y,target.x-e.x);
 const delta=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
 const step=WATER_CHANNEL.turnRate*Math.min(.1,Math.max(0,dt));
 const angle=current+Math.max(-step,Math.min(step,delta));
 e.faceX=s.dx=Math.cos(angle);e.faceY=s.dy=Math.sin(angle);
}
function firstTarget(g,e,s,targets,wallReach){
 let nearest=null,reach=wallReach;
 for(const q of targets){
  if(q.hp<=0||q.room||q.jumpHeight>20)continue;
  const x=q.x-e.x,y=q.y-e.y,along=x*s.dx+y*s.dy,perp=Math.abs(x*s.dy-y*s.dx),radius=WATER_CHANNEL.width/2;
  if(along<0||perp>=radius||along>WATER_CHANNEL.range+radius)continue;
  const hit=Math.max(0,along-Math.sqrt(radius*radius-perp*perp));
  if(hit>=reach)continue;
  // Edge contacts cannot reach through a wall just beside the centerline.
  const d=Math.hypot(x,y)||1;
  if(waterChannelReach(g,e,{dx:x/d,dy:y/d},Math.min(d,WATER_CHANNEL.range))<d-radius*.4)continue;
  nearest=q;reach=hit;
 }
 return {target:nearest,reach};
}
function splash(g,s,wet,x,y,kind,palette){
 if(s.splashClock>0)return;
 s.splashClock=.12;s.impact={x,y,at:g.time,kind};
 s.splashes=(s.splashes||[]).filter(v=>g.time-v.at<.42).slice(-3);s.splashes.push(s.impact);
 if((s.splashSoundAt??-Infinity)<=g.time){g.onSound?.('waterJetImpact',{x,y});s.splashSoundAt=g.time+.38;}
 for(let n=0;n<5;n++)wet.drops.push({x:x+(n-2)*3,y:y-10,z:0,vy:-22-n*3,life:.36,room:null,waterJet:true,...(palette.drip?{color:palette.drip}:{})});
 if(wet.drops.length>240)wet.drops.splice(0,wet.drops.length-240);
}
function pushIdle(g,q,s,dt){
 if(!g.players?.includes(q)||typeof g.moveActor!=='function'||q.hp<=0||q.invincible||q.blocking||q.trainRide||q.vehicleId||q.broomMount||q.wingHover||q.dashTime>0||q.jumpHeight>2)return;
 const input=g.trainTest?.previous?.get(q.id)||q.previousInput;
 if(input?(Math.hypot(input.x||0,input.y||0)>.12||input.dodge||input.jump):q.moving)return;
 const moved=q.moving,step=WATER_CHANNEL.pushSpeed*Math.min(.1,Math.max(0,dt));
 if(step){g.moveActor(q,s.dx*step,s.dy*step);q.moving=moved;}
}
export function waterChannelTick(g,e,s,dt,targets){
 s.channel=true;s.width=WATER_CHANNEL.width;trackTarget(e,s,dt,targets);
 const magnitude=Math.hypot(s.dx,s.dy)||1;s.dx/=magnitude;s.dy/=magnitude;
 const wallReach=waterChannelReach(g,e,s),contact=firstTarget(g,e,s,targets,wallReach);s.reach=contact.reach;
 s.channelTicks??={};s.splashClock=Math.max(0,(s.splashClock||0)-dt);
 const wet=wetWeatherState(g),q=contact.target,now=g.time||0,palette=waterChannelPalette(g,e);
 if(!q){
  if(wallReach<WATER_CHANNEL.range)splash(g,s,wet,e.x+s.dx*wallReach,e.y+s.dy*wallReach,'wall',palette);
  return;
 }
 // The first body stops the jet even when invulnerable; no extra target or
 // through-cover damage. A genuine gap permits a new burst after cooldown.
 const previous=s.contact,continuous=previous?.id===q.id&&now-previous.lastAt<.18;
 if(!continuous)s.contact={id:q.id,lastAt:now,nextAt:Math.max(now,s.channelTicks[q.id]??-Infinity),burst:true};
 const current=s.contact;current.lastAt=now;
 if(now+1e-7>=current.nextAt){
  const ratio=current.burst?WATER_CHANNEL.burstRatio:WATER_CHANNEL.dotRatio;
  current.burst=false;current.nextAt=now+WATER_CHANNEL.tick;s.channelTicks[q.id]=current.nextAt;
  g.hurt(q,Math.max(1,Math.round(e.damage*ratio)),e);
 }
 const soaked=wet.actors.get(q)||{wet:0,clock:0};soaked.wet=WET_ACTOR_SECONDS;wet.actors.set(q,soaked);
 splash(g,s,wet,e.x+s.dx*s.reach,e.y+s.dy*s.reach,'body',palette);
 pushIdle(g,q,s,dt);
}
// Refracted streams, travelling curls, and a local fan of foam on contact.
// Rectangular pixel clusters are intentionally sampled every 2 world pixels.
function drawJet(c,g,e,s,reach,palette){
 const t=g.time||0,phase=t*22,bodyContact=s.impact?.kind==='body'&&t-s.impact.at<.16,tipLift=bodyContact?13:4;
 for(let layer=0;layer<4;layer++)for(let r=8;r<reach;r+=2){
  const u=r/Math.max(1,reach),x=e.x+s.dx*r,y=e.y+s.dy*r-(24*(1-u)+tipLift*u);
  const wave=r*.105-phase,wobble=Math.sin(wave)*(2.0+u*2.5)+Math.sin(wave*.53+1.2)*(1+u*1.5);
  const width=(3.2+u*2.8)*(1+.18*Math.sin(wave*1.37))*Math.min(1,.63+(reach-r)/11);
  const curl=Math.sin(wave+layer*1.8)*(width*.55),offset=wobble+(layer===2?curl:layer===3?-curl*.75:0);
  const spread=layer===0?width:layer===1?width*.76:layer===2?1.35:1;
  if(layer>=2&&Math.sin(wave*.7+layer*2.1)<(layer===2?-.15:.45))continue;
  c.fillStyle=palette.ribbon[layer===3?1:layer];
  c.fillRect(Math.round(x-s.dy*offset-spread),Math.round(y+s.dx*offset-spread),Math.ceil(spread*2),Math.ceil(spread*2));
 }
 const impactList=s.splashes?.length?s.splashes:s.impact?[s.impact]:[];
 for(const hit of impactList){
  const age=t-hit.at;if(age<0||age>=.42)continue;
  const f=age/.42,dx=s.dx,dy=s.dy;
  c.save();c.globalAlpha=(1-f)*.85;
  // Splash crown and diverging sheet, followed by falling droplets and broken rings.
  for(let n=0;n<15;n++){
   const a=n*2.39996323,fan=Math.sin(a),speed=12+(n%5)*4;
   const rx=hit.x+(-dx*.24+Math.cos(a))*speed*f,ry=hit.y-12+(-dy*.24+fan*.55)*speed*f-(4+(n%4)*3)*Math.sin(f*Math.PI);
   c.fillStyle=palette.impact[n%2];c.fillRect(Math.round(rx),Math.round(ry),n%3===0?3:2,n%4===0?3:2);
  }
  c.globalAlpha=(1-f)*.62;
  for(let n=0;n<22;n++){
   const a=n*Math.PI/11;if((n+Math.floor(hit.at*30))%5===0)continue;
   const r=4+f*18;c.fillStyle=palette.end[n%2];
   c.fillRect(Math.round(hit.x+Math.cos(a)*r),Math.round(hit.y+Math.sin(a)*r*.42),2,1);
  }
  c.restore();
 }
 const x=e.x+s.dx*reach,y=e.y+s.dy*reach-tipLift;
 for(let n=0;n<8;n++){
  const f=(phase*.14+n*.125)%1,a=n*2.39;c.fillStyle=palette.end[n%2];
  c.fillRect(Math.round(x+Math.cos(a)*f*10),Math.round(y+Math.sin(a)*f*6-6*Math.sin(f*Math.PI)),2,2);
 }
}
export function drawWaterElementalChannels(c,g,visible=()=>true,owners){
 let sources;
 for(const e of g.enemies||[]){
  const s=e.speciesCombat;if(e.hp<=0||!isWaterChannel(e)||s?.phase!=='active'||!s.channel||!visible(e,320))continue;
  const reach=s.reach||0,voidRealm=waterVoid(g,e),tipX=e.x+s.dx*reach,tipY=e.y+s.dy*reach;
  if(voidRealm)sources??=waterDreamSources(g,owners);
  const hits=(s.splashes||[]).filter(hit=>g.time-hit.at<.42),xs=[e.x,tipX,...hits.map(hit=>hit.x)],ys=[e.y,tipY,...hits.map(hit=>hit.y)];
  const left=Math.min(...xs)-42,top=Math.min(...ys)-60;
  const bounds=[left,top,Math.max(...xs)+42-left,Math.max(...ys)+40-top];
  c.save();paintWaterRealities(c,voidRealm,sources,bounds,twilight=>drawJet(c,g,e,s,reach,twilight?VOID_WATER:NORMAL_WATER));c.restore();
 }
}
