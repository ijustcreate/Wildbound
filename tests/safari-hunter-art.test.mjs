import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSafariHunterFace} from '../src/safari-hunter-art.mjs';
import {safariHunterVisualActor,defaultSafariHunterMotion} from '../src/safari-hunter-motion.mjs';
import {projectPoint} from '../src/player-motion.mjs';

function face(d,appearance={}){
 const model=defaultSafariHunterMotion(),points=Object.fromEntries(Object.entries(model.joints).map(([id,j])=>[id,projectPoint(j.position,d)]));
 const marks=[],c={fillRect(x,y,w,h){marks.push({x:x-points.head.x,y:y-points.head.y,w,h,color:this.fillStyle});}};
 const look=safariHunterVisualActor({appearance:{face:'safari_hunter',...appearance}}).appearance;
 drawSafariHunterFace(c,points,d,look.skin,look,n=>model.visibility?.[n]?.[d]!==false,true,'face');
 return marks;
}
test('Hunter eyes stay inside the cheek and above the nose in every visible facing',()=>{
 for(const d of [0,1,2,6,7]){
  const whites=face(d).filter(p=>p.color==='#e9d9b9');
  assert.equal(whites.length,d===2||d===6?1:2);
  for(const p of whites){assert.ok(p.x>=-4&&p.x+p.w<=4.5,`view ${d}: eye outside cheek`);assert.ok(p.y+p.h<2,`view ${d}: eye below nose`);}
 }
});
test('Hunter face respects rear visibility, closed eyes and explicit clean-shaven overrides',()=>{
 for(const d of [3,4,5])assert.equal(face(d).length,0);
 assert.ok(!face(0,{eyesClosed:true}).some(p=>p.color==='#e9d9b9'));
 assert.ok(face(0).some(p=>p.color==='#b5afa0'));
 assert.ok(!face(0,{facialHair:'none'}).some(p=>p.color==='#b5afa0'));
});
test('Hunter presentation preserves the caller appearance, equipment and source actor',()=>{
 const actor={hp:100,appearance:{skin:'#b17652',facialHair:'none'},equipment:{head:null},night:{phase:'aim'}};
 const before=structuredClone(actor),visual=safariHunterVisualActor(actor);
 assert.deepEqual(actor,before);assert.equal(visual.appearance.skin,actor.appearance.skin);
 assert.equal(visual.appearance.facialHair,'none');assert.equal(visual.equipment.head,null);
 assert.equal(visual.animationAction,'hunter_kneel_aim');
});
