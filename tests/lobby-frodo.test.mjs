import test from 'node:test';
import assert from 'node:assert/strict';
import {FRODO,newFrodo,tickFrodo,frodoInteraction,frodoCanSpeak,frodoView,offerFrodoTreat,frodoVisiting} from '../src/lobby-board-cat.mjs';
import {lobbyObjectInReach} from '../src/lobby-scene.mjs';
import {honeyCatCoat} from '../src/honey-cat-coats.mjs';
const board={id:'board',x:770,y:375},step=(s,party,n,extra)=>{for(let i=0;i<n;i++)tickFrodo(s,.05,party,extra);};
const member=(x=770,y=445,id=1)=>({id,x,y,spawned:true,moving:false});
test('hidden cat emerges physically to west, does not replace board prompt, returns when away',()=>{
 const s=newFrodo(),p=member();assert.equal(frodoInteraction(s),null);step(s,[p],20);assert.equal(s.stage,'emerging');
 const x=s.x;step(s,[p],10);assert(s.x<x);step(s,[p],30);assert.equal(s.stage,'active');
 assert(lobbyObjectInReach(board,p));assert.equal(frodoCanSpeak(s,p,board),false);
 const at=member(FRODO.x,FRODO.y);assert(frodoCanSpeak(s,at,null));assert(!lobbyObjectInReach(board,at));assert(!frodoCanSpeak(s,at,board));
 step(s,[{...member(100,550),moving:true}],220);assert.equal(s.stage,'hidden');
});
test('Frodo has distinct tabby with white bib and face pattern, supports player-specific guide and treat',()=>{
 const coat=honeyCatCoat({catCoat:'frodo-tabby'});assert.equal(coat.bib.body,'#f2eee5');assert.equal(coat.headPattern.material(0,.8,.6).body,coat.bib.body);
 const a={name:'A',id:1,profileId:'a',level:1,inventory:[{type:'meat',qty:2}]},b={name:'B',id:2,profileId:'b',level:7,field:{wildboundPorted:true,classicAreas:['forest']},inventory:[]};
 const s=newFrodo();s.stage='active';s.x=FRODO.x;s.y=FRODO.y;assert.match(frodoView(a).text,/Hello, A/);assert.match(frodoView(b).text,/Level 7/);
 assert.match(frodoView(b,'modes').text,/1 Classic destination/);assert(frodoView(a,'hello',s).choices.some(c=>c.action==='treat'));assert(!frodoView(b,'hello',s).choices.some(c=>c.action==='treat'));
 let purr=0,saves=0;assert(offerFrodoTreat(s,a,{persist(){saves++}},()=>purr++));assert.equal(a.inventory[0].qty,1);assert.equal(s.followOwner,1);assert(!offerFrodoTreat(s,a,{}));assert(!offerFrodoTreat(s,b,{}));assert.equal(purr,1);assert.equal(saves,1);
 const p=member(550,390,1),other=member(720,420,2);step(s,[p,other],120);assert.equal(s.stage,'following');assert(Math.hypot(s.x-p.x,s.y-p.y)<30);assert.equal(s.followOwner,1);
 step(s,[p,other],220);assert.notEqual(s.stage,'following');assert.equal(s.followOwner,null);
});
test('idle affection walks to legs, purrs once, emits hearts and movement interrupts',()=>{
 const s=newFrodo(),p=member(600,440);let purred=0;for(let i=0;i<200&&s.stage!=='rub';i++)step(s,[p],1,{onPurr:()=>purred++});assert.equal(purred,1);assert(s.hearts>0);assert(Math.hypot(s.x-p.x,s.y-p.y)<26);
 p.x+=40;p.moving=true;step(s,[p],1);assert.equal(s.stage,'back-to-stand');step(s,[p],60);assert.notEqual(s.stage,'rub');assert.equal(purred,1);
});
test('safe mutual visit is transient and returns when a player approaches',()=>{
 const s=newFrodo(),p=member(80,600);p.moving=true;step(s,[p],1550,{visitingAllowed:true,visitorTarget:{x:370,y:150}});assert(frodoVisiting(s)||s.stage==='hidden'||s.stage==='active');
 const v=newFrodo();v.stage='active';v.x=FRODO.x;v.y=FRODO.y;v.idleVisit=62;
 step(v,[p],1,{visitingAllowed:true,visitorTarget:{x:350,y:151}});assert.equal(v.stage,'visiting');
 step(v,[member()],1,{visitingAllowed:false});assert.equal(v.stage,'visit-return');step(v,[member()],200,{visitingAllowed:false});assert(['active','approach','rub','back-to-stand'].includes(v.stage));
});
