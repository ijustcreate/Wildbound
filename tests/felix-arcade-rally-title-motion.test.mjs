import test from 'node:test';import assert from 'node:assert/strict';
import {rallyTitleRoadAt,rallyTitleRacers,rallyTitleFlagMesh} from '../src/felix-arcade-rally-opening.mjs';
test('curving title road projects a narrower horizon, a broadened foreground and a coherent bend',()=>{
 for(const time of [0,.3,1,4,8]){let previous=rallyTitleRoadAt(0,time);for(let i=1;i<=100;i++){const a=rallyTitleRoadAt(i/100,time);assert(a.y>previous.y&&a.half>previous.half);previous=a;}assert(previous.half>180);assert(previous.x<180);assert.equal(rallyTitleRoadAt(0,time).y,103);}
});
test('real three native racer ids have staggered depths, safe lane locations and aligned headings over animated frames',()=>{
 for(let i=0;i<120;i++){const time=i/30,all=rallyTitleRacers(time);assert.deepEqual(all.map(a=>a.id),['court-car-2','pickup-red','court-car-0']);assert(all[0].y<all[1].y&&all[1].y<all[2].y);for(const a of all){const road=rallyTitleRoadAt(a.depth,time);assert(Math.abs(a.x-road.x)<road.half*.55);assert(a.y<195);assert(Math.abs(a.heading)<Math.PI/2);assert(Number.isFinite(a.scale)&&a.scale>0);}}
 assert.notDeepEqual(rallyTitleRacers(0),rallyTitleRacers(.5));
});
test('checker cloth is a continuously animated mesh with fixed pole seam and proper consistent cell rows',()=>{
 for(const side of [-1,1]){const x=side===1?23:361,one=rallyTitleFlagMesh(x,12,side,0),two=rallyTitleFlagMesh(x,12,side,.42);assert.equal(one.length,5);assert(one.every(r=>r.length===8));for(let row=0;row<5;row++){assert.deepEqual(one[row][0],[x,12+row*5]);assert.deepEqual(two[row][0],one[row][0]);for(let col=1;col<8;col++)assert((one[row][col][0]-one[row][col-1][0])*side>0);}assert.notDeepEqual(two.map(r=>r[7]),one.map(r=>r[7]));}
});
