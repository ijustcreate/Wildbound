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
 return {head:plus(plus(at,frontN,2.4*k),frontT,2.8*k),abdomen:plus(plus(at,rearN,2.4*k),rearT,-2.6*k),frontN,rearN,frontT,rearT};
}
function body(c,p,w,h,ink,base,light){R(c,p.x-w/2,p.y-h/2,w,h,ink);R(c,p.x-w/2+1,p.y-h/2+1,w-2,h-2,base);R(c,p.x-w/2+1,p.y-h/2+1,Math.max(1,w/2),1,light)}
export function drawBurrowSpider(c,e,x,y,scale,time){
 const k=scale*1.10,seg=burrowSpiderSegments(e,x,y,k),{head,abdomen,frontN,rearN,frontT,rearT}=seg;
 const dark='#2c2437',leg='#a16c79',highlight='#d29b9b',shell='#92576a',face='#b67982',shine='#edb3a6';
 for(const [part,n,t,i] of [[abdomen,rearN,rearT,0],[head,frontN,frontT,1]]){
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const phase=Math.sin(time*13+(j+i*2)*Math.PI*.92+(side<0?Math.PI:0)),off=(j?-.8:1.2)*k;
   const joint=plus(part,t,off),knee=plus(plus(joint,n,side*(2.7+Math.abs(phase)*.6)*k),t,(j?-.8:2.3)*k),foot=plus(plus(knee,n,side*2.5*k),t,(j?-2.1:1.4)*k+phase*k);
   L(c,joint,knee,dark);L(c,knee,foot,leg);R(c,knee.x,knee.y,1,1,highlight);
  }
 }
 L(c,abdomen,head,dark,2);body(c,abdomen,6*k,6*k,dark,shell,shine);body(c,head,5*k,4*k,dark,face,shine);
 const eyes=plus(head,frontT,1.5*k);R(c,eyes.x+frontN.x,eyes.y+frontN.y,1,1,'#ffe6b0');R(c,eyes.x-frontN.x,eyes.y-frontN.y,1,1,'#ffe6b0');
}
export function drawBurrowWallSilk(c,x,y,wall=0){
 const a=wall*Math.PI/2,n=normal(a),t={x:n.y,y:-n.x},at=plus({x,y},n,6),pt=(along,off)=>plus(plus(at,t,along),n,off);
 L(c,pt(-7,0),pt(7,0),'#dbcfc2');for(const v of [-5,-1,4])L(c,pt(v,0),pt(v+1,-3),'#e7e0d7');L(c,pt(-5,-3),pt(-1,-2),'#d0c8c2');L(c,pt(-1,-2),pt(4,-3),'#c8bebc');
}
