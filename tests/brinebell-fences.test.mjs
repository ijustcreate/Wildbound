import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {startJump,tickJump,jumpMotion,releaseJump} from '../src/jumping.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';
import {brinebellState,tickBrinebell} from '../src/brinebell.mjs';
import {brinebellBlocked,brinebellFenceSections,BRINEBELL_ORCHARD_FENCE,BRINEBELL_FIELD,CROFT_GATE_X,BRINEBELL_GATE} from '../src/brinebell-layout.mjs';
const setup=()=>{const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Fence QA');
 discoverFloo(g,p,'brinebell-sedge-salve');give(p.inventory,'floo_powder',2);
 assert.ok(enterWildLandsByFloo(g,p,'brinebell-sedge-salve').ok);g.trainTest.preparing=false;delete g.portalTransition;
 return {g,p,d:g.trainTest.design};};
function axis(f){
 const x=(f.a.x+f.b.x)/2,y=(f.a.y+f.b.y)/2,len=Math.hypot(f.b.x-f.a.x,f.b.y-f.a.y),nx=(f.a.y-f.b.y)/len,ny=(f.b.x-f.a.x)/len;
 return {x,y,nx,ny,point:(side,r)=>({x:x+nx*side*r,y:y+ny*side*r}),
  across:(p,side)=>((p.x-x)*nx+(p.y-y)*ny)*side};
}
function walk(g,p,a,side){Object.assign(p,a.point(side,20),{jumpHeight:0,groundHeight:0,jumpVelocity:0,jumpHeld:false});
 for(let i=0;i<17;i++)g.moveActor(p,-a.nx*side*2.4,-a.ny*side*2.4);return a.across(p,side);}
function jump(g,p,a,side,hold=true){
 Object.assign(p,a.point(side,14),{jumpHeight:0,groundHeight:0,jumpVelocity:0,jumpHeld:true,jumpGroundVX:-a.nx*side*140,jumpGroundVY:-a.ny*side*140});
 assert.ok(startJump(p));let peak=0;
 for(let i=0;i<60&&p.jumpHeight>0;i++){
  if(!hold&&i===2)releaseJump(p);
  tickJump(p,1/60,g);peak=Math.max(peak,p.jumpHeight);
  const v=jumpMotion(p,-a.nx*side,-a.ny*side,140,1/60);if(v)g.moveActor(p,v.dx,v.dy);
 }
 assert.equal(p.jumpHeight,0,'landed');return {across:a.across(p,side),peak};
}
test('every painted orchard, Croft and patio rail has grounded collision in indexed and edited worlds',()=>{
 const d={wildLands:true},scan={wildLands:true,liveEditPlacements:{}},sections=brinebellFenceSections(d);
 assert.equal(sections.length,27);
 assert.equal(sections.filter(f=>f.id.startsWith('orchard-')).length,20);
 assert.equal(sections.filter(f=>f.id.startsWith('croft-')).length,6);
 for(const f of sections){const a=axis(f);
  for(const design of [d,scan]){
   for(const side of [-1,1]){const p=a.point(side,14),q=a.point(side,2);
    assert.ok(brinebellBlocked(design,q.x,q.y,8,false,p),f.id);
    assert.ok(brinebellBlocked(design,q.x,q.y,7,false),f.id+' sheep/NPC');
   }
   assert.ok(brinebellBlocked(design,a.x,a.y,1),f.id+' projectile');
   const other=brinebellBlocked(design,a.x,a.y,8,true);
   assert.equal(brinebellBlocked(design,a.x,a.y,8,false,{...a.point(1,14),jumpHeight:f.height-.01}),true,f.id+' low jump');
   assert.equal(brinebellBlocked(design,a.x,a.y,8,false,{...a.point(1,14),jumpHeight:f.height}),other,f.id+' high jump');
  }
 }
});
test('actual Game movement cannot walk through accessible rails, but stock held jumps clear and land both ways',()=>{
 const {g,p,d}=setup(),sections=brinebellFenceSections(d);let accessible=0;
 for(const f of sections){const a=axis(f);
  // Three surveyed spans meet existing house or tree solids. Don't require
  // jumping into those unrelated solids; still check all rail collision above.
  const otherSolid=[-27,-18,-9,0,9,18,27].some(r=>{const q=a.point(1,r);
   return trainWorldBlocked(g,q.x,q.y,8,false,false,31,false,{...p,...q,jumpHeight:31});});
  if(otherSolid)continue;accessible++;
  for(const side of [-1,1]){
   assert.ok(walk(g,p,a,side)>8,f.id+' blocks walking '+side);
   const result=jump(g,p,a,side);
   assert.ok(result.peak>=f.height&&result.across<-20,f.id+' held jump '+side+' '+JSON.stringify(result));
  }
 }
 assert.equal(accessible,24);
 const a=axis(sections.find(f=>f.id==='croft-1'));
 assert.ok(jump(g,p,a,1,false).across>0,'short tap stays on near side when crest is below rail');
 Object.assign(p,a.point(1,2),{jumpHeight:0,groundHeight:0});
 for(let i=0;i<14;i++)g.moveActor(p,a.nx*2.4,a.ny*2.4);
 assert.ok(a.across(p,1)>14,'embedded prior save can retreat cleanly');
});
test('both intentionally open orchard panels and two Croft gates remain walkable in either direction',()=>{
 const {g,p}=setup(),open=BRINEBELL_ORCHARD_FENCE.filter(f=>f.open);assert.equal(open.length,2);
 for(const [id,x,y]of [['top-gate',CROFT_GATE_X,BRINEBELL_FIELD.y+2],['bottom-gate',BRINEBELL_GATE.x,BRINEBELL_FIELD.y+BRINEBELL_FIELD.h+2]])
  open.push({id,a:{x:x-20,y},b:{x:x+20,y}});
 for(const f of open)for(const side of [-1,1])assert.ok(walk(g,p,axis(f),side)<-14,f.id+' open '+side);
});
test('new rails do not trap orchard ewes or native village schedules',()=>{
 const {g,p,d}=setup(),state=brinebellState(g);
 Object.assign(p,{x:state.sheep.find(s=>s.id==='orchard-ewe-0').x,y:state.sheep.find(s=>s.id==='orchard-ewe-0').y});g.sky.elapsed=160;
 for(let i=0;i<120;i++){g.trainTest.time+=1/30;tickBrinebell(g,1/30);}
 for(const s of state.sheep.filter(s=>s.spawnX!=null)){
  assert.ok(Math.hypot(s.x-s.spawnX,s.y-s.spawnY)<25,s.id);
  assert.equal(brinebellBlocked(d,s.x,s.y,7),false,s.id+' clear');
 }
 assert.ok(state.actors.some(a=>a.activity==='working'));
});
