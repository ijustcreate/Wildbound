import test from 'node:test';
import assert from 'node:assert/strict';
import {desktopGhostFootY,DESKTOP_GHOST_CONTACT} from '../src/wildbound-desktop-ghosts.mjs';
import {tickDesktopExcursion,traceDesktopStrike} from '../src/wildbound-desktop-combat.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {useBroom} from '../src/broom-mount.mjs';
import {NOTHING_EMPRESS,NOTHING_SHORE,nothingHoleAt,nothingIsletAt} from '../src/wildbound-nothing-layout.mjs';

function fixture(icons=[]){
 const sounds=[],state={x:75,y:110,faceX:1,faceY:0};
 const player={hp:100,mana:100,jumpImpulse:230,jumpGravity:1200,equipment:{},inventory:[],field:{skills:{}}};
 const game={time:0,onSound:cue=>sounds.push(cue)};
 const geometry={displays:[{x:0,y:0,width:420,height:300}],icons};
 let previous={};
 return {state,player,sounds,geometry,frame(input={},count=1){
  for(let i=0;i<count;i++){
   game.time+=1/60;
   tickDesktopExcursion(game,player,state,input,previous,1/60,geometry);
   previous=input;
  }
 }};
}

test('desktop jump clears the same icon that stops a walking explorer',()=>{
 const qa=fixture([{x:106,y:96,width:23,height:29}]);
 qa.frame({x:1},22);
 assert.ok(qa.state.x>=99&&qa.state.x<102);
 qa.frame({x:1,jump:true},24);
 assert.ok(qa.state.x>129);
 qa.frame({},42);
 assert.equal(qa.state.jumpHeight,0);
 assert.equal(qa.sounds.filter(name=>name==='jump').length,1);
});

test('melee impacts and projectiles stop at desktop icons and the outer display edge',()=>{
 const qa=fixture([{x:105,y:88,width:17,height:29}]);
 qa.frame({attack:true});qa.frame();
 assert.equal(qa.state.impacts[0]?.hit,'icon');
 qa.frame({},45);
 qa.player.equipment.hand1='bow';
 qa.player.inventory=[{type:'arrow',qty:2}];
 qa.frame({attack:true});qa.frame();qa.frame({},6);
 assert.ok(qa.state.impacts.some(pop=>pop.hit==='icon'));
 assert.equal(qa.state.shots.length,0);
 assert.equal(qa.player.inventory[0].qty,1);
 qa.frame({},45);
 qa.geometry.icons=[];
 qa.frame({attack:true});qa.frame();qa.frame({},42);
 assert.ok(qa.state.impacts.some(pop=>pop.hit==='edge'&&pop.x>416&&pop.x<420));
 assert.equal(qa.state.shots.length,0);
});

test('desktop projectiles cross connected displays and stop before a monitor gap',()=>{
 const displays=[{x:-80,y:0,width:80,height:90},{x:0,y:0,width:100,height:90},{x:115,y:0,width:80,height:90}];
 const stop=traceDesktopStrike(displays,[],{x:-38,y:46},{x:180,y:46},1);
 assert.equal(stop.hit,'edge');
 assert.ok(stop.x>97&&stop.x<100);
});

test('a full normal jump or a broom dismount lands on the Empress’s islet',()=>{
 const game=new Game(()=>.42,{deferWorld:true});
 const p=game.addPlayer('keyboard','Island Explorer');
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 game.trainTest.streamDisabled=true;
 game.persist=()=>{};
 const x=NOTHING_EMPRESS.x;
 let bank=NOTHING_SHORE.y;
 while(!nothingHoleAt(x,bank-1))bank--;
 const approach={x,y:bank+1,faceX:0,faceY:-1};
 Object.assign(p,approach);
 let crossed=false;
 for(let frame=0;frame<68;frame++){
  game.update(1/60,{keyboard:{jump:frame<25,y:frame<24?-1:0}});
  if(nothingHoleAt(p.x,p.y)&&p.jumpHeight>8)crossed=true;
 }
 assert.ok(crossed,'a jump passes over the opening while airborne');
 assert.ok(nothingIsletAt(p.x,p.y),`a full jump lands on solid islet at ${p.x}, ${p.y}`);
 assert.equal(p.jumpHeight,0);

 Object.assign(p,approach);
 p.inventory[0]={type:'flying_broom',qty:1};
 assert.ok(useBroom(game,p,0));
 for(let frame=0;frame<21;frame++)game.update(1/60,{keyboard:{y:-1}});
 assert.ok(p.broomMount&&nothingIsletAt(p.x,p.y),'the mounted broom reaches the islet');
 game.update(1/60,{keyboard:{loot:true}});
 for(let frame=0;frame<28;frame++)game.update(1/60,{keyboard:{}});
 assert.ok(nothingIsletAt(p.x,p.y));
 assert.equal(p.broomMount,undefined);
 assert.equal(p.jumpHeight,0);
 assert.equal(p.inventory[0].type,'flying_broom');
});

test('grounded explorers cannot walk through solid ghosts from any cardinal direction; a retreat is still possible',()=>{
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const qa=fixture(),state=qa.state;Object.assign(state,{x:210-dx*90,y:160-dy*90,desktopGhostSpawn:200});
  const ghost={x:210,y:140,hp:23,age:2,hit:0,cooldown:0,lunge:0,faceX:1,seed:1};
  state.desktopGhosts=[ghost];
  qa.frame({x:dx,y:dy},55);
  const distance=Math.hypot(state.x-ghost.x,state.y-desktopGhostFootY(ghost));
  assert.ok(distance>=DESKTOP_GHOST_CONTACT-.05,`footpoint contact failed ${dx},${dy}: ${distance}`);
  assert.ok((ghost.x-state.x)*dx+(desktopGhostFootY(ghost)-state.y)*dy>0);
  qa.frame({x:-dx,y:-dy},12);
  assert.ok(Math.hypot(state.x-ghost.x,state.y-desktopGhostFootY(ghost))>DESKTOP_GHOST_CONTACT);
 }
});
test('materializing ghosts do not block locomotion and existing landing overlap separates',()=>{
 const qa=fixture(),state=qa.state;
 const ghost={x:95,y:90,hp:23,age:0,hit:0,cooldown:0,lunge:0,faceX:1,seed:1};
 state.desktopGhosts=[ghost];state.desktopGhostSpawn=200;
 qa.frame({x:1},10);assert.ok(state.x>100,'not-yet-solid ghost does not block');
 Object.assign(state,{x:95,y:110});ghost.age=2;
 qa.frame({},30);assert.ok(Math.hypot(state.x-ghost.x,state.y-desktopGhostFootY(ghost))>=DESKTOP_GHOST_CONTACT-.05);
});
