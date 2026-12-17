import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraTarget} from '../src/core.mjs';
import {cameraFit,CAMERA_DEFAULTS} from '../src/multiplayer-camera.mjs';
import {lobbyCamera} from '../src/playable-lobby.mjs';
import {playCameraZoom,LOBBY_WORLD_SCALE,followZoom} from '../src/render-settings.mjs';
import {sharedRoomCamera} from '../src/room-windows.mjs';

test('zoom follows exactly until it reaches machine precision and then settles',()=>{
  const k=1-Math.exp(-.05*3);
  for(const target of [1,.85,.78]){
    let zoom=.67;
    for(let i=0;i<300;i++){
      const expected=zoom+(target-zoom)*k;
      zoom=followZoom(zoom,target,k);
      if(Math.abs(target-expected)>Number.EPSILON*16*target)assert.equal(zoom,expected);
    }
    assert.equal(zoom,target);
  }
  assert.equal(followZoom(.9999999999999998,1,k),1);
  assert.equal(followZoom(1.0000000000000004,1,1-Math.exp(-.05*5)),1);
  assert.equal(followZoom(.9999999999999998,1,0),.9999999999999998);
});

test('walking scale survives a room, a narrow window, and a solo split pane',()=>{
 const p={x:700,y:440,roomX:120,roomY:100};
 for(const [w,h] of [[160,120],[480,320],[960,540]]){
  assert.equal(cameraTarget([p],w,h).zoom,1);
  assert.equal(cameraFit([p],w,h,{...CAMERA_DEFAULTS,gameplayScale:true}).zoom,1);
  assert.equal(sharedRoomCamera([p],w,h).zoom,1);
  assert.equal(lobbyCamera(w*2,h*2,[p]).zoom*LOBBY_WORLD_SCALE/2,1);
 }
});
test('only the occupied train seat and driver seat widen a travelling view',()=>{
 const p={x:0,y:0};
 assert.equal(playCameraZoom([{...p,trainRide:{car:0}}]),1);
 assert.equal(playCameraZoom([{...p,trainRide:{car:0,seat:'car0:bench2'}}]),.85);
 assert.equal(playCameraZoom([{...p,vehicleId:'van',vehicleSeat:'driver'}]),.85);
 assert.equal(playCameraZoom([{...p,vehicleId:'van',vehicleSeat:'passenger'}]),1);
 assert.equal(playCameraZoom([{...p,wildLandsRoom:'quidditch-pitch'}]),.78);
 assert.equal(playCameraZoom([{...p,field:{shrinkingCandyRemaining:30}}]),1);
});
test('a shared view widens with player separation and recovers when they regroup',()=>{
 const party=[{x:400,y:400},{x:410,y:400}],settings={...CAMERA_DEFAULTS,gameplayScale:true};
 assert.equal(cameraFit(party,500,300,settings).zoom,1);
 party[1].x+=550;
 const apart=cameraFit(party,500,300,settings).zoom;
 assert.ok(apart<1&&apart>settings.minZoom);
 party[1].x-=550;
 assert.equal(cameraFit(party,500,300,settings).zoom,1);
});
