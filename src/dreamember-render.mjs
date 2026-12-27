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
 if(!raw||!lights.length)return;
 const out=buffer(renderer,'dreamRestore',raw.width,raw.height),mask=buffer(renderer,'dreamMask',raw.width,raw.height);
 const m=mask.getContext('2d');m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,mask.width,mask.height);
 m.setTransform(mask.width/w,0,0,mask.height/h,0,0);m.globalCompositeOperation='source-over';m.globalAlpha=1;
 for(const s of lights){
  m.save();if(s.clip){m.beginPath();m.rect(s.clip.x,s.clip.y,s.clip.w,s.clip.h);m.clip();}
  const r=s.radius,grad=m.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
  grad.addColorStop(0,'#fff');grad.addColorStop(s.kind==='candle'?.90:.78,'#fff');grad.addColorStop(.97,'#ffffff28');grad.addColorStop(1,'#ffffff00');
  m.fillStyle=grad;m.fillRect(s.x-r,s.y-r,2*r,2*r);m.restore();
 }
 const d=out.getContext('2d');d.setTransform(1,0,0,1,0,0);d.globalAlpha=1;d.globalCompositeOperation='copy';d.drawImage(raw,0,0);d.globalCompositeOperation='destination-in';d.drawImage(mask,0,0);d.globalCompositeOperation='source-over';
 const c=renderer.ctx;c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(out,0,0,w,h);c.restore();
}
export function drawDreamRefraction(c,lights,time){
 if(!lights.some(s=>s.kind==='lantern'))return;
 c.save();c.globalCompositeOperation='screen';c.lineWidth=1.1;
 const colors=['#ec969e','#eebc83','#cee99f','#9de7df','#9ebae9','#c1a0e5'];
 for(const s of lights)if(s.kind==='lantern'){
  const r=s.radius*.91,offset=Math.sin(time*.5)*.14;
  for(let i=0;i<6;i++){c.globalAlpha=.16+Math.sin(time*.7+i*.8)*.025;c.strokeStyle=colors[i];c.beginPath();c.arc(s.x,s.y,r+i*.8,Math.PI*1.06+offset,Math.PI*1.71+offset);c.stroke();}
 }
 c.restore();
}
