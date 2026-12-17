import test from 'node:test';
import assert from 'node:assert/strict';
import {Animator} from '../src/animation.mjs';
import {frameLoad} from '../src/simulation-cadence.mjs';
import {paintCemeteryProp} from '../src/cemetery-lighting.mjs';

function canvas(){
 const gradient=()=>({addColorStop(){}});
 const context={drawImage(){},clearRect(){},save(){},restore(){},translate(){},fillRect(){},
  createLinearGradient:gradient,createRadialGradient:gradient};
 return context.canvas={getContext:()=>context};
}

test('scenery refreshes for damage, decoration, nearby light and streamed tree art',t=>{
 const prior=globalThis.document;
 globalThis.document={createElement:canvas};
 t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
 const pen=canvas().getContext(),frame={sources:[]},sky={x:.2,y:.4,strength:0};
 const stone={kind:'gravestone',graveyard:true,x:50,y:40,hp:5,maxHp:5};
 let paints=0,art;
 const draw=p=>paintCemeteryProp(pen,p,frame,sky,null,()=>paints++,null,()=>art,1);
 draw(stone);draw(stone);
 assert.equal(paints,1);
 stone.flowers=true;draw(stone);
 assert.equal(paints,2);
 stone.hp=3;draw(stone);draw(stone);
 assert.equal(paints,4);
 stone.hp=5;frame.sources.push({x:50,y:40,radius:50});draw(stone);
 assert.equal(paints,5);
 frame.sources=[];
 const tree={...stone,kind:'grave_forest_tree',size:120};
 draw(tree);draw(tree);
 assert.equal(paints,6);
 art=canvas();draw(tree);draw(tree);
 assert.equal(paints,7);
});

test('a repeated stride can move across the screen but equipment changes the pose key',()=>{
 const game={},keys=[];
 for(let i=0;i<4;i++)frameLoad(game,.05);
 const animator=Object.assign(Object.create(Animator.prototype),{
  scenePass:true,crowdGame:game,residentFrames:new Map(),
  playerFrames:{clear(){},get(key){keys.push(key);return canvas();}}
 });
 const actor={sprite:'explorer-teal',x:10,y:20,faceX:0,faceY:1,hp:100,moving:true,step:1,equipment:{}};
 const draw=()=>animator.drawActor(canvas().getContext(),actor,1,48);
 draw();actor.y++;draw();actor.equipment.head='straw_hat';draw();
 assert.equal(keys.length,3);
 assert.match(keys[0],/"(walk|run)"/);
 assert.equal(keys[0],keys[1]);
 assert.notEqual(keys[1],keys[2]);
});
