import assert from 'node:assert/strict';
import test from 'node:test';
import {checkHomesteadStocking,homesteadStockingPrompt} from '../src/homestead-stockings.mjs';
import {wildHomesteadHearth} from '../src/wild-homestead-layout.mjs';
import {activeTickTockClock,tickPocketClocks,windTickTockClock} from '../src/tick-tock-clock.mjs';

test('only the matching named character can claim a stocking once',()=>{
 const design={wildLands:true},g={trainTest:{design}};
 const hearth=wildHomesteadHearth(design);
 const p={name:'Guest',inventory:[],hp:100,x:hearth.x-13,y:hearth.y+20};
 assert.equal(homesteadStockingPrompt(g,p),'');
 assert.equal(checkHomesteadStocking(g,p),false);
 p.name='EMBER';
 assert.equal(homesteadStockingPrompt(g,p),'CHECK E STOCKING');
 assert.ok(checkHomesteadStocking(g,p));
 assert.deepEqual(p.inventory,[{type:'chocolate_frog',qty:1}]);
 assert.equal(checkHomesteadStocking(g,p),false);
 p.name='Astral';
 assert.equal(checkHomesteadStocking(g,p),false);
 p.x=hearth.x+12;
 assert.ok(checkHomesteadStocking(g,p));
 assert.equal(p.inventory[1].type,'christmas_train_ticket');
 assert.equal(checkHomesteadStocking(g,p),false);
});

test('a wound clock ticks for exactly one minute and rings once',()=>{
 const sounds=[],p={inventory:[{type:'tick_tock_clock',qty:1}]};
 const g={players:[p],onSound:(sound,source)=>{sounds.push(sound);assert.equal(source,p);}};
 const start=1e6;
 assert.ok(windTickTockClock(g,p,start));
 for(const dt of [0,499,500,59999,60000,60001])tickPocketClocks(g,start+dt);
 assert.deepEqual(sounds,['pocketClockTick','pocketClockTock','pocketClockTock','tickTockAlarm']);
 assert.equal(activeTickTockClock(p,start+60001),false);
});
