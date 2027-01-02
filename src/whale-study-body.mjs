// Native-grid skin: smooth registration normals resolve into four flat color
// clusters. No mesh seams, antialiasing, textures or high-resolution cutouts.
const rings=[[-51,10,14,8],[-40,18,19,15],[-24,27,24,22],[-4,34,28,27],[18,38,31,30],[38,39,33,31],[53,36,33,29],[61,29,33,26],[65,16,33,19],[66,.1,33,.1]];
const W=256,O=128,depth=new Float32Array(W*W),tones=new Uint8Array(W*W);
export function whaleSkin(c,P,pal,d,pitch){
 depth.fill(-Infinity);tones.fill(0);const vertices=[];
 const ca=Math.cos(d*Math.PI/4),sa=Math.sin(d*Math.PI/4),cp=Math.cos(pitch),sp=Math.sin(pitch);
 for(let j=0;j<rings.length;j++){
  const [y,rx,z,rz]=rings[j],prev=rings[Math.max(0,j-1)],next=rings[Math.min(rings.length-1,j+1)],dy=next[0]-prev[0]||1;
  const slopeX=(next[1]-prev[1])/dy,slopeZ=(next[3]-prev[3])/dy;
  const row=[];
  for(let k=0;k<32;k++){
   const a=k*Math.PI/16,cs=Math.cos(a),sn=Math.sin(a),power=y>15?.78:1;
   const x=Math.sign(cs)*Math.abs(cs)**power*rx,zz=z+Math.sign(sn)*Math.abs(sn)**.88*rz;
   let nx=cs,ny=-slopeX*Math.abs(cs)-slopeZ*Math.abs(sn),nz=sn;
   const len=Math.hypot(nx,ny,nz);nx/=len;ny/=len;nz/=len;
   const yy=ny*cp-nz*sp; nz=ny*sp+nz*cp;ny=yy;
   const sx=nx*ca-ny*sa,sy=nx*sa+ny*ca;
   const point=P([x,y,zz]);row.push({...point,z:point.depth+point.height*.5,light:.32-.48*sx+.20*sy+.65*nz});
  }vertices.push(row);
 }
 function triangle(a,b,c){
  const minX=Math.max(-O,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(O-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(-O,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(O-1,Math.ceil(Math.max(a.y,b.y,c.y)));
  const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.01)return;
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const u=((b.y-c.y)*(x+.5-c.x)+(c.x-b.x)*(y+.5-c.y))/den,v=((c.y-a.y)*(x+.5-c.x)+(a.x-c.x)*(y+.5-c.y))/den,w=1-u-v;
   if(u<-.001||v<-.001||w<-.001)continue;const index=(y+O)*W+x+O,z=u*a.z+v*b.z+w*c.z;
   if(z<depth[index])continue;depth[index]=z;const light=u*a.light+v*b.light+w*c.light;
   tones[index]=light<.16?1:light<.58?2:light<.94?3:4;
  }
 }
 for(let j=0;j<vertices.length-1;j++)for(let k=0;k<32;k++){
  const a=vertices[j][k],b=vertices[j+1][k],v=vertices[j+1][(k+1)%32],e=vertices[j][(k+1)%32];triangle(a,b,v);triangle(a,v,e);
 }
 const palette=[null,pal.shade,pal.body,pal.light,pal.glint,pal.outline];
 for(let y=1;y<W-1;y++){
  let last=0,start=0;
  for(let x=1;x<W;x++){
   const i=y*W+x;let t=tones[i];if(t&&(!tones[i-1]||!tones[i+1]||!tones[i-W]||!tones[i+W]))t=5;
   if(t!==last){if(last){c.fillStyle=palette[last];c.fillRect(start-O,y-O,x-start,1);}start=x;last=t;}
  }
 }
}
