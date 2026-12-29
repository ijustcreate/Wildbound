import test from 'node:test';
import assert from 'node:assert/strict';
import {landingPadActive, LobbyLanding} from '../src/lobby-landing.mjs';
import {readBrowserGamepads} from '../src/gamepads.mjs';

const pad = () => ({index:0,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]});
test('title accepts controller buttons and triggers but ignores analog stick movement',()=>{
  const p=pad();assert.equal(landingPadActive(p),false);
  for(let i=0;i<p.buttons.length;i++){p.buttons[i].pressed=true;assert.equal(landingPadActive(p),true);p.buttons[i].pressed=false;}
  p.buttons[6].value=.7;assert.equal(landingPadActive(p),true);p.buttons[6].value=0;
  for(let i=0;i<4;i++){p.axes[i]=-.6;assert.equal(landingPadActive(p),false);p.axes[i]=.12;assert.equal(landingPadActive(p),false);p.axes[i]=0;}
});
test('joining controller must return to neutral before explorer UI receives its next gesture',()=>{
  const landing=Object.create(LobbyLanding.prototype),p=pad();landing.releasePads=new Set([0]);
  p.buttons[0].pressed=true;assert.equal(landing.waitingForRelease(p),true);assert.equal(landing.waitingForRelease(p),true);
  p.buttons[0].pressed=false;assert.equal(landing.waitingForRelease(p),true);
  p.buttons[0].pressed=true;assert.equal(landing.waitingForRelease(p),false);
});

test('missing and disconnected gamepad event snapshots cannot claim a landing player',()=>{
  assert.equal(landingPadActive(null),false);
  assert.equal(landingPadActive({connected:true}),false);
  assert.equal(landingPadActive({connected:false,buttons:[{pressed:true,value:1}]}),false);
  assert.equal(landingPadActive({connected:true,buttons:[null,{pressed:true,value:1}]}),true);
});
test('temporary browser Gamepad API rejection returns no pads and can recover',()=>{
  const available=[null,pad()];
  let blocked=true;
  const nav={getGamepads(){if(blocked)throw new DOMException('Denied','SecurityError');return available;}};
  assert.deepEqual(readBrowserGamepads(nav),[]);
  assert.deepEqual(readBrowserGamepads({}),[]);
  blocked=false;
  assert.equal(readBrowserGamepads(nav),available);
});
test('handheld title only advertises its built-in controller; desktop and phone retain their prompts',()=>{
 const oldD=globalThis.document,oldW=globalThis.window,oldH=globalThis.wildboundHandheld;
 const makeNode=()=>({className:'',innerHTML:'',setAttribute(){},querySelector(){return {after(){},onclick:null,hidden:false};}});
 globalThis.document={createElement:makeNode,querySelector(){return null;}};
 globalThis.window={addEventListener(){}};
 try{
   for(const [handheld,touch] of [[false,false],[false,true],[true,false],[true,true]]){
     globalThis.wildboundHandheld=handheld?{enabled:true}:undefined;
     let device=null,active=true;
     const landing=new LobbyLanding({area:{append(){}},available:()=>active,join:(d)=>{active=false;device=d;return true;},touch:touch?{enabled:()=>true,settings(){}}:undefined});
     if(handheld){assert.match(landing.node.innerHTML,/Press any button to start/);assert.doesNotMatch(landing.node.innerHTML,/keyboard/i);assert.equal(landing.touch,undefined);assert.doesNotMatch(landing.node.className,/has-touch-landing/);}
     else {assert.match(landing.node.innerHTML,/Press any key or controller button to start/);assert.match(landing.node.innerHTML,/Keyboard · Controller/);assert.equal(!!landing.touch,touch);}
     const p=pad();p.buttons[0].pressed=true;
     assert.equal(landing.activate('pad:0',p),true);
     assert.equal(device,'pad:0');assert.equal(landing.node.hidden,true);
   }
 }finally{globalThis.document=oldD;globalThis.window=oldW;globalThis.wildboundHandheld=oldH;}
});
