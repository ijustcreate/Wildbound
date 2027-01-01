// Bubble Burrow spider: surface silk and readable, committed vertical attacks.
// The original ledge-perimeter crawl is preserved. No extra collision damage,
// jump interception or score logic; the cabinet still owns all body contacts.
export const BUBBLE_WEB_LIMIT=32,BUBBLE_WEB_LIFE=5.5,BUBBLE_WEB_SLOW=.62;
export const BUBBLE_SPIDER_TELL=.48,BUBBLE_SPIDER_RAPPEL_SPEED=52,BUBBLE_SPIDER_STRIKE_SPEED=142;
const T=10,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x)=>Number.isFinite(x);
const samePos=(a,b)=>Math.abs(a.x-b.x)<9&&Math.abs(a.y-b.y)<5;
export function tickBubbleWebs(webs,dt){for(const w of webs)w.t-=dt;return webs.filter(w=>w.t>0);}
function surfacePoint(p,x,y,side){
 if(side===0||side===2)return {x:clamp(Math.round(x/6)*6,p.x+Math.min(6,p.w/2),p.x+p.w-Math.min(6,p.w/2)),y:p.y+(side===2?T:0)};
 return {x:side===1?p.x+p.w:p.x,y:clamp(Math.round(y),p.y+2,p.y+T-2)};
}
function leaveWeb(webs,e,platform,index,fx,fy,side,dt){
 e.webWait=Math.max(0,(e.webWait||0)-dt);
 if(e.webWait>0||platform.y>=199&&side!==0)return;
 const pos=surfacePoint(platform,fx,fy,side);
 if(pos.y>207||pos.y<28||pos.x<16||pos.x>368)return;
 const existing=webs.find(w=>w.owner===e.uid&&w.platform===index&&w.side===side&&samePos(w,pos));
 if(existing){existing.t=BUBBLE_WEB_LIFE;e.webWait=.4;return;}
 // Bounded active silk, spaced by the movement cadence rather than each tick.
 if(webs.length>=BUBBLE_WEB_LIMIT)webs.shift();
 webs.push({...pos,side,owner:e.uid,platform:index,t:BUBBLE_WEB_LIFE});e.webWait=.4;
}
function touchingWeb(p,w){
 if(w.side===0)return Math.abs(p.x-w.x)<=p.hw+7&&p.y>=w.y-3&&p.y<=w.y+5;
 if(w.side===2)return Math.abs(p.x-w.x)<=p.hw+7&&p.y> w.y-2&&p.y-p.h<=w.y+5;
 return Math.abs(p.x-w.x)<=p.hw+4&&p.y>w.y-6&&p.y-p.h<w.y+6;
}
export function bubbleWebMovementFactor(p,webs){return webs.some(w=>w.t>0&&touchingWeb(p,w))?BUBBLE_WEB_SLOW:1;}
export function clearBubbleSpiderMotion(e,cooldown=1.8){if(e.id!=='spider')return;delete e.spiderMotion;delete e.spiderDrop;delete e.dropY;delete e.crawl;e.crawlAngle=0;e.spiderCooldown=Math.max(e.spiderCooldown||0,cooldown);e.spiderUnderside=0;}
function lowerPlatform(platforms,x,from,index){
 let best=null;
 for(let i=0;i<platforms.length;i++){const p=platforms[i];if(i===index||p.y<=from+6||p.y>199||x<p.x+2||x>p.x+p.w-2)continue;if(!best||p.y<best.y)best={index:i,y:p.y};}
 return best;
}
function arm(e,from,index,target,aimed){
 e.spiderMotion={phase:'tell',ax:e.x,ay:from,targetY:target.y,source:index,targetIndex:target.index,elapsed:0,aimed};
 e.spiderUnderside=0;e.vy=0;e.grounded=false;e.crawlAngle=Math.PI;e.spiderCooldown=2.7;
}
function runMotion(e,dt,platforms,footMove){
 const m=e.spiderMotion;
 if(!m)return false;
 const target=platforms[m.targetIndex];
 if(!target||target.y!==m.targetY||e.x<target.x+1||e.x>target.x+target.w-1||e.y>m.targetY+.5){clearBubbleSpiderMotion(e);footMove(e,dt,platforms);return true;}
 m.elapsed+=dt;
 if(m.phase==='tell'){
  // A full 0.48 s cue, stationary on ceiling, target lane locked. The player
  // has a fair chance to leave the lane before a vertical strike.
  if(m.elapsed<BUBBLE_SPIDER_TELL)return true;
  m.phase=m.aimed?'strike':'rappel';m.elapsed=0;e.crawl=null;e.crawlAngle=e.dir>0?Math.PI/2:-Math.PI/2;
  return true;
 }
 const speed=m.phase==='strike'?BUBBLE_SPIDER_STRIKE_SPEED:BUBBLE_SPIDER_RAPPEL_SPEED;
 e.x=m.ax;e.vy=speed;e.grounded=false;e.y=Math.min(m.targetY,e.y+speed*dt);
 if(e.y>=m.targetY){e.y=m.targetY;e.vy=0;e.grounded=true;clearBubbleSpiderMotion(e,2.3);}
 return true;
}
/** Crawler surface coords exactly match existing 10px ledge depth. The floor
 * has no lower arena, so it patrols its walkable top instead of disappearing
 * behind the bottom HUD. Upper ledges retain four-surface crawling. */
export function moveBubbleSpider(e,dt,speed,{player,platforms,webs,support,footMove}){
 e.spiderCooldown=Math.max(0,(e.spiderCooldown||0)-dt);
 if(runMotion(e,dt,platforms,footMove))return;
 if(!e.crawl||!platforms[e.crawl.index]){
  const q=support(e);
  if(!q){e.crawlAngle=0;e.spiderUnderside=0;footMove(e,dt,platforms);return;}
  e.crawl={index:platforms.indexOf(q),s:clamp(e.x-q.x,0,q.w)};
 }
 const index=e.crawl.index,q=platforms[index],d=T,total=2*(q.w+d),r=Math.max(4,e.h*.5);
 if(q.y>=199){
  const lo=Math.min(e.hw,q.w/2),hi=q.w-lo;
  let t=clamp(e.crawl.s,lo,hi)+speed*dt*e.dir;
  if(t<lo||t>hi){t=clamp(t,lo,hi);e.dir=-e.dir;}
  e.crawl.s=t;e.x=q.x+t;e.y=q.y;e.crawlAngle=0;e.grounded=true;e.vy=0;e.spiderUnderside=0;
  leaveWeb(webs,e,q,index,e.x,q.y,0,dt);return;
 }
 const t=e.crawl.s=((e.crawl.s+speed*dt*e.dir)%total+total)%total;
 let fx,fy,angle,side;
 if(t<=q.w){fx=q.x+t;fy=q.y;angle=0;side=0;}
 else if(t<=q.w+d){fx=q.x+q.w;fy=q.y+t-q.w;angle=Math.PI/2;side=1;}
 else if(t<=2*q.w+d){fx=q.x+q.w-(t-q.w-d);fy=q.y+d;angle=Math.PI;side=2;}
 else{fx=q.x;fy=q.y+d-(t-2*q.w-d);angle=-Math.PI/2;side=3;}
 let eased=angle;
 for(const [corner,before]of [[0,-Math.PI/2],[q.w,0],[q.w+d,Math.PI/2],[2*q.w+d,Math.PI]]) {
  const delta=((t-corner+total*.5)%total+total)%total-total*.5;if(Math.abs(delta)<3){eased=before+(delta+3)/6*Math.PI/2;break;}
 }
 e.x=fx+Math.sin(eased)*r;e.y=fy-Math.cos(eased)*r+r;e.crawlAngle=eased;e.grounded=side===0;e.vy=0;
 leaveWeb(webs,e,q,index,fx,fy,side,dt);
 if(side!==2){e.spiderUnderside=0;return;}
 e.spiderUnderside=(e.spiderUnderside||0)+dt;
 // Do not drop from a corner while the body is still turning. Every descent
 // locks a real lower platform and is blocked by the nearest intervening one.
 if(Math.abs(eased-Math.PI)>.35||e.spiderCooldown>0)return;
 const target=lowerPlatform(platforms,e.x,e.y,index);if(!target)return;
 const aimed=player&&Math.abs(player.x-e.x)<=15&&player.y-player.h>e.y+7&&player.y<=target.y+2&&player.y-e.y<=95&&player.inv<=0;
 if(aimed||e.spiderUnderside>=.95)arm(e,fy,index,target,!!aimed);
}
export function restoreBubbleSpiderEnemy(e,platforms){
 if(e.id!=='spider')return;
 e.spiderCooldown=clamp(finite(e.spiderCooldown)?e.spiderCooldown:0,0,4);e.spiderUnderside=clamp(finite(e.spiderUnderside)?e.spiderUnderside:0,0,2);e.webWait=clamp(finite(e.webWait)?e.webWait:0,0,.5);
 if(e.status!=='active'||e.escapeFall){clearBubbleSpiderMotion(e);return;}
 const m=e.spiderMotion;
 if(m){
  const source=platforms[m.source],target=platforms[m.targetIndex];
  if(!['tell','rappel','strike'].includes(m.phase)||!source||!target||!finite(m.ax)||!finite(m.ay)||!finite(m.elapsed)||typeof m.aimed!=='boolean'||m.ax<15||m.ax>370||Math.abs(m.ax-e.x)>1||m.ay!==source.y+T||target.y!==m.targetY||target.y<=e.y-1||m.elapsed<0||m.elapsed>5||lowerPlatform(platforms,e.x,m.phase==='tell'?e.y:m.ay+e.h,m.source)?.index!==m.targetIndex){clearBubbleSpiderMotion(e);}
  return;
 }
 // Legacy Bubble Burrow already stored a raw spiderDrop. Keep its visible
 // location and use a real next lower ledge instead of pulling it to spawn.
 if(e.spiderDrop){const anchor=e.spiderDrop,index=platforms.findIndex(p=>finite(anchor.x)&&finite(anchor.y)&&Math.abs(p.y+T-anchor.y)<1&&anchor.x>=p.x-2&&anchor.x<=p.x+p.w+2),target=lowerPlatform(platforms,e.x,e.y,index);
  delete e.spiderDrop;delete e.dropY;delete e.crawl;
  if(index>=0&&target){e.spiderMotion={phase:'rappel',ax:e.x,ay:platforms[index].y+T,source:index,targetY:target.y,targetIndex:target.index,elapsed:0,aimed:false};e.crawlAngle=e.dir>0?Math.PI/2:-Math.PI/2;}
  else{e.crawlAngle=0;e.grounded=false;}}
}
export function restoreBubbleWebs(data,platforms,enemies){
 if(!Array.isArray(data))return [];
 const owners=new Set(enemies.filter(e=>e.id==='spider').map(e=>e.uid)),safe=[];
 for(const w of data.slice(0,BUBBLE_WEB_LIMIT)){
  if(!w||!owners.has(w.owner)||!Number.isInteger(w.platform)||!platforms[w.platform]||!Number.isInteger(w.side)||w.side<0||w.side>3||!finite(w.x)||!finite(w.y)||!finite(w.t)||w.t<=0||w.t>BUBBLE_WEB_LIFE)continue;
  const p=platforms[w.platform],pos=surfacePoint(p,w.x,w.y,w.side);
  if(Math.abs(pos.x-w.x)>3.1||Math.abs(pos.y-w.y)>1||w.y<28||w.y>207||w.x<16||w.x>368)continue;
  const duplicate=safe.find(v=>v.owner===w.owner&&v.platform===w.platform&&v.side===w.side&&samePos(v,pos));
  if(duplicate)duplicate.t=Math.max(duplicate.t,w.t);else safe.push({...pos,owner:w.owner,platform:w.platform,side:w.side,t:w.t});
 }
 return safe;
}
const pixel=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function silk(c,a,b,color){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let i=0;i<=n;i++)pixel(c,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,1,1,color);}
const normals=[[0,-1],[1,0],[0,1],[-1,0]];
export function drawBubbleWebs(c,webs,platforms){
 c.save();
 for(const w of webs){const p=platforms[w.platform];if(!p)continue;c.globalAlpha=clamp(w.t,0,1)*.85;const [nx,ny]=normals[w.side],tx=ny,ty=-nx,pt=(a,b)=>({x:w.x+tx*a+nx*b,y:w.y+ty*a+ny*b}),along=w.side%2===0?6:4;
  silk(c,pt(-along,0),pt(along,0),'#a8c6c5');silk(c,pt(-along+1,3),pt(along-1,3),'#dce8df');
  for(let i=-along+1;i<along;i+=4)silk(c,pt(i,0),pt(i+1,3),'#c7dad4');
  // At a real ending ledge edge, fan a few fibers into the corner.
  if(w.side%2===0)for(const dir of [-1,1]){const edge=dir<0?p.x:p.x+p.w;if(Math.abs(w.x-edge)>8)continue;const a={x:edge,y:w.y},b={x:edge-dir*7,y:w.y+ny*4};silk(c,a,b,'#e5ece2');}
 }
 c.restore();
}
export function drawBubbleSpiderThread(c,e,clock){
 const m=e.spiderMotion;if(!m)return;const x=Math.round(m.ax),ay=Math.round(m.ay),body=Math.round(e.y-e.h*.58);
 c.save();pixel(c,x-1,ay,3,2,'#6b8389');pixel(c,x,ay,1,Math.max(1,body-ay),'#d7e7e0');
 if(m.phase==='tell'){
  if(m.aimed){pixel(c,x-1,body-12,3,7,'#f5cb88');pixel(c,x-1,body-3,3,2,'#ffefb6');
    c.globalAlpha=.55+Math.sin(clock*12)*.15;for(let y=body+12;y<m.targetY-4;y+=7)pixel(c,x,y,1,2,'#e8c98d');pixel(c,x-4,m.targetY-1,9,1,'#e8c98d');}
  else {pixel(c,x-2,body+7,5,1,'#a7d5ce');pixel(c,x-1,body+9,3,1,'#d5eae0');}
 }
 c.restore();
}
