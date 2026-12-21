import {drawMeadowPatch} from './meadow-art.mjs';
import {grass,obstacle} from './wildbound-chess-terrain.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {vegetationWind} from './vegetation-motion.mjs';

const WIDTH=536,HEIGHT=358,LEFT=-72,TOP=-44;
const cache=new Map();
let terrain, turfPixels, apron, rotating, layer;
const RISE=3;
const soil=[[71,60,40,255],[99,84,50,255]];
const sod=[[59,89,38,255],[102,129,51,255]];
const shadePixel=[35,56,24,102];
export const meadowField=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
// Fixed scenery belongs only to the surrounding meadow, never the legal field.
export const meadowProps=Object.freeze([
  [-1.7,1,'tree'],[-1.6,4.5,'rock'],[-1.5,7.8,'tree'],
  [1,-1.6,'rock'],[4,-1.7,'tree'],[7.8,-1.5,'tree'],
  [9.6,.5,'tree'],[9.6,3.8,'rock'],[9.5,7.5,'tree'],
  [.5,9.6,'tree'],[3.8,9.6,'rock'],[7.8,9.6,'rock'],
].map(([x,y,kind],i)=>Object.freeze({x,y,kind,variant:i%4})));

// Sample one small atlas for the playable checks. The inverse camera
// is linear along each scanline, including at intermediate rotation angles.
function meadowAtlas() {
  const sheet=document.createElement('canvas');
  sheet.width=24*20;sheet.height=24*14;
  const ctx=sheet.getContext('2d');
  for(let row=0;row<24;row++)for(let col=0;col<24;col++)
    ctx.drawImage(grass(col-8,row-8,4271),col*20,row*14);
  return new Uint32Array(ctx.getImageData(0,0,sheet.width,sheet.height).data.buffer);
}

// The crowd stands inside radius .89. A broader, irregular fringe extends
// beyond it. All noise is fixed to the turf so it stays still between frames.
function grassland(rx,ry){
  if(apron?.rx===rx&&apron.ry===ry)return apron.canvas;
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d');
  if(!turfPixels){
    drawMeadowPatch(ctx,0,0,WIDTH,HEIGHT,4271);
    turfPixels=ctx.getImageData(0,0,WIDTH,HEIGHT).data;
  }
  const image=ctx.createImageData(WIDTH,HEIGHT),pixels=image.data;
  const shade=[32,46,15];
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    const u=Math.abs(x-WIDTH/2)/(rx+17),v=Math.abs(y-HEIGHT/2)/(ry+16);
    if(u>=1||v>=1)continue;
    const r=Math.cbrt(u*u*u+v*v*v);
    const i=4*(y*WIDTH+x);
    let alpha=1;
    if(r>.76){
      const edge=(forestNoise(x/18,y/11,43)-.5)*.105+(forestNoise(x/4,y/4,86)-.5)*.055;
      const solid=.84/Math.max(.001,Math.hypot(u,v))*r;
      const t=Math.max(0,Math.min(1,(.998-r)/(.998-solid)));
      const density=Math.min(1,Math.max(0,t+edge*41*t*(1-t)));
      alpha=density*(forestHash(x,y+122)<density?1:.07);
    }
    for(let channel=0;channel<3;channel++)pixels[i+channel]=.71*turfPixels[i+channel]+shade[channel];
    pixels[i+3]=255*alpha;
  }
  ctx.putImageData(image,0,0);
  // Break the silhouette with small clumps of blades and wildflowers.
  for(let y=7;y<HEIGHT-7;y+=6)for(let x=6;x<WIDTH-9;x+=7){
    const n=forestHash(x+33,y),px=x+Math.floor(forestHash(y+44,x)*7),py=y+Math.floor(forestHash(y,x)*6);
    const opacity=pixels[4*(py*WIDTH+px)+3]/255;
    if(!opacity||n<.64)continue;
    ctx.globalAlpha=Math.min(1,opacity*2);
    const flower=n>.969&&opacity===1;
    ctx.fillStyle='#406525';
    ctx.fillRect(px-1,py,4,1);
    ctx.fillRect(px,py-2,1,2);
    ctx.fillStyle=n>.93?'#afcb55':'#90b949';
    ctx.fillRect(px-1,py-2,1,2);
    ctx.fillRect(px+1,py-1,1,1);
    ctx.fillRect(px+2,py-2,1,1);
    if(flower){
      ctx.fillStyle=['#ffcf57','#fff4d1','#ff96ad'][Math.floor(forestHash(x,y+1)*3)];
      ctx.fillRect(px-1,py-4,3,1);
      ctx.fillRect(px,py-5,1,3);
      ctx.fillStyle='#dc8728';ctx.fillRect(px,py-4,1,1);
      ctx.fillStyle='#fff7bf';ctx.fillRect(px+3,py-3,2,1);
      ctx.fillRect(px-3,py-1,1,1);
    }
  }
  ctx.globalAlpha=1;
  apron={rx,ry,canvas};
  return canvas;
}

function paintField(ctx,view){
  if(!layer){
    const canvas=document.createElement('canvas');
    canvas.width=356;canvas.height=HEIGHT;
    const brush=canvas.getContext('2d'),image=brush.createImageData(356,HEIGHT);
    layer={canvas,brush,image,pixels:new Uint32Array(image.data.buffer),front:new Int16Array(356)};
  }
  const {canvas,brush,image,pixels,front}=layer;
  pixels.fill(0);
  front.fill(-1);
  for(let sy=0;sy<HEIGHT;sy++){
    const [a,b]=view.cell(18,sy+TOP),[ex,ey]=view.cell(374,sy+TOP);
    const dx=(ex-a)/356,dy=(ey-b)/356;
    for(let i=0;i<356;i++){
      const col=a+i*dx,row=b+i*dy;
      if(!meadowField(col,row))continue;
      pixels[sy*356+i]=terrain[Math.floor((row+8)*14)*480+Math.floor((col+8)*20)];
      front[i]=sy;
    }
  }
  // Grow a shallow sod face down from the exact last pixel of each column.
  // The top stays registered to the camera, actors and input projection.
  for(let i=0;i<front.length;i++){
    if(front[i]<0)continue;
    const lit=Number(front[Math.min(i+2,355)]>front[i]);
    const lip=forestHash(i>>1,12)>.55?2:1;
    for(let j=1;j<=RISE+2;j++){
      const color=j<=lip?sod[lit]:j<=RISE?soil[lit]:shadePixel;
      image.data.set(color,4*((front[i]+j)*356+i));
    }
  }
  brush.putImageData(image,0,0);
  ctx.drawImage(canvas,18,TOP);
}

// Three grass palettes, with the same root pixels at every bend.
let blades;
function bladeSheet(){
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(WIDTH,HEIGHT);
  const pixels=new Uint32Array(image.data.buffer);
  const rgba=rgb=>new Uint32Array(Uint8Array.of(rgb>>16,rgb>>8,rgb,255).buffer)[0];
  const colors=[[0x8daa43,0xaccb59,0xd4e97a],[0x2f6036,0x508442,0x83ad55],[0x456626,0x79a337,0xb3cf57]];
  const stamps=[];
  for(let row=0;row<6;row++){
    const [base,leaf,tip]=colors[row%3].map(rgba);
    for(let bend=-3;bend<=3;bend++){
      const stamp=[];
      for(let x=-2;x<=2;x++)stamp.push(x,base);
      for(let x=-1;x<=1;x++)stamp.push(x-WIDTH,base);
      for(const side of [-1,1,0]){
        const height=row<3?(side===0?5:side<0?3:2):(side===1?3:2);
        for(let h=1;h<=height;h++){
          const offset=Math.round(side*(1+h*.45)+bend*(h/5)**1.6);
          stamp.push(offset-h*WIDTH,h===height?tip:leaf);
        }
      }
      stamps.push(stamp);
    }
  }
  return {canvas,ctx,image,pixels,stamps};
}

function grassRoots(view,rx,ry,props){
  const roots=[];
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const id=row*8+col;
    const count=2+Math.floor(forestHash(id,90)*3);
    for(let j=0;j<count;j++){
      const a=col+.12+.76*forestHash(id,j+63),b=row+.12+.76*forestHash(j+77,id);
      const [x,y]=view.point(a,b);
      const tone=((row+col)&1)+(forestHash(j+43,id)>.52?3:0);
      roots.push({x:Math.round(x),y:Math.round(y),tone});
    }
  }
  for(let i=0;i<320;i++){
    const x=Math.round(196+(2*forestHash(i,32)-1)*rx);
    const y=Math.round(135+(2*forestHash(i,87)-1)*ry);
    if(Math.hypot((x-196)/rx,(y-135)/ry)>.94)continue;
    const [a,b]=view.cell(x,y);
    if(a>-.5&&a<8.5&&b>-.5&&b<8.5)continue;
    if(props.some(({rect:r})=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))continue;
    roots.push({x,y,tone:i%3?2:5});
  }
  return roots;
}

function drawGrass(c,roots,now){
  blades??=bladeSheet();
  // Stamp every clump into one reusable native buffer per grass beat.
  const tick=now==null?null:Math.floor(now/100);
  if(blades.roots!==roots||blades.tick!==tick){
    const {ctx,image,pixels,stamps}=blades;
    pixels.fill(0);
    const t=tick/10;
    for(const {x,y,tone} of roots){
      const bend=tick==null?0:Math.round(vegetationWind(x*3,y*4,t)*2.6+.55*Math.sin(t*2.1-x*.042-y*.036));
      const stamp=stamps[tone*7+bend+3],root=(y-TOP)*WIDTH+x-LEFT;
      for(let j=0;j<stamp.length;j+=2)pixels[root+stamp[j]]=stamp[j+1];
    }
    ctx.putImageData(image,0,0);
    blades.roots=roots;
    blades.tick=tick;
  }
  c.drawImage(blades.canvas,LEFT,TOP);
}

// Cull a whole prop if its upright silhouette would cover a playable square.
// SAT uses the projected field, so this remains true at intermediate rotations.
function overlapsField(rect,field){
  const box=[[rect.left,rect.top],[rect.right,rect.top],[rect.right,rect.bottom],[rect.left,rect.bottom]];
  const axes=[[1,0],[0,1],...field.map((p,i)=>{const q=field[(i+1)%4];return [p[1]-q[1],q[0]-p[0]];})];
  return axes.every(([x,y])=>{
    const a=box.map(p=>p[0]*x+p[1]*y),b=field.map(p=>p[0]*x+p[1]*y);
    return Math.max(...a)>=Math.min(...b)&&Math.max(...b)>=Math.min(...a);
  });
}
export function visibleMeadowProps(view,rx=246,ry=116){
  const field=[[-.2,-.2],[8.2,-.2],[8.2,8.2],[-.2,8.2]].map(p=>view.point(...p));
  return meadowProps.flatMap(prop=>{
    const [x,y]=view.point(prop.x,prop.y);
    const size=prop.kind==='tree'?.52:.60,w=(prop.kind==='tree'?76:40)*size,h=(prop.kind==='tree'?82:42)*size;
    const rect={left:x-w/2,right:x+w/2,top:y-h+3,bottom:y+3};
    if(Math.hypot((x-196)/rx,(y-135)/ry)>.93||rect.top<135-ry-10||overlapsField(rect,field))return [];
    return [{...prop,x,y,w,h,rect}];
  }).sort((a,b)=>a.y-b.y);
}

export function drawMeadowBoard(c,view,availableWidth,portrait,turning=false,now=null){
  // Leave room for the transparent fringe without changing tile size.
  const rx=Math.max(171,Math.min(246,Math.floor(availableWidth/2)-20));
  const ry=portrait?152:116;
  const key=[rx,ry,...view.point(0,0),...view.point(8,0)].map(n=>n.toFixed(3)).join(':');
  let frame=turning?null:cache.get(key);
  if(!frame){
    const canvas=turning?(rotating??=document.createElement('canvas')):document.createElement('canvas');
    if(canvas.width!==WIDTH){canvas.width=WIDTH;canvas.height=HEIGHT;}
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    terrain??=meadowAtlas();
    const turf=grassland(rx,ry);
    ctx.resetTransform();ctx.clearRect(0,0,WIDTH,HEIGHT);
    ctx.translate(-LEFT,-TOP);
    ctx.drawImage(turf,LEFT,TOP);

    const props=visibleMeadowProps(view,rx,ry);
    for(const prop of props){
      const sprite=obstacle(prop.kind,prop.variant);
      ctx.fillStyle='#1b332957';ctx.beginPath();ctx.ellipse(prop.x+5,prop.y+1,prop.w*.4,3,0,0,Math.PI*2);ctx.fill();
      ctx.drawImage(sprite,Math.round(prop.x-prop.w/2),Math.round(prop.y-prop.h+3),Math.round(prop.w),Math.round(prop.h));
    }
    paintField(ctx,view);
    frame={canvas,roots:grassRoots(view,rx,ry,props)};
    if(!turning){
      if(cache.size>=12)cache.delete(cache.keys().next().value);
      cache.set(key,frame);
    }
  }
  c.drawImage(frame.canvas,LEFT,TOP);
  drawGrass(c,frame.roots,now);
  return {rx,ry};
}
