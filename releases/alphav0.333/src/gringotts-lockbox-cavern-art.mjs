import {LOCKBOX_BOUNDS,LOCKBOX_MAIN_TRACK,LOCKBOX_DECOR_TRACKS,LOCKBOX_MAIN_HALF} from './gringotts-lockbox-layout.mjs';
const B=LOCKBOX_BOUNDS;
let backdrop;
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
function polygon(c,p,col){c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(Math.round(p[i][0]),Math.round(p[i][1])):c.moveTo(Math.round(p[i][0]),Math.round(p[i][1]));c.closePath();c.fill();}
function line(c,p,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='butt';c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(Math.round(p[i][0])+.5,Math.round(p[i][1])+.5):c.moveTo(Math.round(p[i][0])+.5,Math.round(p[i][1])+.5);c.stroke();}
const local=route=>route.map(([x,y])=>[x-B.x,y-B.y]);
const main=local(LOCKBOX_MAIN_TRACK),decor=LOCKBOX_DECOR_TRACKS.map(local);
const hash=(i,j)=>{let n=Math.sin(i*127.1+j*311.7)*43758.5453;return n-Math.floor(n);};
function stone(c,x,y,w,h,tone=0){const palette=tone===1?['#262735','#444253','#686172','#38394a']:tone===2?['#23242f','#383b49','#515360','#2f313e']:['#2d2b37','#555360','#706975','#41404c'];rect(c,x,y,w,h,palette[0]);rect(c,x+1,y+1,w-2,h-3,palette[1]);rect(c,x+1,y+1,w-3,1,palette[2]);rect(c,x+2,y+h-3,w-4,1,palette[3]);}
function paving(c,x,y,w,h){for(let j=0;j<h;j+=11)for(let i=-(j%22?10:0);i<w;i+=21){const l=Math.max(0,i),r=Math.min(w,i+21);stone(c,x+l,y+j,r-l,Math.min(11,h-j),hash(i,j)>.8?1:0);}}
// Native jagged vertical stone formations. Each column has an offset face,
// varying bevel density and naturally dissolves into a lower cavern layer.
function column(c,outline,shade,front=false){polygon(c,outline,shade[0]);const edge=outline.slice(1,-1);for(let i=0;i<edge.length-1;i++){const a=edge[i],b=edge[i+1];if(Math.abs(a[1]-b[1])<20)continue;polygon(c,[a,b,[b[0]+(front?12:8),b[1]-2],[a[0]+(front?17:9),a[1]+3]],shade[1]);}
 const lo=Math.min(...outline.map(p=>p[0])),hi=Math.max(...outline.map(p=>p[0])),top=Math.min(...outline.map(p=>p[1])),bottom=Math.max(...outline.map(p=>p[1]));
 c.save();c.beginPath();outline.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.clip();
 // Broken strata and elongated planes, not a tiled noise field. All
 // this shadowed material is baked once into the native room cache.
 for(let x=lo+5;x<hi;x+=24+Math.floor(hash(x,top)*17)){
  let y=top+Math.floor(hash(x,lo)*28);
  while(y<bottom){const n=hash(x,y),w=18+Math.floor(hash(y,x)*23),h=24+Math.floor(n*70),dx=Math.floor((n-.5)*18);
   const a=x+dx,b=y;const face=[[a,b+7],[a+w*.57,b],[a+w,b+9],[a+w-4,b+h*.52],[a+w*.72,b+h],[a+4,b+h-6],[a-3,b+h*.44]];
   c.globalAlpha=.36;polygon(c,face,n>.55?shade[1]:shade[0]);c.globalAlpha=.50;
   line(c,[face[0],face[1],face[2]],shade[2],1);
   line(c,[face[2],face[3],face[4],face[5]],'#151621',2);
   if(n>.68)line(c,[[a+8,b+14],[a+w*.48,b+22],[a+w*.38,b+h*.66]],shade[2],1);
   c.globalAlpha=1;y+=h-9;
  }
 }
 for(let y=top+7;y<bottom;y+=11)for(let x=lo+5;x<hi;x+=15){const n=hash(x,y);if(n>.84){const h=2+Math.floor(hash(y,x)*9),w=2+Math.floor(n*3);rect(c,x+(n*8|0),y,w,h,n>.96?shade[2]:shade[1]);}}
 const fall=c.createLinearGradient(0,Math.max(top,bottom-190),0,bottom);fall.addColorStop(0,'#11121b00');fall.addColorStop(1,'#11121b70');c.fillStyle=fall;c.fillRect(lo,top,hi-lo,bottom-top);
 c.restore();}
function trackSamples(points,spacing){const result=[];let dist=0,next=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);for(;next<=dist+n;next+=spacing){const t=(next-dist)/n;result.push({x:a[0]+dx*t,y:a[1]+dy*t,tx:dx/n,ty:dy/n});}dist+=n;}return result;}
function normals(points,offset,yOffset=0){return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [p[0]-dy/l*offset,p[1]+dx/l*offset+yOffset];});}
function support(c,x,y,bottom,depth){const w=depth?9:14,tone=depth?['#1b1928','#29243a','#393047']:['#242330','#3d3b49','#635b66'];
 polygon(c,[[x-w/2,y],[x+w/2,y],[x+w/2+4,bottom],[x-w/2-3,bottom]],tone[0]);rect(c,x-w/2+3,y,w-4,bottom-y,tone[1]);rect(c,x-w/2+3,y,2,bottom-y,tone[2]);
 for(let h=y+8;h<bottom;h+=depth?35:27){rect(c,x-w/2-3,h,w+6,3,tone[0]);rect(c,x-w/2-2,h,w+4,1,tone[2]);}
 if(!depth){line(c,[[x-20,y+3],[x,y+43],[x+20,y+3]],'#514857',7);line(c,[[x-20,y+3],[x,y+43],[x+20,y+3]],'#8e7666',2);rect(c,x-25,y-2,50,7,'#26232e');rect(c,x-23,y-2,46,2,'#73625e');}}
function track(c,points,depth=false){const half=depth?10:LOCKBOX_MAIN_HALF,sideA=normals(points,-half),sideB=normals(points,half),supportSamples=trackSamples(points,depth?125:112);
 for(const p of supportSamples)if(p.x>25&&p.x<980){const bottom=Math.min(700,p.y+(depth?150:215)+hash(p.x,p.y)*125);if(bottom>p.y+15)support(c,p.x,p.y+8,bottom,depth);}
 polygon(c,[...normals(points,-half,depth?4:9),...normals(points,half,depth?4:9).reverse()],depth?'#1d1929':'#28242f');
 polygon(c,[...sideA,...sideB.slice().reverse()],depth?'#30263c':'#51413e');
 line(c,sideA,depth?'#473653':'#9a7560',depth?1:2);line(c,sideB,depth?'#292333':'#322b2f',depth?1:3);
 for(const p of trackSamples(points,depth?13:12)){const d=depth?7:14,nx=-p.ty,ny=p.tx;line(c,[[p.x-nx*d,p.y-ny*d],[p.x+nx*d,p.y+ny*d]],depth?'#493657':'#856c55',depth?2:5);if(!depth)line(c,[[p.x-p.tx*1.3-nx*d,p.y-p.ty*1.3-ny*d],[p.x-p.tx*1.3+nx*d,p.y-p.ty*1.3+ny*d]],'#ac9271',1);}
 for(const side of [-1,1]){const rail=normals(points,side*(depth?4.5:8));line(c,rail,depth?'#292332':'#2c2933',depth?2:4);line(c,rail,depth?'#735681':'#b2a098',1);}}
function arch(c,x,y,w,h){const left=x-w/2,r=x+w/2,top=y-h;const shape=[[left,y],[left,top+20],[left+12,top+6],[x-12,top],[x+12,top],[r-12,top+6],[r,top+20],[r,y]];polygon(c,shape,'#201e2b');const inner=shape.map(([px,py])=>[x+(px-x)*.75,y+(py-y)*.79]);polygon(c,inner,'#10111b');line(c,shape,'#736a79',3);line(c,inner,'#4d4859',2);for(let i=0;i<shape.length-1;i++){const a=shape[i],b=shape[i+1];line(c,[[a[0]+(b[0]-a[0])*.5-2,a[1]+(b[1]-a[1])*.5],[a[0]+(b[0]-a[0])*.5+3,a[1]+(b[1]-a[1])*.5+5]],'#383442',2);}}
function makeBackdrop(){const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(B.w,B.h):document.createElement('canvas');canvas.width=B.w;canvas.height=B.h;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const abyss=c.createLinearGradient(0,0,0,700);abyss.addColorStop(0,'#1d1e2b');abyss.addColorStop(.48,'#171824');abyss.addColorStop(1,'#10111c');c.fillStyle=abyss;c.fillRect(0,0,1000,700);
 // Distant, fog-dark geology and bottom void; foreground masses frame the route.
 column(c,[[0,0],[182,0],[163,82],[144,128],[155,192],[117,270],[93,349],[60,421],[49,554],[0,628]],['#252635','#2c2d3d','#393b4b']);
 column(c,[[182,0],[318,0],[315,85],[293,96],[280,174],[255,203],[227,193],[213,258],[198,213]],['#292a38','#353444','#444353']);
 column(c,[[387,0],[543,0],[581,117],[625,121],[642,210],[630,265],[609,330],[581,444],[565,586],[548,655],[518,578],[501,452],[474,265],[452,197],[422,140]],['#353442','#3e3c4b','#55505e']);
 column(c,[[610,0],[725,0],[733,82],[706,132],[697,215],[665,239],[656,286],[631,219],[627,141]],['#2b2939','#393545','#504758']);
 column(c,[[760,0],[1000,0],[1000,305],[950,296],[916,345],[864,426],[835,490],[815,422],[806,289],[782,178]],['#272838','#343344','#484657']);
 for(const path of decor)track(c,path,true);
 // Larger near-wall silhouettes occlude portions of the distant purple route.
 column(c,[[0,0],[59,0],[76,90],[87,189],[78,252],[60,289],[48,400],[0,451]],['#30313f','#3b3b49','#4a4856'],true);
 column(c,[[285,0],[332,0],[347,76],[339,144],[360,205],[351,295],[337,352],[323,302],[317,198],[298,118]],['#32303e','#41404e','#554f5c'],true);
 column(c,[[485,0],[530,0],[554,108],[547,195],[562,255],[552,326],[563,410],[558,510],[574,611],[560,654],[531,557],[515,450],[502,366],[493,213]],['#353341','#46424f','#5b5260'],true);
 column(c,[[825,0],[857,0],[861,133],[848,207],[842,316],[821,455],[811,502],[801,414],[800,287],[812,160]],['#353442','#42404c','#575361'],true);
 // Vault terrace anchored into a central stone buttress, not floating rectangles.
 const x=7929-B.x,y=4028-B.y,w=189,h=151;
 polygon(c,[[x-7,y+17],[x+w+7,y+17],[x+w-3,y+h+15],[x+w-30,y+h+52],[x+141,y+520],[x+81,y+580],[x+43,y+h+86],[x-7,y+h+18]],'#24242f');
 polygon(c,[[x+2,y+h-10],[x+w,y+h-10],[x+w-12,y+h+26],[x+w-29,y+h+53],[x+10,y+h+19]],'#3a3745');
 paving(c,x,y,w,h);line(c,[[x,y],[x+w,y],[x+w,y+h]],'#80727b',2);rect(c,x,y+h-3,w,4,'#282831');
 for(let j=0;j<3;j++)for(let i=0;i<w;i+=22)stone(c,x+i,y+h+j*10,Math.min(22,w-i),10,1);
 const vx=7984-B.x,vy=3952-B.y;rect(c,vx-9,vy-3,110,84,'#373340');paving(c,vx,vy+1,92,80);
 for(const px of [vx-9,vx+86]){for(let i=0;i<84;i+=12)stone(c,px,vy+i,15,12,1);stone(c,px-3,vy-6,21,8);stone(c,px-4,vy+76,23,9);}
 stone(c,vx-8,vy-5,108,10,1);arch(c,8030-B.x,3990-B.y,74,62);
 // Short stepped arch voussoirs and a keystone; carved lintel beneath
 // the dark vault aperture at the same actual locked room coordinates.
 const cx=8030-B.x,cy=3990-B.y;
 for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;const px=cx+Math.cos(a)*38,py=cy-39+Math.sin(a)*23;stone(c,px-4,py-4,9,8,i%2?0:1);}
 stone(c,cx-5,cy-68,11,10);rect(c,cx-3,cy-66,7,3,'#88717d');
 stone(c,vx,vy+69,92,9,1);
 // Walkable central access from rail to the locked gate: worn stair treads
 // make the short rise legible without editing the associated bank ledger.
 const sx=8030-B.x;rect(c,sx-25,y+9,50,h-15,'#654f49');rect(c,sx-22,y+9,44,h-15,'#77706b');
 for(let i=0;i<h-15;i+=13){rect(c,sx-22,y+9+i,44,10,'#655d60');rect(c,sx-21,y+9+i,42,2,'#938381');rect(c,sx-22,y+18+i,44,2,'#41404b');}
 // The true warm primary rail is nearest; no secondary geometry will affect movement.
 track(c,main,false);
 // Distant right tunnel mouth frames the end of the accessible bridge.
 arch(c,984,260,47,76);rect(c,976,265,16,4,'#6e5250');
 // Underfoot atmospheric veiling and warm pool under the terrace for depth.
 const haze=c.createLinearGradient(0,570,0,700);haze.addColorStop(0,'#12131e00');haze.addColorStop(1,'#12131e99');c.fillStyle=haze;c.fillRect(0,570,1000,130);
 return canvas;}
export function paintLockboxCavern(c){backdrop??=makeBackdrop();c.imageSmoothingEnabled=false;c.drawImage(backdrop,B.x,B.y);}
