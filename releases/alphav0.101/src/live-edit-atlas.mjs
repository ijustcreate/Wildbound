import {drawAtlasTerrain} from './live-edit-terrain.mjs';
// Native world coordinates of the Wild Lands Atlas export, including the apron.
export const atlas = {x:-1152,y:-9728,w:21504,h:20480};
export const overviewZoom = 0.42;
let image;

export function fitAtlas(renderer,panel) {
  const {w,h}=renderer.viewport, rect=renderer.canvas.getBoundingClientRect();
  const box=panel.getBoundingClientRect();
  // Fit in the larger space beside the draggable inspector.
  const left=(box.left-rect.left)*w/rect.width;
  const right=(rect.right-box.right)*w/rect.width;
  const available=Math.max(left,right);
  const width=available>w*.2?available:w;
  const center=left>=right?width/2:w-width/2;
  const zoom=Math.min(width/atlas.w,h/atlas.h)*.92;
  return {zoom,x:atlas.x+atlas.w/2+(w/2-center)/zoom,y:atlas.y+atlas.h/2};
}

export function zoomAt(renderer,center,from,to,pointer) {
  const rect=renderer.canvas.getBoundingClientRect(), {w,h}=renderer.viewport;
  const delta=1/from-1/to;
  return {
    x:center.x+((pointer.x-rect.left)/rect.width-.5)*w*delta,
    y:center.y+((pointer.y-rect.top)/rect.height-.5)*h*delta,
  };
}

export function drawEditorAtlas(ctx,game,camera,w,h,drawRails) {
  if(!image){
    image=new Image();
    image.src=new URL('../assets/live-edit-wild.png',import.meta.url).href;
  }
  const z=camera.zoom,x=w/2-camera.x*z,y=h/2-camera.y*z;
  ctx.save();
  ctx.fillStyle='#10271f';
  ctx.fillRect(0,0,w,h);
  ctx.imageSmoothingEnabled=true;
  if(image.naturalWidth)ctx.drawImage(image,x+atlas.x*z,y+atlas.y*z,atlas.w*z,atlas.h*z);
  drawAtlasTerrain(ctx,game,camera,w,h,drawRails);
  for(const player of game.players){
    ctx.beginPath();
    ctx.arc(x+player.x*z,y+player.y*z,5,0,Math.PI*2);
    ctx.fillStyle='#ffe583';ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle='#172724';ctx.stroke();
  }
  ctx.restore();
}
