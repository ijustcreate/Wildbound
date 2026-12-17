import test from 'node:test';
import assert from 'node:assert/strict';
import {paintCemeteryProp,drawCemeteryContacts} from '../src/cemetery-lighting.mjs';

const view={left:0,right:100,top:0,bottom:100};
const tree={kind:'grave_forest_tree',graveyard:true,x:50,y:0,rootY:400,size:120};

test('offscreen cemetery trees still warm poses without painting or allocating a surface',()=>{
 let warmed=0;
 for(const kind of ['grave_forest_tree','leafless_tree','grave_briar','gravestone']){
  paintCemeteryProp(null,{...tree,kind},{},{},null,()=>assert.fail('offscreen paint'),view,()=>warmed++);
 }
 assert.equal(warmed,2);
});

test('contact culling includes the patch radius, root offset and camera snap allowance',()=>{
 const drawn=[];
 const c={save(){},restore(){},translate(x,y){drawn.push([x,y]);},scale(){},
  createRadialGradient(){return {addColorStop(){}};},fillRect(){}};
 drawCemeteryContacts(c,[tree,...[-37,-36,131,137].map(x=>({...tree,x,rootY:106}))],view);
 assert.deepEqual(drawn,[[-36,106],[131,106]]);
});
