import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {
  hogwartsPortraitFrames,hogwartsPortraitOccupancy,hogwartsPortraitStand,hogwartsPortraitSubjects,
  nearbyHogwartsPortrait,hogwartsPortraitStage,hogwartsPortraitExchange,
} from '../src/hogwarts-portraits.mjs';
import {hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {BELLKEEPERS_LOFT,MOVING_GALLERY,movingStairsLandingAt} from '../src/hogwarts-moving-stairs.mjs';
import {PIRATE_CREW} from '../src/pirate-crew-data.mjs';
import {WIZARD_CARDS} from '../src/wizard-cards.mjs';

const floors=['hogwarts-floor-1','hogwarts-floor-2','hogwarts-floor-3','hogwarts-b1','hogwarts-b2',MOVING_GALLERY,BELLKEEPERS_LOFT];
const allFrames=floors.flatMap(hogwartsPortraitFrames);
const frame=id=>allFrames.find(painting=>painting.id===id);
const occupants=(time,painting)=>hogwartsPortraitOccupancy({time},painting).map(sitter=>sitter.profile.id);

test('every level has seated paintings and moving gallery paintings are above the fixed landings',()=>{
  assert.equal(allFrames.length,54);
  for(const floor of floors){
    const pictures=hogwartsPortraitFrames(floor);
    assert.ok(pictures.length>=2,floor);
    for(const picture of pictures){
      const stand=hogwartsPortraitStand({},picture);
      assert.ok(stand,`Clear stand next to ${picture.id}`);
      if(floor===MOVING_GALLERY)assert.ok(movingStairsLandingAt(stand.x,stand.y,8));
      for(const other of pictures){
        if(other===picture)continue;
        const apart=Math.abs(other.x-picture.x)>=(other.width+picture.width)/2+2 ||
          picture.y-picture.height>=other.y+2 || other.y-other.height>=picture.y+2;
        assert.ok(apart,`Separate wall mounts for ${picture.id} and ${other.id}`);
      }
    }
  }
  assert.equal(hogwartsPortraitSubjects({},MOVING_GALLERY,{left:72,right:240,top:370,bottom:456}).length,2);
});

test('story portraits keep native costumes, distinct portrait compositions and individual stage activity',()=>{
  const stories=allFrames.filter(picture=>picture.composition);
  const profiles=new Map(stories.flatMap(picture=>picture.home.map(profile=>[profile.id,profile])));
  assert.ok(stories.filter(picture=>picture.composition==='bust').length>=8);
  assert.ok(stories.filter(picture=>picture.composition==='scene').length>=20);
  assert.equal(profiles.get('robin').greyhavenCostume,'robin');
  assert.deepEqual(profiles.get('hook').equipment,PIRATE_CREW.find(crew=>crew.key==='hook').equipment);
  for(const card of WIZARD_CARDS)assert.deepEqual(profiles.get(card.id).equipment,card.equipment);
  assert.equal(profiles.get('scooby').portraitForm,'dog');
  assert.equal(profiles.get('buckbeak').topic,null);
  const robin=frame('greenwood-robin'),peter=frame('peter-lagoon'),ship=frame('hook-quarterdeck');
  const poses=(picture,id,fn)=>Array.from({length:180},(_,i)=>i/10).some(time=>
    hogwartsPortraitStage({time},picture).some(sitter=>sitter.profile.id===id&&fn(sitter)));
  assert.ok(poses(robin,'robin',sitter=>sitter.action==='bow'));
  assert.ok(poses(peter,'peter',sitter=>sitter.rise>2));
  assert.ok(occupants(19,ship).includes('peter'));
  assert.ok(occupants(19,peter).includes('nell'));
  assert.ok(occupants(38,peter).includes('peter'));
  assert.ok(Array.from({length:15},(_,i)=>i+16).some(time=>hogwartsPortraitExchange({time},ship)?.id==='peter'));
});

test('a visiting portrait sitter can be selected from the host conversation and replies to the current scene',()=>{
  const g=new Game(()=>.37,{deferWorld:true});
  g.addPlayer('keyboard','Moss');g.phase='play';g.openingBoard=false;g.persist=()=>{};
  enterWildLands(g,{persistent:true});
  g.trainTest.design.activeRoom='hogwarts-floor-1';g.time=19;
  const p=g.players[0],ship=frame('hook-quarterdeck');
  Object.assign(p,hogwartsWorldPoint(hogwartsPortraitStand(g,ship)));
  assert.equal(trainInteraction(g,p,[]),true);
  const initial=npcDialogueView(g,p);
  assert.ok(['Captain Hook','Peter Pan'].includes(initial.npc.name));
  const select=id=>{
    const current=npcDialogueView(g,p);
    if(p.ui.sitterId!==id){
      const choice=current.choices.findIndex(option=>option.action===`sitter:${id}`);
      assert.ok(choice>=0);
      g.inventoryAction(p,`choice:${choice}`);
    }
    assert.ok(current.choices.some(choice=>choice.action.startsWith('sitter:')));
  };
  select('hook');
  select('peter');
  assert.equal(npcDialogueView(g,p).npc.name,'Peter Pan');
  assert.match(npcDialogueView(g,p).text,/bell rope/);
  g.time=40;
  assert.ok(hogwartsPortraitOccupancy(g,ship).find(sitter=>sitter.profile.id==='peter').talking);
  g.inventoryAction(p,'close');
  assert.ok(occupants(40,frame('peter-lagoon')).includes('peter'));
});

test('frames keep an occupant while a sitter visits another painting and returns',()=>{
  const west=frame('gallery-mara'),middle=frame('gallery-alder');
  assert.ok(occupants(2,west).includes('mara'));
  assert.ok(!occupants(2,middle).includes('mara'));
  assert.ok(occupants(30,west).includes('beatrice'));
  assert.ok(!occupants(30,west).includes('mara'));
  assert.ok(occupants(30,middle).includes('mara'));
  assert.ok(occupants(30,middle).includes('alder'));
  assert.ok(occupants(46,west).includes('mara'));
  for(let time=0;time<384;time++){
    const populated=allFrames.map(painting=>occupants(time,painting));
    assert.ok(populated.every(sitters=>sitters.length>0));
    assert.equal(new Set(populated.flat()).size,populated.flat().length);
  }
});

test('normal Interact opens the portrait with owned dialogue, optional topics and a stable speaking sitter',()=>{
  const g=new Game(()=>.37,{deferWorld:true});
  g.addPlayer('keyboard','Moss');g.addPlayer('pad:1','Fern');
  const [hero,other]=g.players;
  g.phase='play';g.openingBoard=false;g.persist=()=>{};
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  g.trainTest.design.activeRoom=MOVING_GALLERY;
  g.time=2;
  Object.assign(hero,hogwartsWorldPoint(hogwartsPortraitStand(g,frame('gallery-mara'))));
  Object.assign(other,hogwartsWorldPoint({x:928,y:167}));
  assert.match(trainPrompt(g,hero),/TALK TO MARA MORNINGSIDE/);
  assert.equal(trainInteraction(g,hero,[]),true);
  assert.equal(hero.ui.hogwartsPortrait,'gallery-mara');
  assert.equal(hero.ui.ownerDevice,'keyboard');
  assert.ok(!other.ui);
  assert.equal(npcDialogueView(g,hero).npc.name,'Mara Morningside');
  g.inventoryAction(hero,'use');
  assert.match(npcDialogueView(g,hero).text,/Alder’s frame/);
  g.time=30;
  assert.ok(hogwartsPortraitOccupancy(g,frame('gallery-mara')).some(sitter=>sitter.profile.id==='mara'&&sitter.talking));
  g.inventoryAction(hero,'close');
  assert.equal(hero.ui,null);
  assert.equal(nearbyHogwartsPortrait(g,hero),null);
  const visit=hogwartsPortraitOccupancy(g,frame('gallery-alder')).find(sitter=>sitter.profile.id==='mara');
  assert.ok(visit&&!visit.talking);
});
