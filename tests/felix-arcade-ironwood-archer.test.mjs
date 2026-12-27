import test from 'node:test';import assert from 'node:assert/strict';
import {IRONWOOD_ARCHER,ironwoodArcherMove,ironwoodArcherArrow} from '../src/felix-arcade-ironwood-archer.mjs';
import {createIronwoodSiegeGame as make,IRONWOOD_STAGES} from '../src/felix-arcade-ironwood-siege.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('bowman retreats only with clearance, approaches distant opponents and locks arrow toward windup target',()=>{
 const e={x:130,y:160,dir:-1,targetX:30,targetY:176};
 assert(ironwoodArcherMove(e,{x:110,y:160},15,500).x>0);
 assert(ironwoodArcherMove({...e,x:499},{x:470,y:160},15,500).fire);
 assert(ironwoodArcherMove(e,{x:5,y:155},15,500).x<0);
 assert(ironwoodArcherMove(e,{x:40,y:160},15,500).fire);const b=ironwoodArcherArrow(e);assert(b.vx<0&&b.vy>0&&b.style==='enemy-arrow'&&Math.hypot(b.vx,b.vy)>150);
});
const setup=()=>{const g=make({seed:42,rules:{stages:[{...IRONWOOD_STAGES[0],waves:[['skeleton_archer']]}]}});g.start();const s=g.exportSave(),e=s.enemies[0];Object.assign(e,{x:s.player.x+95,y:s.player.y,phase:'approach',cd:0,timer:0,entryPortal:0,emerge:0});assert(g.importSave(s));return g;};
test('real archer windup, arrow hit, lateral dodge, serialized aim and distinct spawned type',()=>{
 const g=setup();assert.equal(g.snapshot().enemies[0].type,'skeleton_archer');tick(g,2);assert.equal(g.snapshot().enemies[0].phase,'windup');const saved=g.exportSave(),h=setup();assert(h.importSave(saved));tick(g,42);tick(h,42);assert.deepEqual(g.snapshot(),h.snapshot());assert(g.snapshot().bolts.some(b=>b.style==='enemy-arrow'));tick(g,55);assert(g.getState().hp<100);
 const d=setup();tick(d,2);tick(d,42,{y:-1});tick(d,60);assert.equal(d.getState().hp,100);
});
test('campaign mixes bowmen among existing early and mid encounters without extra enemies or boss swaps',()=>{
 const waves=IRONWOOD_STAGES.flatMap(s=>s.waves),archers=waves.filter(w=>w.includes('skeleton_archer'));assert(archers.length>=4&&archers.every(w=>w.length>=2&&w.filter(e=>e==='skeleton_archer').length===1));assert(IRONWOOD_STAGES.slice(0,5).some(s=>s.waves.flat().includes('skeleton_archer')));assert(IRONWOOD_STAGES.filter(s=>s.boss).every(s=>s.waves.at(-1).includes(s.boss.type)));
});
