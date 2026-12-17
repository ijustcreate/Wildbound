import test from 'node:test';
import assert from 'node:assert/strict';
import {robeTrianglePainter} from '../src/rendering/characters/robe-coverage.mjs';

test('robe sample centers match the full scan for folds, shared edges and both windings',()=>{
  let seed=123;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const edge=(a,b,x,y)=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
  const actual=[],expected=[];
  const emit=robeTrianglePainter({fillRect(x,y){actual.push(x,y)}},['#314865']);
  const check=(a,b,c)=>{
    expected.length=actual.length=0;
    const minX=Math.floor(2*Math.min(a.x,b.x,c.x)),maxX=Math.ceil(2*Math.max(a.x,b.x,c.x));
    const minY=Math.floor(2*Math.min(a.y,b.y,c.y)),maxY=Math.ceil(2*Math.max(a.y,b.y,c.y));
    for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
      const px=x*.5+.25,py=y*.5+.25;
      const e=edge(a,b,px,py),f=edge(b,c,px,py),g=edge(c,a,px,py);
      if(Math.min(e,f,g)>=-1e-6||Math.max(e,f,g)<=1e-6)expected.push(x*.5,y*.5);
    }
    emit(a,b,c,0);
    assert.deepEqual(actual,expected);
  };
  for(const eps of [0,1e-9,-1e-9,1e-6,-1e-6,.00999999,.01000001])for(const side of [-1,1]){
    const a={x:.25+eps,y:-.25},b={x:.25+eps,y:-.25+side};
    check(a,b,{x:.25,y:.25});
    check(b,a,{x:2.25+eps,y:.25});
    check(a,a,b);
  }
  for(let i=0;i<10000;i++){
    const x=random()*50-25,y=random()*50-25;
    const point=()=>({x:x+random()*2.2,y:y+random()*2.2});
    check(point(),point(),point());
  }
});
