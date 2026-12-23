import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {stopRailwayStream} from '../src/railway-stream.mjs';import {hitNativeWildIce,nativeIceAt} from '../src/wild-native-biomes.mjs';
import {trainInteraction,trainWorldBlocked} from '../src/train-test.mjs';
import {HOCKEY_COACH,HOCKEY_CENTER,HOCKEY_GOALS,hockeyState,hockeyNetBlocked,tickHockeyRink} from '../src/hockey-rink.mjs';
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Goal QA');g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];place(p,HOCKEY_COACH.x,HOCKEY_COACH.y);assert.ok(trainInteraction(g,p));g.inventoryAction(p,'use');return{g,p,t,s:hockeyState(g)};}
const place=(p,x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,faceX:1,faceY:0});
const run=(g,n,input)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
const tick=(g,n)=>{for(let i=0;i<n;i++){g.trainTest.time+=.025;tickHockeyRink(g,.025);}};
test('both nets have exact solid backs and sides, open mouth and traversable surroundings; actual skater contacts rear/side/mouth',()=>{
 const {g,p,t,s}=setup();
 for(const goal of HOCKEY_GOALS){
  const {x,y,side,depth,halfMouth:m}=goal,back=x+side*depth;
  assert.ok(trainWorldBlocked(g,back,y,8,false,true,0,false,p));assert.ok(trainWorldBlocked(g,x+side*12,y+m,8,false,true,0,false,p));
  assert.equal(trainWorldBlocked(g,x,y,8,false,true,0,false,p),false);assert.equal(trainWorldBlocked(g,x-side*25,y,8,false,true,0,false,p),false);
  assert.equal(hockeyNetBlocked(g,back,y,8,23,p),false);
  place(p,back+side*26,y);assert.ok(nativeIceAt(t,p.x,p.y));run(g,35,{x:-side});assert.ok((p.x-back)*side>5&& Math.abs(p.x-back)<22,`rear approach ${side}: ${p.x-back}`);
  place(p,x+side*12,y+m+28);run(g,35,{y:-1});assert.ok(p.y>y+m+5&&p.y<y+m+24,`side approach ${side}: ${p.y-y-m}`);
  place(p,x-side*30,y);run(g,40,{x:side});assert.ok((p.x-x)*side>2&&(p.x-back)*side<-5,`open mouth ${side}: ${p.x-x}`);
 }
});
test('puck rebounds from back and sides, only scores from front; fallen and expired nets cannot block',()=>{
 const {g,p,t,s}=setup(),goal=HOCKEY_GOALS[1],back=goal.x+goal.depth;
 place(p,HOCKEY_CENTER.x,HOCKEY_CENTER.y-80);
 const puck=(x,y,vx,vy)=>s.puck={x,y,vx,vy,hitRadius:6,trail:[],trailSample:-Infinity};
 puck(back+18,goal.y,-120,0);tick(g,17);assert.ok(s.puck.x>back&&s.puck.vx>0);assert.deepEqual(s.rink.goals,[0,0]);
 puck(goal.x+9,goal.y+goal.halfMouth+18,0,-120);tick(g,17);assert.ok(s.puck.y>goal.y+goal.halfMouth&&s.puck.vy>0);
 puck(goal.x-18,goal.y,120,0);tick(g,14);assert.equal(s.rink.goals[0],1);assert.equal(s.puck,null);tick(g,30);
 for(let i=0;i<10;i++)hitNativeWildIce(t,goal.x,goal.y+goal.halfMouth);tick(g,1);assert.notEqual(s.rink.nets[1].fallenAt,null);assert.equal(hockeyNetBlocked(g,back,goal.y,8,0,p),false);
 place(p,back+24,goal.y);run(g,35,{x:-1});assert.ok(p.x<back-2);
 puck(back+18,goal.y,-120,0);tick(g,17);assert.ok(s.puck.x<back&&s.puck.vx<0);assert.equal(s.rink.goals[0],1);
 t.time=s.rink.until;tick(g,1);assert.equal(hockeyNetBlocked(g,HOCKEY_GOALS[0].x-HOCKEY_GOALS[0].depth,goal.y,8,0,p),false);
});
