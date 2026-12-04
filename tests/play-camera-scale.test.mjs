import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraTarget} from '../src/core.mjs';
import {cameraFit,CAMERA_DEFAULTS} from '../src/multiplayer-camera.mjs';
import {lobbyCamera} from '../src/playable-lobby.mjs';
import {playCameraZoom,LOBBY_WORLD_SCALE} from '../src/render-settings.mjs';
import {sharedRoomCamera} from '../src/room-windows.mjs';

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
