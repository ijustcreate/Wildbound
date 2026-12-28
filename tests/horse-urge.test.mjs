import test from 'node:test';
import assert from 'node:assert/strict';
import {HORSE_URGE_HOLD,HORSE_URGE_COAST,HORSE_URGE_CUE,horseUrgeSpeed,horseUrgeKick,horseUrgeGait} from '../src/horse-urge.mjs';
import {mapleTeamTarget,useMapleTeam,tickMapleTeam} from '../src/maple-horse-team.mjs';
import {playerPose} from '../src/player-motion.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {takeStableHorse,tickFreeRide} from '../src/greyhaven-free-riding.mjs';

test('same speed cap, retained movement at former expiry, smooth bounded return',()=>{
 const duration=HORSE_URGE_HOLD+HORSE_URGE_COAST;
 assert.equal(horseUrgeSpeed(duration),246);
 assert.equal(horseUrgeSpeed(duration-1.3),246);
 assert.ok(horseUrgeSpeed(duration-1.65)>165);
 let last=Infinity;
 for(let t=0;t<duration+.2;t+=.025){
  const speed=horseUrgeSpeed(duration-t);
  assert.ok(speed<=last+1e-6 && speed>=92 && speed<=246);
  last=speed;
 }
 assert.equal(horseUrgeSpeed(0),92);
 assert.equal(horseUrgeGait(246),'gallop');
 assert.equal(horseUrgeGait(192),'run');
 assert.equal(horseUrgeGait(129),'trot');
 assert.equal(horseUrgeGait(92),'walk');
});

test('unhitched Maple horse follows actual urge, release, repeat and heel cue',()=>{
 const g={trainTest:{design:{},finalGame:{western:true,neighborhood:true}},blocked:()=>false};
 const p={id:1,hp:100,mapleWest:true};
 mapleTeamTarget(g,p);const h=g.trainTest.finalGame.mapleTeams.horses[0];
 useMapleTeam(g,p,{action:'mount',horse:h});
 const dt=.05;let prev={};
 const tick=input=>{tickMapleTeam(g,p,input,prev,dt);prev=input;};
 tick({x:1,horseSpur:true});assert.ok(Math.abs(p.moveSpeed-246)<1e-6);
 assert.equal(p.horseUrgeCue,HORSE_URGE_CUE);
 for(let k=0;k<32;k++)tick({x:1,horseSpur:true});
 assert.ok(p.moveSpeed>165&&p.moveSpeed<246,'held instead of repeated press still coasts');
 assert.equal(p.horseUrgeCue,0,'no repeated gesture on held input');
 const x=p.x;tick({});assert.equal(p.x,x);assert.equal(p.moveSpeed,0);
 tick({x:1,horseSpur:true});assert.ok(Math.abs(p.moveSpeed-246)<1e-6);
 assert.equal(p.horseUrgeCue,HORSE_URGE_CUE);
 for(let k=0;k<44;k++)tick({x:1});
 assert.ok(Math.abs(p.moveSpeed-92)<1e-6);
 assert.equal(p.horseUrgeCue,0);
 useMapleTeam(g,p,{action:'dismount',horse:h});assert.equal(p.horseUrgeCue,undefined);
});

test('Greyhaven accepted urge respects old cooldown and coasts without pushing a released stick',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Urge proof');
 g.message=()=>{};g.persist=()=>{};g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 p.invuln=999;p.npcQuests={greyhavenStables:{stableUnlocked:true,dayStep:3}};
 Object.assign(p,{x:17964,y:2254,ui:null,swimming:false,jumpHeight:0});
 assert.ok(takeStableHorse(g,p,'ride-pinto'));
 let prev={};const dt=.05;
 const tick=input=>{assert.ok(tickFreeRide(g,p,input,prev,dt));prev=input;};
 tick({y:1,horseSpur:true});assert.ok(Math.abs(p.moveSpeed-246)<.001);
 assert.equal(p.horseUrgeCue,HORSE_URGE_CUE);
 tick({});const x=p.x,y=p.y;tick({horseSpur:true});assert.equal(p.x,x);assert.equal(p.y,y);
 assert.ok(p.horseUrgeCue<HORSE_URGE_CUE,'too-early urge cannot retrigger cue');
 for(let k=0;k<31;k++)tick({});
 assert.ok(horseUrgeSpeed(p.horseBoost)>92);
 assert.ok(p.horseSpurWait<1e-6);tick({horseSpur:true,y:1});
 assert.ok(p.horseBoost>2);assert.equal(p.horseUrgeCue,HORSE_URGE_CUE);
});

test('short heel cue changes boot pose while preserving saddle and reins',()=>{
 const base={animationAction:'broom_ride',horseRider:true,faceX:0,faceY:1,moveSpeed:0,moving:false,walking:false,equipment:{}};
 const idle=playerPose(base,.4),kick=playerPose({...base,horseRiderKick:horseUrgeKick(HORSE_URGE_CUE/2)},.4);
 assert.deepEqual(idle.pelvis,kick.pelvis);
 for(const side of ['L','R']){
  assert.deepEqual(idle['hand'+side],kick['hand'+side]);
  assert.ok(kick['foot'+side][1]<idle['foot'+side][1]-2,'heel sweeps back');
 }
 assert.equal(horseUrgeKick(0),0);
 assert.equal(horseUrgeKick(HORSE_URGE_CUE),0);
});

test('the summoned Astral Bridle steed uses the same accepted urge and decay, ordinary brooms unaffected',async()=>{
 const {summonAstralSteed,broomFlightSpeed}=await import('../src/broom-mount.mjs');
 const {ASTRAL_BRIDLE}=await import('../src/museum-relic-items.mjs');
 const {give,ITEMS}=await import('../src/items.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Astral urge proof');
 g.message=g.persist=g.onSound=()=>{};g.openingBoard=false;
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 Object.assign(p,{x:9070,y:-1575,ui:null,swimming:false,jumpHeight:0,invuln:999});
 give(p.inventory,ASTRAL_BRIDLE,1);assert.ok(summonAstralSteed(g,p,ASTRAL_BRIDLE));
 const dt=.05,step=input=>g.update(dt,{keyboard:input});
 step({horseSpur:true,x:1});
 const m=p.broomMount;assert.ok(m.spurredUntil>m.time+1.9);
 assert.ok(m.spurCueUntil>m.time&&m.spurCueUntil-m.time<=HORSE_URGE_CUE);
 assert.ok(Math.abs(broomFlightSpeed(p)-246)<.01);
 const deadline=m.spurCueUntil;for(let k=0;k<32;k++)step({horseSpur:true});
 assert.equal(m.spurCueUntil,deadline);assert.ok(broomFlightSpeed(p)>165);
 const x=p.x,y=p.y;step({});assert.ok(Math.hypot(p.x-x,p.y-y)<.001);
 step({horseSpur:true});assert.ok(m.spurCueUntil>deadline);
 for(let k=0;k<44;k++)step({});
 assert.equal(broomFlightSpeed(p),92);
 const ordinary={broomMount:{item:{type:'flying_broom'}},inventory:[]};
 assert.equal(broomFlightSpeed(ordinary),ITEMS.flying_broom.broomSpeed||210);
});