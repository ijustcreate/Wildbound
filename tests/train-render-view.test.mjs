import test from 'node:test';
import assert from 'node:assert/strict';
import {trainCarsInView,trainStaffInView,trainExhaustInView,visibleTrainHeadlight} from '../src/train-render-view.mjs';
import {drawArrivalSteam,arrivalTint,arrivalColors} from '../src/rendering/railway/train-exhaust-art.mjs';

test('arrival steam reflects the local ground and the closest lamp within its radius',()=>{
 const ground=x=>x<0?'water':'forest';
 const lamps=[{x:100,y:10,r:50},{x:120,y:10,r:50,glow:[227,143,132]}];
 assert.notEqual(arrivalTint(lamps,ground,-1,10),arrivalTint(lamps,ground,1,10));
 assert.equal(arrivalTint(lamps,assert.fail,101,10),'rgb(251,193,103)');
 assert.equal(arrivalTint(lamps,assert.fail,119,10),'rgb(227,143,132)');
 assert.equal(arrivalTint(lamps,ground,171,10),arrivalTint([],ground,171,10));
});

const view={left:0,top:0,right:200,bottom:200};
const engine={x:-450,y:100,z:0,a:0,length:250,width:96};

test('unseen arrival clouds and expired steam need no raster or sparkle draws',()=>{
 const ctx={drawImage:assert.fail,fillRect:assert.fail};
 const car={...engine,kind:'engine',index:0};
 for(const behind of [true,false]){
  // The engine is within the broad visibility margin, but no puff reaches the pane.
  const color=arrivalColors({},assert.fail,assert.fail);
  for(const age of [.25,1.2,2.7,4.2])drawArrivalSteam(ctx,[car],age,view,1,behind,color);
  drawArrivalSteam(ctx,[{...car,x:90}],5,view,1,behind);
 }
});

test('diagonal corners, raised track and painted views use their own footprints',()=>{
 const car={...engine,kind:'engine',x:0,y:0,a:Math.PI/4};
 const corner={left:-155,right:-130,top:100,bottom:125};
 assert.deepEqual(trainCarsInView([car],corner),[]);
 assert.deepEqual(trainCarsInView([car],{...corner,top:70,bottom:80},{'engine:body:1':{}}),[car]);
 for(let i=0;i<256;i++){
  const a=i*Math.PI/128,c=Math.cos(a),s=Math.sin(a);
  for(const [u,v,z] of [[143,0,7],[-129,52,65],[100,0,100],[-125,-48,0],[125,48,0]]){
   const x=c*u-s*v,y=s*u+c*v-z-53;
   assert.equal(trainCarsInView([{...car,z:53,a}],{left:x,right:x+1,top:y,bottom:y+1}).length,1);
  }
 }
});

test('each train visual can enter a pane independently of the coach body',()=>{
 assert.deepEqual(trainCarsInView([engine],view),[]);
 assert.equal(trainStaffInView([engine],view),false);
 assert.equal(trainStaffInView([],view),false);
 assert.ok(visibleTrainHeadlight(engine,view));
 assert.equal(visibleTrainHeadlight({...engine,a:Math.PI},view),undefined);
 assert.equal(trainExhaustInView(view,-50,100,10,0),false);
 assert.equal(trainExhaustInView(view,-50,100,10,55),true);
});

test('camera padding retains elevated coach art and conductors between cars',()=>{
 const high={...engine,x:80,y:480,z:100};
 assert.deepEqual(trainCarsInView([high],view),[high]);
 assert.equal(trainStaffInView([{...engine,x:-300},{...engine,x:550}],view),true);
});
