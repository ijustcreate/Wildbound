import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeWildBiome,nativeWildTile,nativeWildIceSubstrateDepthAt,nativeWildIceDepthAt,nativeWildWorld} from '../src/wild-native-biomes.mjs';
import {wildLandsTrailDistance} from '../src/wild-lands-geography.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {sampleTrainRoute} from '../src/train-track.mjs';
function stage(){
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard','Snow explorer');g.start();g.persist=()=>{};enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);return t;
}
test('western lodge has dry woodland to snow transition, no frozen substrate',()=>{
 const t=stage();let n=0;
 for(let y=3440;y<=3856;y+=32)for(let x=6576;x<=7088;x+=32){
  if(((x-6832)/270)**2+((y-3648)/210)**2>=1||nativeWildBiome(t.design,x,y)!=='ice')continue;
  assert.equal(nativeWildTile(t,x,y),'snow');assert.equal(nativeWildIceSubstrateDepthAt(t,x,y),null);n++;
 }
 assert.ok(n>15);
 const lodge=nativeWildWorld(t,7200,3700,'ice').props.find(p=>p.kind==='winter_lodge');
 assert.ok(lodge&&lodge.x===7200&&lodge.y===3700);
});
test('eastern pond retains its core but road has actual snowy buffer',()=>{
 const t=stage();let snow=0,deep=0;
 for(let y=3440;y<=3856;y+=32)for(let x=8176;x<=8688;x+=32){
  if(((x-8432)/250)**2+((y-3648)/210)**2>=1)continue;
  const distance=wildLandsTrailDistance(x,y);
  if(distance<110){assert.equal(nativeWildTile(t,x,y),'snow');assert.equal(nativeWildIceSubstrateDepthAt(t,x,y),null);snow++;}
  else if(distance>140&&nativeWildIceSubstrateDepthAt(t,x,y)==='water')deep++;
 }
 assert.ok(snow>5&&deep>20);
 const rail=sampleTrainRoute(t.route,7632);
 assert.equal(nativeWildIceSubstrateDepthAt(t,rail.x,rail.y),'water');assert.equal(nativeWildIceDepthAt(t,rail.x,rail.y),null);
 assert.equal(nativeWildIceSubstrateDepthAt(t,8792,2568),'water');
});
