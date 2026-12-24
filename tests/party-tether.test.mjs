import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {CAMERA_DEFAULTS as S} from '../src/multiplayer-camera.mjs';
import {setMultiplayerViewMode} from '../src/multiplayer-view-setting.mjs';
import {axisTetherLimits,partyTetherSpan,partyTetherLimits,tetherCoordinate,withPartyTether} from '../src/party-tether.mjs';

const store=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)}});
const actor=(id,x,y=0)=>({id,x,y,hp:100});
const party=(players,w=400,h=260)=>({players,multiplayerViewBounds:{w,h}});
const mode=v=>setMultiplayerViewMode(v);

test('party limits are independent axes at the configured readable zoom',()=>{
 const bounds=partyTetherSpan([actor(1,0)],{w:400,h:260},S);
 assert.equal(bounds.x,400/.65-128);assert.equal(bounds.y,260/.65-128);
 assert.deepEqual(axisTetherLimits([100,140],120,60),[80,160]);
 assert.deepEqual(axisTetherLimits([0],100,60),[-100,100]);
});

test('two, three and four players may approach but cannot spread beyond the party viewport',()=>{
 mode('together');
 for(let n=2;n<=4;n++){
  const group=Array.from({length:n},(_,i)=>actor(i,40*i,20*i));const p=group[n-1],g=party(group),b=partyTetherSpan(group,g.multiplayerViewBounds,S);
  const limits=partyTetherLimits(g,p,S);
  assert.equal(tetherCoordinate(limits,'x',999),b.x);assert.equal(tetherCoordinate(limits,'y',999),b.y);
  assert.equal(tetherCoordinate(limits,'x',10),10);
 }
});

test('normal modes and solo or dead peers never constrain movement',()=>{
 const a=actor(1,20),b=actor(2,10),g=party([a,b]);
 for(const m of ['dynamic','vertical','horizontal']){mode(m);assert.equal(partyTetherLimits(g,a,S),null);}
 mode('together');b.hp=0;assert.equal(partyTetherLimits(g,a,S),null);b.hp=100;g.players=[a];assert.equal(partyTetherLimits(g,a,S),null);
});

test('resizing while too far apart allows inward but not further outward movement',()=>{
 mode('together');const a=actor(1,1000),b=actor(2,0),g=party([a,b],200,200);
 const limits=partyTetherLimits(g,a,S);assert.equal(tetherCoordinate(limits,'x',2000),1000);assert.equal(tetherCoordinate(limits,'x',900),900);
});

test('real Game.moveActor clamps repeated walk/dash-sized movement, frees inward and unsplit modes',()=>{
 mode('together');const g=new Game(()=>.4),a=g.addPlayer('keyboard','ROWAN'),b=g.addPlayer('pad:0','THISTLE');g.start();g.openingBoard=false;g.mapMode='boundless';g.scenery=[];g.blocked=()=>false;g.multiplayerViewBounds={w:300,h:240};Object.assign(a,{x:500,y:500});Object.assign(b,{x:540,y:500});
 const cap=partyTetherSpan([a,b],g.multiplayerViewBounds,S);g.moveActor(a,-900,0);assert.ok(Math.abs((b.x-a.x)-cap.x)<.0001);assert.ok(g.moveActor(a,-10,0)<.0001);assert.ok(g.moveActor(a,20,0)>0);
 g.moveActor(a,0,-900);assert.ok(Math.abs((b.y-a.y)-cap.y)<.0001);assert.ok(g.moveActor(a,0,-50)<.0001);
 mode('dynamic');assert.ok(g.moveActor(a,-90,0)>50);
});

test('direct ordinary movement fallback clips extremes but preserves approved group relocation and scene changes',()=>{
 mode('together');const a=actor(1,0),b=actor(2,10),g=party([a,b]);const cap=partyTetherSpan([a,b],g.multiplayerViewBounds,S);
 withPartyTether(g,()=>{b.x=10000;});assert.equal(b.x,cap.x);
 withPartyTether(g,()=>{a.x=1000;b.x=1010;});assert.deepEqual([a.x,b.x],[1000,1010]);
 withPartyTether(g,()=>{b.room='elsewhere';b.x=70000;});assert.equal(b.x,70000);
});
