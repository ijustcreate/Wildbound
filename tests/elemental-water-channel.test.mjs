import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {tickSpeciesCombat} from '../src/enemy-species-combat.mjs';
import {enemyTelegraph} from '../src/enemy-telegraphs.mjs';
import {isWaterChannel,waterChannelTick,wetElementalTrail,WATER_CHANNEL} from '../src/elemental-water-channel.mjs';
import {actorWet,wetWeatherState} from '../src/wet-weather.mjs';
import {creatureAction} from '../src/creature-motion.mjs';
test('real water enemy warns, locks aim, channels bounded damage, then recovers; frost stays projectile user',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();
 Object.assign(g,{scenery:[],house:null,enemies:[],traps:[],openingBoard:false,weather:null,time:20});g.terrain.fill('grass');g.onSound=g.persist=()=>{};
 Object.assign(p,{x:600,y:600,hp:1000,maxHp:1000});const e={id:g.nextId++,kind:'water_elemental',x:720,y:600,hp:1000,speed:40,damage:30,state:'hunt',cooldown:0,faceX:-1,faceY:0,group:12};
 g.configureCreature(e,false);e.cooldown=0;g.enemies=[e];let hits=0;g.hurt=(q,n)=>{q.hp-=n;hits++;};
 const step=()=>{g.time+=.02;tickSpeciesCombat(g,e,.02,[p]);};
 step();assert.equal(e.speciesCombat.phase,'windup');assert.equal(enemyTelegraph(e).shape,'lane');assert.equal(creatureAction(e.kind,e),'windup');
 for(let i=0;i<32;i++)step();assert.equal(hits,0);
 for(let i=0;i<80;i++){step();if(e.speciesCombat.phase==='recover')break;}
 assert.equal(e.speciesCombat.phase,'recover');assert.ok(hits>=2&&hits<=3);assert.ok(actorWet(g,p));assert.ok(wetWeatherState(g).drops.length>=5);assert.ok(!isWaterChannel({...e,wildSpawnBiome:'ice'}));
});
test('fixed lane misses sidesteps and wall occlusion, wet trail rate and cap',()=>{
 const e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30},p={id:2,x:140,y:150,hp:100},s={dx:1,dy:0},g={time:1,seed:1,projectileBlocked:(x)=>x>=155,hurt(q,n){q.hp-=n}};
 waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,100);p.y=100;p.x=180;waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,100);p.x=130;waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,90);assert.equal(s.reach,48);
 waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,90);
 wetElementalTrail(g,e);e.x+=32;wetElementalTrail(g,e);assert.equal(wetWeatherState(g).puddles.length,1);g.time+=.4;wetElementalTrail(g,e);assert.equal(wetWeatherState(g).puddles.length,2);
});

test('Wild Lands reusable fire/wet hazard steps expire and hurt only genuine ground contacts',async()=>{
 const {tickFirePatches}=await import('../src/hazards.mjs'),{tickWetWeather}=await import('../src/wet-weather.mjs');
 const g={time:1,seed:1,terrain:[],players:[{id:2,x:114,y:114,hp:100},{id:3,x:116,y:116,hp:100,jumpHeight:6}],enemies:[],firePatches:[{x:96,y:96,life:.6,tick:0,damage:5}],hurt(q,n){q.hp-=n}};
 tickFirePatches(g,.1);assert.equal(g.players[0].hp,95);assert.equal(g.players[1].hp,100);tickFirePatches(g,.7);assert.equal(g.firePatches.length,0);
 wetElementalTrail(g,{kind:'water_elemental',x:100,y:100});assert.equal(wetWeatherState(g).puddles.length,1);
 tickWetWeather(g,16);assert.equal(wetWeatherState(g).puddles.length,0);
});
