import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_HEARTH} from '../src/felix-arcade-layout.mjs';
import {drawFelixArcadeScene} from '../src/felix-arcade-room-scene.mjs';
import {Animator} from '../src/animation.mjs';
import {playerCombatTargets} from '../src/succubus-charm.mjs';
import {interactFlooHearth,ALLEY_SHOP_HEARTH} from '../src/diagon-alley.mjs';
import {flooDialogueAction} from '../src/floo-travel.mjs';
function native(two=false){
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer'),q=two?g.addPlayer('pad:1','Guest'):null;
 give(p.inventory,'floo_powder',2);
 give(p.inventory,'real_world_pixel');if(q)give(q.inventory,'real_world_pixel');
 assert.equal(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok,true);g.trainTest.preparing=false;
 Object.assign(p,{x:257,y:151,consumeInput:false});if(q)Object.assign(q,{x:305,y:151,consumeInput:false});
 p.equipment.hand1='starter_sword';p.equipment.hand2='shield';
 return {g,p,q};
}
function ticks(g,n,input={},second={}){for(let i=0;i<n;i++)g.update(1/30,{keyboard:input,'pad:1':second});}
test('native Floo arcade normal walking/running stride, dash and direction',()=>{
 const {g,p}=native(),before={x:p.x,y:p.y,step:p.step||0};
 ticks(g,6,{x:1});
 const d=Math.hypot(p.x-before.x,p.y-before.y);
 assert.ok(d>15&&d<35,{d});assert.ok(Math.abs((p.step-before.step)-d*.13)<.001,'single native stride');
 assert.equal(p.movementGait,'run');assert.equal(p.faceX,1);
 const x=p.x;ticks(g,6,{x:-.5});assert.ok(p.x<x);assert.equal(p.movementGait,'walk');assert.equal(p.faceX,-1);
 ticks(g,1,{});const dashX=p.x;ticks(g,3,{x:-1,dodge:true});assert.ok(p.dashTime>0);assert.ok(dashX-p.x>13,'actual dash displacement');
});
test('native sword charge/release, guard, aim and damage-free practice even with PvP enabled',()=>{
 const {g,p,q}=native(true);g.pvp=true;const hp=q.hp;
 ticks(g,8,{attack:true,aimX:1,aimY:0});
 assert.ok(p.charge>.15);assert.equal(p.faceX,1);
 ticks(g,1,{});assert.ok(p.attack>0);assert.ok(p.attackClip);assert.equal(p.charge,0);
 ticks(g,18,{});assert.equal(q.hp,hp,'practice sword did not hit guest');assert.equal(p.attack,0);
 assert.deepEqual(playerCombatTargets(g,p),[]);
 g.hurt(q,30,p);assert.equal(q.hp,hp,'direct PvP damage suppressed in arcade only');
 ticks(g,1,{block:true});assert.equal(p.blocking,true);
});
test('native jump and actual arcade scene lift, projected combat draws and loot pass',()=>{
 const {g,p}=native();ticks(g,3,{jump:true});assert.ok(p.jumpHeight>0,'native jump state');
 delete g.portalTransition;
 const calls=[],ctx=new Proxy({globalAlpha:1},{get(t,k){return k in t?t[k]:(()=>{})},set(t,k,v){t[k]=v;return true}});
 const animator=Object.create(Animator.prototype);animator.drawActor=(c,a)=>{if(a.id===p.id)calls.push(['actor',a.y]);};animator.drawCutoutCharacter=animator.drawActor;
 const renderer={ctx,cameraOwnerIds:[p.id],animator,drawWorldLoot(){calls.push(['loot'])},drawCombatProjectiles(){calls.push(['projectiles'])},drawCombatEffects(){calls.push(['effects'])}};
 drawFelixArcadeScene(renderer,g,800,600,{},[p],()=> '');
 assert.ok(calls.some(([name,y])=>name==='actor'&&Math.abs(y-(p.y-p.jumpHeight))<.001),'native Animator applies jump distance exactly once');
 assert.ok(calls.some(([name])=>name==='loot'));assert.ok(calls.some(([name])=>name==='projectiles'));assert.ok(calls.some(([name])=>name==='effects'));
 ticks(g,30,{});assert.equal(p.jumpHeight,0);
});
test('native ranged spell advances and expires in arcade, no hostile encounters or leaked surface shot',()=>{
 const {g,p}=native();p.equipment.hand1='wand';p.equipment.hand2=null;p.mana=100;
 ticks(g,5,{attack:true,aimX:1,aimY:0});ticks(g,1,{});
 assert.ok(p.attack>0,'cast animates');assert.ok(g.spells.length>0,'native bolt exists');
 const shot=g.spells[0],x=shot.x;ticks(g,2,{});assert.ok(!g.spells.includes(shot)||shot.x!==x,'bolt advances');
 ticks(g,90,{});assert.equal(g.spells.length,0);assert.equal(g.enemies.length,0,'no hostile encounters');
 // Drop a normal native item and pick it up with the normal Loot action.
 g.dropLoot(p.x,p.y,'potion',1,'Practice',true,{playerDropped:true});
 const count=()=>p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0),before=count();ticks(g,1,{loot:true});assert.equal(count(),before+1);
 // Real Floo transition partitions combat shots/effects by room.
 ticks(g,12,{});ticks(g,4,{attack:true,aimX:1});ticks(g,1,{});
 const arcadeShot=g.spells[0];assert.ok(arcadeShot);
 Object.assign(p,FELIX_ARCADE_HEARTH.approach);assert.equal(interactFlooHearth(g,p),true);flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:homestead');ticks(g,18,{});
 assert.notEqual(g.trainTest.design.activeRoom,FELIX_ARCADE_ROOM);assert.ok(!g.spells.includes(arcadeShot),'arcade shot never appears in destination');
});
