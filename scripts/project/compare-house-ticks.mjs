// Compare fixed game updates in a single Node process. No canvas, no FPS claim.
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';

const root=fileURLToPath(new URL('../../',import.meta.url));
async function load(version){
 const folder=version==='source'?root:resolve(root,'dist',version,'Wildbound-win32-x64/resources/app');
 const use=relative=>import(pathToFileURL(resolve(folder,relative)));
 const {Game}=await use('src/core.mjs');
 const {enterWildLands}=await use('src/wild-lands.mjs');
 const {homeCombat}=await use('scripts/home-combat.mjs');
 return {version,Game,enterWildLands,homeCombat};
}
function* run({version,Game,enterWildLands,homeCombat},seed,inspect){
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Math.random=random;
  const g=new Game(random,{deferWorld:true});g.onSound=g.persist=()=>{};
  g.addPlayer('keyboard','Walker');g.addPlayer('benchmark','Ranger');
  assert.ok(enterWildLands(g,{persistent:true,homeStart:true}).ok);
  const route=homeCombat(g),times=[],digest=createHash('sha256');
  let probes=0,projectiles=0,movementMs=0,raysMs=0;
  const blocked=g.blocked;
  g.blocked=function(...a){
   probes++;const start=performance.now(),value=blocked.apply(this,a);
   movementMs+=performance.now()-start;return value;
  };
  const projectile=g.projectileBlocked;
  g.projectileBlocked=function(...a){
   projectiles++;const start=performance.now(),value=projectile.apply(this,a);
   raysMs+=performance.now()-start;return value;
  };
  const pose=a=>[a.id,a.kind,a.x,a.y,a.faceX,a.faceY,a.step,a.hp,a.state,a.attack,a.cooldown,a.moving,a.jumpHeight];
  for(let i=0;i<810;i++){
   if(i%30===0){yield;Math.random=random;}
   const input=route.next(),start=performance.now();
   g.update(1/60,input);times.push(performance.now()-start);
   route.after();
   if(inspect)digest.update(JSON.stringify([seed,g.players.map(pose),g.enemies.map(pose),g.trainTest.distance,g.trainTest.speed]));
  }
  for(const row of route.report)assert.ok(row.damage===row.initialHp&&row.defeat>row.encounter);
  digest.update(JSON.stringify([seed,route.report,g.players.map(pose),g.enemies.map(pose),g.trainTest.finalGame.cells]));
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const late=sum(times.slice(-270))/270;
  times.sort((a,b)=>a-b);
  const round=n=>+n.toFixed(3);
  return {version,probes,projectiles,hash:digest.digest('hex'),total:round(sum(times)),late:round(late),
    movement:round(movementMs),rays:round(raysMs),steady:round(sum(times.slice(30))),
    median:round(times[405]),p95:round(times[769]),peak:round(times.at(-1))};
}
function interleave(builds,inspect){
 const old=Math.random,pair=builds.map(b=>run(b,273,inspect));
 try{
  // Both players run identical inputs for half a second of game time on
  // each build before advancing again. Reverse which build goes first.
  for(let j=0;;j++){
   const result=[];
   for(const k of [j%2,1-j%2])result[k]=pair[k].next();
   assert.equal(result[0].done,result[1].done);
   if(result[0].done)return result.map(r=>r.value);
  }
 }finally{Math.random=old;}
}
const [before='alphav0.79',after='source',count='3']=process.argv.slice(2);
const builds=[await load(before),await load(after)];
const pairs=[];
for(let i=0;i<=Number(count);i++){
 const pair=interleave(builds,i===0);
 console.table(pair.map(row=>({...row,hash:row.hash.slice(0,12)})));
 assert.equal(pair[0].hash,pair[1].hash,'Simulation diverged');
 if(i)pairs.push(pair);
 builds.reverse();
}
if(pairs.length)for(const version of [before,after]){
 const rows=pairs.flat().filter(r=>r.version===version),metrics={};
 for(const name of ['total','steady','late','movement','rays','median','p95','peak']){
  const times=rows.map(r=>r[name]).sort((a,b)=>a-b);
  metrics[name]=+(0.5*(times[times.length>>1]+times[(times.length-1)>>1])).toFixed(3);
 }
 console.log(version,'medians in ms',JSON.stringify(metrics));
}
