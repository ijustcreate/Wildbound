import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {HOGWARTS_AMBIENCE,HOGWARTS_FOLEY,HARP_DURATION,fillHogwartsHarpsichord,hogwartsSpatial} from '../src/hogwarts-audio.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {hogwartsCastleRoomAt} from '../src/hogwarts-castle.mjs';
import {HOGWARTS_APPROACH,HOGWARTS_ESTATE} from '../src/wild-north-geography.mjs';
import {expeditionMusicLevel,levelMusicPair} from '../src/music.mjs';
import {worldAmbienceEmitters} from '../src/world-ambience.mjs';
import {CUES} from '../src/sound-bank.mjs';
import {GameAudio} from '../src/audio.mjs';
import {hogwartsTunnelWalkable} from '../src/hogwarts-tunnel.mjs';
import {DIVINATION_CLASSROOM,DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM} from '../src/hogwarts-divination-room.mjs';

const F1=HOGWARTS_GROUND_FLOOR,F2=HOGWARTS_SECOND_FLOOR,F3='hogwarts-floor-3';
const TUNNEL=HOGWARTS_TUNNEL_ROOM;
const plan=(x,y)=>hogwartsWorldPoint({x:x*2,y:y*2});
const player=(point,options)=>({...point,hp:100,room:null,...options});
const expedition=(activeRoom,p)=>({phase:'play',seed:1,environment:'forest',players:[p],trainTest:{design:{activeRoom,wildLands:true}}});

test('regional Hogwarts music retains the grounds until the explorer clears its boundary',()=>{
 const p=player(HOGWARTS_APPROACH),g=expedition(null,p),d=g.trainTest.design;
 const atGate=expeditionMusicLevel(g);
 assert.equal(levelMusicPair(atGate).calm.id,'the-forgotten-map');
 p.y=HOGWARTS_ESTATE.bottom+210;
 assert.equal(expeditionMusicLevel(g,atGate),atGate);
 assert.equal(expeditionMusicLevel(g),'forest');
 p.y=HOGWARTS_ESTATE.bottom+301;
 assert.equal(expeditionMusicLevel(g,atGate),'forest');
 for(const [floor,calm] of [[F1,'beneath-the-timber-rafters'],[F2,'beneath-the-timber-rafters'],[F3,'beneath-the-timber-rafters'],['hogwarts-b1','ancient-gate'],['hogwarts-b2','ancient-gate'],[TUNNEL,'ancient-gate']]){
  d.activeRoom=floor;
  const pair=levelMusicPair(expeditionMusicLevel(g));
  assert.equal(pair.calm.id,calm);
  assert.notEqual(pair.combat.id,pair.calm.id);
  assert.ok(existsSync(new URL(`../${pair.calm.file}`,import.meta.url)));
 }
 d.activeRoom='diagon';
 assert.equal(expeditionMusicLevel(g),'forest');
});

test('ambient and incidental source anchors match all thirteen requested blueprint rooms',()=>{
 const areas=new Set();
 for(const sound of [...HOGWARTS_AMBIENCE,...HOGWARTS_FOLEY]){
  if(sound.floor===TUNNEL||sound.floor===HOGWARTS_DIVINATION_ROOM)continue;
  const {x,y}=hogwartsLocalPoint(sound);
  assert.equal(hogwartsCastleRoomAt(sound.floor,x,y),sound.area,JSON.stringify(sound));
  if(sound.cue)assert.ok(CUES[sound.cue].files.every(file=>existsSync(new URL(`../${file}`,import.meta.url))));
  areas.add(`${sound.floor}:${sound.area}`);
 }
 assert.equal(areas.size,13);
 for(const floor of [F1,F2,F3,'hogwarts-b1','hogwarts-b2',TUNNEL]){
  const g=expedition(floor,player(plan(660,650)));
  assert.deepEqual(worldAmbienceEmitters(g,g.players),HOGWARTS_AMBIENCE.filter(e=>e.floor===floor));
 }
});

test('the Divination room keeps its spatial kettle and fire within the tower',()=>{
 const floor=HOGWARTS_DIVINATION_ROOM;
 const {hearth,sideboard}=DIVINATION_TOWER_MAP.furniture;
 const near=player(hogwartsWorldPoint({x:hearth.x,y:hearth.y+26}));
 const across=player(hogwartsWorldPoint({x:hearth.x+100,y:hearth.y+26}));
 const outside=player(hogwartsWorldPoint({x:hearth.x,y:hearth.y-28}));
 const g=expedition(floor,near);
 const emitters=worldAmbienceEmitters(g,g.players);
 assert.deepEqual(emitters.map(e=>e.kind),['hearth','steam']);
 assert.ok(emitters.every(e=>e.area===DIVINATION_CLASSROOM));
 const [fire,tea]=emitters;
 assert.deepEqual(hogwartsLocalPoint(tea),{x:sideboard.x,y:sideboard.y});
 const hear=listener=>hogwartsSpatial(floor,fire,[listener],fire.radius,fire.near).attenuation;
 assert.ok(hear(near)>hear(across)&&hear(across)>0);
 assert.equal(hear(outside),0);
 assert.equal(expeditionMusicLevel(g),'hogwarts-castle');
 g.trainTest.design.activeRoom=F3;
 assert.ok(!worldAmbienceEmitters(g,g.players).some(e=>emitters.includes(e)));
});

test('closed stone occludes more than distance and open passages retain local stereo sound',()=>{
 const source=plan(927,490),near=player(plan(913,490)),far=player(plan(887,490)),behind=player(plan(944,490));
 const closest=hogwartsSpatial(F2,source,[near],150),distant=hogwartsSpatial(F2,source,[far],150);
 assert.ok(closest.attenuation>distant.attenuation&&distant.attenuation>0);
 assert.ok(closest.pan>0);
 assert.equal(hogwartsSpatial(F2,source,[behind],150).attenuation,0);
 const shared=hogwartsSpatial(F2,source,[behind,far],150);
 assert.deepEqual(shared,distant);
 assert.ok(hogwartsSpatial(F2,plan(927,525),[player(plan(944,525))],150).attenuation>.95);
 assert.equal(hogwartsSpatial(F2,source,[player(plan(827,490))],150).attenuation,0);
 const audio=new GameAudio(),g=expedition(F2,near);
 audio.game=g;audio.listeners=[near];
 const actor={...source,hogwartsRoom:F2};
 assert.ok(audio.spatial(CUES.hogwartsPage,actor).attenuation>0);
 g.trainTest.design.activeRoom=F1;
 assert.equal(audio.spatial(CUES.hogwartsPage,actor).attenuation,0);
});

test('a pending positional cue cannot restart at the same coordinates on another floor',async()=>{
 const actor=plan(927,490),p=player(plan(913,490)),g=expedition(F2,p),audio=new GameAudio();
 audio.unlocked=true;audio.game=g;audio.listeners=[p];
 let finishDecode;
 audio.buffer=()=>new Promise(resolve=>{finishDecode=resolve;});
 const cue=audio.play('hogwartsPage',actor);
 assert.equal(audio.pending.size,1);
 g.trainTest.design.activeRoom=F1;
 finishDecode({duration:.4});
 assert.equal(await cue,undefined);
 assert.equal(audio.pending.size,0);
 assert.equal(audio.voices.size,0);
});

test('the falls reach the rope bridge without leaking through the tunnel rock',()=>{
 const falls=HOGWARTS_AMBIENCE.find(e=>e.key.endsWith('bridge-falls'));
 const onBridge=player(hogwartsWorldPoint({x:1242,y:770}));
 assert.ok(hogwartsSpatial(TUNNEL,falls,[onBridge],falls.radius,falls.near).attenuation>.5);
 const hiddenPoint={x:1450,y:754};
 assert.ok(hogwartsTunnelWalkable(hiddenPoint.x,hiddenPoint.y,12));
 const throughRock=player(hogwartsWorldPoint(hiddenPoint));
 assert.equal(hogwartsSpatial(TUNNEL,falls,[throughRock],falls.radius,falls.near).attenuation,0);
});

test('the original harpsichord score has audible phrases and a silent loop boundary',()=>{
 const sampleRate=12000,samples=new Float32Array(HARP_DURATION*sampleRate);
 fillHogwartsHarpsichord(samples,sampleRate);
 assert.ok(samples.some(value=>Math.abs(value)>.15));
 assert.equal(samples[0],0);
 assert.ok(samples.subarray(-1000).every(value=>value===0));
});
