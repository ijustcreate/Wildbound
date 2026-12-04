import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,RASPUTIN_EQUIPMENT} from '../src/items.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {shadowReliquaryActors} from '../src/shadow-reliquary-art.mjs';

test('Shadow Realm visitors are separate native Wildbound rigs with fitted signature gear',()=>{
 const visitors=shadowReliquaryActors(0),rasputin=visitors.find(v=>v.role==='rasputin'),bartok=visitors.find(v=>v.role==='bartok');
 assert.ok(rasputin&&bartok);assert.notEqual(rasputin.actor.id,bartok.actor.id);
 assert.equal(rasputin.actor.sprite,'necromancer');assert.equal(rasputin.actor.equipment.hand1,'rasputin_telequary');
 assert.equal(rasputin.actor.rigOverride,true);assert.equal(rasputin.actor.rasputinBeard,true);
 assert.equal(ITEMS.rasputin_telequary.telequaryBatWand,true);assert.equal(ITEMS.rasputin_hood.rasputinGear,true);
 assert.equal(bartok.actor.sprite,'bartok');assert.equal(rigSubject('bartok').data.name,'Bartok / pink-eared bat companion');
 assert.notEqual(rigSubject('bartok').data,rigSubject('bat').data);
 assert.equal(rigSubject('bartok').data.palette.ears,'#eb6385');
 assert.deepEqual(RASPUTIN_EQUIPMENT,rasputin.actor.equipment);
 assert.notEqual(rasputin.actor.x,bartok.actor.x);
 assert.ok(rasputin.depth>5478&&bartok.depth>5478);
});
