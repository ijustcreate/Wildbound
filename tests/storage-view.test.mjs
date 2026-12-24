import test from 'node:test';
import assert from 'node:assert/strict';
import {storagePanelBox,storageRoomCamera,storageRoomRepresentative} from '../src/storage-view.mjs';
test('storage stays narrow for part of a party and widens only when everyone shares its room',()=>{
 const p={id:1,room:9},q={id:2,room:null},g={players:[p,q],portals:[{id:9,owner:1}]},bounds={width:1600,height:900},rail={x:8,y:8,width:800,height:800,side:'left'};
 const narrow=storagePanelBox(g,p,bounds,rail);assert.equal(narrow.width,420);assert.equal(narrow.side,'left');
 q.room=10;assert.equal(storagePanelBox(g,p,bounds,rail).width,420);
 q.room=9;const shared=storagePanelBox(g,p,bounds,rail);assert.equal(shared.width,598);assert.equal(shared.side,'center');
 assert.equal(storageRoomRepresentative(g,p),true);assert.equal(storageRoomRepresentative(g,q),false);
 p.ui={panel:'pack'};assert.equal(storageRoomRepresentative(g,q),true);
});
test('storage keeps the incoming world scale while framing the actor within the room',()=>{
 const p={id:1,room:9,roomX:42,roomY:198},g={players:[p]};
 for(const [width,height,zoom] of [[100,160,1.7],[200,300,1.35],[600,500,.85]]){
  const camera=storageRoomCamera(g,p,width,height,zoom);
  assert.equal(camera.zoom,zoom);
  assert.ok(Math.abs(p.roomX-camera.x)*zoom<=width/2);
  assert.ok(Math.abs(p.roomY-camera.y)*zoom<=height/2);
 }
});

test('Hemming backdrop reserves the right-hand space for its owner-facing UI',()=>{
 const p={id:1,room:9},g={players:[p]},bounds={width:1240,height:780},rail={width:564,height:744,side:'left'};
 const room=storagePanelBox(g,p,bounds,rail,true);assert.equal(room.side,'left');assert.equal(room.x,18);assert.ok(room.x+room.width<=588);
 assert.equal(storagePanelBox(g,p,bounds,rail).side,'center');
});
