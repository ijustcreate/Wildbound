import {block as b,shape,line} from './diagon-shop-brush.mjs';
import {drawRavenPose} from './raven-art.mjs';
import {edge,castaway,cache,ring,ladder,ownsRing,pool} from './skull-cove.mjs';

const hash=i=>Math.abs(Math.sin(i*124.17+83.42)*8771)%1;
function rock(c,x,y,r){
 const seed=Math.floor(x+31*y),skew=hash(seed)-.5;
 c.save();c.translate(x,y);c.transform(hash(seed+5)<.5?-1:1,0,skew*.45,.7+hash(seed+3)*.58,0,0);x=y=0;
 const poly=(ink,points)=>shape(c,ink,points.map(([u,v])=>[x+u*r,y+v*r]));
 poly('#111c27',[[-1,0],[-.79,-.87],[-.32,-1.24],[.47,-1.17],[.94,-.63],[1,.06],[.23,.3],[-.64,.18]]);
 poly('#293947',[[-.94,-.06],[-.74,-.86],[.35,-1],[.85,-.61],[.65,.09],[-.55,.13]]);
 poly('#42535b',[[-.81,-.66],[-.67,-1],[-.3,-1.19],[.46,-1.12],[.78,-.7],[.21,-.51]]);
 poly('#62716e',[[-.74,-.88],[-.29,-1.19],[.43,-1.12],[-.34,-1.03]]);
 poly('#364352',[[-.43,.09],[-.18,-.44],[.31,-.53],[.54,-.15],[.1,.08]]);
 for(let k=0;k<r/3;k++){
  const a=r*(hash(seed+k)-.5),d=-r*hash(seed+k*3);
  b(c,a,d,2+hash(k)*7,2,k%3?'#80949733':'#101d2e55');
 }
 c.restore();
}
let ground;
function floor(){
 const image=document.createElement('canvas');image.width=1120;image.height=900;
 const c=image.getContext('2d');c.translate(-7440,-4820);
 for(const [x,y,w,h,k] of [[8000,5335,473,350,'#293a42'],[8000,5335,458,338,'#645b53'],[8000,5335,440,327,'#88735c'],[8045,5200,285,192,'#ab936e'],[8045,5200,273,181,'#8bbbb0'],[8045,5200,267,176,'#407e82'],[8045,5200,245,158,'#285a6a'],[8045,5200,206,139,'#1a4057'],[8045,5200,137,94,'#132e47']]){
  shape(c,k,Array.from({length:150},(_,i)=>{const a=i*Math.PI/75;return [x+w*Math.cos(a)*edge(a),y+h*Math.sin(a)*edge(a)];}));
 }
 for(let i=0;i<3600;i++){
  const x=7500+hash(i)*1000,y=4960+hash(i+98)*735,u=(x-8000)/473,v=(y-5335)/350;
  if(Math.hypot(u,v)>edge(Math.atan2(v,u)))continue;
  b(c,x,y,2+hash(i+5)*6,2,pool(x,y)<1?'#b4e8dc23':i%3?'#e0bf892e':'#49363644');
 }
 for(let i=0;i<105;i++){
  const a=i*Math.PI*2/105,r=edge(a);
  rock(c,8000+477*Math.cos(a)*r,5335+359*Math.sin(a)*r,34+hash(i*37)*47);
 }
 for(let i=0;i<127;i++){
  const a=hash(i)*6.28;
  if(Math.sin(a)>.65&&Math.cos(a)>-.4)continue;
  if(hash(i+5)<.58)continue;
  rock(c,8045+Math.cos(a)*edge(a)*275,5200+Math.sin(a)*edge(a)*184,4+hash(i+5)*10);
 }
 rock(c,castaway.x-52,castaway.y-23,44);rock(c,castaway.x,castaway.y,68);
 for(let i=0;i<120;i++){
  const a=i*.3,r=edge(a)*(.85+.13*hash(i)),x=8000+470*r*Math.cos(a),y=5335+343*r*Math.sin(a);
  if(Math.abs(x-8000)<60&&y>5500)continue;
  rock(c,x,y,6+hash(i+7)*24);
  if(i%3)continue;
  for(let j=0;j<8;j++){
   const u=x-15+hash(j*i)*32,v=y+hash(i+j)*12,h=7+hash(i+7*j)*18;
   line(c,'#2a4746',u,v,u-2,v-h,3);b(c,u-4,v-h,6,4,'#608775');b(c,u-3,v-h,3,2,'#9fbea0');
  }
 }
 for(let i=0;i<36;i++){
  const x=7690+hash(i)*626,y=4970+hash(i*4)*64;
  shape(c,'#172433',[[x-12,y-22],[x+10,y-31],[x+3,y+hash(i+6)*56]]);
 }
 return image;
}
function steps(c,x,y){
 for(let j=0;j<5;j++){
  const u=x-35+j*16;
  rock(c,u,y+11+(j%2)*7,12);
 }
 b(c,x-22,y-7,44,24,'#121e27');
 for(const side of [-17,13]){
  b(c,x+side,y-39,5,54,'#513526');b(c,x+side,y-40,3,52,'#c59661');
 }
 for(let j=-35;j<=14;j+=9){
  b(c,x-14,y+j,28,5,'#6b4330');b(c,x-14,y+j,28,2,'#dfae72');
 }
}
export function drawCoveLadder(c,visible){if(visible(ladder,70))steps(c,ladder.x,ladder.y+26);}
// Integrate the eleven joints at a fixed rate so the same pose can be
// sampled from either split-screen camera or after a checkpoint reload.
let collapse;
function boneFrames(){
 const points=[[0,-55],[0,-44],[-3,-19],[-18,-23],[-21,-11],[18,-23],[21,-11],[-12,-7],[-18,4],[12,-7],[18,4]];
 const previous=points.map(([x,y],i)=>[x-(i===0?1.9:i===1?1.35:i<7?.65:-.4),y]);
 const links=[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10],[3,5],[7,9]];
 const lengths=links.map(([i,j])=>Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1]));
 const frames=[];
 for(let f=0;f<96;f++){
  frames.push(points.map(([x,y])=>[Math.round(x),Math.round(y)]));
  points.forEach(([x,y],i)=>{
   const [u,v]=previous[i];
   previous[i]=[x,y];points[i]=[x+(x-u)*.985,y+(y-v)*.989+.22];
  });
  for(let k=0;k<7;k++){
   links.forEach(([i,j],n)=>{
    const a=points[i],b=points[j],x=a[0]-b[0],y=a[1]-b[1];
    const correction=.5*(1-lengths[n]/Math.max(.001,Math.hypot(x,y)));
    a[0]-=x*correction;a[1]-=y*correction;b[0]+=x*correction;b[1]+=y*correction;
   });
   points.forEach((q,i)=>{
    const floor=[13,18,20,10,13,28,30,13,14,27,29][i];
    if(q[1]<=floor)return;
    previous[i][0]+=(q[0]-previous[i][0])*.25;
    previous[i][1]=floor+Math.max(0,floor-previous[i][1])*.28;
    q[1]=floor;
   });
  }
 }
 return frames;
}
function prisoner(c,t,age){
 const loose=age>=0;
 c.save();c.translate(castaway.x,castaway.y);
 const pose=(collapse??=boneFrames())[Math.min(95,Math.max(0,Math.floor(age*60)))];
 function bone([x,y],[u,v]){
  line(c,'#44372f',x,y,u,v,5);line(c,'#d7c7a1',x,y,u,v,3);
  b(c,u-2,v-2,4,4,'#f9e7b9');
 }
 const [[x,y],neck,hip]=pose;
 bone(hip,neck);bone(neck,[x,y]);
 const dx=(hip[0]-neck[0])/25,dy=(hip[1]-neck[1])/25;
 for(let i=0;i<2;i++){
  const s=i?1:-1,arm=3+i*2,leg=7+i*2;
  bone(neck,pose[arm]);bone(pose[arm],pose[arm+1]);
  bone(hip,pose[leg]);bone(pose[leg],pose[leg+1]);
  for(let j=0;j<4;j++){
   const u=neck[0]+dx*(4+j*5),v=neck[1]+dy*(4+j*5);
   bone([u,v],[u+s*dy*(10-j),v-s*dx*(10-j)]);
  }
 }
 b(c,x-8,y-6,16,12,'#e2d3ae');b(c,x-5,y+6,10,4,'#cdbd9a');
 for(const k of [-6,2])b(c,x+k,y-1,5,5,'#332e2d');
 b(c,x-1,y+4,2,2,'#5d5145');
 shape(c,'#212032',[[x-15,y-12],[x-6,y-9],[x,y-16],[x+6,y-10],[x+16,y-14],[x+10,y-4],[x-10,y-4]]);
 b(c,x-10,y-6,20,2,'#d19745');
 if(!loose){
  line(c,'#31252b',-5,-30,32,-49,7);line(c,'#c1d5d6',-5,-31,21,-44,4);
  line(c,'#fff6de',-4,-32,19,-44,1);line(c,'#dba54f',14,-51,23,-36,4);
  b(c,30,-53,6,6,'#fac658');
 }
 if(age<3){
  c.save();const f=Math.max(0,age);
  c.translate(2+f*f*117,-67-165*f+Math.sin(f*8)*5);c.scale(1.12,1.12);
  drawRavenPose(c,{kind:'gull',faceX:1,faceY:loose?-.4:.3,hp:1,moving:loose},t);c.restore();
 }
 c.restore();
}
export function drawCove(c,g){
 const t=g.trainTest.time,state=g.trainTest.cove;
 b(c,6300,3500,3500,3100,'#0d1621');c.drawImage(ground??=floor(),7440,4820);
 for(const [x,y,w] of [[7915,5096,36],[7970,5069,18],[8212,5105,29]]){
  for(let n=-2;n<=2;n++)rock(c,x+n*w*.45,y-85+hash(n)*5,w*.76);
  rock(c,x,y-104,w*1.52);
  b(c,x-w,y-110,w*2,10,'#91d3d2');
  for(let j=-w;j<w;j+=4){
   const h=103+hash(j)*7;
   b(c,x+j,y-h,4,h,j%8?'#6aa9b7be':'#487d97cb');
   b(c,x+j,y-h+(hash(j)*103+t*137)%101,3,18,'#c3f9f6aa');
   const age=(t*1.7+hash(j))%1;
   b(c,x+j*1.38,y-26*age*(1-age),9,3+hash(j)*6,'#c9f6eb');
   b(c,x+j*1.5,y+6+age*9,8,2,'#9ddcd6aa');
  }
 }
 for(let i=0;i<13;i++){
  const a=t*.49+i*1.9,x=8045+Math.sin(a)*(106+i*7),y=5200+Math.sin(2*a+i)*100,s=Math.cos(a)>0?1:-1;
  b(c,x-7,y,14,5,'#112a3e');b(c,x-5,y,11,2,i%3?'#67969a':'#d49862');
  b(c,x-9*s,y-1+Math.sin(t*10),4,6,'#528288');b(c,x+5*s,y,2,2,'#ffe8ad');
 }
 for(let i=0;i<68;i++){
  const x=7650+hash(i)*700+Math.sin(t+i)*10,y=5600-((hash(i+71)*530+t*11)%530);
  b(c,x,y,2,2,i%3?'#d7ffeb85':'#f5c47b');
 }
 const shade=c.createRadialGradient(8020,5300,125,8020,5300,497);
 shade.addColorStop(0,'#23426500');shade.addColorStop(.71,'#10253948');shade.addColorStop(1,'#020817dc');
 c.fillStyle=shade;c.fillRect(7410,4770,1180,1100);
 const wx=8000+Math.sin(t*.31+g.seed)*217,wy=5334+Math.cos(t*.65)*70;
 for(let j=6;j>0;j--)b(c,wx-j*2,wy-j*2,4*j,4*j,j===1?'#efffff':'#5cf7d423');
 if(!ownsRing(g)){
  for(let i=10;i>0;i--)b(c,ring.x-i*2,ring.y-i,4*i,i*2,'#ffd9660b');
  const r=7+Math.round(3*Math.sin(t*5));
  b(c,ring.x-r,ring.y,2*r+1,2,'#f9df85');b(c,ring.x,ring.y-r,2,2*r+1,'#fffad7');
  b(c,ring.x+6,ring.y-6,2,2,'#ffe492');
 }
 for(const s of [-1,1])line(c,state?.dug?'#574838':'#ae4430',cache.x+s*11,cache.y-7,cache.x-s*11,cache.y+7,4);
 if(state?.dug)b(c,cache.x-13,cache.y-5,26,11,'#4b382c');
 prisoner(c,t,state?.freedAt==null?-1:t-state.freedAt);steps(c,8000,5600);
}
