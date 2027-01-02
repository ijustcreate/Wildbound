// Original animated pixel-art cabinet splash, using the exact native Rally
// car atlas and roadside tree artwork. All motion shares a curved perspective
// road; no independent artwork, external sprite or new gameplay state.
import {drawRallyTree} from './felix-arcade-rally-environment.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
const W=384,H=216,TAU=Math.PI*2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const fract=n=>n-Math.floor(n);
const rect=(c,x,y,w,h,k)=>{if(w<=0||h<=0)return;c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const poly=(c,p,k)=>pixelPolygon(c,p.map(([x,y])=>({x:Math.round(x),y:Math.round(y)})),k);
function ellipse(c,x,y,rx,ry,k){
 for(let dy=-Math.ceil(ry);dy<=Math.ceil(ry);dy++){const f=1-(dy/Math.max(1,ry))**2;if(f<0)continue;const hw=Math.round(Math.sqrt(f)*rx);rect(c,x-hw,y+dy,hw*2+1,1,k);}
}
// Increasing depth means a point approaches the camera. The road expands
// nonlinearly toward a foreground bend which leads all the way off-screen.
export function rallyTitleRoadAt(depth,time=0){
 const p=clamp(depth,0,1.2),curve=Math.sin(p*1.9+time*.29);
 return {x:234-86*p**1.42+curve*11*p,y:103+112*p**1.73,half:2+184*p**1.52};
}
function roadPoint(z,lane,time){
 const p=rallyTitleRoadAt(z,time);return [p.x+p.half*lane,p.y];
}
function ribbon(c,from,to,left,right,time,k){
 const points=[];for(let i=0;i<=16;i++)points.push(roadPoint(from+(to-from)*i/16,left,time));
 for(let i=16;i>=0;i--)points.push(roadPoint(from+(to-from)*i/16,right,time));
 poly(c,points,k);
}
export function rallyTitleRacers(time=0){
 const definitions=[
  {id:'court-car-2',depth:.59,lane:.27,scale:.95,phase:1.9},
  {id:'pickup-red',depth:.74,lane:-.44,scale:1.30,phase:4.4},
  {id:'court-car-0',depth:.81,lane:.31,scale:1.68,phase:0},
 ];
 return definitions.map(a=>{
  const z=a.depth+Math.sin(time*.85+a.phase)*.018,lane=a.lane+Math.sin(time*1.6+a.phase)*.03;
  const [x,y]=roadPoint(z,lane,time),[tx,ty]=roadPoint(z-.027,lane,time);
  return {id:a.id,x,y,heading:Math.atan2(tx-x,y-ty),scale:a.scale*(1+(z-a.depth)*1.45),depth:z,lane};
 }).sort((a,b)=>a.depth-b.depth);
}
function clouds(c,cx,cy,s){
 const r=(x,y,w,h,k)=>rect(c,cx+x*s,cy+y*s,w*s,h*s,k);
 const e=(x,y,rx,ry,k)=>ellipse(c,cx+x*s,cy+y*s,rx*s,ry*s,k);
 e(5,4,22,4,'#b1b7a3');e(-10,1,12,5,'#e0d7b7');e(0,-3,13,7,'#e8dfc3');e(13,0,12,6,'#e6dcbd');e(30,3,9,3,'#d2cbb1');
 r(-18,5,40,2,'#c4c7af');r(-4,-8,14,2,'#f0e7cc');r(15,-4,9,2,'#eee4cb');
}
function ridge(c,points,color,shift=0){
 poly(c,[...points.map(([x,y])=>[x+shift,y]),[W+30,134],[-30,134]],color);
}
function sky(c,time){
 // Native stepped color bands produce a bright, airy sky without smooth
 // poster blur: soft bluish upper sky and amber light along the horizon.
 const bands=['#3f727b','#548892','#6999a1','#82a7ab','#a2b8ac','#b9c2aa','#d2c7a5','#e2c6a0','#e6c6a0'];
 for(let i=0;i<bands.length;i++)rect(c,0,36+i*9,W,10,bands[i]);
 const sx=309,sy=77;
 ellipse(c,sx,sy,21,21,'#efc992');ellipse(c,sx,sy-1,18,18,'#f6dcab');rect(c,sx-17,sy+8,35,2,'#eacd9b');
 clouds(c,fract(time*.012+.04)*460-40,66,.95);
 clouds(c,fract(time*.009+.38)*460-35,81,.62);
 clouds(c,fract(time*.010+.83)*460-40,59,.80);
 const drift=Math.sin(time*.23)*3;
 ridge(c,[[-30,109],[9,97],[24,101],[55,82],[76,91],[99,68],[119,76],[151,99],[163,88],[188,95],[206,81],[223,98],[249,86],[268,99],[291,91],[320,100],[343,81],[366,87],[414,102]],'#8fa49d',drift*.3);
 ridge(c,[[-30,113],[2,102],[27,111],[51,91],[63,98],[80,96],[106,84],[130,98],[154,108],[177,98],[199,105],[218,92],[246,105],[279,100],[302,108],[331,96],[349,101],[374,94],[414,111]],'#68877f',drift*.6);
 // Individual sunlit planes: broad, sparse highlights follow the ridgeline.
 poly(c,[[53,92],[63,98],[70,98],[58,100],[45,103]],'#9eaca0');
 poly(c,[[98,70],[116,77],[128,91],[117,86],[111,90]],'#aab8ad');
 ridge(c,[[-30,118],[8,111],[39,115],[62,107],[84,112],[106,99],[124,113],[143,109],[173,122],[202,109],[221,113],[240,106],[269,119],[299,111],[319,117],[344,104],[366,110],[414,115]],'#446d63',drift);
 // Tiny individually varied silhouettes, silhouetted into the distant ridge instead of scattered triangles.
 for(let i=0;i<42;i++){const x=(i*19+Math.round(drift*1.3))%410-13,y=111+Math.sin(i*.63)*3,h=2+(i*7%5);rect(c,x-1,y-h,2,h+4,'#3a5c53');rect(c,x-2,y-2,4,3,'#3a5c53');}
}
function road(c,time,skin){
 rect(c,0,111,W,105,'#48654f');
 const grass=['#536e50','#647b53','#72865a','#7e8c5c'];
 for(let i=0;i<6;i++){const y=111+i*19;rect(c,0,y,W,20,grass[Math.min(3,i)]);}
 ribbon(c,0,1.14,-1.17,1.17,time,'#685d46');
 ribbon(c,0,1.14,-1.12,1.12,time,'#ae9672');
 ribbon(c,0,1.14,-1.025,1.025,time,'#c9ad7d');
 ribbon(c,0,1.14,-1.0,1.0,time,skin==='brooms'?'#857452':'#465252');
 ribbon(c,0,1.14,-.96,.96,time,skin==='brooms'?'#aa9872':'#596361');
 ribbon(c,0,1.14,-.91,-.84,time,skin==='brooms'?'#b6a47d':'#70756a');
 ribbon(c,0,1.14,.84,.91,time,skin==='brooms'?'#bba780':'#77796e');
 ribbon(c,0,1.14,-.84,-.825,time,'#c2b995');
 ribbon(c,0,1.14,.825,.84,time,'#c2b995');
 // Perspective ground lines scroll from the horizon toward the camera at a
 // common velocity. Segments grow automatically as they approach the viewer.
 for(let i=0;i<13;i++){
  const z=fract(i/13+time*.44),end=Math.min(1.12,z+.034+z*.012);
  if(z<.075)continue;
  if(skin!=='brooms')ribbon(c,z,end,-.027,.027,time,'#dcca91');
  if(skin!=='brooms')ribbon(c,z,Math.min(1.1,z+.016),-.035,.035,time,'#e5d1a3');
  const lane=(i%3-1)*.34;
  ribbon(c,z,Math.min(1.1,z+.018),lane-.015,lane+.015,time,'#70766b');
 }
 // Sparse passing shoulder tufts and wear, anchored to the same world scroll.
 for(let i=0;i<33;i++){
  const z=fract(i/33+time*.44),side=i%2?1:-1,p=rallyTitleRoadAt(z,time);
  if(z<.12)continue;
  const x=p.x+side*(p.half*1.11+2+(i%4)*4*z),y=p.y;
  rect(c,x,y-1,1+3*z,1+(i%3===0&&z>.4?1:0),'#526e45');
  if(i%4===0)rect(c,x+z*2,y-3*z,1,2*z,'#9ba269');
 }
}
function roadside(c,time){
 // One continuous fence is projected from the same shoulder as the trees.
 for(const side of [-1,1]){
  const posts=[];
  for(let i=0;i<12;i++){
   const t=fract(i/12+time*.39);if(t<.13)continue;const p=rallyTitleRoadAt(t,time),x=p.x+side*(p.half*1.13+5*t),h=3+9*t;
   posts.push({x,y:p.y,h,t});
  }
  posts.sort((a,b)=>a.t-b.t);
  for(let i=1;i<posts.length;i++){
   const a=posts[i-1],b=posts[i];if(b.t-a.t>.13)continue;
   for(const lift of [.72,.34])poly(c,[[a.x,a.y-a.h*lift],[b.x,b.y-b.h*lift],[b.x,b.y-b.h*lift+2*b.t+1],[a.x,a.y-a.h*lift+2*a.t+1]],'#c7a47a');
  }
  for(const a of posts){rect(c,a.x-(1+3*a.t)/2,a.y-a.h,1+3*a.t,a.h+1,'#5c4837');rect(c,a.x,a.y-a.h,1,a.h*.8,'#d0ad79');}
 }
 // Mid/distant and foreground clusters differ in scale/speed. All are real
 // native Rally forest sprites (mixed evergreens and round-crown woodland).
 const trees=[];
 for(let i=0;i<20;i++){
  const side=i%2?1:-1,z=fract(Math.floor(i/2)/10+time*.36+(side===1?.065:0));
  if(z<.08)continue;
  const p=rallyTitleRoadAt(z,time),x=p.x+side*(p.half*1.20+(23+9*(i%3))*z+5),y=p.y+2+z*3;
  trees.push({x,y,z,variant:i%3,size:.15+z*1.30,side});
 }
 // Further bank behind the fence: slow trees give atmospheric distance rather
 // than every layer passing at the same speed.
 for(let i=0;i<18;i++){
  const side=i%2?1:-1,z=fract(Math.floor(i/2)/9+time*.19+(side===1?.18:.05));if(z<.065||z>.80)continue;
  const p=rallyTitleRoadAt(z,time),x=p.x+side*(p.half*1.86+24+14*(i%3)),y=p.y-5;
  trees.push({x,y,z:z-.06,variant:(i+1)%3,size:.12+z*.81,side});
 }
 for(const t of trees.sort((a,b)=>a.z-b.z)){
  if(t.x<-42||t.x>W+42)continue;
  drawRallyTree(c,{size:t.size,variant:t.variant},null,{terrain:'forest',x:t.x,y:t.y,zoom:1,ys:.78,time});
 }
}
function racers(c,atlas,drawCar,time){
 for(const a of rallyTitleRacers(time)){
  // Dust/silt rides behind the moving vehicle (opposite road tangent), not
  // always screen-left. Subtle on the paved road and anchored to tires.
  const dx=Math.sin(a.heading),dy=-Math.cos(a.heading),crossX=-dy,crossY=dx;
  for(let i=0;i<5;i++){
   const life=fract(time*2.8+i*.19),side=i%2?1:-1;
   const x=a.x-dx*(13+22*life)*a.scale+crossX*side*(4+6*life)*a.scale;
   const y=a.y-dy*(10+19*life)*a.scale+crossY*side*(3+4*life)*a.scale;
   c.save();c.globalAlpha=(1-life)*.26;rect(c,x,y,2+life*3,1+life*2,'#c5baa0');c.restore();
  }
  // Match each sprite's actual ground-plane anchor; dark core under tires
  // and lighter diffuse shadow avoid the old wide floating rectangles.
  ellipse(c,a.x+1,a.y+3,11*a.scale,4.5*a.scale,'#3442428f');
  ellipse(c,a.x,a.y+1,7.5*a.scale,2.5*a.scale,'#2a3538ad');
  drawCar(c,atlas,a);
 }
}
export function rallyTitleFlagMesh(x,y,side,time){
 // Fixed pole seam; downstream edge flaps with amplitude increasing away
 // from the pole. Every checker follows the exact same warped cloth mesh.
 const rows=[];
 for(let r=0;r<=4;r++){
  const row=[];
  for(let col=0;col<=7;col++){
   const u=col/7,v=r/4,wave=(Math.sin(time*7-u*9.1)*3.5+Math.sin(time*11-u*5.1)*.9)*u;
   row.push([x+side*(col*5.5-Math.sin(time*5.8-u*7.2)*u*2.6),y+r*5+wave+(v-.5)*Math.cos(time*7-u*8.3)*u*2]);
  }
  rows.push(row);
 }
 return rows;
}
function flag(c,x,y,side,time){
 const mesh=rallyTitleFlagMesh(x,y,side,time);
 rect(c,x-1,y-5,3,39,'#523d32');rect(c,x,y-5,1,39,'#e2bd82');rect(c,x-2,y-7,5,3,'#f3d49a');
 poly(c,[...mesh[0],...mesh[4].slice().reverse()],'#203438');
 for(let r=0;r<4;r++)for(let col=0;col<7;col++){
  const light=(Math.cos(time*7-col*1.3)+1)/2,white=(r+col)%2===0;
  const color=white?(light>.65?'#f6e7bc':light>.3?'#d5d6b4':'#b0bba8'):(light>.65?'#4d625c':'#263f41');
  poly(c,[mesh[r][col],mesh[r][col+1],mesh[r+1][col+1],mesh[r+1][col]],color);
 }
 rect(c,x-1,y,2,21,'#c9a16a');
}
export function drawRallyOpening(c,{atlas,drawCar,text,stage='intro',circuit=false,time=0,skin='cars'}){
 c.save();c.imageSmoothingEnabled=false;
 const txt=(s,x,y,k='#ffe8b4',z=1,align='center')=>text(c,s,x,y,k,z,align);
 const r=(x,y,w,h,k)=>rect(c,x,y,w,h,k);
 sky(c,time);road(c,time,skin);roadside(c,time);racers(c,atlas,drawCar,time);
 // Dark arcade masthead is purposefully isolated from the moving scenic
 // art. The real native title-selector buttons remain mounted below.
 r(0,0,W,49,'#193438');r(0,46,W,2,'#b99563');r(0,48,W,1,'#304c4a');
 r(0,0,W,3,'#274a4a');r(4,4,W-8,1,'#3b5751');
 flag(c,23,12,1,time);flag(c,361,12,-1,time+.65);
 txt('WILDBOUND',193,9,'#11282a',3);txt('WILDBOUND',192,8,'#f9d990',3);
 txt(skin==='brooms'?'BROOMSTICK RALLY':'RALLY',193,34,'#bd7850',skin==='brooms'?1:2);txt(skin==='brooms'?'BROOMSTICK RALLY':'RALLY',192,33,'#fff0b8',skin==='brooms'?1:2);
 function card(x,y,w,h,label,sub,active){r(x,y,w,h,'#1b2b2b');r(x+1,y+1,w-2,h-2,active?'#f8daa0':'#947e5b');r(x+2,y+2,w-4,h-4,active?'#3a6251':'#263e3a');r(x+4,y+3,w-8,1,active?'#b1d29b':'#536857');txt(label,x+w/2,y+6,active?'#ffe7af':'#d1d8bb',1);if(sub)txt(sub,x+w/2,y+16,active?'#d8edc0':'#adbda9',1);}
 if(stage==='intro'){r(0,203,W,13,'#172e2d');txt('FOREST / BEACH / DESERT',192,206,'#eee4bc');}
 else{r(0,68,W,84,'#253d38');r(6,72,W-12,1,'#b69f75');txt('CHOOSE YOUR RACE FORMAT',192,82,'#ffe1a1',2);card(26,108,156,33,'SINGLE RACE','CHOOSE ANY COURSE',!circuit);card(202,108,156,33,'3-RACE CIRCUIT','COMBINED POINTS',circuit);card(129,161,126,26,'CONTINUE',null,true);r(0,203,W,13,'#172e2d');txt('LEFT / RIGHT FORMAT   A CONTINUE',192,206,'#eee4bc');}
 c.restore();
}
