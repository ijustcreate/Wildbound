import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {lightSources,carriedLight} from '../src/night-cycle.mjs';
import {twilightActorView,twilightActorRole} from '../src/twilight-reality-art.mjs';

test('held torch purple only in Void, same-time switch and other player unaffected',()=>{
 const g=new Game(()=>.5,{deferWorld:true});const p=g.addPlayer('keyboard'),q=g.addPlayer('gamepad0');g.trainTest={design:{wildLands:true}};
 Object.assign(p,{room:null,hp:100,twilightReality:true,inventory:[],equipment:{hand1:'torch'}});Object.assign(q,{room:null,hp:100,twilightReality:false,inventory:[],equipment:{hand2:'torch'}});
 const source=a=>lightSources(g).find(s=>s.owner==='actor:'+a.id);
 assert.equal(source(p).color,'#d68cff');assert.equal(source(q).color,'#ffb35e');assert.equal(source(p).radius,source(q).radius);assert.equal(source(p).intensity,source(q).intensity);
 p.twilightReality=false;assert.equal(source(p).color,'#ffb35e');p.twilightReality=true;p.equipment.hand1='lantern';assert.notEqual(source(p).color,'#d68cff');p.equipment.hand1=null;assert.equal(source(p),undefined);p.equipment.hand1='torch';assert.equal(carriedLight(p).color,'#ffb35e');
});
test('creature effects use the current camera realm and keep ordinary camera unchanged',()=>{
 const c={canvas:{}},p={id:1,twilightReality:true},q={id:2,twilightReality:false},actor={id:3,faction:'enemy'},resident={id:4,faction:'neutral'};
 const game={trainTest:{design:{wildLands:true}},players:[p,q],enemies:[actor,resident]};
 const view=twilightActorView({ctx:c,cameraOwnerIds:[1]},game);
 assert.equal(twilightActorRole(view,c,actor),'monster');assert.equal(twilightActorRole(view,c,resident),'resident');assert.equal(twilightActorRole(view,c,p),'explorer');assert.equal(twilightActorView({ctx:c,cameraOwnerIds:[2]},game),null);
});
