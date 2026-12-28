import test from 'node:test';import assert from 'node:assert/strict';
import {createSkySquadronGame} from '../src/felix-arcade-sky-squadron.mjs';
import {addSkyDeathFx,addSkyHitFx,tickSkyCombatFx} from '../src/felix-arcade-sky-combat-fx.mjs';
import {skySurfaceAt,skySurfaceLayout} from '../src/felix-arcade-sky-art.mjs';
const step=(g,n=1,i={})=>{while(n--)g.update(1/60,i)};
function fixture(theme,type='wing',hp=2,uid=2){const cues=[],g=createSkySquadronGame({seed:45,visualTheme:theme,onSound:id=>cues.push(id)});g.start();const d=g.exportSave();d.player.inv=5;d.enemies=[{uid,type,x:192,y:type==='boss'?50:85,base:192,age:0,dir:0,hp,maxHp:type==='boss'?54:2,shot:20,phase:0,flash:0}];d.shots=[{x:192,y:type==='boss'?50:85,vx:0,vy:0,t:1}];assert.ok(g.importSave(d));g.setPaused(false);step(g);return {g,cues};}
test('actual shot collision shows small nonlethal effect; fatal removes target/awards score exactly once; falling visuals never become targets',()=>{
 for(const theme of ['planes','dragons']){
  const hit=fixture(theme),d=hit.g.inspect();assert.equal(d.enemies[0].hp,1);assert.equal(hit.g.getState().kills,0);assert.equal(hit.g.inspectCombatFx()[0].kind,'hit');assert.ok(hit.cues.includes('sky-hit'));
  const {g,cues}=fixture(theme,'wing',1);assert.equal(g.inspect().enemies.length,0);assert.equal(g.getState().kills,1);const score=g.getState().score;assert.ok(score>0);assert.equal(g.inspectCombatFx()[0].kind,'fall');assert.equal(g.inspectCombatFx()[0].theme,theme);assert.ok(cues.includes('sky-explosion'));
  step(g,45);assert.equal(g.getState().kills,1);assert.equal(g.getState().score,score);assert.ok(g.inspectCombatFx()[0]);step(g,65);assert.equal(g.inspectCombatFx().length,0);
 }
 const a=fixture('planes','boss',1),b=fixture('dragons','boss',1);assert.equal(a.g.getState().phase,'clear');assert.equal(b.g.getState().phase,'clear');assert.ok(a.g.inspectCombatFx()[0].fallTime>1);
});
test('surface classification matches authored island and boat layout, bounded death visual and moving terrain impact',()=>{
 let seen=new Set();for(let stage=1;stage<=5;stage++)for(let scroll=0;scroll<300;scroll+=60){
  for(const p of skySurfaceLayout(stage,scroll)){const kind=skySurfaceAt(stage,scroll,p.x,p.y);if(['fort','hangar','turret','army','crate','shield-base'].includes(p.type))assert.equal(kind,'land');else assert.equal(kind,'water');}
  for(let x=95;x<285;x+=15)for(let y=30;y<170;y+=15){let list=[];addSkyDeathFx(list,{type:'wing',uid:2,x,y,dir:1},'planes');let sc=scroll;for(let i=0;i<48;i++){sc+=26/60;list=tickSkyCombatFx(list,1/60,stage,sc,26);}if(list[0]?.surface)seen.add(list[0].surface);}
 }assert.deepEqual([...seen].sort(),['land','water']);
 let list=[];for(let i=0;i<110;i++)addSkyHitFx(list,{uid:i,type:'boss'},192,85,'planes');assert.ok(list.length<=32);
});
test('a bomb missing all targets on water makes only splash cue and blue particles; island, boat hits retain normal impact',()=>{
 for(const theme of ['planes','dragons']){
  const cues=[],g=createSkySquadronGame({seed:45,visualTheme:theme,onSound:id=>cues.push(id)});g.start();step(g,2);const base=g.exportSave();
  let point;for(let y=40;y<150&&!point;y+=10)for(let x=95;x<285&&!point;x+=10)if(skySurfaceAt(1,base.scroll+26/60,x,y-50/60)==='water'&&base.targets.every(t=>Math.hypot(t.x-x,t.y-y)>60))point={x,y};
  assert.ok(point);let s=structuredClone(base);s.bombs=[{...point,vx:0,elapsed:.52,forward:76}];assert.ok(g.importSave(s));g.setPaused(false);step(g);assert.equal(g.inspectCombatFx()[0].kind,'waterBomb');assert.ok(g.inspect().effects.every(f=>f.water));assert.ok(cues.includes('sky-water-splash'));assert.ok(!cues.includes('sky-bomb-impact'));
  const boat=base.targets.find(t=>['patrol','gunboat'].includes(t.type)&&t.y>30&&t.y<170);assert.ok(boat);s=structuredClone(base);s.bombs=[{x:boat.x,y:boat.y+1,vx:0,elapsed:.52,forward:76}];cues.length=0;assert.ok(g.importSave(s));g.setPaused(false);step(g);assert.ok(cues.includes('sky-bomb-impact'));assert.ok(!cues.includes('sky-water-splash'));assert.ok(g.inspect().effects.every(f=>!f.water));assert.ok(!g.inspectCombatFx().some(f=>f.kind==='waterBomb'));
 }
});
