import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTrainPart,trainPartVisibilitySignature} from '../src/train-art.mjs';
import {defaultTrainDesign,trainInterior} from '../src/train-design.mjs';
import {nativeCompartmentAisle} from '../src/train-interior.mjs';
import {trainOcclusionGeometry} from '../src/train-occlusion-geometry.mjs';
import {solidPart} from '../src/rendering/railway/solid-part.mjs';

test('solid train spans clip at the sprite edge and hand translucent ink to Canvas in order',()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'ImageData');
 const writes=[];
 const ctx={putImageData(img){writes.push([...img.data]);},fillRect(...args){writes.push([this.fillStyle,...args]);}};
 try{
  globalThis.ImageData=class{constructor(data){this.data=data;}};
  const pen=solidPart(ctx,3,2,1,1);
  pen.fillStyle='#123456';
  pen.fillRect(-2,-1,3,1);
  pen.fillStyle='#ff9900';
  pen.fillRect(1,0,9,2);
  pen.fillStyle='#99887766';
  pen.fillRect(0,0,1,1);
  pen.finish();
  assert.deepEqual(writes,[
   [18,52,86,255,18,52,86,255,0,0,0,0,0,0,0,0,0,0,0,0,255,153,0,255],
   ['#99887766',0,0,1,1]
  ]);
  solidPart(ctx,1,1,0,0).finish();
  assert.deepEqual(writes.at(-1),[0,0,0,0]);
 }finally{
  if(descriptor)Object.defineProperty(globalThis,'ImageData',descriptor);
  else delete globalThis.ImageData;
 }
});

function frameOptions(values={}){
 return {wallVisibility:new Map(),occlusionFrame:{parts:new Map()},...values};
}

test('car drawing and rider masks share a frame signature including the aisle cutaway',()=>{
 const design=defaultTrainDesign(),car={...design.cars[2],a:Math.PI,x:0,y:0,index:2};
 const aisle=nativeCompartmentAisle(design,car),rider={x:0,y:aisle.center};
 const options=frameOptions({riders:[rider]});
 for(const part of ['body','furniture']){
  const expected=[];
  drawTrainPart({},design,car,part,{riders:[rider],occlusionOnly:true,signatureOnly:true,visibilityBits:expected});
  const signature=trainPartVisibilitySignature(design,car,part,options);
  assert.equal(signature,expected.join(''));
  assert.equal(trainPartVisibilitySignature(design,car,part,{...options}),signature);
 }
 assert.equal(options.occlusionFrame.wallSignatures.size,2);
 const standing=trainPartVisibilitySignature(design,car,'furniture',options);
 const seated=trainPartVisibilitySignature(design,car,'furniture',frameOptions({riders:[{...rider,seat:true}]}));
 assert.equal(standing[0],'1');
 assert.equal(seated[0],'0');
});

test('the tender reuses its ordered coal geometry across cosmetic and engine phases',()=>{
 const design=defaultTrainDesign(),car={...design.cars[1],a:Math.PI/4,x:0,y:0,index:1};
 const context={globalAlpha:1,save(){},restore(){}};
 const first=trainOcclusionGeometry(context,design,car,'body',frameOptions({time:0,speed:0}));
 const moving=trainOcclusionGeometry(context,design,car,'body',frameOptions({time:4,speed:96,engine:true}));
 assert.equal(first,moving);
 assert.ok(first.groups.some(group=>group.primitives.some(primitive=>primitive.kind==='coal')));
 const moved=trainOcclusionGeometry(context,design,{...car,a:Math.PI/2},'body',frameOptions());
 assert.notEqual(first,moved);
});

test('the furniture mesh still responds to an open door and the cup steam phase',()=>{
 const design=defaultTrainDesign(),car={...design.cars[2],a:Math.PI/4,x:0,y:0,index:2};
 const context={globalAlpha:1,save(){},restore(){}};
 const door=trainInterior(design,car).find(object=>object.kind==='door');
 const closed=trainOcclusionGeometry(context,design,car,'furniture',frameOptions({time:0}));
 const opened=trainOcclusionGeometry(context,design,car,'furniture',frameOptions({time:0,doors:{[car.id+':'+door.id]:true}}));
 const steamy=trainOcclusionGeometry(context,design,car,'furniture',frameOptions({time:2}));
 assert.notEqual(closed,opened);
 assert.notEqual(closed,steamy);
});
