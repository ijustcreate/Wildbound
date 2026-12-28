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
export function wetWeatherState(g){let s=states.get(g);if(!s||s.seed!==g.seed||s.terrain!==g.terrain){s={seed:g.seed,terrain:g.terrain,actors:new WeakMap(),drops:[],puddles:[],timer:0};states.set(g,s);}return s;}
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
export function drawPuddles(c,g){const s=wetWeatherState(g);c.save();for(const p of s.puddles){const fade=Math.min(1,p.life/15);c.globalAlpha=fade*.55;c.fillStyle='#558f95';c.beginPath();c.ellipse(p.x,p.y,p.radius*fade,p.radius*.43*fade,0,0,Math.PI*2);c.fill();c.fillStyle='#badcda';c.fillRect(p.x-p.radius*.4,p.y-1,p.radius*.5*fade,1);}c.restore();}
export function drawWetDrips(c,g,room=null,owners){c.save();let lights;for(const d of wetWeatherState(g).drops){if((d.room||null)!==room)continue;c.globalAlpha=Math.min(.8,d.life*3);if(d.waterJet&&d.color)lights??=waterDreamSources(g,owners);c.fillStyle=d.waterJet&&lights?.some(s=>waterSourceContains(s,d.x,d.y))?'#b1e0dc':d.color||'#b1e0dc';c.fillRect(Math.round(d.x),Math.round(d.y),1,2);}c.restore();}
