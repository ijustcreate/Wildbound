import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer,withExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {TWILIGHT_PYRAMID_ROOM,TWILIGHT_PYRAMID_ARRIVAL} from '../src/twilight-pyramid-layout.mjs';
import {railStateFor,trainCarsForService} from '../src/railway-dual-service.mjs';
import {trainSpatial,trainServiceHasNearbyExplorer} from '../src/train-proximity.mjs';
import {playTrainAudio,updateTrainAudio,stopTrainAudio} from '../src/train-audio.mjs';
const p=(x,y,extra={})=>({x,y,hp:100,wildLandsRoom:null,...extra});
const car=(x,y,service='A')=>({x,y,service,kind:'engine'});
function world(players){return {players,trainTest:{design:{wildLands:true},expeditionRoomActors:{},railService:'A',railServiceState:{A:{},B:{}}}};}
function mixer(game){
 const nodes=[],parameter=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}}),node=()=>{const n={gain:parameter(),pan:parameter(),frequency:parameter(),Q:parameter(),playbackRate:parameter(),connect(){},disconnect(){this.disconnected=true;},start(){this.started=true;},stop(){this.stopped=true;}};nodes.push(n);return n;};
 return {game,nodes,enabled:true,unlocked:true,settings:{master:1,sfx:1},buses:{sfx:{}},ctx:{currentTime:0,sampleRate:64,createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node,createOscillator:node}};
}
test('pyramid and other disconnected room coordinates never hear or wake a surface train; nearby world explorer still does',()=>{
 const engine=car(600,600),hero=p(600,600,{wildLandsRoom:TWILIGHT_PYRAMID_ROOM,twilightReality:true}),g=world([hero]);
 g.trainTest.design.activeRoom=TWILIGHT_PYRAMID_ROOM;
 assert.equal(trainSpatial(g,engine,2300).attenuation,0);assert.equal(trainServiceHasNearbyExplorer(g,[engine]),false);
 const guest=p(650,600);g.players.push(guest);
 withExpeditionLayer(g,TWILIGHT_PYRAMID_ROOM,()=>{assert.equal(trainSpatial(g,engine,2300).attenuation>.9,true);assert.equal(trainServiceHasNearbyExplorer(g,[engine]),true);},true);
 guest.x=9000;assert.equal(trainSpatial(g,engine,2300).attenuation,0);assert.equal(trainServiceHasNearbyExplorer(g,[engine]),false);
 guest.x=620;guest.room='private-storage';assert.equal(trainSpatial(g,engine,2300).attenuation,0);
 delete guest.room;guest.nothingDesktop=true;assert.equal(trainSpatial(g,engine,2300).attenuation,0);
});
test('only an aboard explorer on the actual service gets the onboard gain',()=>{
 const rider=p(9200,9000,{trainRide:{car:4,service:'B'}}),g=world([rider]);
 assert.equal(trainSpatial(g,car(30,30,'B'),1500).rider,true);
 assert.equal(trainSpatial(g,car(30,30,'A'),1500).attenuation,0);
 rider.wildLandsRoom=TWILIGHT_PYRAMID_ROOM;assert.equal(trainSpatial(g,car(30,30,'B'),1500).attenuation,0);
});
test('loop and pending one-shots are stopped when entering pyramid; no remote audio nodes allocated; nearby surface restores them',()=>{
 const listener=p(100,100,{wildLandsRoom:TWILIGHT_PYRAMID_ROOM}),g=world([listener]),engine=car(100,100),audio=mixer(g),t=g.trainTest;
 Object.assign(t,{engine:true,speed:90,distance:500,audioEngine:engine});Object.assign(t.railServiceState.B,{engine:true,speed:90,distance:100,audioEngine:car(9000,9000,'B')});
 updateTrainAudio(audio,g,true);playTrainAudio(audio,'whistle',engine,90,g);assert.equal(audio.nodes.length,0);
 listener.wildLandsRoom=null;updateTrainAudio(audio,g,true);assert.ok(audio.trainLoop);playTrainAudio(audio,'whistle',engine,90,g);assert.equal(audio.trainVoices.size,1);
 const loop=audio.trainLoop,voice=[...audio.trainVoices][0],n=audio.nodes.length;
 listener.wildLandsRoom=TWILIGHT_PYRAMID_ROOM;updateTrainAudio(audio,g,true);assert.equal(audio.trainLoop,undefined);assert.equal(audio.trainVoices.size,0);assert.ok(loop.noise.stopped);assert.ok(voice.voice.disconnected);assert.ok(voice.sources.every(s=>s.stopped));
 updateTrainAudio(audio,g,true);assert.equal(audio.nodes.length,n);
 listener.wildLandsRoom=null;updateTrainAudio(audio,g,true);assert.ok(audio.trainLoop);stopTrainAudio(audio);
});
test('real Wilds service distance/clock continue in pyramid while cosmetic exhaust sleeps, then resumes near train',()=>{
 const g=new Game(()=>.37,{deferWorld:true}),hero=g.addPlayer('keyboard','Iris');
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.persist=()=>{};const t=g.trainTest;t.preparing=false;g.openingBoard=false;enableExpeditionLayers(g);
 hero.twilightReality=true;hero.wildLandsRoom=TWILIGHT_PYRAMID_ROOM;Object.assign(hero,TWILIGHT_PYRAMID_ARRIVAL);focusExpeditionLayer(g);
 Object.assign(t,{engine:true,speed:90,throttle:.45,particles:[{kind:'smoke',x:10,y:10,life:2,max:2,vx:0,vy:0,size:8}]});
 const before=t.distance,clock=t.time,beforeOther=railStateFor(t,'B').distance;
 for(let i=0;i<10;i++)g.update(.05,{});
 assert.ok(t.time>clock);assert.ok(t.distance>before);assert.equal(t.particles.length,0);
 assert.ok(railStateFor(t,'B').distance>=beforeOther);
 hero.twilightReality=false;hero.wildLandsRoom=null;focusExpeditionLayer(g);
 const c=trainCarsForService(t,'A')[0];Object.assign(hero,{x:c.x+180,y:c.y+150});for(let i=0;i<12;i++)g.update(.05,{});
 assert.ok(t.particles.some(p=>p.kind==='smoke'));assert.ok(t.distance>before);
});
