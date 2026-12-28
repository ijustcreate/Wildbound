export const GLASSES_FACE_IDS=Object.freeze(['glasses','glasses_round','glasses_rect','sunglasses']);
export const isGlassesFace=face=>GLASSES_FACE_IDS.includes(face);
function drawNewGlasses(c,points,d,look,visible,eyeBounds){
 const sunglasses=look.face==='sunglasses',round=look.face==='glasses_round',profile=d===2||d===6,back=d>=3&&d<=5,ink='#30363c',rim='#87918b',glint='#c6ded8';
 const snap=n=>Math.round(n*4)/4;
 const rect=(x,y,w,h,color)=>{const l=snap(x),t=snap(y),r=snap(x+w),b=snap(y+h);if(r<=l||b<=t)return;c.fillStyle=color;c.fillRect(l,t,r-l,b-t);};
 if(back){
  if(d!==4){const side=d===3?-1:1,x=points.head.x+side*4.55,y=points.head.y-1.1;rect(x-.5,y,1,.5,ink);rect(x-side*.65-.25,y+.5,.5,.5,rim);}
  return true;
 }
 const lenses=[];
 for(const name of ['eyeL','eyeR']){
  if(!visible(name))continue;
  const fit=eyeBounds?.(points,d,look,name);if(eyeBounds&&!fit)continue;
  const q=points[name],far=d===1&&name==='eyeL'||d===7&&name==='eyeR';
  const eyeW=fit?.w??(far?1.25:profile?2:2.5),eyeH=fit?.h??2.5;
  const w=snap(eyeW+(round?1.0:1.1)),height=snap(eyeH+(round?.8:.35));
  const left=snap(fit?fit.x-(w-eyeW)/2:q.x-w/2),top=snap(fit?fit.y-(height-eyeH)/2:q.y-height/2);
  if(round){
   const rows=Math.round(height*2);
   for(let i=0;i<rows;i++){
    const inset=i===0||i===rows-1?.75:i===1||i===rows-2?.25:0;
    const bw=w-2*inset,y=top+i*.5;
    if(i===0||i===rows-1)rect(left+inset,y,bw,.5,ink);
    else {rect(left+inset,y,.5,.5,ink);rect(left+w-inset-.5,y,.5,.5,ink);}
   }
   rect(left+1,top,.5,.25,glint);
  }else{
   // A low horizontal rectangle, only a single stepped corner.
   const inset=.25;
   rect(left+inset,top,w-2*inset,.5,ink);rect(left+inset,top+height-.5,w-2*inset,.5,ink);
   rect(left,top+.5,.5,height-1,ink);rect(left+w-.5,top+.5,.5,height-1,ink);
   if(sunglasses){
    rect(left+.5,top+.5,w-1,height-1,'#344756');rect(left+.5,top+height-1,w-1,.5,'#24353d');
    rect(left+.75,top+.75,w>2.75?1.1:.65,.5,'#8aa5ac');rect(left+.75,top+1.25,.5,.25,'#698892');
   }else rect(left+.5,top,.5,.25,glint);
  }
  lenses.push({x:left+w/2,left,right:left+w,y:top+height*.5});
 }
 lenses.sort((a,b)=>a.x-b.x);
 if(lenses.length>1){const [a,b]=lenses;rect(a.right-.25,(a.y+b.y)/2-.25,Math.max(.5,b.left-a.right+.5),.5,ink);}
 if(d!==0&&lenses.length){
  const leftward=d<4,near=leftward?lenses.at(-1):lenses[0],start=leftward?near.right:near.left,end=points.head.x+(leftward?1:-1)*(profile?1.8:3.75);
  const y=near.y-.25;rect(Math.min(start,end),y,Math.max(.5,Math.abs(end-start)),.5,ink);rect(end-.25,y+.5,.5,.5,rim);
 }
 return true;
}

// Cosmetic eyewear belongs above head equipment, unlike skin markings. Attach
// to the same eye handles as the face, inside the head's rotation/scale space.
export function drawFaceAccessories(c,points,d,look,visible=()=>true,eyeBounds){
 if(!isGlassesFace(look?.face))return false;
 if(look.face!=='glasses')return drawNewGlasses(c,points,d,look,visible,eyeBounds);
 const ink='#292c36',glint='#b8dad8',profile=d===2||d===6,back=d>=3&&d<=5;
 const grid=eyeBounds?4:2;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x*grid)/grid,Math.round(y*grid)/grid,w,h);};
 if(back){
  // Lenses never show through the back of a skull. Rear diagonals expose the
  // near temple arm only, even when worn over a hood or helmet.
  if(d!==4){
    const s=(d===3?1:-1)*(eyeBounds?-1:1);
    const offset=eyeBounds?4.75:5;
    rect(points.head.x+s*offset-.5,points.head.y-1,1,eyeBounds ? .75 : 2,ink);
  }
  return true;
 }
 const lenses=[];
 for(const name of ['eyeL','eyeR']){
  if(!visible(name))continue;
  const q=points[name],turn=d<4?-1:1,far=(d===1&&name==='eyeL')||(d===7&&name==='eyeR');
  const fit=eyeBounds?.(points,d,look,name);
  if(eyeBounds&&!fit)continue;
  const x=q.x+(profile?turn*.5:0),y=q.y-((d===1&&name==='eyeR')||(d===7&&name==='eyeL')?.8:0);
  const w=fit?fit.w+1:far?2.25:profile?2.75:3.5;
  const left=fit?fit.x-.5:x-w/2,top=fit?fit.y-.5:y-2.3,height=fit?fit.h+1:3.5;
  // Open lenses retain the eyes; a tiny cool reflection, not opaque blue blocks.
  const corner=fit?.5:0;
  rect(left+corner,top,w-2*corner,.5,ink);rect(left+corner,top+height-.5,w-2*corner,.5,ink);
  rect(left,top+corner,.5,height-2*corner,ink);rect(left+w-.5,top+corner,.5,height-2*corner,ink);
  rect(left+.5,top+(fit?0:.5),.5,.5,glint);lenses.push({x,left,right:left+w,y:top+(fit?1.25:1)});
 }
 lenses.sort((a,b)=>a.x-b.x);
 if(lenses.length>1){const [a,b]=lenses;rect(a.right-.5,(a.y+b.y)/2,Math.max(.5,b.left-a.right+1),.5,ink);}
 if((profile||eyeBounds&&d!==0)&&lenses.length){
  const leftward=d<4,a=leftward?lenses.at(-1):lenses[0];
  const start=leftward?a.right:a.left,end=points.head.x+(leftward?1:-1)*(profile?1.5:3.75);
  rect(Math.min(start,end),a.y,Math.max(.5,Math.abs(end-start)),.5,ink);
 }
 return true;
}
