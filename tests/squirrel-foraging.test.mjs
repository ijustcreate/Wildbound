import test from 'node:test';
import assert from 'node:assert/strict';
import {tickSquirrelTree,squirrelCemeteryHabitat,assignSquirrelHabitatVariant,squirrelBeachHabitat,squirrelRockAnchor,nearbySquirrelRocks,squirrelClimbAngle} from '../src/squirrel-canopy.mjs';
import {squirrelForageActive,squirrelForageCheckpoint} from '../src/squirrel-foraging.mjs';
import {squirrelForagePose,drawSquirrelForageDetails} from '../src/squirrel-foraging-art.mjs';
import {defaultSquirrelMouseMotion,drawSquirrelMouse,squirrelHabitatModel,GRAY_SQUIRREL_PALETTE,fitCoastalSquirrelPose,COASTAL_SQUIRREL_PALETTE} from '../src/squirrel-mouse-motion.mjs';
const tree={id:'oak',x:100,y:65,rootY:100,size:100,treeType:'oak',kind:'tree',procedural:true,seed:123};
const actor=id=>({id,x:155,y:150,homeX:155,homeY:150,kind:'squirrel',hp:22,maxHp:22,speed:112,faction:'neutral',state:'idle',faceX:0,faceY:1});
const g=()=>({seed:17,time:0,phase:'play',scenery:[tree],enemies:[],players:[],blocked:()=>false,moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);}});
function sim(game,a,n,targets=[]){const phases=new Set();for(let i=0;i<n;i++){game.time+=.05;tickSquirrelTree(game,a,.05,targets);phases.add(a.squirrelForage?.phase);assert.equal(a.squirrelTree?.phase,'ground');assert.ok(!a.groundHeight); }return phases;}
test('rare native ground foraging naturally cycles through dig, pull and either carry or ground eat, never initiates climbing',()=>{
 let seenCarry=false,seenGround=false;
 for(let id=1;id<=18;id++){
  const game=g(),a=actor(id),origin={x:a.x,y:a.y};
  const early=sim(game,a,500);assert.deepEqual([...early],['idle']);
  const phases=sim(game,a,1300);
  assert(phases.has('dig')&&phases.has('pull')&&phases.has('eat'));
  if(phases.has('carry')){seenCarry=true;assert(Math.hypot(a.x-origin.x,a.y-origin.y)>8);}else{seenGround=true;assert.deepEqual({x:a.x,y:a.y},origin);}
  assert(a.squirrelForage.cooldown>=0);
  if(seenCarry&&seenGround)break;
 }
 assert(seenCarry&&seenGround,'both naturally randomized choices exercised');
});
test('approaching player interrupts a dig immediately and existing tree refuge still owns flee movement',()=>{
 const game=g(),a=actor(14);a.squirrelForage={phase:'idle',serial:0,cooldown:0};
 assert(tickSquirrelTree(game,a,.05,[]));assert.equal(a.squirrelForage.phase,'dig');
 const target={hp:100,x:a.x-5,y:a.y};tickSquirrelTree(game,a,.05,[target]);
 assert(!squirrelForageActive(a));assert.equal(a.squirrelTree.phase,'approach');assert(a.squirrelForage.cooldown>=14);
 for(let i=0;i<140;i++)tickSquirrelTree(game,a,.05,[target]);
 assert(a.groundHeight>0);assert(!squirrelForageActive(a));
 assert.equal(squirrelForageCheckpoint(a).phase,'idle');
});
test('blocked tree route finishes snack safely, damage cancels, no inventory or loot created',()=>{
 const game=g(),a=actor(5);a.squirrelForage={phase:'carry',serial:1,elapsed:0,duration:3.4,carryTo:{x:130,y:125}};a.state='roam';
 game.blocked=(x,y)=>x<150;tickSquirrelTree(game,a,.05,[]);assert.equal(a.squirrelForage.phase,'eat');
 a.hit=.2;tickSquirrelTree(game,a,.05,[]);assert.equal(a.squirrelForage.phase,'idle');assert(!game.items);
});
test('native foraging joint poses animate and distinct acorn detail appears in eight facings',()=>{
 const m=defaultSquirrelMouseMotion();
 for(const phase of ['dig','pull','carry','eat'])for(let d=0;d<8;d++){
  const a={...actor(d),faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),squirrelForage:{phase,elapsed:.4,duration:1.2},animationAction:'forage_'+phase};
  const p=squirrelForagePose(a,1.1,m);assert(p&&p.muzzle.every(Number.isFinite)&&p.frontPawL.every(Number.isFinite));
  let pixels=0;const c={fillRect(){pixels++},fillStyle:''};drawSquirrelForageDetails(c,a,p,'behind');drawSquirrelForageDetails(c,a,p,'front');assert(pixels>0);
 }
 const a={...actor(8),squirrelForage:{phase:'dig',elapsed:.14,duration:1.2}};const p=squirrelForagePose(a,1,m);a.squirrelForage.elapsed=.44;assert.notDeepEqual(squirrelForagePose(a,1,m).frontPawR,p.frontPawR);
});


test('actual cemetery and woodland habitats choose stable gray vs red; native tail underside stays cream',()=>{
 const game=g(),grave={...actor(901),x:3700,y:6350,homeX:3700,homeY:6350},wood={...actor(902),x:14000,y:4900,homeX:14000,homeY:4900};
 game.trainTest={design:{wildLands:true}};
 assert(squirrelCemeteryHabitat(game,3700,6350));assert(!squirrelCemeteryHabitat(game,14000,4900));
 assert.equal(assignSquirrelHabitatVariant(game,grave),'gray');assert.equal(assignSquirrelHabitatVariant(game,wood),'red');
 const model=defaultSquirrelMouseMotion(),gray=squirrelHabitatModel(model,grave);
 assert.equal(gray.palette.body,GRAY_SQUIRREL_PALETTE.body);assert.equal(gray.palette.tailUnder,'#f1e4cd');assert.equal(squirrelHabitatModel(model,wood),model);assert.notEqual(model.palette.body,gray.palette.body);
 assert.equal(gray.clips,model.clips);
 const saved=JSON.parse(JSON.stringify(grave));saved.x=14000;saved.y=4900;assert.equal(assignSquirrelHabitatVariant(game,saved),'gray');
 wood.x=3700;wood.y=6350;assert.equal(assignSquirrelHabitatVariant(game,wood),'gray');
 const classic=g();classic.generatedEnvironment='graveyard';assert.equal(assignSquirrelHabitatVariant(classic,actor(903)),'gray');
});

test('coastal habitat is separate cooler gray palette and shortened tail only; saves retain habitat',()=>{
 const game=g();game.trainTest={design:{wildLands:true}};game.squirrelBiomeAt=()=> 'beach';
 const a=actor(707);assert(squirrelBeachHabitat(game,a.x,a.y));assert.equal(assignSquirrelHabitatVariant(game,a),'coastal');
 const m=defaultSquirrelMouseMotion(),coast=squirrelHabitatModel(m,a);assert.equal(coast.palette.body,COASTAL_SQUIRREL_PALETTE.body);assert.equal(coast.palette.tailUnder,'#f1e4cd');assert.equal(coast.shape.tailWidth,m.shape.tailWidth*.78);
 const pose=Object.fromEntries(Object.entries(m.joints).map(([k,v])=>[k,v.position]));const fit=fitCoastalSquirrelPose(pose,a);
 const len=p=>Math.hypot(...p.tailTip.map((v,i)=>v-p.tailBase[i]));assert(Math.abs(len(fit)/len(pose)-.83)<.00001);assert.deepEqual(fit.head,pose.head);
 assert.equal(assignSquirrelHabitatVariant(g(),JSON.parse(JSON.stringify(a))),'coastal');
});
test('actual broad rock crown supports occasional ground approach, leap, perch and calm descent; no teleport',()=>{
 const game=g(),rock={id:'beach-rock',kind:'rock',procedural:true,x:100,y:86,rootY:100,size:80};
 game.scenery=[rock];const a=actor(51);a.x=155;a.y=130;a.squirrelTree={phase:'ground',wait:0,retry:0,rockWait:0,serial:0};
 const anchor=squirrelRockAnchor(game,rock);assert.equal(anchor.lift,32);assert.equal(nearbySquirrelRocks(game,a.x,a.y).length,1);
 let reached=false,returned=false,lastLift=0;const phases=new Set();
 for(let i=0;i<500;i++){
  const oldX=a.x,oldY=a.y;tickSquirrelTree(game,a,.05,[]);const s=a.squirrelTree;phases.add(s?.phase);
  assert(Math.hypot(a.x-oldX,a.y-oldY)<18,'no movement teleport');
  if(s?.phase==='climb'){assert.equal(squirrelClimbAngle(a),0);assert.equal(a.animationAction,'leap');}
  if(s?.phase==='perch'){reached=true;assert.equal(a.groundHeight,anchor.lift);assert.equal(a.x,anchor.x);}
  if(reached&&s?.phase==='ground'){returned=true;break;}
 }
 assert(reached&&returned,Array.from(phases).join(','));assert.equal(a.groundHeight,0);
});
test('threat selects suitable rock if trees absent, then rock mining invalidation drops same live squirrel',()=>{
 const game=g(),rock={id:'refuge-rock',kind:'rock',procedural:true,x:100,y:86,rootY:100,size:90};game.scenery=[rock];
 const a=actor(71),p={hp:100,x:165,y:150};a.x=150;a.y=140;for(let i=0;i<160;i++){tickSquirrelTree(game,a,.05,[p]);if(a.squirrelTree?.phase==='perch')break;}
 assert.equal(a.squirrelTree?.anchor?.kind,'rock');assert.equal(a.squirrelTree.phase,'perch');assert(a.groundHeight>0);
 rock.chunks=1;rock.maxChunks=6;for(let i=0;i<8;i++)tickSquirrelTree(game,a,.05,[p]);assert.equal(a.squirrelTree.phase,'drop');assert.equal(a.animationAction,'leap');assert.equal(a.hp,22);
});
