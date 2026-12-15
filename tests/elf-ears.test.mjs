import test from 'node:test';
import assert from 'node:assert/strict';
import {drawGoblinHead} from '../src/alley-goblin-art.mjs';

function earPixels(direction){
 const stack=[],pixels=new Map();
 let x=0,scale=1;
 const ctx={
  save(){stack.push([x,scale]);},restore(){[x,scale]=stack.pop();},
  translate(dx){x+=dx*scale;},scale(s){scale*=s;},
  fillRect(left,y,w,h){
   for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const px=x+(left+i+.5)*scale;
    if(Math.abs(px)>8)pixels.set(px+','+(y+j),this.fillStyle);
   }
  },
 };
 drawGoblinHead(ctx,{x:0,y:0},direction,'diagon-helper');
 return pixels;
}
test('broad ears turn with the head, hide the far profile and show the outer surface from behind',()=>{
 for(let d=0;d<8;d++){
  const pixels=earPixels(d),opposite=earPixels((8-d)%8);
  assert.ok(pixels.size>0);
  for(const [key,color] of pixels){
   const [x,y]=key.split(',').map(Number);
   assert.equal(opposite.get(-x+','+y),color);
   if(d===2)assert.ok(x>0);
   if(d===6)assert.ok(x<0);
  }
  assert.equal([...pixels.values()].includes('#88584f'),d<3||d>5);
 }
});
