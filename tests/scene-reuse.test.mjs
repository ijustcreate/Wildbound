import test from 'node:test';
import assert from 'node:assert/strict';
import {coversReflectionView} from '../src/water-interactions.mjs';
import {sameLocalPose} from '../src/animation.mjs';

test('split divider may move inside mask padding, never beyond coverage or across revisions',()=>{
 const cache={key:'a',left:-10,top:0,right:1000,bottom:900};
 assert.ok(coversReflectionView(cache,'a',0,10,975,880));
 assert.ok(coversReflectionView(cache,'a',0,10,1000,890));
 for(const args of [['b',0,10,975,880],['a',0,10,1001,890],['a',-11,10,975,880],['a',0,10,100,100]])
   assert.ok(!coversReflectionView(cache,...args));
});

test('local pose reuse ignores placement and absent action annotations, but rejects visual changes',()=>{
 const a={id:0,x:112,y:45,swimming:true,equipment:{head:'cap'},faceX:1};
 const b={...a,isPlayer:true,y:45.3,equipment:{...a.equipment}};
 assert.ok(sameLocalPose(a,b));
 for(const change of [{faceX:-1},{equipment:{}},{id:2},{attack:1},{swimming:false},{animationAction:'run'},{jumpHeight:10}]){
   assert.ok(!sameLocalPose(a,{...b,...change}));
   assert.ok(!sameLocalPose({...b,...change},a));
 }
 assert.ok(sameLocalPose({...a,swimming:false},{...b,swimming:false,x:900,y:800,animationAction:undefined}));
 assert.ok(sameLocalPose({...b,swimming:false,x:900,y:800,animationAction:undefined},{...a,swimming:false}));
});

test('idle overflow evicts the oldest pose and preserves all retained entries',async()=>{
 const {Animator}=await import('../src/animation.mjs');
 const before=globalThis.document;
 let cleared=0;
 const context={clearRect(){cleared++;},drawImage(){},fillRect(){},save(){},restore(){},translate(){},scale(){},rotate(){}};
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
   const animator=new Animator({});
   const draw=i=>animator.drawActor(context,{id:1,sprite:'player',x:0,y:0,faceX:0,faceY:1,hp:10,
     equipment:{},appearance:{testVariant:i}},0);
   for(let i=0;i<64;i++)draw(i);
   const old=[...animator.playerFrames.values()];
   assert.equal(new Set(old).size,64);
   draw(64);
   const next=[...animator.playerFrames.values()];
   assert.equal(next.length,64);
   for(let i=0;i<63;i++)assert.equal(next[i],old[i+1]);
 assert.equal(next[63],old[0]);
   const after=cleared;
   draw(64);
   assert.equal([...animator.playerFrames.values()].at(-1),next[63]);
   assert.equal(cleared,after);
 }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
});

test('portrait idle reuses the same frame, while gestures, turning and explicit poses stay live',async()=>{
 const {Animator}=await import('../src/animation.mjs');
 const before=globalThis.document,events=[];
 const ctx={clearRect(){},drawImage(){},fillRect(){},save(){},restore(){},translate(){},scale(){},rotate(){}};
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
   const a=new Animator({});
   a.onIdleFrame=(_,hit)=>events.push(hit);
   const draw=(changes,time=0)=>a.drawActor(ctx,{id:31,sprite:'player',x:0,y:0,faceX:0,faceY:1,hp:10,
     portrait:true,equipment:{},appearance:{},animationAction:'idle',...changes},time);
   draw();draw({},1/30);draw({faceX:-1,faceY:0});
   draw({},2/30);
   draw({poseTime:.7});draw({animationAction:'interact',poseTime:.2});
   a.crowdGame={liveEditView:true};draw();
   assert.deepEqual(events,[false,true,false,false]);
 }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
});

test('a rounded room can repaint sixteen wall angles without rebuilding any stamps',async()=>{
 const {drawCastleWallSpan}=await import('../src/wild-castle-interior-art.mjs');
 const before=globalThis.document;
 let bakes=0;
 const ctx={drawImage(){},fillRect(){},save(){},restore(){}};
 globalThis.document={createElement:()=>{bakes++;return {getContext:()=>ctx};}};
 try{
   const room=()=>{for(let i=0;i<16;i++)drawCastleWallSpan(ctx,{x:10,y:20,length:16,profile:'side',angle:i*Math.PI/8});};
   room();assert.equal(bakes,16);
   room();assert.equal(bakes,16);
 }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
});

test('resident poses keep one surface per identity and invalidate artwork and outline width',async()=>{
 const {Animator}=await import('../src/animation.mjs');
 const {outlineWidth,setOutlineWidth}=await import('../src/explorer-outline.mjs');
 const before=globalThis.document,width=outlineWidth();
 const ctx={clearRect(){},drawImage(){},fillRect(){},save(){},restore(){},translate(){},scale(){},rotate(){}};
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
   const a=new Animator({}),events=[];
   a.scenePass=true;
   a.onIdleFrame=(key,hit,allocate)=>events.push([hit,allocate]);
   const draw=(id,n)=>a.drawActor(ctx,{id,sprite:'player',reedwatchResident:id,x:0,y:0,faceX:0,faceY:1,hp:10,
     equipment:{},appearance:{testVariant:n}},0);
   draw('a',0);draw('a',0);draw('a',1);
   setOutlineWidth(width===1?2:1);draw('a',1);
   assert.deepEqual(events,[[false,true],[true,false],[false,false],[false,false]]);
   assert.equal(a.playerFrames.size,0);
   for(let i=0;i<20;i++)draw('resident'+i,0);
   assert.equal(a.residentFrames.size,12);
   assert.ok(!a.residentFrames.has('a'));
   a.aboardScene=true;
   const train=(id,n)=>a.drawActor(ctx,{id,sprite:'player',x:0,y:0,faceX:0,faceY:1,hp:10,
     equipment:{},appearance:{testVariant:n}},0);
   train(0,0);train(1,1);train(0,2);train(0,2);
   assert.deepEqual(events.slice(-4),[[false,true],[false,true],[false,false],[true,false]]);
   assert.equal(a.residentFrames.size,12);
   assert.equal(a.playerFrames.size,0);
   a.aboardScene=false;
   train(0,2);
   assert.equal(a.playerFrames.size,1);
 }finally{
   setOutlineWidth(width);
   if(before===undefined)delete globalThis.document;else globalThis.document=before;
 }
});
