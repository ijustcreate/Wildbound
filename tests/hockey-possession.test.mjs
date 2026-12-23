import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeIceAt,hitNativeWildIce} from '../src/wild-native-biomes.mjs';import {trainInteraction} from '../src/train-test.mjs';
import {HOCKEY_COACH,HOCKEY_CENTER,HOCKEY_GOALS,hockeyState,hockeyBladeFootprint,spawnHockeyPuck,tickHockeyRink,strikeHockeyPuck,hockeyAimLine} from '../src/hockey-rink.mjs';
import {playerAction,playerHockeyBladeWorld,playerModelFor} from '../src/player-motion.mjs';
import {hasAimWeapon} from '../src/ranged-aim.mjs';
const {x:cx,y:cy}=HOCKEY_CENTER,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function put(p,x,y,fx=1,fy=0){Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,consumeInput:false,stun:0,faceX:fx,faceY:fy,invuln:999});}
function equip(p){p.equipment.hand1='hockey_stick_wood';p.equipment.hand2='occupied';p.equipment.feet='hockey_skates_pink';}
function setup(coop=false,rink=false){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Skater A'),q=coop?g.addPlayer('pad:0','Skater B'):null;
 g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 if(q)put(q,cx+100,cy+100);
 if(rink){put(p,HOCKEY_COACH.x,HOCKEY_COACH.y);assert.ok(trainInteraction(g,p));g.inventoryAction(p,'use');}
 put(p,cx-60,cy);equip(p);if(q)equip(q);
 if(!rink)assert.ok(spawnHockeyPuck(g,p).ok);
 return {g,p,q,t,s:hockeyState(g)};
}
const anchor=(g,p)=>hockeyBladeFootprint(p,g.time||0).anchor;
const tick=(g,n=1,dt=.025)=>{for(let i=0;i<n;i++){g.trainTest.time+=dt;tickHockeyRink(g,dt);}};
const capture=(g,s,p)=>{const a=anchor(g,p);Object.assign(s.puck,a,{vx:0,vy:0,holderId:null,lastTouch:null,releasedBy:null,stealBlockId:null,trail:[]});tick(g);assert.equal(s.puck.holderId,p.id);assert.ok(dist(s.puck,anchor(g,p))<.01);};
test('eight directions attach to rendered native blade toe, follow position and rotation; owner swing releases and cannot immediately recapture',()=>{
 const {g,p,s}=setup();capture(g,s,p);const original=s.puck;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;put(p,p.x+3,p.y+2,Math.cos(a),Math.sin(a));tick(g);assert.equal(s.puck,original);assert.equal(s.puck.holderId,p.id);assert.ok(dist(s.puck,anchor(g,p))<.01,'exact blade anchor '+i);}
 put(p,p.x,p.y,1,0);tick(g);const before={x:s.puck.x,y:s.puck.y};
 assert.ok(g.attack(p,0));assert.equal(s.puck.holderId,null);assert.ok(s.puck.vx>130);assert.deepEqual([s.puck.x,s.puck.y],[before.x,before.y]);
 tick(g,4);assert.equal(s.puck.holderId,null);assert.ok(s.puck.x>before.x+10);
});
test('actual skating input carries puck at the current frame blade through steering, stops and restart',()=>{
 const {g,p,s}=setup();capture(g,s,p);const begin={...s.puck};
 for(const input of [{x:1},{x:1,y:1},{},{x:0,y:-1}])for(let i=0;i<12;i++){
  g.enemies=[];g.update(.025,{keyboard:input});assert.equal(s.puck.holderId,p.id);assert.ok(dist(s.puck,anchor(g,p))<.01,'current native blade follows post-movement position');assert.ok(!p.attack);
 }
 assert.ok(dist(begin,s.puck)>20);assert.ok(s.puck.trail.length<=7);
});
test('opponent catches a carried puck by physical blade contact, does not oscillate while blades remain close, can shoot it free',()=>{
 const {g,p,q,s}=setup(true);capture(g,s,p);tick(g,16);
 put(q,cx+30,cy,-1,0);tick(g);
 const a=anchor(g,q);const dest={x:q.x+s.puck.x-a.x,y:q.y+s.puck.y-a.y};
 // Skater B enters A's blade and takes the same single existing puck.
 put(q,dest.x,dest.y,-1,0);tick(g);
 assert.equal(s.puck.holderId,q.id);assert.ok(dist(s.puck,anchor(g,q))<.01);
 for(let i=0;i<25;i++)tick(g);assert.equal(s.puck.holderId,q.id,'continuous contact must not ping-pong');
 // A manual swing from the other player can always dispossess B.
 const target={x:s.puck.x,y:s.puck.y};put(p,target.x-32,target.y,1,0);
 assert.ok(strikeHockeyPuck(g,p,{weaponId:'hockey_stick_wood',range:54,arc:110,charge:0}));
 assert.equal(s.puck.holderId,null);assert.equal(s.puck.lastTouch,p.id);assert.ok(s.puck.vx>130);
});
test('jump, unequip, and an obstructed attachment release the puck without crossing the net',()=>{
 const {g,p,s}=setup(false,true);capture(g,s,p);p.jumpHeight=12;tick(g);assert.equal(s.puck.holderId,null);assert.ok(nativeIceAt(g.trainTest,s.puck.x,s.puck.y));
 p.jumpHeight=0;tick(g,15);capture(g,s,p);p.equipment.hand1=null;tick(g);assert.equal(s.puck.holderId,null);
 equip(p);const goal=HOCKEY_GOALS[1],back=goal.x+goal.depth;put(p,back+48,goal.y,-1,0);capture(g,s,p);assert.ok(s.puck.x>back+8);
 put(p,p.x-35,p.y,-1,0);tick(g);assert.equal(s.puck.holderId,null);assert.ok(s.puck.x>back+5,'puck did not tunnel through rear net');assert.deepEqual(s.rink.goals,[0,0]);
});
test('a hole below a held puck sinks it normally and respawns rink-owned puck with no owner',()=>{
 const {g,p,t,s}=setup(false,true);capture(g,s,p);const at={x:s.puck.x,y:s.puck.y};for(let i=0;i<10;i++)hitNativeWildIce(t,at.x,at.y);tick(g);assert.equal(s.puck,null);tick(g,40);
 assert.ok(s.puck&&nativeIceAt(t,s.puck.x,s.puck.y));assert.equal(s.puck.holderId,null);assert.ok(dist(s.puck,HOCKEY_CENTER)<35);
});

test('left trigger aims without firing; held attack winds up and releases one stronger shot exactly along preview',()=>{
 const {g,p,s}=setup();capture(g,s,p);
 const update=(input={},n=1)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 assert.ok(hasAimWeapon(p));
 update({block:true,aimX:.8,aimY:.6},12);assert.ok(p.bowAiming);assert.equal(p.attack,0);assert.equal(s.puck.holderId,p.id);
 const guide=hockeyAimLine(g,p,g.time);assert.ok(guide&&guide.dx>.65&&guide.dy>.35);
 assert.ok(dist(guide.origin,s.puck)<.01);
 update({block:true,aimX:.8,aimY:.6,attack:true},24);assert.ok(p.charge>.45);assert.equal(playerAction(p),'hockey_windup');
 assert.equal(s.puck.holderId,p.id);assert.equal(p.attack,0);const before=hockeyAimLine(g,p,g.time);assert.ok(before);
 // Release only the attack button, not the left trigger: one wrist shot.
 update({block:true,aimX:.8,aimY:.6});assert.ok(p.attack>0);assert.ok(['hockey_sweep','hockey_return'].includes(playerAction(p)));assert.equal(s.puck.holderId,null);
 const speed=Math.hypot(s.puck.vx,s.puck.vy),dot=s.puck.vx/speed*before.dx+s.puck.vy/speed*before.dy;assert.ok(speed>170&&dot>.98,JSON.stringify({speed,dot}));
 const at=s.puck.strikeAt;update({block:true,aimX:.8,aimY:.6},5);assert.equal(s.puck.strikeAt,at);assert.equal(hockeyAimLine(g,p,g.time),null);
 update({},24);assert.ok(!p.bowAiming);assert.equal(hockeyAimLine(g,p,g.time),null);
});
test('native hockey shot uses two distinct broad blade poses, not a jab, even when moving or dashing',()=>{
 const {g,p}=setup();p.attackClip='hockey_sweep';p.attack=p.attackDuration=.6;p.dashTime=.2;
 assert.equal(playerAction(p),'hockey_sweep');const model=playerModelFor(p);assert.ok(model.clips.hockey_windup);
 for(const clip of ['hockey_sweep','hockey_return']){
  p.attackClip=clip;const poses=[];for(let i=0;i<=8;i++){p.playerFrame=i/8*(model.clips[clip].length-1);poses.push(playerHockeyBladeWorld(p,g.time,43).toe);}
  assert.ok(poses.some(q=>dist(q,poses[0])>9),clip+' must sweep the visible blade substantially');
 }
 delete p.playerFrame;
});
