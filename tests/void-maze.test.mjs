import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {MOONWALKER_SHOES} from '../src/wildbound-desktop-items.mjs';
import {enableExpeditionLayers,expeditionRoom,focusExpeditionLayer,withExpeditionPlayer,withExpeditionTravellers,switchPartitionedExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {trainInteraction,trainWorldBlocked,trainPrompt} from '../src/train-test.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {TWILIGHT_PYRAMID_ROOM} from '../src/twilight-pyramid-layout.mjs';
import {VOID_MAZE_ROOM,VOID_SISTER_ROOM,VOID_MAZE_ENTRY,VOID_MAZE_ARRIVAL,VOID_MAZE_EXIT,VOID_MAZE_FAR_ARRIVAL,VOID_PRISM_MAZE_DOOR,VOID_SISTER_RETURN,VOID_MAZE_SIZE,VOID_MAZE_CELL,VOID_MAZE_BOUNDS,makeVoidMaze,voidMazeSolution,voidMazeInvalid,voidMazeWarning,crossedVoidMazeWall,voidMazeAlpha,voidMazeAudioStrength} from '../src/void-maze-layout.mjs';

function game(){
 const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Maze'),q=g.addPlayer('pad:0','Other');
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.persist=()=>{};g.trainTest.preparing=false;g.openingBoard=false;
 enableExpeditionLayers(g);p.equipment.feet=MOONWALKER_SHOES;p.twilightReality=true;
 focusExpeditionLayer(g);withExpeditionTravellers(g,[p],()=>switchPartitionedExpeditionLayer(g,TWILIGHT_PYRAMID_ROOM));focusExpeditionLayer(g);
 Object.assign(p,VOID_PRISM_MAZE_DOOR);return {g,p,q};
}
test('reciprocal room constraints, connected maze variants, valid remains and screen-scale distance',()=>{
 const signatures=new Set();
 for(let seed=1;seed<=24;seed++){
  const a=makeVoidMaze(seed),route=voidMazeSolution(a);
  signatures.add(Array.from(a.mask).join(','));
  assert.ok(route.length>=VOID_MAZE_SIZE);
  assert.ok(Math.hypot(VOID_MAZE_ENTRY.x-VOID_MAZE_EXIT.x,VOID_MAZE_ENTRY.y-VOID_MAZE_EXIT.y)>1700);
  for(let i=1;i<route.length;i++)assert.equal(crossedVoidMazeWall(a,route[i-1].x,route[i-1].y,route[i].x,route[i].y),false);
  for(const b of a.bones)assert.equal(voidMazeInvalid(a,b.x,b.y),false);
  for(let y=0;y<VOID_MAZE_SIZE;y++)for(let x=0;x<VOID_MAZE_SIZE;x++){
   const k=y*VOID_MAZE_SIZE+x,m=a.mask[k];
   if(x+1<VOID_MAZE_SIZE)assert.equal(!!(m&2),!!(a.mask[k+1]&8));else assert.equal(m&2,0);
   if(y+1<VOID_MAZE_SIZE)assert.equal(!!(m&4),!!(a.mask[k+VOID_MAZE_SIZE]&1));else assert.equal(m&4,0);
  }
 }
 assert.equal(signatures.size,24);
});
test('native maze entrance, gentle wall brush, penetration fade, unaffected second player, save and sister chamber round trip',()=>{
 const {g,p,q}=game(),q0={x:q.x,y:q.y,room:expeditionRoom(g,q)};
 assert.match(trainPrompt(g,p),/ENTER THE VOID MAZE/);
 assert.equal(trainInteraction(g,p),true);assert.equal(expeditionRoom(g,p),VOID_MAZE_ROOM);
 const seed=p.voidMazeSeed,a=makeVoidMaze(seed),hp=p.hp,pack=JSON.stringify(p.inventory);
 const wall=a.walls.find(w=>w.y1===w.y2&&w.y1>VOID_MAZE_BOUNDS.top&&w.y1<VOID_MAZE_BOUNDS.bottom-VOID_MAZE_CELL);
 const x=(wall.x1+wall.x2)/2,y=wall.y1;
 Object.assign(p,{x,y:y+12});assert.equal(voidMazeInvalid(a,p.x,p.y),false);assert.ok(voidMazeAudioStrength(g,p)>.55);
 assert.equal(trainWorldBlocked(g,x,y,8,false,true,0,false,p),false);
 g.update(.05,{keyboard:{x:1}});assert.equal(p.voidMazeFade,undefined);
 for(let i=0;i<5&&!p.voidMazeFade;i++)g.update(.05,{keyboard:{y:-1}});
 assert.ok(p.voidMazeFade,'controller movement penetrates core');
 g.update(.05,{});assert.ok(voidMazeAlpha(p)<1);
 for(let i=0;i<20;i++)g.update(.05,{});
 assert.equal(p.voidMazeFade,undefined);assert.ok(Math.abs(p.x-VOID_MAZE_ARRIVAL.x)<1);assert.ok(Math.abs(p.y-VOID_MAZE_ARRIVAL.y)<1);assert.equal(p.voidMazeSeed,seed);
 assert.equal(p.hp,hp);assert.equal(JSON.stringify(p.inventory),pack);
 assert.deepEqual({x:q.x,y:q.y,room:expeditionRoom(g,q)},q0);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(expeditionRoom(restored,restored.players[0]),VOID_MAZE_ROOM);assert.equal(restored.players[0].voidMazeSeed,seed);
 Object.assign(p,VOID_MAZE_EXIT);assert.match(trainPrompt(g,p),/ENTER THE SISTER CHAMBER/);assert.equal(trainInteraction(g,p),true);assert.equal(expeditionRoom(g,p),VOID_SISTER_ROOM);
 Object.assign(p,VOID_SISTER_RETURN);assert.equal(trainInteraction(g,p),true);assert.equal(expeditionRoom(g,p),VOID_MAZE_ROOM);assert.equal(p.voidMazeSeed,seed);
 assert.equal(p.y,VOID_MAZE_FAR_ARRIVAL.y);
 Object.assign(p,VOID_MAZE_ENTRY);assert.equal(trainInteraction(g,p),true);assert.equal(expeditionRoom(g,p),TWILIGHT_PYRAMID_ROOM);
 assert.equal(voidMazeAudioStrength(g,p),null);assert.equal(trainInteraction(g,p),false);
 Object.assign(p,VOID_PRISM_MAZE_DOOR);assert.equal(trainInteraction(g,p),true);assert.notEqual(p.voidMazeSeed,seed);
});

test('scoped world mixer starts original vibration and increases its gain and rate at the wall, then retires it on exit',async()=>{
 const {GameAudio}=await import('../src/audio.mjs');
 const {g,p,q}=game();trainInteraction(g,p);
 const audio=new GameAudio();
 const param=()=>({value:0,setTargetAtTime(value){this.value=value;}});
 const node=()=>({connect(){},disconnect(){},gain:param(),pan:param(),frequency:param(),playbackRate:param(),start(){},stop(){this.stopped=true;}});
 audio.ctx={currentTime:0,sampleRate:1000,createBuffer:(n,l)=>({duration:l/1000,getChannelData:()=>new Float32Array(l)}),createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node};
 audio.buses={ambience:node()};audio.listeners=[p,q];audio.settings.master=1;audio.settings.ambience=1;
 audio.worldScene=g.trainTest.design.activeRoom;audio.worldScanAt=Infinity;
 audio.updateWorldAmbience(g,true,false);
 const key='void-maze-'+p.id,loop=audio.worldLoops.get(key);
 assert.ok(loop);assert.equal(audio.worldLoops.has('void-maze-'+q.id),false);
 const base=loop.gain.gain.value,rate=loop.source.playbackRate.value;
 const wall=makeVoidMaze(p.voidMazeSeed).walls.find(w=>w.y1===w.y2);
 Object.assign(p,{x:(wall.x1+wall.x2)/2,y:wall.y1+4});
 audio.updateWorldAmbience(g,true,false);
 assert.ok(loop.gain.gain.value>base);assert.ok(loop.source.playbackRate.value>rate);
 audio.settings.ambience=0;audio.updateWorldAmbience(g,true,false);assert.equal(loop.gain.gain.value,0);
 audio.ctx.currentTime=1;audio.updateWorldAmbience(g,true,false);assert.equal(audio.worldLoops.has(key),false);assert.ok(loop.source.stopped);
});
