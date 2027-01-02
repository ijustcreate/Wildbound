import {anacondaBody,ANACONDA_SEGMENTS} from './anaconda-body.mjs';
export const ANACONDA_ART_CACHE_LIMIT=128;
const cache=new Map(),SIZE=64;
const palette={ink:'#202c25',deep:'#33442c',olive:'#637746',light:'#9ba25c',crest:'#c5b978',belly:'#b5a16f',spot:'#354334',spotLight:'#54623b',eye:'#f0c86d',mouth:'#573b37',tongue:'#a75d62',fang:'#efe2b7'};
export const anacondaArtCacheSize=()=>cache.size;
const mix=(v,w,t)=>v+(w-v)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function headWidth(u){
 if(u<-16||u>20)return 0;
 if(u<-9)return mix(5.9,9.5,(u+16)/7);
 if(u<0)return mix(9.5,11,(u+9)/9);
 if(u<7)return mix(11,9,(u)/7);
 if(u<16)return mix(9,6.5,(u-7)/9);
 return 6.5*Math.sqrt(Math.max(0,1-((u-16)/4)**2));
}
function curve(u,points){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(u<=b[0])return mix(a[1],b[1],clamp((u-a[0])/(b[0]-a[0]),0,1));}return points.at(-1)[1];}
const PROFILE_TOP=[[-16,-3],[-10,-5],[-5,-8],[2,-10],[7,-8],[13,-5.5],[17,-4.8],[20,-2.5]];
const PROFILE_BOTTOM=[[-16,3],[-10,4],[-5,3.5],[3,2],[12,2.1],[18,2.5],[20,1]];
function profilePixel(u,v,mouth,red){
 if(u<-16||u>20)return null;
 const top=curve(u,PROFILE_TOP),bottom=curve(u,PROFILE_BOTTOM);
 const hinge=-5,open=mouth?Math.max(0,u-hinge)*.43:0;
 // Lower jaw flexes from the hinge, with curved taper at the snout.
 const jawTop=bottom-.8+open,jawBottom=jawTop+curve(u,[[-16,1],[-10,2],[-4,3.2],[7,4.3],[15,3],[19,1.5],[20,0]]);
 const upper=v>=top&&v<=bottom,lower=v>=jawTop&&v<=jawBottom,cavity=mouth&&u>=hinge&&u<=19&&v>bottom&&v<jawTop+1;
 if(!upper&&!lower&&!cavity)return null;
 if(cavity){
  if(u>=16&&v>=jawTop-1.5)return '#a75d62';
  if(u>=8&&u<=11&&v<bottom+4&&v>bottom+.4)return palette.fang;
  if(u>=15&&u<=16&&v<bottom+2&&v>bottom+.4)return palette.fang;
  return v>jawTop-2?'#754a4a':'#3d292b';
 }
 if(lower&&!upper)return v>=jawBottom-.85||u>19?palette.ink:v<jawTop+1.1?'#8d7954':palette.belly;
 let col=v<top+1.1||u>19?palette.ink:v<top+2.8?palette.light:v>bottom-1?palette.deep:palette.olive;
 if(u>-7&&u<10&&v<-1&&v>-3.7)col=palette.deep;
 if(u<-7&&v>-.5&&v<bottom-1)col=palette.spotLight;
 const eye=((u-4)/2.8)**2+((v+5.65)/2.5)**2;
 if(eye<1.6)col=palette.ink;if(eye<.9)col=red?'#ff6f60':palette.eye;
 if(Math.abs(u-4)<.7&&Math.abs(v+5.65)<1.5)col=palette.ink;
 if(u>=15&&u<=17&&v>-3.2&&v<-1.45)col=palette.deep;
 return col;
}
function bitmap(radius,direction,head,mouth,red=false,pattern=0){
  // Keep the bounded 128-entry cache hot: alternating body motifs are only
  // needed on the full-width trunk; the narrow taper uses one simpler motif.
  if(head||radius!==12)pattern=0;
  const key=[radius,direction,head,mouth,!!(head&&red),pattern].join(':');
  if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
  const ctx=canvas.getContext('2d'),angle=direction*Math.PI/8,c=Math.cos(angle),s=Math.sin(angle);
  // Native one-pixel rows: body sections overlap on the longitudinal axis,
  // but the skin outline is only on the sides, avoiding a string of beads.
  for(let y=-28;y<=28;y++)for(let x=-28;x<=28;x++){
    const along=x*c+y*s,across=-x*s+y*c,side=Math.abs(across);
    let color;
    if(head&&Math.abs(s)<.4){
      const profileU=x*Math.sign(c),profileV=y-profileU*s*Math.sign(c)*.45;
      color=profilePixel(profileU,profileV,mouth,red);if(!color)continue;
    }else if(head){
      const w=headWidth(along),edge=w-side;
      // Foreshortened open mouth: dark throat, warm interior, curved lower
      // mandibular rim, and distinct two fangs rather than a red nose.
      const gape=mouth&&along>=6&&along<=23;
      const jawWidth=gape?Math.max(0,6.6*Math.sqrt(Math.max(0,1-((along-13.4)/10)**2))):0;
      if(w<=0||side>w){
        if(!gape||side>jawWidth)continue;
        color=jawWidth-side<1.0?palette.ink:jawWidth-side<2.0?palette.belly:'#573b37';
      }else{
        color=edge<1.15?palette.ink:side>w*.81&&y>1?palette.belly:side>w*.65?palette.deep:palette.olive;
        if(edge>=1.8&&side<w*.55)color=y<-1?palette.light:palette.olive;
        if(((along+8)/4.1)**2+(side/3.3)**2<1)color=palette.spotLight;
        // Eye stripe hugs the cheek, preserving a smaller rounded snout.
        if(along>=-2&&along<10&&side>=w*.54&&side<=w*.71)color=palette.deep;
        const eye=((along-4.6)/2.1)**2+((side-7.2)/1.75)**2;
        if(eye<1.55&&w-side>.4)color=palette.ink;
        if(eye<.93)color=red?'#ff6f60':palette.eye;
        if(Math.abs(along-4.7)<.65&&Math.abs(side-7.2)<1.3)color=palette.ink;
        if(along>13.7&&along<16.5&&side>2.5&&side<4.3)color=palette.ink;
        if(gape&&along>8&&side<jawWidth*.70){
          color=along>18?'#8f554f':'#3f2c30';
          if(along>16&&side<1.8)color=palette.tongue;
          if(along>=10&&along<=14&&side>jawWidth*.48&&side<jawWidth*.75)color=palette.fang;
        }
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
 const desired=Math.atan2(e.faceY??0,e.faceX??1);
 const tangent=Math.atan2(p.y-next.y,p.x-next.x),delta=Math.atan2(Math.sin(desired-tangent),Math.cos(desired-tangent));
 // At the articulated neck, a 30° per-joint bound retains a minimum visual bend radius of ~20px.
 // A rapid reversal follows the actual history rather than tearing the head off its first segment.
 const angle=index===0?tangent+clamp(delta,-Math.PI/6,Math.PI/6):Math.atan2(prev.y-next.y,prev.x-next.x);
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
// Each native body piece is a continuous swept ribbon between shared
// neighboring cross sections. Their seams are calculated once per actual
// pose, so the outlines do not repeatedly cut across the snake's skin.
// World still sorts each body section among ground props and players.
const visualFrames=new WeakMap();
function raisedPose(e,index,p){const rise=e.state==='windup'?9:e.state==='bite'?5:2;return {...p,y:p.y-p.lift-(e.hp>0&&index<4?rise*Math.max(0,1-index/4):0)};}
function sectionNormal(a,b,fallback){const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy);return len>.01?{x:-dy/len,y:dx/len}:{x:-Math.sin(fallback),y:Math.cos(fallback)};}
function sectionFrame(e){
 const body=anacondaBody(e),key=[body.distance,e.x,e.y,e.faceX,e.faceY,e.state,e.hp,e.moving,e.frozen,e.flash,e.anacondaHitSection,e.anacondaHitSide,e.deathTimer].join(':');
 const prior=visualFrames.get(e);if(prior?.body===body&&prior.key===key)return prior;
 const poses=body.segments.map((_,i)=>raisedPose(e,i,anacondaVisualPose(e,i))),bounds=[];
 for(let i=0;i<poses.length-1;i++){const a=poses[i],b=poses[i+1],n=sectionNormal(a,b,a.angle),r=i===0?Math.min(7.8,b.radius):mix(a.radius,b.radius,.5);bounds.push({x:mix(a.x,b.x,.5),y:mix(a.y,b.y,.5),n,r});}
 const p=poses.at(-1),q=poses.at(-2),n=sectionNormal(q,p,p.angle);
 bounds.push({x:p.x-Math.cos(p.angle)*3,y:p.y-Math.sin(p.angle)*3,n,r:Math.max(.65,p.radius*.25)});
 const mids=poses.map((p,i)=>({x:p.x,y:p.y,n:sectionNormal(poses[Math.max(0,i-1)],poses[Math.min(poses.length-1,i+1)],p.angle),r:p.radius,angle:p.angle}));
 const result={body,key,poses,bounds,mids};visualFrames.set(e,result);return result;
}
function poly(ctx,vertices,col){
 // Native one-pixel scanlines, not smoothed vector edges: the same grid as
 // the head and neighboring grass. Sprites below cache this native raster.
 const pts=vertices.map(v=>({x:Math.round(v.x),y:Math.round(v.y)})),lo=Math.min(...pts.map(v=>v.y)),hi=Math.max(...pts.map(v=>v.y));
 ctx.fillStyle=col;
 for(let y=lo;y<hi;y++){
  const hits=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],v=y+.5;if((a.y<=v&&b.y>v)||(b.y<=v&&a.y>v))hits.push(a.x+(v-a.y)*(b.x-a.x)/(b.y-a.y));}
  hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const x=Math.floor(hits[i]),end=Math.ceil(hits[i+1]);if(end>x)ctx.fillRect(x,y,end-x,1);}
 }
}
const cross=(p,s)=>({x:p.x+p.n.x*p.r*s,y:p.y+p.n.y*p.r*s});
function band(ctx,a,p,b,lo,hi,col){
 poly(ctx,[cross(a,lo),cross(p,lo),cross(b,lo),cross(b,hi),cross(p,hi),cross(a,hi)],col);
}
function blotch(ctx,p,along,lateral,length,width,col){
 const n=p.n,t={x:n.y,y:-n.x},cx=p.x+t.x*along+n.x*lateral,cy=p.y+t.y*along+n.y*lateral;
 const shape=[[-.92,-.21],[-.55,-.83],[.12,-1],[.79,-.55],[1,.20],[.49,.89],[-.37,.92],[-1,.4]];
 poly(ctx,shape.map(([a,b])=>({x:cx+t.x*a*length+n.x*b*width,y:cy+t.y*a*length+n.y*b*width})),col);
}
const bodyRasters=new Map(),BODY_RASTER_LIMIT=192;
function drawBodyRibbon(ctx,e,index){
 const f=sectionFrame(e),world=f.mids[index],before=f.bounds[index-1],after=f.bounds[index];if(!world||!before||!after)return;
 const x=Math.round(world.x),y=Math.round(world.y),local=v=>({...v,x:v.x-x+SIZE/2,y:v.y-y+SIZE/2});
 const p=local(world),a0=local(before),b0=local(after);
 const vals=[index%5,index%2,index>1?1:0,...[a0,p,b0].flatMap(v=>[v.x,v.y,v.n.x*v.r,v.n.y*v.r,v.r])],key=vals.map(v=>Math.round(v*4)).join(':');
 let tile=bodyRasters.get(key);
 if(tile){bodyRasters.delete(key);bodyRasters.set(key,tile);}
 else{
  tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(SIZE,SIZE):document.createElement('canvas');tile.width=tile.height=SIZE;
  paintBodyRibbon(tile.getContext('2d'),index,p,a0,b0);
  if(bodyRasters.size>=BODY_RASTER_LIMIT)bodyRasters.delete(bodyRasters.keys().next().value);bodyRasters.set(key,tile);
 }
 ctx.drawImage(tile,x-SIZE/2,y-SIZE/2);
}
function paintBodyRibbon(ctx,index,p,a0,b0){
 const t={x:p.n.y,y:-p.n.x};
 // One fractional pixel of longitudinal overlap avoids cracks when layers
 // quantize to screen-pixel positions, without drawing transverse borders.
 const a={...a0,x:a0.x+t.x*.85,y:a0.y+t.y*.85},b={...b0,x:b0.x-t.x*.85,y:b0.y-t.y*.85};
 const aa={...a0,x:a0.x+t.x*2.25,y:a0.y+t.y*2.25},bb={...b0,x:b0.x-t.x*2.25,y:b0.y-t.y*2.25};
 band(ctx,a,p,b,-1,1,palette.ink);band(ctx,aa,p,bb,-.89,.89,palette.olive);
 band(ctx,aa,p,bb,-.89,-.66,palette.deep);band(ctx,aa,p,bb,.66,.89,palette.deep);
 band(ctx,aa,p,bb,-.31,.31,palette.light);
 const near=p.n.y>.23?1:p.n.y<-.23?-1:0;
 if(near)band(ctx,aa,p,bb,near*.59,near*.85,palette.belly);
 if(index>1&&p.r>4.3){
  const k=index%5,sign=index%2?1:-1,shift=[-1.1,1.4,-.5,1.1,0][k],width=p.r*(.24+(k%3)*.025);
  blotch(ctx,p,shift,sign*p.r*.43,3.7+(k%3)*.48,width,palette.spot);
  if(k!==4)blotch(ctx,p,-shift,-sign*p.r*.40,3.0+((k+1)%3)*.48,width*.88,palette.spot);
  if(k===0||k===3)blotch(ctx,p,shift+.4,sign*p.r*.43,1.8,width*.56,palette.spotLight);
 }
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
  const direction=(Math.round(angle/(Math.PI/8))+16)%16,head=index===0,mouth=head&&e.hp>0&&['windup','bite'].includes(e.state);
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
  if(head){
   const f=sectionFrame(e),joint=f.bounds[0],center=f.poses[0];
   if(joint&&center){const n=sectionNormal(center,joint,p.angle),neck={x:center.x,y:center.y,n,r:6.8};
    // Shared cross-section overlaps the bitmap from below, not the rest of the snake.
    const outer=[cross(neck,-1),cross(joint,-1),cross(joint,1),cross(neck,1)];poly(ctx,outer,palette.ink);
    poly(ctx,[cross(neck,-.84),cross(joint,-.84),cross(joint,.84),cross(neck,.84)],palette.olive);
    poly(ctx,[cross(neck,-.25),cross(joint,-.25),cross(joint,.25),cross(neck,.25)],palette.light);
   }
   ctx.drawImage(bitmap(16,direction,true,mouth,e.nightWildEyes,0),Math.round(p.x-SIZE/2),Math.round(p.y-SIZE/2-rise));
  }
  else drawBodyRibbon(ctx,e,index);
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
