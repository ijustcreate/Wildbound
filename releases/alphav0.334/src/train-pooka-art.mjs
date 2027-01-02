/** Original tiny gray-and-cream caboose puppy. Four jointed legs are
 * anatomically attached to hips / front chest. Direction rotates the
 * actual body instead of endlessly showing a right-facing billboard. */
export function drawNorthernTrainPuppy(c,actor,time,size=34){
 const scale=size/48,fx=Number(actor.faceX)||0,fy=Number(actor.faceY)||0,len=Math.hypot(fx,fy)||1;
 const dx=!fx&&!fy?1:fx/len,dy=fy/len,walking=actor.behavior==='rolling'||actor.behavior==='bridge',walk=walking?time*11:0;
 const gray='#766a61',ink='#514943',dark='#675c53',light='#a18b72',cream='#ded0b4',shadow='#5b534e';
 const at=(f,l,z=0)=>({x:Math.round(dx*f+dy*l),y:Math.round((dy*f-dx*l)*.68-z),depth:dy*f-dx*l});
 const dot=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 const oval=(p,rx,ry,col)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/ry)**2)));dot(p.x-w,p.y+y,2*w+1,1,col);}};
 const line=(a,b,width,col)=>{let x=a.x,y=a.y,xx=b.x,yy=b.y,ddx=Math.abs(xx-x),ddy=-Math.abs(yy-y),sx=x<xx?1:-1,sy=y<yy?1:-1,e=ddx+ddy;for(;;){dot(x-Math.floor(width/2),y-Math.floor(width/2),width,width,col);if(x===xx&&y===yy)break;const t=e*2;if(t>=ddy){e+=ddy;x+=sx;}if(t<=ddx){e+=ddx;y+=sy;}}};
 const hoof=(p,col)=>{dot(p.x-1,p.y-1,3,2,ink);dot(p.x-1,p.y-1,3,1,col);};
 c.save();c.translate(Math.round(actor.x),Math.round(actor.y));c.scale(scale,scale);
 try{
  const body=at(-1,0,10),front=at(4,0,10),hip=at(-6,0,10);
  oval(at(0,0,0),Math.max(5,Math.round(8*Math.abs(dx)+3)),3,'#192b294e');
  const tailBase=at(-7,0,11),tailMid=at(-11,0,15),tailTip=at(-14,Math.sin(time*11)*1.5,18);
  line(tailBase,tailMid,3,ink);line(tailBase,tailMid,2,gray);line(tailMid,tailTip,3,gray);dot(tailTip.x-1,tailTip.y-1,3,2,light);
  const legs=[];
  for(const f of [-5,5])for(const l of [-2.8,2.8]){
   const q=walking?Math.sin(walk+(f*l>0?Math.PI:0)):0,stride=Math.round(q*2),lift=walking?Math.max(0,Math.round(-q*2)):0;
   const root=at(f,l,9),knee=at(f+(f<0?-1:0)+stride*.5,l,5),paw=at(f+stride,l,lift);
   legs.push({root,knee,paw,depth:root.depth});
  }
  legs.sort((a,b)=>a.depth-b.depth);
  const leg=(k,far)=>{
   line(k.root,k.knee,4,ink);line(k.root,k.knee,3,far?shadow:gray);
   line(k.knee,k.paw,3,ink);line(k.knee,k.paw,2,far?dark:gray);hoof(k.paw,far?dark:cream);
  };
  legs.slice(0,2).forEach(k=>leg(k,true));
  const bodyRx=Math.max(4,Math.round(Math.abs(dx)*6+Math.abs(dy)*3)),bodyRy=Math.max(4,Math.round(4+Math.abs(dy)*3));
  oval(body,bodyRx+1,bodyRy+1,ink);oval(body,bodyRx,bodyRy,shadow);oval({x:body.x,y:body.y-1},Math.max(2,bodyRx-1),Math.max(2,bodyRy-1),gray);
  oval(hip,4,4,gray);oval(front,4,4,gray);oval({x:front.x,y:front.y+2},3,3,cream);
  dot(body.x-2,body.y-3,4,2,light);
  legs.slice(2).forEach(k=>leg(k,false));
  const neck=at(6,0,13),head=at(8,0,17),snout=at(12,0,14);
  oval(neck,4,4,gray);line(at(6,-2,12),at(6,2,12),2,'#a64d42');const bell=at(6,0,11);dot(bell.x-1,bell.y,2,2,'#d4ae60');
  oval(head,5,5,ink);oval({x:head.x,y:head.y-1},4,4,gray);dot(head.x-2,head.y-5,4,1,light);
  const farEar=at(7,-3.4,17),nearEar=at(7,3.4,17);
  for(const ear of [farEar,nearEar]){oval({x:ear.x,y:ear.y+2},2,4,ink);dot(ear.x-1,ear.y,2,3,dark);}
  if(dy>-.55||Math.abs(dx)>.7){
   oval(snout,3,2,cream);const nose=at(14,0,14);dot(nose.x-1,nose.y-1,2,2,'#282b2c');
   for(const l of [-2.3,2.3]){
    const p=at(9,l,17),visible=dy>0||dy>-.55&&dy*l-dx>0||Math.abs(dx)>.7&&-dx*l>0;
    if(visible)dot(p.x,p.y,1,1,'#282b2c');
   }
  }else{dot(head.x-1,head.y,3,2,gray);}
 }finally{c.restore();}
}
