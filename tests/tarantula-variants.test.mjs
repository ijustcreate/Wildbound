import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tarantulaForm,tarantulaScale} from '../src/tarantula-variants.mjs';
import {actorRenderSize} from '../src/render-settings.mjs';
import {expeditionCreatureRenderSize} from '../src/expedition-render-size.mjs';
import {actorRadius} from '../src/navigation.mjs';
import {defaultSpiderMotion,drawSpider} from '../src/spider-motion.mjs';
test('Stable three wild tarantula forms agree in both renders and navigation',()=>{
 const actors=[0,1,2].map(id=>({kind:'tarantula',id}));
 assert.deepEqual(actors.map(tarantulaScale),[1,.86,1.18]);
 for(const a of actors){
  assert.equal(tarantulaForm(JSON.parse(JSON.stringify(a))),tarantulaForm(a));
  assert.equal(actorRenderSize(a),47*tarantulaScale(a));
  assert.equal(expeditionCreatureRenderSize(a),43*tarantulaScale(a));
  assert.equal(actorRadius(a),8*tarantulaScale(a));
 }
 for(const a of [{kind:'spider',id:2},{kind:'tarantula',id:2,hunterPet:true},{kind:'tarantula',id:2,owner:3},{kind:'tarantula',id:2,denQueen:true},{kind:'tarantula',id:2,spiderling:true},{kind:'tarantula',id:2,rigOverride:{}},{kind:'tarantula'}])assert.equal(tarantulaScale(a),1);
});
test('Dark and thick-legged forms use the native rig without mutating model',()=>{
 const m=defaultSpiderMotion('tarantula'),before=JSON.stringify(m);
 const frames=[];
 for(let id=0;id<3;id++){
  const ctx={save(){},restore(){},scale(){},fillRect(x,y,w,h){this.calls.push([x,y,w,h,this.fillStyle]);},calls:[]};
  drawSpider(ctx,{id,kind:'tarantula',faceX:1,faceY:0,hp:100,animationAction:'walk',playerFrame:3},0,m);
  frames.push(ctx.calls);
 }
 assert.notDeepEqual(frames[0],frames[1]);assert.notDeepEqual(frames[0],frames[2]);assert.equal(JSON.stringify(m),before);
 assert.ok(frames[1].some(c=>c[4]==='#815537'));assert.ok(frames[2].length>frames[0].length);
});
