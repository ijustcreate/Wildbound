import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildsDuelGame,WILDS_DUEL_FIGHTERS} from '../src/felix-arcade-wilds-duel.mjs';
const frames=(g,n,v={})=>{for(let i=0;i<n;i++)g.update(1/60,v)};
function pilot(s,player,last){
 const [a,b]=[s.fighters[player],s.fighters[1-player]],d=Math.abs(a.x-b.x),face=Math.sign(b.x-a.x),danger=b.attack&&d<45;
 let x=0,y=0,action=false,secondary=false;
 if(danger&&b.attack.t<.13){x=-face;y=b.attack.kind==='low'?1:0}
 else if(d>30)x=face;
 else if(!a.attack&&a.stun<=0){if(a.energy>=30&&d>24){secondary=!last.b;x=face;}else action=!last.a}
 last.a=action;last.b=secondary;return {x,y,action,secondary};
}
test('character selection and accepted second controller are independent',()=>{
 const g=createWildsDuelGame();assert.equal(g.getState().players,1);assert.equal(g.setPlayerCount(2),true);
 g.update(.1,{x:1,p2:{x:-1}});assert.deepEqual(g.getState().selection,[1,0]);assert.equal(g.setPlayerCount(3),false);
 g.update(.1,{});g.update(.1,{x:1,p2:{x:1}});assert.deepEqual(g.getState().selection,[2,1]);assert.equal(WILDS_DUEL_FIGHTERS.length,6);
 g.start();assert.equal(g.setPlayerCount(1),false);frames(g,120);const before=g.inspect().fighters;
 frames(g,30,{x:-1,p2:{x:-1}});const after=g.inspect().fighters;
 assert.ok(after[0].x<before[0].x&&after[1].x<before[1].x);
 frames(g,10,{p2:{y:-1}});assert.ok(g.inspect().fighters[1].y<181);assert.equal(g.inspect().fighters[0].y,181);
});
test('controller two can take actual rounds and win with player one idle',()=>{
 const g=createWildsDuelGame({players:2});g.start();let last={},rounds=new Set(),hit=false,projectile=false;
 for(let i=0;i<60*200&&g.getState().mode==='playing';i++){
  let s=g.inspect();rounds.add(s.state.round);hit ||= s.hitstop>0;projectile ||= !!s.shots.length;
  g.update(1/60,{p2:pilot(s,1,last)});
 }
 assert.equal(g.getState().winner,1);assert.equal(g.getState().mode,'lost');assert.deepEqual(g.getState().wins,[0,2]);assert.equal(rounds.size,2);assert.ok(hit);
});
test('single-player CPU match is winnable with normal guard and directional attacks',()=>{
 let result=[];const g=createWildsDuelGame({onHighScore:s=>result.push(s)});g.start();let last={},guard=false,cpuGuard=false,cpuSpecial=false,retreat=false;
 for(let i=0;i<60*200&&g.getState().mode==='playing';i++){
  const s=g.inspect();guard ||= s.fighters[0].guard;cpuGuard ||= s.fighters[1].guard;cpuSpecial ||= s.fighters[1].attack?.kind==='special';retreat ||= ['retreat','reset-spacing'].includes(s.aiPlan);g.update(1/60,pilot(s,0,last));
 }
 assert.equal(g.getState().mode,'won');assert.equal(g.getState().wins[0],2);assert.ok(g.getState().wins[1]<2);assert.ok(guard&&cpuGuard&&cpuSpecial&&retreat);assert.ok(g.getState().score>=4000);assert.equal(result.length,1);
 let score=g.getState().highScore;g.restart();assert.equal(g.getState().highScore,score);assert.deepEqual(g.getState().wins,[0,0]);
});
test('pause/rematch/dispose and seeded replay',()=>{
 const a=createWildsDuelGame({seed:123,players:2}),b=createWildsDuelGame({seed:123,players:2});a.start();b.start();
 for(let i=0;i<240;i++){const v={x:Math.sin(i/30),action:i%9===0,p2:{x:-Math.sin(i/30),secondary:i%20===0}};a.update(1/60,v);b.update(1/60,v)}
 assert.deepEqual(a.inspect(),b.inspect());a.setPaused();const before=a.inspect();frames(a,30,{x:1,p2:{x:-1}});assert.deepEqual(a.inspect(),before);assert.equal(a.setPaused(false),true);assert.equal(a.dispose(),true);assert.equal(a.start(),false);
});
test('idle 2P timer draws and replays rather than inventing winner',()=>{
 const g=createWildsDuelGame({players:2});g.start();frames(g,60*64);assert.equal(g.getState().round,1);assert.deepEqual(g.getState().wins,[0,0]);assert.equal(g.getState().mode,'playing');
});
test('double-tap dash, independent scores, and player-specific saved session restore',()=>{
 const g=createWildsDuelGame({players:2,seed:123});g.start();frames(g,110);
 frames(g,1,{x:1});frames(g,2,{});frames(g,1,{x:1});assert.ok(g.inspect().fighters[0].dash>0);assert.equal(g.inspect().fighters[1].dash,0);
 const save=JSON.parse(JSON.stringify(g.exportSave()));const clone=createWildsDuelGame({players:2,seed:123});assert.ok(clone.importSave(save));assert.deepEqual(clone.inspect(),g.inspect());
 const solo=createWildsDuelGame({players:1,seed:123});assert.equal(solo.importSave(save),false);assert.equal(solo.getState().mode,'title');
 for(let i=0;i<200;i++){const input={x:i%50<25?1:0,action:i%8===0,p2:{x:-1,secondary:i%19===0}};g.update(1/60,input);clone.update(1/60,input);}assert.deepEqual(clone.inspect(),g.inspect());
 assert.equal(clone.importSave({...save,arena:99}),false);
 const close=g.exportSave();close.phase='fight';close.hitstop=0;for(const [i,x] of [[0,150],[1,180]])Object.assign(close.fighters[i],{x,y:181,vx:0,vy:0,stun:0,blockstun:0,knockdown:0,wakeInv:0,landRecovery:0,guard:false,attack:null,lastAttack:null,buffer:null,bufferTime:0,dirs:[]});assert(g.importSave(close));g.update(1/60,{p2:{attack:'light'}});frames(g,12);assert.ok(g.getState().playerScores[1]>0);
});
test('new round uses the next distinct stage',()=>{
 const g=createWildsDuelGame({players:2});g.start();const before=g.getState().arena;let last={};for(let i=0;i<15000&&g.getState().round===1;i++)g.update(1/60,{p2:pilot(g.inspect(),1,last)});
 assert.equal(g.getState().round,2);assert.equal(g.getState().arena,(before+1)%3);
});

test('seven explicit buttons offer distinct attack frame data, directional variants and energy special',()=>{
 const seen=[];
 for(const kind of ['light','medium','heavy','lightKick','mediumKick','heavyKick','special']){
  const g=createWildsDuelGame({players:2});g.start();frames(g,110);g.update(1/60,{attack:kind});const a=g.inspect().fighters[0].attack;assert.equal(a.kind,kind);seen.push([a.def.total,a.def.reach,a.def.start].join(','));
 }
 assert.equal(new Set(seen).size,7);
 const g=createWildsDuelGame({players:2});g.start();frames(g,110);g.update(1/60,{y:1,attack:'lightKick',p2:{y:1,attack:'heavy'}});assert.equal(g.inspect().fighters[0].attack.kind,'low');assert.equal(g.inspect().fighters[1].attack.kind,'uppercut');
 frames(g,60);g.update(1/60,{y:-1,attack:'heavyKick'});assert.equal(g.inspect().fighters[0].attack.kind,'airHeavyKick');
});
test('six-card grid selects independent fighters and a specified opening stage',()=>{
 const g=createWildsDuelGame({players:2});assert.equal(g.selectFighterAt(300,145,0),true);assert.equal(g.getState().selection[0],5);g.selectFighterAt(140,65,1);assert.equal(g.getState().selection[1],1);
 assert.equal(g.getState().stageName,'RANDOM');g.cycleStage();g.cycleStage();g.start();assert.equal(g.getState().arenaName,'IRONWOOD COURTYARD');assert.equal(g.inspect().fighters[0].cfg.id,'golem');
});