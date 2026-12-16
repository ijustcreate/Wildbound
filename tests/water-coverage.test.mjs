import test from 'node:test';
import assert from 'node:assert/strict';
import {WaterCoverage} from '../src/water-coverage.mjs';

class Path {
 rectangles=[];
 rect(...coords){this.rectangles.push(coords);}
 addPath(path){this.rectangles.push(...path.rectangles);}
}
function coveredCells(rectangles){
 const result=new Set();
 for(const [x,y,w,h] of rectangles){
  for(let row=y;row<y+h;row+=2)for(let col=x;col<x+w;col+=2)result.add(col+','+row);
 }
 return result;
}
test('adjacent water tiles collapse into one clip without bridging dry channels',t=>{
 const old=globalThis.Path2D;
 globalThis.Path2D=Path;
 t.after(()=>{if(old)globalThis.Path2D=old;else delete globalThis.Path2D;});
 const sea=new WaterCoverage();
 for(let y=-64;y<32;y+=32)for(let x=-32;x<64;x+=32)sea.addRuns([[x,y,32,32]]);
 assert.deepEqual(sea.finish().rectangles,[[-32,-64,96,96]]);
 const coast=new WaterCoverage(),runs=[];
 for(let y=-64;y<64;y+=32)for(let x=-64;x<64;x+=32){
  const tile=[];
  for(let dy=0;dy<32;dy+=2){
   const width=((dy+32+x+64)%32);
   if(width&&dy!==14)tile.push([x,y+dy,width,2]);
  }
  coast.addRuns(tile);runs.push(...tile);
 }
 const mouth=new Path();mouth.rect(-4,-2,4,6);coast.addPath(mouth);
 assert.deepEqual(coveredCells(coast.finish().rectangles),coveredCells([...runs,...mouth.rectangles]));
});
