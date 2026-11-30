import test from 'node:test';
import assert from 'node:assert/strict';
import {trainCarsInView,trainStaffInView,trainExhaustInView,visibleTrainHeadlight} from '../src/train-render-view.mjs';

const view={left:0,top:0,right:200,bottom:200};
const engine={x:-450,y:100,z:0,a:0,length:250,width:96};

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
