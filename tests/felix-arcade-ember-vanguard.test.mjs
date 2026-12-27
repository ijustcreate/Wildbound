import test from 'node:test';import assert from 'node:assert/strict';
import {createEmberVanguardGame} from '../src/felix-arcade-ember-vanguard.mjs';
import {EMBER_STAGES,EMBER_WEAPONS,emberLevel} from '../src/felix-arcade-ember-levels.mjs';
import {ARCADE_GAMES} from '../src/felix-arcade-persistence.mjs';
const step=(g,n=1,i={})=>{while(n--)g.update(1/60,i)};
test('native title, directional aiming, held fire, jump, crouch, pause, eight stages and weapon variety',()=>{
 const g=createEmberVanguardGame();assert.equal(g.getState().mode,'title');assert.equal(ARCADE_GAMES.find(r=>r.gameId==='ember-vanguard').title,'Ember Vanguard');
 assert.equal(EMBER_STAGES.length,8);assert.equal(new Set(EMBER_STAGES.map(s=>s.theme)).size,8);assert.equal(new Set(EMBER_STAGES.map(s=>s.pattern)).size,8);assert.equal(Object.keys(EMBER_WEAPONS).length,5);
 g.start();step(g,20,{x:1,y:-1,fire:true});let p=g.inspect().player;assert.ok(p.x>40&&p.aimX>0&&p.aimY<0);assert.ok(g.inspect().shots.some(b=>b.vx>0&&b.vy<0));
 step(g,1,{secondary:true});assert.ok(g.inspect().player.vy<0);step(g,100,{y:1,fire:true});assert.ok(g.inspect().player.crouch);assert.ok(g.inspect().shots.some(b=>b.vy===0));
 g.setPaused(true);let time=g.getState().time;step(g,20,{x:1,fire:true});assert.equal(g.getState().time,time);g.setPaused(false);assert.equal(g.getState().mode,'playing');
});
test('save roundtrip preserves exact stage, generated enemies, state, random effects and trajectories; malformed save rejected',()=>{
 const a=createEmberVanguardGame({seed:22}),b=createEmberVanguardGame({seed:444});a.start();step(a,130,{x:1,fire:true});a.setPaused(true);const s=a.exportSave();assert.equal(b.importSave(s),true);assert.deepEqual(b.exportSave(),s);
 assert.equal(b.importSave({...s,stage:90}),false);assert.equal(b.importSave({...s,hostiles:Array(161).fill({x:1,y:1})}),false);assert.deepEqual(b.exportSave(),s);
 a.setPaused(false);b.setPaused(false);for(let k=0;k<150;k++){const i={x:k<30?1:0,fire:true,secondary:k===19};a.update(1/60,i);b.update(1/60,i);}assert.deepEqual(a.inspect(),b.inspect());
});
export function emberPilot(g,maxFrames=60*360){
 let jump=false,lastStage=0,stages=[],bosses=[],lastLog=0,stuck=0,previousX=0,previousY=0,lootTypes=new Set();
 for(let k=0;k<maxFrames&&g.getState().mode==='playing';k++){
 const d=g.inspect(),p=d.player,lev=emberLevel(d.stage);if(lastStage!==d.stage){stages.push(d.stage);lastStage=d.stage;lastLog=k;stuck=0;}
 if(d.boss&&!bosses.includes(d.stage))bosses.push(d.stage);
 lootTypes.add(p.weapon);let ix=0,iy=0,secondary=false;
 if(d.phase==='clear'){}
 else if(lev.mode==='corridor'){
  if(d.phase==='gate')iy=-1;
  else{
   const tar=d.enemies.slice().sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]||d.boss;
   if(tar)ix=Math.max(-1,Math.min(1,(tar.x-p.x)/8));
   // Sidestep only imminent projectiles in our lane; aim at seals otherwise.
   const threat=d.hostiles.find(b=>b.vy>0&&b.y>p.y-46&&b.y<p.y-8&&Math.abs(b.x+b.vx*(p.y-b.y)/b.vy-p.x)<9);
   if(threat&&p.inv===0)ix=p.x<180?-1:1;
  }
 }
 else if(lev.mode==='climb'&&!d.boss){
  ix=Math.max(-1,Math.min(1,(188-p.x)/9));
  if(p.grounded&&Math.abs(p.x-188)<15&&!jump)secondary=true;
  iy=-1;
 }
 else if(d.boss){
  const b=d.boss,desired=b.x-75;ix=Math.max(-1,Math.min(1,(desired-p.x)/7));
  const ydiff=b.y-b.h*.5-(p.y-15);
  if(Math.abs(ydiff)>26&&p.grounded&&!jump&&ydiff<0){secondary=true;}
  // Use horizontal fire when target center aligns, and front-up at airborne bosses.
  if(Math.abs(ydiff)>36&&ydiff<0)iy=-1;
  if(Math.abs(desired-p.x)<10){ix=.25; if(ydiff< -34){iy=-1;ix=1;}}
 }
 else{
  ix=1;
  // Use elevated gap bridges; jump from 27px before ground edge.
  const plat=lev.platforms.find(a=>p.grounded&&Math.abs(a.y-p.y)<.2&&p.x>=a.x-5&&p.x<=a.x+a.w+4);
  if(plat&&plat.y===lev.floor&&plat.x+plat.w-p.x<32&&plat.x+plat.w<lev.len-5&&!jump)secondary=true;
  const pod=d.pods.find(a=>a.x>p.x&&a.x-p.x<48&&a.y-p.y<0&&a.y-p.y> -47);
  if(pod&&p.grounded&&!jump&&pod.y<p.y-24){secondary=true;iy=-1;}
  const loot=d.loot.find(a=>Math.abs(a.x-p.x)<14&&a.y>p.y-30&&a.y<=p.y);
  if(loot)ix=Math.max(-.3,Math.min(.3,(loot.x-p.x)/6));
  const hazard=lev.hazards.find(a=>a.x>p.x&&a.x-p.x<27);if(hazard&&p.grounded&&!jump)secondary=true;
 }
 g.update(1/60,{x:ix,y:iy,fire:true,secondary});jump=secondary;
 if(k%600===0&&k>0){if(Math.abs(p.x-previousX)<4&&Math.abs(p.y-previousY)<4)stuck++;else stuck=0;previousX=p.x;previousY=p.y;}
 }
 return {state:g.getState(),stages,bosses,loot:[...lootTypes],snapshot:g.inspect()};
}
test('observation-only pilot clears every region and boss using regular gameplay inputs',()=>{const g=createEmberVanguardGame({seed:43});g.start();const r=emberPilot(g);console.log('Ember actual campaign',JSON.stringify({state:r.state,stages:r.stages,bosses:r.bosses,loot:r.loot,p:r.snapshot.player}));assert.equal(r.state.mode,'won');assert.deepEqual(r.stages,[1,2,3,4,5,6,7,8]);assert.deepEqual(r.bosses,[1,2,3,4,5,6,7,8]);assert.ok(r.state.score>24000&&r.state.kills>40);});
