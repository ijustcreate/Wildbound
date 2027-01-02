import {onCourt} from './maple-court.mjs';
import {DAY_LENGTH} from './night-cycle.mjs';
import {WILDS_OVERLOOK,overlookSnowCoverage} from './overlook-maze-layout.mjs';
import {inBayouGoblinHut} from './bayou-goblin-hut-layout.mjs';
import {wildHash,wildLandsGround} from './wild-lands-world.mjs';

export const WILD_RAIN_SECONDS=120;
export const WILD_RAIN_CHANCE=.2;
const intervals=[[0,240],[300,450]];
const regionSalt={forest:32783,swamp:94141};
const clamp=value=>Math.max(0,Math.min(1,value));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t);};
const clear=Object.freeze({rain:0,snow:0});

// Sky time and the world seed are checkpointed. A storm stays on its original
// schedule across a save, a biome crossing or a second player's arrival.
export function wildRainWindow(seed,day,biome,phase){
 const salt=regionSalt[biome],interval=intervals[phase];
 if(!salt||!interval)return null;
 const key=day*2+phase;
 if(wildHash((seed||0)^salt,key)>=WILD_RAIN_CHANCE)return null;
 const [first,last]=interval;
 const start=day*DAY_LENGTH+first+(last-first-WILD_RAIN_SECONDS)*wildHash((seed||0)^salt,key+51473);
 return {start,end:start+WILD_RAIN_SECONDS};
}

export function wildRainIntensity(g,biome){
 const time=g.sky?.elapsed||0,day=Math.floor(time/DAY_LENGTH),phase=time-day*DAY_LENGTH>=300?1:0;
 const storm=wildRainWindow(g.seed,day,biome,phase);
 if(!storm||time<storm.start||time>=storm.end)return 0;
 return ease((time-storm.start)/26)*ease((storm.end-time)/35);
}

export function wildCloudCover(g,biome){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview)return 0;
 const elapsed=g.sky?.elapsed||0;
 const interval=elapsed/230,band=Math.floor(interval),phase=ease(interval-band);
 const salt=({forest:15901,swamp:32232,ice:52333,jungle:97342,graveyard:2381,beach:98984,mountain:17823,house:21141})[biome]||74453;
 const frequency=({forest:.62,swamp:.81,ice:.72,jungle:.67,graveyard:.59,beach:.42,mountain:.48,house:.43})[biome]||.42;
 const cover=slot=>{
  const v=wildHash((g.seed||0)^salt,slot);
  return v<frequency?.22+.55*(1-v/frequency):0;
 };
 const base=cover(band)*(1-phase)+cover(band+1)*phase;
 return Math.max(base,wildRainIntensity(g,biome)*.94);
}

export function wildWeatherAt(g,p){
 const t=g.trainTest,d=t?.design;
 if(!p||p.hp<=0||p.room||p.houseInterior||p.trainRide||p.pirateRide?.level==='hold'||!d?.wildLands||
  d.activeRoom||t.wildLandsOverview||inBayouGoblinHut(p.x,p.y))return clear;
 const local=t.homesteadBoard?.quests?.find(q=>!q.done&&q.card.weather&&Math.hypot(p.x-q.x,p.y-q.y)<480);
 if(local)return local.card.weather==='snow'?{snow:.96,rain:0}:{snow:0,rain:.96};
 const cover=overlookSnowCoverage(WILDS_OVERLOOK,p.x,p.y);
 const biome=onCourt(t)?'forest':wildLandsGround(d,p.x,p.y);
 if(cover>=.45||biome==='ice')return {rain:0,snow:biome==='ice' ? .68 : .39+cover*.27};
 return {rain:wildRainIntensity(g,biome),snow:0};
}

export function easeWildWeather(current,target,dt){
 const step=Math.min(.2,Math.max(0,dt||0));
 const approach=(from,to)=>{
  const max=step/(to>from ? .75 : 1.8);
  return Math.abs(to-from)<=max?to:from+Math.sign(to-from)*max;
 };
 return {rain:approach(current.rain,target.rain),snow:approach(current.snow,target.snow)};
}
