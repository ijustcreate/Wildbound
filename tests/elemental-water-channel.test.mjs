import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {tickSpeciesCombat} from '../src/enemy-species-combat.mjs';
import {enemyTelegraph} from '../src/enemy-telegraphs.mjs';
import {isWaterChannel,waterChannelTick,wetElementalTrail,WATER_CHANNEL,waterChannelPalette,drawWaterElementalChannels} from '../src/elemental-water-channel.mjs';
import {actorWet,wetWeatherState} from '../src/wet-weather.mjs';
import {creatureAction} from '../src/creature-motion.mjs';
test('real water enemy warns, sweeps within bounds, channels bounded damage, then recovers; frost stays projectile user',()=>{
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
test('first solid wall and body stop the lane, wet trail rate and cap',()=>{
 const e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30},p={id:2,x:140,y:150,hp:100},s={dx:1,dy:0},g={time:1,seed:1,projectileBlocked:(x)=>x>=155,hurt(q,n){q.hp-=n}};
 waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,100);p.y=100;p.x=180;waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,100);p.x=130;waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,84);assert.equal(s.reach,15);
 waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,84);
 wetElementalTrail(g,e);e.x+=32;wetElementalTrail(g,e);assert.equal(wetWeatherState(g).puddles.length,1);g.time+=.4;wetElementalTrail(g,e);assert.equal(wetWeatherState(g).puddles.length,2);
});

test('Wild Lands reusable fire/wet hazard steps expire and hurt only genuine ground contacts',async()=>{
 const {tickFirePatches}=await import('../src/hazards.mjs'),{tickWetWeather}=await import('../src/wet-weather.mjs');
 const g={time:1,seed:1,terrain:[],players:[{id:2,x:114,y:114,hp:100},{id:3,x:116,y:116,hp:100,jumpHeight:6}],enemies:[],firePatches:[{x:96,y:96,life:.6,tick:0,damage:5}],hurt(q,n){q.hp-=n}};
 tickFirePatches(g,.1);assert.equal(g.players[0].hp,95);assert.equal(g.players[1].hp,100);tickFirePatches(g,.7);assert.equal(g.firePatches.length,0);
 wetElementalTrail(g,{kind:'water_elemental',x:100,y:100});assert.equal(wetWeatherState(g).puddles.length,1);
 tickWetWeather(g,16);assert.equal(wetWeatherState(g).puddles.length,0);
});

test('channel rotates toward moving target at bounded angular speed, can still be dodged, first body protects second',()=>{
 const e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30},p={id:2,x:220,y:180,hp:100},rear={id:3,x:260,y:100,hp:100},s={dx:1,dy:0,targetId:p.id},g={time:0,seed:1,projectileBlocked:()=>false,hurt(q,n){q.hp-=n}};
 const delta=.02;waterChannelTick(g,e,s,delta,[p]);assert.ok(Math.atan2(s.dy,s.dx)<=WATER_CHANNEL.turnRate*delta+1e-9);assert.equal(p.hp,100);
 for(let i=0;i<30;i++){g.time+=delta;waterChannelTick(g,e,s,delta,[p]);}assert.ok(p.hp<100);assert.ok(s.reach<Math.hypot(p.x-e.x,p.y-e.y));
 Object.assign(p,{x:210,y:100,hp:100});Object.assign(s,{dx:1,dy:0,contact:null,channelTicks:{},targetId:p.id});g.time=4;waterChannelTick(g,e,s,.02,[rear,p]);assert.equal(p.hp,84);assert.equal(rear.hp,100);assert.equal(s.reach,95);
});
test('burst once, weaker damage over time, short contact break does not farm; serialized contact resumes exact',()=>{
 const e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30},p={id:2,x:220,y:100,hp:100},s={dx:1,dy:0,targetId:p.id},events=[],g={time:1,seed:1,projectileBlocked:()=>false,hurt(q,n){events.push([this.time,n]);q.hp-=n}};
 for(let i=0;i<52;i++){waterChannelTick(g,e,s,.02,[p]);g.time+=.02;}
 assert.deepEqual(events.map(x=>x[1]),[16,6,6]);assert.ok(events[1][0]-events[0][0]>=.38-1e-9);
 const saved=JSON.parse(JSON.stringify(s));waterChannelTick(g,e,saved,.02,[p]);assert.equal(events.length,3);
 p.y=200;for(let i=0;i<12;i++){g.time+=.02;waterChannelTick(g,e,saved,.02,[p]);}
 p.y=100;saved.dx=1;saved.dy=0;g.time+=.2;waterChannelTick(g,e,saved,.02,[p]);assert.equal(events.at(-1)[1],16);
});
test('actual Game movement pushes idle player only, a solid obstruction stops motion and active lateral input resists',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();Object.assign(g,{scenery:[],house:null,enemies:[],traps:[],openingBoard:false,weather:null,time:20});g.terrain.fill('grass');g.onSound=g.persist=()=>{};
 Object.assign(p,{x:420,y:400,hp:1000,maxHp:1000,previousInput:{x:0,y:0},invincible:false});const e={id:g.nextId++,kind:'water_elemental',x:300,y:400,hp:1000,speed:40,damage:30,state:'hunt',faceX:1,faceY:0};g.configureCreature(e,false);g.enemies=[e];
 let s={dx:1,dy:0,targetId:p.id};for(let i=0;i<20;i++){g.time+=.02;waterChannelTick(g,e,s,.02,[p]);}assert.ok(p.x>428&&p.x<433,p.x);
 const pushed=p.x;p.previousInput={x:0,y:1};g.time+=.02;waterChannelTick(g,e,s,.02,[p]);assert.equal(p.x,pushed);
 p.previousInput={};g.barricades=[{x:p.x+32,y:p.y,life:50}];for(let i=0;i<30;i++){g.time+=.02;waterChannelTick(g,e,s,.02,[p]);}assert.ok(p.x<=pushed+3,p.x);
});
test('actual native tree footprint blocks the whole jet and its localized splash; removal exposes the front body only',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();Object.assign(g,{scenery:[],house:null,enemies:[],traps:[],openingBoard:false,weather:null,time:20});g.terrain.fill('grass');g.onSound=g.persist=()=>{};
 Object.assign(p,{x:480,y:400,hp:1000,maxHp:1000,previousInput:{x:0,y:1},invuln:0,invincible:false});
 const e={id:g.nextId++,kind:'water_elemental',x:280,y:400,hp:1000,speed:40,damage:30,state:'hunt',faceX:1,faceY:0};g.configureCreature(e,false);g.enemies=[e];
 const tree={id:'jet-tree',kind:'tree',x:385,y:389,rootY:414,size:72,procedural:true};g.scenery=[tree];let s={dx:1,dy:0,targetId:p.id};
 assert.ok(g.projectileBlocked(385,400,4), 'tree must be a genuine solid footprint');waterChannelTick(g,e,s,.02,[p]);assert.equal(p.hp,1000);assert.ok(s.reach<105&&s.reach>70,s.reach);assert.equal(s.impact.kind,'wall');assert.ok(Math.abs(s.impact.x-(e.x+s.reach))<.01);
 g.scenery=[];g.time+=.2;const before=p.hp;waterChannelTick(g,e,s,.2,[p]);assert.ok(p.hp<before);assert.equal(s.impact.kind,'body');assert.ok(s.reach<200);
});

test('void channel has violet ribbon, endpoint and actual droplet color, normal water unchanged with identical damage/reach',()=>{
 const run=voidRealm=>{const p={id:2,x:220,y:100,hp:100},e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30,speciesCombat:{phase:'active',dx:1,dy:0,targetId:p.id}},g={time:1,seed:1,enemies:[e],trainTest:{activeTwilightReality:voidRealm},projectileBlocked:()=>false,hurt(q,n){q.hp-=n}};waterChannelTick(g,e,e.speciesCombat,.02,[p]);const colors=new Set(),c={save(){},restore(){},fillRect(){colors.add(this.fillStyle)}};drawWaterElementalChannels(c,g);return{p,e,g,colors,drops:wetWeatherState(g).drops};};
 const normal=run(false),violet=run(true);assert.equal(normal.p.hp,violet.p.hp);assert.equal(normal.e.speciesCombat.reach,violet.e.speciesCombat.reach);
 for(const key of ['#397d9c','#66c5cc','#d5f9eb'])assert.ok(normal.colors.has(key)&&!violet.colors.has(key));for(const key of ['#604478','#a477cd','#e9d6ff','#c391e7'])assert.ok(violet.colors.has(key));assert.ok(normal.drops.every(d=>!d.color));assert.ok(violet.drops.every(d=>d.color===waterChannelPalette(violet.g,violet.e).drip));
});

test('water impact produces original rate-limited splash sound, bounded crown history, and unchanged contact damage',async()=>{
 const {waterJetImpactSound}=await import('../src/audio.mjs'),{CUES}=await import('../src/sound-bank.mjs');
 const ctx={sampleRate:12000,createBuffer(n,length){const data=new Float32Array(length);return {getChannelData(){return data}}}},data=waterJetImpactSound(ctx).getChannelData(0);
 assert.equal(data.length,4320);assert.ok(data.every(Number.isFinite));assert.ok(data.some(v=>Math.abs(v)>.08));assert.ok(Math.abs(data.at(-1))<.01);assert.equal(CUES.waterJetImpact.synthesis,'water-jet-impact');
 const e={id:1,kind:'water_elemental',x:100,y:100,hp:100,damage:30},p={id:2,x:220,y:100,hp:100},s={dx:1,dy:0,targetId:p.id},sounds=[],g={time:1,seed:1,projectileBlocked:()=>false,hurt(q,n){q.hp-=n},onSound(key,source){sounds.push({key,source,at:this.time})}};
 for(let i=0;i<52;i++){waterChannelTick(g,e,s,.02,[p]);g.time+=.02;}
 assert.equal(p.hp,72);assert.ok(s.splashes.length<=4);assert.ok(sounds.length>=2&&sounds.length<=3);assert.ok(sounds.every(v=>v.key==='waterJetImpact'&&v.source.x===205));assert.ok(sounds.slice(1).every((v,i)=>v.at-sounds[i].at>=.38-1e-9));
});
