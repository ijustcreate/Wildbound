import {wakeForestJimothy,forestJimothy} from './forest-jimothy.mjs';
import {FOREST_ENCOUNTERS,FOREST_SPIDER_BOSSES,ancientTarantulaIslet,forestAt,forestMargin,forestMainAt,forestMainMargin,forestTrailAt,forestMainTrailAt,forestMainTrailDistance} from './hogwarts-forest-layout.mjs';
import {daylight} from './night-cycle.mjs';
import {GHOST_EQUIPMENT} from './items.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
const PREFIX='forbidden-forest:',warn=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const forestEncounterKey=k=>String(k||'').startsWith(PREFIX);
export const forestEncounterTime=(g,when)=>when==='all'||(when==='dusk'?daylight(g)<.55:daylight(g)<.18);
export const forestNocturnalEnemy=e=>e.forestEncounterWhen&&e.forestEncounterWhen!=='all';
const offsets=[[0,0],[30,0],[-30,0],[0,30],[0,-30],[34,30],[-34,-30],[42,-28],[-42,28],[58,0],[0,58],[0,-58]];
function dressDementor(e,record){
 const hp=124,maxHp=124;
 Object.assign(e,{name:'Dementor',displayName:'Dementor',happinessDevourer:true,forestDementor:true,maxHp,hp:Math.min(maxHp,record?.hp??hp),damage:17,speed:55,
  appearance:{...DEFAULT_APPEARANCE,skin:'#26394e',shirt:'#252d3c',pants:'#17222e',shoes:'#111b2d',hair:'none',eyeColor:'#b8efff',build:'slim'},
  equipment:{head:'reaper_hood',chest:'warlock_robe',pants:'reaper_skirt',cape:'deaths_shroud'}});
}
function dressDarkSpirit(e,record){
 const hp=168;Object.assign(e,{name:'Dark Evil Spirit',displayName:'Dark Evil Spirit',forestDarkSpirit:true,maxHp:hp,hp:Math.min(hp,record?.hp??hp),damage:21,speed:63,
  appearance:{...DEFAULT_APPEARANCE,skin:'#24232f',shirt:'#262330',pants:'#1d1d29',shoes:'#12121b',hair:'none',eyeColor:'#fa384f',build:'slim'},
  equipment:{...GHOST_EQUIPMENT,cape:'deaths_shroud'}});
}
export function dressForestSpiderBoss(e,b,record){const hp=410;Object.assign(e,{kind:b.kind,skin:b.kind,name:b.name,displayName:b.name,forestGiant:true,forestBossSkin:b.skin,maxHp:hp,hp:Math.min(hp,record?.hp??hp),damage:24,speed:55,cooldown:1.4});}
function dressForestBird(e){Object.assign(e,{forestRaven:true,faction:'neutral',damage:0,state:'idle',speed:70,raven:{version:1,phase:'perch',phaseTime:0,height:0,flock:{id:'forest-raven:'+e.wildSpawnKey}}});}
export function wakeForbiddenForest(g,t,anchors,live,active,limits,fixedPlacement,spawn){
 if(t.design.activeRoom||!anchors.some(p=>forestAt(p.x,p.y,180)))return 0;
 const realm=t.activeTwilightReality?'void':'ordinary',runtime=warn.get(t)||new Map();warn.set(t,runtime);
 const saved=t.wildBiomeSpawns??={};let count=0;
 // Authored encounters consume normal enemy budgets, and don't wake outside
 // this island grove. Door paths and the safe school return stay unguarded.
 for(const event of FOREST_ENCOUNTERS){
  const group=PREFIX+event.id,token=realm+':'+group,near=anchors.filter(p=>distance(p,event.center)<event.center.r+115&&!forestMainTrailAt(p.x,p.y,12)&&(!event.boss||event.boss.skin!=='ancient-tarantula'||ancientTarantulaIslet(p.x,p.y)));
  if(!near.length||!forestEncounterTime(g,event.when)){runtime.delete(token);continue;}
  const due=event.members.map((m,i)=>({...m,key:group+':'+(m.keyIndex??i)})).filter(m=>!active.has(m.key)&&!(saved[m.key]?.defeatedAt!=null&&t.time-saved[m.key].defeatedAt<480));
  if(!due.length){runtime.delete(token);continue;}
  if(live.length>=limits.maxLive||live.filter(e=>forestEncounterKey(e.wildSpawnKey)&&distance(e,event.center)<420).length>=6)continue;
  const fresh=!due.some(m=>saved[m.key]?.home)&&!live.some(e=>e.group===group);
  if(fresh&&!runtime.has(token)){
   runtime.set(token,t.time+1.45);t.notice=event.notice;t.noticeUntil=t.time+4;
   g.onSound?.(event.id==='silkwood'?'web':'magic',event.center);
   g.effects?.push({x:event.center.x,y:event.center.y-18,text:event.center.name,color:'#cbded3',life:2.2});continue;
  }
  if((runtime.get(token)||0)>t.time)continue;
  const plan={key:group,biome:'forest',nest:event.id==='silkwood'||event.id==='grand-silk'||event.boss?.skin==='widow'};
  for(const member of due){
   if(count>=2||live.length>=limits.maxLive||live.filter(e=>distance(e,event.center)<500).length>=limits.maxLocal)break;
   const record=saved[member.key],base={x:member.at[0],y:member.at[1]},positions=event.boss?[base]:record?.home?[record.home]:offsets.map(([dx,dy])=>({x:base.x+dx,y:base.y+dy}));
   for(const point of positions){
    if((event.boss?.skin==='ancient-tarantula'?forestMargin(point.x,point.y):forestMainMargin(point.x,point.y))<30||forestTrailAt(point.x,point.y,12)||forestMainTrailDistance(point.x,point.y)<65||distance(point,event.center)>event.center.r+64||near.some(p=>distance(p,point)<74)||!near.some(p=>distance(p,point)<425))continue;
    if(!fixedPlacement(g,t,plan,member,point,live,!!record?.home))continue;
    const e=spawn(g,plan,member,point,record);if(!e)continue;
    e.forestEncounterWhen=event.when;
    if(member.dementor)dressDementor(e,record);
    if(member.darkSpirit)dressDarkSpirit(e,record);
    if(member.giant&&event.boss)dressForestSpiderBoss(e,event.boss,record);
    if(member.bird)dressForestBird(e);
    if(member.rise&&!record?.home){e.state='emerging';e.graveEmergence={elapsed:0,duration:2.4,origin:{x:point.x,y:point.y,groundY:point.y+14,plotId:member.key}};}
    if(plan.nest){e.nestX=event.center.x;e.nestY=event.center.y;}
    saved[member.key]={home:{x:point.x,y:point.y},...(record?.hp!=null?{hp:e.hp}:{}),...(e.kind==='spider_egg'?{hatchIn:e.hatchIn}:member.kind==='spider_egg'&&e.kind==='baby_spider'?{hatched:true}:{})};
    live.push(e);active.add(member.key);count++;break;
   }
  }
 }
 if(count<2)count+=wakeForestJimothy(g,t,anchors,live,active,limits,fixedPlacement,spawn);
 if(count)g.persist?.();
 return count;
}

// Guards are territorial. The through trail is a recognizable safe approach
// for an explorer who has not crossed a side trail or attacked a guard.
// Once aware of an intruder, retain pursuit across the route until they
// actually escape the clearing's bounded territory; no instant safe tile exploit.
export function forestGuardCanTarget(g,enemy,p,{retaliating=false}={}){
 if(!forestEncounterKey(enemy.wildSpawnKey))return true;
 if(enemy.forestRaven||forestJimothy(enemy))return false;
 if(enemy.forestBossSkin==='ancient-tarantula'&&!ancientTarantulaIslet(p.x,p.y))return false;
 const event=FOREST_ENCOUNTERS.find(a=>PREFIX+a.id===enemy.group);if(!event)return false;
 const prior=enemy.wildAwareOf?.includes(p.id),pursuit=retaliating||prior;
 const centerRange=event.center.r+(pursuit?155:72),homeRange=pursuit?270:180;
 if(distance(p,event.center)>centerRange||Math.hypot(p.x-enemy.homeX,p.y-enemy.homeY)>homeRange)return false;
 if(forestMainTrailAt(p.x,p.y,10)&&!pursuit)return distance(p,enemy)<30;
 return distance(p,enemy)<(pursuit?220:145);
}
