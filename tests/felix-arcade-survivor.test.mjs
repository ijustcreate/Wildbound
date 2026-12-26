import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,survivorDirection,survivorMoveInput,SURVIVOR_ENEMIES,SURVIVOR_WAVE_SECONDS,SURVIVOR_WIDTH,SURVIVOR_HEIGHT} from '../src/felix-arcade-survivor.mjs';
const EPS=.05;
function choose(choices){
 const rank=c=>c.id==='w:wand'?90:c.id==='w:charms'?80:c.id==='w:arrows'?70:c.id==='w:spark'?65:c.id==='w:sword'?60:c.id==='p:swift'?50:c.id==='p:haste'?45:c.id==='p:might'?40:c.id==='p:heart'?35:c.id==='p:guard'?30:c.id==='w:frost'?29:c.id==='heal'?15:10;
 return choices.reduce((a,c,i)=>rank(c)>rank(choices[a])?i:a,0)
}
// Observation-only deterministic joystick pilot. It never mutates state,
// invokes private methods, cheats damage, teleports, or accelerates timers.
function pilot(s,t){
 let x=s.player.x,y=s.player.y,ax=0,ay=0;
 for(const e of s.enemies){let dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d<75&&d>.01){let v=(75-d)/75;ax+=dx/d*v*v;ay+=dy/d*v*v;}}
 for(const b of s.projectiles)if(b.hostile){let dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);if(d<31&&d>.01){ax+=dx/d*(31-d)/22;ay+=dy/d*(31-d)/22;}}
 const xx=560+240*Math.cos(t*.12),yy=352+180*Math.sin(t*.12),dd=Math.hypot(xx-x,yy-y)||1;ax+=(xx-x)/dd*.6;ay+=(yy-y)/dd*.6;
 let gem=null,gd=85;for(const g of s.gems){let d=Math.hypot(g.x-x,g.y-y);if(d<gd){gem=g;gd=d;}}if(gem){ax+=(gem.x-x)/(gd||1)*.45;ay+=(gem.y-y)/(gd||1)*.45;}
 if(x<100)ax+=(100-x)/40;if(x>1020)ax-=(x-1020)/40;if(y<100)ay+=(100-y)/40;if(y>604)ay-=(y-604)/40;
 const n=Math.hypot(ax,ay)||1;return {x:ax/n,y:ay/n};
}
test('pure host input maps all 8 directions and preserves analog magnitude/dead zone',()=>{
 const dirs=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
 dirs.forEach(([x,y],i)=>assert.equal(survivorDirection(x,y),i));assert.equal(survivorDirection(0,0,6),6);
 assert.deepEqual(survivorMoveInput({x:.03,y:.03}),{x:0,y:0});
 assert.deepEqual(survivorMoveInput({x:.5,y:0}),{x:.5,y:0});assert(Math.abs(Math.hypot(...Object.values(survivorMoveInput({x:1,y:1})))-1)<1e-9);
 assert.deepEqual(survivorMoveInput({x:Infinity,y:1}),{x:0,y:0});
});
test('title, start, deterministic movement, pause/resume, restart and dispose',()=>{
 const modeEvents=[];const g=createSurvivorGame({seed:11,highScore:123,onStateChange:s=>modeEvents.push(s.mode)});
 assert.equal(g.getState().mode,'title');assert.equal(g.update(2,{x:1}).time,0);
 assert(g.start());const initial=g.inspect();assert.equal(initial.state.score,0);assert.equal(initial.state.highScore,123);assert.equal(initial.state.mode,'playing');
 for(let i=0;i<30;i++)g.update(1/30,{x:0.5,y:0});
 const moved=g.inspect();assert(Math.abs(moved.player.x-initial.player.x-34.5)<EPS);assert.equal(moved.player.dir,6);
 assert(g.setPaused());const paused=g.inspect();for(let i=0;i<20;i++)g.update(1,{x:-1,y:0});
 assert.deepEqual(g.inspect().player,paused.player);assert.equal(g.getState().time,paused.state.time);assert.equal(g.getState().mode,'paused');
 assert(g.setPaused(false));assert.equal(g.getState().mode,'playing');assert(!g.setPaused(false));assert.equal(g.chooseUpgrade(0),false);
 g.update(1/30,{x:-1,y:0});assert(g.inspect().player.x<paused.player.x);
 assert(g.restart());assert.deepEqual(g.inspect().player,initial.player);assert.equal(g.inspect().state.highScore,123);assert.deepEqual(g.inspect().enemies,initial.enemies);
 assert(modeEvents.includes('title')&&modeEvents.includes('paused')&&modeEvents.includes('playing'));
 assert(g.dispose());assert(!g.start());assert(!g.draw());assert(g.inspect().disposed);assert.equal(g.inspect().counts.enemies,0);
});
test('run reset/motion sampling reproducible, no frame-delta explosions and independent sessions',()=>{
 const a=createSurvivorGame({seed:123}),b=createSurvivorGame({seed:123}),c=createSurvivorGame({seed:124});[a,b,c].forEach(g=>g.start());
 assert.deepEqual(a.inspect(),b.inspect());assert.notDeepEqual(a.inspect().enemies,c.inspect().enemies);
 a.update(999,{x:1,y:1});assert(a.getState().time<=.151);assert.equal(b.getState().time,0);
 a.restart();
 for(let i=0;i<300;i++){let inp={x:Math.cos(i/30),y:Math.sin(i/30)};a.update(1/30,inp);b.update(1/30,inp);}
 assert.deepEqual(a.inspect(),b.inspect());
});
test('level-up is a real XP result, offers three distinct choices, pauses time and blocks invalid actions',()=>{
 const g=createSurvivorGame();g.start();let s;
 for(let i=0;i<4000;i++){s=g.inspect();if(s.state.mode==='upgrade')break;g.update(1/30,pilot(s,s.state.time))}
 const a=g.inspect();assert.equal(a.state.mode,'upgrade');assert(a.state.kills>0);assert.equal(a.state.level,2);
 assert.equal(a.state.choices.length,3);assert.equal(new Set(a.state.choices.map(c=>c.id)).size,3);
 assert(!g.chooseUpgrade(-1));assert(!g.chooseUpgrade('bogus'));g.update(.1,{x:1,y:1});assert.equal(g.getState().time,a.state.time);
 assert(!g.setPaused(true));assert(g.chooseUpgrade(0));assert.equal(g.getState().mode,'playing');
 assert.equal(g.getState().choices.length,0);
});
test('normal 40-second waves: deterministic observation-only pilot encounters all 13 enemies and beats actual Beholder; caps and score hold',()=>{
 const callbacks=[];const g=createSurvivorGame({onHighScore:x=>callbacks.push(x)});g.start();
 const seen=new Set(),waves=new Set();let boss=false,hasHostile=false,upgradeCount=0;let maximum={enemies:0,gems:0,projectiles:0,effects:0,hazards:0};let lastSecond=-1,visibleLate=[],midPeak=0;
 for(let i=0;i<60*35*13;i++){
   const s=g.inspect();waves.add(s.state.wave);for(const e of s.enemies){seen.add(e.id);if(e.id==='beholder'&&e.hp>0)boss=true;}
   hasHostile ||= s.projectiles.some(b=>b.hostile);
   for(const k of Object.keys(maximum))maximum[k]=Math.max(maximum[k],s.counts[k]);
   if(Math.floor(s.state.time)!==lastSecond){lastSecond=Math.floor(s.state.time);const cx=Math.max(0,Math.min(1120-384,s.player.x-192)),cy=Math.max(0,Math.min(704-216,s.player.y-108));
     const visible=s.enemies.filter(e=>e.x>=cx&&e.x<=cx+384&&e.y>=cy&&e.y<=cy+216).length;
     if(s.state.wave>=10)visibleLate.push(visible);
     else if(s.state.wave>=3)midPeak=Math.max(midPeak,visible);
   }
   if(s.state.mode==='upgrade'){upgradeCount++;assert(g.chooseUpgrade(choose(s.state.choices)));continue;}
   if(s.state.mode==='lost'||s.state.mode==='won')break;
   g.update(1/30,pilot(s,s.state.time));
 }
 const win=g.getState();assert.equal(win.mode,'won');assert.equal(waves.size,13);assert.equal(seen.size,13);assert.deepEqual([...seen],SURVIVOR_ENEMIES.map(e=>e.id));
 assert(boss&&hasHostile&&upgradeCount>8);assert(win.time>=SURVIVOR_WAVE_SECONDS*12);assert(win.time<600);assert(win.hp>0);assert(win.kills>400);
 assert.equal(win.score,win.highScore);assert.equal(callbacks.length,1);assert(callbacks[0].won);assert.equal(callbacks[0].score,win.score);
 assert(maximum.enemies<=176&&maximum.gems<=180&&maximum.projectiles<=150&&maximum.effects<=108&&maximum.hazards<=25);
 // Preserve the visible horde feel even in a very efficient winning run.
 assert(midPeak>=24,'midgame should visibly swarm, not just trickle');
 assert(Math.max(...visibleLate)>=50,'late waves should visibly fill the arena');
 assert(visibleLate.reduce((a,b)=>a+b,0)/visibleLate.length>=25,'late average should remain a horde');
 g.update(1,{x:1});assert.equal(g.getState().time,win.time);assert(g.restart());assert.equal(g.getState().highScore,win.score);assert.equal(g.getState().mode,'playing');assert.equal(g.getState().wave,1);assert.equal(g.getState().score,0);
});
test('idle player can lose a real run, receives final score and starts fresh afterward',()=>{
 let record;const g=createSurvivorGame({onHighScore:s=>record=s});g.start();
 for(let i=0;i<30000;i++){
   const s=g.getState();if(s.mode==='upgrade')g.chooseUpgrade(0);else if(s.mode==='lost'||s.mode==='won')break;else g.update(1/30,{x:0,y:0});
 }
 const loss=g.getState();assert.equal(loss.mode,'lost');assert.equal(loss.hp,0);assert(loss.kills>0&&loss.score>0);assert.equal(loss.highScore,loss.score);assert.equal(record.won,false);
 g.restart();assert.equal(g.getState().hp,100);assert.equal(g.getState().time,0);assert.equal(g.getState().highScore,loss.highScore);
});
// Canvas drawing and lifecycle exercise with no DOM/global event loop; real
// atlas rendering was separately smoke-tested with a native Canvas backend.
test('optional canvas dimensions and title/game/pause/upgrade draw do not require global listeners',()=>{
 let draws=0;const funcs=new Set(['fillRect','strokeRect','beginPath','ellipse','stroke','arc','moveTo','lineTo','drawImage','save','restore']);
 const ctx=new Proxy({}, {get(o,k){if(funcs.has(k))return (...args)=>{draws++;};return o[k]},set(o,k,v){o[k]=v;return true}});
 const canvas={width:0,height:0,getContext(){return ctx}};
 const g=createSurvivorGame({canvas});assert.equal(canvas.width,SURVIVOR_WIDTH);assert.equal(canvas.height,SURVIVOR_HEIGHT);
 assert(g.draw());assert(draws>100);const d=draws;g.start();g.update(.1,{x:1,y:-1});assert(g.draw());assert(draws>d);g.setPaused();assert(g.draw());g.dispose();
 assert(!g.draw());
});
