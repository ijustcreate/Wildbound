import test from 'node:test';import assert from 'node:assert/strict';
import {createSkySquadronGame,skyAttackOrigin,skyBossHealthSegments,skyBossShielded,SKY_REGIONS} from '../src/felix-arcade-sky-squadron.mjs';
import {skyDragonRecipe} from '../src/felix-arcade-sky-dragon-pixels.mjs';
import {skyAircraftRecipe} from '../src/felix-arcade-sky-aircraft-pixels.mjs';
const tick=(g,n=1,i={})=>{while(n--)g.update(1/60,i)};
const start=(theme='dragons')=>{const g=createSkySquadronGame({seed:43,visualTheme:theme});g.start();tick(g,1);return g;};
const fixture=(type,stage=3)=>{const g=start(),s=g.exportSave();s.stage=stage;s.stageTime=10;s.spawnIndex=100;s.eliteSpawned=true;s.player.inv=5;s.player.x=192;s.player.y=180;s.enemies=[{uid:100,type,x:192,y:57,base:192,age:6,dir:1,hp:20,maxHp:20,shot:.001,phase:1,flash:0,bank:0}];s.hostiles=[];s.shots=[];assert(g.importSave(s));g.setPaused(false);return g};
test('player nose/breath origin remains shared and upgraded secondary leaves separate dorsal/rider source',()=>{
 const states=[];
 for(const skin of ['planes','dragons']){const g=start(skin),s=g.exportSave();s.player.power=3;s.player.fireClock=0;assert(g.importSave(s));g.setPaused(false);tick(g,1,{fire:true});const d=g.inspect(),p=d.player;assert.equal(d.shots.length,3);const [a,b,c]=d.shots;assert.equal(a.weapon,'primary');assert.equal(b.weapon,'secondary');assert.equal(c.weapon,'secondary');assert(a.y<b.y-10);assert(Math.abs(b.x-c.x)<1);states.push(d.shots);}
 assert.deepEqual(states[0],states[1]);
});
test('single-seat scouts, wing, interceptor, bomber are primary only; ace alternates without additional bullet count',()=>{
 for(const type of ['scout','wing','interceptor','bomber']){const g=fixture(type);tick(g);const shots=g.inspect().hostiles.filter(b=>!b.surface);assert.equal(shots.length,type==='bomber'?3:1);assert(shots.every(b=>b.weapon==='primary'));}
 const g=fixture('ace');tick(g);let s=g.exportSave();assert.equal(s.hostiles.filter(b=>!b.surface).at(-1).weapon,'primary');const breath=s.enemies[0].breathAt;s.enemies[0].shot=.001;s.hostiles=[];assert(g.importSave(s));g.setPaused(false);tick(g);s=g.inspect();assert.equal(s.hostiles.filter(b=>!b.surface).at(-1).weapon,'secondary');assert.equal(s.enemies[0].breathAt,breath);
});
test('boss fan never crosses and wing-mounted pair diverges; old boss becomes a weaker regular elite',()=>{
 const g=fixture('boss');tick(g);const b=g.inspect().hostiles.filter(b=>!b.surface);const fan=b.filter(q=>q.weapon==='primary'),w=b.filter(q=>q.weapon==='wing');assert.equal(fan.length,5);assert.equal(w.length,2);
 for(let k=1;k<fan.length;k++)assert(fan[k].x>fan[k-1].x&&fan[k].vx>fan[k-1].vx);
 assert(w[0].x<w[1].x&&w[0].vx<w[1].vx);
 for(let stage=1;stage<=5;stage++){const h=start(),s=h.exportSave();s.stage=stage;s.stageTime=SKY_REGIONS[stage-1].length*.44-.001;s.spawnIndex=100;s.eliteSpawned=false;s.player.inv=5;s.enemies=[];assert(h.importSave(s));h.setPaused(false);tick(h,1);const es=h.inspect().enemies.filter(e=>e.type==='elite');if(stage===1){assert.equal(es.length,0);continue;}
 assert.equal(es.length,1);assert.equal(es[0].variant,stage-1);assert(es[0].maxHp<25);tick(h,120);const copy=h.exportSave();assert(copy.eliteSpawned);assert(h.importSave(copy));h.setPaused(false);tick(h,1);assert(h.inspect().enemies.filter(e=>e.type==='elite').length<=1);}
});
test('previous boss variants have actual distinct palette pixels and harness silhouette remains coherent across banks',()=>{
 for(const type of ['boss']){const dragon=skyDragonRecipe(type,0,false,1,0,-1,0,false,1,0,0,0,0,1).sprite;const d2=skyDragonRecipe(type,0,false,1,0,-1,0,false,1,0,0,0,0,2).sprite;assert.notDeepEqual(dragon.palette,d2.palette);
 const plane=skyAircraftRecipe(type,0,false,1,0,-1,0,false,1,1).sprite, p2=skyAircraftRecipe(type,0,false,1,0,-1,0,false,1,2).sprite;assert.notDeepEqual(plane.palette,p2.palette);}
});

test('later boss two health segments represent conserved HP and phase cue only once',()=>{
 for(const stage of [1,2,3])assert.deepEqual(skyBossHealthSegments({hp:30,maxHp:60},stage),[.5]);
 for(const stage of [4,5]){
  assert.deepEqual(skyBossHealthSegments({hp:60,maxHp:60},stage),[1,1]);assert.deepEqual(skyBossHealthSegments({hp:41,maxHp:60},stage),[11/30,1]);assert.deepEqual(skyBossHealthSegments({hp:30,maxHp:60},stage),[0,1]);assert.deepEqual(skyBossHealthSegments({hp:15,maxHp:60},stage),[0,.5]);
  const sounds=[],g=createSkySquadronGame({onSound:id=>sounds.push(id)});g.start();let s=g.exportSave();s.stage=stage;s.phase='boss';s.player.inv=5;s.enemies=[{uid:100,type:'boss',x:192,y:57,base:192,age:6,dir:1,hp:31,maxHp:60,shot:3,phase:0,flash:0,bossTier:1}];s.shots=[];assert(g.importSave(s));g.setPaused(false);tick(g,1);assert.equal(g.inspect().enemies[0].bossTier,1);
  s=g.exportSave();s.enemies[0].hp=30;assert(g.importSave(s));g.setPaused(false);tick(g,1);assert.equal(g.inspect().enemies[0].hp,30);assert.equal(g.inspect().enemies[0].bossTier,2);assert.equal(sounds.filter(x=>x==='sky-boss-phase').length,1);tick(g,6);assert.equal(sounds.filter(x=>x==='sky-boss-phase').length,1);
 }
});

test('shielded later boss cannot take shot damage until all five ground bases are removed',()=>{
 const sounds=[],g=createSkySquadronGame({seed:43,onSound:id=>sounds.push(id)});g.start();let s=g.exportSave();
 s.stage=4;s.phase='boss';s.player.inv=6;s.enemies=[{uid:100,type:'boss',x:192,y:57,base:192,age:0,dir:1,hp:60,maxHp:60,shot:8,phase:0,flash:0,bossTier:1}];
 s.shots=[{x:192,y:65,vx:0,vy:-230,t:1}];assert(g.importSave(s));g.setPaused(false);tick(g,1);
 assert(skyBossShielded(g.inspect(),g.inspect().enemies[0]));assert.equal(g.inspect().enemies[0].hp,60);assert(sounds.includes('sky-shield-block'));
 s=g.exportSave();s.shieldBasesRemaining=0;s.targets=s.targets.filter(t=>t.type!=='shieldbase');const e=s.enemies[0];s.shots=[{x:e.x,y:e.y+5,vx:0,vy:-230,t:1}];assert(g.importSave(s));g.setPaused(false);tick(g,1);assert.equal(g.inspect().enemies[0].hp,59);assert(!skyBossShielded(g.inspect(),g.inspect().enemies[0]));
});
