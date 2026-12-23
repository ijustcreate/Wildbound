import test from 'node:test';
import assert from 'node:assert/strict';
import {drawScrapHead} from '../src/scrap-head-art.mjs';
import {ROOM_STATIONS,roomBlocked,storageChestPoints} from '../src/shops.mjs';
test('8 directional head views stay crisp, bounded, distinguish front and rear, and unpowered head has no lit display',()=>{
 const draw=(dir,online)=>{const calls=[];drawScrapHead({fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger));assert.ok(x>=-6&&x+w<=6&&y>=-13&&y+h<=5);calls.push([x,y,w,h,this.fillStyle]);}}, {x:0,y:0},dir,1,online);return calls;};
 const directions=Array.from({length:8},(_,i)=>draw(i,true));
 assert.equal(new Set(directions.map(JSON.stringify)).size,8);
 assert.ok(directions[0].some(x=>x[4]==='#c2fff0'));
 assert.ok(!directions[4].some(x=>x[4]==='#c2fff0'));
 for(let d=0;d<8;d++)assert.ok(!draw(d,false).some(x=>['#c2fff0','#baffea','#79dbce'].includes(x[4])));
});
test('default new vending machine has clearance from chest and preserves front access and physical base',()=>{
 const m=ROOM_STATIONS.vending,chest=storageChestPoints()[2];
 assert.ok(m.y-44>chest.y+6);
 assert.ok(roomBlocked(m.x,m.y));
 assert.ok(!roomBlocked(m.x,m.y+21));
});
