// Silk Matriarch: bounded native silk projectile, root/grace, and readable
// hand-pixelled silk cues. No timers or random allocations in drawing.
export const HUNT_WEB=Object.freeze({speed:43,radius:4.5,life:3.6,windup:.88,root:1,grace:1.45,tiers:Object.freeze([1,.60,.28,0])});
const px=Math.round,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),TAU=Math.PI*2;
export const huntWebDuration=rank=>HUNT_WEB.tiers[clamp(Math.floor(Number(rank)||0),0,3)];
export function applyHuntWebRoot(p){
 if((p.webGrace||0)>0)return 'grace';
 const duration=huntWebDuration(p.passives?.slickboots);
 p.webGrace=duration+HUNT_WEB.grace;
 if(duration<=0)return 'resist';
 p.webRoot=duration;p.dash=0;p.moving=false;
 // A brief defensive window prevents a crowd from exploiting every frozen
 // frame; normal HP loss remains and the next movement tick is not delayed.
 p.inv=Math.max(p.inv||0,Math.min(.95,duration+.10));
 return 'root';
}
export function tickHuntWeb(p,dt){p.webRoot=Math.max(0,(p.webRoot||0)-dt);p.webGrace=Math.max(0,(p.webGrace||0)-dt);}
export function validHuntWeb(p){return ['webRoot','webGrace'].every(k=>p[k]===undefined||Number.isFinite(p[k])&&p[k]>=0&&p[k]<=HUNT_WEB.root+HUNT_WEB.grace)&&(p.webOfferShown===undefined||typeof p.webOfferShown==='boolean')&&(p.webRoot===undefined||p.webRoot<=HUNT_WEB.root)&&(p.webRoot||0)<=(p.webGrace||0)+1e-6;}
const dot=(c,x,y,color,size=1)=>{c.fillStyle=color;c.fillRect(px(x),px(y),size,size);};
function silkLine(c,x0,y0,x1,y1,color){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++)dot(c,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,color);
}
export function drawHuntWebWarning(c,x,y,angle,warning,time){
 const q=clamp(1-warning/HUNT_WEB.windup),dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy,ny=dx;
 // The pale loading sac grows just ahead of its jaws; a broken silk thread
 // marks the committed shot direction without obscuring enemies/terrain.
 const sx=x+dx*12,sy=y-5+dy*9,r=2+Math.floor(q*2);
 c.globalAlpha=.68;for(let j=17;j<43;j+=5)dot(c,x+dx*j,y-5+dy*j,'#cce5d8',j%3===0?2:1);c.globalAlpha=1;
 dot(c,sx-r,sy-1,'#506b75',r*2+1);dot(c,sx-r+1,sy-2,'#8db6bc',r*2-1);dot(c,sx-1,sy-2,'#ebfff0',3);
 for(let j=1;j<=3;j++){const a=q*TAU+j*TAU/3;dot(c,sx+Math.cos(a)*r,sy+Math.sin(a)*r,'#b8e2dc');}
 for(const side of [-1,1]){c.globalAlpha=.68;silkLine(c,sx,sy,sx-dx*5+nx*side*5,sy-dy*5+ny*side*5,'#a0d1d3');}c.globalAlpha=1;
}
export function drawHuntWebProjectile(c,x,y,vx,vy,age){
 const n=Math.hypot(vx,vy)||1,dx=vx/n,dy=vy/n,nx=-dy,ny=dx;
 // Clearly distinct from fire and arrows: woven pearly blob with streaming
 // sticky threads, cool outline and pale central silk knot.
 c.globalAlpha=.36;dot(c,x-5,y-3,'#a1d5d4',8);c.globalAlpha=1;
 for(const side of [-1,0,1]){
  const x2=x-dx*8+nx*(side*3+Math.sin(age*14+side)*1.4),y2=y-dy*8+ny*(side*3+Math.sin(age*14+side)*1.4);
  silkLine(c,x-dx*2+nx*side,y-dy*2+ny*side,x2,y2,'#90b5bc');
  dot(c,x2,y2,'#d2e5d9');
 }
 dot(c,x-4,y-3,'#526a78',8);dot(c,x-3,y-4,'#849fa9',6);dot(c,x-3,y-3,'#c5e6df',6);
 silkLine(c,x-2,y+1,x+2,y-2,'#f3f8e5');silkLine(c,x-2,y-2,x+2,y+1,'#f3f8e5');dot(c,x,y-1,'#fff9db',2);
}
export function drawHuntWebSnare(c,x,y,remaining){
 const fade=clamp(remaining/.22),points=[[-8,-2],[-4,-5],[4,-5],[8,-2],[6,3],[-6,3]],color='#cce1dc';
 c.globalAlpha=.65*fade;
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];silkLine(c,x+a[0],y+a[1],x+b[0],y+b[1],'#7f9da9');silkLine(c,x+a[0],y+a[1],x,y+1,color);}
 c.globalAlpha=fade;silkLine(c,x-6,y+1,x+6,y+1,'#e2f1df');silkLine(c,x-3,y-4,x+3,y+3,'#e2f1df');silkLine(c,x+3,y-4,x-3,y+3,'#e2f1df');c.globalAlpha=1;
}
export function drawHuntWebSplat(c,x,y,progress){
 const r=4+progress*7;
 for(let i=0;i<7;i++){const a=i*TAU/7,far=r*(.65+(i%3)*.12);silkLine(c,x,y,x+Math.cos(a)*far,y+Math.sin(a)*far*.65,i%2?'#a8c5c4':'#ecf3df');}
 dot(c,x-1,y-1,'#e2ebd6',2);
}
