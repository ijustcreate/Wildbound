import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
// Articulated native projected whale: the horizontal flukes supply the
// vertical propulsive stroke, and pectoral fins counterbalance it.
export const loadWhaleDirections=()=>Promise.resolve(true);
const palette=['#263c49','#344f5d','#425f6c','#4f6c76','#5c7781','#6d878b'];
const submergedPalette=['#183a45','#214550','#2b515c','#355b65','#41656d','#50747a'];
const fit=(v,a,b)=>Math.max(a,Math.min(b,v));
export function whaleSwimPose(time=0,speed=49){
 const cadence=.78+.30*fit((speed||0)/75,0,1),phase=time*Math.PI*2*cadence;
 return {phase,tailLift:Math.sin(phase-.8)*8,tailAngle:Math.cos(phase-.55)*.34,finLift:Math.sin(phase*.5+1.3)*3.2};
}
// Reusable bounded scratch: exact triangle coverage, shared interpolated
// vertex lighting and depth remove faceted rings and transparent raster cracks.
// No readback, offscreen allocation, per-frame image upload or emissive seams.
let whaleDepth=new Float32Array(1),whaleTone=new Uint8Array(1);
const bodyCache=new Map();
function paintJoinedBody(c,verts,color,key){
 const cached=bodyCache.get(key);if(cached){for(const r of cached.runs){c.fillStyle=color(r[3]);c.fillRect(r[0],r[1],r[2],1);}return cached.contains;}
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const row of verts)for(const p of row){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);}
 left=Math.floor(left);right=Math.ceil(right);top=Math.floor(top);bottom=Math.ceil(bottom);
 const w=right-left+1,h=bottom-top+1,n=w*h;if(whaleDepth.length<n){whaleDepth=new Float32Array(n);whaleTone=new Uint8Array(n);}
 whaleDepth.fill(-Infinity,0,n);whaleTone.fill(255,0,n);
 const triangle=(a,b,d)=>{
  const ax=a.x,ay=a.y,bx=b.x-ax,by=b.y-ay,dx=d.x-ax,dy=d.y-ay,inv=bx*dy-by*dx;if(Math.abs(inv)<1e-8)return;
  const x0=Math.max(left,Math.floor(Math.min(a.x,b.x,d.x))),x1=Math.min(right,Math.ceil(Math.max(a.x,b.x,d.x))),y0=Math.max(top,Math.floor(Math.min(a.y,b.y,d.y))),y1=Math.min(bottom,Math.ceil(Math.max(a.y,b.y,d.y)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const px=x+.5-ax,py=y+.5-ay,u=(px*dy-py*dx)/inv,v=(bx*py-by*px)/inv,t=1-u-v;
   if(u<-.00001||v<-.00001||t<-.00001)continue;
   const at=(y-top)*w+x-left,z=t*a.d+u*b.d+v*d.d;if(z<whaleDepth[at])continue;
   whaleDepth[at]=z;whaleTone[at]=Math.round(t*a.shade+u*b.shade+v*d.shade);
  }
 };
 for(let j=1;j<verts.length;j++)for(let k=0;k<24;k++){
  const next=(k+1)%24,a=verts[j-1][k],b=verts[j][k],d=verts[j][next],e=verts[j-1][next];triangle(a,b,d);triangle(a,d,e);
 }
 // Rounded ends are completely capped, even when seen head-on.
 for(const j of [0,verts.length-1]){const row=verts[j],mid=row.reduce((a,p)=>({x:a.x+p.x/24,y:a.y+p.y/24,d:a.d+p.d/24,shade:a.shade+p.shade/24}),{x:0,y:0,d:0,shade:0});for(let k=0;k<24;k++)triangle(mid,row[k],row[(k+1)%24]);}
 const runs=[],ranges=Array.from({length:h},()=>[Infinity,-Infinity]);
 for(let y=0;y<h;y++){let x=0;while(x<w){const tone=whaleTone[y*w+x],from=x++;while(x<w&&whaleTone[y*w+x]===tone)x++;if(tone!==255){const xx=left+from;runs.push([xx,top+y,x-from,tone]);ranges[y][0]=Math.min(ranges[y][0],xx);ranges[y][1]=Math.max(ranges[y][1],left+x-1);c.fillStyle=color(tone);c.fillRect(xx,top+y,x-from,1);}}}
 const contains=(x,y)=>{const r=ranges[y-top];return !!r&&x>=r[0]&&x<=r[1];};if(bodyCache.size>=48)bodyCache.delete(bodyCache.keys().next().value);bodyCache.set(key,{runs,contains});return contains;
}
export function paintWhaleDirection(c,d,{submerged=false,reveal=0,time=0,speed=49}={}){
 const a=-d*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a),motion=whaleSwimPose(time,speed);motion.tailLift=Math.round(motion.tailLift*2)/2;
 const project=([x,y,z])=>({x:Math.round((x*ca+y*sa)*1.3),y:Math.round((y*ca-x*sa)*.66*1.3-z*1.3),depth:y*ca-x*sa});
 const draw=(points,color,join=true)=>{const q=points.map(project);pixelPolygon(c,q,color);if(join)for(let i=0;i<q.length;i++)pixelLine(c,q[i],q[(i+1)%q.length],color,1);};
 const color=i=>submerged?submergedPalette[fit(Math.round(i*.65+reveal*2.2),0,5)]:palette[fit(i,0,5)];
 // Tailstock is progressively displaced from the still broad trunk, so its
 // fluke root always comes from the final physical ring.
 const rings=[[-87,6.6,10+motion.tailLift,5.2],[-70,10.5,12+motion.tailLift*.58,8],[-49,22,17+motion.tailLift*.17,16],[-22,33,22,23],[9,41,27,28],[37,40,29,29],[55,34,28,25],[65,23,26,18],[70,9,25,8],[71,.7,24,1]];
 const root=rings[0],fluke=(x,y,z)=>[x,root[0]+y,root[2]+z+y*motion.tailAngle];
 draw([fluke(-5,3,0),fluke(5,3,0),fluke(8,-12,0),fluke(0,-11,0),fluke(-8,-12,0)],color(2));
 for(const side of [-1,1]){
  draw([fluke(side*5,2,0),fluke(side*17,-8,1),fluke(side*37,-16,2),fluke(side*46,-20,.5),fluke(side*43,-29,-.5),fluke(side*29,-31,-1),fluke(side*12,-24,-1),fluke(0,-10,0)],color(1));
  draw([fluke(side*5,1,1),fluke(side*17,-8,2),fluke(side*37,-16,2),fluke(side*43,-20,.6),fluke(side*27,-27,0),fluke(side*11,-22,0),fluke(0,-10,1)],color(3));
  // A broad, subdued membrane tone replaces the bright seam down the fluke.
 }
 const fin=side=>{
  const z=motion.finLift*(side===1?.82:1),pts=[[side*19,17,22],[side*27,15,20],[side*42,7,15],[side*59,-14,9+z*.45],[side*67,-37,2+z],[side*63,-44,0+z],[side*46,-32,5+z*.8],[side*34,-12,12],[side*26,-3,18],[side*17,-5,18]];
  draw(pts,color(1));draw([[side*29,13,21],[side*42,6,15],[side*59,-15,10+z*.45],[side*65,-37,3+z],[side*59,-38,2+z],[side*44,-29,6+z*.8],[side*32,-11,12]],color(2));
 };
 const near=side=>side*(-sa)>.13;
 for(const side of [-1,1])if(!near(side))fin(side);
 const verts=rings.map(([y,rx,z,rz],j)=>Array.from({length:24},(_,k)=>{
  const angle=k*Math.PI/12,nx=Math.cos(angle),nz=Math.sin(angle),x=nx*rx,zz=z+nz*rz,u=x*ca+y*sa,v=y*ca-x*sa;
  const lo=rings[Math.max(0,j-1)],hi=rings[Math.min(rings.length-1,j+1)],dy=hi[0]-lo[0]||1;
  const ny=-(nx*nx*(hi[1]-lo[1])+nz*nz*(hi[3]-lo[3])+nz*(hi[2]-lo[2]))/dy,L=Math.hypot(nx,ny,nz);
  const light=(.76*nz-.27*nx*ca-.16*ny)/L;
  return {x:u*1.3,y:v*.66*1.3-zz*1.3,d:v-zz*.015,shade:fit(2.3+light*2.4,0,5)};
 }));
 const onBody=paintJoinedBody(c,verts,color,d+':'+Math.round(motion.tailLift*2));
 const detailRect=(x,y,w,h,col)=>{c.fillStyle=col;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(onBody(x+i,y+j))c.fillRect(x+i,y+j,1,1);};
 const detailLine=(a,b,col)=>{const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let i=0;i<=n;i++)detailRect(Math.round(a.x+(b.x-a.x)*i/n),Math.round(a.y+(b.y-a.y)*i/n),1,1,col);};
 for(const side of [-1,1])if(near(side))fin(side);
 if(![3,4,5].includes(d)){
  for(const side of [-1,1])if(side*(-sa)+ca*.43>.08){
   const eye=project([side*30,53,26]);detailRect(eye.x-2,eye.y-1,4,2,submerged?'#173d47':'#152c36');
   if(!submerged||reveal>.19){detailRect(eye.x-1,eye.y-1,1,1,submerged?'#638689':'#c6bd8c');}
   const p0=project([side*34,37,11]),p1=project([side*29,54,12]),p2=project([side*10,69,17]);detailLine(p0,p1,color(1));detailLine(p1,p2,color(1));
   if(!submerged||reveal>.19)for(let i=0;i<3;i++)detailLine(project([side*(28-i*3),46+i*3,12]),project([side*(26-i*3),51+i*2,8]),color(2));
  }
 }
 // Dorsal blowhole is visible only from a forward/side projection and
 // remains subtle beneath the water; no new surfacing state is introduced.
 if(ca>-.25&&(!submerged||reveal>.19)){const b=project([0,34,57]);detailRect(b.x-3,b.y-1,6,2,color(1));detailRect(b.x-2,b.y-2,4,1,color(4));}
 return true;
}
