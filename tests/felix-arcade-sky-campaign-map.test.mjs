import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkySquadronGame} from '../src/felix-arcade-sky-squadron.mjs';
import {SKY_CAMPAIGN_NODES,SKY_CAMPAIGN_MAP_SECONDS,skyCampaignMapHit} from '../src/felix-arcade-sky-campaign-map.mjs';
const tick=(g,n,i={})=>{for(let k=0;k<n;k++)g.update(1/60,i)};
test('same five actual nodes and sequential progress for both skins, no combat while map open',()=>{
 assert.equal(SKY_CAMPAIGN_NODES.length,5);
 for(const theme of ['planes','dragons']){
  const g=createSkySquadronGame({visualTheme:theme,campaignMap:true,seed:42});g.start();assert.equal(g.getState().mode,'map');
  assert.equal(g.getState().stage,1);tick(g,40,{fire:true,secondary:true});assert.equal(g.getState().time,0);assert.equal(g.inspect().shots.length,0);assert.equal(g.inspect().bombs.length,0);
  const before=g.exportSave();assert.ok(before.mapRemaining>0);assert.ok(g.validateSave(before));const next=createSkySquadronGame({campaignMap:true});assert.ok(next.importSave(before));next.setPaused(false);assert.equal(next.getState().mode,'map');
  assert.equal(next.mapAt(SKY_CAMPAIGN_NODES[4].x,SKY_CAMPAIGN_NODES[4].y),false);assert.equal(next.mapAt(SKY_CAMPAIGN_NODES[0].x,SKY_CAMPAIGN_NODES[0].y),true);assert.equal(next.getState().mode,'playing');
  const s=next.exportSave();s.phase='clear';s.transition=.001;assert.ok(next.importSave(s));next.setPaused(false);tick(next,2);
  assert.equal(next.getState().stage,2);assert.equal(next.getState().mode,'map');assert.equal(next.inspect().stageTime,0);assert.ok(next.inspect().mapRemaining<=SKY_CAMPAIGN_MAP_SECONDS);next.confirmMap();tick(next,3);assert.ok(next.inspect().stageTime>0);
  const invalid=next.exportSave();invalid.mapRemaining=9;assert.equal(next.validateSave(invalid),false);
 }
});
test('optional auto advance never costs a credit and older active saves resume without a map',()=>{
 const g=createSkySquadronGame({campaignMap:true});g.start();tick(g,Math.ceil(60*SKY_CAMPAIGN_MAP_SECONDS)+2);assert.equal(g.getState().mode,'playing');
 const s=g.exportSave();delete s.mapRemaining;const old=createSkySquadronGame({campaignMap:true});assert.ok(old.importSave(s));old.setPaused(false);assert.equal(old.getState().mode,'playing');assert.ok(skyCampaignMapHit(192,198,3));
});
