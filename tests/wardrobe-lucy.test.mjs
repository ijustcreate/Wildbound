import test from 'node:test';
import assert from 'node:assert/strict';
import {wardrobeLucyPrompt,interactWardrobeLucy,wardrobeLucyDialogueView,wardrobeLucyDialogueAction,drawWardrobeLucy,drawWardrobeLucyPortrait,wardrobeLucyPosition,wardrobeLucyLocation,tickWardrobeLucy,emoteWardrobeLucyLockedDoor,drawWardrobeLucyEmote,wardrobeLucyRigActor,LUCY_RENDER_SIZE} from '../src/wardrobe-lucy.mjs';
const explorer=(props={})=>({...wardrobeLucyPosition,id:1,device:'keyboard',hp:100,inventory:[],...props});
function setup(){
 const p=explorer(),other=explorer({id:2,device:'controller',inventory:[{type:'raw_ice',qty:5,meltRemaining:20}]});
 const room={doorsOpen:true,lucyRevealed:false};let saves=0;
 const g={trainTest:{design:{activeRoom:'wardrobe-room'},wardrobeRoom:room},players:[p,other],persist(){saves++;}};
 return {g,p,other,room,saves:()=>saves};
}
const act=(g,p,action)=>wardrobeLucyDialogueAction(g,p,action);
test('Lucy stays hidden and inaccessible until the open door has been closed',()=>{
 const {g,p,room}=setup();
 assert.equal(wardrobeLucyPrompt(g,p),'');assert.equal(interactWardrobeLucy(g,p),false);
 room.doorsOpen=false;room.lucyRevealed=true;
 assert.equal(wardrobeLucyPrompt(g,p),'TALK TO LUCY');assert.equal(interactWardrobeLucy(g,p),true);
 assert.equal(p.ui.shop,'npc-dialogue');assert.equal(p.ui.ownerDevice,p.device);
 assert.match(wardrobeLucyDialogueView(g,p).text,/hide-and-seek/i);
});
test('native-style selection and touch choice route to proof quest; never takes another player ice',()=>{
 const {g,p,other,room,saves}=setup();room.lucyRevealed=true;
 assert.equal(interactWardrobeLucy(g,p),true);
 act(g,p,'down');assert.equal(p.ui.index,1);
 act(g,p,'up');assert.equal(p.ui.index,0);
 act(g,p,'use');assert.equal(p.ui.node,'snow');
 act(g,p,'choice:0');assert.equal(room.lucyQuestOffered,true);assert.equal(room.lucyTalked,true);assert.equal(saves(),2);
 const view=wardrobeLucyDialogueView(g,p);assert.equal(view.quest.ready,false);
 act(g,p,'lucy:ice');assert.equal(room.lucyQuestComplete,undefined);
 assert.equal(other.inventory[0].qty,5);
 act(g,p,'close');assert.equal(p.ui,null);
});
test('hand-in consumes exactly one ice from acting explorer; completion survives room state serialize and repeat',()=>{
 const {g,p,other,room,saves}=setup();room.lucyRevealed=true;room.lucyQuestOffered=true;
 p.inventory=[{type:'raw_ice',qty:2,meltRemaining:12},{type:'stone',qty:3}];
 assert.equal(interactWardrobeLucy(g,p),true);assert.equal(wardrobeLucyDialogueView(g,p).quest.ready,true);
 act(g,p,'use');
 assert.equal(room.lucyQuestComplete,true);assert.equal(p.inventory[0].qty,1);
 assert.equal(other.inventory[0].qty,5);assert.equal(p.inventory[1].qty,3);
 assert.match(wardrobeLucyDialogueView(g,p).text,/brothers and sister/i);assert.equal(saves(),1);
 act(g,p,'lucy:ice');assert.equal(p.inventory[0].qty,1);assert.equal(saves(),1);
 act(g,p,'close');
 g.trainTest.wardrobeRoom=JSON.parse(JSON.stringify(room));assert.equal(interactWardrobeLucy(g,p),true);
 assert.match(wardrobeLucyDialogueView(g,p).text,/proof/i);
 assert.equal(wardrobeLucyDialogueView(g,p).choices.length,1);
});
test('expired ice hand-off, remote actor, invalid owner, other layer all reject interaction',()=>{
 const {g,p,room}=setup();room.lucyRevealed=true;room.lucyQuestOffered=true;
 p.inventory=[{type:'raw_ice',qty:1,meltRemaining:1}];interactWardrobeLucy(g,p);
 assert.equal(wardrobeLucyDialogueView(g,p).quest.ready,true);p.inventory=[null];
 act(g,p,'lucy:ice');assert.equal(room.lucyQuestComplete,undefined);
 act(g,p,'close');p.x+=120;assert.equal(interactWardrobeLucy(g,p),false);p.x-=120;
 interactWardrobeLucy(g,p);p.ui.ownerDevice='other';act(g,p,'use');assert.equal(p.ui,null);
 g.trainTest.design.activeRoom='different';assert.equal(wardrobeLucyPrompt(g,p),'');
});
test('native world uses the child humanoid rig only after reveal',()=>{
 const {g,room}=setup();let draws=[],saves=0;
 const animator={draw(ctx,actor,time,size){draws.push({actor,time,size});}};
 const ctx={save(){saves++;},restore(){saves--;},beginPath(){},ellipse(){},fill(){}};
 assert.equal(drawWardrobeLucy(ctx,g,animator),false);room.lucyRevealed=true;
 assert.equal(drawWardrobeLucy(ctx,g,animator),true);assert.equal(draws.length,1);
 assert.equal(draws[0].actor.sprite,'explorer-teal');assert.equal(draws[0].actor.appearance.heightLevel,'1');
 assert.equal(draws[0].actor.appearance.hair,'bob');assert.ok(draws[0].size<43&&draws[0].size>31);
 assert.equal(draws[0].size,LUCY_RENDER_SIZE);assert.equal(saves,0);
 assert.equal(wardrobeLucyRigActor(g).animationAction,'idle');
});

import {wardrobeRoomBlocked} from '../src/wardrobe-room-layout.mjs';
const elapsed=(g,seconds,callback)=>{for(let i=0;i<seconds*20;i++){tickWardrobeLucy(g,.05);callback?.();}};
test('after first dialogue Lucy wanders clear of every fixture, pauses, and uses moving frames',()=>{
 const {g,p,other,room}=setup();room.doorsOpen=false;room.lucyRevealed=true;
 p.x+=20;other.x=8174;other.y=5550;
 elapsed(g,2);assert.deepEqual(wardrobeLucyLocation(g),wardrobeLucyPosition);
 assert.equal(interactWardrobeLucy(g,p),true);assert.equal(room.lucyTalked,true);
 elapsed(g,3);assert.deepEqual(wardrobeLucyLocation(g),wardrobeLucyPosition);
 act(g,p,'close');p.x=7818;p.y=5500;
 let previous=wardrobeLucyLocation(g),dwell=0,distance=0,steps=0;
 elapsed(g,35,()=>{
  const q=wardrobeLucyLocation(g),d=Math.hypot(q.x-previous.x,q.y-previous.y);
  if(d>0){distance+=d;steps++;assert.equal(wardrobeRoomBlocked(q.x,q.y,7,room,previous),false);}
  else dwell++;
  previous=q;
 });
 assert.ok(distance>300);assert.ok(steps>50);assert.ok(dwell>80);
 assert.notDeepEqual(wardrobeLucyLocation(g),wardrobeLucyPosition);
 const saved=JSON.parse(JSON.stringify(room));assert.equal(saved.lucyTalked,true);assert.ok(Number.isFinite(saved.lucyPosition.x));
});
test('wandering pauses within current talk distance; dynamic location controls prompt and hand-in',()=>{
 const {g,p,other,room}=setup();Object.assign(room,{doorsOpen:false,lucyRevealed:true,lucyTalked:true,lucyQuestOffered:true});
 p.x=7820;p.y=5480;other.x=8200;other.y=5460;
 elapsed(g,10);
 const q={...wardrobeLucyLocation(g)};
 assert.ok(Math.hypot(q.x-wardrobeLucyPosition.x,q.y-wardrobeLucyPosition.y)>50);
 assert.equal(wardrobeLucyPrompt(g,p),'');
 p.x=q.x;p.y=q.y+25;p.inventory=[{type:'raw_ice',qty:1,meltRemaining:5}];
 assert.equal(wardrobeLucyPrompt(g,p),'TALK TO LUCY');assert.equal(interactWardrobeLucy(g,p),true);
 elapsed(g,2);assert.deepEqual(wardrobeLucyLocation(g),q);
 act(g,p,'use');assert.equal(room.lucyQuestComplete,true);
});
test('co-op room occupancy and player obstacles do not strand or teleport Lucy',()=>{
 const {g,p,other,room}=setup();Object.assign(room,{doorsOpen:true,lucyRevealed:true,lucyTalked:true});
 g.trainTest.expeditionRoomActors={};p.wildLandsRoom='surface';other.wildLandsRoom='wardrobe-room';
 g.trainTest.design.activeRoom=undefined;
 other.x=8130;other.y=5394;
 elapsed(g,8,()=>{const q=wardrobeLucyLocation(g);assert.ok(Math.hypot(q.x-other.x,q.y-other.y)>=18.9);});
 assert.notDeepEqual(wardrobeLucyLocation(g),wardrobeLucyPosition);
 assert.equal(wardrobeLucyPrompt(g,p),'');
 const q={...wardrobeLucyLocation(g)};other.wildLandsRoom='surface';
 elapsed(g,5);assert.deepEqual(wardrobeLucyLocation(g),q);
});
test('locked-door emote only after reveal; freezes wandering temporarily and expires',()=>{
 const {g,p,room}=setup();room.doorsOpen=false;
 assert.equal(emoteWardrobeLucyLockedDoor(g,p),false);
 room.lucyRevealed=true;room.lucyTalked=true;
 const ctx={};assert.equal(drawWardrobeLucyEmote(ctx,g,null),false);
 assert.equal(emoteWardrobeLucyLockedDoor(g,p),true);
 const q=wardrobeLucyLocation(g);elapsed(g,2);assert.deepEqual(wardrobeLucyLocation(g),q);
 elapsed(g,3);assert.equal(drawWardrobeLucyEmote(ctx,g,{left:0,right:1,top:0,bottom:1}),false);
 assert.notDeepEqual(wardrobeLucyLocation(g),q);
});

test('native walk gait is used only while moving and idle pauses gaze towards wardrobe',()=>{
 const {g,p,other,room}=setup();Object.assign(room,{doorsOpen:false,lucyRevealed:true,lucyTalked:true});
 p.x=7818;p.y=5480;other.x=8200;other.y=5550;
 let moving=0,idle=0,gaze=false,dist=0,previous=wardrobeLucyLocation(g);
 elapsed(g,40,()=>{
  const q=wardrobeLucyLocation(g),d=Math.hypot(q.x-previous.x,q.y-previous.y);dist+=d;
  const actor=wardrobeLucyRigActor(g);
  if(d>0){moving++;assert.equal(actor.animationAction,'walk');assert.ok(actor.walking&&actor.moving);}
  else{idle++;assert.equal(actor.animationAction,'idle');
   const goal={x:8008,y:5340};
   const expected=(Math.round(Math.atan2(q.x-goal.x,goal.y-q.y)/(Math.PI/4))+8)%8;
   const dir=(Math.round(Math.atan2(-actor.faceX,actor.faceY)/(Math.PI/4))+8)%8;
   if(dist>150&&dir===expected)gaze=true;
  }
  previous=q;
 });
 assert.ok(moving>100&&idle>50);assert.equal(gaze,true);
});
test('locked-door speech goes through native pixel chat renderer',()=>{
 const {g,p,room}=setup();room.lucyRevealed=true;room.lucyTalked=true;
 const lines=[];
 const ctx={save(){},restore(){},translate(){},scale(){},getTransform(){return{a:1,b:0,e:0,f:0}},measureText(s){return{width:s.length*6}},fillRect(){},fillText(s){lines.push(s);}};
 const bounds={left:7750,top:5200,right:8250,bottom:5600};
 assert.equal(emoteWardrobeLucyLockedDoor(g,p),true);
 assert.equal(drawWardrobeLucyEmote(ctx,g,bounds),true);
 assert.match(lines.join(' '),/brother locked me in/i);
});

test('ambient remarks are local, spaced out and never install a modal',async()=>{
 const {wardrobeLucySpeech}=await import('../src/wardrobe-lucy.mjs');
 const {g,p,other,room}=setup();room.doorsOpen=false;room.lucyRevealed=true;
 p.x=8150;p.y=5360;other.x=8200;other.y=5500;
 elapsed(g,3);assert.match(wardrobeLucySpeech(g),/wardrobe/i);
 assert.equal(p.ui,undefined);assert.equal(p.consumeInput,undefined);
 room.lucyTalked=true;let previous='',starts=[],time=0,moved=0,q=wardrobeLucyLocation(g);
 elapsed(g,70,()=>{time+=.05;const next=wardrobeLucyLocation(g);moved+=Math.hypot(next.x-q.x,next.y-q.y);q=next;
 // Follow from 28 px away so speech is in earshot without crossing the walking route.
 p.x=q.x+28;p.y=q.y+10;const speech=wardrobeLucySpeech(g);
 if(speech&&speech!==previous)starts.push({time,speech});previous=speech;
 assert.equal(p.ui,undefined);assert.equal(p.consumeInput,undefined);
 });
 assert.ok(moved>300);assert.ok(starts.length>=3&&starts.length<=6,JSON.stringify(starts));
 assert.ok(new Set(starts.map(a=>a.speech)).size>=3);
 for(let i=1;i<starts.length;i++)assert.ok(starts[i].time-starts[i-1].time>=11.5);
 p.x=7820;p.y=5560;other.x=7820;other.y=5560;
 // Remove everyone from this room: clear any residual speech on the next tick.
 g.trainTest.expeditionRoomActors={};p.wildLandsRoom=null;other.wildLandsRoom=null;
 elapsed(g,.1);assert.equal(wardrobeLucySpeech(g),'');
});
test('stale Lucy dialogue from an old location is released, not a movement lock',()=>{
 const {g,p,other,room}=setup();Object.assign(room,{doorsOpen:false,lucyRevealed:true});
 assert.equal(interactWardrobeLucy(g,p),true);
 p.x=7850;p.y=5510;other.x=8180;other.y=5520;
 elapsed(g,3);assert.equal(p.ui,null);assert.equal(p.consumeInput,false);assert.notDeepEqual(wardrobeLucyLocation(g),wardrobeLucyPosition);
});
