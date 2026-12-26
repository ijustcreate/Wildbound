import {anacondaBody,ANACONDA_SEGMENTS} from './anaconda-body.mjs';
export const ANACONDA_ART_CACHE_LIMIT=128;
const cache=new Map(),SIZE=64;
const palette={ink:'#202c25',deep:'#33442c',olive:'#637746',light:'#9ba25c',crest:'#c5b978',belly:'#b5a16f',spot:'#354334',spotLight:'#54623b',eye:'#f0c86d',mouth:'#573b37',tongue:'#a75d62',fang:'#efe2b7'};
export const anacondaArtCacheSize=()=>cache.size;
const mix=(v,w,t)=>v+(w-v)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function headWidth(along){
 if(along<-19||along>21)return 0;
 if(along<-9)return mix(9,14,(along+19)/10);
 if(along<2)return mix(14,12,(along+9)/11);
 if(along<15)return mix(12,7.5,(along-2)/13);
 return 7.5*Math.sqrt(Math.max(0,1-((along-15)/6)**2));
}
function bitmap(radius,direction,head,mouth,red=false,pattern=0){
  // Keep the bounded 128-entry cache hot: alternating body motifs are only
  // needed on the full-width trunk; the narrow taper uses one simpler motif.
  if(head||radius!==12)pattern=0;
  const key=[radius,direction,head,mouth,!!(head&&red),pattern].join(':');
  if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
  const ctx=canvas.getContext('2d'),angle=direction*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
  // Native one-pixel rows: body sections overlap on the longitudinal axis,
  // but the skin outline is only on the sides, avoiding a string of beads.
  for(let y=-28;y<=28;y++)for(let x=-28;x<=28;x++){
    const along=x*c+y*s,across=-x*s+y*c,side=Math.abs(across);
    let color;
    if(head&&(direction===0||direction===4)){
      // True left/right profile: a single raised near eye, a flatter snout,
      // and a separately articulated lower jaw. Screen-y is never reflected.
      const u=along,v=y,top=u<-11?-5:u<-3?-10:u<7?-11:u<15?-7:-5;
      const jawTop=mouth?4+Math.max(0,u-3)*.47:3;
      const upper=u>=-15&&u<=20&&v>=top&&v<=3&&!(u>17&&v<top+1);
      const lower=u>=-8&&u<=20&&v>=jawTop&&v<=jawTop+4&&!(u>18&&v>jawTop+2);
      const cavity=mouth&&u>=1&&u<=19&&v>3&&v<jawTop+1;
      if(!upper&&!lower&&!cavity)continue;
      if(cavity)color=palette.mouth;
      else if(lower)color=v>=jawTop+3?palette.ink:palette.belly;
      else color=v<=top+1||v>=2||u<-13||u>18?palette.ink:v<top+3?palette.light:palette.olive;
      if(upper&&u>=-5&&u<=14&&v>=-4&&v<=-2)color=palette.deep;
      const eye=((u-2)/2.7)**2+((v+5.5)/2.4)**2;
      if(eye<1.7)color=palette.ink;
      if(eye<1)color=red?'#ff6f60':palette.eye;
      if(Math.abs(u-2)<.7&&Math.abs(v+5.5)<1.5)color=palette.ink;
      if(upper&&u>=15&&u<=17&&v===-3)color=palette.ink;
      if(mouth&&u>=13&&u<=14&&v>=3&&v<=6)color=palette.fang;
      if(mouth&&u>=17&&u<=20&&v>=8&&v<=9)color=palette.tongue;
    }else if(head){
      const w=headWidth(along),jaw=mouth&&along>5&&along<25&&side<Math.max(1,8.7-(along-8)*.28);
      if(side>w||w<=0){if(!jaw)continue;color=side>Math.max(1,7.0-(along-8)*.28)?palette.ink:palette.mouth;}
      else{
        const edge=w-side;
        color=edge<1.4?palette.ink:side>w*.74&&y>1?palette.belly:side>w*.62?palette.deep:palette.olive;
        if(edge>=2&&side<w*.55)color=y<-2?palette.light:palette.olive;
        if(along<-7&&side<4)color=palette.spotLight;
        // The dark facial stripe meets the raised amber eye just behind the
        // tapered snout. Both sides share the same biological landmarks.
        if(along>=-3&&along<=11&&side>=w*.48&&side<=w*.71)color=palette.ink;
        const eye=((along-5.5)/2.2)**2+((side-8.0)/1.9)**2;
        if(eye<1.9&&w-side>1)color=palette.ink;
        if(eye<1)color=red?'#ff6f60':palette.eye;
        if(Math.abs(along-5.7)<.65&&Math.abs(side-8.0)<1.45)color=palette.ink;
        if(along>14.5&&along<17.2&&side>2.7&&side<4.7)color=palette.ink;
        if(along>=9&&along<20&&side>w*.63&&side<w*.74)color=palette.ink;
        if(mouth&&along>9&&along<22&&side<Math.max(1,6.2-(along-9)*.18))color=palette.mouth;
        if(mouth&&along>11&&along<16&&side>3.5&&side<5.3)color=palette.fang;
        if(mouth&&along>19&&along<24&&side<1.6)color=palette.tongue;
      }
    }else{
      const halfLength=radius<5?6.3:9.4,corner=Math.max(0,Math.abs(along)-6);
      const w=Math.max(.8,radius*(1-.045*corner));
      if(Math.abs(along)>halfLength||side>w)continue;
      color=side>w-.95?palette.ink:side>w*.78?palette.deep:palette.olive;
      if(side>w*.66&&side<w-1.15&&y>1.1)color=palette.belly;
      if(side<w*.38&&y<0)color=palette.light;
      const phase=(pattern%4)*1.65,centerA=[-2,1,3,-1][pattern%4],centerB=[2,-3,0,3][pattern%4];
      const blotchA=((along-centerA)/(4.4+(pattern%2)*.8))**2+((across-radius*.43)/Math.max(.8,radius*.29))**2;
      const blotchB=((along-centerB)/(4.1+((pattern+1)%3)*.55))**2+((across+radius*.40)/Math.max(.8,radius*.31))**2;
      if(radius>4&&Math.abs(along)<5.4&&side<w*.86&&(blotchA<1||blotchB<1))color=(blotchA<.67||blotchB<.67)?palette.spot:palette.spotLight;
      else if(radius>6&&side<w*.45&&Math.abs(along+phase-3)<.6&&y<-2)color=palette.crest;
    }
    ctx.fillStyle=color;ctx.fillRect(x+SIZE/2,y+SIZE/2,1,1);
  }
  if(cache.size>=ANACONDA_ART_CACHE_LIMIT)cache.delete(cache.keys().next().value);
  cache.set(key,canvas);return canvas;
}

// Presentation-only elastic response, anchored to the actual swept body.
// Hit recoil transfers from the struck section; death motion damps to exact
// rest, and never changes collision, projectile hits or persisted trail.
export function anacondaVisualPose(e,index){
 const body=anacondaBody(e),points=body.segments,p=points[index];if(!p)return null;
 const prev=points[Math.max(0,index-1)],next=points[Math.min(points.length-1,index+1)];
 const angle=index===0?Math.atan2(e.faceY??0,e.faceX??1):Math.atan2(prev.y-next.y,prev.x-next.x);
 const alongX=Math.cos(angle),alongY=Math.sin(angle),normalX=-alongY,normalY=alongX;
 const fade=e.hp<=0?Math.max(0,1-(e.deathTimer||0)/1.15):0;
 let sideways=0,back=0,lift=0;
 if(e.hp<=0&&fade>0){
  const t=e.deathTimer||0,amp=fade*fade*5.8*(.64+.36*index/(points.length-1));
  sideways=Math.sin(t*19-index*.43)*amp;back=index===0?Math.sin(t*14)*fade*fade*2:0;
  lift=Math.max(0,Math.sin(t*19-index*.43))*amp*.28;
 }else if(e.hp>0){
  const move=e.moving&&!(e.frozen>0)?Math.sin(body.distance*.071-index*.63)*Math.sin(Math.min(1,index/6)*Math.PI*.5)*1.8:0;
  sideways+=move;
  const flash=clamp((e.flash||0)/.2,0,1),hit=Number.isFinite(e.anacondaHitSection)?e.anacondaHitSection:0;
  if(flash){
   const near=Math.max(0,1-Math.abs(index-hit)/6);
   sideways+=near*Math.sin(flash*Math.PI*.6)*(e.anacondaHitSide||1)*4.6;
   back=index===0?flash*(hit<4?5.5:2):0;lift=near*flash*1.5;
  }
 }
 return {...p,x:p.x+normalX*sideways-alongX*back,y:p.y+normalY*sideways-alongY*back,lift,angle};
}
function alpha(e){return e.hp<=0?clamp((3.5-(e.deathTimer||0))/1.1,0,1):1;}
export function drawAnacondaShadow(ctx,e,index){
  const p=anacondaVisualPose(e,index);if(!p)return;
  ctx.save();ctx.globalAlpha*=alpha(e)*.18;ctx.fillStyle='#152d24';
  const rx=Math.ceil(p.radius),ry=Math.max(2,Math.ceil(p.radius*.42));
  for(let y=-ry;y<=ry;y+=2){const width=Math.ceil(rx*Math.sqrt(Math.max(0,1-y*y/(ry*ry))));if(width)ctx.fillRect(Math.round(p.x-width),Math.round(p.y+y+2),width*2,2);}
  ctx.restore();
}

export function drawAnacondaSegment(ctx,e,index,time=0){
  const p=anacondaVisualPose(e,index);if(!p)return;
  const next=anacondaVisualPose(e,Math.min(index+1,ANACONDA_SEGMENTS-1)),previous=anacondaVisualPose(e,Math.max(0,index-1));
  const angle=index===0?p.angle:Math.atan2(previous.y-next.y,previous.x-next.x);
  const direction=(Math.round(angle/(Math.PI/4))+8)%8,head=index===0,mouth=head&&e.hp>0&&['windup','bite'].includes(e.state);
  const headRise=e.state==='windup'?9:e.state==='bite'?5:2;
  const rise=p.lift+(e.hp>0&&index<4?headRise*Math.max(0,1-index/4):0);
  ctx.save();ctx.globalAlpha*=alpha(e);ctx.imageSmoothingEnabled=false;
  if(head&&e.hp>0&&e.state==='windup'){
    // Locked floor-space bite lane, 36 small square marks, no particle actors.
    // Draw here as well as the studio route; renderer skips its generic lane.
    const dx=e.dx??e.faceX??1,dy=e.dy??e.faceY??0;ctx.fillStyle='#ef835b';
    for(let d=16;d<=144;d+=8)for(const side of [-1,1])ctx.fillRect(Math.round(p.x+dx*d-dy*24*side)-2,Math.round(p.y+dy*d+dx*24*side)-2,4,4);
    ctx.fillRect(Math.round(p.x+dx*144)-3,Math.round(p.y+dy*144)-3,6,6);
  }
  ctx.drawImage(bitmap(Math.max(2,Math.round(p.radius/2)*2),direction,head,mouth,e.nightWildEyes,index%4),Math.round(p.x-SIZE/2),Math.round(p.y-SIZE/2-rise));
  if(head&&e.hp>0&&e.state==='windup'){
    ctx.fillStyle='#ffcf77';ctx.fillRect(Math.round(p.x-2),Math.round(p.y-32),4,7);ctx.fillRect(Math.round(p.x-2),Math.round(p.y-23),4,3);
  }
  if(e.frozen>0){ctx.fillStyle='#b3e6df';ctx.fillRect(Math.round(p.x-3),Math.round(p.y-3-rise),4,2);}
  if(e.hp>0&&e.flash>0&&Math.abs(index-(e.anacondaHitSection??0))<=2){ctx.fillStyle='#f7e6ae';ctx.fillRect(Math.round(p.x-2),Math.round(p.y-4-rise),4,1);}
  // A charmed snake's collar is fixed to the head, never to each body section.
  if(head&&e.faction==='ally'){ctx.fillStyle='#db9cc4';ctx.fillRect(Math.round(p.x-7),Math.round(p.y+9-rise),14,3);}
  ctx.restore();
}

// Animator fallback / studio view. World renderer should instead queue the
// sections below, so tree roots and airborne heroes can sort between coils.
export function drawAnaconda(ctx,e,time=0){
  for(let i=ANACONDA_SEGMENTS-1;i>=0;i--)drawAnacondaSegment(ctx,e,i,time);
}
export function* anacondaRenderParts(e){
  const points=anacondaBody(e).segments;
  for(let i=points.length-1;i>=0;i--){const p=points[i];yield {isAnacondaSegment:true,anacondaActor:e,anacondaIndex:i,x:p.x,y:p.y,drawDepth:i===0?Math.max(p.y,...points.slice(1,3).map(part=>part.y))+.1:p.y};}
}
