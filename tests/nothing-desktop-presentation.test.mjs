import test from 'node:test';
import assert from 'node:assert/strict';
import {desktopEmitterVisibility,desktopLightPose,desktopLanternEffect,paintDesktopHeldLights} from '../src/wildbound-desktop-held-light.mjs';
import {desktopBodyDepthOrder} from '../src/wildbound-desktop-body-visibility.mjs';
test('native depth follows the footpoint irrespective of player/ghost submission order',()=>{
 const ghost={id:'ghost',depth:124,sortX:5};
 const behind={id:'behind',depth:98,sortX:5};
 const front={id:'front',depth:146,sortX:5};
 assert.deepEqual(desktopBodyDepthOrder([front,ghost,behind]).map(p=>p.id),['behind','ghost','front']);
});
test('desktop glow uses the held wick size and lift, feathering visibility rather than the body stamp bounds',()=>{
 const actor={sizeFactor:.72,lift:10,lightTime:1,heldLights:[{kind:'lantern',x:14,y:-32,scale:1.8,color:'#ffbd70'}]};
 const point=desktopLightPose(actor,actor.heldLights[0],120,145);
 assert.deepEqual(point,{x:130.08,y:111.96000000000001,scale:1.296});
 assert.equal(desktopEmitterVisibility(100,100,1),1);
 const vis=desktopEmitterVisibility(100,100,1,x=>x<100?'desktop':'below');
 assert.ok(vis>.04&&vis<1);
 const strokes=[];let stops=[];
 const c={globalAlpha:1,save(){},restore(){},createRadialGradient(x,y,r0,x1,y1,r){strokes.push({x,y,r,x1,y1});return {addColorStop(s,color){stops.push([s,color])}};},fillRect(x,y,w,h){strokes.push({x,y,w,h})}};
 paintDesktopHeldLights(c,actor,120,145,'glow',()=> 'desktop');
 assert.equal(strokes.length,2);
 assert.ok(strokes[1].h>128&&strokes[1].w===strokes[1].h);
 assert.equal(stops.at(-1)[0],1);assert.ok(stops.at(-1)[1].endsWith('00'));
 assert.equal(desktopLanternEffect({equipment:{hand1:'lantern'}},43)?.kind,'lantern');
 assert.ok(desktopLanternEffect({inventory:[{type:'torch',qty:1}]},43)?.packed);
 assert.equal(desktopLanternEffect({inventory:[{type:'torch',qty:1}]},43,1),null);
});
