import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {boardInvitationButtons} from '../src/homestead-board.mjs';
import {boardInvitationLayout,boardInvitationLabels,boardInvitationPointer} from '../src/board-invitation.mjs';
import {onCourt} from '../src/maple-court.mjs';
function setup(device='pad:0',duo=false){
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer(device,'Player'),q=duo?g.addPlayer('pad:1','Partner'):null;
 g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok);g.trainTest.preparing=false;
 const b=wildHomesteadBoardTable(g.trainTest.design);Object.assign(p,{x:b.x+32,y:b.y+56});if(q)Object.assign(q,{x:b.x+106,y:b.y+56});
 const step=(input={})=>g.update(.05,input);
 step();step({[device]:{interact:true}});assert.ok(g.trainTest.boardInvitation);
 return {g,p,q,step};
}
test('physical south confirms and east cancels independently of combat remaps and old north action',()=>{
 const {g,p,step}=setup();const d=p.device,s=g.trainTest.boardInvitation;
 step({[d]:{interact:true,use:true,jump:true}});assert.equal(s.ready.size,0,'held opening/confirm does not accept');
 step();step({[d]:{interact:true}});assert.equal(s.ready.size,0,'old north interaction no longer confirms');
 step();step({[d]:{close:true,loot:true}});assert.ok(!g.trainTest.boardInvitation&&onCourt(g.trainTest));
 step({[d]:{close:true,loot:true}});assert.ok(!g.trainTest.boardInvitation&&!p.ui,'held cancel cannot open loot UI');
 step();step({[d]:{interact:true}});assert.ok(g.trainTest.boardInvitation);step();
 step({[d]:{use:true,jump:true}});assert.ok(!g.trainTest.boardInvitation&&!onCourt(g.trainTest));assert.ok(g.trainTest.homesteadBoard.roll);
 step({[d]:{use:true,jump:true}});assert.equal(p.jumpHeight||0,0,'held accept cannot jump after close');
});
test('mixed party requires each participant, keyboard and controller labels match physical icons',()=>{
 const {g,p,q,step}=setup('keyboard',true);step();step({keyboard:{interact:true}});
 assert.ok(g.trainTest.boardInvitation.ready.has(p.id));assert.ok(!g.trainTest.boardInvitation.ready.has(q.id));
 step({[q.device]:{interact:true}});assert.ok(g.trainTest.boardInvitation);
 step();step({[q.device]:{use:true,jump:true}});assert.ok(!onCourt(g.trainTest));
 assert.deepEqual(boardInvitationLabels({device:'pad:0',controllerFamily:'xbox'}),{accept:'A',cancel:'B'});
 assert.deepEqual(boardInvitationLabels({device:'pad:0',controllerFamily:'switch'}),{accept:'B',cancel:'A'});
 assert.deepEqual(boardInvitationLabels({device:'pad:0',controllerFamily:'playstation'}),{accept:'Cross',cancel:'Circle'});
 assert.deepEqual(boardInvitationButtons({device:'pad:0'},{interact:true,jump:true}),{accept:false,cancel:false});
});
test('compact modal bounds, pointer consent targets and no click-through',()=>{
 for(const [w,h] of [[828,490],[215,400],[320,240]])for(const n of [1,2,4]){
  const l=boardInvitationLayout({w,h},n);assert.ok(l.width*l.scale<=w*(l.compact?.90:.72)+1);
  assert.ok(l.height*l.scale<=h*.73+1);assert.ok(l.left>0&&l.top>0);
 }
 const {g,p,step}=setup('keyboard'),v={w:828,h:490},l=boardInvitationLayout(v,1);
 const renderer={viewport:v,canvas:{getBoundingClientRect:()=>({left:0,top:0,width:v.w*2,height:v.h*2})}};
 const hit=(x,y)=>boardInvitationPointer(renderer,g,(l.left+x*l.scale)*2,(l.top+y*l.scale)*2);
 assert.equal(hit(20,20),false);assert.equal(hit(l.width-66,250),true);step();assert.ok(onCourt(g.trainTest)&&!g.trainTest.boardInvitation);
 step();step({keyboard:{interact:true}});assert.ok(g.trainTest.boardInvitation);assert.ok(hit(l.width-150,250));step();assert.ok(!onCourt(g.trainTest));
});
