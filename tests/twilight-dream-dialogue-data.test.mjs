import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {BRINEBELL_CAST} from '../src/brinebell-data.mjs';
import {brinebellActors} from '../src/brinebell.mjs';
import {REEDWATCH_CAST} from '../src/reedwatch-layout.mjs';
import {HOGWARTS_CAST} from '../src/hogwarts-cast-schedule.mjs';
import {HOGWARTS_DIVINATION_CAST} from '../src/hogwarts-divination-lesson.mjs';
import {stationTicketBooths} from '../src/railway-station.mjs';
import {DREAM_NPC_LINES,resolveDreamNpcIdentity,refreshDreamNpcIdentity} from '../src/twilight-dream-dialogue-data.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';

test('all authored stock lines are distinct on first encounter and on returning light',()=>{
 const pair=Object.values(DREAM_NPC_LINES);
 assert.ok(pair.length>=130,pair.length);
 const first=pair.map(p=>p[0]),returned=pair.map(p=>p[1]);
 assert.equal(new Set(first).size,first.length);assert.equal(new Set(returned).size,returned.length);
 assert.ok(pair.every(p=>p.length===2&&p[0]!==p[1]&&p.every(line=>typeof line==='string'&&line.length>15)));
 for(const a of REEDWATCH_CAST)assert.ok(DREAM_NPC_LINES['reedwatch:'+a.id],a.id);
 for(const a of BRINEBELL_CAST.filter(a=>a.id!=='brinebell_iri'))assert.ok(DREAM_NPC_LINES['brinebell:'+a.id],a.id);
 for(const a of [...HOGWARTS_CAST,...HOGWARTS_DIVINATION_CAST])assert.ok(DREAM_NPC_LINES['hogwarts:'+a.id],a.id);
});
function world(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Talia');g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});g.phase='play';g.trainTest.preparing=false;g.trainTest.streamDisabled=true;enableExpeditionLayers(g);focusExpeditionLayer(g);return {g,p};}
test('actual named Brinebell work position locates exact actor and live refresh updates its position; Iri remains exempt',()=>{
 const {g,p}=world(),source=brinebellActors(g).find(a=>a.id==='brinebell_fenna');
 Object.assign(p,{x:source.x+20,y:source.y,hp:100});
 const found=resolveDreamNpcIdentity(g,p,{name:source.name.toUpperCase()});
 assert.ok(found);assert.equal(found.key,'brinebell:brinebell_fenna');assert.equal(found.id,source.id);
 assert.equal(found.x,source.x);assert.equal(found.y,source.y);assert.equal(found.first,DREAM_NPC_LINES[found.key][0]);assert.equal(found.generated,undefined);
 // A renderer-backed ordinary resident can move; refresh does not preserve stale coordinates.
 source.x+=23;source.y+=11;const after=refreshDreamNpcIdentity(g,p,found);assert.equal(after.x,source.x);assert.equal(after.y,source.y);assert.equal(after.key,found.key);assert.equal(after.returned,found.returned);
 const iri=brinebellActors(g).find(a=>a.id==='brinebell_iri');Object.assign(p,{x:iri.x+10,y:iri.y});assert.equal(resolveDreamNpcIdentity(g,p,{name:iri.name,id:iri.id}),null);
});
test('actual ticket-booth seller ID/anchor is used instead of the generic prompt name',()=>{
 const {g,p}=world(),booth=stationTicketBooths(g.trainTest.design).find(b=>b.stationId==='east')??stationTicketBooths(g.trainTest.design)[0];
 Object.assign(p,{x:booth.approach.x,y:booth.approach.y,hp:100});
 const hit=resolveDreamNpcIdentity(g,p,{name:'The ticket clerk'});
 assert.ok(hit);assert.equal(hit.id,booth.seller.id);assert.equal(hit.name,booth.seller.name);assert.equal(hit.x,booth.seller.x);assert.equal(hit.y,booth.seller.y);
 assert.equal(hit.key,'station:'+booth.stationId);assert.equal(hit.first,DREAM_NPC_LINES[hit.key][0]);assert.equal(refreshDreamNpcIdentity(g,p,hit).key,hit.key);
});
test('no named NPC is guessed from a player name or unresolved speaker; moving quest actor is followed and disappearance is detected',()=>{
 const {g,p}=world();Object.assign(p,{x:8000,y:5000,hp:100});
 assert.equal(resolveDreamNpcIdentity(g,p,{name:'A name that has no actor'}),null);
 assert.equal(resolveDreamNpcIdentity(g,p,{name:p.name,id:p.id,x:p.x,y:p.y}),null);
 const actor={id:123456,npcId:'rowan',name:'The Keeper',x:p.x+10,y:p.y,hp:1};
 g.questNpcs=[actor];const hit=resolveDreamNpcIdentity(g,p,{name:'The Keeper',id:actor.id});
 assert.ok(hit);assert.equal(hit.key,'quest:rowan');actor.x+=8;
 assert.equal(refreshDreamNpcIdentity(g,p,hit).x,actor.x);g.questNpcs=[];assert.equal(refreshDreamNpcIdentity(g,p,hit),null);
});
