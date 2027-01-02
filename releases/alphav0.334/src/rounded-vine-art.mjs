import {pixelPolygon} from './pixel-shapes.mjs';
// Art-only bounded quadratic fillets. Never modify simulation nodes or
// route lengths. Each interior Q(t) is within trim/4 of one of its source
// segments; endpoints stay exactly anchored even for growth/retraction.
// Warm scratch storage is reused, rather than allocating a new spline
// and segment array for each animation frame.
const eps=1e-6;
export function curveScratch(){return {points:[],count:0,original:[],raw:[],rawCount:0};}
function push(s,x,y,u,curved=false){
 const n=s.count++,p=s.points[n]??(s.points[n]={x:0,y:0,u:0,curved:false});
 p.x=x;p.y=y;p.u=u;p.curved=curved;return p;
}
export function roundedVinePolyline(path,s=curveScratch(),{trimLimit=5.4,fraction=.44,cornerDot=.985,asymmetric=false,detail=4}={}){
 // Compare the logical coordinates rather than array identity: held targets
 // update the last node in place. Only refillet on actual geometry change.
 const n=path.length,raw=s.raw;let dirty=n!==s.rawCount||s.trimLimit!==trimLimit||s.fraction!==fraction||s.cornerDot!==cornerDot||s.asymmetric!==asymmetric||s.detail!==detail;
 for(let i=0;i<n;i++){const p=path[i];if(raw[i*2]!==p.x||raw[i*2+1]!==p.y)dirty=true;raw[i*2]=p.x;raw[i*2+1]=p.y;}
 if(!dirty)return s;
 s.rawCount=n;s.trimLimit=trimLimit;s.fraction=fraction;s.cornerDot=cornerDot;s.asymmetric=asymmetric;s.detail=detail;s.count=0;
 if(!n)return s;
 push(s,path[0].x,path[0].y,0);s.original[0]=0;
 for(let i=1;i<n-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1],ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y,al=Math.hypot(ux,uy),bl=Math.hypot(vx,vy);
  const dot=al*bl>eps?(ux*vx+uy*vy)/(al*bl):1;
  // Straight and near-reversing (cusp) nodes retain the exact old position.
  // Never bridge a hidden gap or take a Catmull-Rom overshoot around a wall.
  const trim=Math.min(trimLimit,al*fraction,bl*fraction);
  if(dot>=cornerDot||dot<-.91||trim<1.15){s.original[i]=s.count;push(s,b.x,b.y,i);continue;}
  const before=asymmetric?Math.min(trimLimit,al*fraction):trim,after=asymmetric?Math.min(trimLimit,bl*fraction):trim;
  const ax=b.x-ux/al*before,ay=b.y-uy/al*before,zx=b.x+vx/bl*after,zy=b.y+vy/bl*after;
  const start=i-before/al,end=i+after/bl;
  push(s,ax,ay,start,true);
  // Four samples preserve a readable native-pixel curvature, no recursive
  // tessellation, and no additional collision tests at render time.
  for(let k=1;k<=detail;k++){const t=k/detail,q=1-t;if(k===detail/2)s.original[i]=s.count;push(s,q*q*ax+2*q*t*b.x+t*t*zx,q*q*ay+2*q*t*b.y+t*t*zy,start+(end-start)*t,true);}
 }
 if(n>1){s.original[n-1]=s.count;push(s,path[n-1].x,path[n-1].y,n-1);}
 return s;
}
export function deformVineCurve(path,geometry,s,age,seed,dead=false,sway=.30){
 // The live centreline stays within the old logical 9px clearance even
 // while enlarged under pressure. Sway is restricted to .30 world px and
 // exact root/tip anchors; the smooth fillet supplies the organic motion.
 s.count=geometry.count;const pts=geometry.points,n=s.count,anchor=path[Math.floor(path.length*.5)],collapse=Math.max(.08,1-age*.74);
 for(let i=0;i<n;i++){
  const p=pts[i],out=s.points[i]??(s.points[i]={x:0,y:0,u:0,curved:false});let x=p.x,y=p.y;
  if(dead){x=anchor.x+(x-anchor.x)*collapse+Math.cos(p.u*.7+age*18+seed)*Math.sin(age*Math.PI/1.25)*3;y=anchor.y+(y-anchor.y)*collapse+Math.sin(p.u*.9+age*20+seed)*Math.sin(age*Math.PI/1.25)*3;}
  else if(i>0&&i<n-1){const a=pts[i-1],b=pts[i+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,w=Math.sin(p.u*.82-age*5+seed)*sway*(sway===.30?Math.min(1,p.u/3):Math.min(1,p.u/3,(path.length-1-p.u)/3));x-=dy/d*w;y+=dx/d*w;}
  out.x=x;out.y=y;out.u=p.u;out.curved=p.curved;
 }
 return s;
}

export function ribbonScratch(){return {nx:[],ny:[],pool:[],polygon:[]};}
export function prepareVineRibbon(coords,count,s){
 for(let i=0;i<count;i++){
  const p=coords[i],a=coords[Math.max(0,i-1)],b=coords[Math.min(count-1,i+1)];
  let ax=p.x-a.x,ay=p.y-a.y,bx=b.x-p.x,by=b.y-p.y,al=Math.hypot(ax,ay),bl=Math.hypot(bx,by);
  let dx=(al?ax/al:0)+(bl?bx/bl:0),dy=(al?ay/al:0)+(bl?by/bl:0);
  const d=Math.hypot(dx,dy);if(d<eps){dx=bl?bx/bl:al?ax/al:1;dy=bl?by/bl:al?ay/al:0;}else{dx/=d;dy/=d;}
  s.nx[i]=-dy;s.ny[i]=dx;
 }
 return s;
}
export function paintVineRibbon(c,coords,count,radii,s,fill,{inset=0,lift=0,shift=0,shadow=false,highlight=false,shown=null}={}){
 // Chunked continuous strips share their exact join cross-section. One
 // native scan per 6–8 samples replaces many tiny overlapping polygons
 // and expensive round caps. Fixed bound even on 64-node tendrils.
 const polygon=s.polygon,pool=s.pool;
 function emit(start,end){
  if(end<=start)return;
  if(shown){let seen=false;for(let i=start;i<=end;i++)seen||=shown[i];if(!seen)return;}
  // Straight runs need only their end cross-sections. This keeps
  // very long fully grown vines inexpensive even in diagonal views;
  // real fillet samples still define all vertices near corners.
  let straight=true;
  for(let i=start+1;i<end;i++)if(coords[i].curved||s.nx[start]*s.nx[i]+s.ny[start]*s.ny[i]<.995){straight=false;break;}
  const steps=straight?1:end-start,len=(steps+1)*2;polygon.length=len;
  let k=0;
  for(const side of [1,-1])for(let j=0;j<=steps;j++){
   const offset=straight?(j===0?0:end-start):j,i=side===1?start+offset:end-offset,p=coords[i],r=highlight?.62:shadow?Math.min(6.4,radii[i]+.5):Math.max(.6,radii[i]-inset);
   const q=pool[k]??(pool[k]={x:0,y:0});q.x=Math.round(p.x+s.nx[i]*r*side+shift);q.y=Math.round(p.y+s.ny[i]*r*side+lift);polygon[k++]=q;
  }
  pixelPolygon(c,polygon,fill);
 }
 for(let start=0;start<count-1;){
  if(highlight&&radii[start]<=2.3){start++;continue;}
  let end=Math.min(count-1,start+8);
  if(highlight){for(let i=start+1;i<end;i++)if(radii[i]<=2.3){end=i;break;}}
  // Do not create a self-intersecting strip through a sharp reversal.
  for(let i=start+1;i<end;i++)if(s.nx[i-1]*s.nx[i+1]+s.ny[i-1]*s.ny[i+1]<-.45&&!coords[i].curved){end=i;break;}
  emit(start,end);start=end;
 }
}
