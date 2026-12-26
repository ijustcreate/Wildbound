import test from 'node:test';import assert from 'node:assert/strict';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {drawHuntBow,drawHuntRootFoot,drawHuntArrow} from '../src/felix-arcade-survivor-bosses.mjs';
function sample(id,dx=60){const g=createSurvivorGame({seed:5});g.start();const save=g.exportSave();save.enemies=[{...save.enemies[0],id,age:1,x:save.p.x+dx,y:save.p.y,hp:800,maxHp:800,cast:0}];save.spawnClock=99;save.burstClock=99;save.p.weapons.forEach(w=>w.cd=99);assert(g.importSave(save));return g;}
test('early skeletal archer locks direction then launches directional arrow; imp fireball has its own style',()=>{
 const g=sample('skeleton_archer');g.update(1/60,{});assert(g.inspect().enemies[0].warning>.60);const aim=g.exportSave().enemies[0].angle;
 for(let i=0;i<42;i++)g.update(1/60,{y:1});
 const arrow=g.exportSave().projectiles.find(e=>e.style==='enemy-arrow');assert(arrow);assert(Math.abs(Math.atan2(arrow.vy,arrow.vx)-aim)<1e-9);assert(g.getState().hp>0);
 const imp=sample('imp');imp.update(1/60,{});const fire=imp.exportSave().projectiles.find(e=>e.style==='enemy-fire');assert(fire);assert.equal(fire.r,2.5);
});
test('wolf dash telegraph locks direction and includes a recovery interval',()=>{
 const g=sample('wolf');g.update(1/60,{});assert(g.inspect().enemies[0].warning>.45);const aim=g.exportSave().enemies[0].angle;for(let i=0;i<35;i++)g.update(1/60,{y:1});assert(g.exportSave().enemies[0].pounce>0);assert.equal(g.exportSave().enemies[0].angle,aim);
 for(let i=0;i<27;i++)g.update(1/60,{y:1});assert(g.exportSave().enemies[0].recovery>0);
});
test('bow, arrow and third root-foot render in all eight native directions without non-finite pixels',()=>{
 const positions=[],c={fillRect(...a){positions.push(a);}};
 for(let d=0;d<8;d++){positions.length=0;drawHuntBow(c,50,50,d,.3,0);for(let i=0;i<4;i++)drawHuntRootFoot(c,50,50,d,i,1.25);drawHuntArrow(c,50,50,-Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4));assert(positions.length>24);assert(positions.flat().every(Number.isFinite));}
});
