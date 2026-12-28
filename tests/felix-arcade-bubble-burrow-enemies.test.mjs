import test from 'node:test';
import assert from 'node:assert/strict';
import {createBubbleBurrowGame as game,BUBBLE_BURROW_LEVELS as levels} from '../src/felix-arcade-bubble-burrow.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
function scenario(stage,id,x,y,px=42,py=199,dir=1){
 const sounds=[],g=game({seed:12,onSound:e=>sounds.push(e)});g.start();
 const save=g.exportSave();save.stage=stage;save.player={...save.player,x:px,y:py,inv:100,grounded:true};
 const def={skeleton:[17,7],slime:[11,6],spider:[9,8],bat:[11,7],imp:[15,7],golem:[24,10]}[id];
 save.enemies=[{...save.enemies[0],id,x,y,h:def[0],hw:def[1],dir,armor:id==='golem'?2:1,grounded:!['bat','imp'].includes(id),jumpWait:0}];
 assert(g.importSave(save));return {g,sounds};
}
test('enemy introduction is gradual, early skeleton-only, then slime, spider/bat, imp, golem',()=>{
 assert.deepEqual([...new Set(levels[0].enemies.map(e=>e.id))],['skeleton']);
 assert.deepEqual(new Set(levels[1].enemies.map(e=>e.id)),new Set(['skeleton','slime']));
 for(const [id,stage] of [['spider',3],['bat',3],['imp',4],['golem',5]])
  assert.equal(levels.findIndex(l=>l.enemies.some(e=>e.id===id))+1,stage);
});
test('skeleton stays grounded on its ledge and reverses at either end rather than rushing player',()=>{
 const {g}=scenario(1,'skeleton',145,163,320,199,1);const dirs=new Set();
 for(let i=0;i<500;i++){tick(g,1);const e=g.inspect().enemies[0];assert(e.x>=52&&e.x<=144.1);assert.equal(e.y,163);assert.equal(e.grounded,true);dirs.add(e.dir);}
 assert.equal(dirs.size,2);
});
test('slime walks and hops off ledge on its own timer, then falls naturally',()=>{
 const {g}=scenario(2,'slime',213,162,42,199,1);let up=false,down=false;
 for(let i=0;i<150;i++){tick(g,1);const e=g.inspect().enemies[0];up||=e.vy<0;down||=e.y>162+2;}
 assert(up&&down);
});
test('spider walks underside and both sides; drops without jumping when player is below',()=>{
 const {g}=scenario(3,'spider',125,159,320,199,1);let under=false,side=false;
 for(let i=0;i<250;i++){tick(g,1);const e=g.inspect().enemies[0];assert(e.vy>=0);under||=Math.abs(e.crawlAngle-Math.PI)<.16;side||=Math.abs(Math.abs(e.crawlAngle)-Math.PI/2)<.2;}
 assert(under&&side);
 const {g:h}=scenario(3,'spider',125,159,95,199,1);let drop=false,land=false;
 for(let i=0;i<350;i++){tick(h,1);const e=h.inspect().enemies[0];drop||=!!e.spiderDrop;if(drop&&e.grounded&&!e.spiderDrop){land=true;break;}}
 assert(drop&&land);
});
test('bat freely pursues at multiple heights; imp fires visible, saved and bounded fireballs',()=>{
 const {g}=scenario(3,'bat',300,80,320,199);tick(g,120);assert(g.inspect().enemies[0].y>120);
 const {g:h,sounds}=scenario(4,'imp',60,110,145,119);let fired=null;
 for(let i=0;i<360;i++){tick(h,1);if(h.inspect().fireballs.length){fired=h.inspect().fireballs[0];break;}}
 assert(fired);assert(sounds.includes('fireball'));assert(Math.abs(Math.hypot(fired.vx,fired.vy)-88)<.01);
 const copy=game();assert(copy.importSave(h.exportSave()));assert.deepEqual(copy.inspect().fireballs,h.inspect().fireballs);
});
test('golem is visibly larger, first bubble breaks armor, second captures with independent sound cues',()=>{
 const {g,sounds}=scenario(5,'golem',55,199,42,199,-1);g.update(0,{action:true});
 let e=g.inspect().enemies[0];assert.equal(e.armor,1);assert(e.weak);assert.equal(e.status,'active');assert(e.h>19&&e.hw>8);
 tick(g,20);g.update(0,{action:true});e=g.inspect().enemies[0];assert.equal(e.status,'trapped');assert(sounds.includes('armor')&&sounds.includes('trap')&&sounds.includes('shot'));
});
