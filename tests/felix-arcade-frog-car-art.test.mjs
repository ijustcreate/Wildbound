import test from 'node:test';import assert from 'node:assert/strict';
import {CROSSING_CARS,drawCrossingCar} from '../src/felix-arcade-frog-car-art.mjs';
import {NATIVE_CROSSING_CAR_PIXELS} from '../src/felix-arcade-frog-native-road-cars.mjs';
import {crossingFrogBreath,drawCrossingFrogBreath} from '../src/felix-arcade-frog-breath.mjs';
const render=(i,l,speed,time)=>{const calls=[],c={fillRect(x,y,w,h){calls.push({x,y,w,h,col:this.fillStyle,a:this.globalAlpha??1})}};drawCrossingCar(c,{len:l,carIndex:i,speed},0,0,time);return calls.filter(q=>q.a===1)};
test('14 native models fit exact unchanged obstacle lane footprints and two static headings',()=>{
 assert.equal(NATIVE_CROSSING_CAR_PIXELS.length,14);const models=new Set();
 for(let i=0;i<CROSSING_CARS.length;i++){
  const [east,west]=NATIVE_CROSSING_CAR_PIXELS[i];for(const [w,h,pal,data]of [east,west]){assert.equal(atob(data).length,w*h);assert.ok(pal.length<=96);assert.ok(w>=25&&h>=20);}
  assert.notDeepEqual(east,west,'distinct native view '+CROSSING_CARS[i].id);
  for(const l of [18,24,35,43])for(const speed of [-30,30]){
   const a=render(i,l,speed,0),b=render(i,l,speed,2.25);assert(a.length>20,CROSSING_CARS[i].id);assert(a.every(q=>q.x>=0&&q.x+q.w<=l&&q.y>=0&&q.y+q.h<=16),CROSSING_CARS[i].id);
   assert.deepEqual(a,b,'body and tires static at different times '+CROSSING_CARS[i].id);assert.ok(Math.max(...a.map(q=>q.x+q.w))-Math.min(...a.map(q=>q.x))>=l-3);
  }
  models.add(JSON.stringify(render(i,24,30,0)));
 }assert.equal(models.size,14);
});
test('frog breathing expands upper chest one pixel but retains both riders planted feet and anchor',()=>{
 const pattern=Array(8).fill('gg'),pal={g:'#123456'};const draw=breath=>{const rows=[],c={fillRect(x,y,w,h){rows.push({x,y,w,h})}};drawCrossingFrogBreath(c,pattern,pal,20,30,2,breath);return rows;};
 assert.equal(crossingFrogBreath(0),0);assert.equal(crossingFrogBreath(.55),1);assert.equal(crossingFrogBreath(1.4),0);assert.equal(crossingFrogBreath(2.35),1);
 const a=draw(0),b=draw(1);assert.notDeepEqual(a,b);assert.deepEqual(a.slice(-4),b.slice(-4),'hind legs never translate');assert.equal(b[8].h,3);assert.equal(a[8].h,2);assert.equal(b[0].y,a[0].y-1);assert.equal(Math.max(...a.map(q=>q.y+q.h)),Math.max(...b.map(q=>q.y+q.h)));
});
