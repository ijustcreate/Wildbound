import test from 'node:test';import assert from 'node:assert/strict';
import {victoryGridPage,victoryGridLimit,victoryGridNavigation,isVictoryStorage} from '../src/victory-chest-ui.mjs';
test('victory reward grid compacts to one row, expands as occupied slots grow and honest page counts',()=>{
 assert.ok(isVictoryStorage('victory')&&isVictoryStorage('home-victory')&&isVictoryStorage('tv-victory'));assert.equal(isVictoryStorage('starter'),false);
 assert.deepEqual(victoryGridPage([{type:'iron_sword'},{type:'potion'}]),{page:0,pages:1,start:0,end:8,rows:1,limit:8});
 assert.equal(victoryGridLimit([]),8);assert.equal(victoryGridPage(Array(19)).rows,3);assert.deepEqual(victoryGridPage(Array(26),25),{page:1,pages:2,start:24,end:32,rows:1,limit:32});
});
test('controller crosses directly between actual compact reward row and all 32 inventory slots',()=>{
 const chest=[{type:'potion'},{type:'iron_sword'}];assert.deepEqual(victoryGridNavigation('chest',1,'down',chest),{panel:'pack',index:1});assert.deepEqual(victoryGridNavigation('pack',1,'up',chest),{panel:'chest',index:1});assert.deepEqual(victoryGridNavigation('pack',31,'down',chest),{panel:'pack',index:31});assert.deepEqual(victoryGridNavigation('pack',0,'up',Array(28)),{panel:'chest',index:24});
});
