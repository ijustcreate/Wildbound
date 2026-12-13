import test from 'node:test';
import assert from 'node:assert/strict';
import {tickDesktopExcursion} from '../src/wildbound-desktop-combat.mjs';
import {desktopExplorerScale,desktopWindowPlatforms} from '../src/wildbound-desktop-platforms.mjs';
import {addDesktopWorldRift,desktopBreachAt,desktopBreachHole,desktopWorldRiftAt,
  sanitizeDesktopRips,strikeDesktopBreach} from '../src/wildbound-desktop-rifts.mjs';

const stage = {id:'first-window',x:220,y:100,width:170,height:190};
const geometry = {displays:[{x:0,y:0,width:1100,height:800}],
  frame:{x:402,y:50,width:660,height:660},windows:[stage]};

function fixture(start = {x:173,y:220}) {
  const game={time:0,trainTest:{},hurt(player,damage){player.hp-=damage;}};
  const player={hp:100,equipment:{hand1:'sword'}};
  const state={...start,faceX:1,faceY:0,desktopGhostSpawn:200};
  let previous={};
  const tick=(count,input={},field=geometry,gate={})=>{
    for(let i=0;i<count;i++){
      game.time+=1/60;
      tickDesktopExcursion(game,player,state,input,previous,1/60,field,gate);
      previous=input;
    }
  };
  return {game,state,tick,player};
}

test('windows block ground travel, can be jumped onto, carry riders, and drop away on close',()=>{
  const {state,tick}=fixture();
  tick(45,{x:1});
  assert.ok(state.x<stage.x&&state.x>stage.x-5);
  tick(28,{x:1,jump:true});
  tick(35);
  assert.equal(state.platformId,stage.id);
  assert.equal(state.groundHeight,14);

  const x=state.x,y=state.y;
  tick(1,{}, {...geometry,windows:[{...stage,x:stage.x+22,y:stage.y-15}]});
  assert.ok(Math.abs(state.x-(x+22))<.01);
  assert.ok(Math.abs(state.y-(y-15))<.01);
  tick(40,{}, {...geometry,windows:[]});
  assert.equal(state.platformId,null);
  assert.equal(state.groundHeight,0);
  assert.equal(state.jumpHeight,0);
});

test('overlapping windows keep front-to-back order at one jump above ground',()=>{
  const upper={...stage,id:'on-top',x:320},alone={...stage,id:'separate',x:600};
  const windows=desktopWindowPlatforms({...geometry,windows:[alone,upper,stage]});
  assert.deepEqual(windows.map(window=>[window.id,window.heightZ]),[
    ['separate',14],['on-top',14],['first-window',14],
  ]);
});

test('only two adjacent attacks open the frame and the permanent world rip survives its repair',()=>{
  const {state,game,tick}=fixture({x:378,y:220,platformId:stage.id,groundHeight:14});
  const breaches=[];
  let entered=0;
  const gate={
    strike:point=>strikeDesktopBreach(breaches,geometry.frame,point,1,game.time,breach=>
      addDesktopWorldRift(game.trainTest,{x:480,y:312},{x:514,y:312},breach.side)),
    openAt:point=>{
      const hit=desktopBreachAt(breaches,geometry.frame,point);
      return hit?.open?hit:null;
    },
    enter:()=>{entered++;return true;},
  };
  tick(2,{attack:true},geometry,gate);
  tick(1,{},geometry,gate);
  assert.equal(breaches.length,1);
  assert.equal(breaches[0].open,false);
  tick(55,{},geometry,gate);
  assert.equal(entered,0);
  tick(2,{attack:true},geometry,gate);
  tick(1,{},geometry,gate);
  assert.equal(breaches[0].open,true);
  assert.ok(desktopBreachHole(breaches[0],geometry.frame,geometry.frame).length>=6);
  assert.equal(sanitizeDesktopRips(game.trainTest.desktopRips).length,1);

  tick(25,{x:1,jump:true},geometry,gate);
  assert.ok(entered>0,'a jump from the neighboring platform crosses the open frame');
  breaches.length=0;
  assert.ok(desktopWorldRiftAt(game.trainTest,481,315),'world rip survives the app frame repair');
  assert.equal(desktopWorldRiftAt(game.trainTest,515,312),undefined,'arrival stands clear of the one-way rip');
});

test('jumping from desktop ground cannot open or enter Wildbound through its ordinary frame',()=>{
  const {tick}=fixture({x:390,y:300});
  let strikes=0,entries=0;
  const gate={strike:()=>strikes++,openAt:()=>true,enter:()=>{entries++;return true;}};
  tick(2,{attack:true,jump:true},geometry,gate);
  tick(40,{x:1,jump:true},geometry,gate);
  assert.equal(strikes,0);
  assert.equal(entries,0);
});

test('one jump onto stacked windows reaches a seam even when they extend behind the game',()=>{
  const field={...geometry,windows:['top','middle','base'].map(id=>({...stage,id,width:520}))};
  const {state,tick}=fixture();
  tick(45,{x:1},field);
  tick(28,{x:1,jump:true},field);
  tick(40,{x:1},field);
  assert.equal(state.platformId,'top');
  assert.equal(state.groundHeight,14);
  const strikes=[];
  const gate={strike:point=>strikes.push(point)};
  tick(2,{attack:true},field,gate);
  tick(1,{},field,gate);
  assert.equal(strikes[0]?.side,'left');
});

test('desktop scale follows actual lift through takeoff, landing and a fall',()=>{
  const {state,tick}=fixture();
  assert.equal(desktopExplorerScale(state),.5);
  tick(45,{x:1});
  tick(3,{jump:true,x:1});
  assert.ok(desktopExplorerScale(state)>.5 && desktopExplorerScale(state)<1);
  tick(25,{jump:true,x:1});
  tick(35);
  assert.equal(desktopExplorerScale(state),1);
  tick(40,{}, {...geometry,windows:[]});
  assert.equal(desktopExplorerScale(state),.5);
});

test('holding Jump with flight wings rises smoothly and releasing lands on a window',()=>{
  const {state,tick,player,game}=fixture();
  game.phase='play';
  player.equipment.shoulders='succubus_wings';
  tick(4,{jump:true,x:1});
  const rising=desktopExplorerScale(state);
  assert.ok(rising>.5 && rising<1);
  tick(34,{jump:true,x:1});
  assert.ok(state.wingHover && state.jumpHeight>14);
  assert.equal(desktopExplorerScale(state),1);
  tick(40,{jump:true});
  assert.equal(state.platformId,null);
  assert.equal(state.jumpHeight,42);
  tick(45);
  assert.equal(state.wingHover,false);
  assert.equal(state.platformId,stage.id);
  assert.equal(desktopExplorerScale(state),1);
});
