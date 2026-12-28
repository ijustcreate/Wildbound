import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE_GAMES,arcadeProfileKey,readArcadeSave,writeArcadeSave,readArcadeBest,recordArcadeScore,readArcadeRankings,readArcadeLeaderboard,readMidnightSurvivalRankings,recordMidnightSurvival,formatArcadeSurvival} from '../src/felix-arcade-persistence.mjs';
let data=new Map(),quota=false;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(quota)throw new Error('quota');data.set(k,String(v));},removeItem:k=>data.delete(k)}});
const dad={profileId:'hero-dad',name:'Dad',device:'keyboard'},kid={profileId:'hero-kid',name:'Thistle',device:'pad:0'};
test('all unique registered titles appear with blank scores on a fresh profile',()=>{assert.equal(new Set(ARCADE_GAMES.map(g=>g.gameId)).size,ARCADE_GAMES.length);assert.equal(readArcadeLeaderboard().length,ARCADE_GAMES.length-1);for(const id of ['sky-squadron','wildwest-pinball','jungle-temple-pinball','skee-ball'])assert.ok(ARCADE_GAMES.some(g=>g.gameId===id));assert.equal(readArcadeLeaderboard().find(r=>r.gameId==='star-runner').score,30000);assert.equal(readArcadeLeaderboard().find(r=>r.gameId==='midnight-hunt').survival.score,83);assert.ok(!readArcadeLeaderboard().some(r=>r.gameId==='prize-claw'));assert.equal(data.size,0);});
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
 assert.deepEqual(readArcadeRankings('star-runner').map(r=>[r.playerName,r.score]),[['Felix',30000],['Thistle',600],['Legacy',400],['Dad',200]]);
 assert.deepEqual(readArcadeLeaderboard().find(r=>r.gameId==='star-runner'),{gameId:'star-runner',title:'Star Runner',playerName:'Felix',score:30000,house:true,initials:'FLX'});
});
test('rename changes visible name without mixing accounts; guests isolated',()=>{
 assert.equal(recordArcadeScore('star-runner',{...dad,name:'New Dad'},1),200);
 assert.equal(readArcadeRankings('star-runner').find(r=>r.score===200).playerName,'New Dad');
 assert.notEqual(arcadeProfileKey({id:1,device:'keyboard',name:'Guest'}),arcadeProfileKey({id:2,device:'pad:0',name:'Guest'}));
 assert.equal(writeArcadeSave('not-a-game',dad,{v:1}),false);
});

test('house records are read-only, same-name player can win separately; time is independent, per profile/run and resume monotonic',()=>{
 const before=new Map(data);assert.equal(readArcadeBest('star-runner',dad),200);assert.equal(readMidnightSurvivalRankings()[0].score,83);assert.equal(formatArcadeSurvival(83),'1:23');assert.deepEqual(data,before);
 const felix={profileId:'actual-felix',name:'Felix'};
 recordArcadeScore('star-runner',felix,31000);const rows=readArcadeRankings('star-runner');assert.equal(rows[0].score,31000);assert.equal(rows[1].score,30000);assert.equal(rows[1].house,true);assert.equal(readArcadeBest('star-runner',felix),31000);
 recordArcadeScore('midnight-hunt',dad,900);assert.ok(recordMidnightSurvival(dad,70,'run-hunt-1','AAA'));assert.ok(recordMidnightSurvival(dad,95,'run-hunt-1','AAA'));assert.ok(recordMidnightSurvival(dad,84,'run-hunt-1','AAA',true));assert.ok(recordMidnightSurvival(kid,101,'run-hunt-2','BBB',true));
 assert.deepEqual(readMidnightSurvivalRankings().map(r=>[r.playerName,r.score]),[['Thistle',101],['New Dad',95],['Felix',83]].map(([n,t])=>[n==='New Dad'?'Dad':n,t]));assert.equal(readArcadeRankings('midnight-hunt')[0].score,900);
 const time=JSON.parse(data.get('wildbound-felix-arcade-v2:midnight-survival-times'));assert.equal(time.runs.length,2);assert.ok(time.runs.every(r=>r.completed));
 recordArcadeScore('prize-claw',dad,100);assert.equal(readArcadeBest('prize-claw',dad),100);assert.ok(!readArcadeLeaderboard().some(r=>r.gameId==='prize-claw'));
});
