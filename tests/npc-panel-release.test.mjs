import test from 'node:test';
import assert from 'node:assert/strict';
import {npcPanelReleasePad,npcPanelPadInput} from '../src/inventory-input.mjs';
const pad=(index,held=[],axis=[.9,-.6,.2,.1])=>({index,id:'Xbox fixture',mapping:'standard',connected:true,axes:axis,buttons:Array.from({length:17},(_,i)=>({pressed:held.includes(i),value:+held.includes(i)}))});
test('NPC dialogue movement opens immediately and only held menu buttons are masked',()=>{
 const held=new Map(),open=pad(1,[0,1,3]);assert.equal(npcPanelReleasePad(held,open,true),open);assert.equal(npcPanelPadInput(open).close,true);
 const first=pad(1,[0,1,3,2,7]);const released=npcPanelReleasePad(held,first,false);assert.equal(released.axes,first.axes);
 for(const i of [0,1,3])assert.equal(released.buttons[i].pressed,false);
 for(const i of [2,7])assert.equal(released.buttons[i].pressed,true);
 assert.equal(first.buttons[0].pressed,true,'physical gamepad not mutated');
 const next=npcPanelReleasePad(held,pad(1,[0,2]),false);assert.equal(next.buttons[0].pressed,false);assert.equal(next.buttons[2].pressed,true);
 const fresh=npcPanelReleasePad(held,pad(1,[1,2]),false);assert.equal(fresh.buttons[1].pressed,true);assert.equal(held.size,0);
});
test('co-op movement is not affected by other player dialogue, and empty panel release returns raw pad',()=>{
 const held=new Map();npcPanelReleasePad(held,pad(1,[1]),true);
 const partner=pad(2,[1,0]);assert.equal(npcPanelReleasePad(held,partner,false),partner);
 const neutral=pad(1,[]);assert.equal(npcPanelReleasePad(held,neutral,false),neutral);assert.equal(held.size,0);
});
test('button release while dialogue remains open does not lock a new gameplay press after farewell',()=>{
 const held=new Map();npcPanelReleasePad(held,pad(1,[0,3]),true);npcPanelReleasePad(held,pad(1,[0]),true);
 const raw=pad(1,[0,3]);const released=npcPanelReleasePad(held,raw,false);
 assert.equal(released.buttons[0].pressed,false);assert.equal(released.buttons[3].pressed,true);
});
