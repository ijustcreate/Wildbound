import {projectPoint} from './player-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
// The spring jaw closes within ~0.10 s of the existing snap clock.
// Existing capture/trigger clocks remain untouched.
export function snareClosure(action,frame){
 if(action==='hold')return 1;
 if(action!=='snap')return 0;
 const u=Math.max(0,Math.min(1,frame/1.45));
 return 1-(1-u)*(1-u);
}
export function snareGeometry(closure){
 const angle=closure*Math.PI*.455,co=Math.cos(angle),si=Math.sin(angle),jaws=[];
 for(const side of [-1,1]){
  const positions=[],teeth=[];
  for(let i=0;i<=16;i++){
   const t=i*Math.PI/16,r=Math.sin(t),y=-12*Math.cos(t);
   positions.push([side*14*r*co,y,2+14*r*si]);
   if(i>1&&i<15&&i%2===0){
    const point=[side*14*r*co,y,2+14*r*si];
    // Facing inward along the mechanically rotating jaw plane.
    teeth.push([point,[side*(14*r-3)*co,y,2+(14*r-3)*si],[point[0],y+1.55,point[2]]]);
   }
  }
  jaws.push({side,positions,teeth});
 }
 return jaws;
}
export function drawSnareNative(c,actor,time,model,d,action,frame,pose){
 const pal=model.palette,parts=[],p=v=>projectPoint(v,d),closure=snareClosure(action,frame),jaws=snareGeometry(closure),steel={...pal,body:'#78877e',shade:'#465852',light:'#b6c2ab',outline:'#34423c'},tooth='#d9d9b8';
 const line=(a,b,color,w,bias=0)=>{const u=p(a),v=p(b);parts.push([(u.depth+v.depth)*.5+bias,()=>pixelLine(c,u,v,color,w)]);};
 const vol=(v,x,y,z,palette,bias=0)=>parts.push([p(v).depth+bias,()=>pixelVolume(c,v,x,y,z,d,palette)]);
 // Base/pan/support always stay on the same ground anchor.
 pixelVolume(c,[0,0,.6],15.5,12.8,.9,d,{...steel,body:'#485b50',light:'#7f8a65'});
 pixelVolume(c,[0,0,1.3],7,5.4,.8,d,{...steel,body:closure>.2?'#62715d':'#a6aa79',light:'#bdc08d'});
 for(const s of [-1,1]){vol([0,s*12,2],3.1,1.6,1.5,steel);line([-3,s*12,1.5],[3,s*12,1.5],steel.outline,2);}
 for(const {positions,teeth} of jaws){
  for(let i=1;i<positions.length;i++){
   const a=positions[i-1],b=positions[i];
   const u=p(a),v=p(b);parts.push([(u.depth+v.depth)*.5,()=>{pixelLine(c,u,v,steel.outline,3.5);pixelLine(c,u,v,steel.body,2.5);pixelLine(c,{x:u.x,y:u.y-.65},{x:v.x,y:v.y-.65},steel.light,1); }]);
  }
  for(const pts of teeth){const depth=pts.map(v=>p(v).depth).reduce((a,b)=>a+b,0)/3;parts.push([depth+.05,()=>pixelPolygon(c,pts.map(p),tooth)]);}
 }
 parts.sort((a,b)=>a[0]-b[0]);for(const [,draw]of parts)draw();
 return Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,p(v)]));
}
