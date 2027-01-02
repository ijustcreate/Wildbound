import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {REDWOOD_HEIGHTS,REDWOOD_SPANS,redwoodBridgeThresholds,redwoodDockingDeck,redwoodLandingFrontSegments,redwoodGuardKeepsOpening} from './redwood-layout.mjs';
import {drawRedwoodDepthImage} from './redwood-depth-art.mjs';

const beam=['#3e3129','#594435','#73533b','#927050','#ae885b','#be9c6e'];
const cedar=['#42332d','#604435','#7d5640','#936a4c','#a9805a'];
const landings=new WeakMap(),landingRails=new WeakMap(),crossings=new WeakMap(),houses=new WeakMap(),bridgePlans=new WeakMap(),bridgeRails=new WeakMap();
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,a,b,w=1)=>pixelLine(c,{x,y},{x:a,y:b},color,w);
const unit=(basis,index)=>{const value=Math.sin(basis*127.3+index*236.4)*47281.113;return value-Math.floor(value);};
const timber={shade:'#302620',end:'#473229',edge:'#64483a',body:'#886243',
 light:'#ae8256',worn:'#c7a273',grain:'#9e754d',iron:'#484c45',brass:'#c29052'};
const shakeSun=['#3a2c27','#573b30','#754e3a','#805943','#91654a','#a27554'];
const shakeShade=['#312822','#49382f','#60483a','#6d4e3e','#795745','#8b6148'];
const leafShake=['#2a3932','#374639','#50604a','#5c6d4e','#6e7956','#849069'];
const mossShake=['#29382e','#394a36','#526044','#60714a','#748158','#879764'];
const deckTones={
  ash:['#876b54','#9a7d60','#a48561','#af8b68','#b79b74'],
  cedar:['#95704d','#a87c50','#a37c56','#b48758','#bc9060'],
  oldGrowth:['#795741','#8a6248','#936a4c','#a07851','#ac825d'],
};
const mix=([x,y],[a,b],t)=>[x+(a-x)*t,y+(b-y)*t];

function clipped(c,points,draw){
 c.save();c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.clip();draw();c.restore();
}

function timberBeam(c,a,b,width){
 line(c,timber.shade,...a,...b,width+2);
 line(c,timber.body,...a,...b,width);
 line(c,timber.light,a[0]-1,a[1]-1,b[0]-1,b[1]-1);
}

function ironPeg(c,x,y){
 rect(c,timber.shade,x-1,y-1,3,3);
 rect(c,timber.iron,x,y,2,2);
 rect(c,'#878476',x,y,1,1);
}

function cedarBoards(c,face,bounds,seed,shadow=false){
 const {left,top,right,bottom}=bounds;
 const wood=shadow?['#50372c','#5f4131','#76523b','#886046']:['#674430','#876044','#9a704d','#b78a5d'];
 poly(c,wood[0],face);
 clipped(c,face,()=>{
  for(let y=top,row=0;y<bottom;y+=5,row++){
   rect(c,wood[1+row%2],left,y,right-left,4);
   rect(c,wood[3],left+2,y,right-left-2,1);
   const join=left+6+Math.floor(unit(seed,row)*(right-left-12));
   rect(c,wood[0],join,y+1,1,3);
   const grain=left+Math.floor(unit(seed,row+72)*(right-left-4));
   rect(c,wood[row%3===1?3:0],grain,y+2,3+Math.floor(unit(seed,row+23)*13),1);
   if(row%4===1)rect(c,wood[0],grain+5,y+1,2,2);
  }
 });
}

function cedarRoof(c,face,palette,seed){
 const [a,b,e,d]=face;
 const rows=Math.max(3,Math.round(Math.hypot(a[0]-d[0],a[1]-d[1])/5));
 const columns=Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/8));
 const at=(t,u)=>mix(mix(a,b,t),mix(d,e,t),u);
 poly(c,palette[0],face);
 for(let row=0;row<rows;row++)for(let column=-1;column<columns;column++){
  const start=(column+row%2*.5)/columns,end=start+.94/columns;
  const t=Math.max(0,start),u=Math.min(1,end);
  if(u<=t)continue;
  const high=row/rows,low=(row+.88+unit(seed,row*19+column)*.1)/rows;
  const wear=unit(seed+3,Math.floor(column/3)+Math.floor(row/2)*11);
  const color=palette[Math.round(2+wear+unit(seed,column*17+row)*1.45)];
  poly(c,color,[at(t,high),at(u,high),at(u,low),at(t,low)]);
  if((row*2+column)%5===1){
   const grain=t+(u-t)*.35;
   line(c,palette[1],...at(grain,high+.17/rows),...at(grain,low-.1/rows));
  }
 }
}

function roofTrim(c,a,b,lit=false){
 line(c,timber.shade,...a,...b,4);
 line(c,lit?timber.body:timber.edge,a[0],a[1]-1,b[0],b[1]-1,2);
 if(lit)line(c,timber.light,a[0],a[1]-2,b[0],b[1]-2);
}

function leadedWindow(c,x,y,w,h){
 const frame=[[x,y+h],[x,y+5],[x+4,y+1],[x+w-4,y+1],[x+w,y+5],[x+w,y+h]];
 const glass=[[x+2,y+h-2],[x+2,y+6],[x+5,y+3],[x+w-5,y+3],[x+w-2,y+6],[x+w-2,y+h-2]];
 poly(c,timber.shade,frame);poly(c,'#cf9558',glass);
 clipped(c,glass,()=>{
  rect(c,'#edc487',x+2,y+4,w-5,h*.5);
  rect(c,'#f4da9b',x+3,y+5,2,3);
  rect(c,'#ae6c46',x+2,y+h-5,w-3,3);
  rect(c,'#7d543c',x+Math.floor(w/2),y+3,1,h-4);
  rect(c,'#74523c',x+2,y+Math.floor(h*.52),w-3,1);
 });
 line(c,timber.light,x+3,y+2,x+w-5,y+2);
 rect(c,timber.shade,x-2,y+h,w+4,3);
 rect(c,timber.worn,x-1,y+h,w+2,1);
}

function entryLantern(c,x,y){
 line(c,timber.shade,x-4,y-8,x-4,y,2);
 line(c,timber.iron,x-4,y-8,x+1,y-8,2);
 poly(c,timber.shade,[[x-4,y-2],[x,y-5],[x+3,y-2],[x+2,y+5],[x-3,y+5]]);
 rect(c,timber.brass,x-2,y-1,4,5);
 rect(c,'#efca81',x-1,y,2,4);
 rect(c,timber.shade,x-3,y+5,6,2);
}

function asset(c,cache,key,left,top,right,bottom,paint,gap=0){
 if(typeof OffscreenCanvas!=='function'){
  paint(c);
  return;
 }
 let image=cache.get(key);
 if(!image){
  left=Math.floor(left);top=Math.floor(top);
  image={canvas:new OffscreenCanvas(Math.ceil(right)-left,Math.ceil(bottom)-top),left,top};
  const pen=image.canvas.getContext('2d');
  pen.translate(-left,-top);paint(pen);cache.set(key,image);
 }
 if(gap>0)drawRedwoodDepthImage(c,image.canvas,image.left,image.top,image.canvas.width,image.canvas.height,gap);
 else c.drawImage(image.canvas,image.left,image.top);
}

function timberGuard(c,points,height){
 for(const [x,y] of points){
  timberBeam(c,[x,y-height],[x,y],3);
  rect(c,timber.worn,x-2,y-height-1,5,1);
 }
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[a,b]=points[i];
  timberBeam(c,[x,y-height+2],[a,b-height+2],3);
  line(c,timber.edge,x,y-height+6,a,b-height+6);
 }
}

const guardKeepsOpening=redwoodGuardKeepsOpening;

function paintLanding(c,deck){
 const {rx,ry}=deck,seed=deck.x*.09+deck.y*.014;
 const tones=deckTones[deck.tier===4||deck.id==='owl-house'?'ash':deck.tier<3?'oldGrowth':'cedar'];
 const outline=[[-rx,-.15*ry],[-.9*rx,-.52*ry],[-.58*rx,-.8*ry],[-.23*rx,-.97*ry],
  [.28*rx,-.93*ry],[.67*rx,-.72*ry],[.9*rx,-.43*ry],[rx,-.04*ry],[.93*rx,.31*ry],
  [.73*rx,.58*ry],[.45*rx,.8*ry],[.12*rx,.94*ry],[-.27*rx,.9*ry],[-.62*rx,.68*ry],[-.88*rx,.36*ry]];
 const curb=(down,scale=1)=>outline.map(([x,y])=>[x*scale,y+down]);
 const frames=rx>50?[[-.74,.44,-.15],[-.37,.72,-.12],[.41,.74,.11],[.75,.47,.17]]:
  [[-.63,.49,-.1],[.62,.56,.14]];
 for(const [x0,y0,tip] of frames){
  const start=[x0*rx,y0*ry+5],brace=[tip*rx,ry*.9+Math.min(27,rx*.53)];
  timberBeam(c,start,brace,rx>50?6:5);
  timberBeam(c,[start[0],start[1]-3],[brace[0],brace[1]-9],3);
  ironPeg(c,brace[0],brace[1]-2);
 }
 const fascia=deck.tier===3?15:9;
 poly(c,timber.shade,curb(fascia,1.018));
 poly(c,timber.edge,curb(fascia-3,1.008));
 if(deck.tier===3)poly(c,'#775439',curb(6,1.004));
 poly(c,timber.body,outline);
 clipped(c,outline,()=>{
  for(let y=-Math.ceil(ry),row=0;y<ry;y+=5+row%3,row++){
   const end=y+5+row%3;
   let left=-rx;
   for(let panel=0;left<rx;panel++){
    const key=row*11+panel;
    const width=18+Math.floor(unit(seed,key)*29)+(panel===0?row%4*3:0);
    const wear=unit(seed+20,key);
    rect(c,tones[Math.floor(wear*tones.length)],left,y,width-1,end-y-1);
    if(wear>.35)rect(c,timber.light,left+1,y+1,width-4,1);
    const fleck=left+2+Math.floor(unit(seed,key+90)*(width-10));
    rect(c,wear>.58?timber.worn:timber.grain,fleck,y+2,4+key%8,1);
    if(key%5===1){
     rect(c,timber.edge,fleck+3,y+3,3,1);
     rect(c,timber.light,fleck+4,y+4,3,1);
    }
    if(panel<8)rect(c,timber.edge,left+1,end-3,1,1);
    left+=width;
   }
  }
  if(rx>50)poly(c,'#48362622',[[-rx,-ry],[-rx*.4,-ry],[rx*.02,-ry*.4],[rx*.14,ry],[rx*.42,ry],[rx*.31,-ry*.48],[rx*.2,-ry],[-rx,-ry]]);
 });
 for(let i=6;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];
  line(c,timber.end,a[0],a[1]+(deck.tier===3?10:5),b[0],b[1]+(deck.tier===3?10:5),3);
  line(c,timber.light,...a,...b);
  if(i%2===0)ironPeg(c,a[0],a[1]+(deck.tier===3?8:4));
 }
 // Trailing sword ferns break the hard front fascia without hiding exits.
 for(const side of [-1,1]){
  const x=side*rx*.57,y=ry*.69+4;
  if(!guardKeepsOpening(deck,[x,y]))continue;
  for(let i=-2;i<=2;i++){
   const end=x+i*4,h=y+6+unit(seed,i+35)*10;
   line(c,'#293d31',x,y,end,h,3);
   line(c,'#627d43',x,y-1,end,h-1,1);
   for(let j=1;j<5;j++){
    const u=x+(end-x)*j/5,v=y+(h-y)*j/5;
    rect(c,j<3?'#98a95a':'#739044',u+(j%2?-2:1),v,2,2);
   }
  }
 }
 const railEdges=[[[-.86,-.45],[-.63,-.68],[-.4,-.83]],[[.37,-.82],[.62,-.68],[.85,-.44]]];
 for(const edge of railEdges){
  const points=edge.map(([x,y])=>[x*rx,y*ry]).filter(point=>guardKeepsOpening(deck,point));
  if(points.length>1&&guardKeepsOpening(deck,mix(points[0],points.at(-1),.5)))timberGuard(c,points,rx>50?12:10);
 }
 if(deck.id==='west-roost'||deck.id==='blossom-roost'){
  const blossom=deck.id==='blossom-roost',px=rx*.43,py=-ry*.3;
  poly(c,timber.shade,[[px-13,py-8],[px+10,py-8],[px+14,py+2],[px-10,py+4]]);
  poly(c,blossom?'#53613e':'#46583d',[[px-10,py-7],[px+8,py-7],[px+11,py],[px-8,py+1]]);
  for(let i=0;i<5;i++){
   const x=px-7+i*4,y=py-3-(i%2)*3;
   line(c,blossom?'#667548':'#71804a',x,y+4,x+(i%2?1:-1),y-2,1);
   rect(c,blossom?(i%2?'#d98f9e':'#e7b0a7'):(i%2?'#b8c66d':'#d0d69a'),x-1,y-3,3,2);
   if(blossom)rect(c,'#f2d4a0',x,y-3,1,1);
  }
  for(let i=0;i<3;i++)ironPeg(c,px-9+i*10,py+2);
 }
}

// Raised inhabited landings have a clearly visible near guardrail, sorted
// at the solid deck edge, with the actual bridge/climb exit sectors open.
export function redwoodLandingFrontRail(deck,gap=0){
 const {x,y,rx,ry,tier}=deck,z=REDWOOD_HEIGHTS[tier];
 const segments=redwoodLandingFrontSegments(deck);
 if(!segments.length)return null;
 return {depth:y+ry*.97+1,paint:c=>{c.save();c.translate(x,y-z);asset(c,landingRails,deck,-rx-5,-22,rx+5,ry+8,pen=>{for(const points of segments)timberGuard(pen,points,16);},gap);c.restore();}};
}
export function drawRedwoodLanding(c,deck,gap=0){
 const {x,y,rx,ry,tier}=deck;
 c.save();c.translate(x,y-REDWOOD_HEIGHTS[tier]);
 asset(c,landings,deck,-rx-6,-ry-18,rx+6,ry+38,pen=>paintLanding(pen,deck),gap);
 c.restore();
}

function paintBough(c,span,point){
 const seed=span.a.x*.06+span.a.y*.22;
 const knots=[[-.13,.63,-2],[0,1,0],[.2,1.08,3],[.41,.93,-1],[.67,.91,-4],[.85,.8,2],[1,.94,1],[1.12,.35,5]];
 const shell=(left,right,drop=0)=>[
  ...knots.map(([t,w,shift])=>point(t,shift+w*span.width*left,drop)),
  ...knots.slice().reverse().map(([t,w,shift])=>point(t,shift+w*span.width*right,drop)),
 ];
 poly(c,timber.shade,shell(-1.08,1.08,-7));
 poly(c,cedar[1],shell(-1,1,-3));
 poly(c,cedar[2],shell(-.97,.78));
 poly(c,cedar[3],shell(-.74,.38,1));
 poly(c,cedar[4],shell(-.63,-.41,1));
 for(let group=0;group<6;group++){
  const t=.07+unit(seed,group)*.82,root=(unit(seed,43+group)-.5)*span.width*1.55;
  for(let channel=0;channel<3;channel++){
   const w=root+channel*3.5,spanLength=.05+unit(seed,31+group*13+channel)*.09;
   const stroke=[point(t,w),point(t+spanLength*.4,w+(channel%2?2:-1)),point(t+spanLength,w+.8)];
   const tone=channel===0?cedar[4]:channel===1?cedar[1]:cedar[2];
   line(c,tone,...stroke[0],...stroke[1],channel===1?2:1);
   line(c,tone,...stroke[1],...stroke[2]);
  }
 }
 for(const group of [0,1,2,3]){
  const t=.11+unit(seed,group+82)*.74,w=-(.62+unit(seed,group+91)*.23)*span.width;
  const [x,y]=point(t,w),[a,b]=point(t+.062,w+2);
  line(c,'#49543b',x,y,a,b,3);
  line(c,'#697052',x,y-1,a,b-1);
 }
}

function crossingPoint({a,b,length}){
 const dx=b.x-a.x,dy=b.y-a.y;
 return (t,w,h=0)=>[dx*t-dy*w/length,dy*t+dx*w/length-h];
}

function bridgePlan(span){
 let plan=bridgePlans.get(span);
 if(!plan){
  const [from,to]=redwoodBridgeThresholds(span),point=crossingPoint(span);
  const front=span.b.x>=span.a.x?1:-1;
  const at=(t,w,h=0)=>point(from+t*(to-from),w,h-Math.sin(t*Math.PI)*1.25);
  const steps=Math.max(3,Math.ceil(span.length*(to-from)/6.2));
  const sections=Math.max(2,Math.ceil(steps/3));
  const posts=Array.from({length:sections+1},(_,i)=>i/sections);
  const railKeys=posts.slice(1).map(()=>({}));
  plan={at,steps,front,posts,railKeys,active:(to-from)*span.length>3};
  bridgePlans.set(span,plan);
 }
 return plan;
}

function paintBridgeRope(c,span,side,from,to,finalPost){
 const {at}=bridgePlan(span),{width}=span;
 const foot=t=>at(t,side*(width-1)),top=t=>at(t,side*(width-1),13);
 const post=t=>{
  const [x,y]=foot(t),[a,b]=top(t);
  timberBeam(c,[x,y],[a,b],t===0||t===1?4:3);
  rect(c,timber.worn,a-2,b-1,4,1);
  rect(c,timber.brass,a-2,b+3,4,1);
  if(t===0||t===1)ironPeg(c,x,y-2);
 };
 post(from);
 if(finalPost)post(to);
 const rope=t=>at(t,side*(width-1),12-Math.sin((t-from)/(to-from)*Math.PI)*2.4);
 for(let i=0;i<6;i++){
  const [x,y]=rope(from+(to-from)*i/6),[a,b]=rope(from+(to-from)*(i+1)/6);
  line(c,'#4d3e2d',x,y,a,b,2);
  line(c,i%3===1?'#aa8c61':'#c2a273',x,y-1,a,b-1);
 }
}

function paintBridge(c,span){
 const {width}=span,{at,steps,front,posts}=bridgePlan(span),seed=span.a.x*.073+span.b.y*.017;
 const board=(t,u,w,h)=>[at(t,-w,h),at(u,-w,h),at(u,w,h),at(t,w,h)];
 const tones=deckTones[span.tier===3?'cedar':'oldGrowth'];
 poly(c,timber.edge,board(0,1,width-.9,-2));
 for(const side of [-1,1]){
  for(let i=1;i<posts.length;i++){
   const a=at(posts[i-1],side*(width-3),-4),b=at(posts[i],side*(width-3),-4);
   timberBeam(c,a,b,4);
  }
 }
 for(let i=0;i<steps;i++){
  const t=i/steps,u=(i+.94)/steps,w=width-1+unit(seed,i)*1.25;
  const wear=unit(seed,i+40);
  poly(c,timber.edge,board(t,u,w,-2));
  poly(c,tones[Math.floor(wear*tones.length)],board(t,u,w,0));
  const start=at(t,-w+2),end=at(t,w-2);
  line(c,wear>.4?timber.light:timber.grain,...start,...end);
  if(i%3===0){
   const grain=-w+unit(seed,i+73)*(w*1.28);
   line(c,timber.body,...at((t+u)*.5,grain),...at((t+u)*.5,grain+7+i%4));
  }
  // Paired ochre inlays pick out the bridge edges above the forest.
  for(const side of [-1,1]){
   const offset=side*(w-5);
   line(c,i%4===0?'#f2cd80':'#ba8955',...at(t,offset),...at(u,offset),2);
  }
  if(i%2===0)for(const side of [-1,1])rect(c,timber.iron,...at((t+u)*.5,side*(w-3)),1,1);
 }
 for(const t of [0,1]){
  const start=t===0?-.035:.947,end=t===0?.053:1.035;
  poly(c,timber.shade,board(start,end,width+1,-2));
  poly(c,timber.light,board(start,end,width+1,0));
  poly(c,timber.worn,board(start+.011,start+.024,width-.6,1));
  for(const side of [-1,1])ironPeg(c,...at(t,side*(width-3),1));
 }
 for(let i=1;i<posts.length;i++)paintBridgeRope(c,span,-front,posts[i-1],posts[i],i===posts.length-1);
}

export function redwoodBridgeRails(span,gap=0){
 const {at,front,posts,railKeys,active}=bridgePlan(span),z=REDWOOD_HEIGHTS[span.tier];if(!active)return [];
 const edge=front*(span.width-1);
 return posts.slice(1).map((to,i)=>{
  const from=posts[i],y=at((from+to)*.5,edge)[1];
  return {depth:span.a.y+y,paint:c=>{
   c.save();c.translate(span.a.x,span.a.y-z);
   const paint=pen=>paintBridgeRope(pen,span,front,from,to,i===posts.length-2);
   if(gap>0){
    const [ax,ay]=at(from,edge),[bx,by]=at(to,edge);
    asset(c,bridgeRails,railKeys[i],Math.min(ax,bx)-7,Math.min(ay,by)-21,Math.max(ax,bx)+7,Math.max(ay,by)+6,paint,gap);
   }else paint(c);
   c.restore();
  }};
 });
}

export function drawRedwoodCrossing(c,span,gap=0){
 const {tier,a,b,width,length,kind}=span,z=REDWOOD_HEIGHTS[tier];if(kind==='bridge'&&!bridgePlan(span).active)return;
 const point=crossingPoint(span);
 const pad=width+Math.ceil(length*.14)+24;
 c.save();c.translate(a.x,a.y-z);
 asset(c,crossings,span,Math.min(0,b.x-a.x)-pad,Math.min(0,b.y-a.y)-pad,
  Math.max(0,b.x-a.x)+pad,Math.max(0,b.y-a.y)+pad,pen=>{
   if(kind==='bridge')paintBridge(pen,span);
   else paintBough(pen,span,point);
  },gap);
 c.restore();
}

function door(c,x,y,w,h,ramp){
 poly(c,beam[0],[[x,y],[x,y-h+5],[x+4,y-h+1],[x+w-4,y-h],[x+w,y-h+5],[x+w,y]]);
 poly(c,ramp[0],[[x+2,y-1],[x+2,y-h+7],[x+5,y-h+3],[x+w-5,y-h+2],[x+w-2,y-h+6],[x+w-2,y-1]]);
 line(c,ramp[1],x+4,y-2,x+4,y-h+6,2);line(c,ramp[1],x+w-5,y-3,x+w-5,y-h+6);
 rect(c,beam[4],x+w-6,y-h*.43,2,2);rect(c,beam[2],x-2,y,w+4,2);
}

function paintCottage(c,home){
 const seed=home.x*.071;
 const front=[[-32,0],[-32,-35],[-8,-64],[24,-33],[24,0]];
 const side=[[24,0],[24,-33],[32,-44],[32,-11]];
 const peak=[-8,-67],farPeak=[6,-83],eaveLeft=[-38,-34],farLeft=[-24,-50];
 const eaveRight=[27,-32],farRight=[39,-48];
 poly(c,timber.shade,[[-34,2],[-34,-36],[-7,-66],[6,-84],[34,-48],[34,-10],[24,4],[-28,5]]);
 cedarBoards(c,side,{left:23,top:-46,right:33,bottom:0},seed+3,true);
 cedarBoards(c,front,{left:-32,top:-62,right:25,bottom:1},seed);
 timberBeam(c,[-32,-31],[-32,-1],4);
 timberBeam(c,[24,-32],[24,0],4);
 timberBeam(c,[-30,-4],[23,-4],3);
 for(const [a,b] of [[[-30,-34],[-19,-24]],[[24,-32],[17,-25]],[[24,-5],[31,-13]]]){
  timberBeam(c,a,b,3);ironPeg(c,...b);
 }
 poly(c,'#412f28',[[18,-65],[18,-82],[27,-86],[32,-83],[32,-63],[23,-61]]);
 poly(c,'#9a6b55',[[19,-80],[26,-82],[26,-63],[19,-66]]);
 poly(c,'#715143',[[26,-82],[30,-81],[30,-65],[26,-63]]);
 for(const y of [-77,-72,-67]){
  line(c,'#684939',19,y,25,y-1);
  rect(c,'#c49776',20+y%3,y+1,3,1);
 }
 poly(c,'#40312b',[[17,-83],[24,-87],[32,-86],[33,-83],[26,-79],[17,-80]]);
 poly(c,'#b38469',[[17,-83],[24,-87],[31,-86],[27,-83],[20,-81]]);
 cedarRoof(c,[farPeak,peak,eaveRight,farRight],shakeShade,seed+90);
 cedarRoof(c,[farPeak,peak,eaveLeft,farLeft],shakeSun,seed+44);
 roofTrim(c,farLeft,farPeak);roofTrim(c,farRight,eaveRight);
 roofTrim(c,eaveLeft,peak,true);roofTrim(c,peak,eaveRight);
 roofTrim(c,farPeak,peak,true);
 timberBeam(c,[-29,-33],[22,-33],3);
 timberBeam(c,[-8,-55],[-8,-34],3);
 for(const [a,b] of [[[-10,-53],[-23,-35]],[[-5,-51],[11,-35]]])timberBeam(c,a,b,2);
 leadedWindow(c,-15,-50,14,13);
 leadedWindow(c,-26,-27,17,17);
 door(c,0,1,15,25,['#47534a','#67715a']);
 rect(c,'#bd9860',10,-10,2,2);
 rect(c,timber.shade,-3,1,20,3);
 rect(c,timber.worn,-2,1,18,1);
 rect(c,timber.edge,-25,-9,15,5);
 for(const [x,y] of [[-24,-12],[-21,-13],[-17,-11],[-14,-13]]){
  rect(c,'#556247',x,y,4,3);rect(c,'#9b8763',x+1,y,2,1);
 }
 entryLantern(c,21,-16);
}

function paintRoost(c,home){
 const seed=home.x*.071;
 const front=[[-18,0],[-18,-31],[-5,-42],[13,-33],[13,0]];
 const side=[[13,0],[13,-33],[20,-38],[20,-7]];
 poly(c,timber.shade,[[-20,1],[-20,-33],[-6,-44],[8,-55],[21,-41],[22,-8],[14,3],[-15,4]]);
 cedarBoards(c,side,{left:12,top:-39,right:22,bottom:1},seed+3,true);
 cedarBoards(c,front,{left:-19,top:-44,right:15,bottom:0},seed,true);
 timberBeam(c,[-17,-27],[-17,-1],4);
 timberBeam(c,[12,-28],[12,-1],4);
 timberBeam(c,[-16,-1],[14,-1],4);
 const frontLeft=[-24,-30],frontRight=[17,-29],backLeft=[-17,-41],backRight=[24,-39];
 const peak=[-7,-49],farPeak=[7,-57];
 cedarRoof(c,[farPeak,peak,frontLeft,backLeft],leafShake,seed+4);
 cedarRoof(c,[farPeak,peak,frontRight,backRight],mossShake,seed+12);
 poly(c,leafShake[2],[frontLeft,peak,frontRight]);
 timberBeam(c,[-18,-33],[13,-33],2);
 roofTrim(c,frontLeft,peak,true);roofTrim(c,peak,frontRight);roofTrim(c,farPeak,peak,true);
 line(c,leafShake[4],6,-54,17,-44);
 poly(c,timber.edge,[[-12,-7],[-12,-19],[-9,-27],[-3,-30],[4,-29],[9,-24],[10,-9],[6,-6],[-7,-6]]);
 poly(c,'#1d2b28',[[-9,-8],[-10,-19],[-7,-25],[-2,-28],[3,-27],[7,-23],[8,-9],[5,-7],[-7,-7]]);
 line(c,timber.light,-8,-24,-10,-20);
 line(c,timber.edge,-8,-8,7,-8,3);
 timberBeam(c,[-14,-6],[16,-6],3);
 timberBeam(c,[-12,-5],[-14,1],2);timberBeam(c,[12,-5],[9,1],2);
 ironPeg(c,-14,-5);ironPeg(c,13,-5);
}

function paintBearHut(c,home){
 const seed=home.x*.134;
 const front=[[-20,0],[-20,-23],[13,-23],[13,0]];
 const side=[[13,0],[13,-23],[21,-34],[21,-9]];
 poly(c,timber.shade,[[-22,1],[-22,-24],[-9,-39],[22,-34],[23,-9],[14,4],[-16,4]]);
 cedarBoards(c,side,{left:12,top:-34,right:22,bottom:1},seed+3,true);
 cedarBoards(c,front,{left:-20,top:-25,right:14,bottom:0},seed);
 for(let i=0;i<5;i++){
  const y=-22+i*5;
  poly(c,timber.edge,[[11,y+1],[16,y],[18,y+2],[16,y+4],[11,y+4]]);
  rect(c,timber.light,13,y+1,3,1);rect(c,timber.body,15,y+2,2,2);
 }
 const backLeft=[-18,-37],backRight=[18,-41],eaveLeft=[-25,-23],eaveRight=[17,-23];
 const ridgeLeft=[-13,-45],ridgeRight=[21,-48];
 cedarRoof(c,[ridgeLeft,ridgeRight,backRight,backLeft],leafShake,seed+7);
 cedarRoof(c,[ridgeLeft,ridgeRight,eaveRight,eaveLeft],mossShake,seed+13);
 roofTrim(c,ridgeLeft,ridgeRight,true);roofTrim(c,eaveLeft,eaveRight,true);roofTrim(c,ridgeRight,eaveRight);
 for(const [x,y,w] of [[-15,-30,4],[-11,-30,3],[-8,-31,6],[7,-33,4],[7,-35,6],[12,-34,4]]){
  rect(c,'#778252',x,y,w,2);rect(c,'#889362',x+1,y-1,Math.max(1,w-2),1);
 }
 door(c,-17,1,12,19,['#594438','#8f6650']);
 leadedWindow(c,-1,-21,12,13);
 timberBeam(c,[-19,1],[13,1],3);
}

function paintRaisedFoundation(c,home){
 const half=home.width/2,raise=home.raised||0;
 for(const x of [-half+7,half-12]){timberBeam(c,[x,-raise],[x+3,4],5);timberBeam(c,[x-5,-raise],[x+8,4],3);ironPeg(c,x+3,3);}
 poly(c,timber.shade,[[-half-3,-raise+1],[half+3,-raise+1],[half+5,-raise+5],[-half-5,-raise+5]]);
 for(let k=0;k<3;k++){const z=Math.round(raise*(1-k/3)),y=k*4;rect(c,timber.shade,-13-k*2,y-z,27+k*4,5);rect(c,timber.light,-12-k*2,y-z,25+k*4,2);}
}
function paintTallBearHouse(c,home){
 // Original bear resident keeps its identity, now a distinct gabled canopy
 // cottage with a high shingled loft and open veranda supports.
 const seed=home.x*.071,front=[[-21,0],[-21,-39],[0,-64],[20,-38],[20,0]],side=[[20,0],[20,-38],[28,-49],[28,-10]];
 poly(c,timber.shade,[[-23,2],[-23,-40],[-1,-67],[9,-79],[30,-49],[30,-10],[20,5],[-20,4]]);
 cedarBoards(c,side,{left:20,top:-50,right:30,bottom:2},seed+7,true);cedarBoards(c,front,{left:-21,top:-64,right:21,bottom:1},seed);
 const peak=[0,-66],far=[9,-79],eaveL=[-27,-38],eaveR=[24,-37];
 cedarRoof(c,[far,peak,eaveL,[-17,-51]],leafShake,seed+29);cedarRoof(c,[far,peak,eaveR,[34,-49]],mossShake,seed+13);
 roofTrim(c,eaveL,peak,true);roofTrim(c,peak,eaveR);roofTrim(c,far,peak,true);roofTrim(c,eaveR,[34,-49]);
 timberBeam(c,[-20,-37],[-20,0],4);timberBeam(c,[19,-38],[19,0],4);timberBeam(c,[-21,-37],[20,-37],3);timberBeam(c,[-20,-1],[20,-1],3);
 leadedWindow(c,-7,-52,13,13);leadedWindow(c,7,-25,12,14);door(c,-17,0,13,23,['#594438','#8f6650']);entryLantern(c,18,-14);
}
export function drawRedwoodHouse(c,home,daylight,time,gap=0){
 const {x,y,tier,width,depth,kind}=home,p=width/2;
 c.save();c.translate(x,y-REDWOOD_HEIGHTS[tier]);
 asset(c,houses,home,-p-14,-Math.max(depth+67,kind==='cottage'?112:kind==='bear'?99:0),p+22,18,pen=>{
  poly(pen,'#30282065',[[-p-5,-3],[p+2,-5],[p+10,1],[p+2,8],[-p+3,8],[-p-6,3]]);
  if(home.raised)paintRaisedFoundation(pen,home);
  pen.save();pen.translate(0,-(home.raised||0));
  if(kind==='cottage'){pen.scale(1.10,1.10);paintCottage(pen,home);}
  else if(kind==='owl')paintRoost(pen,home);
  else if(home.raised)paintTallBearHouse(pen,home);else paintBearHut(pen,home);
  pen.restore();
 },gap);
 if(kind==='cottage'){
  c.save();c.globalAlpha*=.6+.19*Math.sin(time*4.5)+(1-daylight)*.17;
  if(gap>0)c.filter=`blur(${Math.min(gap,4)*.45}px)`;
  rect(c,'#dfaa5d',20,-17,3,5);rect(c,'#f9d38a',21,-16,1,4);c.restore();
 }
 c.restore();
}
