import {skyYaw,skyBombForwardY} from './felix-arcade-sky-flight-heading.mjs';
import {drawSkyArmy,drawSkyCrate,drawSkyShieldBase,drawSkyTurretArm} from './felix-arcade-sky-armies.mjs';
import {paintNativeSkyDragon} from './felix-arcade-sky-dragon-pixels.mjs';
import {paintNativeSkyAircraft} from './felix-arcade-sky-aircraft-pixels.mjs';
// Native 1px clusters: hand-authored cut silhouettes and original Wildbound ocean routes.
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296};
function disc(c,x,y,rx,ry,col){for(let v=-ry;v<=ry;v++){const w=Math.floor(rx*Math.sqrt(Math.max(0,1-v*v/(ry*ry))));rect(c,x-w,y+v,w*2+1,1,col);}}
function poly(c,points,col){for(let y=Math.floor(Math.min(...points.map(p=>p[1])));y<Math.ceil(Math.max(...points.map(p=>p[1])));y++){const a=[];for(let i=0,j=points.length-1;i<points.length;j=i++){const [x1,y1]=points[j],[x2,y2]=points[i];if((y1>y+.5)===(y2>y+.5))continue;a.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));}a.sort((a,b)=>a-b);for(let i=0;i+1<a.length;i+=2)rect(c,a[i],y,a[i+1]-a[i],1,col);}}
const PALETTES=[['#245668','#326f7f','#497f87','#ccbb80','#7d984e','#456b49','#9bb76c'],['#244b59','#346c70','#538781','#baa56a','#718f5a','#315a49','#8daa64'],['#344b62','#526572','#6f8484','#b68c5c','#875a47','#52394b','#bd9255'],['#2b5277','#3d7397','#6099ae','#c2ddcf','#92b7bd','#607e93','#e1e7d0'],['#242b51','#374e76','#5d739a','#b09ab0','#756f98','#4a557f','#b6ced3']];
// Connected irregular shoreline: the same seeded contour at each erosion step,
// preventing round stamp islands and water/sand seams as the ground scrolls.
function coast(c,x,y,rx,ry,col,key,pad=0){const hh=Math.max(2,ry+pad),ww=Math.max(2,rx+pad),phase=hash(key*91)*6.28;for(let v=-Math.floor(hh);v<=hh;v++){const q=v/hh,shape=Math.sqrt(Math.max(0,1-q*q)),lobe=.85+.18*Math.sin(q*5+phase)+.12*Math.sin(q*11+phase*.7),shift=Math.sin(q*4+phase)*ww*.13,half=ww*shape*lobe;rect(c,x+shift-half,y+v,Math.max(1,2*half),1,col);}}
function island(c,x,y,rx,ry,p,key){coast(c,x,y+2,rx,ry,p[1],key,7);coast(c,x,y,rx,ry,p[2],key,3);coast(c,x,y,rx,ry,p[3],key);coast(c,x-1,y-2,rx,ry,p[4],key,-5);coast(c,x+4,y+3,Math.max(2,rx*.48),Math.max(2,ry*.55),p[5],key+17);for(let j=0;j<18;j++){const a=hash(key*211+j*17)*Math.PI*2,r=Math.sqrt(hash(key*83+j*73)),xx=x+Math.cos(a)*rx*.57*r,yy=y+Math.sin(a)*ry*.65*r,sz=2+Math.floor(hash(key+j*997)*5);disc(c,xx+1,yy+1,sz,sz*.7,p[5]);disc(c,xx,yy,sz-1,sz-1,p[4]);rect(c,xx-sz+2,yy-sz+2,2,1,p[6]);}for(let j=0;j<7;j++){const a=hash(key*9+j*33)*Math.PI*2,xx=x+Math.cos(a)*rx*.69,yy=y+Math.sin(a)*ry*.73;rect(c,xx,yy+1,3,2,'#6a6555');rect(c,xx-1,yy,3,1,'#8e8c72');rect(c,xx-1,yy-1,2,1,'#b9b49a');}if(rx>21&&key%4===0){rect(c,x-10,y-ry+12,20,5,'#5c5d57');rect(c,x-8,y-ry+13,16,1,'#c7b78c');for(let i=-7;i<=7;i+=5)rect(c,x+i,y-ry+16,3,2,'#ab9b7a');}}
function terrainRows(stage,scroll,left,right,seaStartRow){
 const w=right-left,base=Math.floor(scroll/112),off=scroll%112,rows=[],islands=[];
 for(let row=-2;row<4;row++){const k=base-row,yy=row*112+off;rows.push({k,yy});if(stage===3&&Number.isInteger(seaStartRow)&&k>=seaStartRow)continue;for(let j=0;j<2;j++){const n=k*19+j*37+stage*101;if(j&&hash(n)<.52)continue;
 const side=hash(k*71+stage*53)>.5?1:-1;
 const x=j?left+w*(side>0?.18:.82):left+w*(.5+side*(.12+hash(n*27)*.08)),y=yy+48+hash(n*31)*16,rx=j?15+hash(n*13)*16:55+hash(n*13)*15,ry=j?19+hash(n*41)*16:40+hash(n*41)*16;
 islands.push({id:'land:'+stage+':'+k+':'+j,row:k,key:n,x,y,rx,ry});}}return {rows,islands};
}
// Same seeded shoreline formula as coast(): ground impacts use the visible
// sand/land extent, not a rectangular island approximation or biome name.
export function skySurfaceAt(stage,scroll,x,y,left=83,right=300,seaStartRow,shieldArena=false){
 if(stage===4&&shieldArena)return skyShieldLandAt(x,y)?'land':'water';
 const {islands}=terrainRows(stage,scroll,left,right,seaStartRow);
 for(const a of islands){const v=y-a.y,hh=Math.max(2,a.ry),ww=Math.max(2,a.rx);if(Math.abs(v)>hh)continue;
  const q=v/hh,shape=Math.sqrt(Math.max(0,1-q*q)),phase=hash(a.key*91)*6.28,lobe=.85+.18*Math.sin(q*5+phase)+.12*Math.sin(q*11+phase*.7),shift=Math.sin(q*4+phase)*ww*.13,half=ww*shape*lobe;
  if(x>=a.x+shift-half&&x<=a.x+shift+half)return 'land';}
 return 'water';
}
export function skySurfaceLayout(stage,scroll,left=83,right=300,seaStartRow){
 const {rows,islands}=terrainRows(stage,scroll,left,right,seaStartRow),out=[];
 // Use the actual island centers and retain their row identity as they scroll.
 // One fort per row, with adequate land footprint; no floating structures.
 for(const {k,yy} of rows){const possible=islands.filter(a=>a.row===k&&a.x>left+15&&a.x<right-15&&a.rx>20&&a.ry>23);
  if(possible.length){const a=possible.sort((a,b)=>b.rx-a.rx)[0],types=['turret','fort','hangar'],side=a.x<(left+right)/2?1:-1;
   out.push({id:'site:'+stage+':'+k,row:k,type:types[Math.floor(hash(a.key*119+91)*types.length)],x:a.x-17*side,y:a.y-6});
   if((k%2+2)%2===0)out.push({id:'army:'+stage+':'+k,row:k,type:'army',x:a.x+18*side,y:a.y+10});
   else out.push({id:'crate:'+stage+':'+k,row:k,type:'crate',x:a.x+18*side,y:a.y+10});}
  const y=yy+70+hash(k*67+stage*83)*19;
  const lanes=Array.from({length:8},(_,j)=>left+18+j*(right-left-36)/7),offset=Math.floor(hash(k*91+stage*813)*lanes.length);
  // The same seeded candidate and surrounding rows are used each frame,
  // reject boats that would intersect shore rather than shifting them later.
  for(let j=0;j<lanes.length;j++){const x=lanes[(j+offset)%lanes.length];
   if(islands.some(a=>((x-a.x)/(a.rx*1.3+15))**2+((y-a.y)/(a.ry*1.18+17))**2<1))continue;
   out.push({id:'boat:'+stage+':'+k,row:k,type:hash(k*33+stage*9)>.6?'gunboat':'patrol',x,y});break;
  }
 }
 return out;
}
const islandCache=new Map();
function paintIsland(c,a,p){island(c,a.x,a.y,a.rx,a.ry,p,a.key);
 if(a.rx<23)return;for(let j=0;j<5;j++){const dx=(hash(a.key*113+j*29)-.5)*a.rx*.95,dy=(hash(a.key*79+j*71)-.5)*a.ry*.75;
  const x=a.x+dx,y=a.y+dy;rect(c,x+1,y+2,5,3,p[5]);rect(c,x,y+1,1,4,'#675a43');disc(c,x,y-1,3,3,p[5]);disc(c,x-1,y-2,2,2,p[4]);rect(c,x-1,y-4,2,1,p[6]);}
}
function drawIsland(c,a,p,stage){
 // Same crisp native painter, baked once per deterministic terrain contour.
 // Retain only current/nearby rows. Fall back to direct paint if a surface
 // cannot be allocated or has lost its context.
 if(typeof c.drawImage!=='function'||(typeof OffscreenCanvas!=='function'&&typeof document==='undefined')){paintIsland(c,a,p);return;}
 const key=stage+':'+a.key;
 let entry=islandCache.get(key);
 if(entry?.ctx?.isContextLost?.()){islandCache.delete(key);entry=null;}
 if(entry&&++entry.uses%120===0&&entry.ctx.getImageData){try{if(entry.ctx.getImageData(Math.floor(entry.w/2),Math.floor(entry.h/2),1,1).data[3]===0){islandCache.delete(key);entry=null;}}catch{islandCache.delete(key);entry=null;}}
 try{if(!entry){const w=Math.ceil(a.rx+14)*2,h=Math.ceil(a.ry+14)*2,surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h}),ctx=surface.getContext('2d');
  if(!ctx){paintIsland(c,a,p);return;}paintIsland(ctx,{...a,x:w/2,y:h/2},p);entry={surface,ctx,w,h,uses:0};
  if(islandCache.size>=48)islandCache.delete(islandCache.keys().next().value);islandCache.set(key,entry);
 }
 c.imageSmoothingEnabled=false;c.drawImage(entry.surface,Math.round(a.x-entry.w/2),Math.round(a.y-entry.h/2));}catch{islandCache.delete(key);paintIsland(c,a,p);}
}
export function drawSkyScene(c,stage,scroll,left=83,right=300,seaStartRow,shieldArena=false){const p=PALETTES[Math.max(0,Math.min(4,stage-1))],w=right-left,{rows,islands}=terrainRows(stage,scroll,left,right,seaStartRow);
 rect(c,left,0,w,216,p[0]);for(const {k,yy} of rows){for(let j=0;j<21;j++){const x=left+hash(k*73+j*7+stage*331)*w,y=yy+hash(k*991+j*97)*112;rect(c,x,y,3+hash(k+j*59)*12,1,j%4===0?p[2]:p[1]);if(j%9===0)rect(c,x+4,y+2,3,1,p[1]);}}
 if(!(stage===4&&shieldArena))for(const a of islands)drawIsland(c,a,p,stage);
 const s=scroll*.46,b=Math.floor(s/118),o=s%118;for(let row=-1;row<3;row++){const n=b-row+stage*53;if(hash(n)>.55){const x=left+hash(n*11)*w,y=row*118+o+23;disc(c,x,y,22,7,'#d9e5d521');disc(c,x+11,y-3,18,6,'#d9e5d51d');}}
}
// A dedicated stationary Frostmere arena: a compact glacial shelf fits the
// viewport, leaves a visible water border, and seats all five pylons on land.
// The exact authored polygon also drives impact classification.
const SHIELD_SHORE=[[88,125],[95,104],[104,89],[121,80],[148,85],[173,74],[209,78],[235,84],[267,80],[285,91],[296,113],[293,137],[280,155],[248,171],[213,180],[182,173],[150,177],[118,163],[98,151],[91,138]];
const SHIELD_LAND=[[94,125],[101,108],[109,94],[122,86],[148,91],[174,80],[208,84],[235,90],[266,86],[280,96],[290,114],[286,134],[275,150],[246,165],[212,174],[182,167],[150,171],[121,157],[103,147],[97,136]];
export function skyShieldLandAt(x,y){
 let inside=false;for(let i=0,j=SHIELD_LAND.length-1;i<SHIELD_LAND.length;j=i++){
  const [ax,ay]=SHIELD_LAND[i],[bx,by]=SHIELD_LAND[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }return inside;
}
export function drawSkyShieldIsland(c){
 poly(c,SHIELD_SHORE,'#6b9caf');poly(c,SHIELD_SHORE.map(([x,y])=>[x,Math.min(181,y+2)]),'#adc7ce');
 poly(c,SHIELD_LAND,'#8eaab3');
 const shelf=[[104,122],[112,101],[129,95],[150,99],[174,88],[209,91],[232,99],[263,94],[276,104],[282,119],[276,137],[255,151],[226,159],[207,164],[181,158],[151,164],[127,151],[112,144]];
 poly(c,shelf,'#bbcfd0');
 // A glacial plateau with sparse rock seams, never loud decoration near bases.
 poly(c,[[103,137],[118,151],[151,166],[183,161],[209,168],[246,160],[275,149],[284,137],[277,151],[246,166],[212,174],[182,167],[150,171],[121,157],[103,147]],'#748f9e');
 for(const [x,y] of [[120,97],[145,111],[170,89],[213,97],[250,101],[281,125],[101,130],[130,151],[178,157],[216,150],[262,148]]){
  rect(c,x,y,5,2,'#789aa7');rect(c,x+1,y-1,3,1,'#e1e8dc');rect(c,x+7,y+4,3,1,'#92abb7');
 }
}
export function drawSkyGroundTarget(c,t,time,theme='planes'){
 if(t.type==='shieldbase')return drawSkyShieldBase(c,t,time,theme);
 if(t.type==='army')return drawSkyArmy(c,t,time,theme);
 if(t.type==='crate')return drawSkyCrate(c,t,time,theme);
 if(theme==='dragons')return drawDragonGroundTarget(c,t,time);
 const x=t.x,y=t.y,flash=t.flash>0,lit=flash?'#eedaaf':'#9d9d7e',edge=flash?'#fae4c8':'#c5b89a',ink='#293940',dark='#52625c',shade='#35494b',metal='#829a93';
 if(t.type==='patrol'||t.type==='gunboat'){
  const big=t.type==='gunboat',w=big?7:5,h=big?14:11;
  for(let q=0;q<3;q++){const r=((time*18+q*4)%14);rect(c,x-w-2-r*.18,y+h+r*.45,3,1,'#b5d7cc99');rect(c,x+w+r*.18,y+h+r*.45,3,1,'#9bbdc0a0');}
  poly(c,[[x,y-h-1],[x+w,y-h+5],[x+w,y+h],[x+w-2,y+h+2],[x-w+2,y+h+2],[x-w,y+h],[x-w,y-h+5]],ink);
  poly(c,[[x,y-h+1],[x+w-1,y-h+6],[x+w-1,y+h],[x-w+1,y+h],[x-w+1,y-h+6]],big?dark:'#8a5746');
  poly(c,[[x,y-h+2],[x+w-2,y-h+7],[x+w-2,y+h-2],[x-w+2,y+h-2],[x-w+2,y-h+7]],big?metal:'#c0996b');
  rect(c,x-3,y-3,6,8,ink);rect(c,x-2,y-3,4,5,lit);rect(c,x-2,y-3,4,1,edge);rect(c,x-1,y-1,3,2,'#3a676d');rect(c,x,y+5,1,4,edge);
  if(big){disc(c,x,y-8,3,3,ink);disc(c,x,y-8,2,2,metal);rect(c,x-1,y-12,2,5,edge);disc(c,x,y+8,3,2,shade);}else{rect(c,x-3,y+5,2,2,edge);rect(c,x+1,y+5,2,2,edge);}
 }else{
  const big=t.type==='fort',hangar=t.type==='hangar',w=big?14:hangar?13:9;
  rect(c,x-w-3,y-5,w*2+6,14,'#364a3b66');poly(c,[[x-w,y-5],[x+w,y-5],[x+w+2,y+5],[x+w-2,y+8],[x-w-2,y+8],[x-w-2,y+3]],ink);
  rect(c,x-w,y-5,w*2,12,dark);rect(c,x-w,y-8,w*2,10,lit);for(let j=-w+2;j<w-2;j+=4){rect(c,x+j,y+4,3,1,'#718078');rect(c,x+j+1,y-1,3,1,'#b6aa89');}rect(c,x-w,y-8,w*2,2,edge);rect(c,x+w-4,y-7,4,9,shade);rect(c,x-w,y+2,w*2,2,ink);
  for(let k=-w+3;k<w-2;k+=6){rect(c,x+k,y-4,1,4,shade);rect(c,x+k-2,y+4,4,1,lit);}
  if(hangar){for(let j=-2;j<3;j++)rect(c,x-w+2,y-9+j*1.3,w*2-4,1,j<0?edge:metal);for(let j=-w+3;j<=w-3;j+=4)rect(c,x+j,y-8,1,6,'#6f807b');rect(c,x-5,y-3,10,6,ink);rect(c,x-4,y-2,8,4,'#5a756a');rect(c,x-4,y-2,3,1,edge);rect(c,x+w-2,y-7,1,10,dark);}
  else{const radius=big?7:5;disc(c,x,y-4,radius+1,radius-2,ink);disc(c,x,y-5,radius,radius-2,metal);disc(c,x-1,y-6,radius-2,radius-3,lit);drawSkyTurretArm(c,t,'planes');if(big){for(const side of [-1,1]){rect(c,x+side*(w-4)-2,y-8,4,4,ink);rect(c,x+side*(w-4)-1,y-9,3,2,edge);}}}
 }
 // Tiny readiness glint / HP indicator is a readable gameplay tell.
 if(t.warning>0){disc(c,x,y+5,3,2,'#f6c374');rect(c,x-1,y+4,2,2,'#fff4c6');}
 if(t.hp<t.maxHp){rect(c,x-6,y+12,12,2,'#332d34');rect(c,x-6,y+12,12*t.hp/t.maxHp,2,'#f0a76f');}
}
// Fantasy targets have the same footprint as their aircraft-world peers.
function drawDragonGroundTarget(c,t,time){
 const {x,y}=t,flash=t.flash>0,ink='#26353a',shadow='#536263',stone=flash?'#f4dca6':'#9c9a85',lit=flash?'#fff1c9':'#d2c6a1',dark='#6f7469',roof='#875247',roofDark='#513d49',gold='#f1cb7d';
 const tower=(xx,yy,w,h)=>{rect(c,xx-w-1,yy-h-2,2*w+2,h+5,ink);rect(c,xx-w,yy-h,2*w,h+1,stone);rect(c,xx-w,yy-h,w,1,lit);rect(c,xx+w-2,yy-h,2,h+1,shadow);rect(c,xx-w+1,yy-2,2*w-2,1,dark);for(let i=-w;i<w;i+=4)rect(c,xx+i,yy-h-3,2,3,lit);rect(c,xx-1,yy-h+3,2,4,ink);rect(c,xx,yy-h+3,1,1,gold);};
 if(t.type==='patrol'||t.type==='gunboat'){
  const big=t.type==='gunboat',w=big?7:5,h=big?14:11;
  for(let z=0;z<3;z++){const r=(time*14+z*5)%14;rect(c,x-w-2-r*.15,y+h+r*.4,3,1,'#b5d7cc99');rect(c,x+w+r*.15,y+h+r*.4,3,1,'#9bbdc0a0');}
  poly(c,[[x,y-h-1],[x+w,y-h+5],[x+w,y+h-4],[x,y+h+2],[x-w,y+h-4],[x-w,y-h+5]],ink);
  poly(c,[[x,y-h],[x+w-1,y-h+6],[x+w-1,y+h-4],[x,y+h],[x-w+1,y+h-4],[x-w+1,y-h+6]],'#795347');
  rect(c,x-w+2,y-h+6,w*2-4,h+2,'#bb945e');for(let i=-h+8;i<h-3;i+=4)rect(c,x-w+2,y+i,w*2-4,1,'#8c6349');rect(c,x,y-h+3,1,h+5,ink);poly(c,[[x,y-h+2],[x+w-2,y-h+6],[x+w-3,y+3],[x,y+5]],'#e8d5a7');poly(c,[[x,y-h+2],[x+w-2,y-h+6],[x+w-3,y-h+8],[x,y-h+4]],lit);if(big){rect(c,x-4,y+5,8,5,ink);rect(c,x-3,y+5,6,4,roofDark);rect(c,x-2,y+5,4,1,gold);}else rect(c,x-2,y+6,4,2,ink);
 }else{
  const w=t.type==='fort'?13:t.type==='hangar'?11:8;rect(c,x-w-2,y-5,2*w+4,14,'#364a3b66');
  if(t.type==='turret'){tower(x,y+7,5,13);poly(c,[[x-7,y-5],[x,y-12],[x+7,y-5],[x+5,y-3],[x-5,y-3]],ink);poly(c,[[x-5,y-5],[x,y-11],[x+5,y-5],[x+4,y-4],[x-4,y-4]],roof);lineRoof();}
  else if(t.type==='fort'){rect(c,x-w,y-6,w*2,14,ink);rect(c,x-w+1,y-5,w*2-2,12,stone);rect(c,x-w+1,y-5,w*2-2,1,lit);for(let k=-w+2;k<w;k+=5)rect(c,x+k,y-8,3,3,lit);tower(x-9,y+5,4,12);tower(x+9,y+5,4,12);rect(c,x-3,y,6,7,ink);rect(c,x-2,y+2,4,5,'#785544');rect(c,x-1,y+2,1,5,gold);}
  else{tower(x,y+6,10,11);poly(c,[[x-11,y-5],[x,y-12],[x+11,y-5],[x+9,y],[x-9,y]],ink);poly(c,[[x-10,y-5],[x,y-11],[x+10,y-5],[x+8,y-1],[x-8,y-1]],roof);poly(c,[[x,y-11],[x+10,y-5],[x+8,y-1],[x,y-1]],roofDark);rect(c,x-3,y+1,6,5,ink);rect(c,x-2,y+2,4,1,lit);}
  function lineRoof(){rect(c,x-1,y-10,1,5,lit);rect(c,x,y-12,1,3,ink);rect(c,x+1,y-12,4,2,roof);}
 }
 if(t.type==='turret'||t.type==='fort')drawSkyTurretArm(c,t,'dragons');
 if(t.warning>0){disc(c,x,y+5,3,2,gold);rect(c,x-1,y+4,2,2,'#fff4c6');}
 if(t.hp<t.maxHp){rect(c,x-6,y+12,12,2,'#332d34');rect(c,x-6,y+12,12*t.hp/t.maxHp,2,'#f0a76f');}
}
export function drawSkyBomb(c,b,progress,theme='planes',scrollSpeed=26){const u=Math.max(0,Math.min(1,progress)),forward=b.forward||0,alt=forward?6*(1-u*u)+7*Math.sin(Math.PI*u):19*(1-u*u),y=b.y-alt,x=b.x;
 // A ground-relative shadow follows the bomb; the soft forward landing mark
 // stays anchored in the moving terrain and converges with the actual impact.
 if(forward){const t=.53*(1-u),endY=b.y+(scrollSpeed-skyBombForwardY(b))*t,endX=Math.max(89,Math.min(294,x+b.vx*t));disc(c,endX,endY,6,3,'#e9d7a54c');disc(c,endX,endY,3,1,'#23384165');}
 disc(c,x,b.y,5,2,'#1b374b88');
 const r=u>.64?3:2;if(theme==='dragons'){disc(c,x,y,r+1,r+1,'#6f3339');disc(c,x,y+1,r,r,'#ef8d4b');rect(c,x-1,y-1,2,3,'#ffd47f');rect(c,x,y,1,1,'#fff4cc');rect(c,x,y-4,1,2,'#a84d38');}else{disc(c,x,y,r,r+2,'#202d39');rect(c,x-1,y-r,2,r+3,'#b8a978');rect(c,x-1,y-r,1,r+2,'#f0d79e');rect(c,x-2,y-r-2,5,1,'#718b87');}
}
export function drawSkyAircraft(c,type,x,y,t,flash=false,roll=false,dir=0,scale=1,bank=0,progress=0,theme='planes',span=0,breathAge=-1,variant=1,yaw=0){
 const size=type==='boss'?15:type==='bomber'?10:8;
 // Light comes from the upper left; detached soft native-pixel shadow gives
 // airframe height without making the hitbox bigger than its fuselage.
 disc(c,x+4*scale,y+7*scale,Math.max(2,Math.round(size*scale*(roll?.48:1-Math.abs(bank)*.25))),Math.max(2,Math.round(3*scale)),'#162e3e55');
 const angle=skyYaw(yaw),paint=theme==='dragons'?paintNativeSkyDragon:paintNativeSkyAircraft;
 if(angle){c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.rotate(angle);paint(c,type,0,0,t,flash,roll,dir,scale,bank,progress,span,breathAge,variant);c.restore();}
 else paint(c,type,x,y,t,flash,roll,dir,scale,bank,progress,span,breathAge,variant);
}
export function drawSkyPickup(c,type,x,y,t){const color=type==='power'?'#e7c067':type==='shield'?'#9bd4bd':type==='bombs'?'#e68b61':'#b9a4e3';disc(c,x,y,6,6,'#1b2b39');disc(c,x,y,5,5,color);rect(c,x-3,y-3,3,1,'#fff3cc');if(type==='power'){rect(c,x-1,y-3,2,7,'#473e43');rect(c,x-3,y-1,6,2,'#473e43');}else if(type==='bombs'){disc(c,x-1,y+1,3,3,'#4a3640');rect(c,x+1,y-3,2,2,'#65473d');rect(c,x+3,y-4,2,1,'#fff0a9');}else if(type==='shield'){rect(c,x-3,y-2,6,4,'#345d63');rect(c,x-2,y+2,4,2,'#345d63');}else{rect(c,x-3,y-1,6,2,'#49516f');rect(c,x+1,y-3,2,6,'#49516f');}}
export function drawSkyBurst(c,f){const a=f.t/f.max,sz=f.big?4:2;rect(c,f.x,f.y,Math.max(1,sz*a),Math.max(1,sz*a),a>.5?['#fff2a6','#ffc16d','#e98055','#8b5a57'][f.color]:'#738083');}
function txt(c,s,x,y,sz,col){c.font=`bold ${sz}px monospace`;c.textAlign='center';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);}
export function drawSkyTitle(c,t,theme='dragons'){
 drawSkyScene(c,1,t*7,0,384);rect(c,0,0,384,216,'#14263549');
 // Native separate moving layers: sea, sunset horizon, clouds and fighter formation.
 if(theme==='dragons'){
  // Dragon Riders' candle-gold dawn over castle-lined mountain ridges.
  rect(c,0,59,384,92,'#92645832');disc(c,192,85,74,48,'#f2bd754f');disc(c,192,83,37,37,'#f4cb8d85');
  poly(c,[[0,147],[0,106],[36,82],[52,102],[79,88],[112,124],[140,103],[169,135],[213,112],[235,125],[273,89],[299,115],[342,81],[384,112],[384,151]],'#45596d');
  poly(c,[[0,151],[0,129],[24,115],[63,135],[91,111],[122,139],[154,128],[190,148],[226,137],[255,112],[288,129],[312,116],[347,136],[384,114],[384,151]],'#294653');
  // Distinct castle silhouette, kept behind the dragon formation.
  for(const [x,y,h] of [[24,120,15],[47,132,11],[330,124,14],[354,115,19]]){rect(c,x-5,y-h,10,h+6,'#263d4b');rect(c,x-6,y-h-2,12,3,'#263d4b');for(const dx of [-5,0,5])rect(c,x+dx-1,y-h-5,3,4,'#263d4b');rect(c,x-1,y-h+4,2,4,'#ddaa6c');}
 }else{disc(c,192,57,96,48,'#e9d49e48');poly(c,[[0,138],[62,111],[108,121],[167,141],[221,134],[277,106],[334,128],[384,117],[384,216],[0,216]],'#274957a6');}
 for(let i=0;i<5;i++){const x=(i*97+t*11)%480-42;disc(c,x,83+i%2*13,33,5,'#d4ded43a');disc(c,x+12,81+i%2*13,22,4,'#bbd2d13a');}
 drawSkyAircraft(c,'wing',66+Math.sin(t*1.23)*6,111+Math.sin(t*1.7)*2,t+.1,false,false,0,2.6,.35,0,theme);
 drawSkyAircraft(c,'ace',317+Math.sin(t*.9)*7,110+Math.sin(t*1.43)*2,t+.7,false,false,0,2.4,-.35,0,theme);
 drawSkyAircraft(c,'player',192+Math.sin(t*.8)*4,107+Math.sin(t*1.4)*2,t,false,false,0,3,Math.sin(t*.6)*.3,0,theme);
 rect(c,10,5,364,53,'#142c3de6');rect(c,10,5,364,2,'#c3b783');rect(c,10,56,364,2,'#76b7b2');
 txt(c,theme==='dragons'?'DRAGON':'SKY',193,7,27,'#1c3a4a');txt(c,theme==='dragons'?'DRAGON':'SKY',192,5,27,'#fff1bb');txt(c,theme==='dragons'?'RIDERS':'SQUADRON',192,31,22,'#aee0d4');
 rect(c,0,151,384,65,'#132938df');txt(c,theme==='dragons'?'FIVE SORTIES THROUGH THE WILDS':'AIRPLANES · FIVE SORTIES THROUGH THE WILDS',192,151,8,'#ffe1a1');
 txt(c,'A FIRE  /  X BOMB  /  DOUBLE-TAP SIDE TO ROLL',192,206,7,'#c3e2ce');rect(c,0,214,384,2,'#beac76');
}
