import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIceField,strikeIceOpening,iceStrikeCue,ICE_BREAK_HITS} from '../src/ice-thermal.mjs';
import {hitWildIce,hitWildIceCeiling} from '../src/wild-ice-heat.mjs';
import {CUES} from '../src/sound-bank.mjs';
import {nextTorchCrackle,synthesizeTorchCrackle} from '../src/torch-crackle.mjs';
test('surface crack pitch progressively rises; the final strike shatters from either side',()=>{
 for(const below of [false,true]){
  const t={design:{wildLands:true,activeRoom:null},time:0},seen=[];
  for(let i=1;i<=ICE_BREAK_HITS;i++){
   t.time+=.2;
   const notify=cue=>seen.push(cue),depth=()=> 'water';
   const broken=below?hitWildIceCeiling(t,200,200,depth,notify):hitWildIce(t,200,200,'water',depth,notify);
   assert.equal(broken,i===ICE_BREAK_HITS);
  }
  assert.equal(seen.length,ICE_BREAK_HITS);
  for(let i=0;i<8;i++)assert.ok(CUES[seen[i+1]].rate>CUES[seen[i]].rate);
  assert.equal(seen.at(-1),'iceShatter');
  assert.ok(seen[0].startsWith(below?'iceBelow':'iceCrack'));
  assert.equal(!!CUES[seen[0]].lowpass,below);
 }
});
test('torch crackles intermittently, never when put away, submerged or inactive',()=>{
 const state=new WeakMap(),p={hp:100,equipment:{hand1:'torch'}};
 assert.equal(nextTorchCrackle(state,p,0,true,()=>0),false);
 assert.equal(nextTorchCrackle(state,p,1,true,()=>0),false);
 assert.equal(nextTorchCrackle(state,p,1.4,true,()=>0),true);
 assert.equal(nextTorchCrackle(state,p,2,true,()=>0),false);
 p.swimming=true;p.diveDepth=.5;
 assert.equal(nextTorchCrackle(state,p,9,true,()=>0),false);
 p.swimming=false;p.diveDepth=0;
 assert.equal(nextTorchCrackle(state,p,10,true,()=>0),false);
 assert.equal(nextTorchCrackle(state,p,12,true,()=>0),true);
 delete p.equipment.hand1;
 assert.equal(nextTorchCrackle(state,p,20,true,()=>0),false);
 const ctx={sampleRate:8000,createBuffer(ch,len,sr){const a=new Float32Array(len);return {getChannelData:()=>a};}};
 const buffer=synthesizeTorchCrackle(ctx),data=buffer.getChannelData(0);
 assert.ok(data.some(v=>Math.abs(v)>.03));assert.ok(data.length<3000);
 assert.ok(Math.abs(data.at(-1))<.002);
});