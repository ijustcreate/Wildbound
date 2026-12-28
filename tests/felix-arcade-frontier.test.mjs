import test from 'node:test';
import assert from 'node:assert/strict';
import {createLegendaryFrontierGame,FRONTIER_CARDS,FRONTIER_UNITS,FRONTIER_STAGES} from '../src/felix-arcade-legendary-frontier.mjs';
import {FRONTIER_SOUND_IDS,frontierSoundBuffer,createFrontierEffects} from '../src/felix-arcade-frontier-audio.mjs';
import {ARCADE_GAMES,arcadeResumable} from '../src/felix-arcade-persistence.mjs';
const tick=(g,seconds,input={})=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.update(1/60,input)};
const tap=(g,x,y)=>g.update(.05,{pointerTap:true,pointerX:x,pointerY:y});
const buy=(g,i,l)=>{tap(g,3+76*i+10,190);tap(g,150,67+42*l)};
test('registered original ten-stage campaign, boss every two, five functional troop roles',()=>{
 assert.equal(FRONTIER_STAGES.length,10);
 assert.deepEqual(FRONTIER_STAGES.flatMap((s,i)=>s.boss?[i+1]:[]),[2,4,6,8,10]);
 assert.equal(new Set(FRONTIER_STAGES.filter(s=>s.boss).map(s=>s.boss)).size,5);
 assert.equal(FRONTIER_CARDS.length,5);assert.equal(new Set(FRONTIER_CARDS.map(id=>FRONTIER_UNITS[id].role)).size,5);
 assert(ARCADE_GAMES.some(g=>g.gameId==='legendary-frontier'));
});
test('actual controller A deploy, directional selection, X harvest, mining and cooldown do not mint duplicate ore',()=>{
 const sounds=[],g=createLegendaryFrontierGame({seed:9,onSound:id=>sounds.push(id)});g.start();
 const initial=g.inspect();g.update(1/60,{action:true});assert(g.inspect().units.some(u=>u.type==='scout'&&u.lane===1));assert(g.inspect().ore<initial.ore);
 g.update(1/60,{});g.update(1/60,{x:-1,y:-1});assert.equal(g.getState().selection,4);assert.equal(g.getState().lane,0);
 tick(g,.5);g.update(.05,{action:true});assert(g.inspect().units.some(u=>u.type==='miner'&&u.lane===0));
 g.update(.05,{});const before=g.inspect().ore;g.update(.05,{secondary:true});assert(g.inspect().ore-before>10);
 const h=g.inspect().ore;tick(g,.5,{secondary:true});assert(g.inspect().ore-h<3);
 tick(g,7);assert(sounds.filter(id=>id==='gather').length>=2,'manual ore + genuine miner delivery');
 const count=g.inspect().units.filter(u=>u.type==='miner'&&u.lane===0).length;buy(g,4,0);assert.equal(g.inspect().units.filter(u=>u.type==='miner'&&u.lane===0).length,count);
});
test('save snapshots rehydrate exactly, preserve mine cargo and active troops, rejected invalid save is nonmutating',()=>{
 const a=createLegendaryFrontierGame({seed:88});a.start();buy(a,4,0);tick(a,.5);buy(a,1,1);tick(a,2);buy(a,2,2);tick(a,6);const snap=a.exportSave();
 assert(arcadeResumable('legendary-frontier',snap,a.validateSave));const b=createLegendaryFrontierGame({seed:1});assert(b.importSave(snap));assert.deepEqual(b.exportSave(),snap);
 const bad=structuredClone(snap);bad.units[0].hp=99999;assert.equal(b.importSave(bad),false);assert.deepEqual(b.exportSave(),snap);
 tick(a,3);tick(b,3);assert.deepEqual(a.exportSave(),b.exportSave());assert(a.setPaused());const still=a.inspect();tick(a,2);assert.deepEqual(a.inspect(),still);assert(a.setPaused(false));
});
test('actual idle player loses defended keep, while a tactical control-only pilot completes ten levels and every boss',()=>{
 const idle=createLegendaryFrontierGame({seed:4321});idle.start();for(let i=0;i<1200&&idle.getState().mode==='playing';i++)idle.update(.15,{});assert.equal(idle.getState().mode,'lost');
 const g=createLegendaryFrontierGame({seed:4321}),log=[];g.start();let max=220;
 for(let t=0;t<max*10*10&&g.getState().mode==='playing';t++){
  let state=g.inspect(),s=state.state;
  if(s.phase==='between'){log.push({stage:s.stage,time:s.time,hp:s.hp,score:s.score,boss:state.bossDefeated});g.update(.05,{});g.update(.05,{action:true});continue;}
  if(t%4===0){
   const candidates=[0,1,2].filter(i=>state.gatherCd[i]<=0&&state.mineStock[i]>=9);if(candidates.length)tap(g,82,67+42*candidates[0]);
   state=g.inspect();s=state.state;
   const miners=state.units.filter(u=>u.side===1&&u.type==='miner'),mineLane=[0,1,2].find(l=>!miners.some(u=>u.lane===l)&&state.elapsed<14);
   const allyCounts=[0,1,2].map(l=>state.units.filter(u=>u.side===1&&u.type!=='miner'&&u.lane===l).length);
   const enemyCounts=[0,1,2].map(l=>state.units.filter(u=>u.side===-1&&u.lane===l).reduce((a,u)=>a+(u.boss?3:1),0));
   const distance=[0,1,2].map(l=>Math.min(400,...state.units.filter(u=>u.side===-1&&u.lane===l).map(u=>u.x)));
   const room=[0,1,2].filter(l=>!state.units.some(u=>u.side===1&&u.lane===l&&u.x<50));
   const priority=l=>(enemyCounts[l]-allyCounts[l])*.8+(distance[l]<120?(120-distance[l])*.13:0)+(state.bossSpawned&&!state.bossDefeated&&state.bossLane===l?2:0);
   let l=(room.length?room:[0,1,2]).sort((a,b)=>priority(b)-priority(a))[0],card;
   if(mineLane!=null&&state.ore>=24){card=4;l=mineLane;}else{
    const friends=state.units.filter(u=>u.side===1&&u.lane===l&&u.type!=='miner');
    if(friends.filter(u=>u.type==='guard').length<1+(enemyCounts[l]>=3?1:0)&&state.ore>=42)card=1;
    else if(friends.filter(u=>u.type==='archer').length<2&&state.ore>=38)card=2;
    else if(state.ore>=65&&enemyCounts[l]>=2)card=3;
    else if(state.ore>=25)card=0;
    if(card==null)continue;
   }
   buy(g,card,l);
  }
  g.update(.1,{});assert(state.elapsed<max,'sector timeout '+state.state.stage);
 }
 const end=g.inspect();log.push({stage:end.state.stage,time:end.elapsed,hp:end.home,score:end.state.score,boss:end.bossDefeated});
 assert.equal(end.state.mode,'won');assert.equal(end.state.stage,10);assert.equal(end.state.highScore,end.state.score);
 assert.deepEqual(log.map(v=>v.stage),[1,2,3,4,5,6,7,8,9,10]);assert.deepEqual(log.filter(v=>v.boss).map(v=>v.stage),[2,4,6,8,10]);console.log('Campaign:',JSON.stringify(log));
});
test('original distinct nonmusical one-shot foley is bounded and honors mixer, throttle, voice stop',()=>{
 const ctx={sampleRate:22050,createBuffer(ch,n){const a=new Float32Array(n);return{getChannelData:()=>a}},currentTime:1,state:'running',createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}}},createGain(){return {gain:{value:0},connect(){},disconnect(){}}}};
 const signatures=FRONTIER_SOUND_IDS.map(id=>{const a=frontierSoundBuffer(ctx,id).getChannelData(0);assert(a.length>100&&a.length<22050);assert(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=.91));return Array.from(a.slice(Math.floor(a.length/3),Math.floor(a.length/3)+10)).join(',')});
 assert.equal(new Set(signatures).size,FRONTIER_SOUND_IDS.length);
 const mixer={ctx,enabled:true,pageActive:true,settings:{master:1,sfx:1},buses:{sfx:{}}},play=createFrontierEffects(()=>mixer);
 assert(play('gather'));assert.equal(play('gather'),false);ctx.currentTime+=.25;assert(play('gather'));mixer.settings.sfx=0;assert.equal(play('deploy'),false);mixer.settings.sfx=1;assert(play('deploy'));assert(play('stop'));
});
