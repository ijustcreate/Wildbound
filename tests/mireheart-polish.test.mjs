import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {WILD_SLIME_HOLLOW as hollow,MOSSBELL_SLIME_POOLS} from '../src/wild-slime-hollow-site.mjs';
import {tickWildSlimeBoss} from '../src/wild-slime-boss-combat.mjs';
import {mireheartCaptive,captureMireheartPlayer,tickMireheartCaptive} from '../src/mireheart-engulf.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
const make=()=>{const g=new Game(()=>.45,{deferWorld:true}),p=g.addPlayer('keyboard','A'),q=g.addPlayer('pad:0','B');g.start();g.persist=()=>{};enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);Object.assign(p,{x:hollow.x,y:hollow.y,room:null,wildLandsRoom:null,invuln:0,hp:1000});Object.assign(q,{x:hollow.x+43,y:hollow.y,room:null,wildLandsRoom:null,invuln:0,hp:1000});g.enemies=[];return{g,p,q};};
test('direct actual Mireheart slam engulfs only center, glancing grounded player damaged but not trapped; actual input reversals free owner',()=>{
 const {g,p,q}=make();const boss={id:55,kind:'slime',group:hollow.id,wildSlimeRole:'boss',x:hollow.x,y:hollow.y,hp:290,damage:26,hitRadius:40,wildSlimeMove:{phase:'slam',elapsed:.41,duration:.42,from:{x:hollow.x,y:hollow.y},target:{x:hollow.x,y:hollow.y},radius:63}};
 g.enemies=[boss];g.moveActor=(a,dx,dy)=>{a.x+=dx;a.y+=dy;};g.blocked=()=>false;g.hurt=(a,d)=>{a.hp-=d;};
 tickWildSlimeBoss(g,boss,.02,[p,q]);assert.ok(mireheartCaptive(p));assert.equal(mireheartCaptive(q),null);assert.equal(q.hp,974);
 for(let i=0;i<6;i++)tickMireheartCaptive(g,p,.05,{x:i%2?1:-1},{});
 assert.equal(mireheartCaptive(p),null);assert.ok(p.invuln>=1.25);assert.ok(Math.hypot(p.x-boss.x,p.y-boss.y)>boss.hitRadius);
 assert.equal(mireheartCaptive(JSON.parse(JSON.stringify(p))),null);
});
test('timeout and boss removal release captivity; all seven slime colors spatter only on real damage',()=>{
 const {g,p}=make();const boss={id:77,group:hollow.id,wildSlimeRole:'boss',kind:'slime',x:p.x,y:p.y,hp:290,hitRadius:40};g.enemies=[boss];g.blocked=()=>false;
 assert.ok(captureMireheartPlayer(g,boss,p));tickMireheartCaptive(g,p,3.6,{});assert.equal(mireheartCaptive(p),null);
 Object.assign(p,{invuln:0,x:boss.x,y:boss.y});assert.ok(captureMireheartPlayer(g,boss,p));g.enemies=[];tickMireheartCaptive(g,p,.05,{});assert.equal(mireheartCaptive(p),null);
 for(const biome of ['forest','ice','desert','temple','graveyard','beach','house']){
  const e={id:1,x:0,y:0,kind:'slime',slimeBiome:biome,hp:16};const before=g.effects.length;damageEnemy(e,0,'physical',{g,secondary:true});assert.equal(g.effects.length,before);damageEnemy(e,4,'physical',{g,secondary:true});assert.ok(g.effects.some(f=>f.particle==='slime-hit-'+biome));
 }
 assert.equal(MOSSBELL_SLIME_POOLS.length,4);
});
