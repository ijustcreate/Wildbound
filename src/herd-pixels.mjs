import {projectPoint,ellipse} from './player-motion.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';

const shift=(p,x,y)=>({x:p.x+x,y:p.y+y});
const mix=(a,b,t)=>shift(a,(b.x-a.x)*t,(b.y-a.y)*t);

// Each stroke is a chain of tapered sections. Ink the whole contour first so
// the joints bend without rings around the elbows, knees or trunk.
export function herdPainter(c,model,pose,d){
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
 const pal=model.palette,ink=pal.outline,queue=[];
 const add=(id,bones,depth,fn)=>{
  const bone=bones[0];
  if(model.visibility?.[bone]?.[d]!==false)queue.push({id,bone,bones,depth,fn});
 };
 const spot=(a,w,h,color)=>ellipse(c,Math.round(a.x),Math.round(a.y),w,h,color);
 const line=(a,b,w,color)=>pixelLine(c,a,b,color,w);
 const poly=(a,dir,points,color)=>pixelPolygon(c,points.map(([x,y])=>shift(a,x*dir,y)),color);
 function stroke(chain,color,border=1){
  for(let r=border;r>=0;r--){
   const fill=r?ink:color;
   for(let i=0;i<chain.length;i++){
    const [a,w]=chain[i];
    spot(a,w+r,w+r,fill);
    if(!i)continue;
    const [b,v]=chain[i-1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
    const edge=(q,k)=>shift(q,-dy*k/len,dx*k/len);
    pixelPolygon(c,[edge(a,w+r),edge(b,v+r),edge(b,-v-r),edge(a,-w-r)],fill);
   }
  }
 }
 const depth=(p.chest.depth+p.pelvis.depth)/2;
 const forward=-Math.sin(d*Math.PI/4),side=Math.round(Math.cos(d*Math.PI/4));
 const facing=Math.abs(forward)<.1?0:Math.sign(forward);
 const elephant=model.type==='elephant';
 for(const suffix of ['L','R']){
  for(const front of [false,true]){
   const names=(front?['frontPaw','elbow','shoulder']:['rearPaw','knee','hip']).map(n=>n+suffix);
   const [foot,knee,hip]=names.map(n=>p[n]);
   const near=hip.depth>=depth;
   const visibleQuarter=elephant&&side&&facing&&(suffix==='L'?1:-1)===facing&&front===(side<0);
   const id=elephant?(front?'Front':'Rear')+' leg '+suffix:names[0];
   const legDepth=near?depth+1:visibleQuarter?depth-.7:depth-1;
   // Draw the farther thigh first in both rear three-quarter views.
   const behind=elephant&&!front&&side<0&&facing&&hip.depth<p.pelvis.depth;
   add(id,names,behind?depth+.5:!elephant&&!front&&side<0?depth-.6:legDepth,()=>{

    if(elephant){
     const ankle=shift(foot,0,-3);
     stroke([[hip,6],[knee,4.5],[ankle,3.5]],near?pal.body:visibleQuarter?'#697d85':'#40515b');
     stroke([[mix(hip,knee,.55),3.8],[knee,4],[ankle,3.4]],near||visibleQuarter?pal.shade:'#364550',0);
     if(near){
      stroke([[shift(hip,-1,-1),4],[shift(knee,-1,-1),2.6],[shift(ankle,-1,0),2]],pal.body,0);
      line(shift(knee,-3,-1),shift(knee,-1,-2),1,pal.light);
     }
     // Merge the upper limb into the flank, leaving a narrow crease
     // where the leg rolls underneath the body.
     if(!front&&side<0){
      // The broad rump rolls into both thighs without a black joint ring.
      const join=mix(hip,p.pelvis,.38);
      stroke([[join,6.8],[hip,6],[mix(hip,knee,.38),4.8]],pal.body,0);
      const inside=Math.sign(p.pelvis.x-hip.x);
      const roll=shift(hip,inside,0);
      spot(roll,5.8,5.6,'#697d85');
      spot(shift(roll,-inside,-2),5.4,5.8,pal.body);
      if(!behind)line(shift(roll,-inside*4,-3),shift(roll,-inside*3,-5),1,pal.face);
      line(shift(hip,inside*5,2),shift(mix(hip,knee,.52),inside*4,0),1,pal.shade);
     }else if(near&&facing){
      spot(shift(hip,0,-3),6.6,5.4,pal.body);
      line(shift(hip,front?facing*4:-facing*4,0),shift(hip,front?facing*3:-facing*3,3),1,pal.shade);
     }
     // Snap the whole pad once. The last row is the ground contact.
     const x=Math.round(foot.x),sole=Math.round(foot.y)+2;
     const row=(dx,y,w,h,color)=>{
      c.fillStyle=color;
      c.fillRect(x+(facing<0?1-dx-w:dx),sole+y,w,h);
     };
     const skin=near?pal.body:visibleQuarter?'#697d85':pal.shade,shadow=near||visibleQuarter?pal.shade:'#364550';
     row(-4,-5,9,6,ink);
     row(-5,-3,11,3,ink);
     row(-4,-3,9,3,shadow);
     row(-3,-6,7,5,skin);
     row(-4,-3,9,1,skin);
     if(side>=0){
      const toes=!facing?[-3,0,3]:side===1?[-2,1,4]:[1,4];
      for(const toe of toes)row(toe-1,-2,2,2,near?'#dacdb2':'#859697');
     }
    }else{
     const coat=near?pal.body:'#8c959c';
     stroke([[hip,front?3.5:4.5],[knee,1.8],[foot,1.2]],coat);
     if(near&&facing){
      spot(shift(hip,0,-2),front?3.7:4.8,4,coat);
      // A leg's stripes wrap across the limb, never along its length.
      const wd=front?3.3:4.1,dx=knee.x-hip.x,dy=knee.y-hip.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
      for(const t of [.17,.46]){const v=mix(hip,knee,t);line(shift(v,nx*wd*(1-t*.45),ny*wd*(1-t*.45)),shift(v,-nx*wd*(1-t*.45),-ny*wd*(1-t*.45)),1.2,pal.shade);}
     }
     for(const [a,b] of [[hip,knee],[knee,foot]]){
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;for(const t of [.27,.63]){const v=mix(a,b,t),w=a===hip?(front?3.1:3.8)*(1-t*.48):1.55;line(shift(v,nx*w,ny*w),shift(v,-nx*w,-ny*w),1.3,pal.shade);}
     }
     spot(shift(foot,facing,0),2.7,1.9,ink);
     line(shift(foot,-1,-1),shift(foot,1,-1),1,pal.face);
    }
   });
  }
 }
 // The elephant's tail swings across the centerline. Sort it as one
 // chain, tucked behind the rump in profile and visible from the rear.
 const tailDepth=depth+(side<0?2:-.5);
 for(const [a,b] of [['pelvis','tailBase'],['tailBase','tailMid'],['tailMid','tailTip']]){
  add((elephant?'Elephant tail ':'Tail ')+b,[b,a],elephant?tailDepth:p[b].depth-.4,()=>{
   const start=elephant&&a==='pelvis'?mix(p[a],p[b],.76):p[a];
   const root=elephant&&side<0&&a==='pelvis';
   line(start,p[b],3,root?pal.shade:ink);
   line(start,p[b],1,elephant?pal.body:pal.face);
   if(root)spot(start,2,2,pal.body);
   if(elephant&&a!=='pelvis'&&model.visibility?.[a]?.[d]!==false&&!model.boneSprites?.['Elephant tail '+a]?.[d]){
    const prev=a==='tailBase'?mix(p.pelvis,p.tailBase,.76):p.tailBase;
    line(prev,start,1,pal.body);
   }
   if(b==='tailTip'){
    const root=mix(p[a],p[b],.36);
    stroke([[root,1],[mix(root,p[b],.55),2],[p[b],1]],ink,0);
    line(root,shift(p[b],0,-1),1,pal.shade);
   }
  });
 }
 return {p,pal,ink,add,spot,line,poly,stroke,depth,forward,side,facing,mix,shift,finish(){
  paintLayers(queue,model,d,c,p);return p;
 }};
}

export function drawZebraPixels(c,model,pose,d){
 const {p,pal,ink,add,spot,line,stroke,depth,forward,side,facing,finish}=herdPainter(c,model,pose,d);
 const cool='#abb5bb',stripe=pal.detail;
 // Follow the pitched spine even when the zebra rears. Each stripe narrows
 // towards the belly and bends out over the haunches.
 add('Body',['chest','pelvis'],depth,()=>{
  const center=mix(p.pelvis,p.chest,.48);
  const dx=p.chest.x-p.pelvis.x,dy=p.chest.y-p.pelvis.y,len=Math.hypot(dx,dy)||1;
  const ux=dx/len,uy=dy/len,rx=len*.5+8,ry=8.6;
  const radius=Math.ceil(rx+1);
  for(let y=-radius;y<=radius;y++){
   let start=-radius,last;
   for(let x=-radius;x<=radius+1;x++){
    const u=(x*ux+y*uy)/rx,v=(y*ux-x*uy)/ry,r=u*u+v*v;
    let color;
    if(r<1.2){
     const light=(y+x*.33)/ry;
     const band=u*3.65+v*v*u*1.10+.21*Math.sin(v*3+u*2);
     const dark=Math.abs(band-Math.round(band))<.25-.09*light;
     color=r>1?ink:dark?(light<-.36?pal.shade:stripe):light>.4?cool:light<-.3?pal.light:pal.body;
    }
    if(color!==last){
     if(last){c.fillStyle=last;c.fillRect(Math.round(center.x)+start,Math.round(center.y)+y,x-start,1);}
     start=x;last=color;
    }
   }
  }
 });
 const h=p.head,n=p.neck,base=p.chest;
 add('Mane',['neck','head'],n.depth-.6,()=>{
  const crest=shift(h,-facing*4,-4),withers=shift(base,-facing*2,-6);
  stroke([[withers,2],[shift(n,-facing*3,-4),3],[crest,2]],stripe);
  for(let i=0;i<6;i++){
   const a=mix(withers,crest,i/6);
   line(a,shift(a,-facing*2,-3),2,i%2?ink:pal.shade);
  }
 });
 add('Neck',['neck','chest'],n.depth,()=>{
  stroke([[base,5],[n,5],[h,3]],pal.body,0);
  // Outer neck edges remain on the silhouette; no outlined socket across the torso.
  for(const [a,b] of [[base,n],[n,h]]){
   if(Math.hypot(a.x-b.x,a.y-b.y)<4)continue;
   for(const t of [.24,.78]){
    const q=mix(a,b,t);
    line(shift(q,-facing*2,-3),shift(q,facing*2,2),2,stripe);
   }
  }
 });
 for(const suffix of ['L','R']){
  const ear='ear'+suffix,eye='eye'+suffix,s=suffix==='L'?-1:1;
  add(ear,[ear,'head'],h.depth-.2,()=>{
   const tip=shift(p[ear],s*side,-1);
   stroke([[mix(h,tip,.35),1.6],[mix(h,tip,.75),1.8],[tip,.8]],pal.light);
   line(mix(h,tip,.55),tip,1,pal.face);
  });
  if(p[eye].depth>=h.depth-.1)add(eye,[eye,'head'],h.depth+2,()=>{
   const q=shift(p[eye],facing?0:s,0);spot(q,1.9,1.6,ink);line(q,q,1,pal.eye);
  });
 }
 add('Head',['head','neck'],h.depth,()=>{
  spot(h,5.6,5.5,ink);spot(h,4.7,4.6,pal.light);
  for(const s of [-1,1]){
   line(shift(h,s*3,-4),shift(h,s,-1),1,stripe);
   line(shift(h,s*4,-2),shift(h,s*2,0),1,stripe);
  }
 });
 add('Jaw',['jaw','head'],h.depth+(side<0?-1:1),()=>{
  const nose=shift(p.jaw,forward*3,facing?2:3);
  stroke([[shift(h,0,1),2.5],[nose,2.8]],pal.body,0);
  line(shift(h,0,1),mix(h,nose,.66),2,pal.light);
  spot(nose,3.9,3.1,ink);spot(shift(nose,0,-1),3,1.9,pal.shade);
  for(const x of facing?[facing*2]:[-2,2])spot(shift(nose,x,-1),.7,.7,ink);
 });
 return finish();
}
