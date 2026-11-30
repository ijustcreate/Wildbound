import test from 'node:test';
import assert from 'node:assert/strict';
import {trainEngineProfile} from '../src/train-construction.mjs';
import {trainShadowPolygons,drawTrainShadows} from '../src/train-shadows.mjs';

const car={kind:'engine',length:240,width:96,x:500,y:300,z:0,a:0};
test('narrower boiler joins the cab and keeps its base and chimney seated on the engine',()=>{
 const p=trainEngineProfile(car);
 assert.equal(p.radius,car.width*.30);
 assert.equal(p.rearX-.5,p.cabFront);
 assert.equal(p.cabFront,-car.length*.08);
 assert.ok(p.centerZ-p.radius<20);
 assert.equal(p.stackTop-p.top,26);
});
test('train shadows project finite pixel silhouettes at eight headings and bridge heights',()=>{
 for(let i=0;i<8;i++)for(const kind of['engine','tender','seats','compartments','caboose']){
  const c={...car,kind,a:i*Math.PI/4},ground=trainShadowPolygons(c),raised=trainShadowPolygons({...c,z:60});
  assert.ok(ground.length>=2);
  for(const poly of raised){assert.ok(poly.length>=4);assert.ok(poly.every(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)));}
  assert.ok(Math.max(...raised.flat().map(p=>p.x))>Math.max(...ground.flat().map(p=>p.x)));
 }
 assert.deepEqual(trainShadowPolygons({...car,sink:1}),[]);
});
test('overlapping train shadow silhouettes fill stepped pixel spans once',()=>{
 let fills=0;
 const spans=[];
 const c={globalAlpha:1,save(){},restore(){},beginPath(){},rect(...args){spans.push(args);},fill(){fills++;}};
 drawTrainShadows(c,[car,{...car,x:650,kind:'caboose'}]);
 assert.equal(fills,1);
 assert.ok(spans.length>7);
 assert.ok(spans.every(([x,y,width,height])=>x%2===0&&y%2===0&&width%2===0&&height===2));
});
