import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeIceAt} from '../src/wild-native-biomes.mjs';
import {waterAt} from '../src/environment.mjs';
import {classicIceAt} from '../src/ice-world.mjs';
import {FIGURE_SKATES,iceTrackCount,drawIceSkateTracks,iceSurfaceMotion,trackIceStride} from '../src/ice-skating.mjs';
import {ITEMS,fitsSlot} from '../src/items.mjs';
import {playerAction,playerFrame,playerModelFor,playerPose} from '../src/player-motion.mjs';
import {overlookMazeFor,interactOverlookChest} from '../src/overlook-maze.mjs';
import {LocomotionHistory} from '../src/native-locomotion.mjs';
import {fittedEquipment} from '../src/explorer-equipment.mjs';
import {paintFigureSkates,drawFigureSkate} from '../src/figure-skate-art.mjs';

function setup(wild){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');
 g.start();g.persist=()=>{};g.onSound=()=>{};
 if(wild){enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);}
 else{g.generatedEnvironment='ice';g.terrain.fill('ice');g.scenery=[];g.openingBoard=null;g.phase='play';}
 g.enemies=[];p.equipment.hand1=p.equipment.hand2=null;
 Object.assign(p,{x:wild?9200:400,y:wild?5904:420,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,ui:null,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0});
 return {g,p};
}
function tick(g,input={},n=1){for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}}
for(const wild of [false,true])test((wild?'Wilds':'Classic')+' boots coast standing, skates increase speed and draw twin trails; no step drift after input release',()=>{
 const {g,p}=setup(wild),x=p.x,y=p.y;
 assert.equal(wild?nativeIceAt(g.trainTest,x,y):classicIceAt(g,x,y),true);
 tick(g,{x:1},22);const normal=p.x-x;assert.ok(normal>10);
 const sx=p.x,step=p.step;tick(g,{},5);
 assert.ok(p.x>sx+.5,'inertia continues');assert.equal(p.moving,false);assert.equal(p.step,step);assert.equal(playerAction(p),'idle');assert.equal(playerFrame(p,g.time),0);
 Object.assign(p,{x,y,slideX:0,slideY:0});p.equipment.feet=FIGURE_SKATES;
 tick(g,{x:1},22);const fast=p.x-x;assert.ok(fast>normal*1.28,`normal ${normal} vs skates ${fast}`);
 assert.equal(playerAction(p),'skate');
 const model=playerModelFor(p);assert.ok(model.clips.skate);assert.equal(fittedEquipment(p,model,ITEMS).actor.equipment.feet,FIGURE_SKATES,'tailored native renderer preserves specialized skate item and its clip');
 const pose1=playerPose({...p,poseTime:0},0),pose2=playerPose({...p,poseTime:.27},0);
 assert.notDeepEqual(pose1.footL,pose2.footL);
 assert.ok(iceTrackCount(g)>0);
 const sx2=p.x,step2=p.step;tick(g,{},5);assert.ok(p.x>sx2+1);assert.equal(p.moving,false);assert.equal(p.step,step2);assert.equal(playerAction(p),'idle');
 assert.equal(playerFrame(p,g.time),0);
});
test('skate physics resets on land, water, jump and mounted movement, non-equipped inventory skates do not speed up',()=>{
 const p={id:1,equipment:{feet:FIGURE_SKATES},hp:10,x:0,y:0};
 iceSurfaceMotion(p,true,0,1,0,135,.1);assert.equal(p.iceSkating,true);
 for(const prop of ['swimming','broomMount','jumpHeight','groundHeight','dashTime','controlledFollowerId']){
  p[prop]=1;assert.deepEqual(iceSurfaceMotion(p,true,0,1,0,135,.1),{dx:13.5,dy:0});assert.equal(p.slideX,0);assert.equal(p.iceSkating,false);p[prop]=0;
 }
 p.equipment.feet=null;p.inventory=[{type:FIGURE_SKATES,qty:1}];
 for(let i=0;i<60;i++)iceSurfaceMotion(p,true,0,1,0,135,.05);
 assert.ok(p.slideX<=135);assert.deepEqual(iceSurfaceMotion(p,false,0,1,0,135,.1),{dx:13.5,dy:0});assert.equal(p.iceGlide,false);
});
test('runtime tracks bounded and transient, only recorded when on intact ice; draw actual separate twin lines',()=>{
 const g={time:0,terrain:[]},p={id:1,x:0,y:0,iceSurface:true,equipment:{feet:FIGURE_SKATES}};
 for(let n=0;n<160;n++){const x=p.x;p.x+=8;g.time+=.02;trackIceStride(g,p,x,0,true);}
 assert.equal(iceTrackCount(g),120);
 const c={globalAlpha:1,save(){},restore(){},beginPath(){},stroke(){this.strokes=(this.strokes||0)+1},moveTo(){this.moves=(this.moves||0)+1},lineTo(){}};
 drawIceSkateTracks(c,g,()=>true,()=>true);assert.equal(c.strokes,120);assert.equal(c.moves,240);
 p.x+=8;trackIceStride(g,p,p.x-8,0,false);assert.equal(p.iceSurface,false);
 const before=c.strokes;drawIceSkateTracks(c,g,()=>true,()=>false);assert.equal(c.strokes,before);
 g.time+=7;assert.equal(iceTrackCount(g),0);drawIceSkateTracks(c,g,()=>true,()=>true);assert.equal(c.strokes,before);
});
test('Overlook chest grants one pair alongside axe, migrations add only once without restoring old axe',()=>{
 const {g,p}=setup(true);const maze=overlookMazeFor(g);
 Object.assign(p,{x:maze.chest.x,y:maze.chest.y});
 assert.equal(interactOverlookChest(g,p),true);
 assert.deepEqual(maze.state.loot,[{type:'cursed_axe',qty:1},{type:FIGURE_SKATES,qty:1}]);
 assert.equal(fitsSlot(FIGURE_SKATES,'feet'),true);assert.equal(ITEMS[FIGURE_SKATES].supplyOnly,true);
 maze.state.loot.length=0;interactOverlookChest(g,p);assert.deepEqual(maze.state.loot,[]);
 delete maze.state.figureSkatesAdded;interactOverlookChest(g,p);
 assert.deepEqual(maze.state.loot,[{type:FIGURE_SKATES,qty:1}]);
 interactOverlookChest(g,p);assert.equal(maze.state.loot.length,1);
});
test('dedicated skate icon stays within 48px grid and fitted blades exist at all 8 angles',()=>{
 const rows=[],c={fillRect(x,y,w,h){rows.push([x,y,w,h,this.fillStyle])}};
 paintFigureSkates(c);assert.ok(rows.length>30);assert.ok(rows.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=48&&y+h<=48));
 for(let d=0;d<8;d++){rows.length=0;drawFigureSkate(c,{x:20,y:20},d,'L');assert.ok(rows.some(([x,y,w,h,col])=>y>=23&&col=== '#d5ecf1'));}
});


test('native presentation history does not blend or idle-gesture while coasting',()=>{
 const history=new LocomotionHistory(()=>.5),p={id:44,x:10,y:20,faceX:1,faceY:0,moving:true};
 history.sample(p,1,'run',3);p.x+=3;p.moving=false;p.iceGlide=true;
 const glide=history.sample(p,1.01,'idle',0);assert.equal(glide.locomotionTransition,null);assert.equal(glide.idleSeconds,null);assert.equal(glide.locomotionTurning,false);
});

for(const wild of [false,true])test((wild?'Wilds':'Classic')+' figure skates slow boots off ice and unequipping restores normal walking',()=>{
 const {g,p}=setup(wild);
 let start={x:400,y:420};
 if(!wild)g.terrain.fill('snow');
 else{
  start=null;
  for(let y=5480;y<5700&&!start;y+=16)for(let x=9000;x<9500&&!start;x+=32){
   if(Array.from({length:7},(_,i)=>i*16).every(dx=>!nativeIceAt(g.trainTest,x+dx,y)&&waterAt(g,x+dx,y)==='grass'&&!g.blocked(x+dx,y,8)))start={x,y};
  }
  assert.ok(start,'nearby snow run clear');
 }
 const reset=()=>Object.assign(p,{...start,slideX:0,slideY:0,swimming:false,iceSurface:false,iceSkating:false});
 reset();p.equipment.feet=null;tick(g,{x:1},16);const normal=p.x-start.x;assert.ok(normal>20);
 reset();p.equipment.feet=FIGURE_SKATES;tick(g,{x:1},16);const slow=p.x-start.x;
 assert.ok(slow>normal*.52&&slow<normal*.67,JSON.stringify({slow,normal}));
 reset();p.equipment.feet=null;tick(g,{x:1},16);assert.ok(Math.abs(p.x-start.x-normal)<1);
});
test('skates do not slow swimming, jumping, flight, vehicles or follower control',()=>{
 const p={equipment:{feet:FIGURE_SKATES},hp:10};
 assert.deepEqual(iceSurfaceMotion(p,false,0,1,0,135,.1),{dx:8.1,dy:0});
 for(const prop of ['swimming','vehicleId','trainRide','pirateRide','broomMount','wingHover','jumpHeight','groundHeight','dashTime','controlledFollowerId']){
  p[prop]=1;assert.deepEqual(iceSurfaceMotion(p,false,0,1,0,135,.1),{dx:13.5,dy:0});p[prop]=0;
 }
});
