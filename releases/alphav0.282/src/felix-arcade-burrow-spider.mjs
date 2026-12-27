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
export function drawBurrowSpider(c,e,x,y,scale,time){
 const k=scale,seg=burrowSpiderSegments(e,x,y,k),{head,abdomen,frontN,rearN,frontT,rearT}=seg;
 const ink='#261f30',leg='#9b7189',legShade='#58485f',hinge='#cea3a0',shell='#875875',shellShade='#684760',shellLit='#bf899c',face='#a36e83',eye='#f0d195';
 // Anatomically all four pairs attach to the smaller cephalothorax. The
 // rear abdomen is unsupported by legs and follows the corner with lag.
 const legRoots=[1.4,.5,-.55,-1.5],kneeF=[3.0,1.25,-1.4,-3.3],footF=[5.1,2.9,-2.7,-5.3],legs=[];
 const move=e.rappel>0||e.remaining>0||e.moving;
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const phase=move?Math.sin(time*10.5+(j%2)*Math.PI+(side===1?Math.PI:0)):0;
  const root=plus(plus(head,frontT,legRoots[j]*k),frontN,side*1.2*k);
  // Hind tips follow the rear axis slightly when bending, but retain real
  // front-body joints. This reads like one organic spider at a corner.
  const bent=j>=2?{x:frontT.x*.8+rearT.x*.2,y:frontT.y*.8+rearT.y*.2}:frontT;
  const knee=plus(plus(head,bent,kneeF[j]*k),frontN,side*(3.1+(j===1||j===2?.45:0))*k);
  const foot=plus(plus(head,bent,(footF[j]+phase*.72)*k),frontN,side*(4.95+(j===1||j===2?.6:0))*k);
  legs.push({root,knee,foot,side,j});
 }
 for(const a of legs){
  L(c,a.root,a.knee,legShade);L(c,a.knee,a.foot,leg);R(c,a.knee.x,a.knee.y,1,1,hinge);
  // Dark terminal foot, still separated from the next walking leg.
  R(c,a.foot.x,a.foot.y,1,1,legShade);
 }
 // Round tapered abdomen and smaller head, dark connecting pedicel. These
 // compact outlines keep the silhouette readable inside a 16px tunnel.
 L(c,abdomen,head,ink,2);
 shape(c,abdomen,rearN,rearT,k,[[-3,-2],[-2,-3],[1.2,-3],[2.9,-1.8],[2.9,1.8],[1.2,3],[-2,3],[-3,2]],ink);
 shape(c,abdomen,rearN,rearT,k,[[-2,-1.8],[-1.4,-2.4],[1,-2.4],[2,-1.1],[2,1.4],[.8,2.2],[-1.7,2.2],[-2,1]],shell);
 shape(c,abdomen,rearN,rearT,k,[[-1.8,-1.9],[.2,-2],[1.1,-1],[-.8,-.3],[-2,-.8]],shellLit);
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
export function drawBurrowWallSilk(c,x,y,wall=0){
 const a=wall*Math.PI/2,n=normal(a),t={x:n.y,y:-n.x},at=plus({x,y},n,6),pt=(along,off)=>plus(plus(at,t,along),n,off);
 L(c,pt(-7,0),pt(7,0),'#dbcfc2');for(const v of [-5,-1,4])L(c,pt(v,0),pt(v+1,-3),'#e7e0d7');L(c,pt(-5,-3),pt(-1,-2),'#d0c8c2');L(c,pt(-1,-2),pt(4,-3),'#c8bebc');
}
