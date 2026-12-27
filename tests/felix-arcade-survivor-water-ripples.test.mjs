import test from 'node:test';
import assert from 'node:assert/strict';
import {drawHuntWaterRipples} from '../src/felix-arcade-survivor-water-ripples.mjs';
import {huntWater} from '../src/felix-arcade-survivor-world.mjs';
function frame(cx,cy,t){
 const pixels=[],c={save(){},restore(){},fillRect(x,y,w,h){pixels.push({x:x+cx,y:y+cy,w,h,alpha:this.globalAlpha,color:this.fillStyle})}};
 const count=drawHuntWaterRipples(c,cx,cy,384,216,t);
 assert.equal(count,pixels.length);return pixels;
}
test('cached native shimmer is sparse, moves, never paints dry terrain or switches depths',()=>{
 const left=frame(375,805,0),right=frame(375,805,.7);
 assert(left.length>20&&left.length<450);assert.notDeepEqual(left,right);
 assert.deepEqual(frame(375,805,0),left);
 for(let t=0;t<5;t+=.17)for(const p of frame(375,805,t))for(let dx=0;dx<p.w;dx++)assert(['deep','shallow'].includes(huntWater(p.x+dx,p.y)));
 assert.equal(frame(1020,600,10).length,0);
 const a=left.map(p=>p.color);assert(a.includes('#80abb5')&&a.includes('#c2d2af'));
});
test('world-anchored overlay retains same pixels during camera movement',()=>{
 const a=frame(380,810,1.1),b=frame(395,823,1.1),inside=p=>p.x>=408&&p.x<750&&p.y>=831&&p.y<1017;
 assert.deepEqual(a.filter(inside),b.filter(inside));
});
