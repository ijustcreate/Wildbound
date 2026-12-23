
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,EVENTS} from '../src/core.mjs';
import {ITEMS,give,equip,unequip} from '../src/items.mjs';
import {ensureSkeletonEquipment} from '../src/skeleton-equipment.mjs';
import {summonNecromancerOnKill,tickGhosts} from '../src/temple.mjs';
import {drawMaskHeadwear} from '../src/headwear-masks-art.mjs';
import {drawCrownHeadwear,drawCrownHeadwearIcon} from '../src/headwear-crowns-art.mjs';
import {drawPlayer,defaultNativePlayerMotion,directionVector} from '../src/player-motion.mjs';
import {drawSkeleton,skeletonMotions} from '../src/skeleton-motion.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {Profiles} from '../src/profiles.mjs';

const create=()=>{const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;p.x=800;p.y=950;p.faceX=1;p.faceY=0;return {g,p};};
const crown='horned_king_crown';
const kill=p=>({kind:'skeleton',hp:0,killedBy:p.id});
const pen=()=>{const colors=[];const c=new Proxy({colors,fillStyle:'',globalAlpha:1,fillRect(){colors.push(this.fillStyle)},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},measureText(){return {width:10}},getLineDash(){return []},getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}},{get(o,k){return k in o?o[k]:(k==='canvas'||k==='__motion'||k==='__separate'||k==='__partPass'||k==='__assembledLayer'||k==='__humanoidDetail'||k==='__legacyHumanoid'||k==='__humanoidMaterials'||k==='__unlined'?undefined:()=>{});}});return c;};
test('actual Horned King event is fitted with crown and Dracula cloak; old defaults migrate',()=>{
 const {g}=create();g.spawnEvent(EVENTS.findIndex(e=>e.kind==='skeleton_boss'));const boss=g.enemies.find(e=>e.kind==='skeleton_boss');
 assert.equal(boss.equipment.head,crown);assert.equal(boss.equipment.cape,'nightcourt_cloak');
 assert.equal(ITEMS[crown].rarity,'legendary');assert.equal(ITEMS[crown].slot,'head');
 const legacy={kind:'skeleton_boss',equipment:{head:'skeleton_skull',hand1:'sun_blade'},skeletonEquipmentVersion:1};ensureSkeletonEquipment(legacy);assert.equal(legacy.equipment.head,crown);assert.equal(legacy.equipment.cape,'nightcourt_cloak');
 legacy.equipment.head=null;ensureSkeletonEquipment(legacy);assert.equal(legacy.equipment.head,null,'subsequent customization survives');
});
test('signature crown has independent rare boss loot roll, remains manual legendary loot',()=>{
 const {g}=create();g.random=()=>0;g.enemyLoot({kind:'skeleton_boss',x:800,y:950,id:75});
 assert.equal(g.loot.filter(x=>x.type===crown).length,1);
 g.loot=[];g.random=()=>.99;g.enemyLoot({kind:'skeleton_boss',x:800,y:950,id:76});assert.equal(g.loot.some(x=>x.type===crown),false);
 g.loot=[];g.random=()=>0;g.enemyLoot({kind:'skeleton',x:800,y:950,id:77});assert.equal(g.loot.some(x=>x.type===crown),false);
});
test('25% threshold, equip gate, single active summon, death and later replacement',()=>{
 const {g,p}=create();give(p.inventory,crown);g.random=()=>0;assert.equal(summonNecromancerOnKill(g,kill(p)),false,'inventory is not equipment');
 const index=p.inventory.findIndex(x=>x?.type===crown);assert.ok(equip(p,index));assert.equal(p.equipment.head,crown);
 g.random=()=>.25;assert.equal(summonNecromancerOnKill(g,kill(p)),false);
 g.random=()=>.2499;assert.equal(summonNecromancerOnKill(g,{...kill(p),practiceTarget:true}),false);assert.equal(summonNecromancerOnKill(g,kill(p)),true);
 let pet=g.ghosts.find(x=>x.crownSkeleton);assert.equal(pet.hp,120);assert.equal(pet.life,Infinity);assert.equal(pet.faction,'ally');assert.equal(pet.owner,p.id);
 let rolls=0;g.random=()=>{rolls++;return 0};assert.equal(summonNecromancerOnKill(g,kill(p)),false);assert.equal(rolls,0);
 assert.ok(unequip(p,'head'));tickGhosts(g,10000);assert.equal(pet.life,Infinity);assert.ok(g.ghosts.includes(pet),'unequipping does not dismiss');
 g.hurt(pet,200,{kind:'skeleton'});assert.equal(pet.hp,0);assert.equal(p.npcQuests.hornedKingSkeleton,undefined);
 assert.equal(summonNecromancerOnKill(g,kill(p)),false,'must re-equip');assert.ok(equip(p,p.inventory.findIndex(x=>x?.type===crown)));
 g.random=()=>.9;assert.equal(summonNecromancerOnKill(g,kill(p)),false,'later kill still rolls');
 g.random=()=>0;assert.equal(summonNecromancerOnKill(g,kill(p)),true);assert.equal(g.ghosts.filter(x=>x.crownSkeleton&&x.hp>0).length,1);
});
test('actual melee death triggers crown summon, records wounded companion, restores after JSON save',()=>{
 const {g,p}=create();p.equipment.head=crown;p.equipment.hand1='sword';p.x=300;p.y=300;p.faceX=1;p.faceY=0;
 g.enemies=[{id:900,kind:'skeleton',x:320,y:300,hp:1,maxHp:20,damage:2,speed:20,state:'idle',cooldown:1,faceX:-1,faceY:0}];
 g.random=()=>0;assert.ok(g.attack(p));for(let frame=0;frame<24&&!g.ghosts?.some(x=>x.crownSkeleton);frame++)g.update(.05,{});const pet=g.ghosts.find(x=>x.crownSkeleton);assert.ok(pet,'actual combat defeat raised skeleton');
 g.hurt(pet,19,{kind:'skeleton'});assert.equal(p.npcQuests.hornedKingSkeleton.hp,101);
 const next=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));tickGhosts(next,.05);
 assert.equal(next.ghosts.filter(x=>x.crownSkeleton&&x.hp>0).length,1);
 assert.equal(next.ghosts.find(x=>x.crownSkeleton).hp,101);assert.equal(next.ghosts.find(x=>x.crownSkeleton).life,Infinity);
 next.ghosts=[];tickGhosts(next,.05);assert.equal(next.ghosts.filter(x=>x.crownSkeleton).length,1,'profile record recreates missing actor');
 assert.equal(next.ghosts.find(x=>x.crownSkeleton).hp,101,'HP conserved');
});
test('black crown art and red eye socket pixels render in all visible views',()=>{
 for(let d=0;d<8;d++){const c=pen();assert.ok(drawCrownHeadwear(c,{x:0,y:0},d,crown));assert.ok(c.colors.includes('#302c37'));c.colors.length=0;drawMaskHeadwear(c,{x:0,y:0},d,'skeleton_skull',{eyeColor:'#f64256'});assert.equal(c.colors.includes('#f64256'),d<3||d>5);}
 const c=pen();assert.ok(drawCrownHeadwearIcon(c,crown));assert.ok(c.colors.includes('#302c37'));
});
test('boss and raised skeleton draw native rigs; equipment gives red eyes to a hero',()=>{
 const look={eyeColor:'#547c95',skin:'#d4a073',shirt:'#487663',pants:'#665479',shoes:'#493b2d',hair:'crop',hairColor:'#65472f',face:'classic'};
 const c=pen(),model=defaultNativePlayerMotion(),d=directionVector(0),hero={kind:'player',hp:100,equipment:{head:crown},appearance:look,faceX:d.x??0,faceY:d.y??1};
 drawPlayer(c,hero,0,model);assert.ok(c.colors.includes('#f64256'),'hero red eyes');c.colors.length=0;drawPlayer(c,{...hero,equipment:{}},0,model);assert.equal(c.colors.includes('#f64256'),false);
 for(const [kind,props] of [['skeleton_boss',{}],['skeleton',{crownSkeleton:true,pet:true}]]){c.colors.length=0;drawSkeleton(c,{kind,hp:100,faceX:0,faceY:1,equipment:{},...props},0,skeletonMotions[kind]);assert.ok(c.colors.includes('#f64256'),kind+' eyes');if(kind==='skeleton_boss')assert.ok(c.colors.includes('#302c37'),'boss crown visible');}
});



