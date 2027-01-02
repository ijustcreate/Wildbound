// Classify 32 silhouette pixels per word. Only part boundaries and the two
// material-specific contour cases need individual neighbor comparisons.
const workspaces=new Map();
function workspace(n){
 let work=workspaces.get(n);
 if(work)return work;
 const stride=Math.ceil(n/32)+2,plane=(n+4)*stride;
 work={stride,plane,source:new Uint8ClampedArray(n*n*4),opaque:new Uint32Array(plane),
  groups:new Uint32Array(plane*9),outer1:new Uint32Array(plane),outer2:new Uint32Array(plane),
  boundary:new Uint32Array(plane)};
 if(workspaces.size>=8)workspaces.delete(workspaces.keys().next().value);
 workspaces.set(n,work);return work;
}
const left1=(a,i)=>(a[i]<<1)|(a[i-1]>>>31);
const right1=(a,i)=>(a[i]>>>1)|(a[i+1]<<31);
const left2=(a,i)=>(a[i]<<2)|(a[i-1]>>>30);
const right2=(a,i)=>(a[i]>>>2)|(a[i+1]<<30);
const horizontal3=(a,i)=>a[i]&left1(a,i)&right1(a,i);
const horizontal5=(a,i)=>horizontal3(a,i)&left2(a,i)&right2(a,i);

export function shadeOutlinePixels(frame,parts,width,shade){
 const n=frame.width,a=frame.data;
 const {stride,plane,source:src,opaque,groups,outer1,outer2,boundary}=workspace(n);
 src.set(a);opaque.fill(0);groups.fill(0);boundary.fill(0);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;if(src[i+3]<128)continue;
  const word=(y+2)*stride+1+(x>>>5),bit=1<<(x&31);
  opaque[word]|=bit;
  if(parts&&parts[i+3]>=128)groups[((parts[i]+16)>>>5)*plane+word]|=bit;
 }
 const words=Math.ceil(n/32);
 for(let y=0;y<n;y++)for(let x=0;x<words;x++){
  const i=(y+2)*stride+1+x;
  const erode1=horizontal3(opaque,i-stride)&horizontal3(opaque,i)&horizontal3(opaque,i+stride);
  outer1[i]=opaque[i]&~erode1;
  if(width>1){
   const erode2=horizontal3(opaque,i-2*stride)&horizontal5(opaque,i-stride)&horizontal5(opaque,i)&
    horizontal5(opaque,i+stride)&horizontal3(opaque,i+2*stride);
   outer2[i]=opaque[i]&~erode2;
  }
  if(parts)for(let id=1;id<9;id++){
   const q=id*plane+i,current=groups[q];if(!current)continue;
   let same;
   if(width===1)same=current&left1(groups,q)&right1(groups,q)&groups[q-stride]&groups[q+stride];
   else{
    same=horizontal3(groups,q-stride)&horizontal3(groups,q)&horizontal3(groups,q+stride);
    if(width===2)same&=groups[q-2*stride]&groups[q+2*stride]&left2(groups,q)&right2(groups,q);
   }
   boundary[i]|=current&~same;
  }
 }
 const offsets=[];
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
  const d=x*x+y*y;if(d&&d<=width*width)offsets.push([x,y,4*(y*n+x)]);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x);if(src[i+3]<128)continue;
  if(src[i]===102&&src[i+1]===116&&src[i+2]===79){
   const amount=Math.min(1,(1-shade)/.48);
   a[i]=102-49*amount;a[i+1]=116-47*amount;a[i+2]=78-38*amount;continue;
  }
  const word=(y+2)*stride+1+(x>>>5),bit=1<<(x&31);
  let weight=outer1[word]&bit?1:width>1&&outer2[word]&bit?width-1:0;
  if(parts&&parts[i+3]>=128){
   const id=(parts[i]+16)>>>5;
   const hair=id===6&&src[i]<169&&src[i+1]<102;
   const green=(id===4||id===5)&&src[i+1]>src[i]&&src[i+1]<166;
   if(boundary[word]&bit||hair||green){
    const limit=Math.max(id>=4&&src[i]>src[i+1]+25&&src[i+1]>104?1+shade*.88:1,
     id===7?1.34:id===2||id===3?1.25:1);
    for(const [dx,dy,offset] of offsets){
     if(weight>=limit)break;
     if(x+dx<0||x+dx>=n||y+dy<0||y+dy>=n)continue;
     const q=i+offset;if(src[q+3]<128||parts[q+3]<128)continue;
     const other=(parts[q]+16)>>>5;let value=0;
     if(id===other){
      if(hair&&src[q]>170&&src[q+1]>114)value=.73;
      if(green&&src[q]>src[q+1]+20&&src[q+1]>107)value=.68;
     }else if(parts[i+1]>parts[q+1]&&id&&other){
      const high=Math.max(id,other);
      if(id===7&&other===6)value=1.34;
      else if(id>=4&&src[i]>src[i+1]+25&&src[i+1]>104)value=1+shade*.88;
      else value=high<4?(id+other===5?1.25:0):high===6?.94:.88*(1-Math.max(parts[i+2],parts[q+2])/255);
     }
     weight=Math.max(weight,value);
    }
   }
  }
  if(weight){const scale=1-weight*(1-shade);a[i]=src[i]*scale;a[i+1]=src[i+1]*scale;a[i+2]=src[i+2]*scale;}
 }
 return frame;
}
