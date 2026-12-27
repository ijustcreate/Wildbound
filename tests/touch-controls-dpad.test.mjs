import test from 'node:test';
import assert from 'node:assert/strict';
import {mountTouchControls} from '../src/touch-controls.mjs';

// A small event/capture DOM double. It invokes the real mounted controls with
// the retained pointer target, not repeated pointerdowns on adjacent buttons.
class Element {
  constructor(rect={left:0,top:0,width:132,height:132}, action) {
    this.rect=rect; this.dataset=action?{touchAction:action}:{};
    this.attrs=new Map(); this.captured=new Set(); this.listeners=new Map();
    this.style={setProperty(){}};
    const classes=new Set();
    this.classList={contains:k=>classes.has(k), toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
  }
  setAttribute(k,v){this.attrs.set(k,v)}
  removeAttribute(k){this.attrs.delete(k)}
  hasAttribute(k){return this.attrs.has(k)}
  toggleAttribute(k,v){if(v)this.setAttribute(k,'');else this.removeAttribute(k)}
  getBoundingClientRect(){return this.rect}
  setPointerCapture(id){this.captured.add(id)}
  hasPointerCapture(id){return this.captured.has(id)}
  releasePointerCapture(id){this.captured.delete(id);this.onlostpointercapture?.(ev('lostpointercapture',id,0,0))}
  addEventListener(k,fn){this.listeners.set(k,fn)}
}
const ev=(type,pointerId,clientX,clientY)=>({type,pointerId,clientX,clientY,button:0,pointerType:'touch',preventDefault(){}});
function fixture() {
  const pad=new Element({left:0,top:0,width:120,height:120});pad.firstElementChild=new Element();
  const a=new Element(), overlay=new Element(), join=new Element();
  const actions=new Element(),utilities=new Element(),select=new Element();
  const arcade=['tvup','tvleft','tvright','tvdown'].map(x=>new Element(undefined,x));
  const adventure=['interact','attack','jump','dodge','block'].map(x=>new Element({left:210,top:50,width:52,height:52},x));
  const util=['pause','potion','inventory'].map(x=>new Element(undefined,x));
  const all=[...arcade,...adventure,...util]; const button=key=>all.find(b=>b.dataset.touchAction===key);
  const actionSelector=s=>s.match(/data-touch-action="([^"]+)"/)?.[1];
  actions.querySelector=s=>button(actionSelector(s));utilities.querySelector=s=>button(actionSelector(s));
  a.querySelectorAll=()=>arcade;
  overlay.querySelector=s=>({'.touch-join':join,'.touch-pad':pad,'.touch-arcade':a,'.touch-actions':actions,'.touch-utilities':utilities}[s]);
  overlay.querySelectorAll=()=>all.filter(b=>b.dataset.touchAction!=='pause');
  const option=new Element();option.querySelector=()=>select;
  const body=new Element();body.append=()=>{};
  const doc=new Element();doc.body=body;doc.documentElement=new Element();doc.createElement=()=>overlay;
  const win=new Element();Object.assign(win,{innerHeight:844,innerWidth:390,visualViewport:new Element()});
  const prior={};
  for(const [key,value] of Object.entries({window:win,document:doc,localStorage:{getItem:()=> 'on',setItem(){}},matchMedia:()=>({matches:true})})){
    prior[key]=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
  }
  const controls=mountTouchControls({option,join(){},pause(){},settings(){}});
  const read=(arcadeMode=true,now=performance.now(),playing=true)=>controls.read({screen:'lobby',playing,canJoin:false,arcade:arcadeMode},now);
  const dirs=(...expected)=>{
    const state=read(true);
    assert.deepEqual(['up','left','right','down'].filter(d=>state['tv'+d[0].toUpperCase()+d.slice(1)]),expected);
    assert.deepEqual(arcade.filter(b=>b.hasAttribute('data-held')).map(b=>b.dataset.touchAction.slice(2)),expected);
  };
  const down=(id,x,y,target)=>{const e=ev('pointerdown',id,x,y);button(target)?.onpointerdown?.(e);a.onpointerdown?.(e)};
  const move=(id,x,y,target)=>{const e=ev('pointermove',id,x,y);if(a.hasPointerCapture(id))a.onpointermove?.(e);else if(target)button(target)?.onpointermove?.(e)};
  const release=(id,x,y,type='pointerup',target)=>{const e=ev(type,id,x,y);if(a.hasPointerCapture(id)){a['on'+type]?.(e);a.releasePointerCapture(id)}else if(target)button(target)?.['on'+type]?.(e)};
  const dispose=()=>{controls.reset();for(const [key,descriptor] of Object.entries(prior)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]}};
  read(true);
  return {a,pad,arcade,button,read,dirs,down,move,release,controls,win,doc,select,dispose};
}
test('same held contact moves from up to right, diagonal, center, left, down and outside then returns',()=>{
 const f=fixture();
 try {
  f.down(1,66,22,'tvup');f.dirs('up');
  // The up button remains the original touch target even during the glide.
  f.move(1,110,66,'tvup');f.dirs('right');
  f.move(1,110,22,'tvup');f.dirs('up','right');
  f.move(1,66,66,'tvup');f.dirs();
  f.move(1,22,66,'tvup');f.dirs('left');
  f.move(1,66,110,'tvup');f.dirs('down');
  f.move(1,155,66,'tvup');f.dirs();
  f.move(1,110,66,'tvup');f.dirs('right');
  f.release(1,110,66,'pointerup','tvup');f.dirs();
 } finally {f.dispose()}
});
test('ordinary quick touch tap keeps the brief input pulse, but no held highlight',()=>{
 const f=fixture();
 try {
  f.down(1,22,66,'tvleft');f.dirs('left');
  f.release(1,22,66,'pointerup','tvleft');
  assert.equal(f.read(true).tvLeft,true);
  assert.equal(f.button('tvleft').hasAttribute('data-held'),false);
  assert.equal(f.read(true,performance.now()+150).tvLeft,false);
  // Keyboard/assistive click activation still supplies a tap.
  f.button('tvup').onclick({detail:0});assert.equal(f.read(true).tvUp,true);
 } finally {f.dispose()}
});
test('quick slide and release cannot reassert the departed arrow even inside tap window',()=>{
 const f=fixture();
 try {
  f.down(1,66,22,'tvup');f.move(1,110,66,'tvup');f.release(1,110,66,'pointerup','tvup');f.dirs();
  f.down(2,22,66,'tvleft');f.release(2,66,66,'pointerup','tvleft');f.dirs();
 } finally {f.dispose()}
});
test('separate attack and jump contacts continue while directional thumb glides',()=>{
 const f=fixture();
 try {
  f.down(1,110,66,'tvright');
  f.button('jump').onpointerdown(ev('pointerdown',2,236,76));
  f.button('attack').onpointerdown(ev('pointerdown',3,236,76));
  assert.equal(f.read(true).tvA,true);assert.equal(f.read(true).tvX,true);
  f.move(1,22,66,'tvright');
  assert.equal(f.read(true).tvLeft,true);assert.equal(f.read(true).tvRight,false);
  assert.equal(f.read(true).tvA,true);assert.equal(f.read(true).tvX,true);
  f.release(1,22,66,'pointercancel','tvright');f.dirs();
  assert.equal(f.read(true).tvA,true);assert.equal(f.read(true).tvX,true);
  f.button('jump').onpointercancel(ev('pointercancel',2,236,76));
  f.button('attack').onpointercancel(ev('pointercancel',3,236,76));
  assert.equal(f.read(true).tvA,false);assert.equal(f.read(true).tvX,false);
 } finally {f.dispose()}
});
test('independent D-pad contacts do not clear the other held arrow',()=>{
 const f=fixture();
 try {
  f.down(1,66,22,'tvup');f.down(2,110,66,'tvright');f.dirs('up','right');
  f.release(2,110,66,'pointercancel','tvright');f.dirs('up');
  f.release(99,0,0,'pointercancel','tvup');f.dirs('up');
  f.a.releasePointerCapture(1);f.dirs();
 } finally {f.dispose()}
});
test('deactivate/blur/resize/re-enter clears contacts and ordinary joystick keeps its direction',()=>{
 const f=fixture();
 try {
  f.down(1,66,22,'tvup');f.dirs('up');
  f.read(false);assert.equal(f.a.inert,true);assert.equal(f.a.hasPointerCapture(1),false);
  f.move(1,22,66,'tvup');f.read(true);f.dirs();
  f.down(2,22,66,'tvleft');f.dirs('left');f.win.listeners.get('blur')();f.dirs();
  f.down(3,110,66,'tvright');f.win.listeners.get('resize')();f.dirs();
  f.down(4,66,110,'tvdown');f.doc.listeners.get('visibilitychange')();f.dirs();
  f.down(5,66,22,'tvup');f.read(true,performance.now(),false);f.read(true);f.dirs();
  f.read(false);f.pad.onpointerdown(ev('pointerdown',6,100,60));
  const ordinary=f.read(false);assert.ok(ordinary.x>.3);assert.equal(ordinary.touchArcade,false);assert.equal(ordinary.tvRight,true);
  f.pad.onpointerup(ev('pointerup',6,100,60));assert.equal(f.read(false).x,0);
 } finally {f.dispose()}
});
