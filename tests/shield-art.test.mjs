import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,itemKind} from '../src/items.mjs';
import {paintShield,shieldIcon,shieldIds} from '../src/shield-art.mjs';
import {stockCoffin,coffinTemplate} from '../src/stock-coffin.mjs';

function raster(paint,scale=1){
  const pixels=new Map();
  paint({fillRect(x,y,w,h){
    x*=scale;y*=scale;w*=scale;h*=scale;
    assert.ok([x,y,w,h].every(Number.isInteger));
    assert.ok(/^#[a-f0-9]{6}$/i.test(this.fillStyle));
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)pixels.set(i+','+j,this.fillStyle);
  }});
  return pixels;
}

test('Every shield shares its front art with the icon and turns around the grip',()=>{
  assert.deepEqual([...shieldIds].sort(),Object.keys(ITEMS).filter(k=>itemKind(k)==='shield').sort());
  const icons=new Set();
  for(const id of shieldIds){
    const compact=raster(c=>shieldIcon(c,id));
    assert.deepEqual(raster(c=>paintShield(c,id,{x:12,y:12})),compact);
    for(const key of compact.keys())assert.ok(key.split(',').every(v=>v>0&&v<23));
    const icon=raster(c=>shieldIcon(c,id,48));
    assert.ok(icon.size>850);
    // A doubled 24px icon has zero internal 2x2 color transitions.
    let detail=0;
    for(const [key,color] of icon){
      const [x,y]=key.split(',').map(Number);
      if(x%2&&icon.has((x-1)+','+y)&&icon.get((x-1)+','+y)!==color)detail++;
    }
    assert.ok(detail>75,id);

    icons.add(JSON.stringify([...icon]));
    for(const key of icon.keys())assert.ok(key.split(',').every(v=>v>0&&v<47));
    for(let d=0;d<8;d++){
      const pixels=raster(c=>paintShield(c,id,{x:12,y:12},d,false,1,null,true),2);
      if(d===0)assert.deepEqual(pixels,icon);
      else assert.notDeepEqual(pixels,icon);
      assert.ok(pixels.size>40);
      assert.ok(pixels.has('24,24'));
    }
  }
  assert.equal(icons.size,shieldIds.length);
});

test('One painted pixel or a custom placement keeps the Studio wearable',()=>{
  for(let d=0;d<8;d++){
    const view={pixels:coffinTemplate(d)};
    assert.ok(stockCoffin('coffin_lid_shield',view,d));
    assert.ok(!stockCoffin('coffin_lid_shield',{...view,x:1},d));
    view.pixels[0]='#ffffff';
    assert.ok(!stockCoffin('coffin_lid_shield',view,d));
  }
});
