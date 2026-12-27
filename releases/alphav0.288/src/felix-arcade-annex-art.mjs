// Original native-pixel extension to Felix's arcade. Furniture is drawn at
// expedition scale: 1 world pixel matches the main arcade's cabinet recipes.
import {FELIX_ARCADE_ANNEX as A,FELIX_ARCADE_DOORWAY as D} from './felix-arcade-layout.mjs';
import {SKEE_BALL_TARGETS as TARGETS,SKEE_BALL as BALL} from './felix-arcade-skeeball.mjs';
const px=(c,col,x,y,w=1,h=1)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const hash=(x,y)=>(Math.imul(x+31,73856093)^Math.imul(y+37,19349663))>>>0;
// Pixel scanline polygon. Integer edges, with no antialiased outline or
// enlarged raster art. Every visible surface comes from its original planes.
function poly(c,col,points){
 let lo=Math.ceil(Math.min(...points.map(p=>p[1]))),hi=Math.ceil(Math.max(...points.map(p=>p[1])))-1;
 for(let y=lo;y<=hi;y++){
  const cross=[];for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))cross.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  cross.sort((a,b)=>a-b);for(let i=0;i+1<cross.length;i+=2){const l=Math.ceil(cross[i]-.5),r=Math.floor(cross[i+1]-.5);px(c,col,l,y,r-l+1,1);}
 }
}
function ellipse(c,col,x,y,rx,ry){
 for(let j=-Math.round(ry);j<=Math.round(ry);j++){
  const half=Math.floor(rx*Math.sqrt(Math.max(0,1-(j/(ry+.15))**2)));px(c,col,x-half,y+j,2*half+1,1);
 }
}
const font={
 A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['011','100','101','101','011'],H:['101','101','111','101','101'],I:['1','1','1','1','1'],J:['001','001','001','101','010'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','111','101'],O:['010','101','101','101','010'],P:['110','101','110','100','100'],Q:['010','101','101','111','011'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['101','101','111','111','101'],X:['101','101','010','101','101'],Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],
 '+':['000','010','111','010','000'],'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['110','001','010','100','111'],'3':['110','001','010','001','110'],'4':['101','101','111','001','001'],'5':['111','100','111','001','110'],'6':['011','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','110'],'-':['000','000','111','000','000'],' ':['0','0','0','0','0']
};
function text(c,s,x,y,col='#f4dfae',scale=1,center=true){
 s=String(s).toUpperCase();const glyphs=[...s].map(q=>font[q]||font[' ']);let xx=x-(center?(glyphs.reduce((w,g)=>w+g[0].length+1,0)*scale-scale)/2:0);
 for(const rows of glyphs){for(let j=0;j<rows.length;j++)for(let k=0;k<rows[j].length;k++)if(rows[j][k]==='1')px(c,col,xx+k*scale,y+j*scale,scale,scale);xx+=(rows[0].length+1)*scale;}
}
function tileFloor(c,l,t,r,b){
 px(c,'#262737',l,t,r-l,b-t);
 for(let y=t;y<b;y+=16)for(let x=l;x<r;x+=16){
  const w=Math.min(16,r-x),h=Math.min(16,b-y),n=hash(x,y);
  px(c,n%7===0?'#383146':n%2?'#292e3d':'#303647',x,y,w,h);
  px(c,'#3e4351',x+1,y+1,w-3,1);px(c,'#212533',x,y+h-1,w,1);px(c,'#242638',x+w-1,y,1,h);
  if(n%5===0){px(c,'#3d4253',x+2,y+5,3,1);px(c,'#1f2636',x+8,y+7,4,1);}
 }
}
function rug(c,x,y,w,h){
 px(c,'#1d1b2b',x,y,w,h);px(c,'#74546b',x+1,y+1,w-2,h-2);
 px(c,'#322641',x+3,y+3,w-6,h-6);px(c,'#43344e',x+4,y+4,w-8,h-8);
 for(let yy=y+9;yy<y+h-7;yy+=13)for(let xx=x+8;xx<x+w-8;xx+=21){
  const n=hash(xx,yy),co=['#ad7389','#527a87','#af906b','#776888'][n%4];
  if(n%2){px(c,co,xx,yy,5,1);px(c,co,xx+1,yy-1,3,3);}else{px(c,co,xx,yy,1,5);px(c,co,xx-2,yy+2,5,1);}
 }
}
function lamp(c,x,y){
 px(c,'#191824',x-5,y-2,10,14);px(c,'#60445d',x-4,y-1,8,11);px(c,'#8e6676',x-3,y,6,2);
 px(c,'#eab97b',x-2,y+3,4,6);px(c,'#fff0be',x-1,y+3,2,4);px(c,'#d99469',x-4,y+9,8,1);
}
export function drawArcadeAnnexGround(c){
 // Near-identical plane and wall height preserve the original projection.
 // The doorway paints over the old right wall only inside the open throat.
 tileFloor(c,A.left,A.top,A.right,A.bottom);
 px(c,'#201b2b',A.left-5,0,A.right-A.left+10,A.top);
 for(let y=3;y<A.top-7;y+=6)for(let x=A.left+1-(y%12===3?6:0);x<A.right;x+=16){
  const l=Math.max(A.left,x),w=Math.min(x+15,A.right)-l;if(w<1)continue;
  px(c,['#33273e','#383049','#3b3146','#453348'][hash(x,y)%4],l,y,w,5);px(c,'#51435e',l,y,w-1,1);
 }
 for(const x of [A.left-5,A.right]){
  px(c,'#1c1a29',x,0,7,A.bottom);px(c,'#79516b',x+1,3,2,A.bottom-3);px(c,'#ae7d88',x+2,4,1,A.bottom-4);px(c,'#36576b',x+3,34,2,A.bottom-34);
 }
 px(c,'#502f49',A.left+2,28,A.right-A.left-4,2);px(c,'#ecae85',A.left+2,29,A.right-A.left-4,1);
 px(c,'#171927',A.left+2,30,A.right-A.left-4,4);px(c,'#629b9f',A.left+2,33,A.right-A.left-4,1);
 const sx=(A.left+A.right)/2;
 px(c,'#171522',sx-80,2,160,23);px(c,'#795063',sx-78,3,156,21);
 px(c,'#262237',sx-75,5,150,17);px(c,'#578a92',sx-72,6,144,1);px(c,'#b68382',sx-72,20,144,1);
 text(c,'THE GAME GALLERY',sx,10,'#f9db9e',2);
 lamp(c,A.left+14,15);lamp(c,A.right-14,15);
 px(c,'#201b29',A.left-5,A.bottom,A.right-A.left+10,9);px(c,'#76516b',A.left-4,A.bottom,A.right-A.left+9,4);
 px(c,'#d09b8b',A.left-3,A.bottom+1,A.right-A.left+7,1);px(c,'#40727d',A.left-3,A.bottom+4,A.right-A.left+7,1);
 rug(c,549,158,135,80);rug(c,702,245,91,57);
 // Brass thresholds and rose-lit side jamb ends. Floor remains seamless
 // through the entire 54px open throat; no painted closed door or collision.
 tileFloor(c,D.left,D.top,D.right,D.bottom);
 for(const x of [512,540]){
  px(c,'#806c69',x-2,D.top+2,4,D.bottom-D.top-4);px(c,'#b1a48b',x-1,D.top+4,1,D.bottom-D.top-8);
  px(c,'#493a50',x-5,D.top-5,11,7);
  px(c,'#b77d81',x-4,D.top-4,9,2);
  px(c,'#252134',x-5,D.bottom-1,11,8);
  px(c,'#8b5d79',x-4,D.bottom+1,9,2);
 }
 px(c,'#504052',D.left,D.top,D.right-D.left,1);px(c,'#504052',D.left,D.bottom-1,D.right-D.left,1);
 // Arrow in the floor as a readable navigation cue, away from controls.
 poly(c,'#79647f',[[520,101],[529,101],[529,97],[537,105],[529,113],[529,109],[520,109]]);
 poly(c,'#c89b9b',[[522,103],[531,103],[531,100],[535,105],[531,110],[531,107],[522,107]]);
}
function pinball(c,o){
 const {x,y}=o,jungle=o.id==='jungle-temple-pinball',r=(col,a,b,w,h)=>px(c,col,x+a,y+Math.round(b*1.24),w,Math.max(1,Math.round(h*1.24)));
 const pg=(col,pts)=>poly(c,col,pts.map(([xx,yy])=>[x+xx,y+Math.round(yy*1.24)]));
 const dark=jungle?'#263a36':'#3c2625',mid=jungle?'#546d4d':'#9f633c',light=jungle?'#a7be78':'#e1ae6e',deck=jungle?'#314d40':'#b0814b',edge=jungle?'#72857a':'#aeb1a7',metal=jungle?'#b6c8b0':'#ddd7b3';
 // Independent cabinet, visible near leg planes and thin feet. Backbox is
 // supported by the rails. Silver edge separates painted sides from glass.
 r('#141923',-22,15,44,13);for(const d of [-1,1]){
  const xx=d*17-2;r('#263040',xx,12,5,16);r(edge,xx+1,13,2,14);r('#151a24',xx-1,27,7,2);
 }
 r('#191923',-22,-46,44,20);r(dark,-21,-45,42,19);r(mid,-20,-44,40,16);r(light,-20,-44,40,1);
 r('#29252c',-18,-42,36,13);
 if(jungle){r('#50694c',-15,-40,30,4);r('#839968',-11,-40,22,1);r('#bcad6e',-9,-39,18,2);text(c,'TEMPLE',x,y-43,'#e6d591',1);}
 else{r('#c77c48',-17,-40,34,4);r('#ecd5a0',-14,-39,28,1);text(c,'WILD WEST',x,y-43,'#e8c78e',1);}
 pg('#161b24',[[-18,-26],[18,-26],[22,15],[19,19],[-19,19],[-22,15]]);
 pg(dark,[[-17,-25],[17,-25],[21,16],[-21,16]]);
 r(mid,-20,7,40,9);r(light,-20,8,40,1);r('#151a27',-19,17,38,2);
 pg(edge,[[-17,-25],[17,-25],[21,7],[-21,7]]);pg('#252832',[[-15,-24],[15,-24],[19,5],[-19,5]]);pg(deck,[[-14,-22],[14,-22],[17,5],[-17,5]]);
 // Sloped playfield, ball guides, specific mechanical targets and two
 // flippers. Their contrasting shapes read at 44 native pixels across.
 r(light,-14,-22,28,1);pg(light,[[-14,-21],[-13,-21],[-16,4],[-17,4]]);pg(edge,[[14,-21],[15,-21],[18,4],[17,4]]);
 r('#2e3038',11,-20,3,22);r(metal,13,-18,1,22);
 for(const [bx,by] of [[-8,-13],[4,-15],[-4,-5]]){
  ellipse(c,dark,x+bx,y+Math.round((by+1)*1.24),4,3);ellipse(c,light,x+bx,y+Math.round(by*1.24),3,2);r(metal,bx-2,by-1,2,1);
 }
 if(jungle){
  // Little stepped idol and mossy stone retaining blocks.
  r('#35473b',-4,-22,9,8);r('#768d61',-3,-21,7,3);r('#d1bf79',-2,-20,2,1);r('#d1bf79',2,-20,2,1);
  r('#60785e',-13,-4,4,3);r('#9cac78',-13,-5,5,1);r('#536e58',3,-8,5,3);
 }else{
  // Sheriff-star bumper, tiny saloon roof and bank targets.
  r('#6c442b',-4,-21,8,5);r('#e2ac68',-6,-22,12,2);r('#282c35',-1,-19,2,3);
  r('#e5c382',-10,-8,7,1);r('#e5c382',-7,-11,1,7);r('#e9d4a0',-8,-9,3,3);
 }
 const fp=jungle?'#a3b6a1':'#edc48f';pg(fp,[[-13,-1],[-5,2],[-5,4],[-13,2]]);pg(fp,[[12,-1],[4,2],[4,4],[12,2]]);
 r('#f1c28b',-18,10,3,2);r('#90c5b3',15,10,3,2);r('#232530',-7,12,14,3);r('#d0ac7e',-5,12,10,1);
 r('#eff2de',-15,-23,2,1);pg('#cbdcd7',[[-15,-22],[-14,-22],[-15,-16],[-16,-16]]);r('#667a7c',-13,3,26,1);
 if(jungle){r('#455e49',-17,12,8,4);r('#8eaa73',-16,13,2,1);r('#8eaa73',-14,14,2,1);r('#667d58',12,12,5,3);}
 else{r('#ca8b5d',-16,11,4,1);r('#d8b67d',-15,10,2,4);r('#ca8b5d',12,11,5,1);r('#d8b67d',14,10,1,3);}
}
const lanePoint=(o,x,s,z=0)=>({x:o.x+x*(1-s*.001),y:o.y+o.hy-6-s*.88-z*.9});
function pinballBall(c,o,time){
 const shift=Math.sin(time*.95+o.x)*7,by=(-11+Math.sin(time*1.8)*10)*1.24;
 ellipse(c,'#232a32',o.x+shift,o.y+by+1,1.5,1);px(c,'#f5f1d2',o.x+shift-1,o.y+by-1,2,2);
}
function lanePoly(c,o,col,pts){poly(c,col,pts.map(([x,s,z=0])=>{const p=lanePoint(o,x,s,z);return [p.x,p.y]}));}
function ballSprite(c,p,shadow,spin=0){ellipse(c,'#544233',shadow.x,shadow.y+2,3,1);ellipse(c,'#282b37',p.x,p.y,3,3);ellipse(c,'#6f858d',p.x,p.y-1,2.5,2);px(c,'#ccdcd2',p.x-1,p.y-2,2,1);px(c,'#f8f1d7',p.x-1,p.y-2);px(c,'#485868',p.x+Math.sin(spin),p.y+1,2,1);}
function paintSkeeLane(c,o){
 const {x,y,hx,hy}=o,r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 // Long, raised wooden lane with a real backboard, support feet and the
 // metal ball return. The lower edge's contact plane matches collision.
 r('#191c28',-hx+1,hy-13,2*hx-2,13);
 for(const d of [-1,1]){const xx=d*25-2;r('#3f3545',xx,hy-12,5,11);r('#986d54',xx+1,hy-11,2,8);r('#151925',xx-2,hy-2,8,3);}
 r('#1b1d29',-30,-hy-27,60,44);r('#543547',-28,-hy-26,56,43);r('#b2745f',-27,-hy-25,54,2);r('#b97866',-27,-hy-25,2,38);
 r('#252338',-25,-hy-22,50,14);r('#6d4754',-23,-hy-21,46,1);
 text(c,'SKEE-BALL',x,y-hy-18,'#f3cf9c');
 r('#21252d',-24,-hy-7,48,15);r('#5c5556',-22,-hy-5,44,1);

 // Cabinet side apron, shadow, track and back rails.
 lanePoly(c,o,'#222531',[[-31,0],[31,0],[28,130,8],[-28,130,8]]);
 lanePoly(c,o,'#745056',[[-29,0],[29,0],[26,130,8],[-26,130,8]]);
 lanePoly(c,o,'#a66b48',[[-26,0],[26,0],[24,128,8],[-24,128,8]]);
 lanePoly(c,o,'#e0ad70',[[-24,2],[24,2],[24,54],[-24,54]]);
 lanePoly(c,o,'#d4985b',[[-24,54],[24,54],[24,69,8],[-24,69,8]]);
 // Target surface, ring holes, raised rim and a miss gutter.
 lanePoly(c,o,'#775146',[[-24,69,8],[24,69,8],[24,128,8],[-24,128,8]]);
 lanePoly(c,o,'#bd8f60',[[-21,74,8],[21,74,8],[21,126,8],[-21,126,8]]);
 for(const sign of [-1,1]){
  lanePoly(c,o,'#31505a',[[sign*28,0],[sign*31,0],[sign*28,131,8],[sign*25,131,8]]);
  lanePoly(c,o,'#7e9794',[[sign*28,0],[sign*29,0],[sign*26,131,8],[sign*25,131,8]]);
 }
 for(const pos of [7,31,50,54,69]){const l=lanePoint(o,-23,pos,pos>54?(pos-54)/15*8:0),r=lanePoint(o,23,pos,pos>54?(pos-54)/15*8:0);px(c,pos===69?'#e5b982':'#c68f58',l.x,l.y,r.x-l.x,1);}
 for(let pos=10;pos<49;pos+=9)for(let ax=-19;ax<24;ax+=7){
  const p=lanePoint(o,ax,pos,0);if(hash(ax,pos)%3===0)px(c,'#bc8652',p.x,p.y,3,1);
 }
 for(const t of TARGETS){const p=lanePoint(o,t.x,t.s,BALL.targetHeight);
  ellipse(c,'#46373a',p.x,p.y+1,t.r+1,t.r*.67+1);ellipse(c,t.score===100?'#f7c06c':'#d9ba8a',p.x,p.y,t.r+1,t.r*.58+1);
  ellipse(c,'#20222d',p.x,p.y,t.r,t.r*.61);
  text(c,t.score,p.x,p.y-2,'#fff0c5');
 }
 const gutter=lanePoint(o,0,76,BALL.targetHeight);ellipse(c,'#996c50',gutter.x,gutter.y,6,3);text(c,'10',gutter.x,gutter.y-2,'#fff0bc');
 r('#242936',-28,hy-7,8,6);r('#78928f',-27,hy-6,6,1);
}
function drawSkeeDynamics(c,o,time,st){
 const {x,y,hx,hy}=o,r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 const score=st?.score??0,left=st?.left??BALL.balls;
 r('#21252d',-23,-hy-3,46,8);
 text(c,String(score).padStart(4,'0'),x-8,y-hy-2,'#f3b970');text(c,left,x+18,y-hy-2,'#9be0bf');
 if(st?.award?.target&&st.flash>0){const t=st.award.target,p=lanePoint(o,t.x,t.s,BALL.targetHeight);ellipse(c,'#e8ed98',p.x,p.y,t.r+1,t.r*.58+1);ellipse(c,'#20222d',p.x,p.y,t.r,t.r*.61);text(c,t.score,p.x,p.y-2,'#f7f7c6');}
 const ball=st?.ball;let pos=ball&&ball.phase!=='return'&&ball.phase!=='finished'?lanePoint(o,ball.x,ball.s,ball.z):null;
 // Attract mode reserves a ball in the local return track. During a round
 // the projected shadow uses the actual lane/deck surface under the ball.
 if(!st){const s=8+Math.pow((time*.38)%1,2)*100;pos=lanePoint(o,0,s,s>69?8:0);ballSprite(c,pos,pos,time*6);}
 else if(st.mode==='return'){
  const q=Math.min(1,st.ball.age/1.08),s=st.ball.s*(1-q),p=lanePoint(o,26,s,Math.max(0,(s-54)/15*8));ballSprite(c,p,p,time*8);
 }
 else if(pos){const floorZ=Math.min(8,Math.max(0,(ball.s-54)/15*8));ballSprite(c,pos,lanePoint(o,ball.x,ball.s,floorZ),ball.spin);}
 // Aim guide and strength bar appear only while the real ball is ready.
 if(st?.mode==='ready'){
  for(let n=1;n<=6;n++){const s=8+n*6,p=lanePoint(o,Math.tan(st.aim)*s,s);if(Math.abs(Math.tan(st.aim)*s)<23)px(c,n%2?'#f6f0bd':'#a59e76',p.x,p.y,2,1);}
  r('#3a303d',-22,hy-4,44,5);r('#875c54',-21,hy-3,42,2);r('#f5bd70',-21,hy-3,Math.round(42*st.charge),2);
 }
 if(st?.award&&st.flash>0){const m=st.award.score?('+'+st.award.score):'MISS';text(c,m,x,y-hy-33,st.award.score?'#ffdc83':'#cf8890');}
 if(st?.mode==='finished'){r('#25223c',-24,-8,48,14);r('#ceab83',-24,-8,48,1);text(c,'FINAL',x,y-5,'#f5d393');}
}
const fixedArt=new Map();
function paintFixed(c,o){
 const isSkee=o.kind==='skee-ball',key=o.id;
 let sprite=fixedArt.get(key),now=globalThis.performance?.now?.()??Date.now();
 // Small retained surfaces are cheap but not trusted forever: a lost GPU
 // backing store may silently render transparent. Sample an opaque pixel
 // periodically (and context-loss status each frame) and recreate if needed.
 if(sprite&&(sprite.pen.isContextLost?.()||now>=sprite.nextCheck)){
  let healthy=false;
  try{healthy=!sprite.pen.isContextLost?.()&&sprite.pen.getImageData(sprite.ox,sprite.sampleY,1,1).data[3]>0;}catch{}
  if(!healthy){fixedArt.delete(key);sprite=null;}else sprite.nextCheck=now+1200;
 }
 if(!sprite){
  const w=Math.ceil(o.hx*2+12),h=Math.ceil(o.hy*2+75),ox=w/2,oy=o.hy+50;
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?Object.assign(document.createElement('canvas'),{width:w,height:h}):null;
  if(canvas){const p=canvas.getContext('2d'),local={...o,x:ox,y:oy};if(isSkee)paintSkeeLane(p,local);else pinball(p,local);sprite={canvas,pen:p,ox,oy,sampleY:oy,nextCheck:now+1200};
   // All three machines contain an opaque center playfield pixel.
   try{if(p.getImageData(ox,oy,1,1).data[3]>0)fixedArt.set(key,sprite);else sprite=null;}catch{sprite=null;}}
 }
 if(sprite)c.drawImage(sprite.canvas,Math.round(o.x-sprite.ox),Math.round(o.y-sprite.oy));else if(isSkee)paintSkeeLane(c,o);else pinball(c,o);
}
export function drawArcadeSkeeLane(c,o,time,st){paintFixed(c,o);drawSkeeDynamics(c,o,time,st);}
export function drawArcadeAnnexFurniture(c,o,time=0,skeeState=null){
 if(o.kind==='pinball'){paintFixed(c,o);pinballBall(c,o,time);return true;}
 if(o.kind==='skee-ball'){drawArcadeSkeeLane(c,o,time,skeeState);return true;}
 return false;
}
