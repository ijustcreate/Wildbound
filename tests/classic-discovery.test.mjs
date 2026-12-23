import test from 'node:test';
import assert from 'node:assert/strict';
import {Profiles} from '../src/profiles.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsTravel,wildLandsGround,wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {onCourt} from '../src/maple-court.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {classicDestination,canStartClassic,knownClassicAreas,unlockClassicArea,unlockClassicParty,markWildboundPorted,characterWildsUnlocked,classicAreaFromBiome,CLASSIC_AREAS,tickClassicWildLandsDiscovery} from '../src/classic-discovery.mjs';
import {wildsUnlocked,lobbyWildsChoice} from '../src/expedition-menu.mjs';

function party(count=2){
 const g=new Game(()=>.1,{deferWorld:true}),profiles=new Profiles();
 profiles.save=async()=>{};
 for(let i=0;i<count;i++){
  const p=g.addPlayer(i?'pad:0':'keyboard');profiles.assign(p,profiles.create('Explorer '+i));
 }
 g.persist=()=>profiles.capture(g);g.onSound=()=>{};
 return {g,profiles,p:g.players[0],q:g.players[1]};
}
function step(g,n,inputs={}){for(let i=0;i<n;i++)g.update(.05,inputs);}
function roll(g,device,d1,d2){
 if(onCourt(g.trainTest)){
  g.update(.05,{[device]:{interact:true}});g.update(.05,{});
  for(const p of g.players)if(p.device!==device)g.update(.05,{[p.device]:{interact:true}});
 }
 const seed=[(d1-.5)/6,(d2-.5)/6,.2,.15,.1,.16,.1,.1];
 g.random=()=>seed.shift()??.1;
 g.update(.05,{[device]:{interact:true}});g.update(.05,{});
}
test('fresh party only has Wildbound; Classic random never bypasses the locks and a qualified party can share an actually started map',()=>{
 const {g,p,q,profiles}=party();
 assert.equal(wildsUnlocked(g),false);
 assert.equal(g.players.every(p=>knownClassicAreas(p).length===0),true);
 for(const area of [...Object.keys(CLASSIC_AREAS),'random'])assert.equal(canStartClassic(g.players,area),false);
 g.wildsChoice=null;g.environment='forest';assert.equal(lobbyWildsChoice(g),'final');
 assert.ok(unlockClassicArea(p,'forest'));assert.ok(unlockClassicArea(p,'ice'));
 assert.equal(lobbyWildsChoice(g),null);assert.equal(canStartClassic(g.players,'ice'),true);
 assert.equal(canStartClassic(g.players,'desert'),false);
 for(let seed=0;seed<100;seed++)assert.ok(['forest','ice'].includes(classicDestination(g.players,'random',seed)));
 assert.deepEqual(knownClassicAreas(q),[]); // selection alone isn't a visit
 g.environment=classicDestination(g.players,'ice',42);assert.ok(g.start());assert.equal(g.generatedEnvironment,'ice');
 unlockClassicParty(g,g.generatedEnvironment);profiles.capture(g);
 assert.deepEqual(knownClassicAreas(q),['ice']);assert.deepEqual(knownClassicAreas(profiles.data.heroes[1]),['ice']);
 g.players[0].lobbyDisconnected=true;assert.equal(canStartClassic(g.players,'forest'),false);
});
test('Wilds unlocks individually only after actual board portal entry, then after Follow portal; profile/checkpoint restores survive',()=>{
 const {g,p,q,profiles}=party();
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok);
 const t=g.trainTest,b=wildHomesteadBoardTable(t.design);
 Object.assign(p,{x:b.x+32,y:b.y+56});Object.assign(q,{x:b.x+106,y:b.y+56});g.eventDuration=1;
 step(g,3);
 assert.equal(characterWildsUnlocked(p),false);assert.equal(characterWildsUnlocked(q),false);
 assert.deepEqual(knownClassicAreas(p),[]);
 roll(g,p.device,2,3);step(g,51);
 assert.equal(t.finalGame.opened,false);assert.equal(characterWildsUnlocked(p),false);
 step(g,66);assert.equal(t.finalGame.opened,true);
 assert.ok(characterWildsUnlocked(p));assert.equal(characterWildsUnlocked(q),false);assert.equal(wildsUnlocked(g),false);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+24});
 step(g,1,{[q.device]:{portal:true}});step(g,17);
 assert.ok(characterWildsUnlocked(q));assert.ok(wildsUnlocked(g));
 profiles.capture(g);const copy=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(wildsUnlocked(copy));
 const next=new Profiles();next.data=JSON.parse(JSON.stringify(profiles.data));next.save=async()=>{};
 next.assign(p,next.data.heroes[0]);assert.ok(characterWildsUnlocked(p));
 // A pre-discovery checkpoint cannot erase a later durable discovery.
 p.field.classicAreas=[];p.field.wildboundPorted=false;next.reconcileCheckpoint(g);
 assert.ok(characterWildsUnlocked(p));
});
test('actual Wilds exploration discovers forest and ice separately, notifications are once per character, and other regions remain locked',()=>{
 const {g,p,q}=party();
 markWildboundPorted(p);markWildboundPorted(q);
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true}).ok);
 assert.ok(wildLandsTravel(g,'east').ok);
 // Keep the second explorer at Homestead to prove per-character rather than shared exploration.
 Object.assign(q,{x:8000,y:7780});
 step(g,21);
 assert.ok(knownClassicAreas(p).includes('forest'), JSON.stringify(knownClassicAreas(p)));
 assert.equal(knownClassicAreas(q).includes('forest'),false);
 const first=g.effects.filter(e=>e.text==='Classic unlocked: Forest').length;
 assert.equal(first,1);
 step(g,10);assert.equal(g.effects.filter(e=>e.text==='Classic unlocked: Forest').length,1);
 assert.ok(wildLandsTravel(g,'ice').ok);
 Object.assign(q,{x:8000,y:7780});
 step(g,21);
 assert.ok(knownClassicAreas(p).includes('ice'), JSON.stringify(knownClassicAreas(p)));
 assert.equal(knownClassicAreas(q).includes('ice'),false);
 assert.equal(canStartClassic(g.players,'desert'),false);
 assert.equal(classicAreaFromBiome('jungle',null),'temple');
 assert.equal(classicAreaFromBiome('forest','diagon'),null);
 assert.equal(classicAreaFromBiome(null,'caverns'),'caverns');
 assert.equal(classicAreaFromBiome(null,'shadow'),'shadow');
});
test('completed Wildbound is independently sufficient; old save reconciliation merges monotonic discoveries in both directions',()=>{
 const {g,p,profiles}=party(1),hero=profiles.data.heroes[0];
 hero.wildboundWon=true;profiles.assign(p,hero);assert.ok(wildsUnlocked(g));
 hero.field.classicAreas=['forest'];p.field.classicAreas=['ice'];p.field.wildboundPorted=true;
 hero.revision=Date.now()+100;profiles.reconcileCheckpoint(g);
 assert.deepEqual(new Set(knownClassicAreas(p)),new Set(['forest','ice']));
 assert.equal(p.field.wildboundPorted,true);
 profiles.capture(g);assert.deepEqual(new Set(knownClassicAreas(hero,p)),new Set(['forest','ice']));
});

test('region discovery persists exactly once, never for a blip at a boundary, train riders or preview runs',()=>{
 const {g,p}=party(1);let saves=0;g.persist=()=>saves++;
 g.trainTest={time:0,persistent:true,design:{wildLands:true}};
 const t=g.trainTest;let ground='forest';const scan=()=>tickClassicWildLandsDiscovery(g,{ground:()=>ground,surface:()=> 'grass'});
 p.x=100;p.y=100;
 for(const [time,biome] of [[0,'forest'],[.25,'ice'],[.5,'forest'],[.75,'ice']]){t.time=time;ground=biome;scan();}
 assert.equal(saves,0);assert.deepEqual(knownClassicAreas(p),[]);
 p.trainRide={};for(let i=4;i<10;i++){t.time=i*.25;ground='ice';scan();}assert.equal(saves,0);
 p.trainRide=null;
 for(let i=10;i<40;i++){t.time=i*.25;ground='ice';scan();}
 assert.equal(saves,1);assert.deepEqual(knownClassicAreas(p),['ice']);
 assert.equal(g.effects.filter(e=>e.text==='Classic unlocked: Ice').length,1);
 t.persistent=false;
 for(let i=40;i<60;i++){t.time=i*.25;ground='desert';scan();}
 assert.equal(saves,1);assert.deepEqual(knownClassicAreas(p),['ice']);
});
