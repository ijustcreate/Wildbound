import {HOLLOWDEEP_PROPS} from './hollowdeep-props.mjs';

// Native art grid: two world units per logical pixel. Each of the eight
// views is rasterized from the same authored volume and material planes,
// with view-relative top-left light, not rotated copies of a front sprite.
// Shade groups intentionally stay broad; only the complete silhouette is outlined.
const M={
 stone:['#27343d','#43525a','#697770','#a7afa2'],
 slate:['#26323e','#3c4954','#616b72','#929c98'],
 crag:['#2e3b40','#4f605e','#7e8d7e','#b6ba9e'],
 cyan:['#24434b','#396f80','#6eb6c0','#cbf1df'],
 amber:['#513b37','#936345','#d9a45f','#ffe0a0'],
 orchid:['#383c55','#676582','#a4a5c3','#d4e2d9'],
 fungus:['#294547','#426e6d','#76a094','#b5d7b6'],
 stem:['#414f4a','#687a6c','#a9b595','#d6d8b7'],
 bronze:['#493e36','#77553d','#b58b58','#dec38b'],
 cavity:['#17252e','#25363d','#405359','#657777'],
 wood:['#493b34','#775a42','#a98b61','#d1b080'],
};
const outline='#202c34';
const colors=['transparent',outline,...new Set(Object.values(M).flat())];
const ids=Object.fromEntries(colors.map((v,i)=>[v,i]));
const TAU=Math.PI*2;
const ring=(z,x,y,rx,ry,n=8,phase=Math.PI/8,rough=0)=>Array.from({length:n},(_,i)=>{
 const a=phase+i*TAU/n,k=1+rough*(i%3===0?-.18:i%3===1?.11:.03);
 return [x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k,typeof z==='function'?z(i):z];
});
function model(){
 const faces=[];
 const face=(vs,mat)=>faces.push({vs,mat});
 const loft=(rings,mat,{cap=true,bottom=false}={})=>{
  for(let j=1;j<rings.length;j++){const a=rings[j-1],b=rings[j];for(let i=0;i<a.length;i++){const n=(i+1)%a.length;face([a[i],a[n],b[n],b[i]],mat);}}
  if(cap)face(rings[rings.length-1],mat);
  if(bottom)face([...rings[0]].reverse(),mat);
 };
 const rock=(x,y,z,w,d,h,mat='stone',lean=0,angle=.3)=>loft([
  ring(z,x,y,w*.89,d*.84,7,angle,.9),ring(z+h*.22,x,y,w,d,7,angle,.9),
  ring(z+h*.74,x+lean*.6,y-.5,w*.83,d*.82,7,angle,.7),
  ring(z+h,x+lean,y,w*.52,d*.54,7,angle,.8)
 ],mat);
 const box=(x,y,z,w,d,h,mat,angle=0)=>{
  const c=Math.cos(angle),s=Math.sin(angle),r=zz=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+a*c-b*s,y+a*s+b*c,zz]);
  loft([r(z),r(z+h)],mat,{bottom:z>0});
 };
 const shard=(x,y,z,w,d,h,lean=0,mat='cyan',a=0)=>{
  // Broad angular prism with a real pyramid tip, uneven crystal lean.
  loft([ring(z,x,y,w*.72,d*.82,6,a),ring(z+h*.20,x+lean*.16,y,w,d,6,a),
   ring(z+h*.78,x+lean*.78,y-1,w*.92,d*.88,6,a),ring(z+h,x+lean,y-1,.55,.55,6,a)],mat);
 };
 const cap=(x,y,z,rx,ry,stemH,mat='fungus')=>{
  loft([ring(z,x,y,1.5,1.4,6,.1),ring(z+stemH,x-.5,y,1.1,1,6,.1)],'stem');
  loft([ring(z+stemH-1,x,y,rx*.56,ry*.52,8,.24),ring(z+stemH+.4,x,y,rx,ry,8,.24),
    ring(z+stemH+Math.max(2,rx*.34),x-1,y-.35,rx*.75,ry*.68,8,.24),ring(z+stemH+Math.max(3,rx*.48),x-1,y-.5,rx*.38,ry*.37,8,.24)],mat,{bottom:true});
 };
 const bar=(a,b,width,z,h,mat)=>{const dx=b[0]-a[0],dy=b[1]-a[1];box((a[0]+b[0])/2,(a[1]+b[1])/2,z,Math.hypot(dx,dy),width,h,mat,Math.atan2(dy,dx));};
 const archBand=(a,b,rad,thick,depth,mat)=>{const r=(ang,outer)=>{const rr=rad+(outer?thick:0);return [Math.cos(ang)*rr,Math.sin(ang)*rr+16]};const [x1,z1]=r(a,false),[x2,z2]=r(b,false),[x3,z3]=r(b,true),[x4,z4]=r(a,true);const f=[[x1,-depth,z1],[x2,-depth,z2],[x3,-depth,z3],[x4,-depth,z4]],g=f.map(([x,y,z])=>[x,depth,z]);face([...f].reverse(),mat);face(g,mat);for(let i=0;i<4;i++){const n=(i+1)%4;face([f[i],f[n],g[n],g[i]],mat);}};
 return {faces,face,loft,rock,box,shard,cap,bar,archBand};
}
function build(kind){
 const m=model(),{face,loft,rock,box,shard,cap,bar,archBand}=m;
 switch(kind){
 case 'hollowdeep_crystal_arch': {
  // Stone base, asymmetric crystalline ribs above an actual open centre.
  rock(0,0,0,23,7,4,'slate');rock(-17,0,2,6.7,5.8,16,'stone',-.8);rock(17,0,2,6.2,5.2,17,'stone',1.2);
  for(let i=0;i<7;i++)archBand(i*Math.PI/7+.021,(i+1)*Math.PI/7-.02,16,6.1+[.4,1,-.4,.6,1.2,-.1,.3][i],4.3+[.4,0,.6,0,-.4,.3,0][i],i===2||i===4?'crag':'stone');
  shard(8,-2,33,2.4,1.8,10,2.6,'cyan',.55);
  shard(-18,1,5,3.3,2.6,14,-3.5,'cyan',.4);shard(20,-2,3,3.0,2.4,19,2.5,'cyan',.16);
  shard(-12,-3,3,2.0,2.1,10,1.0,'cyan',.7);
  break;
 }
 case 'hollowdeep_broken_monolith': {
  // A leaning broken survey marker, stepped footing, one weathered bronze plate
  // on its south-facing plane, and a broken-off crown at its foot.
  rock(0,0,0,13,8.7,4,'slate');box(0,0,4,17,11,4,'stone');
  const top=ring(i=>48+[0,4,1,-7,3,2][i],2,0,6.5,4.4,6,.25,.45);
  loft([ring(7,0,0,7.6,5,6,.25,.4),ring(15,0,0,7.8,5.1,6,.25,.4),ring(32,1.7,0,6.8,4.7,6,.25,.3),top],'slate');
  box(2,4.8,17,6,1.0,8,'bronze');box(.7,5.35,20,1,1,4,'cyan');
  box(-2,4.95,28,2.1,.6,8,'cavity');box(-2,5.32,30,.8,.5,5,'crag');
  rock(10,3,0,4.8,3.4,9,'stone',2.1,.5);break;
 }
 case 'hollowdeep_fungal_chimney': {
  // Irregular flowstone chimney with three broad shelf fungi projecting from
  // different faces. Real caps, stems and recesses survive the turn.
  rock(0,0,0,12,9,6,'crag');
  loft([ring(4,0,0,9.8,7.8,8,.22,.75),ring(14,1,0,7.8,6.8,8,.22,.8),ring(28,-2,1,8.6,6.6,8,.22,.8),ring(39,-1,0,5.2,4.8,8,.22,.5),ring(49,2,-1,3.2,3.7,8,.22,.5)],'crag');
  rock(-1,.4,8,10.5,7.9,2.6,'stone',-.8,.3);rock(-1,0,27,8.7,7.0,2.3,'stone',-.3,.45);
  cap(-8,2,10,7.8,4.6,5,'fungus');cap(6,-4,26,7.4,4.7,5,'fungus');cap(4,6,35,5.5,4.1,4,'fungus');
  cap(-5,5,4,3.6,3,5,'fungus');break;
 }
 case 'hollowdeep_split_geode': {
  // The exposed opening is on one side only. Crystal-lined interior shell,
  // cracked outer stone and irregular amethyst-cyan points.
  rock(0,0,0,13,8,3,'slate');
  rock(-6,-3,2,7,5.8,19,'slate',-1.7);rock(5,-3,2,7,5.8,17,'stone',1.1);
  rock(-10,3,2,3.5,4.4,13,'slate',-1.0);rock(10,2,2,3.5,4.4,10,'slate',1.0);
  box(0,-3,3,14,3,10,'cavity'); // dark recessed inner face
  shard(-5,1,3,2.9,2.3,12,-.5,'orchid',.35);shard(1,1,3,3.0,2.4,16,1,'cyan',.1);
  shard(6,2,3,2.8,2.5,8,1.5,'orchid',.5);shard(-1,-2,5,2.2,2.2,10,0,'orchid');break;
 }
 case 'hollowdeep_flowstone_fan': {
  // Layered calcite apron, three wide fluted draperies rather than pointed
  // stalagmites. The tall rear ridge and fan lobes give it a scalloped profile.
  rock(0,0,0,14.2,8,4,'stone');
  // A broad apron of sinter shelves drapes down in grouped rounded steps.
  // The rear rise is low and solid, not another cluster of crystal spikes.
  loft([ring(2,0,-2,12.4,5.5,9,.26,.9),ring(9,-.8,-2,10.6,5.0,9,.26,.9),
    ring(15,-1.2,-2,8.3,4.5,9,.26,.8),ring(i=>18+(i%3),-2,-2,5.6,3.2,9,.26,.8)],'crag');
  for(const [x,y,w,d,z,h] of [[-5,0,9.4,5.1,3,4],[5,1,8.4,4.9,3,5],[-3,-.2,8.5,4.7,7.5,4],[3,-1.2,7.7,3.7,11,3.1]]){
   rock(x,y,z,w,d,h,'stem',-.8,.37);
  }
  break;
 }
 case 'hollowdeep_glowcap_nest': {
  // Recessed root bowl with low broken rim and three luminous caps.
  rock(0,0,0,10.6,7.4,3,'slate');rock(0,0,2,7.6,5.1,2,'cavity');
  for(let j=0;j<7;j++){const a=.2+j*TAU/7;rock(Math.cos(a)*8.2,Math.sin(a)*5,2,3.2,2.7,j%2?4:6,'stone',0,a);}
  cap(-4,-1,4,4.4,3.8,6);cap(3,-2,4,5.0,4.2,9);cap(2,3,4,3.2,2.5,4);break;
 }
 case 'hollowdeep_silver_flakes': {
  rock(0,0,0,5.9,3.6,2,'slate');shard(-3,0,1,1.9,1.2,4,-1.3,'cyan');
  shard(1,-1,1,2,1.7,6,1,'orchid');shard(3,2,1,1.3,1.2,3,.8,'cyan');break;
 }
 case 'hollowdeep_fallen_pick': {
  // A short recognizable lost tool on the floor. The asymmetric wedge head
  // turns with the handle; no detached decal in the rear view.
  bar([-5,4],[4,-3],1.9,.4,1.8,'wood');bar([0,-5],[7,0],2,.8,2.1,'slate');
  const g=[[0,-5,.7],[5,-3,.7],[7,0,.7],[5,-.9,.7],[1,-3,.7]];
  face(g.map(([x,y,z])=>[x,y,z+1.7]),'crag');
  box(3.4,-2.5,2,2.8,2,.6,'bronze',.7);break;
 }
 case 'hollowdeep_fossil': {
  rock(0,0,0,6.9,4.9,2.4,'slate');
  // Embossed fossil rib fan on the upper slab, pale limestone not white.
  const spiral=[[-3,2],[-4,-.2],[-2,-2],[1,-2],[3,0],[2,2],[0,1],[0,-.5],[1,-.5]];for(let i=1;i<spiral.length;i++)bar(spiral[i-1],spiral[i],1.3,2.5,.55,'stem');
  break;
 }
 case 'hollowdeep_glowcap_pair': {
  rock(0,0,0,5.5,4,1.5,'stone');cap(-2.5,1,1,3.7,2.8,4.2);cap(2,-1,1,3.4,2.5,6.6);break;
 }
 case 'hollowdeep_cairn': {
  rock(0,0,0,5.8,4,2.8,'stone');rock(-.4,-.3,2.4,4.3,3.6,3.4,'crag',1);rock(.7,.2,5.6,2.8,2.2,3.2,'slate',.5);
  break;
 }
 }
 return m.faces;
}
const rendered=new Map(),canvases=new Map(),models=new Map();
export function hollowdeepView(kind,heading=0){
 if(!HOLLOWDEEP_PROPS[kind])return null;
 const view=((Math.round(heading)%8)+8)%8,key=kind+':'+view;if(rendered.has(key))return rendered.get(key);
 const faces=models.get(kind)||build(kind);models.set(kind,faces);
 const a=view*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 const rotate=([x,y,z])=>[x*co-y*si,x*si+y*co,z];
 const transformed=faces.map(f=>({mat:f.mat,vs:f.vs.map(rotate)}));
 const points=transformed.flatMap(f=>f.vs),ground=Math.max(0,...points.filter(p=>p[2]<3).map(p=>p[1]*.56-p[2]));
 const project=([x,y,z])=>[x,y*.56-z-ground,y*.83+z*.56];
 const out=points.map(project);
 const left=Math.floor(Math.min(...out.map(p=>p[0])))-2,right=Math.ceil(Math.max(...out.map(p=>p[0])))+2;
 const top=Math.floor(Math.min(...out.map(p=>p[1])))-2,bottom=Math.ceil(Math.max(0,...out.map(p=>p[1])))+2;
 const width=right-left+1,height=bottom-top+1,pixels=new Uint8Array(width*height),depth=new Float32Array(width*height);depth.fill(-Infinity);
 for(const {mat,vs} of transformed){
  if(vs.length<3)continue;
  const [u,v,w]=vs,ab=v.map((q,j)=>q-u[j]),ac=w.map((q,j)=>q-u[j]);
  const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0],len=Math.hypot(nx,ny,nz)||1;
  // Both front and top exposed faces are lit, with left-front bias.
  const facing=(nx*(-.64)+ny*.26+nz*.72)/len;
  const shade=facing>.7?3:facing>.20?2:facing>-.35?1:0,color=ids[M[mat][shade]];
  const p=vs.map(project);for(let i=1;i<p.length-1;i++){
   const [v0,v1,v2]=[p[0],p[i],p[i+1]],[[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]]=[v0,v1,v2];
   const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);if(Math.abs(area)<.001)continue;
   const xlo=Math.max(left,Math.floor(Math.min(x0,x1,x2))),xhi=Math.min(right,Math.ceil(Math.max(x0,x1,x2)));
   const ylo=Math.max(top,Math.floor(Math.min(y0,y1,y2))),yhi=Math.min(bottom,Math.ceil(Math.max(y0,y1,y2)));
   for(let y=ylo;y<=yhi;y++)for(let x=xlo;x<=xhi;x++){
    const xx=x+.5-x0,yy=y+.5-y0,b1=(xx*(y2-y0)-yy*(x2-x0))/area,b2=((x1-x0)*yy-(y1-y0)*xx)/area,b0=1-b1-b2;
    if(Math.min(b0,b1,b2)<-.001)continue;
    const d=z0*b0+z1*b1+z2*b2,index=(y-top)*width+x-left;
    if(d>=depth[index]){depth[index]=d;pixels[index]=color;}
   }
  }
 }
 // A single joined contour; broad planes keep their unoutlined boundaries.
 const filled=pixels.slice();
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x;if(!filled[i]&&(filled[i-1]||filled[i+1]||filled[i-width]||filled[i+width]))pixels[i]=1;
 }
 const result={width,height,left,top,anchorX:-left,anchorY:-top,palette:colors,pixels,nativeCavernProp:true,view};
 rendered.set(key,result);return result;
}
export function makeHollowdeepPropSprite(kind){
 const s=hollowdeepView(kind,0);if(!s)return null;
 // Editor uses indexed art. The actual native renderer uses the fixed pixel
 // density and stable real-floor anchors, never stretches the sprite square.
 return {...s,pixels:Array.from(s.pixels),footprint:Array(s.width*s.height).fill(0),anchorY:-s.top/s.height,occludes:HOLLOWDEEP_PROPS[kind].class==='large'};
}
export function drawHollowdeepProp(c,p,y,library){
 const def=HOLLOWDEEP_PROPS[p.kind];if(!def||typeof document==='undefined'||library?.[p.kind]&&!library[p.kind].nativeCavernProp)return false;
 const view=((Math.round(p.heading||0)%8)+8)%8,key=p.kind+':'+view;let entry=canvases.get(key);
 if(!entry){const s=hollowdeepView(p.kind,view),canvas=document.createElement('canvas');canvas.width=s.width;canvas.height=s.height;const pen=canvas.getContext('2d');for(let i=0;i<s.pixels.length;i++)if(s.pixels[i]){pen.fillStyle=s.palette[s.pixels[i]];pen.fillRect(i%s.width,Math.floor(i/s.width),1,1);}entry={s,canvas};canvases.set(key,entry);}
 const {s,canvas}=entry,scale=2*(p.size||def.size)/def.size;
 c.save();c.imageSmoothingEnabled=false;
 // Contact shadow stays grounded at the art/physical support point.
 c.fillStyle='#121d2866';const w=Math.max(5,(p.collisionWidth||def.size*.55)/2),d=Math.max(3,(p.collisionDepth||def.size*.24)*.27);
 c.beginPath();c.ellipse(p.x+2,y-d*.48,w,d,0,0,TAU);c.fill();
 c.drawImage(canvas,Math.round(p.x+s.left*scale),Math.round(y+s.top*scale),s.width*scale,s.height*scale);c.restore();return true;
}
export const hollowdeepArtCacheStats=()=>({indexed:rendered.size,rasters:canvases.size,limit:Object.keys(HOLLOWDEEP_PROPS).length*8});

