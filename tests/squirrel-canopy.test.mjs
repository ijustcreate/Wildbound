import test from 'node:test';
import assert from 'node:assert/strict';
import {nearbySquirrelTrees,squirrelTreeAnchors,tickSquirrelTree,tickSquirrelPopulation,squirrelCanopyDepth,squirrelClimbAngle,squirrelRefugeTree,clearSquirrelCanopy,squirrelSnowHabitat,SQUIRREL_TREE_LIMITS} from '../src/squirrel-canopy.mjs';
import {drawSquirrelCanopyOverlap} from '../src/squirrel-canopy-art.mjs';
const tree=(id,x,y,extra={})=>({id,x,y:y-35,rootY:y,size:100,treeType:'oak',kind:'tree',procedural:true,seed:id.length+Math.floor(x),...extra});
const squirrel=(id,x,y)=>({id,x,y,homeX:x,homeY:y,kind:'squirrel',wildlifePackKind:'squirrel',hp:22,maxHp:22,speed:112,faction:'neutral',state:'idle',faceX:0,faceY:1});
const player=(id,x,y)=>({id,x,y,hp:100});
const game=(trees=[])=>({seed:17,phase:'play',time:0,scenery:trees,enemies:[],players:[],nextId:1,wildFaunaState:{seeded:true},blocked(){return false;},moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);},configureCreature(a){a.wildlifePackKind=a.kind;return a;}});
function tick(g,a,n,target=g.players){const phases=new Set();for(let i=0;i<n;i++){g.time+=.05;tickSquirrelTree(g,a,.05,target);phases.add(a.squirrelTree?.phase);assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.groundHeight??0));}return phases;}
test('native branch anchors match projected tree geometry, filter removed/burning trees',()=>{
 for(const kind of ['oak','birch','pine','maple']){const p=tree(kind,100,100,{treeType:kind}),anchors=squirrelTreeAnchors(p);assert.ok(anchors.length>=3,kind);assert.ok(anchors.every(a=>a.lift>=16&&a.lift<=160&&a.stem.lift>0&&a.root.y===102));}
 const g=game([tree('near',100,100),tree('far',800,900),tree('felled',130,120,{fallen:true}),tree('felling',130,130,{falling:1}),tree('stump',140,140,{depleted:true}),tree('burn',140,150,{burning:true})]);
 assert.deepEqual(nearbySquirrelTrees(g,100,100,235).map(p=>p.id),['near']);
});
test('far observers never trigger climb; approaching player induces bounded hops then calm return and later renewed refuge',()=>{
 const g=game([tree('oak1',100,100),tree('oak2',171,102),tree('oak3',230,111)]),a=squirrel(4,92,165);g.players=[player(1,620,620)];
 for(let i=0;i<500;i++){assert.equal(tickSquirrelTree(g,a,.05,g.players),false);assert.equal(a.squirrelTree.phase,'ground');assert.equal(a.groundHeight||0,0);}
 g.players=[player(1,50,140)];
 const visits=new Set();let maxLift=0,maxAngle=0,hopArc=false,hopCount=0,prior='';
 for(let i=0;i<1000;i++){g.time+=.05;tickSquirrelTree(g,a,.05,g.players);const phase=a.squirrelTree?.phase;visits.add(phase);maxLift=Math.max(maxLift,a.groundHeight||0);maxAngle=Math.max(maxAngle,Math.abs(squirrelClimbAngle(a)));
 if(phase==='hop'&&prior!=='hop')hopCount++;prior=phase;
 if(phase==='hop'&&a.squirrelTree.elapsed>0){assert.equal(a.animationAction,'leap');assert.ok(a.poseTime>=0&&a.poseTime<=1);hopArc=true;}
 if(a.groundHeight>0)assert.ok(squirrelCanopyDepth(a,a.y)>a.y);}
 for(const p of ['approach','climb','branch','perch','hop'])assert.ok(visits.has(p),p+' absent: '+[...visits]);
 assert.ok(maxLift>30&&maxAngle===Math.PI/2&&hopArc);assert.ok(hopCount<=2);assert.ok(!visits.has('descend')&&!visits.has('return'));assert.ok(a.groundHeight>0);
 g.players=[player(1,620,620)];tick(g,a,80);assert.ok(a.groundHeight>0,'at least four seconds of calm refuge');
 const calm=tick(g,a,260);assert.ok(calm.has('return')&&calm.has('descend'));assert.equal(a.groundHeight,0);
 for(let i=0;i<200;i++){tickSquirrelTree(g,a,.05,g.players);assert.equal(a.squirrelTree?.phase,'ground','calm squirrel can forage but never climbs');assert.equal(a.groundHeight||0,0);}
 g.players=[player(1,a.x+12,a.y+8)];const renewed=tick(g,a,180);assert.ok(renewed.has('climb')&&a.groundHeight>0);
});
test('falling occupied tree visibly leaps out, lands clear, flees and never vanishes',()=>{
 const p=tree('oak',100,100),g=game([p]),a=squirrel(6,100,158);g.players=[player(1,75,145)];tick(g,a,75);assert.ok(a.groundHeight>0);
 const origin={x:a.x,y:a.y,lift:a.groundHeight};p.falling=1;let leap=false,escape=false,landing=null;
 for(let i=0;i<120;i++){g.time+=.05;tickSquirrelTree(g,a,.05,g.players);const phase=a.squirrelTree?.phase;if(phase==='drop'&&a.groundHeight>0){assert.equal(a.animationAction,'leap');leap=true;}if(phase==='escape'){if(!landing)landing={x:a.x,y:a.y};escape=true;assert.equal(a.groundHeight,0);}}
 assert.ok(leap&&escape&&landing);assert.ok(Math.hypot(origin.x-landing.x,origin.y-landing.y)>20);assert.ok(Math.hypot(a.x-landing.x,a.y-landing.y)>40);assert.equal(a.groundHeight,0);assert.equal(a.hp,22);
 p.falling=0;g.players=[player(1,a.x+10,a.y+8)];a.x=100;a.y=158;g.players=[player(1,75,145)];tick(g,a,180);assert.ok(a.groundHeight>0);
 a.faction='ally';tickSquirrelTree(g,a,.05);assert.equal(a.groundHeight,0);assert.equal(a.squirrelTree,undefined);
 a.faction='neutral';clearSquirrelCanopy(g,a);assert.equal(a.groundHeight,0);
});
test('canopy layer only applies on branch/refuge or hop endpoints, never trunk or ground',()=>{
 for(const extra of [{treeType:'oak'},{treeType:'birch'},{treeType:'maple'},{treeType:'pine'},{treeType:'pine',kind:'snow_tree'},{treeType:'oak',treeVariant:'two-tier'}]){
  const p=tree('native',100,100,extra),g=game([p]),a=squirrel(3,100,150),anchor=squirrelTreeAnchors(p)[0];
  Object.assign(a,{x:anchor.x,y:anchor.y,groundHeight:anchor.lift,squirrelTree:{phase:'perch',anchor}});
  assert.equal(squirrelRefugeTree(g,a),p);
  let depth=0,clips=0;const c={save(){depth++},restore(){depth--},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){clips++},translate(){},scale(){},transform(){},fillRect(){}};
  assert.ok(drawSquirrelCanopyOverlap(c,g,a));assert.equal(clips,1);assert.equal(depth,0);
  for(const phase of ['ground','climb','descend','drop','escape']){
   a.squirrelTree.phase=phase;assert.equal(drawSquirrelCanopyOverlap(c,g,a),false);
  }
  a.squirrelTree={phase:'hop',anchor,next:anchor,elapsed:.5,duration:1};assert.equal(drawSquirrelCanopyOverlap(c,g,a),false);
  a.squirrelTree.elapsed=.05;assert.equal(squirrelRefugeTree(g,a),p);a.squirrelTree.elapsed=.92;assert.equal(squirrelRefugeTree(g,a),p);
 }
 const p=tree('bare',100,100,{kind:'leafless_tree'}),g=game([p]),anchor=squirrelTreeAnchors(p)[0],a=squirrel(3,anchor.x,anchor.y);Object.assign(a,{groundHeight:anchor.lift,squirrelTree:{phase:'perch',anchor}});
 assert.equal(drawSquirrelCanopyOverlap({},g,a),false);
});
test('blocked approach delegates to the ordinary ground wildlife without teleporting',()=>{
 const g=game([tree('oak',100,100)]),a=squirrel(1,100,155);g.blocked=()=>true;assert.equal(tickSquirrelTree(g,a,.05,[player(1,100,150)]),false);assert.equal(a.x,100);assert.equal(a.y,155);
});
test('streamed native collision buckets are camera independent; population cap, sleep and JSON rehydrate',()=>{
 const trees=[];for(let x=180;x<=2200;x+=160)for(let y=180;y<=600;y+=150)trees.push(tree('native:'+x+':'+y,x,y));
 const g=game([]);g.trainTest={design:{wildLands:true},nativeCollisionRoom:'surface',nativeCollision:new Map(),wildBiomeSpawns:{}};
 for(const t of trees){const key=Math.floor(t.x/256)+':'+Math.floor(t.rootY/256),list=g.trainTest.nativeCollision.get(key)||[];list.push(t);g.trainTest.nativeCollision.set(key,list);}
 assert.ok(nearbySquirrelTrees(g,260,260,400).length>4);g.players=[player(1,20,300),player(2,1100,300)];for(let i=0;i<10;i++){g.trainTest.time=i;tickSquirrelPopulation(g,.8);}
 assert.ok(g.enemies.length>=2&&g.enemies.length<=6);for(const p of g.players)assert.ok(g.enemies.filter(a=>Math.hypot(p.x-a.x,p.y-a.y)<540).length<=2);
 const first=g.enemies[0],home=first.squirrelHomeKey;first.hp=12;first.squirrelTree={phase:'ground',serial:3,wait:.5};g.players=[player(1,9000,9000)];tickSquirrelPopulation(g,.8);
 assert.equal(g.enemies.length,0);assert.equal(g.trainTest.wildBiomeSpawns[home].squirrelActor.hp,12);g.trainTest.wildBiomeSpawns=JSON.parse(JSON.stringify(g.trainTest.wildBiomeSpawns));g.players=[player(1,20,300),player(2,1100,300)];
 for(let i=0;i<10;i++)tickSquirrelPopulation(g,.8);const restored=g.enemies.find(a=>a.squirrelHomeKey===home);assert.ok(restored);assert.equal(restored.hp,12);assert.equal(restored.squirrelTree?.serial,3);
 const n=g.enemies.length;g.trainTest.design.activeRoom='caverns';assert.equal(tickSquirrelPopulation(g,.8),0);assert.equal(g.enemies.length,n);
});


test('legacy saved exposed-fork refuge follows physical branch into leafy perch rather than dropping or snapping',()=>{
 const p=tree('legacy',100,100),g=game([p]),anchor=squirrelTreeAnchors(p)[0],old={...anchor,...anchor.legacy};delete old.elbow;delete old.legacy;
 const a=squirrel(15,old.x,old.y);a.groundHeight=old.lift;a.squirrelTree={phase:'perch',anchor:old,elapsed:0,duration:3,serial:1,ground:{x:100,y:120}};
 g.players=[player(1,75,130)];let largest=0;const phases=new Set();
 for(let i=0;i<20;i++){const before={x:a.x,lift:a.groundHeight};tickSquirrelTree(g,a,.05,g.players);phases.add(a.squirrelTree.phase);largest=Math.max(largest,Math.hypot(a.x-before.x,a.groundHeight-before.lift));}
 assert.ok(phases.has('branch')&&phases.has('perch')&&!phases.has('drop'));assert.ok(a.groundHeight>0&&largest<16);
 assert.ok(Math.abs(a.x-anchor.x)<1);
});

test('snow biome natural spawns and restored wild squirrels are excluded; other fauna and owned squirrels stay',()=>{
 const snow=tree('snow-pine',8500,2500,{kind:'snow_tree',treeType:'pine',_biome:'ice'}),plain=tree('snow-old-oak',8650,2550),wood=tree('wood',14000,4900);
 const g=game([]);g.trainTest={design:{wildLands:true},nativeCollisionRoom:'surface',nativeCollision:new Map(),wildBiomeSpawns:{}};
 for(const t of [snow,plain,wood]){const k=Math.floor(t.x/256)+':'+Math.floor(t.rootY/256),l=g.trainTest.nativeCollision.get(k)||[];l.push(t);g.trainTest.nativeCollision.set(k,l);}
 assert.equal(squirrelSnowHabitat(g,8500,2500),true);assert.equal(squirrelSnowHabitat(g,14000,4900),false);
 g.players=[player(1,8250,2450)];assert.equal(nearbySquirrelTrees(g,8500,2500,500).length,0);
 const a=squirrel(1,8500,2500);a.squirrelHomeKey='squirrel-canopy:17:5';const pet={...squirrel(2,8520,2510),faction:'ally',allyOwner:1},skunk={...squirrel(3,8540,2500),kind:'skunk'};
 g.enemies=[a,pet,skunk];for(let i=0;i<6;i++)tickSquirrelPopulation(g,.8);assert.deepEqual(g.enemies.map(e=>e.id).sort(),[2,3]);assert.ok(!g.trainTest.wildBiomeSpawns[a.squirrelHomeKey]);
 const loaded=squirrel(4,8510,2510);g.enemies.push(loaded);assert.ok(tickSquirrelTree(g,loaded,.05,g.players));assert.ok(!g.enemies.includes(loaded));
 g.players=[player(1,13780,4850)];assert.ok(nearbySquirrelTrees(g,14000,4900,400).includes(wood));
 const classic=game([tree('classic',100,100)]);classic.generatedEnvironment='ice';classic.players=[player(1,300,300)];for(let i=0;i<5;i++)tickSquirrelPopulation(classic,.8);assert.equal(classic.enemies.length,0);
});
test('lower population caps prevent new visible crowding without deleting existing woodland animals',()=>{
 assert.equal(SQUIRREL_TREE_LIMITS.maxActive,6);assert.equal(SQUIRREL_TREE_LIMITS.maxLocal,2);
 const trees=Array.from({length:12},(_,i)=>tree('patch-'+i,300+(i%4)*125,250+Math.floor(i/4)*130));
 const g=game(trees);g.players=[player(1,200,200)];const existing=[squirrel(100,252,260),squirrel(101,346,280),squirrel(102,416,310)];g.enemies=[...existing];
 for(let i=0;i<25;i++)tickSquirrelPopulation(g,.8);assert.deepEqual(g.enemies,existing);
 g.enemies=[];for(let i=0;i<25;i++)tickSquirrelPopulation(g,.8);assert.ok(g.enemies.length<=2);
});
test('snow boundary rejects nearby refuge trees and blocks physical approach or hops across it',()=>{
 const clear=tree('clear',80,120),snow=tree('snow',152,120);
 const g=game([]);g.trainTest={design:{wildLands:true},nativeCollisionRoom:'surface',nativeCollision:new Map([['0:0',[clear,snow]]]),wildBiomeSpawns:{}};
 g.squirrelBiomeAt=(x)=>x>=128?'ice':'forest';g.players=[player(1,30,147)];
 assert.deepEqual(nearbySquirrelTrees(g,80,120,150).map(t=>t.id),['clear']);
 const a=squirrel(8,62,165);g.enemies=[a];for(let i=0;i<850;i++){tickSquirrelTree(g,a,.05,g.players);assert.ok(a.x<128);assert.notEqual(a.squirrelTree?.anchor?.tree,'snow');assert.notEqual(a.squirrelTree?.next?.tree,'snow');}
 assert.ok(g.enemies.includes(a));
});
