import {spawnParticleEffect} from '../src/particles.mjs';
import {wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {startHouseHorde} from '../src/homestead-board.mjs';
import {initializeTacticalEnemy} from '../src/combat-tactics-state.mjs';
import {creatures} from '../src/definitions.mjs';
import {initializeAnaconda} from '../src/anaconda-body.mjs';

// The mausoleum entry opens an encounter. It has no enemy body or HP.
export const arenaKinds=()=>Object.keys(creatures).filter(k=>k!=='mausoleum');
// Either cycle a list of species or specify every count explicitly.
export function arenaRoster(spec,count){
 const groups=spec.split(',').map(token=>{
  const match=/^([\w-]+)(?::([1-9]\d*))?$/.exec(token.trim());
  if(!match||!arenaKinds().includes(match[1]))throw Error('Unknown creature or invalid count: '+token);
  return {kind:match[1],n:Number(match[2]||0)};
 });
 if(groups.every(group=>!group.n)){
  if(groups.length>count)throw Error('More species than enemies');
  return Array.from({length:count},(_,i)=>groups[i%groups.length].kind);
 }
 if(groups.some(group=>!group.n)||groups.reduce((sum,g)=>sum+g.n,0)!==count)
  throw Error('Give each species a count totaling '+count);
 return groups.flatMap(({kind,n})=>Array(n).fill(kind));
}
export function spawnHorde(game,{count,mode,house,wide,roster},renderer){
 game.crowdStats={};
 const party=game.players;let actors=[],quest;
 if(house){
  const t=game.trainTest;t.finalGame={opened:true,cells:{},last:{},neighborhood:false};
  let result;
  if(count===0){
   const b=wildHomesteadBoardTable(t.design);
   result={ok:true,quest:{home:{x:b.x+b.w/2,y:b.y+b.h/2},horde:{wave:0,sent:0},group:-1}};
  }else if(mode==='waves'){
   const ctx=window.wildboundPolishTest;
   ctx.pause(undefined,'keyboard');
   document.getElementById('pause-dev').click();
   const menu=document.querySelector('.game-debug-console');
   const select=menu.querySelector('[data-debug="zombie-count"]');
   if([...select.options].map(o=>o.value).join()!=='10,25,50,75,100')throw Error('Missing house presets');
   select.value=String(count);menu.querySelector('[data-debug="zombie-siege"]').click();
   const q=t.homesteadBoard?.quests?.find(q=>q.horde);
   result={ok:!!q,quest:q,message:'Console spawn failed'};
   menu.querySelector('.debug-close').click();ctx.resume();
  }else result=startHouseHorde(game,party[0].id,count,true);
  if(!result.ok)throw Error(result.message);
  quest=result.quest;
  if(wide)renderer.hordeCamera={...quest.home,zoom:.46};
  actors=game.enemies.filter(e=>e.group===quest.group);
 }else{
 const kinds=roster?arenaRoster(roster,count):null;
 if(kinds&&wide){
  renderer.hordeCamera={x:party[0].x,y:party[0].y,zoom:.75};
  Object.assign(renderer.camera,renderer.hordeCamera);
 }
 let lantern=false;
 const members=new Map();
 game.enemies=[];
 for(let i=0;i<count;i++){
  const p=party[i%party.length], angle=i*2.399963, radius=42+Math.sqrt(i/count)*Math.min(340,Math.max(170,Math.sqrt(count)*18));
  const kind=kinds?.[i]??(mode==='mixed'?['archer','skeleton','spider','beetle'][i%4]:mode==='attack'?'archer':'skeleton');
  const e={id:game.nextId++,group:777,kind,sprite:kind,x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius,
    hp:200,maxHp:200,speed:55,damage:8,state:'hunt',timer:0,cooldown:mode==='attack'?0:i%15/15,step:0,
    faceX:1,faceY:0,orbit:i%2?1:-1,temperament:'bold',tacticTime:1,flash:0};
  if(kinds){
   const {hp,speed,damage}=creatures[kind].stats;
   Object.assign(e,{hp,maxHp:hp,speed,damage,skin:kind,dx:0,dy:0,attackX:0,attackY:0,spawnReadyAt:game.time});
   const member=members.get(kind)||0;
   lantern=game.initializeEncounterEnemy(e,i,member,lantern);
   members.set(kind,member+1);
   if(kind==='anaconda')initializeAnaconda(e,game);
  }else{game.configureCreature(e,false);initializeTacticalEnemy(e);}
  game.enemies.push(e);actors.push(e);
 }
 }
 return {
  step(n){
   if(quest&&actors.length<quest.horde.sent)actors=game.enemies.filter(e=>e.group===quest.group);
   for(const p of party)p.hp=p.maxHp;
   // Sustain the requested load during profiling, without resurrecting kills.
   if(roster)for(const e of actors)if(e.hp>0)e.hp=e.maxHp;
   if(mode==='burst'&&n%15===1)for(const e of actors)spawnParticleEffect(game,'blade-spark',e.x,e.y-12,e.id);
  },
  done(){return quest?.horde.sent===count;},
  stats(){
   const views=renderer.splitViews?.length>1?[...renderer.splitRenderers.values()]:[renderer];
   const active=new Set(game.enemies),living=actors.filter(e=>e.hp>0&&active.has(e));
   return {composition:Object.fromEntries(membersFor(living)),sheetHits:renderer.animator.siegeHits,misses:renderer.animator.zombieMisses,wave:quest?.horde.wave,arrived:quest?.horde.sent,alive:living.length,
    visible:living.filter(e=>views.some(v=>v.visible(e,v.viewport.w,v.viewport.h,0))).length,
    moving:actors.filter(e=>e.moving).length,states:[...new Set(actors.map(e=>e.state))],...game.crowdStats};
  }
 };
}
function membersFor(actors){
 const counts=new Map();
 for(const a of actors)counts.set(a.kind,(counts.get(a.kind)||0)+1);
 return counts;
}
