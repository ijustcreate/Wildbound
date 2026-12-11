import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {BACKPACK_SLOTS,give} from '../src/items.mjs';
import {hunterPets,restoreHunterPet,tickHunterPets} from '../src/hunter-pets.mjs';
import {canSpellHeal} from '../src/healing-magic.mjs';
import {tickFollowerAttack} from '../src/follower-attacks.mjs';
import {MYSTERY_DOG_RIG,mysteryDogVisualActor,sampleMysteryDogPose} from '../src/mystery-dog-motion.mjs';
import {ownsScooby,recruitScooby,transferPreviewScooby,useScoobyWhistle} from '../src/scooby-pet.mjs';
import {tickSwimming} from '../src/swimming.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stationOwlFor,tickStationOwls} from '../src/station-owls.mjs';

const snack = 'scooby_snack', whistle = 'scooby_whistle';
const has = (p,type) => p.inventory.some(item => item?.type === type);
function fixture() {
  const p = {id:1,profileId:'hero',hp:90,x:200,y:200,faceX:1,faceY:0,inventory:[],npcQuests:{},ui:{}};
  const g = {
    time:0, nextId:100, players:[p], enemies:[], effects:[], traps:[],
    blocked:() => false, projectileBlocked:() => false,
    moveActor(actor,dx,dy) {actor.x+=dx; actor.y+=dy; return Math.hypot(dx,dy);},
    onSound(){}, persist(){},
  };
  assert.equal(give(p.inventory,snack),true);
  return {p,g};
}

test('Scooby recruitment exchanges one snack atomically, even with a full backpack',() => {
  const {p,g} = fixture();
  for (let i=1; i<BACKPACK_SLOTS; i++) p.inventory.push({type:'stick',qty:1});
  const before = structuredClone(p.inventory);
  g.blocked=() => true;
  assert.equal(recruitScooby(g,p),false);
  assert.deepEqual(p.inventory,before);
  assert.equal(ownsScooby(p),false);
  assert.match(p.ui.notice,/clear ground/);

  g.blocked=() => false;
  assert.equal(recruitScooby(g,p),true);
  assert.equal(has(p,snack),false);
  assert.equal(has(p,whistle),true);
  assert.equal(p.inventory.filter(Boolean).length,BACKPACK_SLOTS);
  assert.equal(p.scoobyPet.owner,p.id);
  assert.equal(p.scoobyPet.faction,'ally');
  assert.equal(recruitScooby(g,p),false);
  assert.deepEqual(hunterPets(g),[p.scoobyPet]);
});

test('Scooby follows, bites nearby hostiles and uses the full native bite pose',() => {
  const {p,g} = fixture();
  recruitScooby(g,p);
  const pet=p.scoobyPet;
  p.x += 100;
  const beforeFollow=Math.hypot(p.x-pet.x,p.y-pet.y);
  tickHunterPets(g,.1);
  assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y) < beforeFollow);
  assert.equal(pet.moving,true);
  assert.equal(canSpellHeal(g,p,pet),true);

  const foe={id:6,kind:'skeleton',faction:'enemy',x:pet.x+15,y:pet.y,hp:100};
  const otherDeck={...foe,id:7,pirateRide:{shipId:'ship',level:'hold'}};
  g.enemies.push(otherDeck,foe);
  tickHunterPets(g,.1);
  assert.equal(otherDeck.hp,100);
  assert.ok(foe.hp < 100);
  assert.equal(foe.killedBy,p.id);
  assert.equal(pet.attack,.34);
  const start=sampleMysteryDogPose(mysteryDogVisualActor(pet),0);
  tickHunterPets(g,.14);
  const midway=mysteryDogVisualActor(pet);
  assert.equal(midway.animationAction,'bite');
  assert.ok(midway.playerFrame>0);
  assert.ok(sampleMysteryDogPose(midway,30).head[1] > start.head[1]+6);

  const footwork=new Set();
  for(let i=0;i<130;i++){
    g.time+=.02;
    tickHunterPets(g,.02);
    const action=mysteryDogVisualActor(pet).animationAction;
    if(action.startsWith('strafe')||action==='walk_backwards'){
      footwork.add(action);
      const gap=Math.hypot(foe.x-pet.x,foe.y-pet.y);
      assert.ok(pet.faceX*(foe.x-pet.x)+pet.faceY*(foe.y-pet.y)>gap*.999);
    }
  }
  assert.deepEqual(footwork,new Set(['walk_backwards','strafe_left','strafe_right']));
});

test('Scooby selects his full movement and expressive poses during normal companion actions',() => {
  const {p,g} = fixture();
  assert.ok(recruitScooby(g,p));
  const pet = p.scoobyPet;
  const choose = (extra,ownerDistance=45) => mysteryDogVisualActor({...pet,...extra},{ownerDistance});
  assert.equal(choose({}).animationAction,'eat');
  assert.equal(choose({heartTime:2}).animationAction,'wag');
  assert.equal(choose({heartTime:0}).animationAction,'idle');
  assert.equal(choose({heartTime:0,ownerIdle:6}).animationAction,'sit');

  const movement = {moving:true,step:5};
  const gaits = [choose({...movement,locomotionSpeed:78}),
    choose({...movement,locomotionSpeed:150}),choose({...movement,locomotionSpeed:150},128)];
  assert.deepEqual(gaits.map(actor=>actor.animationAction),['walk','trot','run']);
  for (const actor of gaits) {
    const {length} = MYSTERY_DOG_RIG.clips[actor.animationAction];
    assert.ok(Math.abs(actor.playerFrame/length - movement.step/(.13*90)) < 1e-10);
  }

  const jump = choose({jumpHeight:15,jumpAge:.2,moving:true});
  assert.equal(jump.animationAction,'jump');
  assert.ok(jump.playerFrame > 0);
  const hop = choose({jumpHeight:25,trainPetHop:{progress:.5},moving:true});
  assert.equal(hop.animationAction,'jump');
  assert.equal(hop.poseTime,.5);
  assert.notDeepEqual(sampleMysteryDogPose(hop,30).frontPawL,
    sampleMysteryDogPose({...hop,poseTime:0},30).frontPawL);

  assert.equal(choose({hit:.1,moving:true}).animationAction,'hurt');
  const downed = choose({hp:0,downedRemaining:59,hit:.1});
  assert.equal(downed.animationAction,'downed');
  assert.equal(downed.poseTime,1);
  assert.ok(sampleMysteryDogPose(downed).chest[2] < 7);
});

test('Scooby paddles or steps sideways and backwards while still facing his target',() => {
  const choose = (moveX,moveY,swimming=false,moving=true,faceX=0,faceY=1) => mysteryDogVisualActor({
    kind:'scooby_doo',hunterPet:true,hp:100,faceX,faceY,moveX,moveY,swimming,moving,step:2.9,
  });
  assert.equal(choose(-1,0).animationAction,'strafe_left');
  assert.equal(choose(1,0).animationAction,'strafe_right');
  assert.equal(choose(0,-1).animationAction,'walk_backwards');
  assert.equal(choose(0,-1,false,true,1,0).animationAction,'strafe_right');
  assert.equal(choose(0,1,true).animationAction,'swim');
  assert.equal(choose(0,1,true,false).animationAction,'swim_idle');
  assert.equal(choose(0,-1,true).animationAction,'swim_backwards');
  assert.equal(choose(-1,0,true).animationAction,'swim_left');
  assert.equal(choose(1,0,true).animationAction,'swim_right');

  for (const [left,right] of [[choose(-1,0),choose(1,0)],[choose(-1,0,true),choose(1,0,true)]]) {
    assert.ok(left.playerFrame > 0);
    assert.ok(sampleMysteryDogPose(left).chest[0] < sampleMysteryDogPose(right).chest[0]);
    assert.deepEqual([left.faceX,left.faceY],[right.faceX,right.faceY]);
  }
});

function recruitedGame() {
  const game=new Game(() => .5,{deferWorld:true});
  const player=game.addPlayer('keyboard');
  Object.assign(game,{phase:'play',openingBoard:false,scenery:[],generatedEnvironment:'forest',terrain:Array(2500).fill('grass')});
  Object.assign(player,{x:340,y:360,faceX:1,faceY:0});
  give(player.inventory,snack);
  assert.ok(recruitScooby(game,player));
  return {game,player,pet:player.scoobyPet};
}

test('RB-controlled Scooby completes a real jump and lands in the player update',() => {
  const {game,player,pet}=recruitedGame();
  game.update(.02,{keyboard:{controlCycle:true,jump:true}});
  assert.equal(player.controlledFollowerId,pet.id);
  assert.ok(pet.jumpHeight > 1);
  assert.equal(mysteryDogVisualActor(pet).animationAction,'jump');
  assert.ok(mysteryDogVisualActor(pet).playerFrame > 0);
  for(let frame=0;frame<50;frame++) game.update(.02,{keyboard:{}});
  assert.equal(pet.jumpHeight,0);
  assert.equal(player.jumpHeight,0);
});

test('RB-controlled Scooby bites once in his facing direction and credits his owner',() => {
  const {game,player,pet}=recruitedGame();
  game.update(.02,{keyboard:{controlCycle:true}});
  Object.assign(player,{faceX:1,faceY:0});
  const foe={id:6,kind:'skeleton',faction:'enemy',x:pet.x+20,y:pet.y,hp:100};
  const otherDeck={...foe,id:7,x:pet.x+12,pirateRide:{shipId:'ship',level:'hold'}};
  game.enemies.push(otherDeck,foe);

  assert.equal(game.attack(player),true);
  const ready=mysteryDogVisualActor(pet);
  assert.equal(ready.animationAction,'bite');
  assert.equal(ready.poseTime,0);
  tickFollowerAttack(game,pet,.08);
  assert.ok(mysteryDogVisualActor(pet).poseTime > ready.poseTime);
  assert.equal(foe.hp,100);
  assert.equal(game.attack(player),true);
  tickFollowerAttack(game,pet,.09);
  const contact=mysteryDogVisualActor(pet);
  assert.ok(contact.poseTime > .5);
  assert.ok(foe.hp < 100);
  assert.equal(foe.killedBy,player.id);
  assert.equal(otherDeck.hp,100);
  const health=foe.hp;
  tickFollowerAttack(game,pet,.1);
  assert.ok(mysteryDogVisualActor(pet).poseTime > contact.poseTime);
  tickFollowerAttack(game,pet,.2);
  assert.equal(pet.controlledAttack,undefined);
  assert.equal(foe.hp,health);
});

test('the whistle honors the shared active slot and preserves Scooby across profile reload',() => {
  const {p,g} = fixture();
  recruitScooby(g,p);
  const original=p.scoobyPet;
  const hunter=p.hunterPet={kind:'wolf',x:175,y:200,hp:100,maxHp:120};
  useScoobyWhistle(g,p);
  assert.deepEqual(hunterPets(g),[hunter]);
  assert.equal(p.npcQuests.scoobyPet.active,false);

  useScoobyWhistle(g,p);
  assert.deepEqual(hunterPets(g),[hunter]);
  assert.equal(p.npcQuests.scoobyPet.active,false);
  delete p.hunterPet;
  useScoobyWhistle(g,p);
  assert.notEqual(p.scoobyPet.id,original.id);
  assert.equal(hunterPets(g).length,1);
  const reloaded=JSON.parse(JSON.stringify(p));
  delete reloaded.scoobyPet;
  g.players=[reloaded];
  tickHunterPets(g,0);
  assert.equal(ownsScooby(reloaded),true);
  assert.equal(has(reloaded,whistle),true);
  assert.equal(reloaded.scoobyPet.owner,reloaded.id);
  assert.equal(hunterPets(g).filter(pet=>pet.kind==='scooby_doo').length,1);
});

test('Scooby follows around solid rocks and stops on clear ground beside his owner',() => {
  for (const {rock,x,y,ownerX,ownerY} of [
    {rock:{size:32,x:224,y:215},x:200,y:208,ownerX:360,ownerY:228},
    {rock:{size:64,x:240,y:216},x:200,y:200,ownerX:280,ownerY:220},
  ]) {
    const g = new Game(() => .5,{deferWorld:true});
    const p = g.addPlayer('keyboard');
    g.phase = 'won';
    g.generatedEnvironment = 'forest';
    g.scenery = [{kind:'rock',procedural:true,...rock}];
    Object.assign(p,{x,y,faceX:1,faceY:0});
    give(p.inventory,snack);
    assert.ok(recruitScooby(g,p));
    const pet = p.scoobyPet;
    Object.assign(p,{x:ownerX,y:ownerY});
    for (let i = 0; i < 150; i++) {
      const before = {x:pet.x,y:pet.y};
      g.time += .02;
      tickHunterPets(g,.02);
      assert.ok(!g.blocked(pet.x,pet.y,8,false,false,false,0),'rock remains solid');
      assert.ok(Math.hypot(pet.x-before.x,pet.y-before.y) <= 3.01,'dog walks around the rock');
    }
    assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y) < 55,`dog reaches his owner past a ${rock.size}px rock`);
    assert.equal(pet.moving,false);
  }
});

test('train preview carry-back transfers the bond and whistle exactly once',() => {
  const {p,g} = fixture();
  const original=structuredClone(p);
  for (let i=1; i<BACKPACK_SLOTS; i++) original.inventory.push({type:'stick',qty:1});
  recruitScooby(g,p);
  const t={returnPlayers:[original]};
  assert.equal(transferPreviewScooby(g,t),true);
  assert.equal(ownsScooby(original),true);
  assert.equal(has(original,snack),false);
  assert.equal(has(original,whistle),true);
  assert.equal(transferPreviewScooby(g,t),false);
  assert.equal(original.inventory.filter(item=>item?.type===whistle).length,1);
});

test('Scooby follows a swimmer around solid rocks, under a bridge, and back onto land',() => {
  const g = new Game(() => .5,{deferWorld:true});
  const p = g.addPlayer('keyboard');
  g.phase = 'play';
  g.generatedEnvironment = 'forest';
  g.terrain = Array(2500).fill('grass');
  for (let y = 7; y <= 16; y++) for (let x = 10; x <= 15; x++) g.terrain[y*50+x] = x === 13 ? 'bridge' : 'water';
  g.scenery = [{kind:'rock',procedural:true,size:32,x:372,y:324}];
  Object.assign(p,{x:260,y:330,faceX:1,faceY:0});
  give(p.inventory,snack);
  assert.ok(recruitScooby(g,p));
  const pet = p.scoobyPet;
  let swimmingDistance = 0, wentUnderBridge = false;
  for (let i = 0; i < 200; i++) {
    const before = {x:pet.x,y:pet.y};
    g.time += .025;
    if(p.x < 600)g.moveActor(p,3.6,0);
    tickSwimming(g,p,{},.025);
    tickHunterPets(g,.025);
    assert.equal(g.blocked(pet.x,pet.y,8,false,true,false,0),false,'shore and submerged rocks remain solid');
    if(pet.swimming)swimmingDistance += Math.hypot(pet.x-before.x,pet.y-before.y);
    if(pet.underBridge && pet.swimming)wentUnderBridge = true;
  }
  assert.ok(p.x >= 600);
  assert.ok(swimmingDistance > 100);
  assert.equal(wentUnderBridge,true);
  assert.equal(pet.swimming,false);
  assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y)<55);
});

test('Scooby follows an explorer into deep Wild Lands water and back to the station bank',() => {
  const g = new Game(() => .5,{deferWorld:true});
  g.addPlayer('keyboard');
  g.phase = 'play';
  g.openingBoard = false;
  g.persist = () => {};
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  g.trainTest.preparing = false;
  const p = g.players[0];
  Object.assign(p,{x:7690,y:7900,faceX:0,faceY:1});
  give(p.inventory,snack);
  assert.ok(recruitScooby(g,p));
  const pet = p.scoobyPet;
  for (let i = 0; i < 100 && p.y < 8100; i++) g.update(.05,{keyboard:{y:1}});
  assert.ok(p.y >= 8100 && p.swimming);
  for (let i = 0; i < 30 && !pet.swimming; i++) g.update(.05,{});
  assert.equal(pet.swimming,true);
  assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y)<80);
  useScoobyWhistle(g,p);
  assert.equal(p.scoobyPet,undefined);
  useScoobyWhistle(g,p);
  assert.equal(p.scoobyPet.swimming,true);
  const recalled = p.scoobyPet;
  for (let i = 0; i < 100 && p.y > 7900; i++) g.update(.05,{keyboard:{y:-1}});
  assert.ok(p.y <= 7900 && !p.swimming);
  for (let i = 0; i < 40; i++) g.update(.05,{});
  assert.equal(recalled.swimming,false);
  assert.ok(Math.hypot(p.x-recalled.x,p.y-recalled.y)<60);
});

test('a ranger wolf, ritual tiger, and station owl have clear spots while Scooby is resting',() => {
  const g = new Game(() => .5,{deferWorld:true});
  const p = g.addPlayer('keyboard');
  g.phase = 'won';
  g.scenery = [{kind:'rock',procedural:true,size:64,x:542,y:514}];
  Object.assign(p,{x:500,y:500,faceX:1,faceY:0,equipment:{hand1:'ritual_dagger'}});
  give(p.inventory,snack);
  assert.ok(recruitScooby(g,p));
  p.hunterPet = Object.assign(restoreHunterPet({kind:'wolf'}),{x:465,y:500});
  p.npcQuests.snowy_owl = {active:true};
  for (let i = 0; i < 120; i++) {
    g.time += .025;
    tickHunterPets(g,.025);
    tickStationOwls(g,.025);
  }
  const owl = stationOwlFor(g,p);
  assert.equal(owl.owlPhase,'perch');
  assert.equal(g.blocked(542,500,8,false,false,false,0),true,'owl’s forward perch is obstructed');
  assert.equal(g.blocked(owl.x,owl.y,7,false,false,false,0),false);
  const pets = [...hunterPets(g),owl];
  assert.equal(pets.length,3);
  assert.equal(ownsScooby(p),true);
  assert.ok(!pets.includes(p.scoobyPet));
  for (const [i,pet] of pets.entries()) {
    assert.equal(pet.moving,false);
    assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y)<90);
    for (const other of pets.slice(i+1)) assert.ok(Math.hypot(pet.x-other.x,pet.y-other.y)>=28);
  }
});

