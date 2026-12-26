import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetVector,cabinetKeyVector,cabinetPadVector,cabinetMenuDirection,
 cabinetStrongestVector,cabinetJoystickVector,cabinetOwnerPane,cabinetLayout} from '../src/felix-arcade-cabinet-input.mjs';

const close=(x,y,tolerance=.001)=>assert.ok(Math.abs(x-y)<tolerance,`${x} != ${y}`);
const zero={x:0,y:0};
const pad=(axes=[0,0],held=[])=>({axes,buttons:Array.from({length:16},(_,index)=>({pressed:held.includes(index)}))});
test('keyboard and d-pad diagonal normalization prevents speed boost and opposing keys cancel',()=>{
  const keyboard=cabinetKeyVector(['KeyW','ArrowUp','KeyD','ArrowRight']);
  close(keyboard.x,Math.SQRT1_2);close(keyboard.y,-Math.SQRT1_2);
  assert.deepEqual(cabinetKeyVector(['KeyW','ArrowDown']),zero);
  assert.deepEqual(cabinetKeyVector(['KeyW','ArrowDown','ArrowLeft','KeyD']),zero);
  const diagonal=cabinetPadVector(pad([.35,.40],[12,15]));
  close(diagonal.x,Math.SQRT1_2);close(diagonal.y,-Math.SQRT1_2);
});
test('radial analog dead-zone, finite vectors and d-pad precedence',()=>{
  assert.deepEqual(cabinetPadVector(pad([.12,.11])),zero);
  assert.deepEqual(cabinetVector(NaN,undefined,.18),zero);
  const full=cabinetPadVector(pad([1,1]));close(Math.hypot(full.x,full.y),1);
  const mid=cabinetPadVector(pad([.59,0]));close(mid.x,.5);
  const pressed=cabinetPadVector(pad([1,0],[14]));assert.deepEqual(pressed,{x:-1,y:0});
});
test('one owner action vector per frame; does not sum joystick, pad, or keyboard movement',()=>{
  assert.deepEqual(cabinetStrongestVector({x:.3,y:0},{x:0,y:.8},{x:0,y:.1}),{x:0,y:.8});
  assert.equal(cabinetMenuDirection({x:.1,y:.2}),0);
  assert.equal(cabinetMenuDirection({x:-.5,y:.4}),-1);
  assert.equal(cabinetMenuDirection({x:-.2,y:.7}),1);
});
test('pointer joystick computes movement relative to actual CSS view and clamps overshoot',()=>{
  const r={left:10,top:20,width:100,height:80};
  assert.deepEqual(cabinetJoystickVector(60,60,r),zero);
  assert.deepEqual(cabinetJoystickVector(140,60,r),{x:1,y:0});
  const v=cabinetJoystickVector(0,0,r);close(Math.hypot(v.x,v.y),1);assert.ok(v.x<0&&v.y<0);
});
test('native split pane maps correctly into CSS viewport for each owner',()=>{
  const viewport={left:0,top:0,width:1280,height:720};
  const renderer={viewport:{w:640,h:360},canvas:{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})},splitViews:[
    {x:0,y:0,w:320,h:360,centroid:{x:160,y:180},players:[{id:1}]},
    {x:320,y:0,w:320,h:360,centroid:{x:480,y:180},players:[{id:2}]},
  ]};
  assert.deepEqual(cabinetOwnerPane(renderer,1,viewport),{x:0,y:0,w:640,h:720,split:true});
  assert.deepEqual(cabinetOwnerPane(renderer,2,viewport),{x:640,y:0,w:640,h:720,split:true});
  assert.deepEqual(cabinetOwnerPane(renderer,3,viewport),{x:0,y:0,w:1280,h:720,split:false});
});
test('dynamic cell conservatively keeps all four cabinet corners inside owner polygon',()=>{
  const viewport={left:0,top:0,width:1200,height:1000};
  const poly=[{x:0,y:0},{x:1000,y:0},{x:1000,y:600},{x:0,y:1000}];
  const renderer={viewport:{w:1200,h:1000},canvas:{getBoundingClientRect:()=>({left:0,top:0,width:1200,height:1000})},
    splitViews:[{x:0,y:0,w:1000,h:1000,centroid:{x:450,y:400},poly,players:[{id:1}]}]};
  const pane=cabinetOwnerPane(renderer,1,viewport);
  assert.equal(pane.split,true);
  for(const x of [pane.x,pane.x+pane.w])for(const y of [pane.y,pane.y+pane.h]){
    assert.ok(x>=0&&x<=1000&&y>=0&&y<=1000-.4*x+.01);
  }
});
test('short portrait and landscape retain physical control chrome without changing 16:9 canvas ratio',()=>{
  for(const [w,h] of [[1920,1080],[1280,720],[390,844],[844,390],[640,360],[320,480],[520,280]]){
    const layout=cabinetLayout({x:0,y:0,w,h,split:false});
    assert.ok(layout.width<w&&layout.height<h);
    const chrome=layout.tiny?158:layout.compact?203:300;
    const bezel=layout.tiny?26:layout.compact?40:70;
    assert.ok(chrome+Math.max(0,layout.width-bezel)*9/16 <=layout.height+1,`${w}×${h}: ${JSON.stringify(layout)}`);
  }
});
