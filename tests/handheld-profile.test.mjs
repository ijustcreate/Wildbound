import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {handheldProfile,handheldRasterScale,handheldDensityLimit,HANDHELD_FACE_NAMES,handheldPadText,createHandheldFrameGate} from '../src/handheld-profile.mjs';
import {resizeGameSurface} from '../src/render-settings.mjs';
import {controllerButtonNames,controllerMenuButtons,DEFAULT_MAPPING} from '../src/controls.mjs';
const profile={enabled:true,rasterScale:1,targetFps:30};
test('Ordinary desktop/web keeps current render density and uncapped presentation',()=>{
 assert.equal(handheldProfile({}),null);assert.equal(handheldRasterScale(2,null),2);assert.equal(handheldDensityLimit(2,null),2);
 const gate=createHandheldFrameGate();for(let i=0;i<100;i++)assert.equal(gate(i),true);
 assert.equal(handheldPadText('A confirm / B exit','pad:0',null),'A confirm / B exit');
});
test('Handheld keeps native camera dimensions at 720x480 with quarter raster area',()=>{
 globalThis.wildboundHandheld=profile;
 try{
  const canvas={clientWidth:720,clientHeight:480,width:0,height:0};const ctx={setTransform(...p){this.transform=p}};
  assert.deepEqual(resizeGameSurface(canvas,ctx,2),{w:360,h:240,scale:1});
  assert.equal(canvas.width,360);assert.equal(canvas.height,240);assert.equal(ctx.imageSmoothingEnabled,false);
 }finally{delete globalThis.wildboundHandheld;}
});
test('Frame gate targets 30 from 60 Hz and resets after a stall',()=>{
 const gate=createHandheldFrameGate(30);let draws=0;
 for(let i=0;i<120;i++)if(gate(i*1000/60))draws++;
 assert.equal(draws,60);assert.equal(gate(20000),true);assert.equal(gate(20001),false);assert.equal(gate(20034),true);
});
test('Physical face indexes and shoulders match the shell, actions stay positional',()=>{
 const names=controllerButtonNames('handheld');
 assert.deepEqual(Object.values(names).slice(0,16),HANDHELD_FACE_NAMES);
 assert.equal(names[DEFAULT_MAPPING.attack],'Y');assert.equal(names[DEFAULT_MAPPING.jump],'B');assert.equal(names[DEFAULT_MAPPING.interact],'X');assert.equal(names[DEFAULT_MAPPING.loot],'A');
 assert.equal(names[DEFAULT_MAPPING.block],'L2');assert.equal(names[DEFAULT_MAPPING.dodge],'R2');
 assert.equal(names[controllerMenuButtons('handheld').confirm],'B');assert.equal(names[controllerMenuButtons('handheld').back],'A');
 assert.equal(handheldPadText('A rotate / Y drop / X hold / B exit · LB','pad:0',profile),'B rotate / X drop / Y hold / A exit · L1');
 assert.equal(handheldPadText('A text','keyboard',profile),'A text');
});
test('Preflight only supplies absent preferences and keeps separate game data',()=>{
 const settings=new Map([['wildbound-shadow-style','dynamic']]);
 const ctx={document:{documentElement:{dataset:{}}},localStorage:{getItem:k=>settings.get(k)??null,setItem:(k,v)=>settings.set(k,v)}};
 runInNewContext(readFileSync(new URL('../src/handheld-preflight.js',import.meta.url),'utf8'),ctx);
 assert.equal(ctx.document.documentElement.dataset.wildboundHandheld,'rg34xxsp');assert.equal(ctx.wildboundHandheld.targetFps,30);
 assert.equal(settings.get('wildbound-shadow-style'),'dynamic');assert.equal(settings.get('wildbound-adaptive-effects'),'on');assert.equal(settings.get('wildbound-controller-family'),'handheld');
});
