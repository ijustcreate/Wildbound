import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeOutlinePixels} from '../src/explorer-outline-raster.mjs';

// The original scalar contour definition is the differential reference.
// The optimized implementation classifies word-sized masks before shading.
function reference(frame,parts,w,s){
 const n=frame.width,a=frame.data,src=a.slice();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x);if(src[i+3]<128)continue;
  if(src[i]===102&&src[i+1]===116&&src[i+2]===79){
   const strength=Math.min(1,(1-s)/.48);
   a[i]=102-49*strength;a[i+1]=116-47*strength;a[i+2]=78-38*strength;continue;
  }
  let weight=0;const id=parts?Math.round(parts[i]/32):0;
  for(let j=2;j>=-2;j--)for(let k=-2;k<=2;k++){
   const d=j*j+k*k,q=i+4*(j*n+k);if(!d||d>5||(w===1&&d>2))continue;
   if(x+k<0||x+k>=n||q<0||q>=src.length){weight=Math.max(weight,d<=2?1:w-1);continue;}
   if(src[q+3]<128){weight=Math.max(weight,d<=2?1:w-1);continue;}
   if(!parts||d>w*w||parts[i+3]<128||parts[q+3]<128)continue;
   const other=Math.round(parts[q]/32);let v=0;
   if(id===other){
    if(id===6&&src[i]<169&&src[i+1]<102&&src[q]>170&&src[q+1]>114)v=.73;
    if((id===4||id===5)&&src[i+1]>src[i]&&src[i+1]<166&&src[q]>src[q+1]+20&&src[q+1]>107)v=.68;
   }else if(parts[i+1]>parts[q+1]&&id&&other){
    const high=Math.max(id,other);
    if(id===7&&other===6)v=1.34;
    else if(id>=4&&src[i]>src[i+1]+25&&src[i+1]>104)v=1+s*.88;
    else v=high<4?(id+other===5?1.25:0):high===6?.94:.88*(1-Math.max(parts[i+2],parts[q+2])/255);
   }
   weight=Math.max(weight,v);
  }
  if(weight)for(let l=0;l<3;l++)a[i+l]=src[i+l]*(1-weight*(1-s));
 }
 return frame;
}

test('word masks preserve all scalar contour pixels, including partial words and alpha thresholds',()=>{
 let seed=9127;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>16)&255;
 for(const n of [1,2,3,7,31,32,33,63,64,65])for(const width of [1,1.5,2])for(const shade of [.25,.52,.81]){
  const data=Uint8ClampedArray.from({length:n*n*4},random),parts=Uint8ClampedArray.from({length:n*n*4},random);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=4*(y*n+x);
   if((x+y)%5)data[i+3]=255;
   if((x+y)%7)parts[i+3]=255;
   if((x+y)%11===0)data.set([102,116,79,255],i);
   // Broad uniform parts exercise the fast interior path; random regions
   // retain ordering, skin/cloth contacts and translucent shoulder masks.
   if(x>n/3&&x<2*n/3)parts[i]=Math.floor(y/5)%8*32;
  }
  for(const mask of [parts,null]){
   const expected=reference({width:n,data:data.slice()},mask,width,shade);
   const actual=shadeOutlinePixels({width:n,data:data.slice()},mask,width,shade);
   assert.deepEqual(actual.data,expected.data,'size '+n+', width '+width+', shade '+shade+', mask '+!!mask);
  }
 }
});

test('reused scratch buffers do not retain a previous character silhouette',()=>{
 const solid={width:33,data:new Uint8ClampedArray(33*33*4).fill(255)};
 shadeOutlinePixels(solid,null,2,.52);
 const empty={width:33,data:new Uint8ClampedArray(33*33*4)};
 shadeOutlinePixels(empty,null,2,.52);
 assert.equal(empty.data.some(Boolean),false);
});
