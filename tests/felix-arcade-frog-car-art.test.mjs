import test from 'node:test';import assert from 'node:assert/strict';import {CROSSING_CARS,drawCrossingCar} from '../src/felix-arcade-frog-car-art.mjs';
test('all 14 car models preserve lane width and are exact horizontal mirrors except diesel exhaust',()=>{for(let i=0;i<CROSSING_CARS.length;i++){
 const l=Math.round(Math.min(43,Math.max(18,CROSSING_CARS[i].length/CROSSING_CARS[i].width*12)));const render=speed=>{const calls=[],c={fillRect(x,y,w,h){calls.push({x,y,w,h,col:this.fillStyle,a:this.globalAlpha??1})}};drawCrossingCar(c,{len:l,carIndex:i,speed},0,0,0);return calls.filter(q=>q.a===1)};
 const a=render(30),b=render(-30);assert(a.length>20);assert(a.every(q=>q.x>=0&&q.x+q.w<=l&&q.y>=0&&q.y+q.h<=16),CROSSING_CARS[i].id);assert.deepEqual(b,a.map(q=>({...q,x:l-q.x-q.w})),CROSSING_CARS[i].id);if(CROSSING_CARS[i].id==='hover-car')assert(!a.some(q=>q.col==='#151f26'));else assert(a.filter(q=>q.col==='#151f26').length>=2);
}});
