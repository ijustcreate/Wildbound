// Native articulated Burrow spider and silk. All pixels are original, anchored
// to the existing logical tunnel centers. Only its artwork bends at corners.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const norm=x=>((x%TAU)+TAU)%TAU;
export function burrowSpiderTurn(angle,target,dt,rate,hand=1){
 let d=norm(target-angle+Math.PI)-Math.PI;if(Math.abs(Math.abs(d)-Math.PI)<.0001&&hand>0)d=Math.PI;
 // Exponential ease near the target with a deterministic maximum angular speed.
 return norm(angle+Math.sign(d)*Math.min(Math.abs(d),Math.max(.001,Math.abs(d)*9*dt),rate*dt));
}
export function updateBurrowSpiderPose(e,dt){
 if(e.wall==null)return;const target=e.wall*Math.PI/2;
 const a=Number.isFinite(e.wallVisual)?e.wallVisual:target;
 e.wallVisual=burrowSpiderTurn(a,target,dt,10,e.wallSweep||e.wallHand||1);
 const rear=Number.isFinite(e.wallRear)?e.wallRear:a;
 e.wallRear=burrowSpiderTurn(rear,e.wallVisual,dt,5.4,e.wallSweep||e.wallHand||1);
}
// A rappel can descend through one to four contiguous open cells, never dirt,
// rock or a cell beyond the player's observed location.
export function burrowSpiderRappelTarget(grid,e,p,cellSize=16){
 const gx=Math.floor(p.x/cellSize),gy=Math.floor(p.y/cellSize);
 if(gx!==e.gx||Math.abs(p.x-e.x)>8||gy<=e.gy||gy>e.gy+4)return null;
 for(let y=e.gy+1;y<=gy;y++)if(!grid.isEmpty(gx,y))return null;
 return gy;
}
const dirs=[[0,1],[-1,0],[0,-1],[1,0]];
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
function L(c,a,b,col,z=1){const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let i=0;i<=steps;i++)R(c,a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,z,z,col)}
function normal(a){return{x:-Math.sin(a),y:Math.cos(a)}}
function tangent(n,dir){const d=dirs[dir]||dirs[3],v={x:n.y,y:-n.x};return v.x*d[0]+v.y*d[1]>=0?v:{x:-v.x,y:-v.y}}
const plus=(a,b,k)=>({x:a.x+b.x*k,y:a.y+b.y*k});
export function burrowSpiderSegments(e,x,y,k=1){
 const front=Number.isFinite(e.wallVisual)?e.wallVisual:(e.wall||0)*Math.PI/2,rear=Number.isFinite(e.wallRear)?e.wallRear:front;
 if(e.rappelTargetY!=null&&e.rappel>0){return {head:{x,y:y+2.4*k},abdomen:{x,y:y-2.8*k},frontN:{x:1,y:0},rearN:{x:1,y:0},frontT:{x:0,y:1},rearT:{x:0,y:1}}}
 const frontN=normal(front),rearN=normal(rear),frontT=tangent(frontN,e.dir),rearT=tangent(rearN,e.dir),at={x,y};
 return {head:plus(plus(at,frontN,1.2*k),frontT,2.3*k),abdomen:plus(plus(at,rearN,1.2*k),rearT,-2.8*k),frontN,rearN,frontT,rearT};
}
// Angled clustered body planes are rasterized as tiny integer polygons, not
// overlapping boxes. Both sections preserve the existing articulated axes.
function poly(c,pts,col){
 const ymin=Math.floor(Math.min(...pts.map(v=>v.y))),ymax=Math.ceil(Math.max(...pts.map(v=>v.y)));
 for(let y=ymin;y<ymax;y++){const edges=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],v=y+.5;if((a.y<=v&&b.y>v)||(b.y<=v&&a.y>v))edges.push(a.x+(v-a.y)*(b.x-a.x)/(b.y-a.y));}edges.sort((a,b)=>a-b);for(let i=0;i+1<edges.length;i+=2){const start=Math.floor(edges[i]),end=Math.ceil(edges[i+1]);if(end>start)R(c,start,y,end-start,1,col);}}
}
function shape(c,p,n,t,k,coords,col){poly(c,coords.map(([f,side])=>plus(plus(p,t,f*k),n,side*k)),col)}
// Match the terrain cutaway's three-pixel bevel at concave tunnel corners.
// Use the exact pixel that is still open immediately against a solid pixel;
// this also survives the renderer's air-tile clipping without sinking toes.
export function burrowSpiderSurfaceAir(grid,x,y,cellSize=16,yOffset=0){
 const px=Math.round(x),py=Math.round(y-yOffset),gx=Math.floor(px/cellSize),gy=Math.floor(py/cellSize);
 if(!grid.isEmpty(gx,gy))return false;
 if(gy===0)return true;
 const i=px-gx*cellSize,j=py-gy*cellSize,z=cellSize-1;
 const n=grid.isEmpty(gx,gy-1),e=grid.isEmpty(gx+1,gy),w=grid.isEmpty(gx-1,gy),b=grid.isEmpty(gx,gy+1);
 return !((!n&&!w&&i+j<3)||(!n&&!e&&z-i+j<3)||(!b&&!w&&i+z-j<3)||(!b&&!e&&z-i+z-j<3));
}
const unit=(v)=>{const n=Math.hypot(v.x,v.y)||1;return{x:v.x/n,y:v.y/n}};
function plantedPoint(grid,target,axis,body,k,cellSize,yOffset){
 const air=(x,y)=>burrowSpiderSurfaceAir(grid,x,y,cellSize,yOffset);let best=null,score=Infinity;
 // Search only a small native-pixel neighbourhood at the predicted toe. A
 // local corner can switch to a second actual wall, not the fictitious plane
 // between the articulated head and abdomen. No global grid scan.
 const tx=Math.round(target.x),ty=Math.round(target.y);
 const reach=Math.min(16,Math.max(11,10*k));
 for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
  const x=tx+dx,y=ty+dy;if(!air(x,y)||Math.hypot(x-body.x,y-body.y)>reach)continue;
  let nx=0,ny=0;for(const [ox,oy]of dirs)if(!air(x+ox,y+oy)){nx+=ox;ny+=oy;}
  if(nx===0&&ny===0)continue;
  const n=unit({x:nx,y:ny}),alignment=n.x*axis.x+n.y*axis.y;
  if(alignment<-.1)continue;
  const value=(x-target.x)**2+(y-target.y)**2+(1-alignment)*3.2;
  if(value<score){score=value;best={x,y,n};}
 }
 return best;
}
export function burrowSpiderLegs(e,x,y,k=1,time=0,surface=null){
 const {head,frontN,rearN,frontT,rearT}=burrowSpiderSegments(e,x,y,k),legs=[];
 const legRoots=[1.4,.5,-.55,-1.5],kneeF=[3.0,1.25,-1.4,-3.3],footF=[5.1,2.9,-2.7,-5.3];
 const moving=e.remaining>0&&!(e.stun>0)&&!surface?.frozen,rappel=e.rappelTargetY!=null&&e.rappel>0;
 const travel=(e.x??x)*(dirs[e.dir]?.[0]||0)+(e.y??y)*(dirs[e.dir]?.[1]||0);
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const root=plus(plus(head,frontT,legRoots[j]*k),frontN,side*1.2*k);
  const axis=unit(j>=2?{x:frontN.x*.56+rearN.x*.44,y:frontN.y*.56+rearN.y*.44}:frontN);
  const bent=unit(j>=2?{x:frontT.x*.8+rearT.x*.2,y:frontT.y*.8+rearT.y*.2}:frontT);
  const phase=moving?((travel/8+(j%2)*.5+(side===1?.5:0))%1+1)%1:0;
  const swing=moving&&phase>=.65,u=swing?(phase-.65)/.35:phase/.65;
  const stride=moving?(swing?-2.6+5.2*u:2.6-5.2*u):0;
  const lift=swing?1.55*Math.sin(Math.PI*u):0;
  let knee=plus(plus(head,bent,kneeF[j]*k),frontN,side*(3.1+(j===1||j===2?.45:0))*k);
  let foot=plus(plus(head,bent,(footF[j]+(moving||rappel?Math.sin(time*10.5+j*Math.PI)*.5:0))*k),frontN,side*(4.95+(j===1||j===2?.6:0))*k);
  let contact=null;
  if(surface?.grid&&!rappel&&!(e.entering>.12)){
   const tangentOffset=footF[j]*k+(side===1?.72:-.72)+stride;
   // 16px tile: a centered spider is eight pixels from the wall regardless
   // of inflation. The toe must reach the last open pixel, not scaled art.
   const goal=plus(plus({x,y},bent,tangentOffset),axis,surface.cellSize/2-.5);
   contact=plantedPoint(surface.grid,goal,axis,head,k,surface.cellSize,surface.yOffset);
   if(contact){
    foot=plus(contact,contact.n,-lift);
    // The far and near knees spread from the same thorax, with the far legs
    // set back and drawn first. Both sets meet the same physical surface.
    const near=side===1?1:0;
    const kn=plus(plus(root,bent,(kneeF[j]-legRoots[j])*(.70+.18*near)*k),axis,(2.15+near*.75)*k);
    knee={x:kn.x*.62+(root.x+foot.x)*.19,y:kn.y*.62+(root.y+foot.y)*.19};
   }
  }
  legs.push({root,knee,foot,side,j,contact,planted:!!contact&&!swing,lift});
 }
 return legs;
}
export function drawBurrowSpider(c,e,x,y,scale,time,surface=null){
 const k=scale,seg=burrowSpiderSegments(e,x,y,k),{head,abdomen,frontN,rearN,frontT,rearT}=seg;
 const ink='#201e30',leg='#ce9ca9',legShade='#74667e',hinge='#e7c4ad',shell='#a45d80',shellShade='#684760',shellLit='#d6a0ba',face='#b78299',eye='#ffe5a2';
 const legs=burrowSpiderLegs(e,x,y,k,time,surface);
 for(const a of legs){
  L(c,a.root,a.knee,legShade);L(c,a.knee,a.foot,a.side===1?leg:legShade);R(c,a.knee.x,a.knee.y,1,1,a.side===1?hinge:leg);
  // Dark terminal foot, still separated from the next walking leg.
  R(c,a.foot.x,a.foot.y,1,1,legShade);
 }
 // Round tapered abdomen and smaller head, dark connecting pedicel. These
 // compact outlines keep the silhouette readable inside a 16px tunnel.
 L(c,abdomen,head,ink,2);
 shape(c,abdomen,rearN,rearT,k,[[-3,-2],[-2,-3],[1.2,-3],[2.9,-1.8],[2.9,1.8],[1.2,3],[-2,3],[-3,2]],ink);
 shape(c,abdomen,rearN,rearT,k,[[-2,-1.8],[-1.4,-2.4],[1,-2.4],[2,-1.1],[2,1.4],[.8,2.2],[-1.7,2.2],[-2,1]],shell);
 shape(c,abdomen,rearN,rearT,k,[[-1.8,-1.9],[.2,-2],[1.1,-1],[-.8,-.3],[-2,-.8]],shellLit);
 shape(c,abdomen,rearN,rearT,k,[[-.9,-1],[.6,-.7],[1.5,-.2],[.2,.45],[-1,.3]],'#884761');
 shape(c,abdomen,rearN,rearT,k,[[-2,1.1],[.6,1.5],[1.6,.7],[1.7,1.8],[-1.5,2]],shellShade);
 shape(c,head,frontN,frontT,k,[[-2,-1.7],[-1,-2.4],[1.4,-2.4],[2.4,-1.3],[2.4,1.3],[1.4,2.4],[-1,2.4],[-2,1.7]],ink);
 shape(c,head,frontN,frontT,k,[[-1.2,-1.5],[.8,-1.6],[1.3,-.8],[1.3,.8],[.8,1.4],[-1.2,1.4]],face);
 // Only the two proximal legs visible in the foreground cross the outer
 // face plane. Eyes and twin tiny pedipalps mark the direction of travel.
 for(const a of legs.filter(a=>a.side===1&&(a.j===1||a.j===2))){
  const join=plus(a.root,frontN,1.1*k);L(c,a.root,join,leg);
 }
 const eyes=plus(head,frontT,1.2*k);
 for(const sign of [-1,1]){const op=plus(eyes,frontN,sign*.95*k);R(c,op.x,op.y,1,1,eye);const palp=plus(plus(head,frontT,2.8*k),frontN,sign*.8*k);R(c,palp.x,palp.y,1,1,leg);}
}
export function drawBurrowWallSilk(c,x,y,wall=0,grid=null,gx=0,gy=0){
 // Silk hugs straight surfaces. At a real adjoining wall it grows into the
 // corner, anchored at both earth faces instead of a floating triangular net.
 const a=wall*Math.PI/2,n=normal(a),t={x:n.y,y:-n.x},at=plus({x,y},n,7),pt=(along,off)=>plus(plus(at,t,along),n,off);
 L(c,pt(-7,0),pt(7,0),'#b4d0ce');L(c,pt(-6,-2),pt(6,-2),'#dbe9df');
 for(const v of [-6,-2,2,6])L(c,pt(v,0),pt(v===6?5:v+1,-2),'#c3dbd5');
 for(const sign of [-1,1]){
  if(!grid||grid.isEmpty(gx+Math.round(t.x)*sign,gy+Math.round(t.y)*sign))continue;
  const corner=pt(sign*7,0);
  for(const depth of [3,6,9]){
   L(c,pt(sign*(7-depth),0),pt(sign*7,-depth),'#c3dbd5');
  }
  for(const v of [3,7])L(c,corner,pt(sign*(7-v),-v),'#dfebe4');
  R(c,corner.x,corner.y,1,1,'#eff8e7');
 }
}
