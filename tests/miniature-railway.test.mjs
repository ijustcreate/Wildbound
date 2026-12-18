import test from 'node:test';
import assert from 'node:assert/strict';
import {tickMini,miniSupport,carsAt} from '../src/miniature-railway.mjs';
import {tickJump} from '../src/jumping.mjs';
import {useChristmasItem} from '../src/christmas.mjs';

test('The ride carries a landed player around a full circuit, pushes walkers, and respects solid walls',()=>{
 const toy={x:100,y:100,angle:0,remaining:30,layer:null};
 const p={x:159,y:100,hp:1,groundHeight:0,jumpHeight:19.2,jumpVelocity:-20};
 const g={toyTrains:[toy],players:[p],blocked:()=>false};
 assert.equal(miniSupport(g,p),19);
 tickJump(p,.03,g);assert.equal(p.groundHeight,19);
 for(let i=0;i<150;i++){
  tickMini(g,.05);assert.equal(miniSupport(g,p),19);
  const a=carsAt(toy,toy.angle)[0];assert.ok(Math.hypot(a.x-p.x,a.y-p.y)<4);
 }
 p.groundHeight=0;const x=p.x,y=p.y;tickMini(g,.05);assert.ok(Math.hypot(x-p.x,y-p.y)>4);
 const a=carsAt(toy,toy.angle)[0];p.x=a.x;p.y=a.y;g.blocked=()=>true;
 tickMini(g,.05);assert.equal(p.x,a.x);assert.equal(p.y,a.y);
});
test('One temporary track per owned trinket, even for multiple owners',()=>{
 const g={players:[],phase:'play',nextId:1,blocked:()=>false};
 for(let id=1;id<=2;id++){
  const p={id,x:0,y:id*300,hp:2,faceY:1,inventory:[{type:'toy_train',qty:1},{type:'toy_train',qty:1}]};
  for(let i=0;i<3;i++){p.x+=210;useChristmasItem(g,p,0);}
  assert.equal(g.toyTrains.filter(t=>t.owner===id).length,2);
 }
});

test('A pond rider stays on the engine during actual holiday ticks',async()=>{
 const {Game}=await import('../src/core.mjs'),{enterWildLands}=await import('../src/wild-lands.mjs');
 const {switchWildLandsLayer}=await import('../src/wild-lands-world.mjs');
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.persist=()=>{};
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 switchWildLandsLayer(g,'holiday-christmas');const p=g.players[0];g.trainTest.time=0;
 Object.assign(p,{x:8258,y:4649,groundHeight:28.12,jumpHeight:0});
 for(let i=0;i<280;i++){
  g.update(.05,{keyboard:{}});
  assert.ok(Math.abs(p.groundHeight-28.12)<.01,[i,p.x,p.y,p.groundHeight,g.trainTest.time].join(','));
 }
});
