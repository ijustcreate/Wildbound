import test from 'node:test';
import assert from 'node:assert/strict';
import {compactInteraction,drawInteractionPrompts,drawRoomInteraction} from '../src/interaction-prompts.mjs';

test('compact actions keep controls and meaningful destinations',()=>{
 assert.equal(compactInteraction('Y · TALK TO IVO ASH'),'Y · Talk');
 assert.equal(compactInteraction("E · It's not your turn."),"It's not your turn.");
 assert.equal(compactInteraction('X · RETURN TO STATION'),'X · RETURN TO STATION');
});

test('each pane shows local actions and stacks overlapping players',()=>{
 const painted=[],ctx={save(){},restore(){},measureText(){return {width:40}},strokeText(){},fillText(...args){painted.push(args)}};
 const renderer={camera:{x:120,y:90,zoom:2},cameraOwnerIds:[1,2]};
 const speakers=[1,2,3].map(id=>({player:{id,x:100,y:80},prompt:id+' · TALK TO IVO ASH'}));
 drawInteractionPrompts(ctx,renderer,320,200,speakers);
 assert.deepEqual(painted.map(([label,x,y])=>[label,x,y]),[['1 · Talk',120,96],['2 · Talk',120,110]]);
 drawRoomInteraction(ctx,{roomX:120,roomY:80},'E · Open chest',{x:70,y:50},{width:320,height:200,top:20,zoom:2});
 assert.deepEqual(painted.at(-1).slice(0,3),['E · Open chest',100,96]);
});
