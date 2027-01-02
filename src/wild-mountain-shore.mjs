// The top of the sand, waterline and outer shelf are authored in world pixels.
// The broad apron at the middle connects the cave mouth to the west beach.
const coast=[
 [15030,7310,7442,7505],[15120,7310,7466,7540],[15296,7416,7592,7674],
 [15500,7584,7764,7852],[15766,7793,7945,8020],[16030,7970,8140,8220],
 [16350,8050,8254,8335],[16680,8112,8419,8509],[16970,8171,8436,8512],
 [17340,8216,8435,8515],[17740,8128,8315,8391],[18130,7987,8196,8280],
 [18410,7709,7932,7991],[18630,7516,7559,7648],[18660,7490,7490,7490],
];
export const GREYWAKE_SHORE_BOUNDS={left:15030,top:7294,right:18660,bottom:8532};


function coastSlope(index,axis){
 if(index===0)return (coast[1][axis]-coast[0][axis])/(coast[1][0]-coast[0][0]);
 if(index===coast.length-1)return (coast[index][axis]-coast[index-1][axis])/(coast[index][0]-coast[index-1][0]);
 const a=coast[index-1],b=coast[index],c=coast[index+1];
 const before=(b[axis]-a[axis])/(b[0]-a[0]),after=(c[axis]-b[axis])/(c[0]-b[0]);
 return before*after<=0?0:2*before*after/(before+after);
}
const slopes=coast.map((_,i)=>[1,2,3].map(axis=>coastSlope(i,axis)));
function interpolate(a,b,m0,m1,u,span){
 const u2=u*u,u3=u2*u;
 return (2*u3-3*u2+1)*a+(u3-2*u2+u)*span*m0+(-2*u3+3*u2)*b+(u3-u2)*span*m1;
}
// World-locked banks are sampled once, and reused by collision, sand and
// shallow-water shading. Long, uneven inlets replace the old short sine teeth.
const profile=new Float32Array((GREYWAKE_SHORE_BOUNDS.right-GREYWAKE_SHORE_BOUNDS.left+1)*3);
let segment=0;
for(let x=GREYWAKE_SHORE_BOUNDS.left;x<=GREYWAKE_SHORE_BOUNDS.right;x++){
 while(segment<coast.length-2&&coast[segment+1][0]<x)segment++;
 const a=coast[segment],b=coast[segment+1],span=b[0]-a[0],u=(x-a[0])/span;
 const ripple=8.5*Math.sin(x*.012+.6*Math.sin(x*.007))+3*Math.sin(x*.031+1.3*Math.sin(x*.004))+.7*Math.sin(x*.085);
 const taper=Math.min(1,(GREYWAKE_SHORE_BOUNDS.right-x)/80,(x-GREYWAKE_SHORE_BOUNDS.left)/40);
 const i=(x-GREYWAKE_SHORE_BOUNDS.left)*3;
 for(let axis=0;axis<3;axis++)profile[i+axis]=interpolate(a[axis+1],b[axis+1],slopes[segment][axis],slopes[segment+1][axis],u,span)
  +ripple*taper*(axis===0?.54:axis===2?1.09:1);
}
export function greywakeShoreProfile(x){
 if(x<GREYWAKE_SHORE_BOUNDS.left||x>=GREYWAKE_SHORE_BOUNDS.right)return null;
 const offset=x-GREYWAKE_SHORE_BOUNDS.left,index=Math.floor(offset),u=offset-index,i=index*3;
 return [profile[i]+(profile[i+3]-profile[i])*u,profile[i+1]+(profile[i+4]-profile[i+1])*u,profile[i+2]+(profile[i+5]-profile[i+2])*u];
}
const coastAt=greywakeShoreProfile;

export function greywakeShoreAt(x,y){
 const b=GREYWAKE_SHORE_BOUNDS;
 if(x<b.left||x>=b.right||y<b.top||y>=b.bottom)return null;
 const [cliff,water,reef]=coastAt(x);
 if(y<cliff||y>=reef)return null;
 return y<water?'sand':'shallow';
}

export function greywakeShoreDepth(x,y){
 const {left,top,right,bottom}=GREYWAKE_SHORE_BOUNDS;
 if(x<left||x>=right||y<top||y>=bottom)return null;
 const [,water,reef]=coastAt(x);
 return Math.max(0,(y-water)/Math.max(1,reef-water));
}

const dry=['#bfa77d','#c7ae82','#ceb58a','#d5bb91','#dec49a'];
const damp=['#aa956f','#b7a17a','#c1aa80','#c9b287','#d0b98b'];
const toe=['#807962','#9a896a','#b3a079','#c0a779'];
const tileSize=512,rasterScale=2,tiles=new Map();

function sandGrain(x,y){
 let n=Math.imul(x,374761393)^Math.imul(y,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
}

function sandNoise(x,y){
 const col=Math.floor(x),row=Math.floor(y),dx=x-col,dy=y-row;
 const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
 const a=sandGrain(col,row),b=sandGrain(col+1,row),c=sandGrain(col,row+1),d=sandGrain(col+1,row+1);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}

function buildShoreTile(left,top){
 const size=tileSize/rasterScale;
 const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');
 tile.width=tile.height=size;
 const c=tile.getContext('2d');
 let filled=false;
 for(let col=0;col<size;col++){
  const x=left+col*rasterScale+rasterScale/2;
  if(x<GREYWAKE_SHORE_BOUNDS.left||x>=GREYWAKE_SHORE_BOUNDS.right)continue;
  const [cliff,water]=coastAt(x);
  const begin=Math.max(0,Math.ceil((cliff-top-rasterScale/2)/rasterScale));
  const end=Math.min(size,Math.ceil((water-top-rasterScale/2)/rasterScale));
  if(end<=begin)continue;
  filled=true;
  for(let row=begin;row<end;){
   const y=top+row*rasterScale+rasterScale/2;
   const broad=sandNoise(x*.019,y*.028),fine=sandNoise(x*.083,y*.097);
   const grain=sandGrain(Math.floor(x/4),Math.floor(y/4));
   const dune=broad*.67+fine*.27+grain*.06;
   const tone=Math.min(4,Math.max(0,Math.round(dune*4)));
   const fromWater=water-y,fromCliff=y-cliff;
   const skirt=13+4*Math.sin(x*.026+y*.009)+3*(fine-.5);
   const moisture=Math.max(0,Math.min(1,(skirt+10-fromWater)/13));
   const blend=Math.max(0,Math.min(1,moisture+(grain-.5)*.18));
   // A dithered, gradually drying edge (never a broad brown scallop).
   const band=blend>grain?damp:dry;
   const count=fromWater<34||fromCliff<22||grain>.85?1:Math.min(2-(top/rasterScale+row)%2,end-row);
   c.fillStyle=fromCliff<14&&grain>Math.max(0,fromCliff/14-.10)?toe[Math.min(3,Math.floor(fromCliff/4))]:band[tone];
   c.fillRect(col,row,1,count);
   row+=count;
  }
 }
 if(!filled)return null;
 for(let y=top+4;y<top+tileSize;y+=8)for(let x=left+4;x<left+tileSize;x+=8){
  const n=sandGrain(x,y);
  if(n>.12||greywakeShoreAt(x,y)!=='sand'||greywakeShoreAt(x+3,y)!=='sand')continue;
  const [,water]=coastAt(x);
  const margin=water-y;
  // Individual shell fragments and tide-sorted pebbles stay subtle at the
  // actual world scale; their positions and silhouettes are stable per tile.
  c.fillStyle=n<.017?'#e7d1a6':n<.05?'#a38a655f':'#c2a47c7f';
  c.fillRect((x-left)/rasterScale,(y-top)/rasterScale,n<.017?2:1,1);
  if(margin>19&&margin<102&&n<.006&&greywakeShoreAt(x+5,y+3)==='sand'){
   const px=(x-left)/rasterScale,py=(y-top)/rasterScale;
   c.fillStyle='#9c896b';c.fillRect(px,py+1,3,1);
   c.fillStyle=n<.003?'#ebe0bc':'#aba18a';c.fillRect(px+1,py,2,1);
  }
 }
 return tile;
}

export function drawGreywakeShore(c,bounds){
 const b=GREYWAKE_SHORE_BOUNDS,left=Math.max(b.left,bounds.left),top=Math.max(b.top,bounds.top);
 const right=Math.min(b.right,bounds.right),bottom=Math.min(b.bottom,bounds.bottom);
 if(left>=right||top>=bottom)return;
 c.save();c.imageSmoothingEnabled=false;
 for(let y=Math.floor(top/tileSize)*tileSize;y<bottom;y+=tileSize)for(let x=Math.floor(left/tileSize)*tileSize;x<right;x+=tileSize){
  const key=x+y*32;
  if(!tiles.has(key))tiles.set(key,buildShoreTile(x,y));
  const tile=tiles.get(key);
  if(tile)c.drawImage(tile,x,y,tileSize,tileSize);
 }
 c.restore();
}

export function drawGreywakeShoreMap(c){
 const {left,right}=GREYWAKE_SHORE_BOUNDS;
 c.beginPath();c.moveTo(left,coastAt(left)[0]);
 for(let x=left+8;x<right;x+=8)c.lineTo(x,coastAt(x)[0]);
 c.lineTo(right-.01,coastAt(right-.01)[0]);c.lineTo(right-.01,coastAt(right-.01)[1]);
 for(let x=right-8;x>left;x-=8)c.lineTo(x,coastAt(x)[1]);
 c.lineTo(left,coastAt(left)[1]);c.closePath();c.fillStyle='#baa071';c.fill();
}