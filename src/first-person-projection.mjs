// Experimental 2.5D projection of the existing pixel world, not new 3D geometry.
// A pair of monotone perspective bands foreshortens the forward-facing ground
// and expands nearby ground. Pointer transforms use the same band mapping.
const BANDS=8,MAX_PIXELS=80000,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const f=(t,a)=>t+a*t*(1-t);
const band=(t)=>clamp(Math.floor(t*BANDS+1e-10),0,BANDS-1);
const width=(i,v)=>1+.34*Math.abs(v)*(v>0?1-(i+.5)/BANDS:(i+.5)/BANDS);
export function firstPersonProjection(fx,fy,amount=1){
 const d=Math.hypot(fx,fy);if(!Number.isFinite(d)||d<1e-6||!Number.isFinite(amount)||amount<=0)return null;
 const k=clamp(amount,0,1);return {x:fx/d*k,y:fy/d*k};
}
function warp(t,c,v,inverse){
 if(Math.abs(v)<1e-5)return [t,c];const a=.62*v;
 let i=band(t);
 if(inverse){i=0;while(i<BANDS-1&&t>=f((i+1)/BANDS,a)-1e-12)i++;}
 const lo=i/BANDS,hi=(i+1)/BANDS,from=f(lo,a),to=f(hi,a),m=width(i,v);
 if(inverse)return [lo+(t-from)/(to-from)*(hi-lo),.5+(c-.5)/m];
 return [from+(t-lo)/(hi-lo)*(to-from),.5+(c-.5)*m];
}
export function projectFirstPerson(x,y,p,w,h,inverse=false){
 if(!p||!(w>0&&h>0)||!Number.isFinite(x+y+w+h))return {x,y};let a=x/w,b=y/h;
 if(inverse){[b,a]=warp(b,a,p.y,true);[a,b]=warp(a,b,p.x,true);}
 else{[a,b]=warp(a,b,p.x,false);[b,a]=warp(b,a,p.y,false);}
 return {x:a*w,y:b*h};
}
function paintAxis(src,dst,v,vertical){
 const p=dst.getContext('2d');if(!p)throw Error('projection canvas');const W=src.width,H=src.height,L=vertical?H:W,C=vertical?W:H,a=.62*v;
 p.setTransform(1,0,0,1,0,0);p.globalAlpha=1;p.globalCompositeOperation='source-over';p.imageSmoothingEnabled=false;
 // The frame is opaque and contiguous strips cover the whole destination.
 // No intermediate full-canvas copy or readback is needed.
 for(let i=0;i<BANDS;i++){
  const lo=i/BANDS,hi=(i+1)/BANDS,s0=Math.round(lo*L),s1=Math.round(hi*L),d0=Math.round(f(lo,a)*L),d1=Math.round(f(hi,a)*L),m=width(i,v),offset=(C-C*m)*.5;
  if(s1<=s0||d1<=d0)continue;
  if(vertical)p.drawImage(src,0,s0,W,s1-s0,offset,d0,W*m,d1-d0);
  else p.drawImage(src,s0,0,s1-s0,H,d0,offset,d1-d0,H*m);
 }
}
export function drawFirstPersonProjection(renderer,view,w,h,amount){
 const p=firstPersonProjection(view?.fx,view?.fy,amount),c=renderer.ctx,canvas=renderer.canvas;
 if(!p||!canvas?.width||!canvas.height)return null;
 try{
  const k=Math.min(1,Math.sqrt(MAX_PIXELS/(canvas.width*canvas.height))),W=Math.max(1,Math.floor(canvas.width*k)),H=Math.max(1,Math.floor(canvas.height*k));
  const buffers=renderer.firstPersonBuffers??=[document.createElement('canvas'),document.createElement('canvas')];
  for(const b of buffers)if(b.width!==W||b.height!==H){b.width=W;b.height=H;}
  let src=buffers[0],dst=buffers[1],pen=src.getContext('2d');if(!pen)return null;
  pen.setTransform(1,0,0,1,0,0);pen.globalCompositeOperation='copy';pen.imageSmoothingEnabled=false;pen.drawImage(canvas,0,0,W,H);pen.globalCompositeOperation='source-over';
  for(const [v,vertical] of [[p.x,false],[p.y,true]])if(Math.abs(v)>=1e-5){paintAxis(src,dst,v,vertical);[src,dst]=[dst,src];}
  c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='copy';c.imageSmoothingEnabled=false;c.drawImage(src,0,0,canvas.width,canvas.height);}finally{c.restore();}
  return p;
 }catch{return null;}
}
// One-way safety latch within this experiment: if sustained adaptive pressure
// or three expensive synchronous passes occur, retain the responsive near-eye
// view for the rest of this visit. Selecting another zoom resets the latch.
export function releaseFirstPersonProjection(renderer,reset=true){
 if(renderer.firstPersonBuffers){for(const b of renderer.firstPersonBuffers)b.width=b.height=1;renderer.firstPersonBuffers=null;}
 if(reset)renderer.firstPersonProjectionBudget=null;
}
export function guardedFirstPersonProjection(renderer,view,w,h,amount,pressure=false,clock=()=>performance.now()){
 if(amount<=0)return null;
 const state=renderer.firstPersonProjectionBudget??={slow:0,disabled:false};
 if(pressure)state.disabled=true;
 if(state.disabled){releaseFirstPersonProjection(renderer,false);return null;}
 const start=clock(),p=drawFirstPersonProjection(renderer,view,w,h,amount),ms=clock()-start;
 if(!p||!Number.isFinite(ms)||ms>12)state.slow++;else state.slow=Math.max(0,state.slow-1);
 if(state.slow>=3)state.disabled=true;
 return p;
}
