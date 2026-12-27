import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {iriDreamGeometry,tickIriDream,iriDreamActors,iriDreamDiscovered,interactIriDream,iriDreamDialogueView,iriDreamDialogueAction,validIriDreamDialogue,heldDreamember,replaceLanternFlame,dreamRealmSources,dreamClearAt} from '../src/iri-dream.mjs';
import {brinebellState,brinebellActors,brinebellSchedule,validBrinebellDialogue} from '../src/brinebell.mjs';
import {brinebellBlocked} from '../src/brinebell-layout.mjs';
import {ITEMS,itemKind} from '../src/items.mjs';
import {visibleDreamLights,restoreDreamScene,drawDreamRefraction} from '../src/dreamember-render.mjs';
import {drawIriCircle,drawIriCandle} from '../src/iri-dream-art.mjs';
import {twilightActorRole} from '../src/twilight-reality-art.mjs';
const world=()=>{const g={trainTest:{design:{wildLands:true},time:0},time:0,players:[],persist(){this.saved=(this.saved||0)+1;}};const geom=iriDreamGeometry(g);const p={id:1,device:'one',hp:100,equipment:{},inventory:[],...geom.primary};g.players=[p];brinebellState(g);return {g,p,geom};};
test('ordinary Iri untouched until actual Void visit; permanently anchors both selves and preserves errands',()=>{
 const {g,p,geom}=world(),s=g.trainTest.brinebell; p.npcQuests={brinebell:{met:['iri'],errands:{iri:'active'}}};
 assert.equal(tickIriDream(g,s),false);assert.equal(iriDreamActors(g).length,0);
 g.trainTest.activeTwilightReality=true;p.twilightReality=true;p.x=geom.floor.x-20;
 assert.equal(tickIriDream(g,s),false);Object.assign(p,geom.primary);assert.equal(tickIriDream(g,s),true);assert.equal(g.saved,1);assert.equal(tickIriDream(g,s),false);
 assert.equal(iriDreamActors(g).length,2);assert.deepEqual(iriDreamActors(g)[0].appearance,iriDreamActors(g)[1].appearance);
 for(const pt of [geom.primary,geom.alternate,geom.candle])assert.equal(brinebellBlocked(g.trainTest.design,pt.x,pt.y,7),false);
 g.trainTest.activeTwilightReality=false;p.twilightReality=false;
 g.trainTest.brinebell=JSON.parse(JSON.stringify(s));assert.equal(iriDreamDiscovered(g),true);
 const iri=brinebellActors(g).find(a=>a.id==='brinebell_iri');assert.equal(iri.x,geom.primary.x);assert.match(brinebellSchedule(g,iri).activity,/dream candle/);
 p.ui={brinebell:'brinebell_iri'};assert.equal(validBrinebellDialogue(g,p),false);assert.equal(p.npcQuests.brinebell.errands.iri,'active');assert.equal(iriDreamActors(g).length,2);
});
test('story and relight convert precisely one item, owner-scoped, no duplicates',()=>{
 const {g,p,geom}=world();g.trainTest.activeTwilightReality=true;p.twilightReality=true;tickIriDream(g,g.trainTest.brinebell);
 assert.equal(interactIriDream(g,p),true);
 assert.match(iriDreamDialogueView(g,p).text,/candle/);iriDreamDialogueAction(g,p,'dream:story');assert.match(iriDreamDialogueView(g,p).text,/dreamed/);
 iriDreamDialogueAction(g,p,'dream:memories');assert.match(iriDreamDialogueView(g,p).text,/differences/);
 iriDreamDialogueAction(g,p,'dream:root');iriDreamDialogueAction(g,p,'dream:flame');assert.equal(iriDreamDialogueView(g,p).choices.some(c=>c.action==='dream:relight'),false);
 p.inventory=[{type:'lantern',qty:1,roll:'A',uid:'owned'}];iriDreamDialogueAction(g,p,'dream:relight');assert.deepEqual(p.inventory,[{type:'dreamember_lantern',qty:1,roll:'A',uid:'owned'}]); assert.equal(replaceLanternFlame(p),false);
 p.ui.ownerDevice='wrong';assert.equal(validIriDreamDialogue(g,p),false);iriDreamDialogueAction(g,p,'dream:root');assert.equal(p.ui,null);
 Object.assign(p,geom.alternate);assert.equal(interactIriDream(g,p),true);iriDreamDialogueAction(g,p,'dream:leaving');assert.match(iriDreamDialogueView(g,p).text,/drifting away/);
 assert.equal(itemKind('dreamember_lantern'),'lantern');assert.deepEqual(ITEMS.dreamember_lantern.fire,ITEMS.lantern.fire);
});
test('held lantern radius respects submersion, realm, clip and actor suppression',()=>{
 const {g,p,geom}=world();g.trainTest.activeTwilightReality=true;p.twilightReality=true;
 p.equipment.hand2='dreamember_lantern';assert.equal(heldDreamember(p),true);
 const sources=dreamRealmSources(g);assert.ok(sources.some(s=>s.kind==='lantern'&&s.radius===150));assert.ok(sources.some(s=>s.kind==='candle'));
 const ctx={canvas:{}};const view={canvas:ctx.canvas,players:new Set([p.id]),monsters:new Set(),dreamLights:sources};
 assert.equal(twilightActorRole(view,ctx,p),'');assert.equal(twilightActorRole(view,ctx,{id:5,x:p.x+1000,y:p.y}),'resident');
 p.swimming=true;p.diveDepth=.5;assert.equal(heldDreamember(p),false);assert.equal(dreamRealmSources(g).some(s=>s.kind==='lantern'),false);
 p.twilightReality=false;g.trainTest.activeTwilightReality=false;assert.equal(dreamRealmSources(g).length,0);
 assert.equal(dreamClearAt([{x:0,y:0,radius:80,clip:{x:0,y:0,w:40,h:40}}],-5,5),false);
});
test('native Canvas compositing restores original pixels inside union, clips edges and preserves outside',()=>{
 const require=createRequire(import.meta.url);let canvas;try{canvas=require('@napi-rs/canvas');}catch{try{canvas=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');}catch{const electron=require('electron'),p=spawnSync(electron,['--mute-audio','tests/iri-dream-canvas-native.cjs'],{encoding:'utf8',timeout:45000});assert.equal(p.status,0,p.stdout+' '+p.stderr);return;}}
 const {createCanvas}=canvas;globalThis.document={createElement:()=>createCanvas(1,1)};
 const raw=createCanvas(320,200),out=createCanvas(320,200),r=raw.getContext('2d'),c=out.getContext('2d');
 r.fillStyle='#60a040';r.fillRect(0,0,320,200);c.fillStyle='#402070';c.fillRect(0,0,320,200);
 const lights=visibleDreamLights({x:0,y:0,zoom:1},320,200,[{x:-60,y:0,radius:60,kind:'lantern'},{x:0,y:0,radius:60,kind:'lantern'},{x:115,y:0,radius:55,kind:'candle',clip:{x:90,y:-30,w:80,h:60}}]);
 const renderer={ctx:c};restoreDreamScene(renderer,raw,lights,320,200,0);
 const px=(x,y)=>Array.from(c.getImageData(x,y,1,1).data);
 assert.deepEqual(px(100,100),[96,160,64,255]);assert.deepEqual(px(130,100),[96,160,64,255]);assert.deepEqual(px(10,10),[64,32,112,255]);assert.deepEqual(px(275,100),[96,160,64,255]);assert.deepEqual(px(235,100),[64,32,112,255]);
 drawDreamRefraction(c,lights,0);drawIriCircle(c,{candle:{x:100,y:100}},0);drawIriCandle(c,{candle:{x:100,y:100}},0);
 assert.equal(visibleDreamLights({x:1000,y:1000,zoom:1},160,100,[{x:0,y:0,radius:100}]).length,0);
});
