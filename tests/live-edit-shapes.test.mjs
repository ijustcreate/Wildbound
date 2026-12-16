import test from 'node:test';
import assert from 'node:assert/strict';
import {paintShape} from '../src/live-edit-shapes.mjs';
const cell=(x,y)=>({x:x*32,y:y*32});
const draw=(shape,a,b,r=0)=>[...paintShape(shape,a,b,32,r,'earth')];

test('a fast stroke spanning more than 192 cells has no gaps',()=>{
 const cells=draw('free',cell(5,-7),cell(510,-7));
 assert.equal(cells.length,506);
 cells.forEach((v,i)=>assert.deepEqual(v,{...cell(5+i,-7),brush:'earth'}));
});

test('a wide line matches the union of stamps including a reversed diagonal',()=>{
 const line=draw('line',cell(35,2),cell(5,-28),5);
 const stamps=new Set();
 for(let i=0;i<=30;i++){
  const at=cell(35-i,2-i);
  for(const v of draw('free',at,at,5))stamps.add(JSON.stringify(v));
 }
 assert.deepEqual(new Set(line.map(v=>JSON.stringify(v))),stamps);
 assert.equal(line.length,stamps.size);
});

test('a dragged lake creates nested beach, shallow and deep zones in either direction',()=>{
 const a=cell(10,-10),b=cell(24,4),lake=draw('lake',a,b);
 assert.deepEqual(lake,draw('lake',b,a));
 const at=x=>lake.find(p=>p.x===x*32&&p.y===-3*32)?.brush;
 assert.equal(at(10),'shore');
 assert.equal(at(11),'shallow');
 assert.equal(at(17),'water');
 assert.ok(lake.length<draw('box',a,b).length);
 assert.equal(lake.length,draw('oval',a,b).length);
 assert.equal(draw('box',a,b).length,225);
});
