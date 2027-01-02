import {HOLLOW_BOUNDS,HOLLOW_EXIT,HOLLOW_NAV,HOLLOW_OUTLINE,HOLLOW_ROCKS,HOLLOW_WATER,HOLLOW_GATE,MOUNTAIN_ASCENT,MOUNTAIN_BOUNDS,MOUNTAIN_CAVE_TRAIL,MOUNTAIN_DESCENTS,MOUNTAIN_OCEAN_DESCENT,MOUNTAIN_OUTLINE,MOUNTAIN_SUMMIT,MOUNTAIN_UPPER_HEIGHT,MOUNTAIN_UPPER_START,mountainHeight,mountainTerrainBlocked,mountainLand,mountainTrail} from './wild-mountain-layout.mjs';
import {drawMountainPennant,mountainPines,paintHollowPathDetails,paintMountainPines,paintMountainSlopeDetails,paintMountainTrailDetails,paintMountainTrailVerges} from './wild-mountain-details.mjs';
import {railwayStream,streamImage} from './railway-stream.mjs';
import {drawGreywakeShore,drawGreywakeShoreMap,GREYWAKE_SHORE_BOUNDS,greywakeShoreProfile} from './wild-mountain-shore.mjs';
import {twilightMapColors} from './twilight-minimap-style.mjs';

const mountainStone=['#3d5351','#435b56','#4c625a','#586e63','#61766a','#6d8072'];
const caveStone=['#192b33','#203840','#28454a','#355258','#426267','#4d6f71'];
const mountainRidges=[
 [[14960,6530],[15680,6180],[15970,6650],[15610,7400],[15360,7670]],
 [[15350,6250],[16270,5710],[16560,6080],[16060,6950],[15690,7530]],
 [[15930,5940],[16600,5610],[16920,5900],[16690,6590],[15930,7290]],
 [[16710,5650],[17450,5690],[17150,6380],[16890,7110],[16450,7790],[16020,7920]],
 [[17350,5700],[18000,5840],[17770,6350],[17590,6990],[16720,8190],[16410,8120],[17010,6570],[17081,6450],[17056,6438],[17114,6386],[17074,6368],[17143,6320],[17118,6282],[17175,6240],[17149,6204],[17214,6134]],
 [[17930,5890],[18530,6170],[18250,6730],[17720,7180],[17410,8070],[16920,8280]],
 [[18440,6190],[18820,6760],[18560,7340],[18140,7730],[17500,8220],[17260,8310]],
];
function grain(x,y){
 let n=Math.imul(x|0,1911520717)^Math.imul(y|0,148694059);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
}
const rasterSize=2;
const upperBounds={left:16220,top:5650,right:18280,bottom:7470};
const lowerAscent=MOUNTAIN_ASCENT.slice(0,MOUNTAIN_UPPER_START+1),upperAscent=MOUNTAIN_ASCENT.slice(MOUNTAIN_UPPER_START);
const visible=(bounds,scene)=>bounds.left<scene.right&&bounds.right>scene.left&&bounds.top<scene.bottom&&bounds.bottom>scene.top;
const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function trace(ctx,points){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
}
function fill(ctx,points,color){trace(ctx,points);ctx.fillStyle=color;ctx.fill();}
function line(ctx,points,width,color){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function insideRaster(bounds,draw){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(Math.ceil((bounds.right-bounds.left)/rasterSize),Math.ceil((bounds.bottom-bounds.top)/rasterSize)):document.createElement('canvas');
 canvas.width=Math.ceil((bounds.right-bounds.left)/rasterSize);canvas.height=Math.ceil((bounds.bottom-bounds.top)/rasterSize);
 const c=canvas.getContext('2d');c.scale(1/rasterSize,1/rasterSize);c.translate(-bounds.left,-bounds.top);draw(c);return canvas;
}
function paintRaster(ctx,bounds,art){
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(art,bounds.left,bounds.top,art.width*rasterSize,art.height*rasterSize);ctx.restore();
}
function scree(c,bounds,palette,step,seed){
 for(let y=bounds.top;y<bounds.bottom;y+=step)for(let x=bounds.left;x<bounds.right;x+=step){
  const n=grain(x+seed,y),m=grain(x,y+seed),px=x+Math.floor(n*step/4)*4,py=y+Math.floor(m*step/4)*4;
  if(n<.22)continue;
  const w=4+Math.floor(m*4)*4;
  box(c,px,py,w,4,palette[Math.floor(n*palette.length)]);
  if(m>.62)box(c,px+4,py+4,Math.floor(w/2),4,palette[1]);
 }
}
const trailCenters=trail=>trail.map(([x,y])=>[x,y]);
function trailStrip(trail,start,end,offset=0){
 const [ax,ay,az,aw]=trail[start],[bx,by,bz,bw]=trail[end],length=Math.hypot(bx-ax,by-ay);
 const nx=(ay-by)/length,ny=(bx-ax)/length;
 return [[ax+nx*aw,ay-az+ny*aw+offset],[bx+nx*bw,by-bz+ny*bw+offset],[bx-nx*bw,by-bz-ny*bw+offset],[ax-nx*aw,ay-az-ny*aw+offset]];
}
const trailTop=(height,high)=>high?(height>430?'#9eb4b7':height>375?'#a9b2a4':height>330?'#ac9c81':height>130?'#a18a6d':'#a48761'):'#a58b65';

function trailTexture(c,a,b,high){
 const [ax,ay,az,aw]=a,[bx,by,bz,bw]=b,dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy);
 const nx=dy/length,ny=-dx/length;
 for(let d=7;d<length-5;d+=7){
  const t=d/length,insideWidth=aw+(bw-aw)*t,rootX=ax+dx*t,rootY=ay+dy*t-(az+(bz-az)*t);
  const height=az+(bz-az)*t;
  for(let lane=-3;lane<=3;lane++){
   const n=grain(Math.round(rootX)+lane*31,Math.round(rootY)+lane*7);
   if(n<(Math.abs(lane)>1?.32:.6))continue;
   const frost=height>=399||height>=324&&Math.abs(lane)>1&&n>1-(height-324)/77;
   const offset=(lane*.276+(grain(d,lane+ax)-.5)*.31)*insideWidth;
   const x=Math.round((rootX+nx*offset)/2)*2,y=Math.round((rootY+ny*offset)/2)*2;
   if(Math.abs(lane)>=2&&n>.74){
    const w=3+Math.floor(grain(x,y)*7),h=2+Math.floor(grain(y,x)*3);
    fill(c,[[x-w,y+1],[x-w+2,y-h],[x+1,y-h-1],[x+w,y-1],[x+w-2,y+h],[x-2,y+h+1]],'#846e58');
    const stone=frost?(n>.83?'#b3c4c2':'#a0afb0'):(n>.83?'#baa589':'#a99277');
    const crest=frost?(n>.83?'#d4deda':'#bccdcc'):(n>.83?'#cfb99a':'#bda385');
    fill(c,[[x-w+1,y],[x-w+2,y-h],[x+1,y-h-1],[x+w,y-1],[x+w-2,y+h-1],[x-2,y+h-1]],stone);
    line(c,[[x-w+2,y-h+1],[x+1,y-h-1]],2,crest);
    if(n>.89)line(c,[[x+1,y-h+1],[x+4,y],[x+1,y+3]],1,'#83725d');
   }else if(frost&&n>.73&&Math.abs(lane)>1){
    box(c,x-6,y,14,4,'#b4c5c4');
    box(c,x-2,y-2,8,2,'#d2dad4');
    box(c,x+5,y+2,7,2,'#859a9b');
   }else{
    box(c,x,y,2+Math.floor(n*4)*2,n>.8?4:2,n>.6?(frost?'#bdccca':high?'#baa78e':'#bb9c75'):'#756554');
    if(n>.74)box(c,x+2,y+2,2,2,'#836c57');
    if(n>.83&&Math.abs(lane)<2){
     box(c,x-6,y+3,5+Math.floor(n*10),2,frost?'#cdcebd66':'#b3966f99');
     box(c,x-3,y+5,4+Math.floor(grain(y,x)*8),2,frost?'#8ba3a177':'#987f6299');
    }
   }
  }
 }
}

function paintTrail(c,trail,high){
 for(let i=1;i<trail.length;i++){
  const a=trail[i-1],b=trail[i],strip=trailStrip(trail,i-1,i);
  const north=strip[0][1]+strip[1][1]<strip[2][1]+strip[3][1];
  const [p,q]=north?[strip[3],strip[2]]:[strip[0],strip[1]];
  const height=(a[2]+b[2])*.5,depth=high?Math.min(94,height*.24):0;
  // A trail at world ground level is a worn path, not an artificial raised road.
  // Elevated runs have fractured natural rock faces, facing screen south.
  if(depth<5){
   fill(c,[p,q,[q[0],q[1]+5],[p[0],p[1]+5]],'#4b584a69');
   continue;
  }
  fill(c,[p,q,[q[0]-11,q[1]+depth+10],[p[0]-13,p[1]+depth+10]],'#263b3a85');
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]),parts=Math.max(1,Math.ceil(len/36));
  for(let j=0;j<parts;j++){
   const t=j/parts,u=(j+1)/parts,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;
   const ex=p[0]+(q[0]-p[0])*u,ey=p[1]+(q[1]-p[1])*u,n=grain(x,y),m=grain(ex,ey);
   const a0=[x,y],b0=[ex,ey],a1=[x-4,y+depth*(.75+n*.23)],b1=[ex-4,ey+depth*(.75+m*.23)];
   fill(c,[a0,b0,b1,a1],n>.62?'#526762':n>.25?'#40534f':'#344947');
   const mid=[(x+ex)*.5-3,(y+ey)*.5+depth*(.38+n*.12)];
   fill(c,[a0,b0,mid,a1],n>.55?'#61736b':'#4d6259');
   fill(c,[mid,b1,a1],n>.55?'#344846':'#2e403f');
   line(c,[[x+2,y+2],[ex-3,ey+3]],3,height>375?'#b4c8c6':'#9c9b7c');
   line(c,[[x-1,y+depth*.21],[mid[0],mid[1]],[a1[0]+7,a1[1]-3]],2,'#293d3c');
   if(n>.48)line(c,[[mid[0]-5,mid[1]+4],[b1[0]-7,b1[1]-depth*.3]],3,'#849085');
  }
 }
 for(let i=1;i<trail.length;i++){
  const a=trail[i-1],b=trail[i],strip=trailStrip(trail,i-1,i),height=(a[2]+b[2])*.5;
  fill(c,strip,trailTop(height,high));
  for(const [u,v] of [[strip[0],strip[1]],[strip[3],strip[2]]]){
   const length=Math.hypot(v[0]-u[0],v[1]-u[1]);
   for(let j=0;j<length;j+=8){
    const k=j/length,x=u[0]+k*(v[0]-u[0]),y=u[1]+k*(v[1]-u[1]),n=grain(x,y);
    const w=4+Math.floor(n*7),h=height<20?2+Math.floor(grain(y,x)*4):3+Math.floor(grain(y,x)*7);
    fill(c,[[x-w,y],[x-5,y-h],[x+5,y-h+2],[x+w,y+2],[x+4,y+h],[x-6,y+h-2]],height>399?'#94a8ac':n>.55?'#716955':'#7e755f');
    box(c,x-4,y-h,9,2,height>399?'#d2e4de':'#bda586');
   }
  }
 }
 // Round each switchback with the same surface width the movement system uses.
 for(let i=0;i<trail.length-(high?1:0);i++){
  const [x,y,z,r]=trail[i];
  c.beginPath();c.arc(x,y-z,r,0,Math.PI*2);c.fillStyle=trailTop(z,high);c.fill();
 }
 const center=trail.map(([x,y,z])=>[x,y-z]);
 // The upper layer's round landing covers the incoming tread. Continue the
 // stones over that landing along the projected slope of the lower trail.
 if(trail===upperAscent){
  const [x,y,z,r]=trail[0],[ax,ay,az]=lowerAscent.at(-2);
  const t=(r+4)/Math.hypot(ax-x,ay-az-y+z);
  center.unshift([x+(ax-x)*t,y-z+(ay-az-y+z)*t]);
 }
 c.save();c.lineCap=trail===upperAscent?'butt':'round';c.lineJoin='round';
 const worn=[];
 for(let i=1;i<center.length;i++){
  const [x,y]=center[i-1],[u,v]=center[i],len=Math.hypot(u-x,v-y);
  for(let j=0;j<len;j+=22){
   const f=j/len,k=Math.sin(Math.PI*f)*(Math.sin(j/53)*10+grain(x,j)*5);
   worn.push([x+(u-x)*f+(v-y)*k/len,y+(v-y)*f-(u-x)*k/len]);
  }
 }
 worn.push(center.at(-1));center.splice(0,center.length,...worn);
 line(c,center,high?88:83,high?'#a99377':'#aa906c');
 line(c,center,high?66:64,high?'#b29d80':'#b49a74');
 c.lineCap='round';
 line(c,center,high?48:40,high?'#b8a183':'#bc9f78');
 const frostStart=trail.findIndex(point=>point[2]>=399);
 if(frostStart>=0&&frostStart<trail.length-1){
  const frozenTread=center.slice(center.findIndex(([x,y])=>x===trail[frostStart][0]&&y===trail[frostStart][1]-trail[frostStart][2]));
  line(c,frozenTread,64,'#7c8886');
  line(c,frozenTread,50,'#adb5a9');
 }
 c.restore();
 if(trail===upperAscent){
  const [x,y]=center[0],end=trail[0];
  trailTexture(c,[x,y+end[2],end[2],end[3]],end,high);
 }
 for(let i=1;i<trail.length;i++)trailTexture(c,trail[i-1],trail[i],high);
 paintMountainTrailVerges(c,trail,high);
}
function mountainFoot(c){
 // The decorative toe of the rock face may extend beyond the mountain's
 // base mesh, but it must not overpaint the shared swimmable shelf. This
 // clip is built only during the cached lower mountain raster.
 const shore=GREYWAKE_SHORE_BOUNDS,m=MOUNTAIN_BOUNDS;
 c.save();c.beginPath();
 c.rect(m.left,m.top,shore.left-m.left,m.bottom-m.top);
 c.rect(shore.right,m.top,m.right-shore.right,m.bottom-m.top);
 c.moveTo(shore.left,m.top);c.lineTo(shore.right,m.top);
 for(let x=shore.right-.01;x>=shore.left;x-=2)c.lineTo(x,greywakeShoreProfile(x)[1]);
 c.lineTo(shore.left,greywakeShoreProfile(shore.left)[1]);c.closePath();c.clip();
 const center=[17040,7000];
 for(const [i,a]of MOUNTAIN_OUTLINE.entries()){
  const b=MOUNTAIN_OUTLINE[(i+1)%MOUNTAIN_OUTLINE.length];
  // The east cliff meets open water directly. Greywake's beach begins
  // on the next face and already supplies the shoreline at that corner.
  if(i<9||i>13)continue;
  const outside=([x,y],n)=>[x+(x-center[0])*n,y+(y-center[1])*n];
  fill(c,[a,b,outside(b,.036),outside(a,.048)],'#465650');
  fill(c,[outside(a,.033),outside(b,.036),outside(b,.068),outside(a,.064)],'#686e5c');
  line(c,[outside(a,.062),outside(b,.066)],5,'#8b8770');
  for(let j=1;j<10;j++){
   const t=j/10,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,n=grain(x,y),q=outside([x,y],.014+n*.04);
   const w=12+Math.floor(n*27);
   fill(c,[[q[0]-w,q[1]],[q[0]-w*.4,q[1]-12],[q[0]+w*.58,q[1]-19],[q[0]+w,q[1]+5],[q[0],q[1]+12]],n>.5?'#596b61':'#4e5d50');
   line(c,[[q[0]-w*.4,q[1]-12],[q[0]+w*.58,q[1]-19]],3,'#9a9980');
  }
 }
 c.restore();
}
function paintDescentMarks(c,upper){
 for(const {launch:[x,y],landing:[lx,ly],water}of [...MOUNTAIN_DESCENTS,MOUNTAIN_OCEAN_DESCENT]){
  const z=mountainHeight({},x,y),endZ=mountainHeight({},lx,ly);
  if((z>=MOUNTAIN_UPPER_HEIGHT)!==upper)continue;
  const dx=lx-x,dy=ly-y+(water?0:z-endZ),span=Math.hypot(dx,dy),u=dx/span,v=dy/span;
  for(const offset of [-13,3]){
   const sx=x+u*offset,sy=y-z+v*offset;
   const points=[[sx-u*6-v*9,sy-v*6+u*9],[sx+u*3,sy+v*3],[sx-u*6+v*9,sy-v*6-u*9]];
   line(c,points,7,'#49564c');line(c,points,3,'#e1c997');
  }
  if(water)continue;
  for(const side of [-1,1]){
   const px=lx-16*v*side,py=ly-endZ+16*u*side;
   fill(c,[[px-7,py+3],[px-3,py-3],[px+4,py-5],[px+10,py+1],[px+2,py+6]],'#848675');
   line(c,[[px-3,py-3],[px+4,py-5]],2,'#bdb191');
  }
 }
}
function slopeBoulder(c,x,y,w){
 const form=grain(x+13,y-31),lean=grain(y,x)-.5;
 const split=grain(x-37,y+21)>.5;
 const h=w*(.34+form*.38+(split ? .14 : 0)),dx=lean*w*.34;
 const left=[x-w*.45,y-8],ridge=[x-w*.31+dx,y-h*.83];
 const peak=[x+w*.14+dx,y-h],right=[x+w*.47,y-h*.48];
 const joint=[x+w*lean*.6,y-h*.21],base=[x+w*.1,y+11];
 const crown=split?[ridge,[x+dx-4,y-h*.76],[x+dx+1,y-h*.91],peak]:[ridge,peak];
 fill(c,[left,...crown,right,[x+w*.52,y+4],base],'#2e3d39');
 fill(c,[left,...crown,[right[0]-7,right[1]],joint],form>.55?'#728074':'#64766a');
 fill(c,[left,joint,base,[x-w*.34,y+3]],'#43564f');
 line(c,[[ridge[0]+3,ridge[1]+4],split?[x+dx-5,y-h*.66]:[peak[0]-4,peak[1]+4]],3,'#899381');
 if(form>.45||split)line(c,[[peak[0]-7,peak[1]+1],[x+dx-4,y-h*.63],[x+dx+1,y-h*.53],joint],2,'#3c4c47');
 if(!split&&lean>.25){
  // A lower slab breaks away across the shaded face.
  fill(c,[[x-12,y-5],[x+8,y-15],[x+25,y-8],[x+31,y+7],[x+5,y+14],[x-14,y+9]],'#35433f');
  fill(c,[[x-12,y-5],[x+8,y-15],[x+25,y-8],[x+9,y+1]],'#788372');
  line(c,[[x-7,y-5],[x+8,y-12]],2,'#a09d83');
 }
 if(lean<0){
  const u=x-w*.38;
  fill(c,[[u-9,y+2],[u-3,y-8],[u+9,y-5],[u+12,y+5],[u,y+7]],'#35433f');
  fill(c,[[u-9,y+2],[u-3,y-8],[u+9,y-5],[u+2,y]],'#647164');
 }
}
// Greywake's open lower approach must read as ground, not an impassable
// rock face. The same collision predicate as locomotion defines this mask.
const foothillBounds={left:MOUNTAIN_BOUNDS.left,right:15732,top:MOUNTAIN_BOUNDS.top,bottom:MOUNTAIN_BOUNDS.bottom};
const foothillOpen=(x,y)=>mountainLand(x,y)&&!mountainTerrainBlocked({},x,y,0)&&mountainHeight({},x,y)<1;
let foothillPath;
function mountainFoothillPath(){
 if(foothillPath)return foothillPath;
 const step=12,{left,right,top,bottom}=foothillBounds,path=new Path2D();
 // Only lower western land is painted here. Greywake's separate shore layer
 // is drawn afterwards and retains its actual swimming/land boundaries.
 for(let y=top;y<bottom;y+=step){
  let run=null;
  for(let x=left;x<=right;x+=step){
   const valid=x<right&&foothillOpen(x+step*.5,y+step*.5);
   if(valid&&run===null)run=x;
   if(!valid&&run!==null){path.rect(run,y,x-run,step);run=null;}
  }
 }
 return foothillPath=path;
}
function paintMountainFoothills(c){
 const step=12,{left,right,top,bottom}=foothillBounds,path=mountainFoothillPath(),d={},open=foothillOpen;
 c.save();c.clip(path);
 box(c,left,top,right-left,bottom-top,'#546f45');
 for(let y=top;y<bottom;y+=36)for(let x=left;x<right;x+=42){
  const n=grain(x,y),m=grain(y,x);
  if(n<.27)continue;
  const col=n>.83?'#718451':n>.63?'#647a4b':n>.40?'#4e6842':'#496343',w=40+n*43,h=20+m*26;
  fill(c,[[x-8,y+7],[x+w*.25,y-6],[x+w*.73,y-3],[x+w,y+h*.45],[x+w*.62,y+h],[x+7,y+h*.77]],col);
 }
 scree(c,{left,top,right,bottom},['#526f46','#61764a','#728351','#435f3e'],18,109);
 // Fine grass tips and flat pebble clusters will not read as obstacles that
 // require collision. No tree trunks or high boulders inside this mask.
 for(let y=top;y<bottom;y+=32)for(let x=left;x<right;x+=34){
  const n=grain(x+9,y),u=x+Math.floor(n*13)*2,v=y+Math.floor(grain(y,x+7)*11)*2;
  if(n>.54){
   line(c,[[u-4,v],[u-1,v-4],[u+2,v]],2,'#3f5a3b');
   line(c,[[u+2,v],[u+5,v-6]],2,'#80915a');
   if(n>.84)line(c,[[u+8,v+3],[u+10,v-2]],2,'#6b8650');
  }else if(n<.07){box(c,u,v,7,4,'#69745e');box(c,u+1,v,6,2,'#94967b');}
 }
 c.restore();
 // The abrupt actual western slope boundary is a rocky foot rather than a
 // fake fence. Mark its blocked side only, with broken talus and dark seams.
 for(let y=top+12;y<bottom-12;y+=24)for(let x=15488;x<right;x+=step){
  if(!mountainLand(x,y)||!mountainTerrainBlocked(d,x,y,0)||mountainTrail(x,y))continue;
  const near=[[-step,0],[step,0],[0,-step],[0,step]].some(([dx,dy])=>open(x+dx,y+dy));
  if(!near)continue;
  const n=grain(x,y),w=10+n*15,h=8+grain(y,x)*13;
  const edge=open(x-step,y)?1:open(x+step,y)?-1:0,dx=edge*w*.45;
  fill(c,[[x-5+dx,y],[x-7+dx,y-h*.55],[x+w*.12+dx,y-h],[x+w*.55+dx,y-h*.4],[x+w*.45+dx,y+9],[x+dx,y+12]],'#30463e');
  fill(c,[[x-7+dx,y-h*.55],[x+w*.12+dx,y-h],[x+w*.55+dx,y-h*.4],[x+w*.16+dx,y+3],[x-3+dx,y+4]],n>.57?'#687c68':'#536b5c');
  line(c,[[x-4+dx,y-h*.48],[x+w*.12+dx,y-h+2]],2,'#899482');
 }
}
// Broad eroded strata and fractured rock ribs replace the giant, featureless
// flat polygons. All relief is baked once in the existing 2-unit raster.
function paintMountainRelief(c){
 for(const [i,r]of mountainRidges.entries()){
  const shade=mountainStone[(i+2)%mountainStone.length],a=r[0],b=r[1],tip=r[Math.min(2,r.length-1)],toe=r.at(-1);
  fill(c,r,shade);
  c.save();trace(c,r);c.clip();
  const minX=Math.min(...r.map(p=>p[0])),maxX=Math.max(...r.map(p=>p[0])),minY=Math.min(...r.map(p=>p[1])),maxY=Math.max(...r.map(p=>p[1]));
  // Break long slopes with tapered, slanted geological bands, then split
  // their faces into uneven blocks; palette expresses light from upper left.
  for(let y=minY-100,k=0;y<maxY+170;y+=88,k++){
   const band=[];
   for(let x=minX-30;x<maxX+95;x+=62){
    const t=(x-minX)/(maxX-minX||1),n=grain(x,y+i*177);
    band.push([x,y-t*94+(n-.5)*32]);
   }
   const n=grain(i,k),width=12+Math.floor(n*29);
   fill(c,[...band,...band.map(([x,y],j)=>[x-3,y+width+(grain(j,k)-.5)*14]).reverse()],k%3===0?'#293f4060':'#9b9f8750');
   line(c,band,3,k%3===0?'#485d58':'#8b978375');
   if(k%2===0){
    for(let j=1;j<band.length-1;j++){
     if(grain(j,k+i)<.23)continue;
     const [x,y]=band[j],size=26+grain(x,y)*39,lean=(grain(y,x)-.5)*26;
     fill(c,[[x,y],[x+size*.63,y-7],[x+size,y+size*.44],[x+lean+size*.4,y+size*.8],[x+lean-8,y+size*.5]],'#273c3d48');
     fill(c,[[x,y],[x+size*.63,y-7],[x+size*.48,y+size*.21],[x+lean-8,y+size*.5]],'#a7a68b33');
     line(c,[[x+size*.48,y+size*.21],[x+lean+size*.4,y+size*.8]],2,'#2d4243');
    }
   }
  }
  // Main ridge folds; softened transition into surrounding scree.
  line(c,[a,b,tip],6,'#9aa59166');line(c,[tip,toe],5,'#293d40b0');
  c.restore();
 }
}
// Larger crag silhouettes and ledge shelves add a genuinely mountainous
// depth cue to blocked rock, rather than additional walkable-looking dirt.
function paintMountainCrags(c){
 const d={};
 for(let y=5624;y<8180;y+=166)for(let x=15600;x<18780;x+=190){
  const n=grain(x+46,y),m=grain(y,x+29);
  if(n<.42)continue;
  const u=x+(m-.5)*78,v=y+(n-.5)*62;
  if(!mountainLand(u,v)||!mountainTerrainBlocked(d,u,v,12)||mountainTrail(u,v,-74))continue;
  const w=48+Math.floor(n*84),h=38+Math.floor(m*82),ice=v<6370;
  const a=[u-w*.62,v-3],b=[u-w*.46,v-h*.72],cc=[u-w*.09,v-h],e=[u+w*.2,v-h*.94],f=[u+w*.59,v-h*.42],g=[u+w*.56,v+4],foot=[u-w*.03,v+18];
  fill(c,[a,b,cc,e,f,g,foot],ice?'#3e565b':'#304540');
  fill(c,[a,b,cc,e,[u+w*.14,v-h*.48],[u-w*.2,v-h*.19]],ice?'#819b9a':'#7b8b77');
  fill(c,[[u-w*.2,v-h*.19],[u+w*.14,v-h*.48],e,f,g,foot],ice?'#627b7d':'#50685f');
  fill(c,[[u+w*.14,v-h*.48],e,f,g,[u+w*.34,v-h*.12]],ice?'#344e55':'#344b45');
  line(c,[b,cc,e],4,ice?'#beced0':'#a2a891');
  line(c,[[u-w*.41,v-h*.4],[u-w*.18,v-h*.47],[u+w*.14,v-h*.48],[u+w*.41,v-h*.29]],3,ice?'#a1bbbf':'#91a092');
  line(c,[[u-w*.2,v-h*.19],[u-w*.07,v-h*.09],foot],3,'#304540');
  if(ice&&m>.38){
   fill(c,[b,cc,e,[u+w*.09,v-h*.73],[u-w*.15,v-h*.67],[u-w*.36,v-h*.52]],'#b5c9cc');
   line(c,[b,cc,e],3,'#e1ebe6');
  }
  if(!ice&&m>.35){
   const k=u-w*.39;fill(c,[[k-14,v+5],[k-8,v-4],[k+7,v-6],[k+16,v+4],[k+2,v+12]],'#536e4d');
   line(c,[[k-6,v-3],[k+5,v-5]],3,'#8d9b69');
  }
 }
}
// Snow creeps down rock folds independently of the traversable tread. It
// is painted as broken deposits and never fills off-trail as a new route.
function paintMountainSnowfield(c){
 for(let y=5680;y<6440;y+=92)for(let x=16450;x<18360;x+=95){
  const n=grain(x+71,y),m=grain(y,x);
  if(n<.48+(y-5680)*.00034||!mountainLand(x,y)||!mountainTerrainBlocked({},x,y,10)||mountainTrail(x,y,-42))continue;
  const w=24+Math.floor(n*80),h=14+Math.floor(m*38);
  fill(c,[[x-w,y],[x-w*.62,y-h*.68],[x-w*.16,y-h],[x+w*.33,y-h*.63],[x+w*.77,y-h*.79],[x+w,y+3],[x+w*.46,y+h*.25],[x-w*.37,y+h*.37]],'#789497');
  fill(c,[[x-w*.57,y-h*.16],[x-w*.17,y-h*.78],[x+w*.25,y-h*.49],[x+w*.65,y-h*.68],[x+w*.77,y],[x+w*.12,y+h*.11],[x-w*.29,y+h*.16]],'#adbec1');
  line(c,[[x-w*.35,y-h*.38],[x-w*.17,y-h*.78],[x+w*.25,y-h*.49]],3,'#d4dedb');
 }
}
function mountainBase(c){
 mountainFoot(c);
 fill(c,MOUNTAIN_OUTLINE,'#4a5a4e');
 c.save();trace(c,MOUNTAIN_OUTLINE);c.clip();
 paintMountainRelief(c);
 for(const [i,ledge]of [
  [[15760,6060],[16340,5790],[16730,5770],[17110,5910],[16700,5965],[16290,6020]],
  [[17360,5900],[17790,5870],[18250,6190],[18340,6360],[17940,6200],[17540,6110]],
  [[17840,6640],[18460,6390],[18680,6640],[18540,6870],[18210,6860]],
  [[16180,7560],[16570,7460],[16870,7570],[16660,7710],[16340,7780]],
  [[17220,7960],[17650,7720],[18020,7700],[17890,7940],[17530,8130]],
 ].entries()){
  fill(c,ledge,i<2?'#62706a':'#536254');
  line(c,ledge.slice(1,4),8,i<2?'#899586':'#76836c');
  line(c,ledge.slice(3).map(([x,y])=>[x-9,y+13]),10,'#30453f');
 }
 scree(c,MOUNTAIN_BOUNDS,['#3d503c','#3e5346','#46564b','#6b7668','#667767','#4b604c'],20,17);
 for(let y=MOUNTAIN_BOUNDS.top;y<MOUNTAIN_BOUNDS.bottom;y+=96)for(let x=MOUNTAIN_BOUNDS.left;x<MOUNTAIN_BOUNDS.right;x+=112){
  const n=grain(x,y),px=x+Math.floor(n*23)*4,py=y+Math.floor(grain(x-11,y)*17)*4,w=22+Math.floor(n*17)*4;
  if(n<.72)continue;
  slopeBoulder(c,px,py,w);
 }
 for(let j=0;j<11;j++){
  const y=6170+j*28,x=17350-(y-5700)*.39+(grain(j,24)-.5)*72;
  slopeBoulder(c,x,y,21+grain(j,41)*43);
 }
 paintMountainSlopeDetails(c);
 paintMountainSnowfield(c);
 paintMountainCrags(c);
 paintMountainFoothills(c);
 c.restore();
 paintTrail(c,MOUNTAIN_CAVE_TRAIL,false);paintTrail(c,lowerAscent,true);
 // Carry the lower tread through both verge passes at the fork.
 const junction=[[15660,7180],[15701,7262],[15746,7352],[15780,7420]];
 c.save();c.lineCap='round';c.lineJoin='round';
 c.lineCap='butt';
 for(let k=0;k<9;k++){
  c.globalAlpha=(k+1)/9;
  const f=k/9;
  const span=[[15660+41*f,7180+82*f],[15660+41*(f+.13),7180+82*(f+.13)]];
  line(c,span,99,'#987654');
  line(c,span,70,'#a98565');
  line(c,span,48,'#ad8966');
 }
 const branch=junction.slice(1);
 line(c,branch,99,'#987654');line(c,branch,70,'#a98565');line(c,branch,48,'#ad8966');
 for(let j=0;j<120;j++){
  const x=15660+j,y=7180+j*2;
  const n=grain(j,42),dx=(grain(j,10)-.5)*80;
  c.fillStyle=n<.5?'#73553666':'#e3c5a075';c.fillRect(x+dx,y,2+j%6,2);
  if(j>32&&j%6===0)for(const side of [-1,1]){
   const sx=x+side*(52+grain(j,1)*13);
   box(c,sx,y,9,6,'#65554a');box(c,sx,y-2,8,5,'#8f806c');
  }
 }
 c.restore();
 paintMountainPines(c,false);
 paintMountainTrailDetails(c,false);
 paintDescentMarks(c,false);
}
function summitRim(c,rim){
 for(const i of [3,4,5]){
  const a=rim[i],b=rim[(i+1)%rim.length],deep=i===4?53:42;
  const lower=([x,y],delta=0)=>[x-4,y+deep+delta];
  fill(c,[a,b,lower(b),lower(a,6)],i===4?'#4a5753':'#414d4d');
  line(c,[[a[0],a[1]+4],[b[0],b[1]+4]],5,'#a2b5b4');
  line(c,[[a[0]-2,a[1]+deep*.56],[b[0]-4,b[1]+deep*.65]],5,'#5a7073');
  for(let j=1;j<=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/38);j++){
   const t=j*38/Math.hypot(b[0]-a[0],b[1]-a[1]),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
   const n=grain(x,y);line(c,[[x,y+10],[x-6,y+19+n*10],[x-2,y+deep-3]],n>.65?4:2,'#303f3e');
   if(n>.46)fill(c,[[x-11,y-4],[x+9,y],[x+3,y+9+n*11],[x-1,y+12+n*9],[x-5,y+6]],'#92acb1');
  }
 }
}
function summitIce(c,rim,x,y){
 fill(c,rim,'#637578');
 c.save();trace(c,rim);c.clip();c.translate(x,y);
 // Wind packs powder against the north rim and scours the center back to blue ice.
 fill(c,[[-165,-36],[-143,-64],[-113,-74],[-107,-99],[-77,-128],[-25,-150],[46,-152],
  [82,-135],[107,-122],[116,-100],[151,-89],[166,-58],[151,-32],[127,-25],[100,-29],[75,-12],
  [49,-16],[31,0],[-1,-5],[-21,10],[-61,-3],[-80,12],[-109,4],[-125,-9],[-153,-8]],'#91acb5');
 fill(c,[[-150,-47],[-120,-80],[-92,-89],[-86,-114],[-57,-130],[-28,-130],[2,-150],
  [61,-146],[85,-126],[115,-105],[145,-88],[158,-56],[138,-52],[113,-63],[94,-50],
  [57,-44],[29,-56],[5,-44],[-33,-51],[-55,-42],[-89,-54],[-107,-37],[-138,-37]],'#b0c6cd');
 fill(c,[[-130,-63],[-115,-78],[-90,-83],[-83,-108],[-54,-126],[-28,-125],[-9,-134],[24,-145],
  [61,-143],[84,-126],[106,-120],[118,-105],[141,-92],[140,-80],[121,-86],[106,-80],[83,-93],
  [61,-88],[41,-98],[16,-89],[-2,-99],[-25,-87],[-50,-93],[-61,-79],[-90,-76],[-107,-62]],'#d5e1df');
 fill(c,[[-97,-11],[-63,-26],[-43,-19],[-15,-31],[20,-27],[47,-41],[70,-31],[102,-43],
  [126,-32],[153,-35],[164,-5],[161,30],[114,44],[90,38],[62,57],[24,53],[5,71],[-22,67],[-43,76],
  [-66,65],[-57,41],[-81,31],[-74,15]],'#819fa9');
 fill(c,[[-61,12],[-29,-7],[-5,1],[22,-13],[54,-12],[78,-23],[108,-20],[143,-29],[156,-13],
  [136,5],[113,11],[93,8],[74,26],[46,19],[23,32],[-1,28],[-24,38],[-45,30]],'#a3bdc2');
 fill(c,[[11,56],[35,43],[61,46],[87,33],[115,42],[153,30],[172,20],[172,54],[88,91],[12,92],[-18,77]],'#bacdd0');
 fill(c,[[20,65],[35,52],[64,54],[89,44],[112,48],[144,39],[169,35],[158,52],[126,60],
  [112,72],[87,72],[63,84],[34,84],[8,78]],'#d0dedc');
 // Fractures and tiny wind-polished facets break up the two broad materials.
 for(const [a,b,d,e]of [[[61,-29],[36,-11],[21,-3],[14,11]],[[73,24],[55,35],[44,37],[33,49]],
  [[132,-9],[123,-1],[119,19],[103,25]],[[-54,23],[-31,19],[-16,8],[-4,10]]]){
  line(c,[a,b,d,e],3,'#638792');
  line(c,[b,d,e].map(([px,py])=>[px+1,py+2]),2,'#c7d6d4');
 }
 for(let i=0;i<96;i++){
  const px=Math.floor(-157+grain(i,23)*327),py=Math.floor(-151+grain(i,-7)*238),w=4+Math.floor(grain(px,py)*7)*2;
  const colors=py<-76?['#e1ebe5','#cee1dd','#b4cdd0']:['#bbd0d3','#97b4ba','#829da5'];
  box(c,px,py,w,i%7===0?4:2,colors[i%3]);
 }
 line(c,[[-82,-115],[-48,-133],[-17,-134],[40,-148],[64,-137]],3,'#edf3ec');
 c.restore();
}
function mountainUpper(c){
 paintTrail(c,upperAscent,true);
 paintMountainPines(c,true);
 const [x,y,z]=MOUNTAIN_ASCENT.at(-1);
 const rim=MOUNTAIN_SUMMIT.map(([px,py])=>[px,py-z]);
 summitRim(c,rim);
 summitIce(c,rim,x,y-z);
 paintMountainTrailDetails(c,true);
 paintDescentMarks(c,true);
}
const caveLamps=[
 {x:8060,y:5572,z:46},{x:8020,y:5374,z:44},{x:7720,y:5351,z:53},{x:7367,y:5148,z:45},
 {x:7462,y:4825,z:62},{x:7808,y:4745,z:48},{x:8138,y:4737,z:63},{x:8618,y:4766,z:48},
 {x:8935,y:4934,z:59},{x:8867,y:5317,z:53},{x:8548,y:5453,z:49},
];
const gateLamps=[{x:HOLLOW_GATE.x-86,y:HOLLOW_GATE.y+17,z:53},{x:HOLLOW_GATE.x+88,y:HOLLOW_GATE.y+17,z:53}];
function paintHollowExit(c){
 const {x,y}=HOLLOW_EXIT;
 c.save();c.translate(x,y);
 // Worn landing where the damp trail widens into the first tread.
 for(const [left,top,w] of [[-28,-36,38],[-36,-30,66],[-48,-24,88],[-54,-18,104]]){
  box(c,left,top,w,6,'#64705e55');
  box(c,left+8,top+2,12,2,'#85907a66');
 }
 box(c,-58,-12,116,162,'#0b1820');
 // Recess the treads into the south wall, losing the lamp light with depth.
 const steps=[
  ['#85876e','#56645a'],['#657461','#435654'],['#51625a','#33484a'],
  ['#3c5050','#263c41'],['#2b4045','#192f36'],['#1c3037','#11232b'],
 ];
 steps.forEach(([edge,face],i)=>{
  const x=-58+i*2,y=-14+i*16;
  box(c,x,y,-2*x,14,face);
  box(c,x+2,y,-2*x-4,4,edge);
  box(c,x,y+10,-2*x,4,'#0b182066');
  const chip=[-18,30,-36,16,24,-8][i];
  box(c,chip,y,6,2,face);
  box(c,chip-6,y+6,8,2,edge);
  box(c,x,y,8,10,'#10242b66');
  box(c,-x-10,y,10,10,'#10242b80');
 });
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const w=36+((i+(side===1?1:0))%3)*4;
   const inner=58-i*2-2*((i+side+1)%3);
   slate(c,side===1?inner:-inner-w,i*18-12+(side===1?4:0),w,22,i<2?2:i<5?1:0);
  }
 }
 c.restore();
}
const gateMouthBounds={left:HOLLOW_GATE.x-136,right:HOLLOW_GATE.x+136,top:HOLLOW_GATE.y-182,bottom:HOLLOW_GATE.y+58};
let gateMouthArt;
function paintMouth(c){
 gateMouthArt??=insideRaster(gateMouthBounds,pen=>paintGateMouth(pen,HOLLOW_GATE));
 paintRaster(c,gateMouthBounds,gateMouthArt);
}
function paintGateMouth(c,{x,y}){
 c.save();c.translate(x,y);
 fill(c,[[-114,33],[-111,-60],[-69,-139],[-13,-168],[70,-145],[115,-89],[124,-3],[94,28]],'#293539');
 fill(c,[[-107,-18],[-93,-81],[-69,-139],[-13,-168],[-15,-124],[-62,-102],[-83,-22]],'#596760');
 fill(c,[[-13,-168],[70,-145],[115,-89],[124,-3],[89,11],[67,-78],[32,-113],[-15,-124]],'#43524f');
 // The arch retains its actual aperture and position. Fractured hanging
 // shelves replace the featureless polygon roof and lead the eye to entry.
 for(const [i,slab] of [
 [[-105,-19],[-101,-47],[-85,-73],[-72,-35],[-80,-9]],
 [[-98,-77],[-91,-103],[-68,-140],[-58,-108],[-74,-75]],
 [[-73,-123],[-42,-151],[-13,-168],[9,-143],[-18,-122]],
 [[-21,-143],[8,-165],[43,-151],[67,-140],[45,-117],[12,-118]],
 [[46,-132],[70,-145],[92,-122],[98,-88],[66,-86]],
 [[83,-91],[107,-110],[119,-68],[124,-28],[93,-26]],
 [[93,-25],[124,-32],[124,-3],[99,20],[86,7]],
 ].entries()){
  fill(c,slab,i<3?'#728378':i===3?'#64766e':'#4f625b');
  line(c,slab.slice(0,3),3,i<4?'#9aab96':'#829485');
  const a=slab[1],b=slab[3];line(c,[a,[(a[0]+b[0])*.5-6,(a[1]+b[1])*.5+3],b],2,'#354b45');
 }
 fill(c,[[-92,-2],[-84,-42],[-56,-95],[-7,-121],[47,-117],[79,-68],[92,-1],[86,31],[-87,31]],'#384b47');
 fill(c,[[-81,31],[-78,-40],[-49,-91],[-5,-112],[46,-105],[76,-58],[82,30]],'#091920');
 fill(c,[[-65,27],[-62,-24],[-36,-66],[3,-85],[38,-66],[61,-31],[62,27]],'#071419');
 fill(c,[[-90,31],[-72,13],[76,13],[97,32],[72,50],[-78,47]],'#706b58');
 line(c,[[-110,-43],[-91,-38],[-74,-59]],4,'#718276');
 line(c,[[79,-92],[99,-80],[110,-53]],5,'#58685e');
 line(c,[[-79,29],[-34,32],[64,28]],4,'#a59b7f');
 // Broken stone threshold, subtle approach scuffs and moss on the arch foot.
 for(let i=0;i<10;i++){
  const tx=-67+i*14,ty=34+grain(i,44)*11;
  box(c,tx,ty,8+Math.floor(grain(i,43)*6),3,i%3===0?'#aca189':'#5a5c50');
  if(i<2||i>7){box(c,tx-7,ty-1,12,3,'#65714e');box(c,tx-5,ty-3,6,2,'#829060');}
 }
 line(c,[[-62,-67],[-48,-90],[-5,-112],[17,-108]],2,'#6d8276');
 c.restore();
}
// Horizontal fractures on the same two-unit grid as the cached cave floor.
function slate(c,x,y,w,h,shade){
 x=2*Math.round(x/2);y=2*Math.round(y/2);
 const n=grain(x,y),lip=2*Math.floor(w*(.08+.1*n)),split=2*Math.floor(w*(.22+.16*n));
 box(c,x+4,y+4,w-6,h,caveStone[0]);
 box(c,x,y+4,w,h-6,caveStone[shade]);
 box(c,x+2,y+2,split,h-6,caveStone[shade+1]);
 box(c,x+lip,y-2,w-lip-4,6,caveStone[shade+2]);
 box(c,x+lip-4,y,8,4,caveStone[shade+2]);
 if(n>.4){
  box(c,x+lip,y-2,6,2,caveStone[shade+3]);
  box(c,x+lip+8,y-4,4,2,caveStone[shade+3]);
 }
 box(c,x+split-4,y+h-6,6,4,caveStone[shade]);
}
function hollowBank(c){
 // The clockwise shoreline's inward normal points into the shallows.
 HOLLOW_WATER.forEach(([x,y],i)=>{
  const [bx,by]=HOLLOW_WATER[(i+1)%HOLLOW_WATER.length];
  const len=Math.hypot(bx-x,by-y),dx=(bx-x)/len,dy=(by-y)/len;
  for(let d=0;d<len;d+=8){
   const n=grain(i,d),depth=6+Math.floor(n*5)*2;
   const sx=x+dx*d,sy=y+dy*d;
   const fx=2*Math.round((sx-dy*depth)/2),fy=2*Math.round((sy+dx*depth)/2);
   box(c,fx-8,fy-4,16,8,'#347d7988');
   if(n>.68){
    box(c,fx-6,fy,12,2,'#72bba6');
    box(c,fx+8,fy-4,4,2,'#599d92');
   }
   if(n<.52&&d%24!==0)continue;
   if(n>.87){
    // Broken shelves just beneath the foam, within the shallow band.
    const rx=sx-dy*12,ry=sy+dx*12;
    box(c,rx-12,ry-4,24,12,'#164751');
    slate(c,rx-10,ry-8,20,12,1);
    box(c,fx-6,fy+8,10,2,'#75b7a8');
   }
   const w=14+Math.floor(grain(d,i)*7)*2;
   const offset=13*grain(i+40,d)-4;
   slate(c,sx+dy*offset-w/2,sy-dx*offset-8,w,10+2*Math.floor(n*4),1);
  }
 });
}
function wall(c,a,b,k,outer){
 const [ax,ay]=a,[bx,by]=b,mx=(ax+bx)/2,my=(ay+by)/2;
 const z=outer?34+grain(ax,by)*78:39+grain(ax,by)*47;
 const points=[[ax,ay],[bx,by],[bx-8,by-z*.92],[mx+9,my-z],[ax+5,ay-z*.68]];
 const shade=by>ay?1:2;
 fill(c,points,caveStone[shade]);
 fill(c,[[ax,ay],[mx,my-7],[mx+9,my-z],[ax+5,ay-z*.68]],caveStone[shade+1]);
 line(c,[a,b],8,'#10252b');
 const len=Math.hypot(bx-ax,by-ay);
 const shelves=[];
 for(let d=0;d<len;d+=18){
  const t=d/len,x=ax+(bx-ax)*t,y=ay+(by-ay)*t;
  const height=z*(t<.5?.68+t*.64:1.08-t*.16);
  for(let level=height;level>0;level-=20){
   const n=grain(x+k,level+y);
   if(level!==height&&n<.39)continue;
   const w=18+2*Math.floor(19*n),h=12+2*Math.floor(grain(y,level)*8);
   const shift=grain(x+level,y)*18-9;
   shelves.push([x-w/2+shift,y-level+Math.round(n*12)-6,w,h,level===height?shade:1]);
  }
  if(grain(y,x)>.47)shelves.push([x-10,y-9,22,10,1]);
 }
 // On steep runs the nearer chips must cover the slab above them.
 shelves.sort((a,b)=>a[1]-b[1]);
 for(const shelf of shelves)slate(c,...shelf);
}
function hollowBase(c){
 fill(c,HOLLOW_OUTLINE,'#253e43');
 c.save();trace(c,HOLLOW_OUTLINE);c.clip();
 for(let y=HOLLOW_BOUNDS.top;y<HOLLOW_BOUNDS.bottom;y+=32)for(let x=HOLLOW_BOUNDS.left;x<HOLLOW_BOUNDS.right;x+=40){
  const n=grain(x,y),w=20+Math.floor(n*5)*8,h=12+Math.floor(grain(x-40,y)*6)*4;
  fill(c,[[x+8,y],[x+w-7,y-3],[x+w+2,y+h-8],[x+w-10,y+h],[x,y+h-4],[x-5,y+8]],caveStone[n>.78?3:n>.44?2:1]);
 }
 // A damp path leads between lamp posts without drawing a hard road around the bay.
 line(c,HOLLOW_NAV,42,'#53645c48');line(c,HOLLOW_NAV,22,'#69776c3d');
 scree(c,HOLLOW_BOUNDS,['#253f43','#2f494b','#405653','#526661'],16,81);
 c.restore();
 trace(c,HOLLOW_WATER);c.lineJoin='bevel';c.strokeStyle='#172e35';c.lineWidth=28;c.stroke();
 c.fillStyle='#145763';c.fill();
 c.save();trace(c,HOLLOW_WATER);c.clip();
 const light=c.createRadialGradient(8040,5030,20,8040,5050,710);light.addColorStop(0,'#32b7a16e');light.addColorStop(.65,'#22889155');light.addColorStop(1,'#143e5388');
 box(c,7400,4780,1540,620,light);
 c.globalAlpha=.58;scree(c,{left:7470,top:4790,right:8880,bottom:5370},['#19555d','#2c7979','#358d87','#59ad98'],20,42);c.restore();
 hollowBank(c);
 for(const [i,a]of HOLLOW_OUTLINE.entries())wall(c,a,HOLLOW_OUTLINE[(i+1)%HOLLOW_OUTLINE.length],i,true);
 for(const [i,r]of HOLLOW_ROCKS.entries()){
  fill(c,r,caveStone[0]);
  r.forEach((a,j)=>wall(c,a,r[(j+1)%r.length],i+j,false));
 }
 // The cavern exit reads as a low passage in the south wall.
 paintHollowExit(c);
 paintHollowPathDetails(c);
}
function lamp(c,p,time){
 const top=p.y-p.z,phase=Math.floor(time*7+p.x)%5;
 box(c,p.x-12,p.y-4,24,8,'#10252b');box(c,p.x-3,top+8,6,p.z-8,'#3e3b36');
 box(c,p.x-3,top+8,2,p.z-8,'#6e6450');box(c,p.x-9,top-6,18,20,'#242a27');
 box(c,p.x-6,top-4,12,13,phase===1?'#f4b868':'#ed9947');box(c,p.x-3,top-2,6,8,phase===3?'#fff1bf':'#ffd894');
 box(c,p.x-11,top-8,22,3,'#6c624c');box(c,p.x-8,top+9,16,3,'#806046');
}
export function drawCaveLamp(c,p,time){lamp(c,p,time);glow(c,p,time,.43);}
function glow(c,p,t,strength){
 const x=p.x,y=p.y-p.z,r=76+(Math.floor(t*6+p.x)%4)*3;
 const color=c.createRadialGradient(x,y,1,x,y,r);color.addColorStop(0,`rgba(238,154,81,${strength})`);color.addColorStop(.32,`rgba(222,133,50,${strength*.40})`);color.addColorStop(1,'#e28b3c00');
 box(c,x-r,y-r,r*2,r*2,color);
}
function hollowRipples(c,bounds,t){
 c.save();trace(c,HOLLOW_WATER);c.clip();
 for(let y=Math.max(4790,Math.floor(bounds.top/16)*16);y<Math.min(5370,bounds.bottom+20);y+=16){
  for(let x=Math.max(7480,Math.floor(bounds.left/52)*52);x<Math.min(8880,bounds.right+32);x+=52){
   const n=grain(x,y),phase=(Math.floor(t*3+n*10)%9),length=8+Math.floor(n*8)*4;
   if(n<.40||phase>6)continue;
   box(c,x+Math.floor(n*7)*4+phase*2,y,length,2,phase>3?'#4b9f9370':'#8de0bb58');
   if(n>.82)box(c,x+phase*3,y+4,length*.6,2,'#297d81a0');
  }
 }
 for(const p of caveLamps){
  if(p.x<bounds.left-70||p.x>bounds.right+70)continue;
  for(let i=0;i<6;i++){
   const sign=p.y<5090?1:-1,y=p.y+sign*(30+13*i),x=p.x-15+8*Math.round(Math.sin(t*2+i)*2),width=28-i*3;
   box(c,x,y,width,2,'#e6b37562');
  }
 }
 c.restore();
}
const mountainRasters=new Map(),focusBuffers=new WeakMap();
let hollowRaster,actorBuffer;
export function buildMountainRaster(layer='all'){
 if(layer==='upper')return insideRaster(upperBounds,mountainUpper);
 return insideRaster(MOUNTAIN_BOUNDS,layer==='lower'?mountainBase:c=>{mountainBase(c);mountainUpper(c);});
}
function mountainLayer(t,layer){
 let art=mountainRasters.get(layer);
 if(art)return art;
 if(t&&railwayStream(t))return streamImage(t,'mountain','mountain:'+layer,{layer},145);
 art=buildMountainRaster(layer);mountainRasters.set(layer,art);return art;
}
function fallbackTrail(c,trail,upper){
 for(let i=1;i<trail.length;i++)fill(c,trailStrip(trail,i-1,i),'#777b65');
 for(const [x,y,z,r] of trail.slice(0,upper?-1:trail.length)){
  c.beginPath();c.arc(x,y-z,r,0,Math.PI*2);c.fillStyle='#777b65';c.fill();
 }
}
export function drawWildMountain(c,bounds,time,t,deferUpper=false){
 if(!visible(bounds,MOUNTAIN_BOUNDS)){
  if(visible(bounds,GREYWAKE_SHORE_BOUNDS))drawGreywakeShore(c,bounds);
  return;
 }
 const art=mountainLayer(t,'lower');
 if(art)paintRaster(c,MOUNTAIN_BOUNDS,art);
 else{
  fill(c,MOUNTAIN_OUTLINE,'#536050');
  fallbackTrail(c,MOUNTAIN_CAVE_TRAIL,false);fallbackTrail(c,lowerAscent,true);
  paintDescentMarks(c,false);
 }
 drawGreywakeShore(c,bounds);
 // The sand layer covers the lower switchback. Carry its paved tread
 // across the beach, underneath the lip of the cave threshold.
 if(visible(bounds,{left:16340,top:7900,right:16740,bottom:8290})){
  const approach=MOUNTAIN_CAVE_TRAIL.slice(3);
  c.save();c.beginPath();c.rect(16340,8035,400,255);c.clip();
  c.lineJoin='round';c.lineCap='round';
  line(c,trailCenters(approach),59,'#84664f');
  line(c,trailCenters(approach),44,'#ad8966');
  for(let i=1;i<approach.length;i++)trailTexture(c,approach[i-1],approach[i],false);
  c.restore();
 }
 if(!deferUpper)drawWildMountainUpper(c,bounds,time,t,MOUNTAIN_UPPER_HEIGHT,false);
 if(visible(bounds,{left:HOLLOW_GATE.x-156,top:HOLLOW_GATE.y-185,right:HOLLOW_GATE.x+156,bottom:HOLLOW_GATE.y+73})){
  paintMouth(c,HOLLOW_GATE);for(const p of gateLamps)lamp(c,p,time);
 }
}
export function softenMountainFloor(c,amount=1){
 const {canvas}=c,w=Math.ceil(canvas.width*.21),h=Math.ceil(canvas.height*.21);
 let buffer=focusBuffers.get(c);
 if(!buffer){buffer=document.createElement('canvas');focusBuffers.set(c,buffer);}
 if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h;}
 const pen=buffer.getContext('2d');pen.imageSmoothingEnabled=true;pen.drawImage(canvas,0,0,w,h);
 c.save();c.resetTransform();c.globalAlpha*=amount;c.imageSmoothingEnabled=true;c.drawImage(buffer,0,0,canvas.width,canvas.height);c.restore();
}
export function drawWildMountainUpper(c,bounds,time,t,viewerHeight,depthFocus=true){
 if(!visible(bounds,upperBounds))return null;
 const art=mountainLayer(t,'upper'),viewerAbove=viewerHeight>=MOUNTAIN_UPPER_HEIGHT;

 c.save();
 if(depthFocus&&!viewerAbove)c.filter='blur(1.4px)';
 if(art)paintRaster(c,upperBounds,art);
 else{
  fallbackTrail(c,upperAscent,true);
  const z=MOUNTAIN_ASCENT.at(-1)[2],rim=MOUNTAIN_SUMMIT.map(([x,y])=>[x,y-z]);
  summitRim(c,rim);fill(c,rim,'#a8c1c5');paintDescentMarks(c,true);
 }
 drawMountainPennant(c,bounds,time);c.restore();
 return art;
}
export function drawMountainForegroundActor(c,art,actor,height,paint){
 const altitude=height+(actor.jumpHeight||0)+(actor.groundHeight||0);
 const left=Math.floor(actor.x-96),top=Math.floor(actor.y-(actor.jumpHeight||0)-(actor.groundHeight||0)-148);
 if(!art||actor.trainRide||actor.pirateRide||altitude>=MOUNTAIN_UPPER_HEIGHT-2||
  !visible({left,top,right:left+192,bottom:top+192},upperBounds)){paint(c);return;}
 actorBuffer??=document.createElement('canvas');
 if(actorBuffer.width!==192){actorBuffer.width=actorBuffer.height=192;}
 const pen=actorBuffer.getContext('2d');pen.resetTransform();pen.clearRect(0,0,192,192);
 pen.save();pen.translate(-left,-top);pen.imageSmoothingEnabled=false;
 paint(pen);
 pen.globalCompositeOperation='destination-out';paintRaster(pen,upperBounds,art);pen.restore();
 c.drawImage(actorBuffer,left,top);
}
// Wall crests project above the walkable outline, especially at the north peak.
const hollowArtBounds={...HOLLOW_BOUNDS,top:HOLLOW_BOUNDS.top-120,bottom:HOLLOW_BOUNDS.bottom+24};
export function drawWildHollow(c,bounds,time){
 box(c,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,'#0b1820');
 if(!visible(bounds,hollowArtBounds))return;
 hollowRaster??=insideRaster(hollowArtBounds,hollowBase);paintRaster(c,hollowArtBounds,hollowRaster);
 hollowRipples(c,bounds,time);
 for(const p of caveLamps)if(visible(bounds,{left:p.x-10,top:p.y-p.z-10,right:p.x+10,bottom:p.y+10}))lamp(c,p,time);
}
export function drawMountainLights(c,bounds,time,hollow,dark){
 const lamps=hollow?caveLamps:gateLamps;
 for(const p of lamps)if(visible(bounds,{left:p.x-83,top:p.y-p.z-83,right:p.x+83,bottom:p.y-p.z+83}))glow(c,p,time,hollow?.43:.13+dark*.32);
}
export function drawHollowMap(c,x,y,w,h,twilight=false){
 c.save();c.translate(x,y);c.scale(w/(HOLLOW_BOUNDS.right-HOLLOW_BOUNDS.left),h/(HOLLOW_BOUNDS.bottom-HOLLOW_BOUNDS.top));c.translate(-HOLLOW_BOUNDS.left,-HOLLOW_BOUNDS.top);
 box(c,HOLLOW_BOUNDS.left,HOLLOW_BOUNDS.top,HOLLOW_BOUNDS.right-HOLLOW_BOUNDS.left,HOLLOW_BOUNDS.bottom-HOLLOW_BOUNDS.top,twilight?twilightMapColors.void:'#10232b');
 fill(c,HOLLOW_OUTLINE,twilight?twilightMapColors.floor:'#426565');fill(c,HOLLOW_WATER,twilight?twilightMapColors.water:'#287d85');
 for(const r of HOLLOW_ROCKS)fill(c,r,twilight?twilightMapColors.rock:'#273e46');
 box(c,HOLLOW_EXIT.x-22,HOLLOW_EXIT.y-12,44,24,twilight?twilightMapColors.trim:'#ecc685');c.restore();
}
export function drawMountainMap(c){
 fill(c,MOUNTAIN_OUTLINE,'#60705e');
 c.save();trace(c,MOUNTAIN_OUTLINE);c.clip();
 for(const [i,ridge] of mountainRidges.entries())fill(c,ridge,i%2?'#62706b':'#536967');
 fill(c,[[17030,5770],[17390,5840],[17240,6010],[17580,6015],[17750,5870],[18040,6010],[18220,6180],[18310,6360],
  [18280,6550],[18140,6700],[17940,6605],[17770,6630],[17670,6450],[17510,6380],[17400,6220],[17080,6115]],'#879da0');
 fill(c,[[17100,5800],[17340,5850],[17230,6020],[17010,6060],[16880,5980]],'#a7bec2');
 fill(c,[[17790,5930],[18010,6050],[18235,6260],[18260,6490],[18110,6590],[17880,6480],[17750,6260]],'#adbec0');
 c.save();c.clip(mountainFoothillPath());box(c,foothillBounds.left,foothillBounds.top,foothillBounds.right-foothillBounds.left,foothillBounds.bottom-foothillBounds.top,'#769367');c.restore();
 for(const tree of mountainPines){
  const {x,worldY:y}=tree;
  fill(c,[[x-22,y+11],[x,y-35],[x+21,y+11]],tree.season==='winter'?'#719398':'#374e43');
 }
 c.restore();
 drawGreywakeShoreMap(c);
 line(c,trailCenters(MOUNTAIN_ASCENT),64,'#aaa08b');
 line(c,trailCenters(MOUNTAIN_CAVE_TRAIL),54,'#9f8d6a');
 fill(c,MOUNTAIN_SUMMIT,'#cadbdd');
}

export function mountainActorLift(d,p){return p.trainRide||p.pirateRide?0:mountainHeight(d,p.x,p.y);}
