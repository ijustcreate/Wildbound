import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
// Native projected volumes, not rotated raster sprites. Eight headings retain
// world-space light and occlude the mouth/eyes on the rear views.
export const loadWhaleDirections=()=>Promise.resolve(true);
const palette=['#1d3543','#2b4757','#3d5b6a','#54727d','#718b90','#91a59f'];
export function paintWhaleDirection(c,d,{submerged=false,reveal=0,time=0}={}){
 const a=-d*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a);
 const project=([x,y,z])=>({x:Math.round((x*ca+y*sa)*1.3),y:Math.round((y*ca-x*sa)*.66*1.3-z*1.3),depth:y*ca-x*sa});
 const draw=(points,color)=>pixelPolygon(c,points.map(project),color);
 const color=i=>submerged?['#0d2d37','#10323c','#153a42','#1b4148'][Math.min(3,Math.floor(i*.6+reveal*2))]:palette[i];
 const flap=Math.sin(time*2)*3;
 draw([[-7,-76,9],[-30,-98,13+flap],[-43,-100,15+flap],[-39,-113,10+flap],[-21,-109,7+flap],[0,-97,6],[21,-109,7+flap],[39,-113,10+flap],[43,-100,15+flap],[30,-98,13+flap],[7,-76,9]],color(2));
 for(const side of [-1,1])draw([[side*24,-10,15],[side*49,-17,9],[side*69,-43,1+flap],[side*63,-47,0],[side*39,-29,7],[side*24,-23,13]],color(side<0?3:1));
 const rings=[[-84,7,8,6],[-61,18,12,13],[-30,32,20,21],[9,42,27,29],[40,41,29,29],[60,31,27,23],[68,19,26,16]];
 const faces=[];
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<12;k++){
  const point=(row,angle)=>{const [y,rx,z,rz]=rings[row];return [Math.cos(angle)*rx,y,z+Math.sin(angle)*rz];};
  const q=[point(j,k*Math.PI/6),point(j+1,k*Math.PI/6),point(j+1,(k+1)*Math.PI/6),point(j,(k+1)*Math.PI/6)];
  const normal=(k+.5)*Math.PI/6,light=Math.sin(normal)*.8-Math.cos(normal)*ca*.3;
  faces.push({q,depth:q.reduce((v,p)=>v+project(p).depth-p[2]*.015,0)/4,tone:Math.max(0,Math.min(5,Math.round(2+light*2.5)))});
 }
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces)draw(f.q,color(f.tone));
 if(ca>0)draw([[-19,68,26],[-15,69,38],[0,70,42],[15,69,38],[19,68,26],[12,69,12],[-12,69,12]],color(3));
 if(!submerged||reveal>.2){
  for(const side of [-1,1])if(![3,4,5].includes(d)&&!(side<0&&d===6)&&!(side>0&&d===2)){
   const eye=project([side*31,52,27]);c.fillStyle=submerged?'#294d52':'#152c36';c.fillRect(eye.x-2,eye.y-2,4,3);if(!submerged){c.fillStyle='#c6bd8c';c.fillRect(eye.x-1,eye.y-1,1,1);}
  }
  if(![3,4,5].includes(d))pixelLine(c,project([-19,68,22]),project([19,68,22]),submerged?'#183941':'#243b48',2);
  if([0,1,2,7].includes(d))pixelLine(c,project([24,39,48]),project([30,50,38]),submerged?'#24494d':'#8d9b93',1);
 }
 return true;
}
