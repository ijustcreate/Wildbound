import {drawApprovedArcadeSign} from './felix-arcade-approved-signs.mjs';
// Original native-pixel extension to Felix's arcade. Furniture is drawn at
// expedition scale: 1 world pixel matches the main arcade's cabinet recipes.
import {paintMicroCabinetLogo} from './felix-arcade-micro-logos.mjs';
import {FELIX_ARCADE_ANNEX as A,FELIX_ARCADE_DOORWAY as D} from './felix-arcade-layout.mjs';
import {SKEE_BALL_TARGETS as TARGETS,SKEE_BALL as BALL,SKEE_BALL_RACK as RACK,skeeBallRackView,skeeBallLaunchView,skeeBallEffectiveCharge} from './felix-arcade-skeeball.mjs';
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
 const sx=617;
 px(c,'#171522',sx-61,2,122,23);px(c,'#795063',sx-59,3,118,21);
 px(c,'#262237',sx-56,5,112,17);px(c,'#578a92',sx-53,6,106,1);px(c,'#b68382',sx-53,20,106,1);
 drawApprovedArcadeSign(c,'wildbound-arcade',sx-27,7);
 lamp(c,A.left+14,15);lamp(c,A.right-14,15);
 px(c,'#201b29',A.left-5,A.bottom,A.right-A.left+10,9);px(c,'#76516b',A.left-4,A.bottom,A.right-A.left+9,4);
 px(c,'#d09b8b',A.left-3,A.bottom+1,A.right-A.left+7,1);px(c,'#40727d',A.left-3,A.bottom+4,A.right-A.left+7,1);
 rug(c,549,158,135,80);rug(c,738,245,91,57);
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
// Pinball has a long sloped glass bed, a separately mounted illuminated
// backbox, and a raised cabinet on four feet. Keep the floor footprint, access
// and existing physical orientation; far edges project upward, not sideways.
function pinball(c,o){
 const {x,y}=o,jungle=o.id==='jungle-temple-pinball';
 const r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h),pg=(col,pts)=>poly(c,col,pts.map(([a,b])=>[x+a,y+b]));
 const dark=jungle?'#203a35':'#4a2d27',mid=jungle?'#3f6952':'#ae7046',light=jungle?'#92b47b':'#e1b77f',deck=jungle?'#335c4c':'#a67445',edge='#849699',metal='#d6dcd0',ink='#181d28',gold=jungle?'#b6d394':'#e8c479';
 // Separate cast shadow, rear metal legs and actual floor contacts.
 pg('#1719239b',[[-21,-17],[19,-17],[24,32],[18,35],[-20,35],[-25,32]]);
 for(const sign of [-1,1]){
  const a=sign*15;pg(ink,[[a-2,-17],[a+2,-17],[a+3,9],[a-1,9]]);pg('#64767a',[[a-1,-16],[a+1,-16],[a+2,7],[a,7]]);
  const b=sign*19;pg(ink,[[b-2,14],[b+3,14],[b+sign*2+3,34],[b+sign*2-2,34]]);
  pg(edge,[[b-1,15],[b+2,15],[b+sign*2+2,32],[b+sign*2,32]]);pg(metal,[[b,16],[b+1,16],[b+sign*2+1,30],[b+sign*2,30]]);r(ink,b+sign*2-4,33,9,2);
 }
 // A narrow neck supports the tall backbox rather than a full upright trunk.
 r(ink,-15,-42,30,13);r(dark,-13,-41,26,12);r(edge,-12,-40,1,10);r('#4f5b5c',11,-40,2,10);
 r(ink,-22,-70,44,29);r(dark,-21,-69,42,27);r(mid,-20,-68,40,24);r(light,-20,-68,40,2);r('#566568',18,-67,2,23);
 r(ink,-18,-64,36,17);r(jungle?'#3d6050':'#ad754c',-17,-63,34,15);
 // Backglass is original table-themed picture, not generic marquee lettering.
 if(jungle){
  pg('#25483b',[[-17,-51],[-13,-61],[-9,-61],[-5,-52],[2,-59],[9,-60],[17,-51]]);
  r('#617e5c',-6,-62,12,12);r('#9da975',-5,-63,10,2);r('#294a40',-4,-59,3,3);r('#294a40',1,-59,3,3);r('#d5dc9b',-3,-59,2,1);r('#d5dc9b',2,-59,2,1);r('#8faa78',-1,-59,2,5);
  r('#688b60',-16,-62,1,11);r('#688b60',15,-61,1,10);paintMicroCabinetLogo(c,o.id,(u,v,col)=>r(col,u-9,v-52,1,1));
 }else{
  r('#c88957',-17,-62,34,10);pg('#6f4e43',[[-17,-51],[-11,-58],[-6,-58],[-3,-51],[5,-59],[11,-59],[17,-51]]);
  ellipse(c,'#f1c57d',x+10,y-59,4,4);r('#705138',-13,-59,6,7);r('#d1a669',-15,-60,10,2);r(ink,-11,-56,2,4);
  paintMicroCabinetLogo(c,o.id,(u,v,col)=>r(col,u-9,v-52,1,1));
 }
 r(ink,-16,-44,32,7);r('#312b2a',-15,-43,30,5);text(c,'00000',x,y-43,jungle?'#9bdd92':'#e9b56c',1);
 for(const a of [-18,16]){r('#8e9d97',a,-67,2,2);r('#718280',a,-44,2,2);}
 // A long stepped tapered bed, pronounced side wall and two slim metal rails.
 pg(ink,[[-17,-36],[17,-36],[22,15],[22,24],[19,27],[-19,27],[-22,24],[-22,15]]);
 pg(dark,[[-16,-34],[16,-34],[21,16],[21,24],[-21,24],[-21,16]]);
 pg(mid,[[-16,-33],[-20,16],[-20,22],[-17,19],[-13,-31]]);pg(jungle?'#27483c':'#855235',[[16,-33],[20,16],[20,22],[17,19],[13,-31]]);
 pg(edge,[[-17,-35],[17,-35],[21,15],[-21,15]]);pg(ink,[[-15,-33],[15,-33],[19,13],[-19,13]]);pg(deck,[[-14,-32],[14,-32],[17,12],[-17,12]]);
 // Inlaid table graphic and actual miniature targets: sheriff medallion or moss idol.
 if(jungle){pg('#4f7c5e',[[0,-29],[11,-17],[7,2],[0,9],[-8,1],[-11,-17]]);pg('#6d9a70',[[0,-25],[7,-17],[5,1],[0,6],[-5,1],[-7,-17]]);r('#263d35',-5,-29,10,8);r('#91ae7f',-4,-30,8,2);r('#cadd9d',-3,-27,2,2);r('#cadd9d',1,-27,2,2);r('#9ead80',-1,-25,2,4);}
 else{pg('#9f6841',[[0,-29],[11,-17],[8,3],[0,9],[-8,3],[-11,-17]]);ellipse(c,'#b7844e',x,y-7,8,6);pg('#d5ae71',[[0,-14],[2,-9],[7,-9],[3,-6],[5,-2],[0,-4],[-5,-2],[-3,-6],[-7,-9],[-2,-9]]);r('#6c442b',-5,-30,10,6);r('#e2ac68',-7,-31,14,2);r(ink,-1,-28,2,4);}
 // Rails and channels stay clear of the moving ball. Three physical pop bumpers.
 pg(metal,[[-16,-34],[-14,-34],[-18,13],[-20,13]]);pg('#9aafa8',[[16,-34],[18,-34],[20,13],[18,13]]);
 for(const [bx,by] of [[-9,-19],[5,-21],[-3,-9]]){ellipse(c,ink,x+bx,y+by+1,4,3);ellipse(c,light,x+bx,y+by,3,3);ellipse(c,gold,x+bx,y+by-1,2,1);r(metal,bx-1,by-2,1,1);}
 r(ink,12,-29,3,39);r(edge,13,-27,1,36);r(metal,14,-30,1,40);r(gold,-10,-2,2,2);r(gold,7,-3,2,2);
 // Two rubber flippers, slingshot lanes and a real central drain.
 pg(ink,[[-14,0],[-9,3],[-11,7],[-16,6]]);pg(ink,[[14,0],[9,3],[11,7],[16,6]]);pg(light,[[-13,1],[-10,3],[-12,5],[-14,5]]);pg(light,[[13,1],[10,3],[12,5],[14,5]]);
 pg(gold,[[-12,5],[-4,8],[-4,10],[-12,8]]);pg(gold,[[12,5],[4,8],[4,10],[12,8]]);r(ink,-3,11,6,3);
 // Glass reflection is thin, stepped and never obscures the tiny ball.
 pg('#d0ead95c',[[-13,-30],[-11,-30],[-14,-10],[-16,-10]]);r('#edf1d0',-15,-32,4,1);r('#28383c',-19,14,38,1);
 // Front lock bar, themed side art, coin door, flipper buttons and plunger.
 r(edge,-21,15,42,3);r(metal,-20,15,40,1);r(mid,-20,18,40,6);r(light,-20,18,40,1);r(ink,-7,19,14,7);r('#4a5252',-6,20,12,5);r('#151c22',-4,21,4,2);r(metal,2,21,2,2);r(gold,-6,25,12,1);
 if(jungle){r('#80a76f',-17,21,5,2);r('#b0c48b',-16,20,3,1);r('#80a76f',12,21,5,2);}else{r('#d6ae72',-17,20,5,1);r('#d6ae72',-15,19,1,4);r('#d6ae72',12,21,5,1);r('#d6ae72',15,19,1,4);}
 r(ink,-22,11,3,4);r(gold,-22,12,2,2);r(ink,19,11,3,4);r(gold,20,12,2,2);
 r(ink,15,18,5,3);r(edge,17,20,2,5);r(metal,16,25,4,2);r('#697b7a',-18,24,4,1);r('#697b7a',14,24,4,1);
}
const lanePoint=(o,x,s,z=0)=>({x:o.x+x*(1-s*.001),y:o.y+o.hy-6-s*.88-z*.9});
function pinballBall(c,o,time){
 const shift=Math.sin(time*.95+o.x)*9,by=-11+Math.sin(time*1.8)*17;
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
 drawApprovedArcadeSign(c,'skee-ball',x-21,y-hy-20);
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
 // Full-width trough catches misses from the above deck and slopes toward
 // the visibly open 10-point cup. Keep it separate from the launch ramp.
 lanePoly(c,o,'#503c40',[[-23,78,8],[23,78,8],[23,73,8],[-23,73,8]]);
 lanePoly(c,o,'#b17e56',[[-23,78,8],[-5,76,8],[-5,74,8],[-23,74,8]]);
 lanePoly(c,o,'#b17e56',[[23,78,8],[5,76,8],[5,74,8],[23,74,8]]);
 const gutter=lanePoint(o,0,76,BALL.targetHeight);ellipse(c,'#b18b60',gutter.x,gutter.y,7,4);ellipse(c,'#25242d',gutter.x,gutter.y,6,3);text(c,'10',gutter.x,gutter.y-2,'#fff0bc');
 // A dedicated, visible eight-ball reserve cradle on the left-hand apron.
 // It shares the machine's existing side footprint; a separate concealed
 // spent-ball chute on the right never feeds back into this rack.
 const sx=RACK.x;
 lanePoly(c,o,'#28232b',[[sx-5,4],[sx+5,4],[sx+5,75],[sx-5,75]]);
 lanePoly(c,o,'#565461',[[sx-4,5],[sx+4,5],[sx+4,74],[sx-4,74]]);
 lanePoly(c,o,'#222d37',[[sx-3,6],[sx+3,6],[sx+3,72],[sx-3,72]]);
 lanePoly(c,o,'#879b9a',[[sx-4,5],[sx-3,5],[sx-3,74],[sx-4,74]]);
 lanePoly(c,o,'#a07b62',[[sx+3,6],[sx+4,6],[sx+4,74],[sx+3,74]]);
 for(let i=0;i<BALL.balls;i++){const p=lanePoint(o,sx,RACK.start+i*RACK.spacing);ellipse(c,'#101b28',p.x,p.y+1,2.6,1.6);}
 const opening=lanePoint(o,sx,RACK.entry);ellipse(c,'#101620',opening.x,opening.y-2,4,3);
 px(c,'#ad9b79',opening.x-4,opening.y-5,8,1);
 const exit=lanePoint(o,sx,5);px(c,'#a98f65',exit.x-3,exit.y+3,7,1);
 r('#242936',24,hy-7,7,6);r('#78928f',25,hy-6,5,1);
}
function drawSkeeDynamics(c,o,time,st,best=0){
 const {x,y,hx,hy}=o,r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 const score=st?.score??0,left=st?.left??0;
 r('#21252d',-23,-hy-3,46,8);
 text(c,'BEST '+String(best).padStart(4,'0'),x,y-hy-11,'#f3d59d');
 text(c,String(score).padStart(4,'0'),x-8,y-hy-2,'#f3b970');text(c,left,x+18,y-hy-2,'#9be0bf');
 if(st?.award?.target&&st.flash>0){const t=st.award.target,p=lanePoint(o,t.x,t.s,BALL.targetHeight);ellipse(c,'#e8ed98',p.x,p.y,t.r+1,t.r*.58+1);ellipse(c,'#20222d',p.x,p.y,t.r,t.r*.61);text(c,t.score,p.x,p.y-2,'#f7f7c6');}
 for(const reserve of skeeBallRackView(st)){
  const p=lanePoint(o,reserve.x,reserve.s,reserve.z);ballSprite(c,p,p,reserve.spin);
 }
 const ball=st?.ball,launch=skeeBallLaunchView(st);
 if(launch){const p=lanePoint(o,launch.x,launch.s,launch.z);ballSprite(c,p,p,launch.spin);}
 else if(st?.mode==='return'){
  const q=Math.min(1,st.ball.age/1.08);
  if(q<.86){
   // The spent ball leaves beside the opposite rail and vanishes into the
   // locked drain; the reserve rack on the left stays depleted.
   const s=st.ball.s*(1-q),p=lanePoint(o,26,s,Math.max(0,(s-54)/15*8));
   c.save();c.globalAlpha*=Math.min(1,(.86-q)*8);ballSprite(c,p,p,time*8);c.restore();
  }
 }else if(ball&&ball.phase!=='finished'){
  const pos=lanePoint(o,ball.x,ball.s,ball.z),floorZ=Math.min(8,Math.max(0,(ball.s-54)/15*8));
  if(ball.phase==='sink'&&ball.sinkTarget){const t=ball.sinkTarget,p=lanePoint(o,t.x,t.s,BALL.targetHeight);c.save();c.beginPath();c.ellipse(p.x,p.y,t.r,t.r*.63,0,0,Math.PI*2);c.clip();c.globalAlpha*=1-ball.sinkProgress*.65;ballSprite(c,pos,p,ball.spin);c.restore();}
  else{
   if(ball.rimContact&&ball.rimContact.fade>0){const q=ball.rimContact,p=lanePoint(o,q.x,q.s,BALL.targetHeight);
    c.save();c.globalAlpha*=Math.min(.85,q.fade);px(c,'#f3d6a0',p.x-1,p.y,3,1);c.restore();
   }
   ballSprite(c,pos,lanePoint(o,ball.x,ball.s,floorZ),ball.spin);
  }
 }
 // Aim guide and strength bar appear only while the real ball is ready.
 if(st?.mode==='ready'){
  for(let n=1;n<=6;n++){const s=8+n*6,p=lanePoint(o,Math.tan(st.aim)*s,s);if(Math.abs(Math.tan(st.aim)*s)<23)px(c,n%2?'#f6f0bd':'#a59e76',p.x,p.y,2,1);}
  r('#3a303d',-22,hy-4,44,5);r('#875c54',-21,hy-3,42,2);r('#f5bd70',-21,hy-3,Math.round(42*skeeBallEffectiveCharge(st.charge)),2);r('#fff1be',-21+Math.round(42*.22),hy-4,1,4);
 }
 if(st?.award&&st.flash>0){const m=st.award.score?('+'+st.award.score):'MISS';text(c,m,x,y-hy-33,st.award.score?'#ffdc83':'#cf8890');}
 if(st?.mode==='loading'){text(c,'LOAD',x,y-hy-33,'#a8cfc5');}
 if(st?.mode==='finished'){
  // Per-lane result plate stays inside the lower deck. The backboard retains
  // its own best, the scoring cups remain visible and other lanes keep playing.
  r('#171e2a',-29,-2,58,51);r('#7b4d45',-28,-3,56,51);
  r('#e2b77a',-27,-2,54,48);r('#344750',-26,0,52,45);r('#1e2a38',-25,1,50,43);
  r('#516c6e',-24,2,48,1);r('#b18a67',-24,43,48,1);
  text(c,'ROUND END',x,y+5,'#f4d69f');text(c,String(score).padStart(4,'0'),x,y+13,'#ffe5a0',2);
  // Tiny ledger of the actual eight rolls, including missed shots.
  for(let i=0;i<BALL.balls;i++){
   const v=st.results[i],sx=-24+(i%4)*12,sy=27+Math.floor(i/4)*8;
   r(v===100?'#8e683d':v>0?'#355c63':'#573740',sx,sy,11,7);
   r(v===100?'#e7b86e':v>0?'#729d9c':'#986b75',sx,sy,11,1);
   text(c,v==null?'-':v,x+sx+5,y+sy+1,v===100?'#fff1b1':v>0?'#d5edcb':'#f1b5ae');
  }
 }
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
export function drawArcadeSkeeLane(c,o,time,st,best=0){paintFixed(c,o);drawSkeeDynamics(c,o,time,st,best);}
export function drawArcadeAnnexFurniture(c,o,time=0,skeeState=null){
 if(o.kind==='pinball'){paintFixed(c,o);pinballBall(c,o,skeeState?.active?time:0);return true;}
 if(o.kind==='skee-ball'){drawArcadeSkeeLane(c,o,time,skeeState?.state??(skeeState?.mode?skeeState:null),skeeState?.best??0);return true;}
 return false;
}
