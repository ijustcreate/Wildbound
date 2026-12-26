import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildCemeteryGraves,WILD_CEMETERY_SITE} from '../src/wild-cemetery-site.mjs';
import {harvestNativeGravestone,nativeWildBlocked} from '../src/wild-native-biomes.mjs';
import {tickGraveyard} from '../src/graveyard-world.mjs';
import {cemeteryPrompt,useCemetery,inscription} from '../src/cemetery-vaults.mjs';
import {wakeCemeterySkull,CEMETERY_SKULL_KEY,recordWildBiomeDefeat} from '../src/wild-biome-spawns.mjs';
const fixture=()=>{const g=new Game(()=>.5),p=g.addPlayer('keyboard','Visitor');g.start();g.persist=g.onSound=()=>{};g.openingBoard=false;assert.ok(enterWildLands(g,{persistent:true}).ok);const t=g.trainTest;t.preparing=false;t.streamDisabled=true;g.enemies=[];return {g,p,t};};
const place=(p,s)=>Object.assign(p,{x:s.x,y:s.y+22,faceX:0,faceY:-1,ui:null,room:null,trainRide:null,hp:100});
test('Native grave reads only adjacent, shows name above stone and suppresses repeated prompt; break rolls once and undead emerge in real Wild Lands',()=>{
 const {g,p,t}=fixture(),stone=wildCemeteryGraves()[1];place(p,stone);nativeWildBlocked(t,p.x,p.y,0);assert.equal(cemeteryPrompt(t,p),'Read');assert.ok(useCemetery(g,p));assert.equal(cemeteryPrompt(t,p),'');assert.ok(g.effects.some(e=>e.text===inscription(stone.id)&&e.x===stone.x));p.y+=45;assert.notEqual(cemeteryPrompt(t,p),'Read');place(p,stone);
 let rolls=0;g.random=()=>{rolls++;return .025;};assert.ok(harvestNativeGravestone(g,p,24,65));assert.equal(rolls,0);assert.ok(harvestNativeGravestone(g,p,24,65));assert.equal(rolls,1);const foe=g.enemies.find(e=>e.ambientGraveSpawn);assert.equal(foe.kind,'skeleton');assert.equal(foe.graveEmergence.origin.plotId,stone.id);assert.equal(t.nativeGravestoneDamage[stone.id],48);assert.equal(harvestNativeGravestone(g,p,99,65),false);assert.equal(rolls,1);for(let i=0;i<3;i++)tickGraveyard(g,1);assert.equal(foe.graveEmergence,undefined);assert.equal(foe.state,'hunt');
});
test('Native night skull event wakes one genuine existing boss near cemetery; no day/duplicate/cooldown spawn',()=>{
 const {g,p,t}=fixture();Object.assign(p,{x:WILD_CEMETERY_SITE.x,y:WILD_CEMETERY_SITE.y,hp:100});g.sky.elapsed=200;assert.equal(wakeCemeterySkull(g,t,[p],[],new Set()),false);g.sky.elapsed=330;const live=[],active=new Set();assert.equal(wakeCemeterySkull(g,t,[p],live,active),true);const e=live[0];assert.equal(e.kind,'flame_skull');assert.ok(e.boss&&e.flameSkull);assert.equal(e.hp,420);assert.equal(e.wildSpawnKey,CEMETERY_SKULL_KEY);assert.ok(e.skullName);assert.equal(wakeCemeterySkull(g,t,[p],live,active),false);e.hp=0;recordWildBiomeDefeat(g,e);g.enemies=[];assert.equal(wakeCemeterySkull(g,t,[p],[],new Set()),false);
});
