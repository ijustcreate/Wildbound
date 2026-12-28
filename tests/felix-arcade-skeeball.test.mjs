import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkeeBallRound,SKEE_BALL as C,skeeBallRackView,skeeBallLaunchView,arcadeSkeeBallView,arcadeSkeeBallPrompt,arcadeSkeeBallSession,startArcadeSkeeBall,tickArcadeSkeeBall,arcadeSkeeBallPadInput,arcadeSkeeBallOwnsPlayer} from '../src/felix-arcade-skeeball.mjs';
import {FELIX_ARCADE_SKEEBALL,FELIX_ARCADE_SKEEBALL_LANES,arcadeCabinetAccess} from '../src/felix-arcade-layout.mjs';
const ready=r=>{for(let i=0;i<180&&r.state.mode==='loading';i++)r.step(1/60);assert.equal(r.state.mode,'ready');return r};
const throwBall=(power,aim,dt=1/60)=>{
 const r=ready(createSkeeBallRound());r.state.aim=aim;r.roll(power);
 let peak=0,rolling=false,flight=false;for(let i=0;i<1000&&!r.state.results.length;i++){
  r.step(dt);peak=Math.max(peak,r.state.ball.z);rolling||=r.state.ball.phase==='rolling';flight||=r.state.ball.phase==='flight';
 }
 return {r,peak,rolling,flight,score:r.state.results[0]};
};
test('physical throw has a rising arc and actual hole-dependent score; low force can miss',()=>{
 const weak=throwBall(0,.42),high=throwBall(.61,0),middle=throwBall(.48,-.03);
 assert.equal(weak.score,0);assert.ok(high.rolling&&high.flight&&high.peak>C.targetHeight+4);assert.equal(high.score,50);assert.equal(middle.score,40);
 const left=throwBall(.72,-.3),right=throwBall(.72,.3);
 assert.equal(left.score,100);assert.equal(right.score,100);assert.ok(left.r.state.ball.x<0&&right.r.state.ball.x>0);
});
test('continuous charge, aim and roll consume one ball per throw; no throws while ball moves',()=>{
 const r=ready(createSkeeBallRound());r.aimBy(1,.5);r.charge(.5);const a=r.state.aim,p=r.state.charge;
 assert.ok(a>0&&p>0&&p<1);assert.ok(r.roll());assert.equal(r.state.left,7);assert.equal(skeeBallRackView(r.state).length,7);assert(skeeBallLaunchView(r.state));assert.equal(r.roll(),false);
 for(let i=0;i<600&&r.state.mode!=='ready';i++)r.step(1/60);
 assert.equal(r.state.mode,'ready');assert.equal(r.state.results.length,1);assert.equal(r.state.charge,0);
});
test('eight real trajectories finish a round exactly once; fixed steps are render-cadence stable',()=>{
 const scores=[];let completions=0,total=0;const r=ready(createSkeeBallRound({onComplete:s=>{completions++;total=s;},onScore:(sum,score)=>scores.push(score)}));
 for(let k=0;k<8;k++){assert.ok(r.roll(.59));for(let i=0;i<600&&r.state.mode!=='ready'&&r.state.mode!=='finished';i++)r.step(1/60);}
 assert.equal(r.state.mode,'finished');assert.equal(r.state.left,0);assert.equal(r.state.results.length,8);
 assert.equal(completions,1);assert.equal(scores.reduce((a,b)=>a+b,0),total);assert.ok(total>0);assert.equal(r.roll(),false);
 for(let i=0;i<140;i++)r.step(1/60);assert.equal(completions,1);
 for(const [a,p] of [[0,.48],[.36,.72],[-.42,.26]])assert.equal(throwBall(p,a,1/30).score,throwBall(p,a,1/120).score);
});
test('actual physical lane owner only, entry tap does not accidentally throw, charge release, exit, and zero-gold denial',()=>{
 const spot=arcadeCabinetAccess(FELIX_ARCADE_SKEEBALL);
 const p={...spot,id:'one',name:'One',device:'keyboard',profileId:'one',coins:2,hp:100,wildLandsRoom:'felix-arcade'};
 const q={...p,id:'two',device:'pad:0',profileId:'two'};
 const g={phase:'play',players:[p,q],trainTest:{design:{activeRoom:'felix-arcade'},expeditionRoomActors:{}},persist(){this.persisted=(this.persisted||0)+1},message(m){this.notice=m}};
 assert.equal(startArcadeSkeeBall(g,p),true);assert.equal(p.coins,1);assert.equal(g.persisted,1);
 assert.equal(startArcadeSkeeBall(g,q),true);assert.equal(q.coins,2);assert.match(g.notice,/occupied/);
 assert.match(arcadeSkeeBallPrompt(g,p),/LOADING 8 BALLS/);
 assert.equal(tickArcadeSkeeBall(g,p,{interact:true},{},.05),true);
 assert.equal(arcadeSkeeBallView(g).left,8);
 tickArcadeSkeeBall(g,p,{},{interact:true},.05);
 for(let i=0;i<30;i++)tickArcadeSkeeBall(g,p,{},{},.05);
 assert.match(arcadeSkeeBallPrompt(g,p),/HOLD TO ROLL/);
 for(let i=0;i<15;i++)tickArcadeSkeeBall(g,p,{interact:true,x:1},{interact:!!i},.05);
 assert.ok(arcadeSkeeBallView(g).charge>.6);assert.ok(arcadeSkeeBallView(g).aim>0);
 tickArcadeSkeeBall(g,p,{},{interact:true},.05);assert.equal(arcadeSkeeBallView(g).left,7);
 assert.equal(tickArcadeSkeeBall(g,q,{},{},.05),false);assert.equal(arcadeSkeeBallSession(g).owner,p);
 tickArcadeSkeeBall(g,p,{close:true},{},.05);assert.equal(arcadeSkeeBallPrompt(g,p),'');assert(arcadeSkeeBallSession(g).exitQuestion);const frozen=JSON.stringify(arcadeSkeeBallView(g));tickArcadeSkeeBall(g,p,{},{close:true},.05);tickArcadeSkeeBall(g,p,{interact:true},{},.05);assert.equal(JSON.stringify(arcadeSkeeBallView(g)),frozen);tickArcadeSkeeBall(g,p,{close:true},{interact:true},.05);tickArcadeSkeeBall(g,p,{},{close:true},.05);tickArcadeSkeeBall(g,p,{x:1},{},.05);tickArcadeSkeeBall(g,p,{interact:true},{x:1},.05);assert.equal(arcadeSkeeBallSession(g),null);
 p.coins=0;startArcadeSkeeBall(g,p);assert.equal(p.coins,0);assert.equal(arcadeSkeeBallSession(g),null);assert.match(g.notice,/NOT ENOUGH GOLD/);
});

test('actual Floo arrival, two-way doorway traversal, live game round and personal best',async()=>{
 const {Game}=await import('../src/core.mjs'),{enterWildLandsByFloo}=await import('../src/lobby-floo.mjs'),{give}=await import('../src/items.mjs'),{trainPrompt}=await import('../src/train-test.mjs');
 const {readArcadeBest,readArcadeRankings}=await import('../src/felix-arcade-persistence.mjs');
 const original=globalThis.localStorage,values=new Map();
 globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key),get length(){return values.size;},key:i=>[...values.keys()][i]};
 try{
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Native lane test');p.profileId='native-lane-test';p.coins=4;
  g.persist=()=>{};g.onSound=()=>{};give(p.inventory,'floo_powder',2);
  give(p.inventory,'real_world_pixel');
 assert.ok(enterWildLandsByFloo(g,p,'felix-arcade').ok);g.trainTest.preparing=false;delete g.portalTransition;
  const tick=(input={})=>g.update(1/30,{[p.device]:input});
  Object.assign(p,{x:480,y:105,consumeInput:false,interactUsed:false});
  for(let i=0;i<40&&p.x<550;i++)tick({x:1});assert.ok(p.x>=550);
  for(let i=0;i<40&&p.x>480;i++)tick({x:-1});assert.ok(p.x<=482);
  Object.assign(p,arcadeCabinetAccess(FELIX_ARCADE_SKEEBALL));tick();assert.match(trainPrompt(g,p),/PLAY SKEE-BALL/);
  tick({interact:true});assert.equal(p.coins,3);tick();
  for(let j=0;j<50;j++)tick();assert.equal(skeeBallRackView(arcadeSkeeBallView(g)).length,8);
  for(let i=0;i<8;i++){
   for(let j=0;j<22;j++)tick({interact:true});tick();
   assert.equal(arcadeSkeeBallView(g).left,7-i);assert.equal(skeeBallRackView(arcadeSkeeBallView(g)).length,7-i);
   for(let j=0;j<250&&!['ready','finished'].includes(arcadeSkeeBallView(g).mode);j++)tick();
  }
  const st=arcadeSkeeBallView(g);assert.equal(st.mode,'finished');assert.equal(st.results.length,8);assert.ok(st.score>0);
  assert.equal(readArcadeBest('skee-ball',p),st.score);assert.equal(readArcadeRankings('skee-ball')[0]?.score,st.score);
  tick({close:true});assert.equal(arcadeSkeeBallSession(g),null);tick();
  assert.match(trainPrompt(g,p),/PLAY SKEE-BALL/);tick({interact:true});assert.equal(p.coins,2);assert.equal(arcadeSkeeBallView(g).left,8);assert.equal(arcadeSkeeBallView(g).mode,'loading');
 }finally{if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});


test('rack gravity feed loads eight separate balls, no idle ball, spent roll never returns to reserves',()=>{
 const r=createSkeeBallRound();assert.equal(r.state.mode,'loading');assert.equal(r.state.ball,null);assert.equal(r.roll(1),false);assert.deepEqual(skeeBallRackView(null),[]);
 let sawMoving=false;for(let i=0;i<180&&r.state.mode==='loading';i++){r.step(1/60);const balls=skeeBallRackView(r.state);if(balls.length>0&&balls.length<8)sawMoving=true;for(let k=1;k<balls.length;k++)assert(balls[k].s-balls[k-1].s>7.4);}
 assert(sawMoving);assert.equal(r.state.mode,'ready');assert.equal(skeeBallRackView(r.state).length,8);assert.equal(r.state.ball,null);
 for(let i=8;i>0;i--){
  assert(r.roll(.61));assert.equal(r.state.mode,'launch');assert.equal(r.state.left,i-1);assert.equal(skeeBallRackView(r.state).length,i-1);
  const launch=skeeBallLaunchView(r.state);assert(launch.x<0);r.step(.15);assert(skeeBallLaunchView(r.state).x>launch.x);
  for(let j=0;j<660&&!['ready','finished'].includes(r.state.mode);j++){r.step(1/60);assert.equal(skeeBallRackView(r.state).length,i-1);}
 }
 assert.equal(r.state.mode,'finished');assert.equal(r.roll(.61),false);assert.equal(r.state.results.length,8);assert.equal(skeeBallRackView(r.state).length,0);
});

test('two actual lane identities have independent owner, gold, rack and score; leaving one never stops the other',()=>{
 const [a,b]=FELIX_ARCADE_SKEEBALL_LANES;
 const p={...arcadeCabinetAccess(a),id:'one',name:'One',device:'keyboard',profileId:'one',coins:2,hp:100,wildLandsRoom:'felix-arcade'};
 const q={...p,...arcadeCabinetAccess(b),id:'two',device:'pad:0',profileId:'two'};
 const g={phase:'play',players:[p,q],trainTest:{design:{activeRoom:'felix-arcade'},expeditionRoomActors:{}},persist(){},message(){}};
 assert(startArcadeSkeeBall(g,p));assert(startArcadeSkeeBall(g,q));assert.equal(p.coins,1);assert.equal(q.coins,1);
 assert.equal(arcadeSkeeBallSession(g,a.id).owner,p);assert.equal(arcadeSkeeBallSession(g,b.id).owner,q);
 for(let k=0;k<30;k++){tickArcadeSkeeBall(g,p,{},{},.05);tickArcadeSkeeBall(g,q,{},{},.05);}
 assert.equal(skeeBallRackView(arcadeSkeeBallView(g,a.id)).length,8);assert.equal(skeeBallRackView(arcadeSkeeBallView(g,b.id)).length,8);
 for(let k=0;k<6;k++)tickArcadeSkeeBall(g,p,{interact:true},{interact:k>0},.05);
 tickArcadeSkeeBall(g,p,{},{interact:true},.05);assert.equal(arcadeSkeeBallView(g,a.id).left,7);assert.equal(arcadeSkeeBallView(g,b.id).left,8);
 for(let k=0;k<300&&arcadeSkeeBallView(g,a.id).mode!=='ready';k++)tickArcadeSkeeBall(g,p,{},{},.05);
 assert.ok(arcadeSkeeBallView(g,a.id).results.length);assert.equal(arcadeSkeeBallView(g,b.id).results.length,0);
 tickArcadeSkeeBall(g,p,{close:true},{},.05);tickArcadeSkeeBall(g,p,{},{close:true},.05);tickArcadeSkeeBall(g,p,{x:1},{},.05);tickArcadeSkeeBall(g,p,{interact:true},{x:1},.05);assert.equal(arcadeSkeeBallSession(g,a.id),null);assert.equal(arcadeSkeeBallSession(g,b.id).owner,q);
});
test('tap rolls just shy of lip then visibly returns fully; modest hold earns ten only at physical catch; strong ring stays direct',()=>{
 for(const [power,expected] of [[.027,0],[.25,10],[.61,50]]){
  const r=ready(createSkeeBallRound());r.roll(power);let max=0,deck=false,returned=false;
  for(let i=0;i<1000&&!r.state.results.length;i++){r.step(1/60);const b=r.state.ball;max=Math.max(max,b.s);
   if(b.phase==='deck'){deck=true;assert.equal(r.state.score,0);assert.equal(r.state.left,7);assert.equal(r.roll(1),false);returned||=b.s<12;}
  }
  assert.equal(r.state.results[0],expected);
  if(expected===0){assert(deck&&returned);assert(max>69&&max<76);assert.equal(r.state.ball.s,5);}
  if(expected===10){assert(deck);assert(max>78);assert.equal(r.state.ball.s,76);}
  if(expected===50)assert(!deck);
 }
});

test('physical face positions A X Y each roll, B exits, entry held gate requires release and cannot jump',()=>{
 for(const face of ['use','store','offhand']){
  const p={...arcadeCabinetAccess(FELIX_ARCADE_SKEEBALL),id:'p',name:'Player',device:'pad:0',profileId:'face',coins:2,hp:100,wildLandsRoom:'felix-arcade'};
  const g={phase:'play',players:[p],trainTest:{design:{activeRoom:'felix-arcade'},expeditionRoomActors:{}},persist(){},message(){}};
  assert(startArcadeSkeeBall(g,p));
  const no={use:false,store:false,offhand:false,close:false},held={...no,[face]:true,jump:face==='use'};
  for(let i=0;i<30;i++)tickArcadeSkeeBall(g,p,held,held,.05);assert.equal(arcadeSkeeBallView(g).left,8);assert.equal(arcadeSkeeBallView(g).charge,0);
  tickArcadeSkeeBall(g,p,no,held,.05);
  tickArcadeSkeeBall(g,p,held,no,.05);tickArcadeSkeeBall(g,p,no,held,.05);assert.equal(arcadeSkeeBallView(g).left,7);
  tickArcadeSkeeBall(g,p,{...no,close:true},no,.05);assert.equal(arcadeSkeeBallPrompt(g,p),'');assert(arcadeSkeeBallSession(g).exitQuestion);tickArcadeSkeeBall(g,p,no,{...no,close:true},.05);tickArcadeSkeeBall(g,p,{...no,x:1},no,.05);tickArcadeSkeeBall(g,p,{...no,use:true},{...no,x:1},.05);assert.equal(arcadeSkeeBallSession(g),null);
 }
});

test('D-pad selects Yes and physical A exits using actual input adapter; Enter confirms keyboard',()=>{
 const [a,b]=FELIX_ARCADE_SKEEBALL_LANES;
 const p={...arcadeCabinetAccess(a),id:'one',name:'One',device:'pad:0',profileId:'exit-pad',coins:2,hp:100,wildLandsRoom:'felix-arcade'};
 const q={...p,...arcadeCabinetAccess(b),id:'two',device:'keyboard',profileId:'exit-keyboard'};
 const g={phase:'play',players:[p,q],trainTest:{design:{activeRoom:'felix-arcade'},expeditionRoomActors:{}},persist(){},message(){}};
 assert(startArcadeSkeeBall(g,p));assert(startArcadeSkeeBall(g,q));
 const raw=(...pressed)=>arcadeSkeeBallPadInput({buttons:Array.from({length:17},(_,i)=>({pressed:pressed.includes(i)})),axes:[0,0]});
 let last=raw();const pad=(...pressed)=>{const input=raw(...pressed);tickArcadeSkeeBall(g,p,input,last,.05);last=input;};
 pad(1);pad(15);assert(arcadeSkeeBallSession(g,a.id).exitYes);
 pad(15,0);assert(!arcadeSkeeBallOwnsPlayer(g,p));assert(arcadeSkeeBallOwnsPlayer(g,q));
 tickArcadeSkeeBall(g,q,{close:true},{},.05);
 tickArcadeSkeeBall(g,q,{},{close:true},.05);
 tickArcadeSkeeBall(g,q,{next:true},{},.05);
 tickArcadeSkeeBall(g,q,{use:true},{next:true},.05);
 assert(!arcadeSkeeBallOwnsPlayer(g,q));assert.equal(p.coins,1);assert.equal(q.coins,1);
});

test('short deliberate hold clears the lip in every aim band; rim impact gutters into 10 and only a sunk cup scores',()=>{
 for(const aim of [-.42,-.21,0,.21,.42]){
  const r=ready(createSkeeBallRound());r.state.aim=aim;
  // Actual 1/60 game ticks: one tap (1 tick) fails; five ticks clear the lip.
  r.charge(1/60);assert(r.roll());let max=0,returned=false;
  while(!r.state.results.length){r.step(1/60);max=Math.max(max,r.state.ball.s);returned||=r.state.ball.phase==='deck'&&r.state.ball.s<12;assert.equal(r.roll(),false);}
  assert.equal(r.state.results[0],0);assert(max<76&&returned);
  while(r.state.mode!=='ready')r.step(1/60);
  for(let i=0;i<5;i++)r.charge(1/60);assert(r.roll());let drop=false;
  for(let i=0;i<800&&r.state.results.length<2;i++){r.step(1/60);if(r.state.ball.phase==='sink'){drop=true;assert.equal(r.state.score,0);assert(r.state.ball.sinkProgress<1);assert.equal(r.roll(),false);}}
  assert(drop);assert.equal(r.state.results[1],10);assert.equal(r.state.left,6);
 }
 const r=ready(createSkeeBallRound());r.state.aim=-.06;assert(r.roll(.48));const phases=new Set();let droppedAt=0;
 for(let i=0;i<1000&&!r.state.results.length;i++){r.step(1/60);const b=r.state.ball;phases.add(b.phase);if(b.phase==='sink'){assert.equal(r.state.score,0);droppedAt=b.s;}}
 assert(phases.has('rim')&&phases.has('deck')&&phases.has('gutter')&&phases.has('sink'));assert.equal(droppedAt,76);assert.equal(r.state.results[0],10);
 const clean=ready(createSkeeBallRound());clean.roll(.61);let sink=false;
 for(let i=0;i<800&&!clean.state.results.length;i++){clean.step(1/60);const b=clean.state.ball;if(b.phase==='sink'){sink=true;assert.equal(clean.state.score,0);assert.equal(b.sinkTarget.score,50);}}
 assert(sink);assert.equal(clean.state.score,50);
});
