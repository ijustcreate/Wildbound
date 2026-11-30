import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {redwoodSkyBirds} from '../src/redwood-fauna-art.mjs';
import {ITEMS} from '../src/items.mjs';
import {
 REDWOOD_DECKS,REDWOOD_ELDER,REDWOOD_GUIDE,REDWOOD_HEIGHTS,REDWOOD_HOLLOWS,REDWOOD_LAKE,
 REDWOOD_MILL,REDWOOD_RELIC,REDWOOD_SHARDS,REDWOOD_SITE,REDWOOD_SPANS,REDWOOD_TRAILS,REDWOOD_TREES,
 redwoodBridgeThresholds,redwoodDeckAt,redwoodDockingDeck,redwoodGroundBlocked,redwoodHomeBlocked,
} from '../src/redwood-layout.mjs';
import {interactRedwoodQuest,redwoodSpeech} from '../src/redwood-quest.mjs';
import {
 moveRedwoodCanopy,redwoodCheckpointPlayer,redwoodGuideActor,redwoodTier,
 restoreRedwoodFooting,tickRedwoodGuide,
} from '../src/redwood-traversal.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction,trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsSurface,wildLandsTravel} from '../src/wild-lands-world.mjs';

function gameAt(point=REDWOOD_SITE.approach){
 const game=new Game(()=>.42,{deferWorld:true});
 game.addPlayer('keyboard','Explorer');
 game.phase='play';game.openingBoard=false;
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 game.trainTest.streamDisabled=true;
 const [player]=game.players;
 const {x,y,redwoodTier=0}=point;
 Object.assign(player,{x,y,redwoodTier,hp:100,equipment:{},jumpHeight:0,swimming:false});
 return {game,player,train:game.trainTest};
}

function advance(game,player,dx,dy,frames,winged=false){
 for(let frame=0;frame<frames;frame++){
  const moving=frame<16;
  moveRedwoodCanopy(game,player,{jump:winged||frame<14},{jump:frame>0},1/60,
   moving?dx:0,moving?dy:0,118);
 }
}

test('the signed ground approach lets explorers walk around the East Forest station to the first hollow',()=>{
 const {game,player}=gameAt();
 game.persist=()=>{};
 for(const point of REDWOOD_TRAILS[0].slice(2)){
  for(let step=0;step<100;step++){
   const dx=point.x-player.x,dy=point.y-player.y,remaining=Math.hypot(dx,dy);
   if(remaining<2)break;
   const advance=Math.min(2,remaining)/remaining;
   game.moveActor(player,dx*advance,dy*advance);
  }
  assert.ok(Math.hypot(point.x-player.x,point.y-player.y)<2,`reaches ${point.x}, ${point.y}`);
 }
 assert.match(trainPrompt(game,player),/CLIMB UP/);
 assert.ok(trainInteraction(game,player));
 assert.equal(player.redwoodTier,1);
});

test('all upper platforms and rope bridges connect the hollow and six authored shards',()=>{
 const {game,player,train}=gameAt();
 assert.ok(wildLandsTravel(game,REDWOOD_SITE.id).ok);
 assert.equal(wildLandsSurface(train.design,player.x,player.y),'grass');
 assert.equal(wildLandsSurface(train.design,REDWOOD_LAKE.waterX,REDWOOD_LAKE.waterY),'water');
 assert.ok(trainWorldBlocked(game,REDWOOD_MILL.x,REDWOOD_MILL.y));
 for(const tree of REDWOOD_TREES)assert.ok(redwoodGroundBlocked(tree.x,tree.y,7));
 for(const span of REDWOOD_SPANS)for(let i=0;i<10;i++){
  const t=i/10,x=span.a.x+(span.b.x-span.a.x)*t,y=span.a.y+(span.b.y-span.a.y)*t;
  assert.ok(redwoodDeckAt(span.tier,x,y),span.kind+' '+span.tier);
 }
 for(const span of REDWOOD_SPANS.filter(s=>s.kind==='bridge')){
  const thresholds=redwoodBridgeThresholds(span);
  assert.ok(thresholds[0]<thresholds[1]);
  for(const [index,t] of thresholds.entries()){
   const x=span.a.x+(span.b.x-span.a.x)*t,y=span.a.y+(span.b.y-span.a.y)*t;
   const dock=redwoodDockingDeck(span,index);
   assert.ok(dock,`Tier ${span.tier} bridge has a landing at end ${index}`);
   assert.equal(redwoodDeckAt(span.tier,x,y),dock);
   assert.ok(redwoodDeckAt(span.tier,x,y-3));
   assert.ok(redwoodDeckAt(span.tier,x,y+3));
  }
 }
 assert.equal(REDWOOD_DECKS.filter(deck=>deck.tier===4).length,2);
 for(const point of [...REDWOOD_SHARDS,REDWOOD_RELIC]){
  assert.ok(redwoodDeckAt(point.tier,point.x,point.y));
  assert.equal(redwoodHomeBlocked(point.tier,point.x,point.y,6),false);
 }
 for(const link of REDWOOD_HOLLOWS){
  Object.assign(player,link.a);
  assert.match(trainPrompt(game,player),/CLIMB UP/);
  assert.ok(trainInteraction(game,player));
  assert.equal(redwoodTier(train,player),link.upper);
  assert.equal(player.trainGround,REDWOOD_HEIGHTS[link.upper]);
 }
});

test('rail edges hold walkers, jumping descends to the next support, and wings preserve the tier',()=>{
 const {game,player,train}=gameAt({x:14865,y:4818,redwoodTier:2});
 const start={x:player.x,y:player.y};
 for(let frame=0;frame<40;frame++)moveRedwoodCanopy(game,player,{}, {},1/60,-1,0,118);
 assert.equal(redwoodTier(train,player),2);
 assert.ok(redwoodDeckAt(2,player.x,player.y,2));
 assert.ok(Math.abs(player.x-start.x)<20);

 Object.assign(player,start);
 advance(game,player,-1,0,8);
 assert.ok(player.redwoodFall,'jump crosses the railing');
 const saving=redwoodCheckpointPlayer(train,player);
 assert.equal(saving.redwoodTier,2);
 assert.ok(redwoodDeckAt(2,saving.x,saving.y,5));
 assert.equal(saving.redwoodFall,undefined);
 for(let frame=0;frame<52;frame++)moveRedwoodCanopy(game,player,{}, {jump:frame===0},1/60,0,0,118);
 assert.equal(redwoodTier(train,player),1,'lands on the lower branch before reaching the forest floor');
 assert.equal(player.trainVisualLift,REDWOOD_HEIGHTS[1]);
 assert.equal(player.jumpHeight,0);

 Object.assign(player,start,{redwoodTier:2,equipment:{shoulders:'succubus_wings'}});
 advance(game,player,-1,0,42,true);
 assert.equal(redwoodTier(train,player),2);
 assert.equal(redwoodDeckAt(2,player.x,player.y,2),false);
 assert.ok(player.wingHover);
 assert.equal(player.trainGround,REDWOOD_HEIGHTS[2]);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 const [saved]=restored.players;
 assert.equal(saved.redwoodTier,2);
 assert.equal(saved.wingHover,false);
 assert.ok(redwoodDeckAt(2,saved.x,saved.y,5));
 assert.ok(restoreRedwoodFooting(restored.trainTest,saved));
});

test('guide waits after each dash and resumes only when its explorer catches up',()=>{
 const {player,train}=gameAt();
 const [at,next]=REDWOOD_GUIDE;
 for(let frame=0;frame<120;frame++)tickRedwoodGuide(train,player,1/60);
 assert.equal(redwoodGuideActor(train,player).x,next.x,'first approach starts after entering the squirrel’s vicinity');
 for(let frame=0;frame<80;frame++)tickRedwoodGuide(train,player,1/60);
 assert.equal(redwoodGuideActor(train,player).x,next.x,'waits for the trailing explorer');
 Object.assign(player,next);
 tickRedwoodGuide(train,player,1/60);
 assert.equal(redwoodGuideActor(train,player).moving,true);
 assert.notEqual(at.x,next.x);
});

test('Elder Bracken forges one staff after six shards and the ancient mystic’s item',()=>{
 const {game,player}=gameAt({...REDWOOD_ELDER,redwoodTier:3});
 assert.ok(ITEMS.redwood_starfall_staff);
 assert.ok(trainInteraction(game,player));
 assert.match(redwoodSpeech(game,player).text,/Last night, six pieces/);
 for(const shard of REDWOOD_SHARDS){
  Object.assign(player,{x:shard.x,y:shard.y,redwoodTier:shard.tier});
  assert.ok(interactRedwoodQuest(game,player));
 }
 Object.assign(player,{x:REDWOOD_ELDER.x,y:REDWOOD_ELDER.y,redwoodTier:3});
 assert.ok(trainInteraction(game,player));
 assert.equal(player.inventory.filter(p=>p?.type==='redwood_star_crystal').length,1);
 Object.assign(player,{x:REDWOOD_RELIC.x,y:REDWOOD_RELIC.y,redwoodTier:4});
 assert.ok(trainInteraction(game,player));
 Object.assign(player,{x:REDWOOD_ELDER.x,y:REDWOOD_ELDER.y,redwoodTier:3});
 assert.ok(trainInteraction(game,player));
 assert.ok(trainInteraction(game,player));
 assert.equal(player.inventory.filter(p=>p?.type==='redwood_starfall_staff').length,1);
 assert.equal(player.inventory.some(p=>['redwood_mystic_staff','redwood_star_crystal'].includes(p?.type)),false);
 assert.equal(player.npcQuests.redwoodCanopy.phase,'complete');
});

test('the Lady claims one Excalibur reward only after the crown is worn and a backpack slot is free',()=>{
 const {game,player}=gameAt(REDWOOD_LAKE);
 assert.equal(trainPrompt(game,player).includes('LADY OF THE LAKE'),false);
 assert.equal(trainInteraction(game,player),false);
 player.equipment.head='arthur_crown';
 assert.match(trainPrompt(game,player),/LADY OF THE LAKE/);
 player.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 assert.ok(trainInteraction(game,player));
 assert.match(redwoodSpeech(game,player).text,/Make room/);
 assert.equal(player.npcQuests?.redwoodLady,undefined);
 player.inventory[7]=null;
 assert.ok(trainInteraction(game,player));
 assert.ok(trainInteraction(game,player));
 assert.equal(player.inventory.filter(item=>item?.type==='excalibur').length,1);
 assert.equal(player.equipment.head,'arthur_crown');
 assert.equal(player.npcQuests.redwoodLady.claimed,true);
});

test('overhead raptors move around the clearing and an ambient magical bird flies above the highest deck',()=>{
 const [raptor,magical]=redwoodSkyBirds(2),[later]=redwoodSkyBirds(5);
 assert.ok(raptor.height>REDWOOD_HEIGHTS[3]);
 assert.ok(Math.hypot(raptor.x-later.x,raptor.y-later.y)>45);
 assert.equal(raptor.magical,false);
 assert.equal(magical.magical,true);
 assert.ok(magical.height>REDWOOD_HEIGHTS[4]);
});
