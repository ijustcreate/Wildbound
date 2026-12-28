// Render-only union of local reality windows. No readback, gameplay effects or
// full-canvas allocation unless a light intersects this viewport.
export function visibleDreamLights(camera,w,h,sources){
 const z=camera.zoom||1,sx=x=>w/2+(x-camera.x)*z,sy=y=>h/2+(y-camera.y)*z;
 return sources.map(s=>({...s,x:sx(s.x),y:sy(s.y),radius:s.radius*z,...(s.clip?{clip:{x:sx(s.clip.x),y:sy(s.clip.y),w:s.clip.w*z,h:s.clip.h*z}}:{})}))
 .filter(s=>s.x+s.radius>0&&s.x-s.radius<w&&s.y+s.radius>0&&s.y-s.radius<h);
}
function buffer(renderer,key,w,h){
 const b=renderer[key]??=document.createElement('canvas');
 if(b.width!==w||b.height!==h){b.width=w;b.height=h;}
 return b;
}
export function restoreDreamScene(renderer,raw,lights,w,h,time){
 const guard=renderer.dreamTreeGuardMask;renderer.dreamTreeGuardMask=null;
 if(!raw||!lights.length)return;
 const out=buffer(renderer,'dreamRestore',raw.width,raw.height),mask=buffer(renderer,'dreamMask',raw.width,raw.height);
 const m=mask.getContext('2d');m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,mask.width,mask.height);
 m.setTransform(mask.width/w,0,0,mask.height/h,0,0);m.globalCompositeOperation='source-over';m.globalAlpha=1;
 const paint=s=>{
  m.save();if(s.clip){m.beginPath();m.rect(s.clip.x,s.clip.y,s.clip.w,s.clip.h);m.clip();}
  const r=s.radius,grad=m.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
  grad.addColorStop(0,'#fff');grad.addColorStop(s.kind==='candle'?.90:.78,'#fff');grad.addColorStop(.97,'#ffffff28');grad.addColorStop(1,'#ffffff00');
  m.fillStyle=grad;m.fillRect(s.x-r,s.y-r,2*r,2*r);m.restore();
 };
 for(const s of lights)if(s.kind==='lantern')paint(s);
 if(guard){
  m.save();m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='destination-out';m.drawImage(guard,0,0,mask.width,mask.height);m.restore();
 }
 // Candle/window reality is its own source, never occluded by the lantern's
 // root-specific exclusion.
 for(const s of lights)if(s.kind!=='lantern')paint(s);
 const d=out.getContext('2d');d.setTransform(1,0,0,1,0,0);d.globalAlpha=1;d.globalCompositeOperation='copy';d.drawImage(raw,0,0);d.globalCompositeOperation='destination-in';d.drawImage(mask,0,0);d.globalCompositeOperation='source-over';
 const c=renderer.ctx;c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(out,0,0,w,h);c.restore();
}
// A pair of lensed, tapered arcs rather than a closed neon circle. All
// paint is confined to the existing reality boundary, with no readback,
// extra canvas or per-frame allocations at viewport resolution.
const spectrum=['#f2978d','#ffc580','#d7ec92','#78e3d3','#88b7f3','#c19aeb'];
const rimArcs=[{angle:-1.64,span:2.55,weight:1},{angle:1.43,span:1.49,weight:.47}];
export function drawDreamRefraction(c,lights,time){
 if(!lights.some(s=>s.kind==='lantern'))return;
 const t=Number.isFinite(time)?time:0;
 c.save();c.globalCompositeOperation='screen';c.lineCap='round';c.lineJoin='round';
 for(const s of lights)if(s.kind==='lantern'&&s.radius>=8){
  const r=s.radius,scale=Math.min(2.5,Math.max(.55,r/150));
  const pulse=.86+.10*Math.sin(t*5.6)+.04*Math.sin(t*12.1+.9);
  const angleShift=.09*Math.sin(t*.75)+.024*Math.sin(t*3.7);
  // The asymmetric lens curls, bunching the spectrum at the narrow ends,
  // and the filament flutters locally rather than spinning as a rigid halo.
  for(const arc of rimArcs){
   const steps=Math.max(12,Math.ceil(arc.span*18)),center=arc.angle+angleShift;
   for(let i=0;i<spectrum.length;i++){
    c.lineWidth=(i===3?1.25:.95)*scale;
    const edge0=center-arc.span*.5,edge1=center+arc.span*.5;
    const grad=c.createLinearGradient(s.x+Math.cos(edge0)*r*.91,s.y+Math.sin(edge0)*r*.91,s.x+Math.cos(edge1)*r*.91,s.y+Math.sin(edge1)*r*.91);
    for(const [at,alpha]of [[0,'00'],[.17,'55'],[.43,'cc'],[.63,'bd'],[.84,'50'],[1,'00']])grad.addColorStop(at,spectrum[i]+alpha);
    c.strokeStyle=grad;c.globalAlpha=pulse*arc.weight*.59;
    c.beginPath();
    for(let j=0;j<=steps;j++){
     const u=j/steps,a=center+(u-.5)*arc.span;
     const taper=Math.sin(Math.PI*u)**.7;
     const wave=Math.sin(a*3.1-t*3.6)*.009+Math.sin(a*7.3+t*5)*.004;
     const lens=.912+.034*Math.sin(a*2-.5)+.017*Math.cos(a*3+.45)+wave;
     const dispersion=(i-2.5)*.0105*(.18+.82*taper);
     const rad=r*(lens+dispersion*taper);
     const x=s.x+Math.cos(a)*rad,y=s.y+Math.sin(a)*rad;
     if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.stroke();
   }
  }
 }
 c.restore();
}
