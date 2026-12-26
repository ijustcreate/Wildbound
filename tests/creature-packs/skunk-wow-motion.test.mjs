import test from 'node:test';
import assert from 'node:assert/strict';
import { SKUNK_WOW_MOTION } from '../../src/skunk-wow-motion-data.mjs';
import { skunkWowClip, skunkWowMotionProvenance } from '../../src/skunk-wow-motion.mjs';
import { defaultHoneyCat } from '../../src/honey-cat.mjs';
import { SKUNK_CAT_SCALE, SKUNK_CAT_ORIGIN, defaultCatSkunk } from '../../src/skunk-cat-rig.mjs';
import { CREATURE_PACK } from '../../src/creature-packs/wildlife.mjs';
import { creaturePackVisualActor } from '../../src/creature-pack-animation-routing.mjs';
import { markSkunkAttacked } from '../../src/skunk-state.mjs';
import { tickSkunkActor } from '../../src/skunk-behavior.mjs';

test('Skunk donor provenance uses its directly weighted M2 bone map and distinct source actions', () => {
  assert.equal(skunkWowMotionProvenance.donor, 'Wowhead NPC 62907 Highlands Skunk, FileDataID 125956');
  assert.equal(skunkWowMotionProvenance.sourceBones, 50);
  assert.equal(skunkWowMotionProvenance.sourceVertices, 566);
  assert.match(skunkWowMotionProvenance.vertexInfluenceIndexing, /directly address the M2 bones array/);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.pelvis, [2]);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.chest, [5]);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.head, [18]);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.frontPawR, [21]);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.rearPawL, [20]);
  assert.deepEqual(skunkWowMotionProvenance.sourceToTarget.tailTip, [35]);
  for (const [action, id, sequence, length] of [
    ['freeze', 0, 2, 48], ['amble', 4, 0, 33], ['scurry', 5, 1, 20],
    ['attack', 16, 3, 36], ['hurt', 9, 5, 24], ['death', 1, 7, 36],
  ]) {
    const source = skunkWowMotionProvenance.sourceClips[action];
    assert.equal(source.animationId, id);
    assert.equal(source.sequenceIndex, sequence);
    assert.equal(source.frameCount, length);
    assert.equal(source.loop, ['freeze', 'amble', 'scurry'].includes(action));
  }
  assert.ok(skunkWowMotionProvenance.aliasSequences.some(alias => alias.animationId === 43 && alias.resolvedIndex === 17));
  assert.match(skunkWowMotionProvenance.mappingCaveats, /Bone 44 is only a positional facial proxy/);
});

test('stock Skunk retains the actual editable Honey cat hierarchy and locomotion samples', () => {
  const model = CREATURE_PACK.subjects.skunk.defaults(), cat=defaultHoneyCat();
  assert.equal(model.catRigRevision,1);
  assert.deepEqual(Object.keys(model.joints),Object.keys(cat.joints));
  for(const [name,joint] of Object.entries(cat.joints)){
    assert.equal(model.joints[name].parent,joint.parent);
    if(!['jaw','earL','earR','tailMid','tailTip'].includes(name)) {
      assert.deepEqual(model.joints[name].position,joint.position.map((v,i)=>v*SKUNK_CAT_SCALE[i]+SKUNK_CAT_ORIGIN[i]));
    }
  }
  for(const [action,clip] of Object.entries(cat.clips)){
    const actual=model.clips[action];
    assert.deepEqual([actual.fps,actual.length,actual.loop],[clip.fps,clip.length,clip.loop]);
    assert.equal(actual.keys.length,clip.keys.length);
    for(const [i,key] of clip.keys.entries()){
      assert.equal(actual.keys[i].frame,key.frame);
      for(const [name,delta] of Object.entries(key.joints)){
        assert.ok(actual.keys[i].joints[name].every(Number.isFinite));
        if(!['tailMid','tailTip'].includes(name))assert.deepEqual(actual.keys[i].joints[name],delta.map((v,j)=>v*SKUNK_CAT_SCALE[j]));
      }
    }
  }
  for(const [alias,action]of [['freeze','idle'],['amble','walk'],['scurry','run']]){
    assert.deepEqual(model.clips[alias],model.clips[action]);
    assert.notEqual(model.clips[alias],model.clips[action]);
  }
  assert.ok(model.joints.tailTip.position[2]>model.joints.tailMid.position[2]);
  assert.ok(Math.abs(1.38*SKUNK_CAT_SCALE[2]+SKUNK_CAT_ORIGIN[2]-1.38)<.01,'planted paw stays at ground level');
  assert.ok(SKUNK_CAT_SCALE[2]<1);
  for(const action of ['raise-tail','spray-warning']){
    assert.deepEqual([model.clips[action].length,model.clips[action].fps,model.clips[action].loop],[6,16,false]);
    assert.ok(model.clips[action].keys[3].joints.tailTip[2]>model.clips[action].keys[0].joints.tailTip[2]);
  }
  const independent=defaultCatSkunk();
  model.clips.amble.keys[1].joints.pelvis[0]=999;
  assert.notEqual(independent.clips.amble.keys[1].joints.pelvis[0],999);
  assert.equal(skunkWowClip('spray-warning'),null,'archived original spray remains native');
  assert.equal(SKUNK_WOW_MOTION.provenance.preservedNativeActions.includes('spray cloud behavior'),true);
});

test('Skunk AI, controlled gaits and the native spray warning select species-appropriate clips', () => {
  const model = CREATURE_PACK.subjects.skunk.defaults();
  assert.equal(creaturePackVisualActor({ kind:'skunk', hp:40, moving:false }).animationAction, 'freeze');
  assert.equal(creaturePackVisualActor({ kind:'skunk', hp:40, moving:true, walking:true }).animationAction, 'amble');
  assert.equal(creaturePackVisualActor({ kind:'skunk', hp:40, moving:true, walking:false }).animationAction, 'scurry');
  assert.equal(creaturePackVisualActor({ kind:'skunk', hp:40, state:'attack', animationAction:'attack' }).animationAction, 'attack');
  assert.equal(creaturePackVisualActor({ kind:'skunk', hp:40, animationAction:'spray-warning' }).animationAction, 'spray-warning');

  const player={id:1,x:40,y:0,hp:100}, skunk={id:2,kind:'skunk',x:0,y:0,hp:40,speed:54,faceX:1,faceY:0};
  const game={time:0,players:[player],enemies:[skunk],effects:[],moveActor(a,dx,dy){a.x+=dx;a.y+=dy;}};
  tickSkunkActor(game,skunk,.1,[player]);
  assert.equal(skunk.animationAction,'scurry');
  skunk.x=-200;tickSkunkActor(game,skunk,.1,[player]);
  assert.equal(skunk.animationAction,'freeze');
  skunk.x=0;markSkunkAttacked(game,skunk,player);tickSkunkActor(game,skunk,.1,[player]);
  assert.equal(skunk.animationAction,'scurry');
  assert.equal(skunk.skunkCloud,undefined);
  assert.ok(model.clips[skunk.animationAction], 'native fleeing resolves to the cat run clip');
});
