import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {tickCarTireTracks,carTireTrackSegments,drawCarTireTracks,MAX_CAR_TIRE_SEGMENTS,CAR_TIRE_TRACK_LIFE} from '../src/car-tire-tracks.mjs';
const fixture=()=>{const g=new Game(()=>.5);g.generatedEnvironment='house';g.terrain.fill('grass');g.time=0;return {g,v:{x:600,y:700,w:80,h:144,speed:60,heading:0}};};
const tick=(g,v,dx=0,dy=-5)=>{g.time+=.06;v.x+=dx;v.y+=dy;tickCarTireTracks(g,v);};
test('native tire track follows trailing axle, signed reversal, and no jump across teleport',()=>{
 const {g,v}=fixture();tickCarTireTracks(g,v);tick(g,v);let marks=carTireTrackSegments(g);
 assert.equal(marks.length,2);assert.equal(Math.round(marks[1].x-marks[0].x),64);
 assert.ok(marks.every(q=>q.y>v.y&&q.y2<q.y));
 tick(g,v,270,0);assert.equal(carTireTrackSegments(g).length,2);
 v.speed=-45;tick(g,v,0,4);assert.equal(carTireTrackSegments(g).length,2);
 tick(g,v,0,5);marks=carTireTrackSegments(g);assert.equal(marks.length,4);
 assert.ok(marks.slice(-2).every(q=>q.y<v.y&&q.y2>q.y));
 v.speed=0;tick(g,v,0,0);assert.equal(carTireTrackSegments(g).length,4);
});
test('temporary tracks fade, exclude wet/hover and older game worlds; no serialized data',()=>{
 const {g,v}=fixture();const fields=Object.keys(v);tickCarTireTracks(g,v);tick(g,v);assert.equal(carTireTrackSegments(g).length,2);
 assert.deepEqual(Object.keys(v),fields);
 v.wet=true;tick(g,v);v.wet=false;v.hover=true;tick(g,v);assert.equal(carTireTrackSegments(g).length,2);
 v.hover=false;g.terrain.fill('water');tick(g,v);tick(g,v);assert.equal(carTireTrackSegments(g).length,2);
 const other=fixture().g;assert.equal(carTireTrackSegments(other).length,0);
 g.time+=CAR_TIRE_TRACK_LIFE;assert.equal(carTireTrackSegments(g).length,0);
});
test('bounded batched tire trails fade via canvas opacity, cap and unchanged state',()=>{
 const {g,v}=fixture();tickCarTireTracks(g,v);tick(g,v);tick(g,v);
 let strokes=[];const c={globalAlpha:1,save(){},restore(){this.globalAlpha=1},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes.push(this.globalAlpha)}};
 drawCarTireTracks(c,g);const fresh=Math.max(...strokes);assert.ok(fresh>0);strokes=[];g.time+=3;drawCarTireTracks(c,g);assert.ok(Math.max(...strokes)<fresh);
 const many=Array.from({length:20},(_,i)=>({...v,x:200+i*10,y:300}));
 for(let i=0;i<100;i++){g.time+=.06;for(const car of many){car.y+=3;tickCarTireTracks(g,car);}}
 assert.ok(carTireTrackSegments(g).length<=MAX_CAR_TIRE_SEGMENTS);
});