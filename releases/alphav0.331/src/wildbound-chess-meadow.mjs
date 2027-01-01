import {grass,obstacle} from './wildbound-chess-terrain.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {vegetationWind} from './vegetation-motion.mjs';
import {bladeColors} from './meadow-art.mjs';

const WIDTH=536,HEIGHT=358,LEFT=-72,TOP=-44;
const cache=new Map();
let terrain, apron, rotating, layer;
const RISE=3;
const soil=[[71,60,40,255],[99,84,50,255]];
const sod=[[59,89,38,255],[102,129,51,255]];
export const meadowField=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
// Fixed scenery belongs only to the surrounding meadow, never the legal field.
export const meadowProps=Object.freeze([
  [-1.7,1,'tree'],[-1.6,4.5,'rock'],[-1.5,7.8,'tree'],
  [1,-1.6,'rock'],[4,-1.7,'tree'],[7.8,-1.5,'tree'],
  [9.6,.5,'tree'],[9.6,3.8,'rock'],[9.5,7.5,'tree'],
  [.5,9.6,'tree'],[3.8,9.6,'rock'],[7.8,9.6,'rock'],
].map(([x,y,kind],i)=>Object.freeze({x,y,kind,variant:i%4})));

// Use one patch of the Endless checker meadow for the field and its apron.
// The dimmer continuation shares the same tile boundaries, seed and grain.
const STRIDE=32*20;
function meadowAtlas() {
  const sheet=document.createElement('canvas');
  sheet.width=STRIDE;sheet.height=32*14;
  const ctx=sheet.getContext('2d');
  for(let row=0;row<32;row++)for(let col=0;col<32;col++)
    ctx.drawImage(grass(col-12,row-12,4271,true),col*20,row*14);
  const field=new Uint32Array(ctx.getImageData(0,0,sheet.width,sheet.height).data.buffer);
  ctx.fillStyle='#314322aa';
  ctx.fillRect(0,0,sheet.width,sheet.height);
  const outside=new Uint32Array(ctx.getImageData(0,0,sheet.width,sheet.height).data.buffer);
  // Anchor the irregular grass edge to the same texture coordinates. Only
  // its outermost screen fade stays still as the camera turns.
  const grain=new Uint8ClampedArray(field.length);
  // Share low-frequency noise across a clump, keeping the individual
  // single-pixel tips independent. This atlas is built on first display.
  for(let y=0;y<sheet.height;y+=2)for(let x=0;x<STRIDE;x+=2){
    const noise=(forestNoise(x/14,y/12,43)-.5)*.75+(forestNoise(x/3,y/3,86)-.5)*.35;
    for(let j=y;j<y+2;j++)for(let i=x;i<x+2;i++)
      grain[j*STRIDE+i]=255*(forestHash(i,j+122)+noise);
  }
  return {field,outside,grain};
}

// Cache just the soft edge of the opening. The terrain inside it rotates.
function fringe(rx,ry){
  if(apron?.rx===rx&&apron.ry===ry)return apron.opacity;
  const opacity=new Uint8ClampedArray(WIDTH*HEIGHT);
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    const u=Math.abs(x-WIDTH/2)/(rx+17),v=Math.abs(y-HEIGHT/2)/(ry+16);
    if(u>=1||v>=1)continue;
    const r=Math.cbrt(u*u*u+v*v*v);
    if(r>=1)continue;
    let alpha=255;
    if(r>.76){
      const solid=.84/Math.max(.001,Math.hypot(u,v))*r;
      const t=Math.max(0,Math.min(1,(.998-r)/(.998-solid)));
      alpha=255*t;
    }
    opacity[y*WIDTH+x]=alpha;
  }
  apron={rx,ry,opacity};
  return opacity;
}

function paintField(ctx,view,rx,ry,clip){
  if(!layer){
    const image=ctx.createImageData(WIDTH,HEIGHT);
    layer={image,pixels:new Uint32Array(image.data.buffer),front:new Int16Array(WIDTH)};
  }
  const {image,pixels,front}=layer;
  const {field,outside,grain}=terrain??=meadowAtlas();
  const opacity=fringe(rx,ry);
  front.fill(-1);
  // Inverse projection is linear along each scanline, even mid-turn.
  for(let sy=0;sy<HEIGHT;sy++){
    const y=sy+TOP;
    const [a,b]=view.cell(LEFT,y),[ex,ey]=view.cell(LEFT+WIDTH,y);
    const dx=(ex-a)/WIDTH,dy=(ey-b)/WIDTH;
    const edge=clip?Math.min(1,(y-clip.top)/16,(clip.bottom-y)/16):1;
    for(let sx=0,i=sy*WIDTH;sx<WIDTH;sx++,i++){
      const col=a+sx*dx,row=b+sx*dy;
      const index=Math.floor((row+12)*14)*STRIDE+Math.floor((col+12)*20);
      if(meadowField(col,row)){
        pixels[i]=field[index];
        front[sx]=sy;
      }else{
        pixels[i]=outside[index];
        const x=sx+LEFT;
        const fade=clip?opacity[i]*Math.min(edge,(x-clip.left)/14,(clip.right-x)/14):opacity[i];
        image.data[i*4+3]=fade>=grain[index]?fade:fade*.07;
      }
    }
  }
  // The lip separates the playable checks from the quieter surrounding field.
  for(let i=0;i<front.length;i++){
    if(front[i]<0)continue;
    const lit=Number(front[Math.min(i+2,WIDTH-1)]>front[i]);
    const [a,b]=view.cell(i+LEFT,front[i]+TOP);
    const lip=forestHash(Math.round(a*8),Math.round(b*8))>.55?2:1;
    for(let j=1;j<=RISE+2;j++){
      const base=4*((front[i]+j)*WIDTH+i);
      if(j<=RISE)image.data.set(j<=lip?sod[lit]:soil[lit],base);
      else for(let ch=0;ch<3;ch++)image.data[base+ch]*=.7;
    }
  }
  ctx.putImageData(image,0,0);
}

// Three grass palettes, with the same root pixels at every bend.
let blades;
function bladeSheet(){
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(WIDTH,HEIGHT);
  const pixels=new Uint32Array(image.data.buffer);
  const rgba=rgb=>new Uint32Array(Uint8Array.of(rgb>>16,rgb>>8,rgb,255).buffer)[0];
  const colors=[1.22,.94,1.08].map(light=>bladeColors.map(rgb=>rgb.reduce((value,ch)=>value*256+Math.min(255,Math.round(ch*light*255)),0)));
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
  return {canvas,ctx,image,pixels,stamps,petal:rgba(0xfff7c7),pollen:rgba(0xdc8728)};
}

export function grassRoots(view,rx,ry,props=[],clip=null){
  const roots=[];
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const id=row*8+col;
    const count=2+Math.floor(forestHash(id,90)*3);
    for(let j=0;j<count;j++){
      const a=col+.12+.76*forestHash(id,j+63),b=row+.12+.76*forestHash(j+77,id);
      const [x,y]=view.point(a,b);
      const tone=((row+col)&1)+(forestHash(j+43,id)>.52?3:0);
      roots.push({x:Math.round(x),y:Math.round(y),tone,a,b});
    }
  }
  for(let i=0;i<640;i++){
    const a=4+(2*forestHash(i,32)-1)*10,b=4+(2*forestHash(i,87)-1)*10;
    if(a>-.5&&a<8.5&&b>-.5&&b<8.5)continue;
    const [x,y]=view.point(a,b).map(Math.round);
    if(Math.hypot((x-196)/rx,(y-135)/ry)>.94)continue;
    if(clip&&(x<clip.left+9||x>clip.right-9||y<clip.top+12||y>clip.bottom-8))continue;
    if(props.some(({rect:r})=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))continue;
    roots.push({x,y,tone:i%3?2:5,flower:i%9===0,a,b});
  }
  return roots;
}

// Grass follows board-world roots but lives on the upright screen grid.
// One cached full native buffer draws the field, as before. Only clumps
// whose root is in front of a just-painted actor's contact point and whose
// short blade footprint could overlap the actor are redrawn. A nearer actor
// will subsequently cover any clump behind them, preserving correct depth
// with a handful of extra sprites rather than a full set of scanline layers.
export function meadowGrassBend(root,tick){
 if(tick==null)return 0;
 const t=tick/10,x=(root.a??root.x)*20,y=(root.b??root.y)*14;
 return Math.max(-3,Math.min(3,Math.round(vegetationWind(x*3,y*4,t)*2.6+.55*Math.sin(t*2.1-x*.042-y*.036))));
}
function drawGrassBase(c,roots,now){
 blades??=bladeSheet();
 const tick=now==null?null:Math.floor(now/100);
 if(blades.roots!==roots||blades.tick!==tick){
  const {ctx,image,pixels,stamps,petal,pollen}=blades;pixels.fill(0);blades.bends=new Map();
  for(const root of roots){
   const {x,y,tone,flower}=root,bend=meadowGrassBend(root,tick);
   blades.bends.set(root,bend);const stamp=stamps[tone*7+bend+3],offset=(y-TOP)*WIDTH+x-LEFT;
   for(let j=0;j<stamp.length;j+=2)pixels[offset+stamp[j]]=stamp[j+1];
   if(flower){const bud=offset-4*WIDTH+bend;pixels[bud-1]=pixels[bud+1]=pixels[bud-WIDTH]=petal;pixels[bud]=pollen;}
  }
  ctx.putImageData(image,0,0);blades.roots=roots;blades.tick=tick;
 }
 c.drawImage(blades.canvas,LEFT,TOP);return tick;
}
const clumpCache=new Map();
function grassClump(root,tick){
 const bend=blades.bends?.get(root)??meadowGrassBend(root,tick),key=[root.tone,bend,!!root.flower].join(':');
 if(clumpCache.has(key))return clumpCache.get(key);
 const canvas=document.createElement('canvas');canvas.width=15;canvas.height=7;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(15,7),pixels=new Uint32Array(image.data.buffer);
 const set=(dx,dy,col)=>{const x=7+dx,y=6+dy;if(x>=0&&x<15&&y>=0&&y<7)pixels[y*15+x]=col;};
 const st=blades.stamps[root.tone*7+bend+3];
 for(let i=0;i<st.length;i+=2){const dy=Math.floor((st[i]+WIDTH/2)/WIDTH),dx=st[i]-dy*WIDTH;set(dx,dy,st[i+1]);}
 if(root.flower){set(bend-1,-4,blades.petal);set(bend+1,-4,blades.petal);set(bend,-5,blades.petal);set(bend,-4,blades.pollen);}
 ctx.putImageData(image,0,0);clumpCache.set(key,canvas);return canvas;
}
let rootIndex;
function indexedGrass(roots){
 if(rootIndex?.roots===roots)return rootIndex.bins;
 const bins=new Map();
 for(const root of roots){const row=Math.floor(root.y/8);if(!bins.has(row))bins.set(row,[]);bins.get(row).push(root);}
 rootIndex={roots,bins};return bins;
}
export function meadowGrassDepth(c,roots,now){
 const tick=drawGrassBase(c,roots,now),bins=indexedGrass(roots);
 return Object.freeze({after(actor){
  if(!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.y))return;
  const role=String(actor.piece||'p').toLowerCase(),large='nrqk'.includes(role);
  const reach=(large?10:7)*(actor.boardScale??1)+4,ahead=6;
  for(let row=Math.floor(actor.y/8);row<=Math.floor((actor.y+ahead)/8);row++)for(const root of bins.get(row)||[]){
   if(root.y<=actor.y||root.y>actor.y+ahead||Math.abs(root.x-actor.x)>reach)continue;
   c.drawImage(grassClump(root,tick),root.x-7,root.y-6);
  }
 }});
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

export function meadowPropContact(prop){
 const tree=prop.kind==='tree',sw=tree?76:40,sh=tree?82:42;
 const w=Math.round(prop.w),h=Math.round(prop.h),left=Math.round(prop.x-prop.w/2),top=Math.round(prop.y-prop.h+3);
 // Rock bottom spans x=10..29 at source y=37..39; pine base is
 // x=30..46, y=75..78. The actual scaled ground-contact point is
 // independent of Camera angle; no detached rightward ellipse.
 const u=tree?38:19.5,v=tree?77:38;
 return {x:left+u*w/sw,y:top+v*h/sh,rx:(tree?8:10)*w/sw,ry:(tree?3:2.4)*h/sh};
}
export function drawMeadowBoard(c,view,availableWidth,portrait,turning=false,now=null,clip=null,{deferGrass=false}={}){
  // Leave room for the transparent fringe without changing tile size.
  const rx=Math.max(171,Math.min(246,Math.floor(availableWidth/2)-20));
  const ry=portrait?152:116;
  const key=[rx,ry,clip?Math.floor(clip.right):0,clip?Math.floor(clip.bottom):0,...view.point(0,0),...view.point(8,0)].map(n=>n.toFixed(3)).join(':');
  let frame=turning?null:cache.get(key);
  if(!frame){
    const canvas=turning?(rotating??=document.createElement('canvas')):document.createElement('canvas');
    if(canvas.width!==WIDTH){canvas.width=WIDTH;canvas.height=HEIGHT;}
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    paintField(ctx,view,rx,ry,clip);
    ctx.setTransform(1,0,0,1,-LEFT,-TOP);
    const props=visibleMeadowProps(view,rx,ry).filter(({rect:r})=>!clip||
      r.left>=clip.left&&r.right<=clip.right&&r.top>=clip.top&&r.bottom<=clip.bottom);
    for(const prop of props){
      const sprite=obstacle(prop.kind,prop.variant);
      const contact=meadowPropContact(prop);
      ctx.fillStyle='#1b332957';ctx.beginPath();ctx.ellipse(contact.x,contact.y,contact.rx+1.5,contact.ry+1,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#1d302777';ctx.beginPath();ctx.ellipse(contact.x,contact.y,contact.rx,contact.ry,0,0,Math.PI*2);ctx.fill();
      ctx.drawImage(sprite,Math.round(prop.x-prop.w/2),Math.round(prop.y-prop.h+3),Math.round(prop.w),Math.round(prop.h));
    }
    frame={canvas,roots:grassRoots(view,rx,ry,props,clip)};
    if(!turning){
      if(cache.size>=12)cache.delete(cache.keys().next().value);
      cache.set(key,frame);
    }
  }
  c.drawImage(frame.canvas,LEFT,TOP);
  const grass=meadowGrassDepth(c,frame.roots,now);
  return deferGrass?{rx,ry,grass}:{rx,ry};
}
