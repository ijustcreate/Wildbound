// Native-resolution pixels, fitted to the existing humanoid attachment anchors.
const pixels=(c,a={x:0,y:0})=>(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(a.x+x),Math.round(a.y+y),w,h);};
export function bansheeHood(c,h,d,p){
 const r=pixels(c,h),back=d>=3&&d<=5,side=d===2||d===6,turn=d===2?-1:d===6?1:0;
 // Deep plum cowl with a pointed prow, thin silver crest and angular cheek
 // edging; stay registered on the existing fitted human skull and eyes.
 for(const [y,l,w] of [[-13,0,1],[-12,-1,3],[-11,-3,7],[-10,-4,9],[-9,-5,11],[-8,-6,13],[-7,-6,13],[-6,-6,13]]){r(l,y,w,1,p.ink);if(w>3)r(l+1,y,w-2,1,p.base);}
 r(-3,-10,2,2,p.light);r(2,-9,2,2,p.dark);
 if(!back){r(-1,-11,2,1,p.trim);r(0,-10,1,2,p.shine);}
 if(back){
  // Continuous rear hood and neck cowl. Shade the volume instead of leaving a bright seam or isolated lower tabs.
  const bias=d===3?-1:d===5?1:0;
  for(const [y,w] of [[-5,13],[-4,13],[-3,13],[-2,13],[-1,12],[0,12],[1,11],[2,10],[3,9],[4,8],[5,6]]){
   const x=-Math.floor(w/2)+bias;r(x,y,w,1,p.ink);if(w>2)r(x+1,y,w-2,1,y>=3?p.dark:p.base);
   if(y<3){r(x+1,y,1,1,p.dark);r(x+w-2,y,1,1,p.dark);}
  }
  r(-3+bias,-5,2,4,p.light);r(-2+bias,-1,1,3,p.light);r(1+bias,-5,1,7,p.dark);r(0+bias,3,2,1,p.dark);
  // A narrow fold joins the cloak at the nape; no floating silver/gold pixels.
  r(-3+bias,4,6,1,p.dark);
 }else{
  const cheeks=side?[turn<0?4:-5]:[-5,4];
  // Thin flared cheek panels leave the face cutout and ears intact.
  for(const x of cheeks){r(x,-5,2,8,p.ink);r(x,-5,1,6,p.base);r(x+(x<0?0:1),0,1,3,p.trim);r(x,3,2,1,p.ink);}
  r(side?(turn<0?-3:-1):-3,-5,side?4:7,1,p.dark);
  r(side?(turn<0?-1:0):0,-5,1,2,p.trim);
 }
}
export function widenBansheeCape(rows){
 return rows.map((row,i)=>{
  const center=row.left.map((v,k)=>(v+row.right[k])/2),width=1+.5*i/24;
  const expand=point=>point.map((v,k)=>k<2?center[k]+(v-center[k])*width:v);
  return {...row,left:expand(row.left),right:expand(row.right),segments:row.segments.map(s=>({...s,left:expand(s.left),right:expand(s.right)}))};
 });
}
export function bansheeShoulder(c,a,d,side,p){
 const r=pixels(c,a),rear=d>=3&&d<=5,sign=(side==='L'?-1:1)*(rear?-1:1);
 const row=(y,l,w)=>{r(l,y,w,1,p.ink);if(w>2)r(l+1,y,w-2,1,p.base);};
 // Swept angular silver pauldron with a dark skull plate and subtle plum
 // inset; left/right mirrored in the rear rather than screen-stamped.
 for(const v of [[-4,-3,7],[-3,-4,9],[-2,-5,11],[-1,-5,11],[0,-5,11],[1,-4,9],[2,-3,7],[3,-2,5]])row(...v);
 r(sign<0?-6:4,-6,2,4,p.ink);r(sign<0?-5:4,-6,1,3,p.shine);
 r(sign<0?-5:4,-8,2,3,p.ink);r(sign<0?-4:4,-8,1,3,p.trim);r(-3,-3,6,1,p.shine);r(-4,0,8,1,p.dark);
 if(!rear){r(-2,-2,5,4,p.dark);r(-1,-2,3,1,p.trim);r(-2,-1,1,1,p.shine);r(2,-1,1,1,p.shine);r(-1,0,3,1,p.ink);r(0,1,1,2,p.trim);}
 else{r(-2,-2,5,1,p.light);r(-1,-1,3,1,p.dark);r(0,-2,1,4,p.trim);}
 r(sign<0?-4:3,2,1,2,'#80516a');r(-2,3,4,1,'#563344');
}
export function bansheeCuirass(c,points,d,p,skin){
 const r=pixels(c),a=points.chest,b=points.pelvis,back=d>=3&&d<=5,side=d===2||d===6;
 const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));
 for(let n=0;n<=steps;n++){
  const t=n/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,w=side?4:7;
  const bare=!back&&t>.49&&t<.70;
  r(x-w/2,y,w,1,bare?skin:t>.8?p.dark:p.base);
  r(x-w/2,y,1,1,bare?'#6d96ab':p.trim);
  if(!bare&&!side)r(x+w/2-1,y,1,1,p.dark);
 }
 r(a.x-4,a.y,8,1,p.trim);r(a.x-3,a.y+1,6,2,p.dark);r(a.x-2,a.y+2,4,1,p.light);r(b.x-4,b.y-1,9,2,p.ink);r(b.x-4,b.y-1,9,1,p.trim);
 if(!back){r(a.x,a.y+1,1,2,'#9ae5ed');r(b.x,b.y-2,1,2,p.shine);}
}
export function bansheeGearIcon(c,kind,p){
 const r=pixels(c);
 if(kind==='hat'){bansheeHood(c,{x:12,y:15},0,p);r(8,13,9,8,p.dark);r(10,14,5,5,'#85b9cd');r(10,15,1,1,'#ee627f');r(14,15,1,1,'#ee627f');}
 else if(kind==='shoulder_armor'){bansheeShoulder(c,{x:6,y:13},0,'L',p);bansheeShoulder(c,{x:18,y:13},0,'R',p);r(10,14,4,1,p.trim);}
 else if(kind==='bow'){
  for(const [x,y,w,h]of [[7,2,5,2],[11,4,3,3],[13,7,3,4],[15,11,3,4],[13,15,3,4],[10,19,4,2],[6,21,5,2]]){r(x-1,y,w+2,h,p.ink);r(x,y,w,h,p.base);r(x,y,1,h,p.shine);}
  r(7,3,1,19,p.trim);r(13,10,5,4,p.dark);r(14,11,2,2,'#94eff6');r(6,1,2,3,p.shine);r(5,21,2,2,p.shine);
 }else if(kind==='quiver'){
  for(const x of [8,12,16]){r(x,1,1,11,p.trim);r(x-1,2,3,3,p.shine);}
  r(5,8,14,14,p.ink);r(6,9,12,12,p.base);r(6,9,2,12,p.light);r(16,9,2,12,p.dark);
  r(5,9,14,2,p.trim);r(6,19,12,2,p.trim);r(10,13,5,4,p.trim);r(11,14,1,1,p.ink);r(13,14,1,1,p.ink);r(12,16,1,2,'#9ae5ed');
 }else if(kind==='cape'){
  for(let y=3;y<22;y++){const w=Math.min(10,3+Math.floor(y/3));r(12-w,y,w*2,1,p.ink);r(13-w,y,w*2-2,1,p.base);r(13-w,y,1,1,p.light);}
  for(const [x,y]of [[4,20],[8,21],[12,19],[18,21]]){r(x,y,2,3,p.ink);r(x,y,1,2,p.trim);}
  r(9,2,6,3,p.trim);r(11,3,2,2,'#9ae5ed');r(10,8,1,10,p.light);r(15,7,1,12,p.dark);
 }else return false;
 return true;
}

// World-space foot geometry: the shin cuff follows its joint while the toe follows
// the projected forward vector, never the rotating shin's backwards screen angle.
function bootStroke(c,a,b,w,color){
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*2));c.fillStyle=color;
 for(let i=0;i<=n;i++){const t=i/n,x=Math.round(a.x+dx*t-w/2),y=Math.round(a.y+dy*t-w/2);c.fillRect(x,y,w,w);}
}
export function bansheeBoot(c,foot,knee,toe,d,p){
 const kx=knee.x-foot.x,ky=knee.y-foot.y,kl=Math.hypot(kx,ky)||1;
 const shaft={x:foot.x+kx/kl*Math.min(5,kl),y:foot.y+ky/kl*Math.min(5,kl)};
 const angle=d*Math.PI/4,dx=toe.x-foot.x,dy=toe.y-foot.y,dl=Math.hypot(dx,dy)||1;
 // Native toe projection is intentionally short in rear view, with a planted heel.
 const rear=d>=3&&d<=5,forward={x:foot.x+dx/dl*(rear?1.8:3.1),y:foot.y+dy/dl*(rear?1.5:2.7)};
 bootStroke(c,shaft,foot,4,p.ink);bootStroke(c,shaft,foot,2,p.base);
 bootStroke(c,foot,forward,4,p.ink);bootStroke(c,foot,forward,2,rear?p.dark:p.base);
 const r=pixels(c,shaft);r(-2,-1,4,1,p.trim);r(-1,0,1,2,p.light);
 const toeR=pixels(c,forward);if(!rear)toeR(-1,-1,2,1,p.light);toeR(-1,1,2,1,p.dark);
}
// Bow stands in a plausible vertical plane across all eight projections; the
// two nocks remain behind the real left-hand grip. A lowered carry leans only mildly.
export function bansheeBowPose(hand,d,length=10,carried=false){
 const a=d*Math.PI/4,fx=-Math.sin(a),fy=Math.cos(a),plane=Math.abs(fx)>.35?fx:(fy>=0?-.48:.48);
 const lean=carried?3.8*plane:1.2*plane,back=-plane*(carried?2.1:3.2),rise=length*(carried?.92:1.18);
 return {mid:hand,top:{x:hand.x+back+lean,y:hand.y-rise-1.2*fy},bottom:{x:hand.x+back-lean,y:hand.y+rise-1.2*fy}};
}
