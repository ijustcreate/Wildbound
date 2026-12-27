import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {FOSSIL_HOLLOW,FOSSIL_ART_SCALE,FOSSIL_RIB_PATHS,FOSSIL_SPINE,fossilHollowBlocked} from '../src/fossil-hollow-art.mjs';
import {FOSSIL_WILDLIFE_PATHS,fossilSquirrelPathPoint,fossilButterflySubjects,fossilSquirrelState} from '../src/fossil-hollow-wildlife.mjs';
import {SQUIRREL_TREE_LIMITS,tickSquirrelPopulation,tickSquirrelTree,squirrelDryGround,clearSquirrelCanopy} from '../src/squirrel-canopy.mjs';

const site=FOSSIL_HOLLOW,bounds={left:site.x-500,right:site.x+500,top:site.y-400,bottom:site.y+400};
const active=g=>g.enemies.filter(a=>a.squirrelHomeKey?.startsWith('squirrel-fossil:'));
function realGame(){
 let seed=42;const g=new Game(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),{deferWorld:true});
 g.persist=g.onSound=()=>{};const p=g.addPlayer('keyboard','Fossil QA');enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.streamDisabled=true;t.preparing=false;Object.assign(p,{x:site.x,y:site.y+135});
 return {g,p,t};
}
test('shared climb paths follow the actual painted ribs and spine and retain the ritual gap',()=>{
 assert.equal(FOSSIL_WILDLIFE_PATHS.length,18);
 for(const p of FOSSIL_WILDLIFE_PATHS){
  const source=p.side?[...FOSSIL_RIB_PATHS[p.rib][p.side]].reverse():FOSSIL_SPINE;
  assert.equal(source.length,p.nodes.length);
  for(const [i,node] of p.nodes.entries()){
   assert.ok(Math.abs(node.x-(site.x+source[i][0]*FOSSIL_ART_SCALE))<1e-8);
   assert.ok(Math.abs(node.screenY-(site.y+source[i][1]*FOSSIL_ART_SCALE))<1e-8);
   assert.ok(Math.abs(node.y-node.lift-node.screenY)<1e-8);
   assert.ok(node.lift>=0&&node.lift<=45);
  }
  assert.equal(fossilSquirrelPathPoint(p.id,0).screenY,p.nodes[0].screenY);
  assert.equal(fossilSquirrelPathPoint(p.id,1).x,p.nodes.at(-1).x);
 }
 assert.ok(!FOSSIL_WILDLIFE_PATHS.some(p=>p.id==='front:4'));
 assert.equal(fossilHollowBlocked(site.x-60,site.y+20,7,0,false),false);
});
test('actual Game spawns two native grounded squirrels; they climb, leap between ribs, cross the spine and return',()=>{
 const {g,p,t}=realGame();
 for(let i=0;i<8;i++)tickSquirrelPopulation(g,.8);
 const actors=active(g);assert.equal(actors.length,2);
 for(const a of actors){
  assert.equal(a.kind,'squirrel');assert.equal(a.wildlifePackKind,'squirrel');
  assert.equal(a.groundHeight,0);assert.ok(squirrelDryGround(g,a.x,a.y));
  assert.equal(g.blocked(a.x,a.y,8,false,false,false,0),false);
 }
 const allPhases=new Set(),allPaths=new Set();
 let countHop=0,maximum=0,maxMotion=0,landed=0;
 for(let i=0;i<1200;i++){
  for(const a of actors){
   const before={x:a.x,y:a.y,lift:a.groundHeight||0,phase:a.squirrelTree?.phase};
   tickSquirrelTree(g,a,.05,g.players);
   const s=a.squirrelTree;allPhases.add(s?.phase);if(s?.path)allPaths.add(s.path);
   maximum=Math.max(maximum,a.groundHeight||0);maxMotion=Math.max(maxMotion,Math.hypot(a.x-before.x,a.y-before.y));
   if(s?.phase==='fossil-perch'||s?.phase==='fossil-climb'){
    const q=fossilSquirrelPathPoint(s.path,s.u);
    assert.ok(Math.abs(q.x-a.x)<1e-8);assert.ok(Math.abs(q.screenY-(a.y-a.groundHeight))<1e-8);
   }
   if(s?.phase==='fossil-hop'&&s.elapsed>0){
    assert.equal(a.animationAction,'leap');assert.ok(a.poseTime>=0&&a.poseTime<=1);
    if(before.phase==='fossil-hop'&&s.elapsed/s.duration>.3&&s.elapsed/s.duration<.7)countHop++;
   }
   if(before.lift>0&&!a.groundHeight){assert.ok(squirrelDryGround(g,a.x,a.y));landed++;}
  }
 }
 for(const phase of ['fossil-approach','fossil-mount','fossil-climb','fossil-perch','fossil-hop','fossil-dismount'])assert.ok(allPhases.has(phase),phase);
 assert.ok(allPaths.has('spine')&&[...allPaths].some(p=>p.startsWith('back:'))&&allPaths.size>=7);
 assert.ok(maximum>35&&countHop>10&&landed>=2);assert.ok(maxMotion<28,'bounded step:'+maxMotion);
 assert.ok(actors.every(a=>a.hp===22));
 p.x=site.x+4000;p.y=site.y+4000;tickSquirrelPopulation(g,.8);assert.equal(active(g).length,0);
 for(const a of actors){const saved=t.wildBiomeSpawns[a.squirrelHomeKey].squirrelActor;assert.ok(saved.groundHeight===0||!fossilSquirrelState(saved.squirrelTree));}
 Object.assign(p,{x:site.x,y:site.y+135});
 for(let i=0;i<6;i++)tickSquirrelPopulation(g,.8);
 assert.ok(active(g).length<=SQUIRREL_TREE_LIMITS.maxLocal);
 const a=active(g)[0];
 for(let i=0;i<250&&!a.groundHeight;i++)tickSquirrelTree(g,a,.05,g.players);
 assert.ok(a.groundHeight>0);
 a.faction='ally';clearSquirrelCanopy(g,a);
 assert.equal(a.groundHeight,0);assert.equal(a.squirrelTree,undefined);assert.ok(squirrelDryGround(g,a.x,a.y));
 t.activeTwilightReality=true;assert.equal(tickSquirrelPopulation(g,.8),0);
 assert.deepEqual(fossilButterflySubjects(g,bounds,2),[]);
 t.activeTwilightReality=false;t.design.activeRoom='storage';assert.equal(tickSquirrelPopulation(g,.8),0);
 assert.deepEqual(fossilButterflySubjects(g,bounds,2),[]);
});
test('bounded flower-centered butterfly flight varies, culls out of view and sleeps at night',()=>{
 const g={trainTest:{design:{wildLands:true}},sky:{elapsed:30}};
 const a=fossilButterflySubjects(g,bounds,1),b=fossilButterflySubjects(g,bounds,3);
 assert.equal(a.length,4);assert.equal(b.length,4);assert.ok(a.some((v,i)=>v.actor.x!==b[i].actor.x));
 for(let k=0;k<150;k++)for(const part of fossilButterflySubjects(g,bounds,k*.1)){
  assert.ok(part.actor.altitude>=13&&part.actor.altitude<=33&&Number.isFinite(part.depth));
 }
 assert.deepEqual(fossilButterflySubjects(g,{left:0,right:500,top:0,bottom:500},2),[]);
 g.sky.elapsed=350;assert.deepEqual(fossilButterflySubjects(g,bounds,2),[]);
});
