import {drawForestTree} from './forest-tree-art.mjs';
import {gazettePrint} from './quidditch-gazette.mjs';
import {drawMeadowPatch} from './meadow-art.mjs';
import {
 QUIDDITCH_PITCH,QUIDDITCH_TEAMS,QUIDDITCH_HOOPS,QUIDDITCH_TRUNK,QUIDDITCH_RETURN,QUIDDITCH_RACK,QUIDDITCH_BOARD,QUIDDITCH_SCOREBOARD,quidditchTrunkVisible,QUIDDITCH_ARENA_EDGE as arenaEdge,QUIDDITCH_BLEACHERS as bleachers,QUIDDITCH_RAILS as woodRails,QUIDDITCH_ARRIVAL_PAVING,
} from './quidditch-layout.mjs';
import {drawPitchSpectator} from './quidditch-spectators.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {block as b,shape as p,line} from './diagon-shop-brush.mjs';
import closedTrunk from '../assets/pixel-recipes/quidditch/match-trunk-closed.pixel.json' with {type:'json'};
import whistle from '../assets/pixel-recipes/quidditch/brass-whistle-portkey.pixel.json' with {type:'json'};
import quaffle from '../assets/pixel-recipes/quidditch/quaffle.pixel.json' with {type:'json'};
import bludger from '../assets/pixel-recipes/quidditch/bludger.pixel.json' with {type:'json'};
import snitch from '../assets/pixel-recipes/quidditch/golden-snitch.pixel.json' with {type:'json'};
import bulletinBoard from '../assets/pixel-recipes/quidditch/bulletin-board-concept.pixel.json' with {type:'json'};

const sprites=Object.fromEntries(Object.entries({closedTrunk,whistle,quaffle,bludger,snitch,bulletinBoard})
 .map(([id,recipe])=>[id,compilePixelRecipe(recipe)]));
const {left,right,top,bottom,cx,cy}=QUIDDITCH_PITCH;
const teamEntries=Object.entries(QUIDDITCH_TEAMS);
const outline='#534338',deep='#332d28',oak='#826344',sun='#bd9a68',ivory='#e5d6aa';
const zoneBounds={left:left-250,right:right+250,top:top-250,bottom:bottom+250};
let groundImage,groundWarmScheduled=false,bleacherCutaway;
const canopyImages=[];
const snitchTrails=new WeakMap();
const snitchTrailLife=.37,snitchTrailInterval=.023;

function noise(x,y){
 let n=Math.imul(x,0x45d9f3b)^Math.imul(y,0x27d4eb2d);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 return (n^(n>>>16))>>>0;
}

function outlinePoints(scale){return arenaEdge.map(([x,y])=>[cx+x*scale,cy+y*scale]);}

function makeSurface(width,height){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(width,height);
 return typeof document!=='undefined'?Object.assign(document.createElement('canvas'),{width,height}):null;
}

function groundEllipse(c,x,y,rx,ry,color){
 for(let dy=-ry;dy<=ry;dy++){
  const run=Math.floor(rx*Math.sqrt(1-(dy/ry)**2));
  b(c,x-run,y+dy,run*2+1,1,color);
 }
}

function chalkEllipse(c,x,y,rx,ry,color,width=2){
 for(let dy=-ry;dy<=ry;dy++){
  const outside=Math.floor(rx*Math.sqrt(1-(dy/ry)**2));
  const within=Math.abs(dy)<ry-width?Math.floor((rx-width)*Math.sqrt(1-(dy/(ry-width))**2)):0;
  if(within>0){b(c,x-outside,y+dy,outside-within+1,1,color);b(c,x+within,y+dy,outside-within+1,1,color);}
  else b(c,x-outside,y+dy,outside*2+1,1,color);
 }
}

// Cache the native summer trees before adding the holiday towns' twilight veil.
function paintForestEdge(c){
 const {left:l,right:r,top:t,bottom:d}=zoneBounds,w=r-l,h=d-t;
 b(c,l,t,w,h,'#32493c');
 for(let j=0;j<22000;j++){
  const n=noise(j,7),x=l+n%w,y=t+(n>>>14)%h;
  if(Math.abs(x-cx)<875&&Math.abs(y-cy)<510)continue;
  b(c,x,y,6+n%18,2+n%3,'#77905630');
  b(c,x+4,y-1,2,3,'#b0b76649');
 }
 // The far tree line is defocused once, never on a live gameplay frame.
 const layer=makeSurface(w,h);
 if(!layer)return;
 const pen=layer.getContext('2d');pen.translate(-l,-t);
 for(let row=t;row<d+140;row+=39)for(let col=l;col<r+40;col+=43){
  const n=noise(col,row),x=col+n%25-12,y=row+(n>>>8)%23;
  const corner=Math.abs(x-cx)>888&&Math.abs(y-cy)>535;
  if(!corner&&x>left-25&&x<right+25&&y>top+21&&y<bottom+96)continue;
  const variant=n%18;
  let tree=canopyImages[variant];
  if(!tree){
   tree=canopyImages[variant]=makeSurface(188,215);
   drawForestTree(tree.getContext('2d'),{kind:'tree',x:94,y:155,rootY:200,treeType:variant%3?'pine':'oak',
    size:76+variant*17%51,seed:variant*151,season:'summer',artSourceX:x,artSourceY:y},0,{generatedEnvironment:'forest'});
  }
  groundEllipse(pen,x+6,y,35,10,'#142b28a0');
  pen.drawImage(tree,x-94,y-200);
 }
 c.save();c.filter='blur(2.4px)';c.drawImage(layer,l,t);c.restore();
 // Feather sharp foliage into the distant layer along each of the four edges.
 pen.globalCompositeOperation='destination-in';
 for(const [x,y,u,v] of [[left,0,l,0],[right,0,r,0],[0,top,0,t],[0,bottom,0,d]]){
  const fade=pen.createLinearGradient(x,y,u,v);
  fade.addColorStop(0,'#fff');fade.addColorStop(.5,'#ffffff00');
  pen.fillStyle=fade;pen.fillRect(l,t,w,h);
 }
 c.drawImage(layer,l,t);
}

function drawVerge(c,time,visible){
 c.save();
 for(let i=0;i<120;i++){
  const sign=i%2?1:-1,offset=55+32*Math.sin(i*31.6)+9*Math.sin(time*.32+i);
  const x=i<68?left+((i>>1)+.5)*59:cx+sign*(1000+offset);
  const y=i<68?cy+sign*(710+offset):top+((i-68>>1)+.5)*55;
  if(!visible(x,y,100))continue;
  const age=(time*.19+i*.617)%1;
  c.save();c.translate(x,y);c.scale(i<68?1:.45,i<68?.45:1);
  const cloud=c.createRadialGradient(0,0,0,0,0,86);
  cloud.addColorStop(0,'#abc6dc38');cloud.addColorStop(1,'#abc6dc00');
  c.fillStyle=cloud;c.fillRect(-86,-86,172,172);c.restore();
  c.globalAlpha=Math.sin(age*Math.PI)*.9;b(c,x+Math.sin(time+i)*8,y-age*20,2,2,'#fff1b6');c.globalAlpha=1;
 }
 c.restore();
}

function paintTurf(c){
 p(c,'#405343',outlinePoints(1.075));p(c,'#526450',outlinePoints(1.045));
 p(c,'#76755b',outlinePoints(1.024));p(c,'#628063',outlinePoints(1.012));
 // Lay the running track in perspective between two narrow granite curbs.
 const outer=outlinePoints(1.068),inner=outlinePoints(1.016);
 for(let i=0;i<outer.length;i++){
  const j=(i+1)%outer.length;
  const spans=Math.ceil(Math.hypot(outer[j][0]-outer[i][0],outer[j][1]-outer[i][1])/19);
  const at=(t,f)=>[0,1].map(k=>(inner[i][k]*(1-t)+inner[j][k]*t)*(1-f)+(outer[i][k]*(1-t)+outer[j][k]*t)*f);
  for(let n=0;n<spans;n++){
   const f=n/spans,g=(n+1)/spans;
   for(const [lo,hi,shade] of [[0,.15,'#b2a682'],[.15,.82,['#786950','#766751','#82745c','#7e7158'][noise(i,n)%4]],[.82,1,'#918b70']]){
    p(c,shade,[at(f,lo),at(g,lo),at(g,hi),at(f,hi)]);
    line(c,'#302d3055',...at(f,lo),...at(f,hi),1);
    line(c,'#ffe8af50',...at(f,lo),...at(g,lo),1);
   }
  }
 }
 const turf=outlinePoints(1);
 c.save();c.beginPath();c.moveTo(...turf[0]);for(const point of turf.slice(1))c.lineTo(...point);c.closePath();c.clip();
 c.imageSmoothingEnabled=false;
 drawMeadowPatch(c,left,top,right-left,bottom-top,42);
 c.restore();
 for(let i=0;i<turf.length;i++){
  const [x,y]=turf[i],[nx,ny]=turf[(i+1)%turf.length],distance=Math.hypot(nx-x,ny-y);
  for(let offset=3;offset<distance;offset+=9){
   const n=noise(i,offset),f=offset/distance;
   const u=x+(nx-x)*f,v=y+(ny-y)*f;
   for(let j=0;j<7;j++){
    const scale=1.005+j*.01;
   b(c,cx+(u-cx)*scale+(n>>j&3),cy+(v-cy)*scale+(n>>(j+4)&3),2+(n>>j&3),1+j%2,
    j<3?'#decf9440':'#182e292f');
  }
  }
 }
}

// The midfield shapes use horizontal pixel runs. Break up the pigment while
// baking the ground so gaps show the underlying meadow.
function turfChalk(c){
 return {
  fillStyle:'',
  fillRect(x,y,w,h){
   c.fillStyle=this.fillStyle;
   for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
    const grain=noise(u,v),wear=noise(u>>2,v>>2);
    if(grain%29===0)continue;
    if((grain&31)<(wear%7===0?12:1))continue;
    c.fillRect(u,v,1,1);
    if((grain&63)===34)c.fillRect(u+1,v+1,2,1);
   }
  },
 };
}

function midfield(c,white,soft){
 chalkEllipse(c,cx,cy,191,137,soft,2);chalkEllipse(c,cx,cy,180,126,white,2);
 chalkEllipse(c,cx,cy,65,46,'#d6d6a1',2);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16;
  const point=(r,theta)=>[cx+Math.cos(theta)*r,cy+Math.sin(theta)*r*.71];
  p(c,i%4?'#f6edb252':'#fff1bd88',[point(176,a-.022),point(i%4?167:150,a),point(176,a+.022)]);
 }
 for(const sign of [-1,1])for(let i=0;i<4;i++){
  const u=cx+sign*(60+i*4),v=cy-12+i*7;
  p(c,'#ede4ae80',[[u,v],[u+sign*(84-i*11),v-24+i*5],[u+sign*(60-i*11),v-11+i*5],[u,v+4]]);
 }
}

function paintMarkings(c){
 const white='#e2dfb4',soft='#8da484',shadow='#506e51';
 const chalk=turfChalk(c);
 line(c,shadow,cx+2,cy-556,cx+2,cy+553,3);line(chalk,white,cx,cy-555,cx,cy+553,2);
 midfield(chalk,white,soft);

 for(const [team,{side,home}] of teamEntries){
  const goalX=QUIDDITCH_HOOPS.find(hoop=>hoop.team===team).x;
  const boxX=cx+side*558,end=cx+side*871;
  const pale=team==='gold'?'#cbbe90':'#c0b5d3';
  line(c,soft,boxX,cy-300,end,cy-249,2);line(c,soft,boxX,cy+300,end,cy+249,2);
  line(c,white,end,cy-249,end,cy+249,2);line(c,white,boxX,cy-300,boxX,cy-145,2);
  line(c,white,boxX,cy+145,boxX,cy+300,2);chalkEllipse(c,boxX,cy,97,145,white,2);
  for(let i=0;i<67;i++){
   const a=i*2.4,x=Math.round(boxX+97*Math.cos(a)),y=Math.round(cy+145*Math.sin(a));
   c.fillStyle=i%3?'#597838':'#779546';c.fillRect(x-1,y,3,2);
   c.fillRect(x+i%3-1,y-2,1,2);
  }
  for(const {x,y} of QUIDDITCH_HOOPS.filter(hoop=>hoop.team===team)){
   groundEllipse(c,x,y,23,15,team==='gold'?'#737e55':'#637566');chalkEllipse(c,x,y,29,19,pale,2);
   for(const dx of [-36,36])b(c,x+dx-2,y-1,5,2,pale);
  }
  for(let y=cy-360;y<=cy+360;y+=27){b(c,goalX+side*96,y,10,2,soft);b(c,goalX+side*96,y,5,1,pale);}

 }
}

function paintArrival(c){
 const y=QUIDDITCH_RETURN.y,poly=QUIDDITCH_ARRIVAL_PAVING.map(([dx,dy])=>[cx+dx,y+dy]);
 p(c,'#696858',poly.map(([x,y])=>[x,y+3]));
 p(c,'#8e8974',poly);
 c.save();c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 const tones=['#777967','#89836c','#918970','#7e7d67','#9b9176'];
 for(let py=y-108,row=0;py<bottom;py+=15,row++)for(let px=cx-196-row%2*12;px<cx+286;px+=24){
  const n=noise(px,py);p(c,tones[n%tones.length],[[px+1,py+3],[px+5,py],[px+22,py+1],[px+23,py+4],[px+23,py+13],[px+2,py+14],[px,py+11]]);
  b(c,px+5,py+1,15,1,'#dac49770');b(c,px+3,py+13,18,1,'#463d3266');
  if(n%3===0)b(c,px+5,py+3,9,1,'#aca080');
 }
 c.restore();
 // Flush perimeter edging defines the two side bays without extra pads.
 for(let i=1;i<=poly.length;i++){const a=poly[i-1],z=poly[i%poly.length];line(c,'#c4b28f',a[0],a[1],z[0],z[1],2);}
 chalkEllipse(c,QUIDDITCH_RETURN.x,y,33,19,'#d6c49a',2);
}

function paintGround(c){paintForestEdge(c);paintTurf(c);paintMarkings(c);paintArrival(c);}

function prepareGround(){
 if(!groundImage){
  const w=zoneBounds.right-zoneBounds.left,h=zoneBounds.bottom-zoneBounds.top;
  groundImage=makeSurface(w,h);
  if(groundImage){const pen=groundImage.getContext('2d');pen.translate(-zoneBounds.left,-zoneBounds.top);paintGround(pen);}
 }
}

export function warmQuidditchGround(){
 if(groundImage||groundWarmScheduled||typeof requestIdleCallback!=='function')return;
 groundWarmScheduled=true;
 requestIdleCallback(()=>{groundWarmScheduled=false;prepareGround();});
}

export function drawQuidditchGround(c,bounds=zoneBounds){
 b(c,bounds.left-2,bounds.top-2,bounds.right-bounds.left+4,bounds.bottom-bounds.top+4,'#0d1124');
 prepareGround();
 if(groundImage)c.drawImage(groundImage,zoneBounds.left,zoneBounds.top);
 else paintGround(c);
}

// Composited after the grandstands and verge. All four broad gradients
// converge to the very same exterior color; the cached rectangular image
// ends well inside fully opaque fog, with no contrasting hard boundary.
export function drawQuidditchEdgeFade(c,bounds){
 const l=bounds.left-2,t=bounds.top-2,w=bounds.right-bounds.left+4,h=bounds.bottom-bounds.top+4;
 for(const [x,y,u,v,visible] of [
  [left+35,0,left-210,0,bounds.left<left+35],
  [right-35,0,right+210,0,bounds.right>right-35],
  [0,top+35,0,top-210,bounds.top<top+35],
  [0,bottom-35,0,bottom+210,bounds.bottom>bottom-35]
 ]){
  if(!visible)continue;
  const fade=c.createLinearGradient(x,y,u,v);
  for(const [at,alpha] of [[0,0],[.15,.06],[.32,.23],[.5,.54],[.68,.79],[.84,.95],[1,1]])fade.addColorStop(at,'rgba(13,17,36,'+alpha+')');
  c.fillStyle=fade;c.fillRect(l,t,w,h);
 }
}
function deck(c,x,y,w){
 p(c,deep,[[x-w/2-8,y+2],[x-w/2,y-83],[x+w/2,y-83],[x+w/2+10,y+3],[x+w/2-5,y+22],[x-w/2-4,y+22]]);
 for(let row=0;row<4;row++){
  const yy=y-13-row*20,inset=row*4;
  b(c,x-w/2+inset,yy,w-inset*2,12,row%2?'#7c654e':'#947652');
  b(c,x-w/2+inset+1,yy+1,w-inset*2-2,2,sun);
  for(let px=x-w/2+inset+9;px<x+w/2-inset-4;px+=24)b(c,px,yy+3,1,8,outline);
 }
 for(const dx of [-w/2+11,-w/6,w/6,w/2-11]){
  b(c,x+dx-4,y-14,9,35,outline);b(c,x+dx-2,y-14,3,32,oak);b(c,x+dx-4,y+16,10,5,'#b4a38a');
 }
 b(c,x-w/2-2,y-5,w+4,7,outline);b(c,x-w/2,y-4,w,2,sun);
}

// Slate hips, copper flashing and steep timber gables over the seating bays.
function pavilion(c,{x,y,width:w,team,index},time){
 const gold=team==='gold',cloth=gold?'#d89033':'#8851a0',shadow=gold?'#78362b':'#412957',silk=gold?'#ffda7a':'#d9a8f6';
 const roof=['#364153','#424d63','#465670','#53617a','#424e68','#49566a'];
 const eave=y-101,peak=eave-[53,36,42,47][index%4],left=x-w/2-7,right=x+w/2+7;
 const brass='#e0ad55',glint='#ffe7a0',ink='#251f2d';
 // Hip planes taper into a ridge. Every tile shares the same light direction.
 for(let v=peak;v<eave;v++){
  const f=(eave-v)/(eave-peak),inset=Math.round(32*f+10*Math.sin(Math.PI*f));
  const a=left+inset,z=right-inset;
  b(c,a-2,v,z-a+4,1,ink);b(c,a,v,z-a,1,'#263143');
  const row=Math.floor((v-peak)/6),dy=(v-peak)%6;
  for(let u=a-5+row%2*5;u<z;u+=10){
   const start=Math.max(a,u),end=Math.min(z,u+9);
   const tone=roof[noise(Math.floor((u-a)/10),row+index)%roof.length];
   if(end>start&&dy<5)b(c,start,v,end-start,1,dy===4?'#637389':tone);
  }
  b(c,a,v,3,1,brass);b(c,z-3,v,3,1,'#916242');
  b(c,z-18,v,15,1,'#18122555');
 }
 b(c,left+28,peak-3,w-42,4,ink);b(c,left+29,peak-3,w-44,2,brass);
 b(c,left,eave,w+14,9,ink);b(c,left+1,eave,w+12,2,brass);
 for(let u=left+6;u<right-4;u+=10)b(c,u,eave+3,5,4,'#925d3f');
 for(const sign of [-1,1]){
  const u=x+sign*(w/2-7),v=eave-(index%2?42:58);
  b(c,u-10,eave-28,21,36,ink);b(c,u-8,eave-28,17,34,shadow);
  for(let j=0;j<4;j++)for(let k=0;k<2;k++)b(c,u-8+8*k,eave-27+j*8,8,8,(j+k)%2?cloth:silk);
  for(let j=0;j<30;j++){
   const span=Math.floor(1+15*(j/30)**1.6);
   b(c,u-span-1,v+j,span*2+3,1,ink);
   b(c,u-span,v+j,span,1,j%5===4?'#8290a2':'#53657b');
   b(c,u,v+j,span,1,j%5===4?'#4b5168':'#323950');
  }
  b(c,u-16,v+29,33,3,ink);b(c,u-15,v+29,31,1,brass);
  b(c,u-1,v-22,3,24,ink);b(c,u-1,v-22,1,23,brass);
  groundEllipse(c,u,v-22,2,2,glint);
  for(let k=0;k<24;k++){
   const wave=Math.round(Math.sin(time*4-k*.28+index)*k*.11),h=k<15?10:Math.ceil((24-k)*1.12);
   b(c,u+2+k,v-19+wave,1,h,k%14<7?cloth:shadow);
   b(c,u+2+k,v-19+wave,1,1,silk);
  }
 }
 const high=peak-(index===0?23:13);
 for(let j=0;j<=eave-high+6;j++){
  const span=Math.round(j*43/(eave-high+6));
  b(c,x-span-2,high+j,span*2+5,1,ink);
  b(c,x-span,high+j,span*2,1,j%5===0?'#653d32':'#4c3031');
  for(const sign of [-1,1]){
   b(c,x+sign*span-2,high+j,5,1,sign===1?'#aa6839':brass);
   b(c,x+sign*span-1,high+j,1,1,glint);
  }
 }
 b(c,x-1,high-14,3,17,brass);groundEllipse(c,x,high-14,3,3,glint);
 for(const sign of [-1,1])line(c,brass,x+sign*33,eave+5,x,eave-20,2);
 b(c,x-26,eave+3,53,4,ink);b(c,x-26,eave+3,53,1,brass);
}

function bleacher(c,fixture,time,crowd,visible){
 const {x,y,width:w,team,index}=fixture,{color,dark}=QUIDDITCH_TEAMS[team];
 p(c,'#152c29a0',[[x-w/2-18,y+2],[x-w/2+8,y-24],[x+w/2+18,y-14],[x+w/2+30,y+17],
  [x+w/2-3,y+32],[x-w/2-11,y+21]]);
 deck(c,x,y,w);
 for(const dx of [-w/2+7,w/2-7]){
  b(c,x+dx-4,y-147,7,157,deep);b(c,x+dx-2,y-143,3,151,oak);
  b(c,x+dx-4,y-107,9,4,sun);b(c,x+dx-4,y-54,9,4,sun);
 }
 const directions=[];
 const seats=Math.min(14,Math.max(3,Math.floor((w-38)/22))),spacing=Math.min(26,(w-38)/seats);
 let reaction;
 if(crowd)crowd.stats.stands++;
 for(let row=3;row>=0;row--)for(let seat=0;seat<seats;seat++){
  const n=noise(index*71+row*31+(team==='gold'?47:109),seat),xx=x+(seat-(seats-1)/2)*spacing+(row%2?4:-4),yy=y-7-row*20+n%3;
  if(!visible(xx,yy,12,32))continue;
  const side=xx<x?0:1;
  directions[side]??=crowd?.watch(fixture,side,time)??(fixture.south?4:0);
  if(reaction===undefined)reaction=crowd?.reaction(fixture)??null;
  const age=reaction?crowd.match.time-reaction.at:0;
  const delay=.07+(n%7)*.06,cheer=!!reaction&&(n+reaction.id)%5<2&&age>=delay&&age<delay+.55;
  const sway=Math.sin(time*2.6+n%97),wave=(time*.34+n%43/43)%1<.075;
  drawPitchSpectator(c,xx+(sway>.85?1:0),yy-(cheer?3:sway<-.55?1:0),directions[side],(n>>>5)%24,team,cheer||wave);
  if(crowd){crowd.stats.spectators++;if(cheer)crowd.stats.cheering++;}
 }
 pavilion(c,fixture,time);
 // Turned corner posts, braces and a cloth pennant rail.
 for(const sign of [-1,1]){
  const post=x+sign*(w/2-6);
  line(c,outline,post,y-72,post-sign*24,y-96,5);
  line(c,sun,post,y-74,post-sign*22,y-96,2);
  b(c,post-4,y-97,9,117,deep);b(c,post-3,y-96,6,112,oak);b(c,post-3,y-95,2,110,sun);
  for(const v of [-93,-89,-10,10])b(c,post-5,y+v,11,3,'#d4a659');
 }
 b(c,x-w/2,y-9,w,8,deep);b(c,x-w/2,y-8,w,5,oak);b(c,x-w/2,y-8,w,2,sun);
 for(let i=-4;i<=4;i++){
  const u=x+Math.round(i*(w-28)/9),h=i%2?11:18;
  for(let j=0;j<h;j++){
   const span=Math.min(8,h-j);
   b(c,u-span,y-6+j,span*2,1,j===h-3?ivory:i%2?dark:color);
   b(c,u,y-6+j,span,1,'#361b3238');
  }
  b(c,u-1,y-5,2,2,ivory);
 }
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++){
   const u=x+sign*(10+i*2),v=y-116-i*4;
   line(c,deep,u,v,u+sign*(13+i*2),v-3,4);line(c,ivory,u,v-1,u+sign*(13+i*2),v-4,2);
  }
 }
 groundEllipse(c,x,y-119,12,12,deep);groundEllipse(c,x,y-120,10,10,'#d69843');
 groundEllipse(c,x,y-120,8,8,'#714332');groundEllipse(c,x,y-120,6,6,'#edb94e');
 b(c,x-3,y-124,4,3,'#fff1b9');
 for(const sign of [-1,1]){
  const u=x+sign*(w/2-6);
  b(c,u-6,y-80,13,17,deep);b(c,u-4,y-78,9,12,'#c98538');
  b(c,u-3,y-77,7,8,'#ffdf84');b(c,u-2,y-76,3,6,'#fff4c3');
  b(c,u-7,y-81,15,2,sun);b(c,u-5,y-64,11,2,oak);
 }
}

function southBleacher(c,f,time,crowd,visible){
 const {x,y,width:w,team,index}=f,{dark,color}=QUIDDITCH_TEAMS[team];
 deck(c,x,y,w);
 // South spectators look north, away from the camera. The raised rear
 // wall hides their lower bodies while leaving a row of heads on the edge.
 const seats=Math.min(10,Math.max(3,Math.floor((w-34)/24))),spacing=(w-34)/seats;
 if(crowd)crowd.stats.stands++;
 const reaction=crowd?.reaction(f),age=reaction&&crowd.match.time-reaction.at;
 for(let i=0;i<seats;i++){
  const xx=x+(i-(seats-1)/2)*spacing,yy=y-78+noise(index,i)%3;
  if(!visible(xx,yy,14,31))continue;
  const cheer=!!reaction&&age>.1&&age<.65&&(i+reaction.id)%5<2;
  drawPitchSpectator(c,xx,yy-(cheer?2:0),4,noise(i,index)%24,team,cheer);
  if(crowd){crowd.stats.spectators++;if(cheer)crowd.stats.cheering++;}
 }
 pavilion(c,f,time);
 const left=x-w/2,right=x+w/2;
 // Rear structural facade: horizontal planking, oak posts, braced bays,
 // little shuttered ventilation panels and raised coping, not a front row.
 b(c,left-3,y-63,w+6,82,deep);
 for(let v=y-62,row=0;v<y+17;v+=9,row++){
  b(c,left,v,w,8,row%2?'#71533d':'#805e42');b(c,left,v,w,1,'#aa825a');
  for(let u=left+18+(row%2?13:0);u<right-2;u+=44)b(c,u,v+2,1,6,'#513f35');
 }
 b(c,left-6,y-67,w+12,7,outline);b(c,left-5,y-67,w+10,2,sun);
 for(let u=left+8;u<right;u+=Math.max(25,Math.round(w/5))){
  b(c,u-4,y-68,9,91,deep);b(c,u-2,y-66,4,86,oak);b(c,u-2,y-66,1,86,sun);
  line(c,deep,u,y+10,Math.min(right-8,u+27),y-22,4);line(c,oak,u+1,y+9,Math.min(right-7,u+27),y-22,2);
  b(c,u-6,y+16,13,6,'#b3a181');
 }
 // Low rear pennants and a colored narrow fascia identify each team.
 b(c,left-3,y-46,w+6,6,dark);b(c,left-3,y-46,w+6,1,color);
 for(let u=left+22;u<right-14;u+=42){
  b(c,u-6,y-36,12,16,deep);b(c,u-5,y-35,10,14,'#a28359');b(c,u-3,y-33,6,10,'#473c35');
  for(let v=1;v<9;v+=3)b(c,u-3,y-33+v,6,1,'#a78660');
 }
 b(c,left-4,y+12,w+8,8,outline);b(c,left-4,y+12,w+8,2,sun);
}
function paintBleacher(c,f,time,crowd,visible){
 c.save();
 const slope=f.slope||0;
 if(slope){c.translate(f.x,f.y);c.transform(1,slope,0,1,0,0);c.translate(-f.x,-f.y);}
 const see=slope?(x,y,r,up)=>visible(x,y+slope*(x-f.x),r,up):visible;
 if(f.south)southBleacher(c,f,time,crowd,see);else bleacher(c,f,time,crowd,see);
 c.restore();
}

function fence(c,x,y,to){
 b(c,x,y-1,to-x,4,'#3d5a4599');b(c,x,y-14,to-x,3,outline);b(c,x,y-13,to-x,1,sun);
 b(c,x,y-6,to-x,3,outline);b(c,x,y-5,to-x,1,oak);
 for(let xx=x;xx<to;xx+=47){b(c,xx-3,y-18,6,21,outline);b(c,xx-2,y-18,2,19,sun);b(c,xx-3,y-18,6,2,ivory);}
}

function leagueText(c,text,x,y,color,scale=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 drawPixelChatText(c,text,-pixelChatTextWidth(text)/2,0,color);c.restore();
}

function scoreboardFixture(c,match){
 const {x,y}=QUIDDITCH_SCOREBOARD;
 c.save();
 c.translate(x,y);
 groundEllipse(c,12,4,90,12,'#122b277d');
 for(const leg of [-64,64]){
  b(c,leg-9,-4,18,10,deep);b(c,leg-7,-5,14,3,'#c3b08b');
  b(c,leg-5,-75,10,73,outline);b(c,leg-4,-75,3,72,sun);
  b(c,leg-5,-16,10,4,'#ac8a54');b(c,leg-5,-10,10,2,'#4b3c33');
 }
 p(c,deep,[[-90,-80],[-76,-91],[-22,-91],[-11,-101],[11,-101],[22,-91],[76,-91],[90,-80],[90,-31],[80,-23],[-80,-23],[-90,-31]]);
 p(c,oak,[[-86,-79],[-74,-88],[-20,-88],[-9,-98],[9,-98],[20,-88],[74,-88],[86,-79],[86,-34],[78,-27],[-78,-27],[-86,-34]]);
 b(c,-78,-83,156,2,'#e1bd80');b(c,-78,-29,156,2,'#ad8958');
 p(c,'#dcbf83',[[0,-96],[5,-91],[0,-86],[-5,-91]]);
 b(c,-77,-79,154,46,'#172c2e');b(c,-1,-78,2,44,'#9b7950');
 for(const [name,{color,dark,side}] of teamEntries){
  const center=side*39;
  b(c,center-34,-75,68,12,dark);b(c,center-34,-63,68,1,color);
  leagueText(c,name.toUpperCase(),center,-73,'#fff0c9');
  leagueText(c,String(match?.scores?.[name]??0),center,-57,'#fff0c9',2.5);
 }
 c.restore();
}

function goalRing(c,hoop,front,time){
 const {x,y,z,radius}=hoop,cy=y-z,rx=Math.round(radius*.65),ry=Math.round(radius),band=5;
 for(let dy=front?0:-ry;dy<=(front?ry:-1);dy++){
  const bound=Math.floor(rx*Math.sqrt(1-(dy/ry)**2));
  const hole=Math.abs(dy)<ry-band?Math.floor((rx-band)*Math.sqrt(1-(dy/(ry-band))**2)):0;
  for(let dx=-bound;dx<=bound;dx++){
   if(Math.abs(dx)<hole)continue;
   const edge=Math.abs(dx)===bound||Math.abs(dx)===hole;
   const specular=Math.abs(dy+ry*.55)<3||Math.abs(dy-ry*.66)<2;
   const color=edge?'#654027':specular?'#fff1ae':Math.abs(dx)===bound-1?'#ffd777':
    dy<-ry*.31||dx<-rx*.55?'#f2c05e':front?'#aa6735':'#d49540';
   b(c,x+dx,cy+dy,1,1,color);
  }
 }
 if(front&&Math.floor(time*3+hoop.y/50)%6<2){b(c,x-rx+4,cy+6,2,4,'#f5d797');b(c,x-rx+3,cy+7,4,2,'#f5d797');}
}

function goalBack(c,hoop,time){
 const {x,y,z,radius,team}=hoop,{color,dark}=QUIDDITCH_TEAMS[team],end=y-z+radius-3;
 groundEllipse(c,x+18,y+3,28,9,'#4c695674');
 p(c,deep,[[x-11,y-6],[x+10,y-6],[x+15,y+1],[x+9,y+5],[x-10,y+5],[x-14,y+1]]);
 b(c,x-5,end,11,y-end+2,outline);b(c,x-3,end,4,y-end,'#ad8353');b(c,x-3,end,1,y-end,'#d7b275');
 b(c,x-8,y-11,17,3,'#d8ae72');b(c,x-8,y-7,17,3,dark);
 for(const v of [end+3,end+7,y-15]){
  b(c,x-6,v,13,3,'#663826');b(c,x-6,v,12,1,'#ffdc81');
 }
 for(let i=0;i<35;i++){
  const v=end+11+Math.round(Math.sin(time*5-i*.25)*i*.09),h=i<24?15:15-Math.abs(30-i);
  b(c,x+4+i,v-1,1,h+2,deep);
  for(let j=0;j<h;j+=5)b(c,x+4+i,v+j,1,Math.min(5,h-j),(Math.floor(i/6)+j/5)%2?dark:color);
  b(c,x+4+i,v,1,1,ivory);
 }
 goalRing(c,hoop,false,time);
}

function stand(c,x,y,team,match,time){
 const {color,dark}=QUIDDITCH_TEAMS[team];
 groundEllipse(c,x+7,y+5,33,10,'#293e386e');
 p(c,outline,[[x-20,y-5],[x-15,y-12],[x+15,y-12],[x+20,y-5],[x+17,y+4],[x-17,y+4]]);
 b(c,x-12,y-47,24,46,deep);b(c,x-10,y-44,17,42,oak);b(c,x-9,y-44,3,40,sun);b(c,x+4,y-42,6,38,'#614c42');
 b(c,x-13,y-12,26,4,sun);p(c,outline,[[x-21,y-48],[x-14,y-66],[x+14,y-66],[x+21,y-48],[x+17,y-42],[x-16,y-42]]);
 p(c,color,[[x-18,y-49],[x-12,y-62],[x+12,y-62],[x+17,y-49]]);b(c,x-15,y-47,30,4,dark);
 p(c,deep,[[x-12,y-53],[x-7,y-60],[x+7,y-60],[x+12,y-53],[x+7,y-50],[x-7,y-50]]);b(c,x-5,y-58,10,2,ivory);
 b(c,x-15,y-38,30,12,dark);leagueText(c,team.toUpperCase(),x,y-36,ivory);
 if(match?.snitch?.holderId!=null){
  for(let i=0;i<5;i++){
   const age=(time*1.05+i*.21)%1;
   b(c,x+Math.sin(age*9+i)*15,y-53-age*23,2,2,age<.45?color:ivory);
  }
 }
}

function pitchRack(c,{x,y}){
 groundEllipse(c,x+4,y+4,32,8,'#344b3c82');
 for(const dx of [-25,24]){b(c,x+dx-3,y-32,7,33,deep);b(c,x+dx-1,y-30,2,30,sun);}
 b(c,x-29,y-14,57,7,outline);b(c,x-27,y-13,54,2,sun);
 for(const [i,dx] of [-16,0,17].entries()){
  const tip=x+dx+9,y0=y-46-i*3;
  line(c,outline,x+dx-4,y-10,tip,y0,3);line(c,sun,x+dx-4,y-11,tip,y0,1);
  p(c,deep,[[x+dx-8,y-13],[x+dx-1,y-12],[x+dx+2,y+2],[x+dx-9,y+3],[x+dx-12,y+1]]);
  line(c,'#c19454',x+dx-8,y-11,x+dx-10,y+1,2);b(c,x+dx-7,y-12,9,2,'#e0ba76');
 }
}

export function drawQuidditchPortkey(c,x,y,time,{outbound=false,live=true}={}){
 drawPixelRecipe(c,sprites.whistle,time*1000,Math.round(x),Math.round(y));
 if(!live)return;
 const tones=outbound?['#e3a95d','#fff0b1']:['#c5ace9','#f1dbff'];
 for(let i=0;i<8;i++){
  const progress=(time*.85+i/8)%1,dx=Math.sin(i*2.2+progress*5)*(7+progress*22);
  c.save();c.globalAlpha=1-progress;b(c,x+dx,y-21-progress*30,i%4===0?3:2,i%4===0?3:2,tones[i%2]);c.restore();
 }
}

function trunk(c,time){
 const {x,y}=QUIDDITCH_TRUNK;
 groundEllipse(c,x+7,y+5,44,15,'#3b5b466e');
 drawPixelRecipe(c,sprites.closedTrunk,time*1000,Math.round(x),Math.round(y));
 const glint=Math.floor(time*6)%18;if(glint<3)b(c,x+glint-1,y-20,2,2,ivory);
}

function recentEffects(c,match,time,visible){
 if(!match)return;
 for(const event of match.events||[]){
  const age=match.time-event.at;
  if(age<0||age>=.68)continue;
  const launch=event.type==='open';
  if(!launch&&event.type!=='goal'&&event.type!=='snitch-caught'&&event.type!=='stagger'&&event.type!=='finish')continue;
  const x=event.x??QUIDDITCH_TRUNK.x,y=(event.y??QUIDDITCH_TRUNK.y)-(event.z||0),color=QUIDDITCH_TEAMS[event.team]?.color||'#e9d49b';
  if(!visible(x,y,79,79))continue;
  c.save();c.globalAlpha=1-age/.68;
  for(let i=0;i<12;i++){
   const direction=i*Math.PI/6,radius=8+age*(launch?134:94),dx=Math.cos(direction)*radius,dy=Math.sin(direction)*radius*.68;
   b(c,x+dx,y+dy-age*22,i%3===0?3:2,2,i%2?color:'#fbefd4');
  }
  c.restore();
 }
}

function drawLivingCupPortrait(c,time,player,animator){
 if(!player||!animator)return;
 const x=QUIDDITCH_BOARD.x,y=QUIDDITCH_BOARD.y;
 c.save();c.imageSmoothingEnabled=false;
 b(c,x-31,y-69,62,37,'#432d26');b(c,x-30,y-68,60,35,'#f3ddaa');
 b(c,x-25,y-65,50,2,'#523822');
 c.drawImage(gazettePrint(player,animator,time),x-28,y-61,56,24);
 b(c,x-26,y-36,52,1,'#694930');c.restore();
}

export function queueQuidditchPitch(c,match,time,visible,objects,crowd=null,viewBounds=null,portraitPlayer=null,animator=null){
 const add=(x,y,padX,padY,paint,depth=y)=>{if(visible(x,y,padX,padY))objects.push({depth,paint});};
 drawVerge(c,time,visible);
 for(const fixture of bleachers){
  const {x,y,width}=fixture,pad=width/2+42,extra=Math.abs(fixture.slope||0)*width/2;
  if(viewBounds&&(x-pad>viewBounds.right||x+pad<viewBounds.left||y-205-extra>viewBounds.bottom||y+33+extra<viewBounds.top))continue;
  add(x,y,pad,205+extra,()=>{
   // Tall south pavilions can obscure a player on valid ground just north
   // of their physical base. Reveal that walker without moving the collision.
   const obscures=portraitPlayer&&portraitPlayer.y<y-12&&portraitPlayer.y>y-185&&Math.abs(portraitPlayer.x-x)<width/2+12;
   if(!obscures){paintBleacher(c,fixture,time,crowd,visible);return;}
   // Composite one fully painted stand, then fade it once. Fading its
   // hundreds of overlapping pixels individually still hides the explorer.
   bleacherCutaway??=makeSurface(512,366);
   if(!bleacherCutaway){paintBleacher(c,fixture,time,crowd,visible);return;}
   const pen=bleacherCutaway.getContext('2d'),left=Math.floor(x-256),top=Math.floor(y-283);
   pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,512,366);pen.imageSmoothingEnabled=false;
   pen.translate(-left,-top);paintBleacher(pen,fixture,time,crowd,visible);
   c.save();c.globalAlpha*=.38;c.drawImage(bleacherCutaway,left,top);c.restore();
  });
 }
 for(const {y,width} of woodRails)for(const side of [-1,1]){
  const start=side<0?cx-width/2:cx+103,end=side<0?cx-103:cx+width/2;
  if(visible((start+end)/2,y,(end-start)/2+7,24))objects.push({depth:y,paint:()=>fence(c,start,y,end)});
 }
 add(QUIDDITCH_SCOREBOARD.x,QUIDDITCH_SCOREBOARD.y,105,104,()=>scoreboardFixture(c,match));
 for(const hoop of QUIDDITCH_HOOPS){
  const {x,y,z,radius}=hoop;
  add(x,y,54,z+radius+22,()=>goalBack(c,hoop,time),y-5);
  add(x,y,54,z+radius+22,()=>goalRing(c,hoop,true,time),y+6);
 }
 // Removed both redundant team-home platforms; Snitch goes to central chest.
 if(quidditchTrunkVisible(match))add(QUIDDITCH_TRUNK.x,QUIDDITCH_TRUNK.y,50,70,()=>trunk(c,time));
 add(QUIDDITCH_RACK.x,QUIDDITCH_RACK.y,39,63,()=>pitchRack(c,QUIDDITCH_RACK));
 add(QUIDDITCH_BOARD.x,QUIDDITCH_BOARD.y,68,100,()=>{
  drawPixelRecipe(c,sprites.bulletinBoard,time*1000,QUIDDITCH_BOARD.x,QUIDDITCH_BOARD.y);
  drawLivingCupPortrait(c,time,portraitPlayer,animator);
 });
 add(QUIDDITCH_RETURN.x,QUIDDITCH_RETURN.y,45,72,()=>drawQuidditchPortkey(c,QUIDDITCH_RETURN.x,QUIDDITCH_RETURN.y,time));
 objects.push({depth:bottom-3,paint:()=>recentEffects(c,match,time,visible)});
}

export function drawQuidditchBallShadow(c,kind,ball){
 if(!ball)return;
 const radius=kind==='snitch'?5:8;
 groundEllipse(c,ball.x,(ball.y||0)+1,radius,3,(ball.z||0)>46?'#34554042':'#2d483a80');
}

export function sampleQuidditchSnitchTrail(ball,time){
 if(ball.holderId!=null){snitchTrails.delete(ball);return [];}
 const x=ball.x,y=ball.y-(ball.z||0);
 let points=snitchTrails.get(ball);
 if(!points){points=[];snitchTrails.set(ball,points);}
 const last=points.at(-1),travel=last?Math.hypot(x-last.x,y-last.y):0;
 if(last&&(time<last.time||travel>86))points.length=0;
 while(points.length&&time-points[0].time>=snitchTrailLife)points.shift();
 if(!points.length||time-last.time>=snitchTrailInterval&&travel>=4)points.push({x,y,time});
 return points;
}

export function drawQuidditchSnitchTrail(c,points,time,visible,kind){
 const ink=kind==='quaffle'?'#ff7457':kind==='bludger'?'#b2a1ff':'#ffe480';
 let prev=null;
 c.save();
 for(const point of points){
  const age=time-point.time;
  if(!visible(point.x,point.y,24))continue;
  const life=1-age/snitchTrailLife;
  if(life<=0)continue;
  const x=point.x+Math.sin(point.time*31)*(1+age*10),y=point.y-age*12,size=life>.38?2:1;
  if(prev){
   c.globalAlpha=life*life*.24;
   line(c,ink,prev.x,prev.y,point.x,point.y,Math.ceil(life*7));
   c.globalAlpha=life*.8;
   line(c,ink,prev.x,prev.y,point.x,point.y,Math.ceil(life*2));
  }
  prev=point;
  c.globalAlpha=life*life*.48;b(c,x-2,y-2,4,4,ink);
  c.globalAlpha=life*.9;
  b(c,x,y,size,size,kind==='snitch'?(life>.58?'#ffe4a2':'#e2b76b'):life>.58?'#fff7d9':ink);
  if(life>.5){
   c.globalAlpha=life*.33;
   b(c,x-3,y+4,1,1,'#f5d694');
  }
 }
 c.restore();
}

export function drawQuidditchBall(c,kind,ball,time){
 if(!ball||!sprites[kind])return;
 const x=Math.round(ball.x),y=Math.round(ball.y-(ball.z||0));
 if(kind==='snitch'){
  const flap=6+Math.floor((1+Math.sin(time*27))*5);
  for(const side of [-1,1]){
   p(c,'#ab9475',[[x+side*3,y-1],[x+side*9,y-6],[x+side*(16+flap*.38),y-flap],
    [x+side*(15+flap*.38),y-3],[x+side*7,y+2]]);
   p(c,'#f1dfab',[[x+side*4,y-2],[x+side*9,y-6],[x+side*(14+flap*.38),y-flap+1],
    [x+side*(14+flap*.38),y-4],[x+side*8,y]]);
  }
  const phase=(time*.8)%1;b(c,x+9+phase*9,y-4-phase*8,2,2,'#f9df97');
 }
 drawPixelRecipe(c,sprites[kind],time*1000,x,y);
}

export function drawQuidditchScoreboard(c,match,width,height,bottom=7){
 const w=Math.min(174,width-16);
 if(w<112)return null;
 let banner='',ink='#e3d7bb';
 if(match?.phase==='finished'){
  banner=match.winner==='tie'?'MATCH DRAWN':match.winner?`${match.winner.toUpperCase()} WINS`:'MATCH ENDED';
  ink=QUIDDITCH_TEAMS[match.winner]?.color??ink;
 }else if(match?.phase==='lineup')banner='LINE UP - '+Math.max(1,Math.ceil(match.lineupRemaining||0));
 else if(match?.snitch?.holderId!=null)banner='RETURN THE SNITCH';
 const cardHeight=banner?37:25;
 const x=Math.round((width-w)/2),y=Math.floor(height-bottom-cardHeight);
 if(y<8)return null;
 const row=y+(banner?12:0),split=x+w/2;
 p(c,'#162522f5',[[x,y+4],[x+4,y],[x+w-4,y],[x+w,y+4],[x+w,y+cardHeight-4],
  [x+w-4,y+cardHeight],[x+4,y+cardHeight],[x,y+cardHeight-4]]);
 b(c,x+4,y+1,w-8,1,'#bea775');b(c,x+4,y+cardHeight-2,w-8,1,'#8f7650');
 b(c,split-1,row+4,2,17,'#907955');
 for(const [team,{side,color,dark}] of teamEntries){
  const left=side<0?x+4:split+3,span=w/2-7;
  b(c,left,row+4,span,17,dark);
  b(c,left,row+20,span,1,color);
  leagueText(c,team.toUpperCase(),left+span*.37,row+8,'#fff0c9');
  leagueText(c,String(match?.scores?.[team]??0),left+span*.79,row+8,'#fff0c9');
 }
 if(banner){
  leagueText(c,banner,split,y+4,ink);
 }
 return {x,y,width:w,height:cardHeight};
}
