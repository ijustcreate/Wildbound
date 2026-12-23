import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {cycleFollowerControl} from '../src/follower-control.mjs';
import {tickNightEnemy} from '../src/night-enemies.mjs';
import {tickFriendlyCreature} from '../src/friendly-creatures.mjs';
import {tickWildFauna} from '../src/wild-fauna.mjs';
import {nightAction,nightFrame,nightMotions} from '../src/night-rigs.mjs';
import {FOX_ATTACKS} from '../src/fox-attack-motion.mjs';
import {poseAt} from '../src/player-motion.mjs';
const input={aimX:1,aimY:0};
function scene(kind){
 const g=new Game(()=>.5);g.phase='play';g.openingBoard=false;g.house=null;g.scenery=[];g.terrain.fill('grass');g.enemies=[];g.traps=[];g.effects=[];g.persist=()=>{};g.onSound=()=>{};
 const p=g.addPlayer('keyboard');Object.assign(p,{x:320,y:320,faceX:1,faceY:0,ui:null,invuln:0,hp:200,maxHp:200,charge:0});
 const fox={id:g.nextId++,kind,sprite:kind,name:'Test fox',faction:'ally',allyOwner:p.id,hp:58,maxHp:58,damage:10,speed:88,x:320,y:320,faceX:1,faceY:0,state:'idle',step:0,equipment:{},inventory:[]};
 if(kind==='fox_kit')fox.wildlifePackKind='fox_kit';
 const enemy={id:g.nextId++,kind:'skeleton',x:344,y:320,hp:100,maxHp:100,frozen:100,state:'idle',faction:'enemy',step:0,speed:0};
 g.enemies.push(fox,enemy);return {g,p,fox,enemy};
}
const tick=(g,n,i={})=>{for(let n0=0;n0<n;n0++)g.update(.02,{keyboard:{...input,...i}});};
for(const kind of ['fox','forest_fox','fox_kit','arctic_fox']){
 test(kind+' manual input tap swipes, hold bites, each contact damages once and recovers',()=>{
  const {g,p,fox,enemy}=scene(kind);cycleFollowerControl(g,p);tick(g,2,{attack:true});tick(g,1);
  assert.equal(fox.animationAction,'swipe');assert.equal(fox.controlledAttack.nativeAction,'swipe');
  assert.equal(enemy.hp,100);
  tick(g,8);assert.ok(fox.poseTime>0&&fox.poseTime<.48);tick(g,35);
  assert.equal(enemy.hp,90);assert.equal(fox.controlledAttack,undefined);assert.equal(fox.animationAction,null);
  tick(g,23,{attack:true});tick(g,1);assert.equal(fox.animationAction,'bite');assert.equal(enemy.hp,90);
  tick(g,55);assert.equal(enemy.hp,76);assert.equal(fox.controlledAttack,undefined);
 });
}
test('handoff cancels incomplete fox attack, no delayed damage',()=>{
 const {g,p,fox,enemy}=scene('forest_fox');cycleFollowerControl(g,p);tick(g,2,{attack:true});tick(g,1);
 assert.ok(fox.controlledAttack);cycleFollowerControl(g,p);assert.equal(fox.controlledAttack,undefined);assert.equal(fox.animationAction,null);assert.equal(enemy.hp,100);
});
test('eight-direction rig uses a distinct raised-paw swipe and donor bite with normalized progression',()=>{
 for(const k of ['fox','forest_fox']){
  const m=nightMotions[k],s=m.clips.swipe,b=m.clips.bite;
  assert.ok(s&&!s.loop&&b&&!b.loop);const idle=poseAt(m,'swipe',0),wind=poseAt(m,'swipe',4),contact=poseAt(m,'swipe',7),bite=poseAt(m,'bite',(b.length-1)*.4);
  assert.ok(wind.frontPawR[2]>idle.frontPawR[2]+7);assert.ok(contact.frontPawR[1]>idle.frontPawR[1]+10);
  assert.notDeepEqual(contact,bite);assert.deepEqual(poseAt(m,'swipe',15),idle);
  assert.equal(nightAction(k,{hp:9,animationAction:'swipe'},m),'swipe');assert.equal(nightFrame(k,{hp:9,animationAction:'swipe',poseTime:.48},0,m),.48*15);
 }
});
test('enemy foxes bite then swipe while bite cooldown is active, directional contact only',()=>{
 for(const kind of ['fox','forest_fox']){
  const p={id:1,x:125,y:100,hp:300,maxHp:300,invuln:0,equipment:{}};
  const fox={id:9,kind,x:100,y:100,hp:58,maxHp:58,damage:10,speed:88,state:'hunt',faction:'enemy'};
  const g={phase:'play',time:0,players:[p],enemies:[fox],traps:[],blocked:()=>false,projectileBlocked:()=>false,shieldBlocks:()=>false,moveActor(a,dx,dy){a.x+=dx;a.y+=dy;a.moving=true;},hurt(p,n){p.hp-=n}};
  const actions=[];let last='',hits=0;for(let i=0;i<260;i++){const hp=p.hp;g.time+=.05;tickNightEnemy(g,fox,p,.05);const a=fox.night.phase;if(a!==last){actions.push(a);last=a;}if(p.hp<hp)hits++;}
  const bites=actions.filter(a=>a==='bite').length,swipes=actions.filter(a=>a==='swipe').length;
  assert.ok(bites>=2&&swipes>=2,JSON.stringify(actions));assert.ok(actions.indexOf('swipe')>actions.indexOf('bite'));
  assert.equal(hits,bites+swipes);assert.ok(p.hp<300);
 }
});
test('allied fox uses phase-aligned bites on cooldown and swipes, neutral kit still non-hunting',()=>{
 const {g,p,fox,enemy}=scene('forest_fox');const actions=new Set();for(let i=0;i<180;i++){tickFriendlyCreature(g,fox,.05);if(fox.animationAction)actions.add(fox.animationAction);}
 assert.ok(actions.has('bite')&&actions.has('swipe'));assert.ok(enemy.hp<100);
 const kit=scene('fox_kit');for(let i=0;i<60;i++)tickFriendlyCreature(kit.g,kit.fox,.05);assert.equal(kit.enemy.hp,100);
});
test('Arctic fox retains bite and swipe only when it has a combat target',()=>{
 const {g,p,fox}=scene('arctic_fox');fox.faction='enemy';delete fox.allyOwner;p.x=345;p.hp=300;const actions=new Set();let hits=0;
 for(let i=0;i<245;i++){let hp=p.hp;g.time+=.05;tickWildFauna(g,fox,.05,[p]);if(fox.animationAction)actions.add(fox.animationAction);if(p.hp<hp)hits++;p.invuln=0;}
 assert.ok(actions.has('bite')&&actions.has('swipe'));assert.ok(hits>=3);
});

