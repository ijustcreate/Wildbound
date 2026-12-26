import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 ARCADE_SPRITE_IDS,ARCADE_SPRITE_ACTIONS,ARCADE_SPRITE_ATLAS,ARCADE_SPRITE_DIRECTIONS,
 ARCADE_TILE_IDS,ARCADE_TERRAIN_ATLAS,arcadeSpriteAtlasURL,arcadeTerrainAtlasURL,
 drawArcadeSprite,drawArcadeTile,loadArcadeSpriteAtlas,loadArcadeTerrainAtlas
} from '../src/felix-arcade-sprite-art.mjs';
const pngSize=url=>{const b=readFileSync(url);return [b.readUInt32BE(16),b.readUInt32BE(20)]};
function canvasSpy(){const calls=[];return {calls,filter:'none',imageSmoothingEnabled:true,save(){calls.push('save')},restore(){calls.push('restore')},drawImage(...a){calls.push(a)}}}
const atlas={naturalWidth:512,naturalHeight:3584,complete:true},terrain={naturalWidth:128,naturalHeight:48,complete:true};
test('exactly one hero plus thirteen Wildbound enemies with eight directions and four 4-frame clips',()=>{
 assert.equal(ARCADE_SPRITE_IDS.length,14);assert.equal(new Set(ARCADE_SPRITE_IDS).size,14);
 assert.deepEqual(ARCADE_SPRITE_ACTIONS,['idle','walk','attack','death']);assert.equal(ARCADE_SPRITE_DIRECTIONS.length,8);
 assert.deepEqual(pngSize(arcadeSpriteAtlasURL),[ARCADE_SPRITE_ATLAS.width,ARCADE_SPRITE_ATLAS.height]);
 assert.equal(ARCADE_SPRITE_ATLAS.frames,4);assert.deepEqual(ARCADE_SPRITE_ATLAS.anchor,[16,27]);
});
test('maps every sprite frame to unique verified cell and maintains feet anchor',()=>{
 const used=new Set();
 for(const id of ARCADE_SPRITE_IDS)for(let direction=0;direction<8;direction++)for(const action of ARCADE_SPRITE_ACTIONS)for(let frame=0;frame<4;frame++){
  const ctx=canvasSpy();assert(drawArcadeSprite(ctx,atlas,{id,direction,action,frame,x:80,y:60,scale:2}));
  assert.deepEqual(ctx.calls.slice(0,1),['save']);assert.equal(ctx.calls.at(-1),'restore');
  const [,x,y,w,h,left,top,ww,hh]=ctx.calls[1];assert(w===32&&h===32&&x>=0&&y>=0&&x+w<=512&&y+h<=3584);
  assert.deepEqual([left,top,ww,hh],[48,6,64,64]);assert(!used.has(x+','+y));used.add(x+','+y);
 }
 assert.equal(used.size,1792);
});
test('loops direction/frame but clamps death; safe fallback for missing data and invalid ids',()=>{
 const c=canvasSpy();assert(!drawArcadeSprite(c,null,{id:'hero',x:0,y:0}));assert(!drawArcadeSprite(c,atlas,{id:'bad',x:0,y:0}));
 assert(drawArcadeSprite(c,atlas,{id:'hero',x:0,y:0,direction:-1,frame:100,action:'death'}));assert.deepEqual(c.calls[1].slice(1,3),[480,224]);
});
test('terrain atlas includes Wildbound wooded ground, paving, crystals and pine silhouettes',()=>{
 assert.equal(ARCADE_TILE_IDS.length,24);
 assert.deepEqual(pngSize(arcadeTerrainAtlasURL),[ARCADE_TERRAIN_ATLAS.width,ARCADE_TERRAIN_ATLAS.height]);
 for(const [i,id] of ARCADE_TILE_IDS.entries()){
  const c=canvasSpy();assert(drawArcadeTile(c,terrain,{id,x:0,y:1,scale:2}));assert.deepEqual(c.calls[1].slice(1),[i%8*16,Math.floor(i/8)*16,16,16,0,1,32,32]);
 }
 assert(!drawArcadeTile(canvasSpy(),{width:128,height:32},{id:'pine',x:0,y:1}));
});
test('module headless import and both loaders are safe in Node without DOM',async()=>{
 if(!('Image' in globalThis)){assert.equal(await loadArcadeSpriteAtlas(),null);assert.equal(await loadArcadeTerrainAtlas(),null)}
});
