import test from 'node:test';
import assert from 'node:assert/strict';
import {emberLevel,emberChamber,emberHazardState,EMBER_STAGES,EMBER_WEAPONS} from '../src/felix-arcade-ember-levels.mjs';
import {tickEmberEnemy,tickEmberBoss,EMBER_BOSS_PATTERNS} from '../src/felix-arcade-ember-encounters.mjs';
import {createEmberVanguardGame} from '../src/felix-arcade-ember-vanguard.mjs';
const step=(g,n=1,i={})=>{while(n--)g.update(1/60,i)};
test('all eight authored zones preserve campaign and weapon count; side terrain/rosters, ascent and chamber formations differ',()=>{
 assert.equal(EMBER_STAGES.length,8);assert.equal(Object.keys(EMBER_WEAPONS).length,5);
 const terrain=new Set();
 for(const n of [1,5,6,7,8]){
  const l=emberLevel(n),old=emberLevel(n,1);
  assert.notDeepEqual(l.platforms,old.platforms);terrain.add(JSON.stringify(l.platforms.map(a=>[a.x,a.y,a.w])));
  assert.ok(l.enemies.some(e=>e.id==='ward_mount'));assert.ok(l.enemies.filter(e=>!['bat','imp','ghost','beholder'].includes(e.id)).every(e=>l.platforms.some(p=>p.y===e.y&&p.x<=e.x&&p.x+p.w>=e.x)));
  for(const gap of l.platforms.filter(a=>a.y===l.floor).slice(0,-1)){const end=gap.x+gap.w;assert.ok(l.platforms.some(a=>a.y<l.floor&&a.y>=l.floor-54&&a.x<end&&a.x+a.w>end+24),'side bridge '+n);}
  assert.ok(l.platforms.some(a=>a.y===l.floor&&a.x<l.len-384&&a.x+a.w===l.len),'boss arena safe ground');
 }assert.equal(terrain.size,5);
 const l=emberLevel(3),route=l.platforms.filter(p=>p.style==='bridge');assert.equal(route.length,19);assert.ok(new Set(route.map(p=>p.w)).size>6);
 for(let i=1;i<route.length;i++){assert.ok(route[i-1].y-route[i].y<=54);const gap=Math.max(0,Math.max(route[i].x,route[i-1].x)-Math.min(route[i].x+route[i].w,route[i-1].x+route[i-1].w));assert.ok(gap<=25);}
 for(const n of [2,4]){const chambers=Array.from({length:emberLevel(n).rooms},(_,i)=>emberChamber(n,i+1));assert.ok(chambers.every(c=>c.length>=3));assert.equal(new Set(chambers.map(JSON.stringify)).size,chambers.length);}
});
test('hazard telegraphs precede the damaging active interval and recover, with no invisible hazards',()=>{
 const h={kind:'vent',phase:0};assert.equal(emberHazardState(h,.2),'idle');assert.equal(emberHazardState(h,1.8),'warning');assert.equal(emberHazardState(h,2.3),'active');assert.equal(emberHazardState(h,3),'recover');
});
test('ordinary enemy attacks lock a visible aim, recover, and remain supported; native ward never marches',()=>{
 const level=emberLevel(1),p={x:125,y:192};let fired=[],hits=0;const ops={fire:(...a)=>fired.push(a),spark(){},sound(){},damage(){hits++}};
 const w={id:'wolf',uid:1,originX:105,originY:192,x:105,y:192,shot:0,clock:0};
 tickEmberEnemy(w,p,level,1,1/60,ops);assert.equal(w.intent,'windup');assert.equal(w.aim.x,125);p.x=440;
 for(let k=0;k<160;k++)tickEmberEnemy(w,p,level,1,1/60,ops);
 assert.ok(w.x>=8&&w.x<=217&&w.intent!=='active');
 const ward={id:'ward_mount',uid:3,originX:215,originY:154,x:215,y:154,shot:0,clock:0};p.x=220;p.y=154;
 tickEmberEnemy(ward,p,level,1,1/60,ops);assert.equal(ward.intent,'windup');const aim=ward.aim.x;p.x=300;
 for(let i=0;i<60;i++)tickEmberEnemy(ward,p,level,1,1/60,ops);assert.equal(ward.x,215);assert.ok(fired.some(a=>a[2].x===aim&&a.at(-1)==='ward'));assert.equal(ward.intent,'recover');
});
test('all eight boss attack grammars expose second phase, attack tell, recovery and the intended distinctive patterns',()=>{
 for(let stage=1;stage<=8;stage++){
  const level=emberLevel(stage),x=level.mode==='corridor'?192:level.mode==='climb'?265:level.len-60,y=level.mode==='corridor'?75:level.mode==='climb'?132:level.floor;
  const b={id:level.actor,pattern:level.pattern,originX:x,originY:y,x,y,clock:0,shot:0,h:42,w:42,hp:16,maxHp:40};
  const p={x:x-75,y:level.mode==='corridor'?190:y},seen=new Set(),states=new Set(),shots=[],hazards=[],summons=[];
  const ops={fire:(...a)=>shots.push(a),spark(){},sound(){},hazard:h=>hazards.push(h),damage(){},summon:b=>summons.push(b.id)};
  for(let k=0;k<1200;k++){tickEmberBoss(b,p,level,stage,1/60,ops);seen.add(b.attackType);states.add(b.intent);}
  assert.equal(b.combatPhase,2);assert.ok(states.has('windup')&&states.has('recover'));for(const a of EMBER_BOSS_PATTERNS[level.pattern])assert.ok(seen.has(a),stage+':'+a);assert.ok(shots.length>2);
  if(['roots','vent','crown'].includes(level.pattern))assert.ok(hazards.some(h=>h.warning>.4&&h.active>0));if(level.pattern==='charge')assert.ok(states.has('active'));if(level.pattern==='crown')assert.ok(summons.length);
 }
});
test('legacy active save keeps its exact prior platform geometry; new save migrates only on stage advancement',()=>{
 const g=createEmberVanguardGame();g.start();const s=g.exportSave();delete s.layoutVersion;delete s.warnings;delete s.player.coyote;delete s.player.jumpBuffer;
 // Old floor/bridge geometry at x=240, y=192 is not guaranteed in the new authored route.
 s.player.x=240;s.player.y=192;s.player.vx=0;s.player.vy=0;s.player.grounded=true;
 s.enemies=[];s.pods=[];s.hostiles=[];s.shots=[];assert.ok(g.importSave(s));assert.deepEqual(g.exportSave(),s);
 g.setPaused(false);step(g,1);assert.equal(g.inspect().layoutVersion,undefined);assert.equal(g.inspect().player.y,192);
 const old=g.exportSave();old.phase='clear';old.transition=.05;assert.ok(g.importSave(old));g.setPaused(false);step(g,5);assert.equal(g.inspect().stage,2);assert.equal(g.inspect().layoutVersion,2);assert.equal(g.inspect().enemies.length,emberChamber(2,1).length);
});
test('beam pierces one ordinary target and flare splash damages nearby distinct enemy, with no duplicate awards',()=>{
 const fixture=weapon=>{const g=createEmberVanguardGame();g.start();const s=g.exportSave();s.player.weapon=weapon;s.player.x=30;s.player.y=192;s.player.inv=20;s.pods=[];s.enemies=[60,72].map((x,i)=>({id:'ward_mount',uid:100+i,x,y:192,w:10,h:20,clock:0,originX:x,originY:192,hp:3,shot:100,dir:-1,flash:0}));assert.ok(g.importSave(s));g.setPaused(false);return g;};
 const beam=fixture('beam');step(beam,14,{fire:true});assert.equal(beam.inspect().kills,2);assert.equal(beam.getState().score,200);
 const flare=fixture('flare');step(flare,14,{fire:true});assert.equal(flare.inspect().kills,1);assert.ok(flare.inspect().enemies[0].hp<3);
});

test('real jump input buffers just before landing, supports coyote-time and preserves held-fire weapon roles',()=>{
 const g=createEmberVanguardGame();g.start();const a=g.exportSave();
 a.player.x=100;a.player.y=190;a.player.vy=100;a.player.grounded=false;a.player.coyote=0;a.player.jumpBuffer=0;a.enemies=[];a.pods=[];
 assert.ok(g.importSave(a));g.setPaused(false);step(g,2,{secondary:true});step(g,1,{});assert.ok(g.inspect().player.vy<0,'buffered jump triggers on landing');
 const b=g.exportSave();Object.assign(b.player,{x:229,y:192,grounded:false,vy:12,coyote:.07,jumpBuffer:0,jumpEdge:false});assert.ok(g.importSave(b));g.setPaused(false);step(g,1,{secondary:true});assert.ok(g.inspect().player.vy<0,'coyote jump after real ledge exit');
 const count=weapon=>{const t=createEmberVanguardGame();t.start();const d=t.exportSave();d.enemies=[];d.pods=[];d.player.weapon=weapon;assert.ok(t.importSave(d));t.setPaused(false);step(t,18,{fire:true});return t.inspect().shots;};
 assert.ok(count('rapid').length>count('pulse').length);assert.ok(count('scatter').some(s=>Math.abs(s.vy)>15));assert.ok(count('beam').every(s=>s.pierce===1));assert.ok(count('flare').every(s=>s.damage===3));
});
