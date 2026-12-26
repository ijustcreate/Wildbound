import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {defaultForestFoxMotion} from '../src/forest-fox-rig.mjs';
import {defaultReedSharkFieldMotion} from '../src/reed-shark-field-art.mjs';
import {nightAction,nightFrame,nightMotions,validateNightMotion} from '../src/night-rigs.mjs';
import {poseAt} from '../src/player-motion.mjs';
test('new field shark native registry preserves exact forest fox gait and distinct real states',()=>{
 const fox=defaultForestFoxMotion(),m=defaultReedSharkFieldMotion();
 assert.ok(rigSubject('reed_shark_field'));assert.ok(validateNightMotion(m.type,m));assert.equal(m.type,'reed_shark_field');assert.deepEqual(m.joints,fox.joints);
 for(const clip of ['idle','walk','run','bite','death'])assert.deepEqual(m.clips[clip],fox.clips[clip]);
 for(const state of ['windup','bite','recover']){const actor={kind:m.type,hp:100,state,motionDuration:.5,timer:.25};assert.equal(nightAction(m.type,actor,m),state);const p=poseAt(m,state,nightFrame(m.type,actor,0,m));assert.ok(p.head.every(Number.isFinite));}
 assert.equal(nightAction(m.type,{hp:0,state:'bite'},m),'death');assert.equal(nightAction(m.type,{hp:100,moving:true},m),'run');
});
