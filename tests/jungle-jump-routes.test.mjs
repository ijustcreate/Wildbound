import test from 'node:test';
import assert from 'node:assert/strict';
import {LobbyTelevision} from '../src/lobby-tv.mjs';
import {TV_SCENES,TV_CAVERN_SCENES} from '../src/lobby-tv-levels.mjs';

const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const rooms=[...TV_SCENES,...TV_CAVERN_SCENES];
function setup(room){
  const tv=new LobbyTelevision(42);
  tv.level=TV_CAVERN_SCENES.includes(room)?2:1;
  tv.scene=()=>room;tv.spawnEnemies=()=>{};tv.join('one');
  return [tv,tv.players.get('one')];
}
test('all normal and powered runners can punch each reward and all pickups clear walls',()=>{
  for(const room of rooms)for(const h of [16,20]){
    const [tv,p]=setup(room);
    const blocks=tv.blocks(0,447);
    const box=blocks.find(b=>b.kind==='question');
    tv.camera=Math.max(0,box.x-90);
    Object.assign(p,{x:box.x+1,y:120-h,h,w:h===20?14:12,powered:h===20});
    for(let i=0;i<45;i++)tv.step(1/60,{one:{jump:true}});
    assert.ok(tv.pickups().some(item=>item.kind===room.powerup),room.name);
    for(const item of tv.pickups()){
      assert.ok(!blocks.some(b=>overlaps(item,b)),room.name+' '+item.key);
    }
    for(const b of blocks.filter(b=>b.kind==='brick'||b.kind==='question')){
      assert.ok(b.y+b.h<=96,room.name);
    }
  }
});

test('each pit trail can be collected on one held jump from the approach',()=>{
  const failures=[];
  for(const room of rooms)for(const c of room.gaps){
    if(room.gaps.includes(c-1))continue;
    let end=c+1;while(room.gaps.includes(end))end++;
    const [tv,p]=setup(room);
    const width=(end-c)*16,run=width>32;
    const x=c*16-(run?42:29)+width/2;
    tv.camera=x-80;Object.assign(p,{x:x-6,y:104});
    const route=tv.pickups().filter(item=>item.x+item.w>=c*16&&item.x<=end*16);
    for(let i=0;i<50;i++)tv.step(1/60,{one:{right:true,run,jump:true}});
    const missed=route.filter(item=>!tv.collected.has(item.key));
    if(!p.grounded||p.x<end*16||missed.length||route.length!==3)
      failures.push([room.name,c,p.x,p.y,missed.map(item=>item.key)]);
  }
  assert.deepEqual(failures,[]);
});

test('all bonus coin counts clear masonry, shelves and exit pipe',()=>{
  for(const coinCount of [18,24,30]){
    const [tv]=setup(TV_SCENES[0]);tv.enterPipe({key:'test',coinCount});
    const blocks=tv.blocks(0,256);assert.equal(tv.pickups().length,coinCount);
    for(const coin of tv.pickups())assert.ok(!blocks.some(b=>overlaps(coin,b)));
  }
});

test('resting shells can be kicked, stomped to stop and recover after warning',()=>{
  const [tv,p]=setup(TV_SCENES[0]);
  const e={kind:'turtle',alive:true,x:75,y:108,w:13,h:12,vx:-21,vy:0};
  tv.enemies.set('e',e);Object.assign(p,{x:75,y:91,vy:100,grounded:false});
  tv.step(.02);assert.equal(e.kind,'shell');assert.equal(e.vx,0);
  Object.assign(p,{x:40,y:104,vy:0});
  for(let i=0;i<12;i++)tv.step(.02);
  p.x=e.x-11;tv.step(.016);assert.equal(e.vx,148);
  for(let i=0;i<13;i++)tv.step(.016);
  Object.assign(p,{x:e.x+2,y:94,vy:100,grounded:false});tv.step(.02);
  assert.equal(e.vx,0);assert.ok(p.vy<0);
  Object.assign(p,{x:40,y:104,vy:0});
  for(let i=0;i<90;i++)tv.step(.05);
  assert.ok(e.wake>0&&e.wake<1);
  for(let i=0;i<12;i++)tv.step(.05);
  assert.equal(e.kind,'turtle');assert.equal(e.y+e.h,120);
});

test('a returning shell can hit its kicker after bouncing',()=>{
  const [tv,p]=setup(TV_SCENES[0]);p.invulnerable=0;
  const e={kind:'shell',alive:true,x:8,y:111,w:14,h:9,vx:-148,vy:0,kickedBy:'one',safeTimer:.18};
  tv.enemies.set('e',e);p.x=20;
  for(let i=0;i<10;i++)tv.step(.016);
  assert.ok(e.vx>0);assert.ok(!p.alive);
});

test('run carries a resting shell, release throws, and Down releases it safely',()=>{
  for(const down of [false,true]){
    const [tv,p]=setup(TV_SCENES[0]);
    const e={kind:'shell',alive:true,x:45,y:111,w:14,h:9,vx:0,vy:0,wake:5};
    tv.enemies.set('shell',e);
    for(let i=0;i<8;i++)tv.step(1/60,{one:{run:true,right:true}});
    assert.equal(e.carrier,'one');assert.equal(e.x,p.x+p.w);
    tv.step(1/60,{one:{down}});assert.equal(e.carrier,null);
    assert.equal(e.vx,down?0:148);assert.ok(p.alive);
  }
});

test('turtles patrol to the lip, sliding shells cross it and fall',()=>{
  const [tv]=setup(TV_SCENES[0]);
  const e={kind:'turtle',alive:true,x:195,y:108,w:13,h:12,vx:21,vy:0,grounded:true};
  tv.enemies.set('turtle',e);tv.step(.02);assert.ok(e.vx<0);
  tv.tuck(e,'one');e.vx=148;
  for(let i=0;i<20;i++)tv.step(.016);
  assert.ok(e.y>120);
});

test('enemy starting positions leave collectible lines and reward blocks clear',()=>{
  for(const room of rooms)for(const c of room.enemies){
    assert.notEqual(c,room.mushroom,room.name);
    assert.ok(!room.gaps.includes(c),room.name);
    for(const [x,y] of room.coins){
      assert.ok(y<103||Math.floor(x/16)!==c,room.name);
    }
  }
});
