// Cosmetic eyewear belongs above head equipment, unlike skin markings. Attach
// to the same eye handles as the face, inside the head's rotation/scale space.
export function drawFaceAccessories(c,points,d,look,visible=()=>true,eyeBounds){
 if(look?.face!=='glasses')return false;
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
