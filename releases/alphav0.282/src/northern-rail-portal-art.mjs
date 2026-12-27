import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

export const PORTAL_CLEAR_HALF_WIDTH=57;
const SPRING=60, OUTER_RADIUS=78, INNER_RADIUS=PORTAL_CLEAR_HALF_WIDTH;
const DEPTH=66, SIZE=512, OX=256, OY=302;
const artCache=new WeakMap();

// Match the track's authoritative world direction. The opening is a true
// perpendicular, with elevation projected on Y exactly like the rails.
export function northernPortalFrame(q,approachSign){
 const tx=Math.cos(q.a),ty=Math.sin(q.a);
 return {
  approach:{x:tx*approachSign,y:ty*approachSign},
  cross:{x:-ty,y:tx},
  project(along,cross,height=0){
   return [along*tx*approachSign-cross*ty,along*ty*approachSign+cross*tx-height];
  },
 };
}

function buildPortal(q,sign,gauge){
 const canvas=document.createElement('canvas');canvas.width=SIZE;canvas.height=SIZE;
 const c=canvas.getContext('2d');c.translate(OX,OY);c.imageSmoothingEnabled=false;
 const {project}=northernPortalFrame(q,sign);
 // A battered stone face leans into the tunnel enough that its opening
 // reads from the fixed overhead camera at near-horizontal rail headings.
 // Its ground-level mouth and both rail crossings remain truly transverse.
 const batter=Math.abs(Math.sin(q.a))<.25?.52:0;
 const P=(along,cross,height=0)=>{
  if(sign!==-1)return project(along-height*batter,cross,height);
  const [x,y]=project(along-height*batter,0,height);
  const [cx,cy]=project(0,cross,0),turn=Math.PI*.27;
  // Clockwise fascia orientation; the barrel still advances along the real
  // tunnel axis, so the sides and threshold remain rooted to the rail line.
  return [x+cx*Math.cos(turn)-cy*Math.sin(turn),y+cx*Math.sin(turn)+cy*Math.cos(turn)];
 };
 const poly=(points,color)=>pixelPolygon(c,points.map(p=>({x:p[0],y:p[1]})),color);
 const line=(a,b,color,width=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const arc=(i,r)=>{const a=i*Math.PI/16;return [-Math.cos(a)*r,SPRING+Math.sin(a)*r*1.16];};
 const stone=['#776d60','#968675','#817667','#a19279','#70695e'];
 const hash=i=>Math.abs(Math.sin(i*53.43+sign*47)*1839)%1;
 // Rock footings sit outside the clear rail envelope; no decorative rock
 // crosses in front of the portal mouth or blocks the entrance.
 function rock(s,u,r,k){
  const [a,b]=P(s,u),pt=(x,y)=>[Math.round(a+r*x),Math.round(b+r*y)];
  const g=hash(k);
  const edge=[pt(-1,0),pt(-.84,-.61),pt(-.4,-.97),pt(.38,-.88),pt(.88,-.45),pt(.98,.08),pt(.38,.28),pt(-.49,.22)];
  poly(edge,'#263139');
  poly([edge[0],edge[1],edge[2],edge[3],pt(.45,-.37),pt(.08,.12),pt(-.57,.13)],g>.5?'#505b5b':'#465257');
  poly([edge[1],edge[2],edge[3],pt(.66,-.61),pt(.08,-.5)],'#66736d');
  line(edge[1],edge[2],'#879085',2);line(edge[2],edge[3],'#879085',2);
  for(let j=0;j<r*.5;j++){const [x,y]=pt(hash(k+j)*1.23-.7,hash(j*5+k)*.66-.65);
   rect(x,y,2+Math.floor(hash(j)*4),2,j%3?'#20293555':'#a0ae9444');
  }
  if(k%4===1||k%7===0)for(let j=0;j<7;j++){const [x,y]=pt(-.45+hash(j+k)*.72,-.84+hash(j*3)*.26);
   rect(x,y,7,4,j%2?'#495c40':'#506547');rect(x+2,y,3,2,'#81905b');
  }
 }
 poly([P(-142,-67),P(-119,-102),P(-77,-112),P(-27,-107),P(3,-94),P(9,87),P(-24,109),P(-81,105),P(-125,89),P(-144,52)],'#24333c55');
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const s=-114+(i%6)*20+(i>5?9:0),u=side*(98+(i>5?25:0)+hash(i+13)*7);
  rock(s,u,10+hash(i+7)*10,i+19*(side+1));
 }
 // Outer barrel, physically following the direction of track.
 for(const u of [-OUTER_RADIUS,OUTER_RADIUS])poly([P(-DEPTH,u,0),P(0,u,0),P(0,u,SPRING),P(-DEPTH,u,SPRING)],'#465055');
 const strips=[...Array(16).keys()].sort((i,j)=>{
  const [iu,ih]=arc(i+.5,OUTER_RADIUS),[ju,jh]=arc(j+.5,OUTER_RADIUS);
  return P(-DEPTH/2,iu,ih)[1]-P(-DEPTH/2,ju,jh)[1];
 });
 for(const i of strips){
  const [u,h]=arc(i,OUTER_RADIUS),[v,k]=arc(i+1,OUTER_RADIUS);
  const ramp=['#3f494e','#51595c','#65706e','#7a8076','#899084'];
  const light=Math.max(0,Math.min(4,Math.round(Math.sin((i+.5)*Math.PI/16)*4)));
  for(let n=0;n<4;n++){
   const s=-DEPTH+n*DEPTH/4,e=s+DEPTH/4;
   poly([P(s,u,h),P(s,v,k),P(e,v,k),P(e,u,h)],ramp[Math.max(0,light-((n+i)%5===0?1:0))]);
   line(P(s,u,h),P(s,v,k),'#30393d',1);
   const trim=(j)=>P(s+(e-s)*j,u+(v-u)*.18,h+(k-h)*.18);
   line(trim(.18),trim(.78),'#a1a18b70',1);
   if(i===2||i===5||i===9||i===12||i===15)line(P(s,u,h),P(e,u,h),'#384348',2);
  }
 }
 // Aperture, threshold and jambs all occupy the same cross-track plane.
 const aperture=[P(0,-INNER_RADIUS,0),...Array.from({length:17},(_,i)=>{
  const [u,h]=arc(i,INNER_RADIUS);return P(0,u,h);
 }),P(0,INNER_RADIUS,0)];
 poly(aperture,'#0d1821');
 c.save();c.beginPath();for(let i=0;i<aperture.length;i++){
  const p=aperture[i];if(i)c.lineTo(...p);else c.moveTo(...p);
 }c.closePath();c.clip();
 for(let i=0;i<5;i++){
  const h=i*11;
  poly([P(0,-INNER_RADIUS,h),P(0,INNER_RADIUS,h),P(0,INNER_RADIUS,h+11),P(0,-INNER_RADIUS,h+11)],['#394444','#313c40','#26343a','#1f2c34','#15252e'][i]);
 }
 for(const side of [-1,1]){
  const off=side*gauge/2;
  line(P(-20,off,1),P(2,off,1),'#686e65',3);
  line(P(-7,off,2),P(2,off,2),'#bebca0',1);
 }
 c.restore();
 // Readable cut masonry on the front jambs and separately chipped stones.
 for(const side of [-1,1]){
  const a=side<0?-OUTER_RADIUS:INNER_RADIUS,b=side<0?-INNER_RADIUS:OUTER_RADIUS;
  poly([P(0,a,0),P(0,b,0),P(0,b,SPRING),P(0,a,SPRING)],'#332f32');
  for(let j=0;j<6;j++){
   const h=3+j*12;
   poly([P(0,a+1,h),P(0,b-1,h),P(0,b-1,h+10),P(0,a+1,h+10)],stone[(j+side+5)%5]);
   line(P(0,a+1,h+10),P(0,b-1,h+10),'#c1b49a',1);
  }
  for(const h of [0,SPRING-5])poly([P(0,a-2,h),P(0,b+2,h),P(0,b+2,h+8),P(0,a-2,h+8)],stone[1]);
 }
 for(let i=0;i<16;i++){
  const [u,h]=arc(i,INNER_RADIUS),[v,k]=arc(i+1,INNER_RADIUS);
  const [a,b]=arc(i,i===7||i===8?84:OUTER_RADIUS),[d,e]=arc(i+1,i===7||i===8?84:OUTER_RADIUS);
  const corners=[P(0,u,h),P(0,v,k),P(0,d,e),P(0,a,b)];
  poly(corners,stone[(i*3)%5]);line(corners[2],corners[3],'#cabb9b',2);
  line(corners[3],corners[0],'#3c3738',1);line(corners[0],corners[1],'#3c3738',1);
 }
 for(const side of [-1,1]){
  const [x,y]=P(1,side*69,47);
  const glow=c.createRadialGradient(x,y,1,x,y,23);
  glow.addColorStop(0,'#ffb44888');glow.addColorStop(1,'#ffae4800');
  rect(x-23,y-23,46,46,glow);
  rect(x-4,y-9,8,18,'#25282c');rect(x-3,y-6,6,12,'#e1973e');rect(x-1,y-5,3,9,'#fff1a9');
 }
 return canvas;
}

export function drawNorthernRailPortal(c,q,sign,gauge){
 let art=artCache.get(q);if(!art||art.gauge!==gauge||art.sign!==sign){
  art={gauge,sign,canvas:buildPortal(q,sign,gauge)};artCache.set(q,art);
 }
 c.drawImage(art.canvas,Math.round(q.x)-OX,Math.round(q.y-q.z)-OY);
}

// The submerged track is clipped at the exact projected face line. At the
// top and bottom of the viewport extend the nearest jamb's physical slice.
export function northernPortalClipEdge(q,sign,top,bottom){
 const {project:P}=northernPortalFrame(q,sign);
 const lift=q.y-q.z;
 const edge=[P(0,-INNER_RADIUS,0),P(0,INNER_RADIUS,0)].sort((a,b)=>a[1]-b[1]);
 return [[q.x+edge[0][0],top],[q.x+edge[0][0],lift+edge[0][1]],
  [q.x+edge[1][0],lift+edge[1][1]],[q.x+edge[1][0],bottom]];
}

