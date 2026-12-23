import test from 'node:test';
import assert from 'node:assert/strict';
import {carriesBabblefish,beginBabblefishFrame,observeBabblefishCritter,finishBabblefishFrame,BABBLE_LIMITS} from '../src/babblefish-emotes.mjs';
const fish={type:'babblefish',qty:1};
const actor=(id,inventory=[])=>({id,device:'pad:'+id,hp:20,x:100,y:100,inventory});
const renderer=(ids=null)=>({cameraOwnerIds:ids,camera:{x:100,y:100,zoom:1},viewport:{w:240,h:180},ctx:{globalAlpha:1,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),save(){(this.stack??=[]).push(this.globalAlpha);},restore(){this.globalAlpha=this.stack.pop();},fillRect(){},drawImage(){}}});
const cat={id:'test-cat',kind:'cat',x:120,y:105};
const frame=(r,g,animals=[cat])=>{beginBabblefishFrame(r,g);for(const p of g.players)observeBabblefishCritter(r.ctx,p);for(const a of animals)observeBabblefishCritter(r.ctx,a);finishBabblefishFrame(r,g);return r.babblefishProbe?.active===true;};
const game=players=>({players,time:0,phase:'play',generatedEnvironment:'forest'});
test('carried bags and actual controlled character loadout count, storage and dead players do not',()=>{
 assert.ok(carriesBabblefish(actor(1,[{type:'bag',qty:1,contents:[fish]}])));
 assert.ok(carriesBabblefish({...actor(1),controlMainLoadout:{inventory:[fish]}}));
 assert.equal(carriesBabblefish({...actor(1),chests:[[fish]]}),false);
 assert.ok(carriesBabblefish({...actor(1),equipment:{hand1:'wand'},equipmentSockets:{hand1:['babblefish']}}));
 assert.equal(carriesBabblefish({...actor(1),outfits:[{equipmentSockets:{hand1:['babblefish']}}]}),false);
 assert.equal(carriesBabblefish({...actor(1,[fish]),hp:0}),false);
});
test('no speech before carrying, waits for first encounter, removal clears, reacquisition starts gently',()=>{
 const p=actor(1),g=game([p]),r=renderer();
 assert.equal(frame(r,g),false);g.time=10;assert.equal(frame(r,g),false);
 p.inventory=[fish];assert.equal(frame(r,g),false);g.time=16;assert.equal(frame(r,g),true);
 p.inventory=[];assert.equal(frame(r,g),false);
 p.inventory=[fish];assert.equal(frame(r,g),false);g.time=22;assert.equal(frame(r,g),true);
});
test('second holder works in shared view; separate panes gate independently and distant speaker is rejected',()=>{
 const a=actor(1),b=actor(2,[fish]),g=game([a,b]),shared=renderer(),first=renderer([1]),second=renderer([2]);
 frame(shared,g);frame(first,g);frame(second,g);g.time=6;
 assert.ok(frame(shared,g));assert.equal(frame(first,g),false);assert.ok(frame(second,g));
 const far=renderer();frame(far,g,[]);g.time=12;assert.equal(frame(far,g,[{...cat,x:350,y:300}]),false);
});
test('candidate budget, low cadence and species cooldown; changing scene drops existing cues',()=>{
 const p=actor(1,[fish]),g=game([p]),r=renderer(),many=Array.from({length:100},(_,i)=>({...cat,id:'a'+i,x:110+i%12}));
 frame(r,g,many);g.time=6;assert.ok(frame(r,g,many));assert.ok(r.babblefishProbe.observed<=BABBLE_LIMITS.candidates);
 g.time=11;assert.equal(frame(r,g,many),false);
 g.time=26;assert.equal(frame(r,g,many),false);
 g.generatedEnvironment='ice';g.time=30;assert.equal(frame(r,g,many),false);
});
