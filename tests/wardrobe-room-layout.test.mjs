import test from 'node:test';
import assert from 'node:assert/strict';
import {WARDROBE_ROOM,WARDROBE_ROOM_ORIGIN,WARDROBE_ROOM_SCALE,WARDROBE_ROOM_LAYOUT,wardrobeRoomBlocked} from '../src/wardrobe-room-layout.mjs';
const open={doorsOpen:true},closed={doorsOpen:false};
const world=(x,y)=>({x:WARDROBE_ROOM_ORIGIN.x+x*WARDROBE_ROOM_SCALE,y:WARDROBE_ROOM_ORIGIN.y+y*WARDROBE_ROOM_SCALE});
const blocked=(x,y,r,s,from)=>{const p=world(x,y);return wardrobeRoomBlocked(p.x,p.y,r,s,from);};
test('room identity, dimensions and safe controls match authored atlas',()=>{
 assert.equal(WARDROBE_ROOM,'wardrobe-room');
 assert.deepEqual(WARDROBE_ROOM_ORIGIN,{x:7720,y:5160});
 assert.equal(WARDROBE_ROOM_SCALE,2);
 assert.deepEqual(WARDROBE_ROOM_LAYOUT.threshold,world(144,90));
 assert.deepEqual(WARDROBE_ROOM_LAYOUT.testButton,world(46,184));
});
test('outer room, illustrated exit and rear wall cannot be crossed',()=>{
 for(const [x,y] of [[32,120],[256,120],[144,49],[144,204],[29,125],[259,125],[145,211],[144,25]])
  assert.equal(blocked(x,y,10,open),true,[x,y].join(','));
 for(const [x,y] of [[40,120],[248,120],[56,160],[144,193],[60,60]])assert.equal(blocked(x,y,10,closed),false);
});
test('closed cabinet is a hollow room with a physical front, back and side shell',()=>{
 for(const y of [55,65,92,94])assert.equal(blocked(144,y,10,closed),true);
 for(const y of [75,80,84,86])assert.equal(blocked(144,y,10,closed),false);
 for(const y of [84,88,90,92.5,96,100,108])assert.equal(blocked(144,y,14,open),false,'open center y='+y);
 assert.equal(blocked(144,65,12,open),true);
 assert.equal(blocked(104,83,12,open),true);
 assert.equal(blocked(183,83,12,open),true);
 assert.equal(wardrobeRoomBlocked(8008,5334,7,closed),false);
 assert.equal(wardrobeRoomBlocked(8008,5345,14,closed),true);
});
test('swung door footprint and pedestal are physical but leave approach free',()=>{
 assert.equal(blocked(99,89,10,open),true);
 assert.equal(blocked(191,90,10,open),true);
 assert.equal(blocked(99,89,10,closed),false);
 assert.equal(blocked(191,90,10,closed),false);
 assert.equal(blocked(99,102,10,open),false);
 assert.equal(blocked(191,102,10,open),false);
 assert.equal(blocked(46,184,5,open),true);
 assert.equal(blocked(46,193,8,open),false);
 assert.equal(blocked(144,107.5,14,closed),false);
});
test('closed front blocks crossing in either direction, stale intersections can separate',()=>{
 assert.equal(blocked(144,90,10,closed,world(144,88)),true);
 assert.equal(blocked(144,96,10,closed,world(144,99)),true);
 assert.equal(blocked(144,91,10,closed,world(144,92)),false);
 assert.equal(blocked(144,204,10,open,world(144,203)),true);
});
