import test from 'node:test';
import assert from 'node:assert/strict';
import {X,Y,unit,courtBlocked,courtStructures,cottages,lots,makeCourtCars,trees,poles} from '../src/maple-court.mjs';
import {streetAt,courtMeadowAt} from '../src/maple-ground.mjs';
import {footstepMaterial} from '../src/audio.mjs';
import {waterAt} from '../src/environment.mjs';
import {updateTrainWater} from '../src/train-test.mjs';
import {tickVehicleEffects} from '../src/house-vehicles.mjs';
import {damageStructureVehicle} from '../src/structure-destruction.mjs';

const game=()=>({trainTest:{design:{},finalGame:{neighborhood:true}},house:{walls:[],doors:[],furniture:[]},players:[]});
const at=(u,v)=>({x:X(u),y:Y(v)});
test('Meadow casters stay off all cottage floors, porches, garages and covered ground',()=>{
 for(const b of cottages){
  for(const x of [b.left,(b.left+b.right)/2,b.right])for(const y of [b.top,(b.top+b.front)/2,b.front])
   assert.equal(courtMeadowAt(x,y),false,'cottage '+b.index);
 }
 for(const r of [...cottages.map(b=>b.porch),...lots.map(l=>l.garage)].filter(Boolean))
  assert.equal(courtMeadowAt(r.x+r.w/2,r.y+r.h/2),false);
 for(const [x,y] of [[141,3],[23,64],[59,103],[156,297],[156,287]])
  assert.equal(courtMeadowAt(X(x),Y(y)),false);
 assert.ok(courtMeadowAt(X(124),Y(192)));
});
test('Roadside trunks and poles clear the paving and southern turning lanes',()=>{
 for(const [x,y] of [...trees,...poles])assert.ok(!streetAt(x,y),x+','+y);
 for(const [x,y] of [[66,221],[67,307],[68,312]])for(const dy of [-31,0,31])
  assert.equal(courtBlocked(X(x),Y(y)+dy,34,[]),false);
});
test('Bumpers ignore station fixtures on Maple streets but hit them outside Maple',()=>{
 const g=game(),bumper={...at(112,65),faceX:1,faceY:0};
 const crate={...at(112,65),kind:'crate',w:32,h:32};
 g.house.furniture.push(crate);
 assert.equal(damageStructureVehicle(g,bumper,180,38),false);
 assert.ok(!crate.sectionDamage);
 g.trainTest.finalGame.opened=true;
 assert.ok(damageStructureVehicle(g,bumper,180,38));
});
test('All cottage walls and porches clear the roadway and sidewalk',()=>{
 for(const b of cottages){
  const front=b.front+(b.porch?.h||0);
  for(let x=b.left;x<=b.right;x+=unit/2)for(const y of [b.top,front])
   assert.ok(!streetAt((x-X(0))/unit,(y-Y(0))/unit),'lot '+b.index);
  for(let y=b.top;y<=front;y+=unit/2)for(const x of [b.left,b.right])
   assert.ok(!streetAt((x-X(0))/unit,(y-Y(0))/unit),'lot '+b.index);
 }
});
test('Footsteps match the park, paving, houses, gardens, creek and deck',()=>{
 const g=game();
 for(const [x,y,material] of [[23,64,'stone'],[53,210,'stone'],[62,321,'stone'],[175,130,'stone'],
  [100,126,'tile'],[59,103,'sand'],[96,159,'stone'],[181,39,'water'],[181,52,'grass'],[181,22,'stone'],[201,57,'grass'],[183.5,9.5,'stone'],[189,41,'wood'],[189,57,'stone'],[68,46,'wood'],
  [49,-4,'stone'],[124,192,'grass'],[156,297,'wood'],[156,287,'water']])
  assert.equal(footstepMaterial(g,at(x,y)),material,x+','+y);
 const b=cottages[0];
 for(const [r,m] of [[b.bathroom,'tile'],[b.rugs[0],'carpet']])
  assert.equal(footstepMaterial(g,{x:r.x+r.w/2,y:r.y+r.h/2}),m);
});
test('Creek allows wading, swimming and sinking while the crossing stays dry',()=>{
 const g=game(),p={hp:100},car=makeCourtCars()[0];
 for(const [x,y,type] of [[146,287,'grass'],[150,287,'shallow'],[156,287,'water'],[156,297,'grass']]){
  Object.assign(p,at(x,y));
  assert.equal(waterAt(g,p.x,p.y),type);
  assert.equal(courtBlocked(p.x,p.y,8,[]),false);
  updateTrainWater(g.trainTest,p);
  assert.equal(p.swimming,type==='water');
 }
 Object.assign(car,at(156,297));tickVehicleEffects(g,car,.4);
 assert.ok(!car.submerging);
 Object.assign(car,at(156,287));tickVehicleEffects(g,car,.4);
 assert.ok(car.submerging);
});
test('A bumper opens a local, restorable gap without changing the lot template',()=>{
 const g=game(),state=g.trainTest.finalGame;
 const blocked=(u,s)=>courtBlocked(X(u),Y(51),8,[],null,s);
 assert.ok(blocked(80,state));
 assert.ok(damageStructureVehicle(g,{...at(80,51),faceX:0,faceY:-1},215,34));
 assert.ok(!blocked(80,state)&&blocked(89,state));
 assert.ok(!blocked(80,JSON.parse(JSON.stringify(state))));
 assert.ok(blocked(80,{})&&courtStructures(state).lots[0]!==lots[0]);
});

test('Digging works on a lawn and stops at paving, floors, bridge and water',async()=>{
 const {startDig}=await import('../src/digging.mjs');
 const g={...game(),message(){}};
 const dig=(x,y)=>startDig(g,{...at(x,y),faceX:1});
 assert.ok(dig(124,192));
 for(const [x,y] of [[53,210],[23,74],[175,130],[68,46],[100,126],[156,297],[156,287]])
  assert.equal(dig(x,y),false,x+','+y);
});
