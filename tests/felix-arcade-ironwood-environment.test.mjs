import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIronwoodFragments,stepIronwoodFragment} from '../src/felix-arcade-ironwood-environment.mjs';
import {createIronwoodSiegeGame} from '../src/felix-arcade-ironwood-siege.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('material debris deterministic, bounded, different tones and sizes, settles without passing ground',()=>{
 let first;
 for(const material of ['wood','urn','bud','rune']){
  const p={id:-3,type:material,x:104,y:187},v=makeIronwoodFragments(p,1);
  assert.deepEqual(v,makeIronwoodFragments(p,1));assert(v.length>=9&&v.length<=12);
  assert.equal(makeIronwoodFragments(p,1,3).length,3);assert.equal(makeIronwoodFragments(p,1,0).length,0);
  if(first)assert.notEqual(v[0].c,first[0].c);else first=v;
  for(const f of v){for(let i=0;i<90;i++)stepIronwoodFragment(f,1/60);assert(f.y<=f.groundY+.001);assert(f.bounces>0);assert(Number.isFinite(f.angle));}
 }
});
function breakFrom(hero){
 const g=createIronwoodSiegeGame({seed:42});g.start(42,hero);const save=g.exportSave();
 save.player.x=hero==='barbarian'?78:52;save.player.y=187;save.player.dir=1;save.enemies=save.enemies.map(e=>({...e,x:390,y:137,cd:9}));
 assert(g.importSave(save));
 for(let i=0;i<60;i++){g.update(1/60,{fire:true,action:true});if(g.snapshot().props[0].hp<=0)break;}
 return g;
}
test('actual melee and ranged prop damage create fragments and preserve rewards/checkpoint',()=>{
 for(const hero of ['barbarian','archer']){
  const g=breakFrom(hero),p=g.snapshot().props.find(e=>e.id===-1);assert(p.hp<=0,hero);assert.equal(g.getState().score,30,hero);
  const save=g.exportSave(),fragments=save.fx.filter(f=>f.kind==='prop-fragment');assert(fragments.length>=8,hero);assert(fragments.every(f=>f.material==='wood'&&f.groundY===186));
  const h=createIronwoodSiegeGame({seed:42});assert(h.importSave(JSON.parse(JSON.stringify(save))));assert.deepEqual(h.exportSave().fx,save.fx);
  tick(g,72);assert(!g.exportSave().fx.some(f=>f.kind==='prop-fragment'));
  assert(g.snapshot().props.find(e=>e.id===-1).hp<=0);
 }
});
