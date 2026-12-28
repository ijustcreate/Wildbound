import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {TWILIGHT_PYRAMID_RING,VOID_PYRAMID_DOOR_SILL,VOID_PYRAMID_DOOR_CROWN,voidPyramidPose,voidPyramidQuicksandAt} from './twilight-pyramid-layout.mjs';

const ring=TWILIGHT_PYRAMID_RING;
const tau=Math.PI*2;
const fract=n=>n-Math.floor(n);
const noise=n=>fract(Math.sin(n*127.1+78.233)*43758.5453);
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const segment=(c,color,a,b,width)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);
const colors=[
 [25,17,36],[34,22,45],[43,29,55],[53,36,66],[64,44,78],[76,54,90],[91,66,105],
];
const grain=Array.from({length:115},(_,i)=>({
 angle:tau*noise(i+714),band:noise(i+555),speed:.06+noise(i+23)*.075,phase:noise(i+300),
}));

let sand;
function makeSandRaster(){
 const pixel=4,pad=8,halfWidth=Math.ceil((ring.outerX+pad)/pixel),halfHeight=Math.ceil((ring.outerY+pad)/pixel);
 const w=halfWidth*2,h=halfHeight*2;
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
 for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
  const x=(ix-halfWidth+.5)*pixel,y=(iy-halfHeight+.5)*pixel;
  const outer=Math.hypot(x/ring.outerX,y/ring.outerY);
  const inside=voidPyramidQuicksandAt(ring.x+x,ring.y+y);
  if(!inside&&outer>1.023)continue;
  const angle=Math.atan2(y/ring.outerY,x/ring.outerX);
  // Broad spiral tongues, compressed at the deep center. A quiet grain
  // texture gives the pool substance rather than resembling a star field.
  const spiral=Math.sin(outer*35-angle*3+Math.sin(angle*2)*.19);
  const narrow=Math.max(0,Math.sin(outer*67-angle*5+.42))*Math.min(1,outer*4);
  const rim=Math.max(0,1-(1-outer)*23);
  const well=Math.min(1,outer*2.3);
  const gain=well*(2.05+spiral*1.35+narrow*.8)+rim*2.2+noise(Math.floor(ix/2)+Math.floor(iy/2)*193)*.38;
  const index=Math.min(colors.length-1,Math.max(0,Math.round(.1+gain)));
  const i=(iy*w+ix)*4;
  image.data.set([...colors[index],inside?255:69],i);
 }
 ctx.putImageData(image,0,0);
 return {canvas,width:w*pixel,height:h*pixel};
}

export function drawVoidPyramidQuicksand(c,time){
 sand??=makeSandRaster();
 c.save();c.translate(ring.x,ring.y);c.imageSmoothingEnabled=false;
 const opacity=c.globalAlpha;
 c.drawImage(sand.canvas,-sand.width/2,-sand.height/2,sand.width,sand.height);
 for(const {angle,band,speed,phase} of grain){
  // The grains orbit and slowly pull towards the basin rather than scrolling across it.
  const inward=fract(band-time*.034),r=.025+.94*inward;
  const a=angle+time*speed+(1-inward)*2.15;
  const x=Math.cos(a)*ring.outerX*r;
  const y=Math.sin(a)*ring.outerY*r;
  if(!voidPyramidQuicksandAt(ring.x+x,ring.y+y))continue;
  const glint=(Math.sin(time*1.3+phase*tau)+1)*.5;
  const envelope=Math.min(1,inward*9,(1-inward)*11);
  if(glint<.22||envelope<.1)continue;
  const ink=phase>.86?'#a37caa':phase>.44?'#795b86':'#54405f';
  c.globalAlpha=opacity*glint*.79*envelope;
  const trail=.016+(phase*.028),tail=[Math.cos(a-trail)*ring.outerX*(r+.006),Math.sin(a-trail)*ring.outerY*(r+.006)];
  segment(c,ink,tail,[x,y],phase>.82?2:1);
  if(phase>.9)rect(c,'#c6aacd',x,y,2,1);
 }
 c.restore();
}

const palette=colors=>colors.map(color=>color.match(/../g).map(channel=>parseInt(channel,16)));
const darkFace=palette(['3b2c50','543967','876494','25162e','60486a']);
const lightFace=palette(['634975','8a6395','c6a2ce','392847','9b77ab']);
const frontFace=palette(['503961','725181','ac81ad','2d203e','8d6a99']);
const archProfile=[[0,0],[0,.6],[.16,.81],[.37,1],[.63,1],[.84,.81],[1,.6],[1,0]];
const sparks=Array.from({length:33},(_,i)=>({phase:noise(i+973),x:noise(i+947)-.5,kind:noise(i+975)}));
const toSource=([x,y])=>[x/2,y/2];

let dieBuffer;
function pyramidBuffer(){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(180,210):document.createElement('canvas');
 canvas.width=180;canvas.height=210;
 return {canvas,pen:canvas.getContext('2d')};
}

function shadeOnSand(c,faces,lowerTip){
 const ringEdge=faces.filter(face=>!face.lower).sort((a,b)=>a.index-b.index).map(face=>toSource(face.a));
 const level=ringEdge.reduce((sum,point)=>sum+point[1],0)/ringEdge.length;
 const shadow=ringEdge.map(([x,y])=>[x*.81+5,(y-level)*.76+7]);
 const corners=shadow.flatMap(([x,y],i)=>{
  const before=shadow[(i+3)%4],after=shadow[(i+1)%4];
  return [[x*.74+before[0]*.26,y*.74+before[1]*.26],[x*.74+after[0]*.26,y*.74+after[1]*.26]];
 });
 poly(c,'#35223f2c',corners.map(([x,y])=>[x*1.18,7+(y-7)*1.20]));
 poly(c,'#2b193746',corners);
 poly(c,'#1d132e3a',corners.map(([x,y])=>[x*.74,7+(y-7)*.67]));
 for(let i=0;i<31;i++){
  const x=Math.round((noise(i+492)-.5)*115),y=Math.round((noise(i+11)-.5)*31+8);
  if(Math.abs(x)+Math.abs(y-8)*1.9>62)continue;
  rect(c,i%3?'#9a63825c':'#eab9cd6a',x,y,1+i%3,1);
 }
 if(lowerTip[1]<0)poly(c,'#21102441',[[-7,7],[-4,5],[4,5],[7,7],[3,9],[-3,9]]);
}

function facePoint(a,b,tip,u,v){
 return [tip[0]+(a[0]+(b[0]-a[0])*u-tip[0])*v,tip[1]+(a[1]+(b[1]-a[1])*u-tip[1])*v];
}

function strip(c,color,at,from,to,left=0,right=1){
 poly(c,color,[at(left,from),at(right,from),at(right,to),at(left,to)]);
}

function masonryFace(c,a,b,tip,index,lower){
 const at=(u,v)=>facePoint(a,b,tip,u,v);
 const middle=(a[0]+b[0])*.5;
 const lit=middle<0?lightFace:darkFace,blend=Math.min(1,Math.abs(middle)/37);
 const [stone,highlight,rim,shade,tone]=frontFace.map((color,i)=>
  'rgb('+color.map((value,ch)=>Math.round((value+(lit[i][ch]-value)*blend)*(lower?.81:1))).join(',')+')');
 const courses=lower?7:10;
 strip(c,shade,at,0,1);
 for(let row=0;row<courses;row++){
  const first=row/courses+.008,last=(row+1)/courses-.008;
  const blocks=Math.max(1,Math.round((row+.8)*4/courses));
  strip(c,stone,at,first,last,.007,.993);
  strip(c,row%3===1?rim:highlight,at,first,first+.018,.012,.988);
  strip(c,row%3===2?tone:shade,at,last-.012,last,.012,.988);
  const drift=row%2?.44:0;
  for(let block=0;block<=blocks;block++){
   const u=(block-drift)/blocks;
   if(u>.02&&u<.98)strip(c,shade,at,first+.018,last-.006,u,u+.012);
   const left=Math.max(.028,u+.028),right=Math.min(.972,u+.29/blocks);
   if(left>=right||row<2)continue;
   const chip=noise(index*776+row*19+block);
   if(chip>.23)strip(c,chip>.63?highlight:tone,at,first+.026+chip*.02,first+.044+chip*.02,left,right);
   if(chip>.65){
    const notch=at(left,first+.057+chip*.026);
    rect(c,tone,notch[0],notch[1],1+Math.round(chip),1);
   }
  }
  if(!lower&&(row===5||row===8)){
   const runeStart=.18+.12*(index%3);
   for(let i=0;i<3;i++){
    const base=at(runeStart+i*.12,first+.03),peak=at(runeStart+.025+i*.12,first+.054);
    segment(c,row===5?'#b884cb':'#9c83bb',base,peak,1);
    rect(c,'#e4c4ed',peak[0],peak[1],1,1);
   }
  }
 }
 segment(c,rim,at(0,.19),at(0,.99),1);
 segment(c,lower?'#8963aa':'#ad84ba',at(0,1),at(1,1),lower?1:2);
 for(let i=0;i<8;i++){
  const v=.25+noise(i*11+index*318)*.65,u=.10+noise(i*17+index*191)*.8;
  const fleck=at(u,v);
  rect(c,i%3===0?rim:tone,fleck[0],fleck[1],1,1);
 }
}

function doorway(c,a,b,tip,time){
 const at=(u,v)=>{
  const height=VOID_PYRAMID_DOOR_SILL+(VOID_PYRAMID_DOOR_CROWN-VOID_PYRAMID_DOOR_SILL)*v;
  return facePoint(a,b,tip,.5+(u-.5)*VOID_PYRAMID_DOOR_SILL/height,height);
 };
 const arch=(color,left,right,base,top)=>poly(c,color,archProfile.map(([u,v])=>
  at(left+(right-left)*u,base+(top-base)*v)));
 // All visible details use the rotating face's local coordinates, including the sill.
 arch('#1a1329',.095,.905,-.054,.99);
 arch('#af90bd',.13,.87,-.029,.955);
 arch('#604976',.167,.833,-.008,.905);
 arch('#100c23',.214,.786,0,.825);
 arch('#201434',.272,.728,.031,.725);
 segment(c,'#f4adf4',at(.199,0),at(.801,0),1);
 segment(c,'#9261ad',at(.18,-.039),at(.82,-.039),1);
 for(const u of [.153,.847]){
  segment(c,'#cf92e6',at(u,.17),at(u,.43),1);
  const light=at(u,.34);rect(c,'#ffe0ff',light[0],light[1],1,1);
 }
 const rune=at(.5,.951);rect(c,'#f2b7f7',rune[0]-1,rune[1],3,1);
 for(let i=0;i<6;i++){
  const v=fract(time*.57+i*.231),u=.31+noise(i+309)*.38;
  const mote=at(u,.11+v*.53);
  rect(c,i%2?'#c583ea':'#8b76c9',mote[0],mote[1],1,1);
 }
}

function apexGlow(c,time,top){
 const pulse=(1+Math.sin(time*2.15))*.5,rise=28+pulse*12;
 c.save();c.translate(Math.round(top[0]),Math.round(top[1]));
 for(let i=0;i<157;i++){
  const x=(noise(i+71)-.5)*38,y=(noise(i+429)-.84)*rise*1.48;
  const radius=Math.hypot(x*1.25,(y+5)*.92),reach=16+pulse*7;
  if(radius>=reach)continue;
  const alpha=(1-radius/reach)*(.17+pulse*.22);
  c.globalAlpha=alpha;
  rect(c,i%3===0?'#d6a5fc':'#a876e6',x,y,1+i%3,2);
 }
 c.globalAlpha=1;
 // Stepped flame clusters leave gaps between the bloom pixels.
 for(let row=0;row<rise;row++){
  const taper=1-row/rise,drift=Math.round(Math.sin(time*2+row*.31)*taper*2);
  const width=Math.max(1,Math.round(4*taper));
  if(row<9||noise(row+351)>row/rise*.89){
   rect(c,row<13?'#d676e96a':'#a64be851',drift-width,-row,width*2+1,1);
   if(row<rise*.76&&row%3!==0)rect(c,row<11?'#e7a1f5c0':'#de8aecc8',drift,-row,1,1);
  }
 }
 poly(c,'#c47ee5',[[-6,1],[-4,-4],[-2,-5],[0,-10],[2,-5],[4,-4],[6,1],[4,5],[-4,5]]);
 poly(c,'#ffe1ff',[[-3,1],[-1,-3],[0,-6],[1,-3],[3,1],[2,3],[-2,3]]);
 for(const {phase,x,kind} of sparks){
  const age=fract(time*.33+phase),drift=x*(6+age*28)+Math.sin(age*4+phase*8)*age*4;
  c.globalAlpha=Math.sin(age*Math.PI)*(.47+pulse*.53);
  rect(c,kind>.61?'#ecd1ff':kind>.3?'#c77bee':'#9596f3',drift,-3-age*rise*1.32,kind>.73?2:1,1);
 }
 c.restore();
}

export function drawVoidPyramid(c,time){
 const {top,bottom,faces,door}=voidPyramidPose(time);
 const {canvas,pen}=dieBuffer??=pyramidBuffer();
 pen.clearRect(0,0,canvas.width,canvas.height);
 pen.save();pen.translate(90,169);
 shadeOnSand(pen,faces,toSource(bottom));
 for(const face of faces.filter(face=>face.visible).sort((a,b)=>a.depth-b.depth)){
  const a=toSource(face.a),b=toSource(face.b),tip=toSource(face.tip);
  masonryFace(pen,a,b,tip,face.index,face.lower);
  if(face.lower&&face.index===0&&door.visible)doorway(pen,a,b,tip,time);
 }
 apexGlow(pen,time,toSource(top));
 pen.restore();
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(canvas,ring.x-180,ring.y-338,canvas.width*2,canvas.height*2);
 c.restore();
}
