import test from 'node:test';
import assert from 'node:assert/strict';
import {GEAR_SETS,setStat,setProgress} from '../src/items.mjs';

const keys=new Set(['absent']);
for(const set of Object.values(GEAR_SETS)){
 for(const bonus of [set.two,set.three,set.full])for(const key of Object.keys(bonus||{}))keys.add(key);
}
function compare(p){
 const all=Object.keys(GEAR_SETS).map(id=>setProgress(p,id));
 for(const key of keys){
  let expected=0;
  for(const s of all){
   if(s.count>=2)expected+=s.two?.[key]||0;
   if(s.count>=3)expected+=s.three?.[key]||0;
   if(s.complete)expected+=s.full[key]||0;
  }
  assert.equal(setStat(p,key),expected,key+' '+JSON.stringify(p.equipment));
 }
}
test('all gear group subsets agree with the progress screen, including duplicate and alternate items',()=>{
 const p={};compare(p);
 for(const {groups} of Object.values(GEAR_SETS)){
  for(let mask=0;mask<2**groups.length;mask++){
   p.equipment={};
   for(let i=0;i<groups.length;i++)if(mask&(1<<i))p.equipment[i]=groups[i].at(-1);
   compare(p);
   for(let i=0;i<groups.length;i++)if(mask&(1<<i))p.equipment['extra'+i]=groups[i][0];
   compare(p);
  }
 }
});
test('simultaneous bonuses and live edits are applied in the original order',()=>{
 const equipment={},p={equipment};
 for(const [id,set] of Object.entries(GEAR_SETS)){
  for(const [i,group] of set.groups.entries())equipment[id+i]=group[0];
  compare(p);
 }
 for(const slot of Object.keys(equipment)){
  delete equipment[slot];compare(p);
 }
});
