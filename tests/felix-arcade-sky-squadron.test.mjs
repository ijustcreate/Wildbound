import test from 'node:test';import assert from 'node:assert/strict';
import {createSkySquadronGame,SKY_REGIONS,SKY_SORTIES} from '../src/felix-arcade-sky-squadron.mjs';
import {skySurfaceLayout} from '../src/felix-arcade-sky-art.mjs';
import {skyAircraftRecipe} from '../src/felix-arcade-sky-aircraft-pixels.mjs';
import {ARCADE_GAMES} from '../src/felix-arcade-persistence.mjs';
const step=(g,n=1,i={})=>{while(n--)g.update(1/60,i)};
export function skyPilot(g,maxFrames=60*450){let targetX=192,stages=new Set(),power=1,bombRequests=0,events=[];for(let i=0;i<maxFrames&&['playing','map'].includes(g.getState().mode);i++){if(g.getState().mode==='map'){g.confirmMap();continue;}const d=g.inspect(),p=d.player,targets=d.enemies.filter(e=>e.age>0&&e.y<p.y-8),boss=targets.find(e=>e.type==='boss'),target=boss||targets.sort((a,b)=>Math.abs(a.x-p.x)+a.y*.15-(Math.abs(b.x-p.x)+b.y*.15))[0];const base=d.stage===4&&d.shieldBasesRemaining>0&&d.targets.filter(t=>t.type==='shieldbase').sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];const supply=base&&p.bombStock===0&&d.pickups.find(t=>t.type==='bombs');const carrier=base&&p.bombStock===0&&d.enemies.find(e=>e.bombCarrier);let desired=base&&p.bombStock>0?base.x:supply?supply.x:carrier?carrier.x:target?.x||192;const desiredY=base&&p.bombStock>0?base.y+17:supply?Math.min(199,supply.y+8):195;const pickup=d.pickups.filter(a=>a.y>135).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];if(pickup&&!boss&&!base)desired=pickup.x;let best=Infinity;for(let x=95;x<=287;x+=4){let cost=Math.abs(x-desired)*.55+Math.abs(x-targetX)*.18+Math.abs(x-p.x)*.10;for(const b of d.hostiles){if(b.vy<=0||b.y>p.y+10||b.y<p.y-80)continue;const eta=(p.y-b.y)/b.vy,px=b.x+b.vx*eta;if(eta<0||eta>1.7)continue;let forecast=p.x+Math.sign(x-p.x)*Math.min(Math.abs(x-p.x),Math.max(0,eta)*94),delta=Math.abs(px-forecast);if(delta<15)cost+=(15-delta)*15/(.3+eta);}for(const e of d.enemies)if(e.y>p.y-40&&e.y<p.y+10&&Math.abs(e.x-x)<18)cost+=(18-Math.abs(e.x-x))*20;if(cost<best){best=cost;targetX=x;}}const danger=d.hostiles.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<11),secondary=base?!!(p.bombStock>0&&p.bombCooldown===0&&Math.abs(p.x-base.x)<12&&Math.abs(p.y-desiredY)<12):danger&&p.rollStock>0&&p.rollCd===0;if(secondary)bombRequests++;g.update(1/60,{x:Math.max(-1,Math.min(1,(targetX-p.x)/5)),y:Math.max(-1,Math.min(1,(desiredY-p.y)/5)),fire:true,secondary});const s=g.getState();stages.add(s.stage);power=Math.max(power,s.power);if(s.phase==='boss')events.push(s.stage);}
 return {state:g.getState(),stages:[...stages],power,bombRequests,bosses:[...new Set(events)]};}
test('new title, five distinct routes, both-axis movement, held fire, bomb independent from roll, hold/debounce, and pause',()=>{const sounds=[],g=createSkySquadronGame({onSound:id=>sounds.push(id)});assert.equal(g.getState().mode,'title');assert.equal(ARCADE_GAMES.find(x=>x.gameId==='sky-squadron').title,'Dragon Riders');assert.equal(new Set(SKY_REGIONS.map(x=>x.theme)).size,SKY_SORTIES);g.start();step(g,60,{x:-1,y:-1,fire:true});let d=g.inspect();assert.ok(d.player.x<160&&d.player.y<145);assert.ok(d.shots.length);const stock=d.player.rollStock;step(g,3,{});step(g,4,{x:1,secondary:true});assert.ok(g.inspect().bombs.length===1);step(g,3,{});step(g,4,{x:1});assert.equal(g.inspect().player.rollStock,stock-1);assert.ok(g.inspect().player.rollDir===1);step(g,40,{x:1,secondary:true});assert.equal(g.inspect().player.rollStock,stock-1);assert.ok(sounds.includes('sky-fire')&&sounds.includes('sky-roll')&&sounds.includes('sky-bomb'));g.setPaused(true);let time=g.getState().time;step(g,60,{x:-1});assert.equal(g.getState().time,time);g.setPaused(false);assert.equal(g.getState().mode,'playing');});
test('actual idle pilot loses three lives; score only comes from real mutual contact destruction; restart clean',()=>{const sounds=[],g=createSkySquadronGame({seed:43,onSound:id=>sounds.push(id)});g.start();step(g,60*60);assert.equal(g.getState().mode,'lost');assert(!sounds.includes('sky-fire'));assert.equal(g.getState().kills,sounds.filter(id=>id==='sky-explosion').length);assert(g.getState().kills>0&&g.getState().score>0&&g.getState().score<1000);g.restart();assert.equal(g.getState().lives,3);assert.equal(g.getState().stage,1);assert.equal(g.getState().score,0);});
test('real observation pilot completes every authored sortie/boss and earns power and score without save edits',()=>{const g=createSkySquadronGame({seed:43});g.start();const r=skyPilot(g);assert.equal(r.state.mode,'won',JSON.stringify(r));assert.deepEqual(r.stages,[1,2,3,4,5]);assert.deepEqual(r.bosses,[1,2,3,4,5]);assert.equal(r.power,3);assert.ok(r.state.score>40000&&r.state.kills>90);console.log('Dragon Riders actual victory',JSON.stringify(r));});
test('save roundtrip preserves authored wave, exact seeded state, projectile positions, and rejects corruption',()=>{const a=createSkySquadronGame({seed:45}),b=createSkySquadronGame({seed:999});a.start();step(a,420,{x:.3,y:-.1,fire:true});a.setPaused(true);const snapshot=a.exportSave();assert.ok(b.validateSave(snapshot));assert.ok(b.importSave(snapshot));assert.deepEqual(a.exportSave(),b.exportSave());const bad=structuredClone(snapshot);bad.enemies=Array(33).fill({});assert.equal(b.importSave(bad),false);assert.deepEqual(b.exportSave(),snapshot);a.setPaused(false);b.setPaused(false);for(let k=0;k<150;k++){const input={x:Math.sin(k/30),y:Math.cos(k/20),fire:true,secondary:k===5};a.update(1/60,input);b.update(1/60,input);}assert.deepEqual(a.inspect(),b.inspect());});

test('two distinct left taps trigger a left roll, one long hold/opposite tap/slow taps do not',()=>{
 const g=createSkySquadronGame();g.start();const stock=g.inspect().player.rollStock;
 step(g,3,{x:-1});step(g,40,{x:-1});assert.equal(g.inspect().player.rollStock,stock);assert.ok(g.inspect().player.bank<-.65);
 step(g,14,{});step(g,2,{x:1});step(g,3,{});step(g,4,{x:-1});assert.equal(g.inspect().player.rollStock,stock);
 step(g,3,{});step(g,3,{x:-1});assert.equal(g.inspect().player.rollStock,stock-1);assert.equal(g.inspect().player.rollDir,-1);assert.ok(g.inspect().player.roll>0);
});
test('surface target IDs stay attached to scrolling world coordinates',()=>{
 for(let stage=1;stage<=SKY_SORTIES;stage++)for(let scroll=0;scroll<420;scroll+=11){const a=skySurfaceLayout(stage,scroll),b=skySurfaceLayout(stage,scroll+1);
  assert.ok(a.some(t=>t.type==='patrol'||t.type==='gunboat'));assert.ok(a.some(t=>['fort','hangar','turret'].includes(t.type)));
  for(const t of a){const u=b.find(q=>q.id===t.id);if(u){assert.equal(u.x,t.x);assert.ok(Math.abs(u.y-t.y-1)<1e-7);}}}
});
test('bomb visibly descends, lands against island structure; regular shots leave building intact and sink boat',()=>{
 const g=createSkySquadronGame({seed:45});g.start();step(g,2);let d=g.exportSave();
 const building=d.targets.find(t=>['fort','turret','hangar'].includes(t.type)&&t.y>32&&t.y<155);
 assert.ok(building);d.player.x=building.x;d.player.y=building.y+30;d.player.inv=2;d.shots=[{x:building.x,y:building.y+4,vx:0,vy:-230,t:1}];assert.ok(g.importSave(d));g.setPaused(false);step(g,3);assert.equal(g.inspect().targets.find(t=>t.id===building.id).hp,building.hp);
 d=g.exportSave();const b=d.targets.find(t=>t.id===building.id);d.player.x=b.x;d.player.y=b.y+34.3;d.player.vx=d.player.vy=0;d.player.inv=2;assert.ok(g.importSave(d));g.setPaused(false);
 step(g,3,{secondary:true});const flight=g.inspect().bombs[0];assert.ok(flight&&flight.elapsed>0&&flight.elapsed<.1);step(g,37);
 assert.equal(g.inspect().targets.some(t=>t.id===building.id),false);assert.equal(g.getState().groundKills,1);
 d=g.exportSave();const boat=d.targets.find(t=>['patrol','gunboat'].includes(t.type)&&t.y>28&&t.y<176);assert.ok(boat);d.player.x=boat.x;d.player.y=boat.y+18;d.player.inv=3;d.shots=Array.from({length:boat.hp},()=>({x:boat.x,y:boat.y+4,vx:0,vy:-230,t:1}));assert.ok(g.importSave(d));g.setPaused(false);step(g,4);assert.ok(!g.inspect().targets.some(t=>t.id===boat.id));assert.ok(g.getState().groundKills>=2);
 });
test('legacy v1 saves migrate without losing stage/score/lives; v2 target data roundtrips and rejects malformed array',()=>{
 const a=createSkySquadronGame();a.start();step(a,60,{fire:true});const legacy=a.exportSave();legacy.v=1;for(const k of ['targets','groundSeen','groundKills','bombs'])delete legacy[k];for(const k of ['bank','tapDir','tapAge','tapLatch','bombCooldown'])delete legacy.player[k];
 const b=createSkySquadronGame();assert.ok(b.importSave(legacy));const s=b.exportSave();assert.equal(s.v,2);assert.equal(s.score,legacy.score);assert.equal(s.stage,legacy.stage);assert.equal(s.lives,legacy.lives);
 b.setPaused(false);step(b,20,{secondary:true});b.setPaused(true);const snapshot=b.exportSave();assert.ok(snapshot.targets.length>0||snapshot.groundSeen.length>0);assert.ok(snapshot.bombs.length>0);assert.ok(a.importSave(snapshot));assert.deepEqual(a.exportSave(),snapshot);const bad=structuredClone(snapshot);bad.bombs=[{x:NaN,y:0,elapsed:20,vx:0}];assert.equal(a.importSave(bad),false);
});
test('native indexed aircraft are distinct silhouettes, bank frames are not identical, edge-on roll is narrower',()=>{
 const types=['player','scout','wing','interceptor','bomber','ace','boss'];const masks=types.map(t=>skyAircraftRecipe(t).sprite.pixels.map(Boolean).join(''));
 assert.equal(new Set(masks).size,types.length);
 const p=skyAircraftRecipe('player',0,false,1,0,1).sprite,bank=skyAircraftRecipe('player',1,false,1,0,1).sprite,roll=skyAircraftRecipe('player',0,true,-1,.25,1).sprite;
 assert.notDeepEqual(p.pixels,bank.pixels);assert.notDeepEqual(p.pixels,roll.pixels);
 const width=s=>{let xs=s.pixels.flatMap((v,i)=>v?[i%s.width]:[]);return Math.max(...xs)-Math.min(...xs);};assert.ok(width(roll)<width(p)*.55);
});

test('a short secondary input survives sub-frame accumulation and never repeats on hold',()=>{
 const g=createSkySquadronGame();g.start();g.update(.003,{secondary:true});assert.equal(g.inspect().bombs.length,0);
 g.update(.02,{secondary:false});assert.equal(g.inspect().bombs.length,1);
 g.update(1/60,{secondary:true});step(g,90,{secondary:true});assert.equal(g.inspect().bombs.length,0);
 g.update(1/60,{});g.update(1/60,{secondary:true});assert.equal(g.inspect().bombs.length,1);
});

test('island structure visibly telegraphs and fires a distinct surface shot',()=>{
 const g=createSkySquadronGame();g.start();step(g,2);const d=g.exportSave(),site=d.targets.find(t=>['fort','turret','hangar'].includes(t.type)&&t.y>30&&t.y<140);assert.ok(site);
 site.shot=.20;d.player.inv=5;assert.ok(g.importSave(d));g.setPaused(false);step(g,3);
 assert.ok(g.inspect().targets.find(t=>t.id===site.id).warning>0);
 step(g,15);assert.ok(g.inspect().hostiles.some(b=>b.surface===true));
});

test('both full campaigns from actual atlas start, carrier, shield siege, final dual-phase boss and equal theme simulation',()=>{const results=[];for(const visualTheme of ['planes','dragons']){const g=createSkySquadronGame({seed:43,visualTheme,campaignMap:true});g.start();assert.equal(g.getState().mode,'map');const r=skyPilot(g);assert.equal(r.state.mode,'won',JSON.stringify(r));assert.deepEqual(r.stages,[1,2,3,4,5]);assert.deepEqual(r.bosses,[1,2,3,4,5]);const {visualTheme:_,title:__,...same}=r.state;results.push(same);}assert.deepEqual(results[0],results[1]);console.log('Map-enabled full campaigns',JSON.stringify(results[0]));});
