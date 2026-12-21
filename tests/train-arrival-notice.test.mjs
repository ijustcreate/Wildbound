import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {finishUnattendedStop} from '../src/train-autostop.mjs';
import {railwayStations,stationPoint,stationPlatformSamples} from '../src/railway-station.mjs';
import {visibleTrainArrivalNotice} from '../src/train-arrival-notice.mjs';

test('only a new stop during the night releases steam',()=>{
 const t={time:12,distance:80},g={trainTest:t,players:[],sky:{}};
 for(const elapsed of [120,299,300,449,450]){
  g.sky.elapsed=elapsed;
  t.autoStationStop={name:'Lakewood',distance:80};
  assert.ok(finishUnattendedStop(g));
  assert.equal(!!t.lastStationStop.nightArrival,elapsed===300||elapsed===449);
  const stoppedAt=t.time;
  t.time+=6;
  assert.equal(finishUnattendedStop(g),false);
  assert.equal(t.lastStationStop.at,stoppedAt);
 }
 g.sky.elapsed=350;
 t.autoStationStop={id:'christmas-pickup',distance:80};
 assert.ok(finishUnattendedStop(g));
 assert.equal(t.lastStationStop.nightArrival,undefined);
});

test('passive stops show the train update from a station interior or platform',()=>{
 const game=new Game(()=>.45,{deferWorld:true}),p=game.addPlayer('keyboard','Station visitor');
 const remote=game.addPlayer('pad:1','Tunnel explorer');
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 const train=game.trainTest;
 train.time=20;train.notice='A quest update';train.noticeUntil=23;
 train.autoStationStop={name:'East Forest',distance:train.distance};
 assert.ok(finishUnattendedStop(game));
 assert.equal(train.notice,'A quest update');
 assert.equal(train.lastStationStop.name,'East Forest');
 const world=railwayStations(train.design).find(world=>!world.station.platformOnly);
 const nearStation=stationPoint(world,world.station);
 const platform=stationPlatformSamples(world),sample=platform[Math.floor(platform.length/2)];
 Object.assign(p,{x:nearStation.x,y:nearStation.y,trainRide:null});
 Object.assign(remote,{x:6000,y:5600,trainRide:null});
 assert.match(visibleTrainArrivalNotice(game,[p.id]),/Stopped at East Forest/);
 assert.equal(visibleTrainArrivalNotice(game,[remote.id]),'');
 Object.assign(p,{x:(sample.near.x+sample.far.x)/2,y:(sample.near.y+sample.far.y)/2});
 assert.match(visibleTrainArrivalNotice(game,[p.id]),/The empty train is waiting/);
 train.design.activeRoom='hogwarts-tunnel';
 assert.equal(visibleTrainArrivalNotice(game,[p.id]),'');
 delete train.design.activeRoom;
 train.time=26;
 assert.equal(visibleTrainArrivalNotice(game,[p.id]),'');
});
