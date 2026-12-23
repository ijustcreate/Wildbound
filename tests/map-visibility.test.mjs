import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMapHudFrame,configureMapHud,drawVisiblePlayMap,toggleMapHud} from '../src/play-map-layout.mjs';
import {normalizeMapping,DEFAULT_MAPPING} from '../src/controls.mjs';
import {Game} from '../src/core.mjs';
import {inventoryToolbar} from '../src/inventory-toolbar.mjs';

test('map is visible by default; hidden map never paints or creates travel targets',()=>{
 const game={players:[{id:1}]},root={};let draws=0;
 beginMapHudFrame(root,game);configureMapHud(root,game);
 drawVisiblePlayMap(root,game,300,200,()=>{draws++;root.playHudMap={top:80,right:290}});
 assert.equal(draws,1);assert.equal(root.mapHudButtons.get('shared').visible,true);
 toggleMapHud(root,game,1);beginMapHudFrame(root,game);
 drawVisiblePlayMap(root,game,300,200,()=>draws++);
 assert.equal(draws,1);assert.equal(root.playHudMap,null);assert.equal(root.mapHudButtons.get('shared').visible,false);
 toggleMapHud(root,game,1);drawVisiblePlayMap(root,game,300,200,()=>draws++);
 assert.equal(draws,2);
});
test('different areas start minimized, independently open, reset at scene change and rejoin',()=>{
 const game={players:[{id:1},{id:2}]},root={};let a=0,b=0;
 const groups=[{key:'a:forest',ids:[1]},{key:'b:cave',ids:[2]}];
 beginMapHudFrame(root,game);configureMapHud(root,game,groups);
 const pane=(key,x,paint)=>drawVisiblePlayMap({mapHudRoot:root,mapHudPane:{key,x,y:0}},game,150,200,paint);
 pane(groups[0].key,0,()=>a++);pane(groups[1].key,150,()=>b++);
 assert.equal(a+b,0);toggleMapHud(root,game,2);
 pane(groups[0].key,0,()=>a++);pane(groups[1].key,150,()=>b++);
 assert.deepEqual([a,b],[0,1]);assert.equal(root.mapHudButtons.get(groups[1].key).left,150);
 configureMapHud(root,game,[groups[0],{key:'b:underwater',ids:[2]}]);assert.equal(root.mapHudState.privateOpen.get('b:underwater'),false);
 configureMapHud(root,game);assert.equal(root.mapHudState.sharedOpen,true);assert.equal(root.mapHudState.privateOpen.size,0);
});
test('D-down is reserved by mapping migration, not bait or a former customized action',()=>{
 const old=normalizeMapping({mappingVersion:1,bait:13,attack:13,map:15});
 assert.equal(old.map,13);assert.equal(old.bait,undefined);
 assert.ok(Object.entries(old).every(([key,index])=>key==='map'||index!==13));
 assert.equal(DEFAULT_MAPPING.map,13);assert.equal(DEFAULT_MAPPING.bait,undefined);
});
test('inventory Use on fruit or meat tosses only selected item, one per use, forward at old bait offset',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('pad:0');g.phase='play';g.persist=()=>{};g.openInventory(p);
 p.x=300;p.y=500;p.faceX=-1;p.faceY=0;p.inventory=[{type:'meat',qty:2},{type:'fruit',qty:2},{type:'potion',qty:1}];
 const pad={0:'A',3:'Y',6:'LT',7:'RT',2:'X'};
 p.ui.index=1;p.ui.panel='pack';const opt=inventoryToolbar(g,p,pad).options[0];
 assert.equal(opt.label,'Toss as bait');assert.equal(opt.reason,'');g.inventoryAction(p,'use');
 assert.equal(p.inventory[1].qty,1);assert.equal(p.inventory[0].qty,2);
 assert.deepEqual(g.baits.at(-1),{type:'fruit',x:210,y:500,life:8});
 p.ui.index=0;g.inventoryAction(p,'use');assert.equal(p.inventory[0].qty,1);assert.equal(g.baits.at(-1).type,'meat');
 g.inventoryAction(p,'use');assert.equal(p.inventory[0],null);assert.equal(p.inventory[2].qty,1);
 g.phase='lobby';p.ui.index=1;const length=g.baits.length;g.inventoryAction(p,'use');assert.equal(g.baits.length,length);assert.equal(p.inventory[1].qty,1);
});
