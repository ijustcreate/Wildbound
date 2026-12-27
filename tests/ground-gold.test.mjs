import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {enemyGoldEligible,rollEnemyGold,goldPileTier} from '../src/ground-gold.mjs';
import {drawGroundGold} from '../src/ground-gold-art.mjs';
import {synthesizeGoldPickup} from '../src/gold-pickup-sound.mjs';
test('only plausible enemy carriers have 10% chance for 3-5 gold, bosses can drop larger piles',()=>{
 assert.equal(rollEnemyGold({kind:'skeleton'},()=>.099),3);
 let r=[.01,.99];assert.equal(rollEnemyGold({kind:'skeleton_deckhand'},()=>r.shift()),5);
 assert.equal(rollEnemyGold({kind:'skeleton_boss'},()=>0,true),9);
 assert.equal(rollEnemyGold({kind:'skeleton'},()=>.1),0);
 for(const kind of ['wolf','spider','beetle','golem','reed_shark','fire_elemental','rat'])assert.equal(enemyGoldEligible({kind}),false);
 assert.equal(enemyGoldEligible({kind:'skeleton',faction:'ally'}),false);
 assert.equal(enemyGoldEligible({kind:'skeleton',practiceTarget:true}),false);
});
test('native enemy death drops currency, never credits before pickup',()=>{
 const g=new Game(()=>.99),p=g.addPlayer('keyboard');g.start();g.random=()=>0;
 const balance=p.coins;g.enemyLoot({kind:'skeleton',id:12000,x:400,y:400,faction:'enemy'});
 assert.equal(p.coins,balance);
 assert.equal(g.loot.filter(l=>l.type==='gold').length,1);assert.equal(g.loot.find(l=>l.type==='gold').qty,3);
});
test('save roundtrip; no prompts, inventory slots or duplicates; step pickup once with jingle',()=>{
 const g=new Game(()=>.99),p=g.addPlayer('keyboard');g.addPlayer('pad:0');g.start();
 const l=g.dropLoot(400,400,'gold',5,'Enemy gold');p.x=l.x;p.y=l.y;
 const h=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),q=h.players[0],gold=h.loot.find(l=>l.type==='gold');
 assert.equal(gold.qty,5);const sounds=[];h.onSound=(cue)=>sounds.push(cue);
 q.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 const before=q.coins,other=h.players[1].coins;
 Object.assign(q,{x:gold.x+30,y:gold.y,hp:100});
 assert.equal(h.nearbyLoot(q),undefined);h.tickAutomaticLoot(q);assert.equal(q.coins,before);
 Object.assign(q,{x:gold.x,y:gold.y,jumpHeight:18});h.tickAutomaticLoot(q);assert.equal(q.coins,before);
 q.jumpHeight=0;h.tickAutomaticLoot(q);h.tickAutomaticLoot(q);
 Object.assign(h.players[1],{x:q.x,y:q.y,hp:100});h.tickAutomaticLoot(h.players[1]);
 assert.equal(q.coins,before+5);assert.equal(h.players[1].coins,other);assert.equal(q.inventory.length,32);
 assert.equal(h.loot.includes(gold),false);assert.equal(h.collect(q,gold),false);
 assert.equal(sounds.filter(s=>s==='goldPickup').length,1);
 assert.equal(q.pickupItem==='gold',false);
 const again=restoreSession(JSON.parse(JSON.stringify(saveSession(h))));assert.equal(again.players[0].coins,before+5);assert.equal(again.loot.some(l=>l.type==='gold'),false);
});
test('three native art sizes and brief sparkle',()=>{
 const raster=(q,time)=>{const pixels=new Map(),c={save(){},restore(){},fillRect(x,y,w,h){for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)pixels.set(a+','+b,this.fillStyle)}};
 drawGroundGold(c,0,0,q,time,0);return pixels};
 assert.deepEqual([goldPileTier(3),goldPileTier(5),goldPileTier(10)],[0,1,2]);
 const sizes=[3,5,12].map(q=>raster(q,1).size);assert.ok(sizes[0]<sizes[1]&&sizes[1]<sizes[2],sizes);
 assert.notDeepEqual(raster(5,.1),raster(5,1));assert.deepEqual(raster(5,1),raster(5,2));
});
test('coin pickup SFX is a short original finite metallic transient',()=>{
 let data;const b=synthesizeGoldPickup({sampleRate:24000,createBuffer(ch,len,rate){data=new Float32Array(len);return{duration:len/rate,getChannelData(){return data}}}});
 assert.equal(b.duration,.30);assert.ok(data.every(Number.isFinite));assert.ok(data.some(v=>Math.abs(v)>.1));assert.ok(Math.abs(data.at(-1))<.01);
});
test('chest gold goes straight to wallet despite full backpack and does not credit twice',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.portal(p);
 const door=g.portals.find(d=>d.owner===p.id);p.x=door.x;p.y=door.y;g.enterRoom(p,door);g.openInventory(p,0);
 p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));p.chests[0]=[{type:'gold',qty:12}];
 p.ui.loot=true;p.ui.panel='chest';p.ui.index=0;
 const balance=p.coins,sounds=[];g.onSound=cue=>sounds.push(cue);
 g.inventoryAction(p,'use');g.inventoryAction(p,'use');
 assert.equal(p.coins,balance+12);assert.equal(p.chests[0].filter(Boolean).length,0);assert.equal(p.inventory.filter(Boolean).length,32);
 assert.equal(sounds.filter(s=>s==='goldPickup').length,1);
});
