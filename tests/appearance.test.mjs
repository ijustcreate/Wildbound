import test from 'node:test';
import assert from 'node:assert/strict';
import { Profiles } from '../src/profiles.mjs';
import { DEFAULT_APPEARANCE, EXPLORER_PRESET, HAIR_STYLES } from '../src/appearance.mjs';
import { drawPlayer, defaultPlayerMotion, defaultNativePlayerMotion, directionVector, heldItemWorld, isDefaultExplorer, validatePlayerMotion,playerPose,playerRenderPose,projectPoint,quiverPose } from '../src/player-motion.mjs';
import { defaultExplorerHeadFit } from '../src/default-explorer-head.mjs';
import { greyhavenCastLook } from '../src/greyhaven-cast-art.mjs';
import {renderLayers} from '../src/render-order.mjs';
import { RigStudio } from '../src/player-studio.mjs';
test('Stock explorer art recognizes new and legacy playable defaults', () => {
  const profiles=new Profiles();
  profiles.save=()=>{};
  for(const appearance of [EXPLORER_PRESET,DEFAULT_APPEARANCE,null]){
    const hero=profiles.create('Default '+profiles.data.heroes.length,appearance),player={};
    profiles.assign(player,hero);
    assert.equal(isDefaultExplorer(player),true);
    assert.equal(isDefaultExplorer({appearance:player.appearance,sprite:'player',isPlayer:true}),false);
  }
  const preview={appearance:EXPLORER_PRESET,stockExplorerPreview:true};
  assert.equal(isDefaultExplorer(preview),true);
  for(const build of ['slender','standard','broad']){
    assert.equal(isDefaultExplorer({...preview,appearance:{...EXPLORER_PRESET,build}}),true);
  }
  assert.equal(isDefaultExplorer({...preview,appearance:{...EXPLORER_PRESET,hair:'long'}}),false);
});
test('Native explorers and player-backed NPCs draw the original body pose with the current directional head fit', () => {
  const model=defaultNativePlayerMotion();
  const transforms=[];
  const context=new Proxy({__legacyHumanoid:false,
    translate(x,y){transforms.push(['translate',x,y]);},
    scale(x,y){transforms.push(['scale',x,y]);},
  }, {get:(target,key)=>target[key]??(()=>{})});
  const subject={kind:'player',sprite:'explorer-teal',x:40,y:80,hp:100,groundHeight:3,jumpHeight:7,equipment:{hand1:'wand'}};
  const examples=[
    {name:'Stock explorer',width:1,actor:{...subject,stockExplorerPreview:true,appearance:EXPLORER_PRESET}},
    {name:'Custom explorer',width:1.12,actor:{...subject,appearance:{...DEFAULT_APPEARANCE,build:'broad',hair:'long',shirt:'#5d4b81'}}},
    {name:'Greyhaven Robin',width:.9,actor:greyhavenCastLook(subject,'greyhaven-robin')},
  ];
  for(const {name,width,actor} of examples)for(const [animationAction,playerFrame] of [['idle',0],['run',3.5],['cast',4]])for(let d=0;d<8;d++){
    const [faceX,faceY]=directionVector(d);
    const poseActor={...actor,faceX,faceY,animationAction,playerFrame};
    const label=[name,animationAction,'direction '+d].join(', ');
    const raw=playerPose(poseActor,0,model);
    assert.deepEqual(playerRenderPose(poseActor,0,model),raw,label);
    const projected=joint=>{const [x,y,z]=raw[joint];return projectPoint([x*width,y,z],d);};
    transforms.length=0;
    const drawn=drawPlayer(context,poseActor,0,model);
    for(const joint of ['pelvis','chest','shoulderR','elbowR','handL','handR'])assert.deepEqual(drawn[joint],projected(joint),label+', '+joint);
    for(const foot of ['footL','footR'])assert.equal(drawn[foot].y,projected(foot).y,label+', '+foot+' contact');
    const head=projected('head');
    assert.deepEqual(drawn.head,{...head,y:head.y+1},label+', head seated at the collar');
    const {scale,anchorY}=defaultExplorerHeadFit(d);
    assert.ok(transforms.some(([method,x,y],i)=>method==='scale'&&x===scale&&y===scale&&
      transforms[i-1]?.[0]==='translate'&&transforms[i-1][1]===drawn.head.x&&transforms[i-1][2]===drawn.head.y+anchorY),label+', directional head fit');
    const size=43,hand=drawn.handR;
    assert.deepEqual(heldItemWorld(poseActor,'hand1',0,model,size),{
      x:poseActor.x+hand.x*size/48,
      y:poseActor.y-poseActor.jumpHeight-poseActor.groundHeight+hand.y*size/48,
    },label+', held-item anchor');
  }
});

test('Saved humanoidBaseFit part art still draws on the original rig pose', () => {
  const model=defaultNativePlayerMotion();
  const authoredColor='#df29ac';
  model.boneSprites={'Body and pelvis':{0:{width:1,height:1,x:0,y:0,palette:['transparent',authoredColor],pixels:[1],humanoidBaseFit:true}}};
  const actor={hp:100,faceX:0,faceY:1,animationAction:'idle',playerFrame:0,appearance:DEFAULT_APPEARANCE};
  const authoredPixels=[],scales=[];
  const context=new Proxy({__legacyHumanoid:false,
    fillRect(x,y,w,h){if(this.fillStyle===authoredColor)authoredPixels.push([x,y,w,h]);},
    scale(x,y){if(x===y)scales.push(x);},
  }, {get:(target,key)=>target[key]??(()=>{})});
  const raw=playerPose(actor,0,model);
  assert.deepEqual(playerRenderPose(actor,0,model),raw);
  const drawn=drawPlayer(context,actor,0,model);
  const pelvis=projectPoint(raw.pelvis,0);
  assert.deepEqual(drawn.pelvis,pelvis);
  assert.deepEqual(authoredPixels,[[Math.round(pelvis.x),Math.round(pelvis.y),1,1]]);
  assert.ok(scales.includes(defaultExplorerHeadFit(0).scale));
});
test('Appearance persists with a character independently of stat-bearing gear', () => {
  const profiles = new Profiles(); profiles.save = () => {};
  const hero = profiles.create('Cosmetic test', DEFAULT_APPEARANCE), player = {};
  profiles.assign(player,hero);
  assert.deepEqual(player.appearance,DEFAULT_APPEARANCE);
  assert.equal(player.equipment.hair,undefined);
  player.appearance.hair = 'long';
  profiles.capture({players:[player],sharedStash:[]});
  assert.equal(hero.appearance.hair,'long');
});
test('All hairstyles render in eight directions and equipment adjustments round-trip', () => {
  const model=defaultPlayerMotion();
  model.wearables={hat:{0:{x:2,y:-1,scale:1.2,rotation:10,pixels:Array(256).fill('#ffffff')}}};
  assert.ok(validatePlayerMotion(JSON.parse(JSON.stringify(model))));
  let pixels=0;
  const c={save(){},restore(){},translate(){},rotate(){},scale(){},fillRect(...v){assert.ok(v.every(Number.isFinite));pixels++;}};
  for (const hair of Object.keys(HAIR_STYLES)) for(let d=0;d<8;d++) {
    const [faceX,faceY]=directionVector(d);
    drawPlayer(c,{faceX,faceY,appearance:{...DEFAULT_APPEARANCE,hair},equipment:d===0?{head:'hat'}:{}},0,model);
  }
  assert.ok(pixels>100);
});
test('Equipped quivers render saved heroes and inventory-free previews in all directions', (t) => {
  const c=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>{target[key]=value;return true;}});
  const originalDocument=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>c})};
  t.after(()=>{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;});
  const model=defaultPlayerMotion();
  for(const inventory of [undefined,[],[{type:'arrow',qty:8}],[{type:'starter_arrow',qty:8}]])for(let d=0;d<8;d++){
    const [faceX,faceY]=directionVector(d);
    assert.doesNotThrow(()=>drawPlayer(c,{faceX,faceY,inventory,equipment:{back:'starter_quiver'},appearance:DEFAULT_APPEARANCE},0,model));
  }
});

test('New studios and newly selected rigs start paused', () => {
  const studio=new RigStudio(()=>{});
  assert.equal(studio.playing,false);
  studio.setSubject('water_elemental');
  assert.equal(studio.playing,false);
  assert.ok(studio.model.joints[studio.selected]);
});

test('Slim quiver follows animated torso and stays on its back despite saved layer orders',()=>{
 const c=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>{target[key]=value;return true;}});
 const model=defaultPlayerMotion();
 for(const action of ['idle','walk','run','draw','ranged','dash','mine','carry','death','sleep'])for(let d=0;d<8;d++)for(const time of [0,.3,.7]){
  const [faceX,faceY]=directionVector(d),actor={faceX,faceY,animationAction:action,hp:100,equipment:{back:'starter_quiver'},inventory:[{type:'arrow',qty:3}]};
  const q=quiverPose(playerPose(actor,time,model),d);
  assert.ok(Object.values(q.top).every(Number.isFinite));assert.equal(q.width,4);
  model.renderOrder={[d]:['Body and pelvis','Head','Quiver']};
  drawPlayer(c,actor,time,model);const order=renderLayers(model,d);
  assert.equal(order.indexOf('Quiver')<order.indexOf('Body and pelvis'),q.behind,`${action} ${d} ${time}`);
 }
 const actor={animationAction:'idle'},q=quiverPose(playerPose(actor,0,model),0);
 assert.ok(Math.hypot(q.top.x-q.bottom.x,q.top.y-q.bottom.y)>q.width*3);
});

test('Bow ready pose keeps hands forward, feet planted, and correct saved-order occlusion',()=>{
 const c=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>{target[key]=value;return true;}});
 const model=defaultPlayerMotion();
 for(let d=0;d<8;d++)for(const inventory of [[],[{type:'arrow',qty:3}]]){
  const [faceX,faceY]=directionVector(d),actor={faceX,faceY,hp:100,animationAction:'idle',equipment:{hand1:'bow'},inventory};
  const pose=playerPose(actor,0,model);assert.ok(pose.handL[1]>pose.chest[1]);assert.ok(pose.handR[1]>pose.chest[1]);
  assert.ok(pose.footR[0]>pose.footL[0]);model.renderOrder={[d]:['Body and pelvis','Bow']};
  drawPlayer(c,actor,0,model);const order=renderLayers(model,d);
  if(d>=3&&d<=5)assert.ok(order.indexOf('Bow')<order.indexOf('Body and pelvis'));
  if(d===0)assert.ok(order.indexOf('Bow')>order.indexOf('Body and pelvis'));
 }
});
test('shields and wands stay visible at their holding forearm at every viewing angle',()=>{
 const c=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>{target[key]=value;return true;}});
 const model=defaultPlayerMotion();
 for(const action of ['idle','walk','run','cast','block'])for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d);
  const actor={faceX,faceY,appearance:DEFAULT_APPEARANCE,equipment:{hand1:'starter_wand',hand2:'starter_shield'},animationAction:action,hp:100};
  model.renderOrder={[d]:['Held item L','Held item R','Body and pelvis','Arm L','Arm R']};
  const pose=drawPlayer(c,actor,.32,model);
  const order=renderLayers(model,d);
  for(const side of ['L','R']){
   const arm=order.indexOf(`Arm ${side}`),held=order.indexOf(`Held item ${side}`);
   assert.ok(arm>=0&&held>=0,`${action} ${d} ${side} drawn`);
   const forearm=order.indexOf(`Forearm ${side}`);
   assert.ok(held>(forearm>=0?forearm:arm),`${action} ${d} ${side} grip remains visible above its own forearm`);
  }
 }
});
