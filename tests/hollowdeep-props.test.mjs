import test from 'node:test';import assert from 'node:assert/strict';
import {HOLLOWDEEP_PROPS as defs,HOLLOWDEEP_PROP_SITES as sites,hollowdeepAuthoredProps} from '../src/hollowdeep-props.mjs';
import {hollowdeepView,hollowdeepArtCacheStats,makeHollowdeepPropSprite} from '../src/hollowdeep-prop-art.mjs';
import {realmAsset,realmWorld} from '../src/realm-layout.mjs';
import {realmFootprint} from '../src/realm-world.mjs';
test('exactly three large, three medium, five small native assets, no global random spawn',()=>{
 const kinds=Object.keys(defs);assert.equal(kinds.length,11);for(const [cl,n] of [['large',3],['medium',3],['small',5]])assert.equal(kinds.filter(k=>defs[k].class===cl).length,n);
 for(const k of kinds)assert.equal(realmAsset(k).authoredOnly,true);
 const props=realmWorld(42,'caverns',{authored:false}).scenery;assert.ok(props.every(p=>!defs[p.kind]));
});
test('stable world-space authored IDs and physical floor footprints',()=>{
 const regions=new Set(sites.map(([,x,y])=>Math.floor(x/1600)+','+Math.floor(y/1600)));
 const props=[...regions].flatMap(k=>hollowdeepAuthoredProps(...k.split(',').map(Number)));
 assert.equal(props.length,11);assert.equal(new Set(props.map(p=>p.id)).size,11);
 for(const p of props){assert.equal(p.size,defs[p.kind].size);assert.ok(Math.hypot(p.x-8000,p.rootY-4800)>230);assert.ok(Math.hypot(p.x-8000,p.rootY-5600)>150);
  const footprint=realmFootprint(p);if(defs[p.kind].class==='small')assert.equal(footprint,null);else{assert.equal(footprint.w,defs[p.kind].collisionWidth);assert.equal(footprint.h,defs[p.kind].collisionDepth);}}
});
test('all 88 views are individually projected, indexed, grounded and bounded',()=>{
 for(const kind of Object.keys(defs)){
  const views=Array.from({length:8},(_,i)=>hollowdeepView(kind,i));const hashes=new Set(views.map(v=>v.pixels.join(',')));assert.equal(hashes.size,8,kind);
  for(const v of views){assert.equal(v.pixels.length,v.width*v.height);assert.ok(v.pixels.some(Boolean));assert.ok(v.anchorY>=0&&v.anchorY<v.height);assert.ok(v.pixels.every(i=>i<v.palette.length));assert.ok(v.width<90&&v.height<100);}
  const sprite=makeHollowdeepPropSprite(kind);assert.ok(sprite.nativeCavernProp);assert.ok(Array.isArray(sprite.pixels));
 }
 assert.equal(hollowdeepArtCacheStats().indexed,88);
});

