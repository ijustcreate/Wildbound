export const twilightMapColors={
 panel:'#17112ef6',trim:'#a666ec',title:'#ead5ff',void:'#171535',rock:'#302658',
 edge:'#8470b4',floor:'#5d4a94',water:'#244a88',shallow:'#3976aa',path:'#9174c9',
};

const rimLayers=[[8,'#6c2eb724'],[5,'#7835dd43'],[3,'#a356fa80'],[1.6,'#cf97ffcf']];
const moteColors=['#d9a6ff','#af78ff','#9260eb'];

function traceRim(ctx,points){
 for(const [i,[x,y]] of points.entries()){
  if(i)ctx.lineTo(x,y);
  else ctx.moveTo(x,y);
 }
 ctx.closePath();
}

export function drawTwilightMinimapRim(ctx,points,time=0){
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)time=0;
 const segments=[];
 let perimeter=0,area=0;
 for(const [i,[x,y]] of points.entries()){
  const [endX,endY]=points[(i+1)%points.length];
  const dx=endX-x,dy=endY-y,length=Math.hypot(dx,dy);
  area+=x*endY-endX*y;
  if(!length)continue;
  segments.push({x,y,dx,dy,length,start:perimeter});
  perimeter+=length;
 }
 if(!perimeter)return;
 const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
 const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
 ctx.save();
 // The bloom and drifting pixels are confined to the outside of the map.
 ctx.beginPath();ctx.rect(left-10,top-10,right-left+20,bottom-top+20);
 traceRim(ctx,points);ctx.clip('evenodd');
 ctx.beginPath();traceRim(ctx,points);ctx.lineJoin='round';
 const baseAlpha=ctx.globalAlpha;
 ctx.globalAlpha=baseAlpha*(.91+Math.sin(time*1.4)*.09);
 for(const [width,color] of rimLayers){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }

 const count=Math.max(3,Math.min(8,Math.round(perimeter/54)));
 const side=area>=0?1:-1;
 for(let i=0;i<count;i++){
  const life=(time*(.21+(i%3)*.035)+i*.37+.2)%1;
  const travel=(perimeter*(i+.37)/count+time*(2+(i%3)*.8))%perimeter;
  const {x,y,dx,dy,start,length}=segments.find(segment=>travel<segment.start+segment.length);
  const along=(travel-start)/length,outward=side*(2+life*4.5);
  const px=Math.round(x+dx*along+dy/length*outward),py=Math.round(y+dy*along-dx/length*outward);
  ctx.globalAlpha=baseAlpha*Math.sin(life*Math.PI)*.88;
  ctx.fillStyle=moteColors[i%3];ctx.fillRect(px,py,1,1);
 }
 ctx.restore();
}

export function drawTwilightMinimapFrame(ctx,x,y,w,h,time){
 drawTwilightMinimapRim(ctx,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],time);
}

const stone=[[18,15,37],[38,29,69],[64,47,105],[95,72,149],[151,123,194]];
const water=[[18,23,48],[31,39,84],[39,62,121],[52,94,156],[91,151,193]];

// Recolor the cached terrain while it is still separate from the map symbols.
export function recolorTwilightRoomMap(ctx,width,height){
 const image=ctx.getImageData(0,0,width,height),pixels=image.data;
 for(let i=0;i<pixels.length;i+=4){
  if(!pixels[i+3])continue;
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  const palette=g>r*1.18&&b>r*1.22?water:stone;
  const lum=(.26*r+.59*g+.15*b)/255*(palette.length-1),low=Math.floor(lum),high=Math.min(palette.length-1,low+1);
  for(let channel=0;channel<3;channel++)pixels[i+channel]=palette[low][channel]+(palette[high][channel]-palette[low][channel])*(lum-low);
 }
 ctx.putImageData(image,0,0);
}
