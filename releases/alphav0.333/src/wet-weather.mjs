import {elementalVariant} from './elemental-spirit-motion.mjs';
import {waterAt} from './environment.mjs';
import {actorCanTouchWater,actorWaterContact} from './actor-water-contact.mjs';
import {terrainHash} from './world.mjs';
import {waterDreamSources,waterSourceContains} from './water-reality-visual.mjs';
const states=new WeakMap();
export const WET_ACTOR_SECONDS=4;
export function clearWetWeather(g){states.delete(g);}
export const rainActive=g=>['monsoon','thunderstorm'].includes(g.weather?.type);
export function weatherIntensity(g){
 const w=g.weather;if(!w)return 0;
 const life=Math.max(0,w.life??0),duration=Math.max(life,w.duration||45),elapsed=Math.max(0,duration-life);
 const fade=Math.min(1,elapsed/2.5,life/3.5),t=g.time||0;
 const gust=.78+.15*Math.sin(t*.31+(g.seed||0)*.0007)+.07*Math.sin(t*.83);
 return Math.max(0,Math.min(1,(w.intensity||1)/1.4*gust*fade));
}
export function sheltered(g,a){return !!a.room||(g.house?.floors||[]).some(f=>a.x>=f.x&&a.x<f.x+f.w&&a.y>=f.y&&a.y<f.y+f.h);}
export function rainExposed(g,a){return rainActive(g)&&!sheltered(g,a);}
export function wetWeatherState(g){let s=states.get(g);if(!s||s.seed!==g.seed||s.terrain!==g.terrain){s={seed:g.seed,terrain:g.terrain,actors:new WeakMap(),drops:[],puddles:[],elementalPuddles:[],elementalTravel:new WeakMap(),timer:0};states.set(g,s);}return s;}
export function actorWet(g,actor){
 const state=states.get(g);
 return state?.seed===g.seed&&state?.terrain===g.terrain&&state?.actors.get(actor)?.wet>0;
}
export function inRainPuddle(g,x,y){
 const s=states.get(g);
 return !!s&&s.seed===g.seed&&s.terrain===g.terrain&&s.puddles.some(p=>Math.hypot(x-p.x,(y-p.y)*1.6)<p.radius*Math.min(1,p.life/15));
}
export function tickWetWeather(g,dt){
 const s=wetWeatherState(g),raining=rainActive(g);s.timer-=dt;
 if(raining&&s.timer<=0){s.timer=.35;
  for(let n=0;n<8;n++){
   const i=Math.floor((g.time||0)*20)+n,x=64+terrainHash(i+(g.seed||0),31)*1472,y=64+terrainHash(i,74)*1472;
   if(!sheltered(g,{x,y})&&!['water','shallow'].includes(waterAt(g,x,y))&&!g.blocked?.(x,y,2,false,true,false,0))addPuddle(s,x,y);
  }

 }
 for(const puddle of s.puddles)puddle.life=raining?60:puddle.life-dt;
 s.puddles=s.puddles.filter(p=>p.life>0);
 for(const p of s.elementalPuddles)p.life-=dt;
 s.elementalPuddles=s.elementalPuddles.filter(p=>p.life>0);
 for(const a of [...(g.players||[]),...(g.enemies||[])]){
  if(a.hp<=0)continue;
  let state=s.actors.get(a);if(!state){state={wet:0,clock:0};s.actors.set(a,state);}
  const soaked=actorWaterContact(g,a)||rainExposed(g,a);
  state.wet=soaked?WET_ACTOR_SECONDS:Math.max(0,state.wet-dt);state.clock-=dt;
  if(!soaked&&state.wet>0&&state.clock<=0){state.clock=.13+(WET_ACTOR_SECONDS-state.wet)*.04;
   const seed=terrainHash(a.x+(g.time||0)*37,a.id||0);
   s.drops.push({x:(a.room?a.roomX:a.x)+(seed-.5)*12,y:(a.room?a.roomY:a.y)-6-seed*22,z:6+seed*22,vy:8,life:.65,room:a.room||null});
  }
  if(a.moving&&!a.room&&actorCanTouchWater(a)&&inRainPuddle(g,a.x,a.y)){
   state.splash=(state.splash||0)-dt;if(state.splash<=0){state.splash=.18;for(let n=0;n<3;n++)s.drops.push({x:a.x+(n-1)*3,y:a.y,z:0,vy:-20-n*5,life:.4,room:null});}
  }
 }
 for(const d of s.drops){d.life-=dt;d.vy+=110*dt;d.y+=d.vy*dt;}
 s.drops=s.drops.filter(d=>d.life>0).slice(-240);
}
function addPuddle(s,x,y){const key=Math.floor(x/40)+':'+Math.floor(y/40);if(s.puddles.some(p=>p.key===key))return;if(s.puddles.length>=160)return;s.puddles.push({key,x,y,radius:7+terrainHash(x,y)*9,life:60});}
const EL_PUDDLE_SECONDS=4.8,EL_PUDDLE_SPACING=17;
export function recordElementalMovement(g,e,x0,y0,x1,y1){
 if(e.kind!=='water_elemental'||elementalVariant(e,e.kind)!=='water_elemental'||e.hp<=0||e.jumpHeight>0||e.swimming)return;
 const d=Math.hypot(x1-x0,y1-y0);if(d<.01||d>100)return;
 const s=wetWeatherState(g),room=g.trainTest?.design.activeRoom||e.room||null,realm=!!g.trainTest?.activeTwilightReality;
 let q=s.elementalTravel.get(e);if(!q||q.room!==room||q.realm!==realm){q={rest:0,room,realm};s.elementalTravel.set(e,q);}
 for(let at=EL_PUDDLE_SPACING-q.rest;at<=d;at+=EL_PUDDLE_SPACING){
  const u=at/d,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,seed=(Math.sin(x*17.3+y*13.7)*43758.5)%1;
  if(s.elementalPuddles.length>=80)s.elementalPuddles.shift();
  s.elementalPuddles.push({x,y,room,realm,r:4+Math.abs(seed)*2,life:EL_PUDDLE_SECONDS});
 }
 q.rest=(q.rest+d)%EL_PUDDLE_SPACING;
}
export function drawElementalPuddles(c,g){
 const s=wetWeatherState(g),room=g.trainTest?.design.activeRoom||null,realm=!!g.trainTest?.activeTwilightReality;c.save();
 const alpha=c.globalAlpha;
 for(const p of s.elementalPuddles){if(p.room!==room||p.realm!==realm)continue;
  const f=Math.max(0,Math.min(1,p.life/1.9)),r=p.r*(.65+.35*f),x=Math.round(p.x),y=Math.round(p.y);
  c.globalAlpha=alpha*f*.68;c.fillStyle='#397d92';c.fillRect(Math.round(x-r*.7),y-2,Math.max(1,Math.round(r*1.4)),4);c.fillRect(Math.round(x-r),y-1,Math.max(1,Math.round(r*2)),2);
  c.globalAlpha=alpha*f*.68;c.fillStyle='#a0d8d7';c.fillRect(Math.round(x-r*.38),y-1,Math.max(1,Math.round(r*.7)),1);c.fillRect(Math.round(x+r*.25),y+1,1,1);
 }
 c.restore();
}
export function drawPuddles(c,g){const s=wetWeatherState(g);c.save();for(const p of s.puddles){const fade=Math.min(1,p.life/15);c.globalAlpha=fade*.55;c.fillStyle='#558f95';c.beginPath();c.ellipse(p.x,p.y,p.radius*fade,p.radius*.43*fade,0,0,Math.PI*2);c.fill();c.fillStyle='#badcda';c.fillRect(p.x-p.radius*.4,p.y-1,p.radius*.5*fade,1);}c.restore();drawElementalPuddles(c,g);}
export function drawWetDrips(c,g,room=null,owners){c.save();let lights;for(const d of wetWeatherState(g).drops){if((d.room||null)!==room)continue;c.globalAlpha=Math.min(.8,d.life*3);if(d.waterJet&&d.color)lights??=waterDreamSources(g,owners);c.fillStyle=d.waterJet&&lights?.some(s=>waterSourceContains(s,d.x,d.y))?'#b1e0dc':d.color||'#b1e0dc';c.fillRect(Math.round(d.x),Math.round(d.y),1,2);}c.restore();}
