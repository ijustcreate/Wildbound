import test from 'node:test';
import assert from 'node:assert/strict';
import {campsiteSubjects,campsitePrompt,interactCampsite,campsiteFlare,campLogPrompt,interactCampLog,activeCampLog,tickCampLog,campLogActor,campLogDepth} from '../src/wild-campsite.mjs';
import {playerAction} from '../src/player-motion.mjs';
const fixture=()=>{
 const site={kind:'wild_campsite',x:100,y:100,seed:31,fireUntil:0};
 const p={id:1,x:100,y:115,hp:50,equipment:{hand1:'sword'}};
 return {site,p,g:{time:10,scenery:[site],players:[p]}};
};
test('each tent sorts behind a player at its doorway, independently of the fire and logs',()=>{
 const {site}=fixture(),parts=campsiteSubjects(site);
 assert.equal(parts.length,6);
 for(const [i,y] of [-44,-76,-52].entries())assert.ok(parts[i].depth<=site.y+y+14);
 assert.ok(parts.filter(p=>p.campPart==='tent').every(p=>p.depth<site.y));
 assert.ok(parts.filter(p=>p.campPart==='log').every(p=>p.depth>site.y));
});
test('lighting and poking face the fire, animate, flare and settle',()=>{
 const {site,p,g}=fixture();
 assert.ok(interactCampsite(g,p));assert.equal(site.fireUntil,130);
 assert.equal(playerAction(p),'interact');assert.equal(p.faceY,-1);
 assert.ok(campsiteFlare(site,10.2).strength>0);
 assert.equal(campsiteFlare(site,11.5).strength,0);
 g.time=20;assert.ok(interactCampsite(g,p));assert.equal(site.fireUntil,140);
 assert.ok(campsiteFlare(site,20.1).strength>0);
 p.equipment={};assert.equal(interactCampsite(g,p),false);
});
test('both logs seat players facing the fire, reject occupied seats and release on movement',()=>{
 const {site,p,g}=fixture();
 Object.assign(p,{x:71,y:130});const q={...p,id:2};g.players.push(q);
 assert.equal(campLogPrompt(g,p),'SIT ON LOG');assert.ok(interactCampLog(g,p));
 assert.equal(campLogPrompt(g,p),'STAND');assert.equal(interactCampLog(g,q),false);
 assert.equal(playerAction(campLogActor(g,p)),'train_sit');assert.ok(p.faceY<0);
 assert.ok(campLogDepth(g,p)>campsiteSubjects(site)[3].depth);
 assert.ok(tickCampLog(g,p,{},false,false));
 assert.equal(tickCampLog(g,p,{x:1},false,false),false);assert.equal(activeCampLog(g,p),null);
 Object.assign(p,{x:134,y:136});assert.ok(interactCampLog(g,p));assert.equal(activeCampLog(g,p).index,1);
 assert.ok(tickCampLog(g,p,{},false,true));assert.equal(activeCampLog(g,p),null);
});
test('seating clears when the player leaves the surface or dies',()=>{
 const {p,g}=fixture();Object.assign(p,{x:71,y:130});interactCampLog(g,p);
 p.room='inside';assert.equal(activeCampLog(g,p),null);p.room=null;
 interactCampLog(g,p);p.hp=0;assert.equal(activeCampLog(g,p),null);
});

test('seated fire separately advertises real attack Poke; stand stays and held input does not spam',()=>{
 const {p,g,site}=fixture();p.device='keyboard';Object.assign(p,{x:71,y:130,equipment:{}});
 site.fireUntil=30;assert.ok(interactCampLog(g,p));const seat=activeCampLog(g,p);
 assert.equal(campLogPrompt(g,p),'STAND');assert.match(campsitePrompt(g,p,site,g.time),/POKE/);assert.ok(campsitePrompt(g,p,site,g.time).startsWith('F / click'));
 assert.equal(tickCampLog(g,p,{attack:true},false,false),true);assert.equal(activeCampLog(g,p),seat);assert.equal(site.fireUntil,130);
 assert.ok(campsiteFlare(site,10.3).strength>0);g.time=11;tickCampLog(g,p,{attack:true},false,false);assert.equal(site.fireUntil,130);
 tickCampLog(g,p,{},false,false);g.time=12;tickCampLog(g,p,{attack:true},false,false);assert.equal(site.fireUntil,132);
 assert.ok(tickCampLog(g,p,{},true,false));assert.equal(activeCampLog(g,p),null);
});
test('from seat, unlit fire advertises Light Fire and can ignite without standing or swinging a weapon',()=>{
 const {p,g,site}=fixture();p.device='keyboard';Object.assign(p,{x:71,y:130,equipment:{}});
 assert.ok(interactCampLog(g,p));assert.match(campsitePrompt(g,p,site,g.time),/LIGHT FIRE/);
 tickCampLog(g,p,{attack:true},false,false);assert.equal(site.fireUntil,130);assert.ok(activeCampLog(g,p));
});
