import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE_GAMES,arcadeProfileKey,readArcadeSave,writeArcadeSave,readArcadeBest,recordArcadeScore,readArcadeRankings,readArcadeLeaderboard} from '../src/felix-arcade-persistence.mjs';
let data=new Map(),quota=false;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(quota)throw new Error('quota');data.set(k,String(v));},removeItem:k=>data.delete(k)}});
const dad={profileId:'hero-dad',name:'Dad',device:'keyboard'},kid={profileId:'hero-kid',name:'Thistle',device:'pad:0'};
test('all thirteen titles appear with blank scores on a fresh profile',()=>{assert.equal(ARCADE_GAMES.length,13);assert.equal(readArcadeLeaderboard().length,13);assert.ok(readArcadeLeaderboard().every(r=>r.score===null));});
test('save is scoped by character, on the same device even when controller changes',()=>{
 const input={v:2,board:[1,2,3],rng:12};assert.ok(writeArcadeSave('crystal-stack',dad,input));input.board[0]=99;
 assert.deepEqual(readArcadeSave('crystal-stack',{...dad,device:'pad:3'}),{v:2,board:[1,2,3],rng:12});
 assert.equal(readArcadeSave('crystal-stack',kid),null);assert.equal(readArcadeSave('star-runner',dad),null);
 assert.ok(writeArcadeSave('crystal-stack',kid,{v:1,score:9}));assert.ok(writeArcadeSave('crystal-stack',dad,null));assert.equal(readArcadeSave('crystal-stack',dad),null);assert.equal(readArcadeSave('crystal-stack',kid).score,9);
});
test('quota failure and oversized checkpoint preserve prior good snapshot',()=>{
 const before={v:2,state:[1,2]};assert.ok(writeArcadeSave('underhold',dad,before));
 quota=true;assert.equal(writeArcadeSave('underhold',dad,{v:2,state:[3,4]}),false);quota=false;
 assert.equal(writeArcadeSave('underhold',dad,{v:2,state:'x'.repeat(500000)}),false);
 assert.deepEqual(readArcadeSave('underhold',dad),before);
});
test('best scores never decrease, preserve old legacy without owner attribution',()=>{
 data.set('wildbound-felix-arcade-star-runner-high-score-v1','400');
 assert.equal(readArcadeBest('star-runner',dad),0);
 assert.equal(recordArcadeScore('star-runner',dad,200),200);
 assert.equal(recordArcadeScore('star-runner',dad,10),200);
 assert.equal(recordArcadeScore('star-runner',kid,600),600);
 assert.deepEqual(readArcadeRankings('star-runner').map(r=>[r.playerName,r.score]),[['Thistle',600],['Legacy',400],['Dad',200]]);
 assert.deepEqual(readArcadeLeaderboard().find(r=>r.gameId==='star-runner'),{gameId:'star-runner',title:'Star Runner',playerName:'Thistle',score:600});
});
test('rename changes visible name without mixing accounts; guests isolated',()=>{
 assert.equal(recordArcadeScore('star-runner',{...dad,name:'New Dad'},1),200);
 assert.equal(readArcadeRankings('star-runner').find(r=>r.score===200).playerName,'New Dad');
 assert.notEqual(arcadeProfileKey({id:1,device:'keyboard',name:'Guest'}),arcadeProfileKey({id:2,device:'pad:0',name:'Guest'}));
 assert.equal(writeArcadeSave('not-a-game',dad,{v:1}),false);
});
