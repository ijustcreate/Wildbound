import test from 'node:test';
import assert from 'node:assert/strict';
import {createEmberVanguardGame,EMBER_HEIGHT} from '../src/felix-arcade-ember-vanguard.mjs';
import {emberLevel} from '../src/felix-arcade-ember-levels.mjs';

// An isolated, valid stage-three checkpoint on the penultimate ledge before
// the last pre-boss ledge. Use ordinary jump controls for all further travel.
const resumeClimb=(y=183,camY=116)=>{
 const g=createEmberVanguardGame({seed:43});
 g.start();const s=g.exportSave();
 Object.assign(s,{stage:3,phase:'explore',camX:0,camY,checkpointX:188,checkpointY:y,stageTime:10,enemies:[],pods:[],loot:[],effects:[],shots:[],hostiles:[],boss:null});
 Object.assign(s.player,{x:188,y,vx:0,vy:0,grounded:true,inv:0});
 assert.equal(g.importSave(s),true);g.setPaused(false);return g;
};
const step=(g,input={})=>g.update(1/60,input);
test('Silkfall actual jumps follow the final ledge, Matriarch entrance and boss platform below the HUD',()=>{
 const g=resumeClimb();let landed=false,seenBoss=false,minY=Infinity;
 for(let i=0;i<66;i++){
  step(g,{secondary:i===0});
  const {player:p,boss:b,camY,camX}=g.inspect();
  assert.equal(camX,0);
  const y=p.y-camY;assert.ok(y>=74&&y<EMBER_HEIGHT,`hero feet beyond safe play area: ${JSON.stringify({p:p.y,y,camY})}`); // 29px hero + 45px boss HUD.
  minY=Math.min(minY,y);
  if(b){
   seenBoss=true;assert.ok(b.y-camY-59>=45,'Matriarch sprite intersects boss status HUD');
   assert.ok(b.y-camY<EMBER_HEIGHT);
  }
  if(p.grounded&&p.y===132)landed=true;
 }
 assert.ok(landed&&seenBoss);
 assert.equal(g.inspect().camY,0);
 // Jump during the boss encounter too: complete apex, safe visible flight.
 let apex=Infinity;for(let i=0;i<66;i++){
  step(g,{secondary:i===0});
  const {player:p,camY}=g.inspect();
  apex=Math.min(apex,p.y-camY);assert.ok(p.y-camY>=74);
 }
 assert.ok(apex<90,'expected actual jump apex');assert.ok(minY<132);
});
test('legacy Silkfall boss save fixes stale camera immediately and restarts with nonnegative camera',()=>{
 const g=resumeClimb();for(let i=0;i<66;i++)step(g,{secondary:i===0});
 const s=g.exportSave();assert.ok(s.boss);
 s.camY=116;const other=createEmberVanguardGame();
 assert.equal(other.importSave(s),true);
 assert.equal(other.inspect().camY,0);
 assert.equal(other.inspect().player.y,132);
 // Defeat the fragile test hero through an ordinary hostile projectile then
 // check camera normalization during checkpoint respawn.
 const legacy=other.exportSave();legacy.player.hp=1;legacy.player.inv=0;legacy.hostiles=[{x:188,y:120,vx:0,vy:0,t:1}];
 assert.equal(other.importSave(legacy),true);other.setPaused(false);step(other);
 const d=other.inspect();assert.equal(d.lives,legacy.lives-1);assert.equal(d.player.y,132);assert.equal(d.camY,0);
 assert.equal(other.getState().phase,'boss');
});
test('climb remains monotone during descent, preserves checkpoint and opening viewport',()=>{
 const lev=emberLevel(3),g=resumeClimb(lev.floor,lev.floor-176);
 assert.equal(g.inspect().camY,lev.floor-176);
 let prev=g.inspect().camY;
 for(let i=0;i<50;i++){step(g,{secondary:i===0});const d=g.inspect();assert.ok(d.camY<=prev+1e-8,'climb camera should not fall back down');prev=d.camY;}
 assert.ok(g.inspect().player.y<lev.floor);assert.ok(g.inspect().camY<lev.floor-176);
});
