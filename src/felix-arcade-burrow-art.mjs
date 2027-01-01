import {drawBurrowFlier} from './felix-arcade-burrow-fliers-art.mjs';
// Original Burrow cutaway art, isolated from gameplay and saves.
import {burrowTimeBonus} from './felix-arcade-burrow-rules.mjs';
import {drawArcadeSprite,ARCADE_SPRITE_IDS,ARCADE_SPRITE_ACTIONS} from './felix-arcade-sprite-art.mjs';
import {drawBurrowSpider,drawBurrowWallSilk} from './felix-arcade-burrow-spider.mjs';
import {BURROW_DOWN_SECONDS,drawBurrowHose,burrowFallPose} from './felix-arcade-burrow-hose.mjs';
import {drawBurrowTitleScene} from './felix-arcade-title-art.mjs';
import {burrowSkyColor,drawBurrowSky,drawBurrowEmbeddedLoot,drawBurrowSlimeTrail,drawBurrowFizzle,drawBurrowCampfire,drawBurrowSurfaceScenery} from './felix-arcade-burrow-miner-art.mjs';
import {BURROW_GROUNDED,burrowSlimeContact} from './felix-arcade-burrow-rules.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=Math.round;
const toward=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?b.x<a.x?1:3:b.y<a.y?2:0;
const DEPTHS=[
 ['#1b272c','#25353a','#394044','#5d4a43','#b58152','#dbb376','#4d7355','#b4c77e'],
 ['#262128','#392c32','#57423b','#694333','#bd754d','#e5a262','#815d45','#d6b979'],
 ['#242135','#30283e','#4b3a58','#64495c','#9977a2','#e0b2d8','#6a6a82','#c8b9de'],
 ['#1d2d3d','#283f52','#415c70','#526c77','#87abb7','#d2f0e5','#6a9ba8','#e2ecdd'],
 ['#251f2e','#382c35','#4c3641','#67453b','#b47548','#efd086','#8c6954','#e7a761'],
];
function pxText(ctx,str,x,y,color='#f9e0a2',size=10,align='left'){
 ctx.textAlign=align;ctx.textBaseline='top';ctx.font='bold '+size+'px monospace';ctx.fillStyle='#101923';ctx.fillText(String(str),rnd(x)+1,rnd(y)+1);ctx.fillStyle=color;ctx.fillText(String(str),rnd(x),rnd(y));
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(rnd(x),rnd(y),rnd(w),rnd(h));}
function polygon(ctx,p,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];i?ctx.lineTo(rnd(x),rnd(y)):ctx.moveTo(rnd(x),rnd(y));}ctx.closePath();ctx.fill();}
const ROCK_COLORS=['#30323d','#6e6c70','#b7a59b','#9d9089'];
function rockDraw(ctx,x,y,pulse=false,material=null){const a=rnd(x),b=rnd(y),c=pulse?['#6b3d38','#ce9452','#f6d77e','#b47c55']:material?['#35303b',material.shade,material.rock,material.rim]:ROCK_COLORS;
 polygon(ctx,[[a-8,b+5],[a-8,b-2],[a-4,b-7],[a+3,b-8],[a+7,b-3],[a+8,b+5],[a+3,b+8],[a-5,b+7]],c[0]);
 polygon(ctx,[[a-6,b+4],[a-6,b-2],[a-3,b-6],[a+3,b-6],[a+6,b-2],[a+6,b+4],[a+2,b+6],[a-4,b+5]],c[1]);
 polygon(ctx,[[a-5,b-2],[a-3,b-5],[a+2,b-5],[a+4,b-3],[a,b],[a-4,b+1]],c[2]);rect(ctx,a+2,b+2,3,2,c[3]);rect(ctx,a-2,b+4,4,2,c[0]);rect(ctx,a+1,b-5,3,1,c[3]);rect(ctx,a-6,b+2,2,1,c[3]);}
function fallbackActor(ctx,id,x,y,dir=0,frame=0,scale=1){
 const a=rnd(x),b=rnd(y),r=Math.max(4,rnd(6*scale));
 if(id==='hero'){rect(ctx,a-5,b-6,10,11,'#302337');rect(ctx,a-4,b-5,8,4,'#b88662');rect(ctx,a-4,b,8,4,'#638c50');rect(ctx,a-6,b-7,12,3,'#e0b658');rect(ctx,a-3,b+5,2,3,'#76533f');rect(ctx,a+1,b+5,2,3,'#76533f');rect(ctx,a+2,b-3,2,2,'#2b2432');}
 else{const c=id==='slime'?'#63b57b':id==='spider'?'#bf7787':'#9c9abb';rect(ctx,a-r,b-r/2,r*2,r*1.5,'#293039');rect(ctx,a-r+1,b-r/2+1,2*r-2,r*1.2,c);rect(ctx,a-3,b,2,2,'#fff1ce');rect(ctx,a+2,b,2,2,'#fff1ce');}
}
// Draw only the wooden material: clear spaces between rungs must show the
// sky, rock tunnel, or whatever is behind the ladder. Both terminal caps are
// small end-grain blocks on the rails, never a filled backing rectangle.
export function drawBurrowLadder(ctx,x,y,T,top=true,bottom=true){
 rect(ctx,x-1,y,3,T,'#684a37');rect(ctx,x+8,y,3,T,'#684a37');
 rect(ctx,x,y,1,T,'#bc9566');rect(ctx,x+8,y,1,T,'#bc9566');
 rect(ctx,x+1,y,1,T,'#946b46');rect(ctx,x+9,y,1,T,'#946b46');
 for(let i=3;i<T;i+=5){rect(ctx,x+2,y+i,6,2,'#9b704c');rect(ctx,x+2,y+i,6,1,'#e2b67d');}
 if(top){rect(ctx,x-1,y,3,2,'#d3ac76');rect(ctx,x+8,y,3,2,'#d3ac76');rect(ctx,x,y+1,1,1,'#a87a50');rect(ctx,x+9,y+1,1,1,'#a87a50');}
 if(bottom){rect(ctx,x-1,y+T-2,3,2,'#91643f');rect(ctx,x+8,y+T-2,3,2,'#91643f');}
}
// Original small stone giant: 14px wide, 26px tall inside a two-cell den.
// Every animated part is clipped by the existing tunnel cutaway. No actor
// geometry, collision, timing or state changes.
const GOLEM_COLORS={o:'#293039',d:'#51585c',m:'#81827a',l:'#aab0a1',h:'#d0c9b1',e:'#ffd17b',g:'#b38c58'};
const GOLEM_HEAD=['  oooooo  ',' ohlmmmmo ',' ollmmmdo ',' oded edo ',' ommddmmo ','  ooddoo  '];
const GOLEM_HEAD_SIDE=['  oooooo  ',' ohlmmmmo ',' ollmmmdo ',' omddedo  ',' ommddmo  ','  oodoo   '];
const GOLEM_HEAD_BACK=['  oooooo  ',' ohlmmmmo ',' ollmmmdo ',' omlmdmdo ',' ommddmmo ','  ooddoo  '];
const GOLEM_TORSO=[' oooooooo ','ohllmmmdmo','olmmmdmmdo','ommdmmlmdo','odmmmlmmdo',' oddmmddo ',' ommmdmdo ',' odmmdddo ','  ohmddo  ','  ommddo  ','  oddddo  ','   oooo   '];
const GOLEM_ARM=[' ooo ','ohmmo','olmmo','omddo','omddo','omlmo','omddo','odddo',' ooo '];
const GOLEM_LEG=[' oooo','ohmmo','olmdo','omddo','omddo','oddmo','ooooo'];
export function drawBurrowGolem(ctx,a,x,feet,large,time,action,frame){
 const left=a.dir===1,side=a.dir===1||a.dir===3,back=a.dir===2;
 const moving=!!a.moving&&a.remaining>0,walk=moving&&action!=='attack';
 const gait=walk?[0,-1,-2,-1][frame%4]:0,alt=walk?[-2,-1,0,-1][frame%4]:0;
 const strike=a.breach?Math.floor((1-a.breach.t/1.15)*12)%4:action==='attack'?Math.floor(time*12)%4:0;
 const punch=action==='attack'||!!a.breach,armShift=punch?[2,0,-2,0][strike]:0;
 const ox=Math.round(x)-7,oy=Math.round(feet)-26;
 // Work at actual logical pixel resolution, using a compact alternative
 // silhouette for legacy single-height saves instead of squashing the head.
 const stamp=(matrix,dx,dy,flip=false)=>{for(let j=0;j<matrix.length;j++)for(let i=0;i<matrix[j].length;i++){const color=GOLEM_COLORS[matrix[j][i]];if(color)ctx.fillStyle=color,ctx.fillRect(ox+dx+(flip?matrix[j].length-i-1:i),oy+dy+j,1,1);}};
 if(!large){
   const small=['    oooooo    ','   ohmmmddo   ','   olededdo   ','  oommddmmoo  ',' ohlmmmmmmddo ','olmmmmdmmmdddo','omddmmddmmdddo',' oddmmmmdmddo ','  odmmmmmddo  ','   ommmdddo   ','   omdooddo   ','   oddooddo   ','   ooo oooo   '];
   const top=Math.round(feet)-13;
   for(let j=0;j<small.length;j++)for(let i=0;i<small[j].length;i++){const col=GOLEM_COLORS[small[j][i]];if(col){ctx.fillStyle=col;ctx.fillRect(ox+(left?13-i:i),top+j,1,1);}}
   return;
 }
 stamp(GOLEM_LEG,2,19+gait,left);stamp(GOLEM_LEG,7,19+alt,!left);
 stamp(GOLEM_TORSO,2,7,left);
 stamp(GOLEM_ARM,0,8+(walk?alt:0)+(left?armShift:0),left);
 stamp(GOLEM_ARM,9,8+(walk?gait:0)+(!left?armShift:0),!left);

 stamp(back?GOLEM_HEAD_BACK:side?GOLEM_HEAD_SIDE:GOLEM_HEAD,2,1,left);
 // Copper rune eyes/stone brow remain crisp. A side-facing punch extends
 // only within the established body silhouette, never into a solid block.
 if(punch&&strike===2){const fx=left?0:11;stamp(['ohh','omd','ood'],fx,11,left);}
 if(a.pressure>.02){ctx.fillStyle='#d3b084';ctx.fillRect(ox+6,oy+15,2,1);}
}
export function createBurrowArt({canvas,rules,dirs:DIRS,soils:SOILS,strata:STRATA}){
 const ctx=canvas?.getContext?.('2d'),T=rules.tile,ROWS=rules.rows,COLS=rules.cols,FY=rules.fieldY,W=COLS*T;
 const valid=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS,center=(x,y)=>({x:(x+.5)*T,y:(y+.5)*T}),tileAt=(x,y)=>({x:Math.floor(x/T),y:Math.floor(y/T)});
 let s,p,grid,atlas,foes,rocks,ore,ladders,treasure,trails,dens,particles,embeddedLoot,hose,best,attract,cache=null,cacheVersion=-1,cacheGrid=null,cacheWave=-1,cacheTiles=null,disposed=false;
 const undulateAt=Int8Array.from({length:W},(_,x)=>Math.round(Math.sin(x*.039)*3+Math.sin(x*.013+1.3)*5));
 function paintTerrain(){
  if(!ctx)return;
  // The grid is logical collision/navigation only. A shared cutaway mask
  // paints open corridors as one connected region with bevelled corners,
  // shadow and soil edges; there are no per-square tunnel borders.
  if(!cache&&typeof document!=='undefined'){cache=document.createElement('canvas');cache.width=W;cache.height=ROWS*T;}
  const g=cache?.getContext('2d')||ctx,offset=cache?0:FY;
  if(cache&&cacheVersion===grid.stateVersion&&cacheGrid===grid&&cacheWave===s.wave){ctx.drawImage(cache,0,FY);paintDig();return;}
  const mask=new Uint8Array(W*ROWS*T),fieldH=ROWS*T;
  let x0=0,x1=W,y0=0,y1=fieldH;
  if(cache&&cacheGrid===grid&&cacheWave===s.wave&&cacheTiles){
   let loX=COLS,hiX=-1,loY=ROWS,hiY=-1;
   for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(cacheTiles[y][x]!==grid.getTile(x,y)){loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);}
   if(hiX<0){cacheVersion=grid.stateVersion;ctx.drawImage(cache,0,FY);paintDig();return;}
   x0=Math.max(0,(loX-1)*T);x1=Math.min(W,(hiX+2)*T);y0=Math.max(0,(loY-1)*T);y1=Math.min(fieldH,(hiY+2)*T);
  }
  // Redraw only changed terrain and one tile of neighboring bevels. Cache
  // identity and wave invalidate everything on restart / imported save.
  cacheTiles=grid.tiles.map(row=>row.slice());
  const air=(x,y)=>x>=0&&x<W&&y>=0&&y<fieldH&&mask[x+y*W]===1;
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(grid.isEmpty(x,y)){
   const n=grid.isEmpty(x,y-1),e=grid.isEmpty(x+1,y),w=grid.isEmpty(x-1,y),b=grid.isEmpty(x,y+1);
   for(let j=0;j<T;j++)for(let i=0;i<T;i++){
    if(y!==0&&((!n&&!w&&i+j<3)||(!n&&!e&&(T-1-i)+j<3)||(!b&&!w&&i+(T-1-j)<3)||(!b&&!e&&(T-1-i)+(T-1-j)<3)))continue;
    mask[(x*T+i)+(y*T+j)*W]=1;
   }
  }
  for(let y=y0;y<y1;y++){
   const palette=DEPTHS[s.wave-1];
   let start=x0,run=null;
   for(let x=x0;x<x1;x++){
    const open=air(x,y),h=(Math.imul(x+53,7919)^Math.imul(y+101,104729))>>>0,undulate=undulateAt[x],layer=Math.max(0,Math.min(3,Math.floor((y+undulate)/(3*T)))),c=SOILS[s.wave-1][layer];let color;
    if(y<T&&open){color=y>=13?palette[7]:y>=10?palette[6]:burrowSkyColor(s.wave,FY+y);if(air(x,T)&&y===15)color=palette[0];}
    else if(open){
     color=palette[1];if(!air(x,y-1)||!air(x-1,y)||!air(x,y-2)||!air(x-2,y))color=palette[0];else if(!air(x,y+1)||!air(x+1,y)||!air(x,y+3))color=palette[2];else if((h%149)===0)color=palette[2];
    }else{
     color=c[0];const seam=((y+undulate)%48+48)%48;if(seam<=1)color=c[2];else if(seam===2)color=c[1];else if((Math.imul(Math.floor(x/5)+13,2179)^Math.imul(Math.floor(y/3)+19,104729))%37===0)color=c[1];else if(h%241===0)color=c[2];
     if(air(x,y-1)||air(x-1,y))color=c[3];else if(air(x,y+1)||air(x+1,y))color=c[2];else if(air(x,y-2)||air(x-2,y))color=c[1];
    }
    if(color!==run){if(run!==null){g.fillStyle=run;g.fillRect(start,y+offset,x-start,1);}start=x;run=color;}
   }if(run!==null){g.fillStyle=run;g.fillRect(start,y+offset,x1-start,1);}
  }
  // Sparse native-pixel geological clusters, never drawn inside navigable air.
  for(let y=Math.max(1,Math.floor(y0/T));y<Math.ceil(y1/T);y++)for(let x=Math.floor(x0/T);x<Math.ceil(x1/T);x++)if(grid.isDirt(x,y)){
   const a=x*T,b=y*T+offset,c=SOILS[s.wave-1][Math.min(3,Math.floor(y/3))],pal=DEPTHS[s.wave-1],seed=(x*13+y*37+s.wave*11)%17;
   if(s.wave===1&&y<7&&seed<3){polygon(g,[[a+3,b+1],[a+7,b+1],[a+8,b+6],[a+12,b+8],[a+13,b+13],[a+10,b+11],[a+5,b+8],[a+3,b+4]],c[2]);rect(g,a+4,b+2,2,4,c[3]);polygon(g,[[a+7,b+5],[a+8,b+6],[a+5,b+11],[a+4,b+13],[a+3,b+13],[a+5,b+7]],c[2]);}
   else if(s.wave===2&&seed<3){polygon(g,[[a+2,b+5],[a+12,b+3],[a+14,b+5],[a+8,b+8],[a+2,b+8]],c[2]);rect(g,a+4,b+5,7,1,c[3]);rect(g,a+7,b+9,6,1,c[1]);}
   else if(s.wave===3&&seed<3){polygon(g,[[a+4,b+13],[a+2,b+9],[a+5,b+4],[a+8,b+8],[a+10,b+1],[a+13,b+5],[a+11,b+13]],pal[3]);polygon(g,[[a+8,b+8],[a+10,b+1],[a+13,b+5],[a+11,b+13]],pal[4]);rect(g,a+10,b+4,1,4,pal[5]);}
   else if(s.wave===4&&seed<3){polygon(g,[[a+3,b+2],[a+6,b+4],[a+8,b+13],[a+11,b+7],[a+13,b+8],[a+10,b+1]],pal[3]);rect(g,a+7,b+4,2,4,pal[5]);}
   else if(s.wave===5&&seed<3){polygon(g,[[a+2,b+12],[a+3,b+6],[a+6,b+3],[a+9,b+8],[a+13,b+5],[a+14,b+11]],pal[3]);rect(g,a+5,b+5,2,3,pal[4]);rect(g,a+10,b+8,2,2,pal[5]);}
   else if(seed===8||seed===11){polygon(g,[[a+3,b+10],[a+5,b+6],[a+9,b+5],[a+13,b+9],[a+10,b+12],[a+5,b+12]],c[2]);rect(g,a+5,b+7,5,1,c[1]);}
  }
  if(y0<T){g.save();g.beginPath();g.rect(x0,offset,x1-x0,T);g.clip();paintSurface(g,offset);g.restore();}cacheVersion=grid.stateVersion;cacheGrid=grid;cacheWave=s.wave;if(cache)ctx.drawImage(cache,0,FY);paintDig();
 }
 // Static surface dressing is baked with the terrain cache. Players walk
 // over an uninterrupted turf cap; recessed dark mouths below it invite Down.
 function paintSurface(g,offset){
  const snow=s.wave===4,colors=[['#42695a','#82a56a','#b1c67d'],['#665643','#9a8753','#c7b369'],['#47545e','#889c9e','#a9b9ad'],['#446877','#b8d7d6','#ecf3e1'],['#66484b','#a67d54','#d8a96a']][s.wave-1];
  rect(g,0,offset+12,W,3,colors[0]);rect(g,0,offset+11,W,2,colors[1]);rect(g,0,offset+11,W,1,colors[2]);
  const open=x=>valid(x,1)&&grid.isEmpty(x,1);
  for(let col=0;col<COLS;col++){
   const x=col*T;const hole=open(col);
   if(hole){
    rect(g,x,offset+15,T,1,'#17252e'); // contiguous, even when shafts meet
    // Readable wider grass brim, no collision change to a dug shaft.
    if(!open(col-1)){rect(g,x,offset+11,6,5,colors[0]);rect(g,x,offset+10,6,2,colors[1]);rect(g,x,offset+10,4,1,colors[2]);}
    if(!open(col+1)){rect(g,x+T-6,offset+11,6,5,colors[0]);rect(g,x+T-6,offset+10,6,2,colors[1]);rect(g,x+T-4,offset+10,4,1,colors[2]);}
    continue;
   }
   for(let i=0;i<3;i++){const p=x+2+(i*5+col)%12;if((col+i+s.wave)%3===0)continue;rect(g,p,offset+12,1,2,colors[0]);rect(g,p+1,offset+11+(i%2),1,2,colors[2]);}
  }
 }
 function paintDig(){
  if(!p.mine)return;
  // Solid face remains until the strike, with a small chip at contact.
  const d=DIRS[p.mine.dir],a=center(p.gx,p.gy),x=a.x+d.x*8,y=a.y+d.y*8+FY,f=1-p.mine.t/p.mine.max;
  const taps=p.mine.taps||0,phase=(f*3)%1;
  if(grid.isDirt(p.mine.x,p.mine.y)){
   const tx=p.mine.x*T,ty=p.mine.y*T+FY;
   // Dynamic darkening overlays the unchanged cached soil texture. The
   // current target alone darkens and restores instantly when released.
   ctx.save();ctx.globalAlpha=.10+.42*clamp(f,0,1);rect(ctx,tx,ty,T,T,'#211a28');ctx.restore();
   const col=DEPTHS[s.wave-1][5];for(const [sx,sy] of [[0,0],[T-4,0],[0,T-4],[T-4,T-4]]){rect(ctx,tx+sx,ty+sy,4,1,col);rect(ctx,tx+sx+(sx?3:0),ty+sy,1,4,col);}
   const crack=(along,depth)=>({x:x+d.y*along+d.x*depth,y:y-d.x*along+d.y*depth});
   const crackLen=Math.max(1,Math.floor(f*9));
   for(let i=1;i<=crackLen;i++){const q=crack(Math.floor(i/3)%2?2:-1,i);rect(ctx,q.x,q.y,1,1,'#302631');if(i>2&&i%3===0){const r=crack(-2,i);rect(ctx,r.x,r.y,2,1,'#3d2932');rect(ctx,r.x+1,r.y+1,1,1,DEPTHS[s.wave-1][5]);}}
  }
  if(phase>.62){const k=(phase-.62)/.38;for(let i=0;i<5;i++){const a=(i-2)*2,off=2+k*(3+i%2*2);rect(ctx,x-d.x*off+d.y*a,y-d.y*off-d.x*a,1+i%2,1+i%2,DEPTHS[s.wave-1][i%2?4:5]);}rect(ctx,x-1,y-1,3,1,'#fff0b1');rect(ctx,x,y-2,1,4,'#fff0b1');}
  for(let j=0;j<(p.mine.hits||3);j++){const offset=(j-((p.mine.hits||3)-1)/2)*3;rect(ctx,x+d.y*offset-d.x*2,y-d.x*offset-d.y*2,2,2,j<taps?'#f5d49a':'#805f48');}
 }
 // The original Wildbound arcade atlas, cropped to its common non-death
 // alpha bounds before nearest-neighbor sizing. Feet meet actual tunnel floor.
 const spriteBounds={hero:[5,8,28,31],skeleton:[9,7,25,29],zombie:[7,9,26,29],slime:[7,15,26,27],bat:[5,13,28,31],ghost:[5,6,28,28],spider:[1,16,31,31],imp:[3,6,30,30],skeleton_wizard:[3,3,31,29],golem:[4,4,29,31]};
 function fitSprite(id,x,y,face,action,frame,width,height,centered=false){
  const b=spriteBounds[id],i=ARCADE_SPRITE_IDS.indexOf(id),a=ARCADE_SPRITE_ACTIONS.indexOf(action);
  if(!atlas||!b||i<0||a<0||!(atlas.naturalWidth||atlas.width))return false;
  const sw=b[2]-b[0],sh=b[3]-b[1],k=Math.min(width/sw,height/sh);
  const dw=Math.max(1,rnd(sw*k)),dh=Math.max(1,rnd(sh*k));
  // A double-height golem is a tall, broad-shouldered guardian, not a
  // head sticking through a roof. Stretch y alone within its two-cell space.
  const h=id==='golem'&&height>16?Math.min(height,Math.max(dh,rnd(height*.85))):dh;
  const tx=(a*4+frame%4)*32+b[0],ty=(i*8+face)*32+b[1];
  ctx.imageSmoothingEnabled=false;ctx.drawImage(atlas,tx,ty,sw,sh,rnd(x-dw/2),rnd(centered?y-h/2:y-h),dw,h);return true;
 }
 function drawActor(a,id,scale=1,alpha=1,action=null){
  ctx.save();ctx.globalAlpha=alpha;
  const moving=!!a.moving&&a.remaining>0,vertical=moving&&(a.moveDir===0||a.moveDir===2),onLadder=vertical&&(ladders.has(a.gx+','+a.gy)||ladders.has(a.tx+','+a.ty)),falling=!!a.falling||(BURROW_GROUNDED.has(id)&&vertical&&a.moveDir===0&&!onLadder&&!(id==='slime'&&burrowSlimeContact(grid,a.gx,a.gy)!=null));
  const climbing=onLadder&&(id==='hero'||BURROW_GROUNDED.has(id))&&!falling,actionName=action==='attack'?'attack':moving||climbing||falling?'walk':'idle';
  const frame=s.down&&(id==='hero'||a.uid===s.down.attacker)?(id==='hero'?0:Math.min(3,Math.floor(s.down.age/BURROW_DOWN_SECONDS*4))):id==='hero'&&p.mine?Math.min(3,Math.floor(((1-p.mine.t/p.mine.max)*3%1)*4)):moving?Math.floor((Math.abs(a.x)+Math.abs(a.y))/3)%4:Math.floor(s.time*4)%4;
  let x=a.x,y=a.y+FY,face=DIRS[a.dir].face;if(id==='hero'&&falling)face=0;
  // Do not subtract an entrance animation offset from any actor. Old saves
  // may retain an entering timer; its position is still the authored anchor.
  const cutaway=!a.phase&&Number.isFinite(a.gx)&&Number.isFinite(a.gy)&&!(id==='hero'&&s.down);
  if(cutaway){ctx.beginPath();for(let yy=a.gy-2;yy<=a.gy+2;yy++)for(let xx=a.gx-2;xx<=a.gx+2;xx++)if(grid.isEmpty(xx,yy))ctx.rect(xx*T,yy*T+FY,T,T);ctx.clip();}
  if(id==='spider'&&a.wall!=null){drawBurrowSpider(ctx,a,x,y,.86,s.time,{grid,cellSize:T,yOffset:FY,frozen:a.uid===s.latched});ctx.restore();return;}
  const large=id==='golem'&&a.large&&grid.isEmpty(a.gx,a.gy-1),flying=id==='bat'||id==='imp'||id==='ghost',width=14,height=large?30:14,feet=y+7;
  if(id==='slime'){
   const side=vertical?[1,3].find(d=>{const dx=d===1?-1:1;return !grid.isEmpty(a.gx+dx,a.gy)&&!grid.isEmpty(a.tx+dx,a.ty);}):null;const contact=side??burrowSlimeContact(grid,a.gx,a.gy,a.slimeContact);
   // Back the restored original sprite onto the actual wall/floor; rotate
   // around its foot contact, not its navigable centre or a painted background.
   if(contact===1||contact===3){ctx.translate(x+(contact===1?-7:7),y);ctx.rotate(contact===1?Math.PI/2:-Math.PI/2);if(!fitSprite(id,0,0,0,actionName,frame,14,13))fallbackActor(ctx,id,0,-4,a.dir,frame,.7);ctx.restore();return;}
  }
  if(!a.phase&&!flying&&!falling&&!climbing){rect(ctx,x-5,y+6,10,1,'#131b24');}
  const buoy=flying?Math.sin(s.time*(id==='bat'?8:3)+a.uid):0;
  if(id==='golem'){drawBurrowGolem(ctx,a,x,feet,large,s.time,actionName,frame);ctx.restore();return;}
  if(drawBurrowFlier(ctx,a,id,x,y+buoy,s.time,actionName)){ctx.restore();return;}
  if(!fitSprite(id,x,flying?y+buoy:feet,face,actionName,frame,width,height,flying))fallbackActor(ctx,id,x,y,a.dir,frame,.65);
  if(id==='hero'&&!falling){const q=DIRS[a.dir],lx=x+q.x*3,ly=y-4+q.y;rect(ctx,lx-1,ly,3,1,'#dfac62');rect(ctx,lx,ly,1,1,'#fff3a7');}
  ctx.restore();
 }
 function sparkle(x,y,color='#fff4c7',a=1){ctx.save();ctx.globalAlpha*=a;rect(ctx,x-1,y,3,1,color);rect(ctx,x,y-1,1,3,color);rect(ctx,x,y,1,1,'#ffffff');ctx.restore();}
 function ladder(key){
  const [gx,gy]=key.split(',').map(Number);
  drawBurrowLadder(ctx,gx*T+3,gy*T+FY,T,!ladders.has(gx+','+(gy-1)),!ladders.has(gx+','+(gy+1)));
 }
 function relic(item){
  const {x,y}=center(item.x,item.y),exposed=grid.isEmpty(item.x,item.y),cy=y+FY+(exposed?Math.round(Math.sin(s.time*3)*1.4):0),k=s.wave,col=DEPTHS[k-1];
  if(!exposed){polygon(ctx,[[x-6,cy+2],[x-5,cy-3],[x-1,cy-5],[x+5,cy-4],[x+6,cy+3],[x,cy+5]],col[3]);rect(ctx,x-3,cy-1,6,2,col[4]);rect(ctx,x-1,cy-3,2,1,col[5]);return;}
  rect(ctx,x-6,cy+6,12,2,'#141b23');
  if(k===1){polygon(ctx,[[x-5,cy+4],[x-4,cy-3],[x-1,cy-6],[x+2,cy-5],[x+4,cy-2],[x+4,cy+3],[x,cy+6]],'#513a34');rect(ctx,x-3,cy-3,6,6,'#be9252');rect(ctx,x-1,cy-5,2,7,'#efca7d');rect(ctx,x-4,cy+3,8,2,'#88673d');}
  else if(k===2){polygon(ctx,[[x-6,cy-4],[x-2,cy-1],[x,cy-6],[x+2,cy-1],[x+6,cy-4],[x+5,cy+4],[x-5,cy+4]],'#5d3c2d');polygon(ctx,[[x-5,cy-3],[x-2,cy],[x,cy-5],[x+2,cy],[x+5,cy-3],[x+4,cy+3],[x-4,cy+3]],'#dcb56c');rect(ctx,x-1,cy,2,2,'#d46966');rect(ctx,x-4,cy+2,8,1,'#fff0ad');}
  else if(k===3){polygon(ctx,[[x,cy-7],[x+5,cy-2],[x+4,cy+3],[x+6,cy+5],[x-6,cy+5],[x-4,cy+3],[x-5,cy-2]],'#4f3e65');polygon(ctx,[[x,cy-6],[x+4,cy-2],[x+2,cy+3],[x-2,cy+3],[x-4,cy-2]],'#ae80c0');rect(ctx,x-2,cy-1,4,1,'#f6d9ed');rect(ctx,x-4,cy+4,8,1,'#dba2d8');}
  else if(k===4){polygon(ctx,[[x,cy-3],[x-3,cy-6],[x-6,cy-3],[x-6,cy],[x,cy+6],[x+6,cy],[x+6,cy-3],[x+3,cy-6]],'#396777');polygon(ctx,[[x,cy-2],[x-3,cy-5],[x-5,cy-2],[x-5,cy],[x,cy+4],[x+5,cy],[x+5,cy-2],[x+3,cy-5]],'#a9e1da');rect(ctx,x-3,cy-4,2,2,'#e9faf1');}
  else{rect(ctx,x-7,cy-4,14,10,'#593525');rect(ctx,x-6,cy-3,12,8,'#b27b42');rect(ctx,x-6,cy-3,12,2,'#f3d47c');rect(ctx,x-4,cy-5,8,2,'#e6b963');rect(ctx,x-1,cy-1,3,3,'#ffec9a');}
  if(Math.sin(s.time*4+item.x)>.1)sparkle(x+5,cy-5,col[5],.9);
 }
 function gemstone(o){
  const {x,y}=center(o.x,o.y),b=y+FY,exposed=grid.isEmpty(o.x,o.y),pal=DEPTHS[s.wave-1],color=o.charge?'#8fe6c4':STRATA[s.wave-1].mineral,cy=b+(exposed?Math.round(Math.sin(s.time*4+o.x)*1.4):0);
  if(!exposed){polygon(ctx,[[x-6,b+4],[x-4,b-4],[x-1,b-6],[x+5,b-3],[x+6,b+3],[x+2,b+5]],pal[3]);rect(ctx,x-3,b-2,6,3,color);rect(ctx,x-2,b-3,2,1,'#fff6cc');rect(ctx,x+3,b,2,1,pal[5]);return;}
  polygon(ctx,[[x-6,cy-1],[x-3,cy-5],[x+3,cy-5],[x+6,cy-1],[x,cy+6]],'#344853');polygon(ctx,[[x-4,cy-1],[x-2,cy-4],[x+2,cy-4],[x+4,cy-1],[x,cy+4]],color);polygon(ctx,[[x,cy+4],[x+4,cy-1],[x+1,cy-4],[x+1,cy]],pal[4]);rect(ctx,x-2,cy-3,2,2,'#fff4de');
  if(o.charge){rect(ctx,x-1,cy-1,2,4,'#fff8c0');rect(ctx,x-2,cy,4,1,'#fff8c0');}else if(Math.sin(s.time*5+o.x)>.55)sparkle(x-4,cy-4,color,.8);
 }
 function rock(r){
  const warn=r.mode==='warn',fall=r.mode==='fall',jitter=warn?Math.round(Math.sin(s.time*35)*1.2):0,x=r.px+jitter,y=r.py+FY;
  if(fall){for(let i=0;i<3;i++){rect(ctx,x-4+i*4,y-13-i%2*5,1,7,'#a7a0a0');rect(ctx,x-5+i*5,y-10,2,2,'#5b4e50');}}
  rockDraw(ctx,x,y,warn&&Math.floor(r.timer*12)%2===0,STRATA[s.wave-1]);
  if(warn){const f=Math.floor(s.time*12)%3;rect(ctx,x-5,y+8,2,1,'#d2ae7a');rect(ctx,x+4,y+8,2,1,'#d2ae7a');polygon(ctx,[[x-4,y-12-f],[x+4,y-12-f],[x,y-8-f]],'#ffdb8c');}
 }
 function warning(e){
  if(e.breach){const x=e.x,y=e.y+FY;rect(ctx,x-6,y-34,12,12,'#25212c');pxText(ctx,'!',x,y-34,'#ffe791',11,'center');const bx=e.breach.x*T,by=e.breach.y*T+FY-T,depth=1-e.breach.t/1.15;ctx.save();ctx.globalAlpha=.25+depth*.45;rect(ctx,bx+1,by+1,T-2,2*T-2,'#241e29');ctx.restore();for(let i=0;i<Math.ceil(depth*7);i++)rect(ctx,bx+6+i%3,by+3+i*4,2,2,'#e7b07b');}
  else if(e.mageCast){const x=e.x,y=e.y+FY,d=DIRS[e.mageCast.dir],f=1-e.mageCast.t/.65;pxText(ctx,'!',x,y-16,'#dac7ff',9,'center');for(let j=1;j<=Math.ceil(5*f);j++)sparkle(x+d.x*j*3,y+d.y*j*3,'#cdaaff',.7);}
  else if(e.attackWindup>0){const f=1-clamp(e.attackWindup/(e.attackMax||.3),0,1),x=e.x,y=e.y+FY;ctx.save();ctx.globalAlpha=.6+.4*f;rect(ctx,x-6,y-8,3,1,'#ebaa75');rect(ctx,x+4,y-8,3,1,'#ebaa75');rect(ctx,x-1,y-10,2,3,'#fbcf85');ctx.restore();}
  else if(e.id==='ghost'&&!e.phase&&e.phaseClock<1.2&&Math.floor(s.time*7)%2)sparkle(e.x,e.y+FY-7,'#9ee7cd',.8);
 }
 function denDressing(){
  // Low, subdued native-pixel den motifs hug the background floor.
  // Never paint over a solid wall or interfere with a ladder/relic.
  for(const d of dens||[]){
   const cy=d.y*T+FY,kind=d.kind,col=DEPTHS[s.wave-1];
   for(let x=d.left;x<=d.right;x++){
    if(!grid.isEmpty(x,d.y)||grid.isEmpty(x,d.y+1)||ladders.has(x+','+d.y))continue;
    const cx=x*T+8;
    if(kind==='skeleton'||kind==='skeleton_wizard'||kind==='zombie'){rect(ctx,cx-5,cy+11,10,2,'#534b54');rect(ctx,cx-4,cy+10,3,1,'#b4a59b');rect(ctx,cx+2,cy+12,2,1,'#b4a59b');}
    else if(kind==='golem'){rect(ctx,cx-5,cy+10,10,4,col[3]);rect(ctx,cx-3,cy+9,4,1,col[4]);rect(ctx,cx+2,cy+12,3,1,col[4]);}
    else if(kind==='slime'){rect(ctx,cx-5,cy+12,10,2,'#416e57');rect(ctx,cx-2,cy+11,4,1,'#71986c');}
    else if(kind==='spider'&&(x===d.left||x===d.right||(x-d.left)%3===0)){ctx.save();ctx.globalAlpha=.6;drawBurrowWallSilk(ctx,cx,cy+8,0,grid,x,d.y);ctx.restore();}
    else if(kind==='bat'){rect(ctx,cx-4,cy+12,3,1,'#77717a');rect(ctx,cx+2,cy+13,3,1,'#6d6271');}
    else if(kind==='imp'){rect(ctx,cx-4,cy+12,8,2,'#75463e');rect(ctx,cx-2,cy+11,3,1,'#aa7154');}
    else if(kind==='ghost'){rect(ctx,cx-4,cy+12,8,1,'#6e8684');rect(ctx,cx-1,cy+11,2,1,'#a0b9aa');}
   }
  }
 }
 function surfaceDressing(){
  const camp=s.campfire,cy=FY+12;
  for(let col=1;col<COLS-1;col++){
   if((col*7+s.wave*3)%5!==0||Math.abs(col-11)<2||camp&&Math.abs(col-camp.x)<2||grid.isEmpty(col,1)||grid.isEmpty(col-1,1)||grid.isEmpty(col+1,1))continue;
   drawBurrowSurfaceScenery(ctx,col*T+8,cy,s.wave,(col+s.wave)%3);
  }
  if(camp&&Number.isFinite(camp.x)&&!grid.isEmpty(camp.x,1)){
   const visibleTime=s.time+(s.intro?.age||0),lit=camp.lit||s.intro&&s.intro.age>=1.05;
   drawBurrowCampfire(ctx,camp.x*T+8,cy,visibleTime,lit);
  }
 }
 function scene(){
  paintTerrain();const night=drawBurrowSky(ctx,W,FY+10,s.wave,s.time);surfaceDressing();if(night>0){ctx.save();ctx.globalAlpha=night*.24;rect(ctx,0,FY+10,W,6,'#172942');ctx.restore();}denDressing();
  // Local pixel lamp lives only in open corridors; the tile cache remains static.
  if(!s.down&&p.entering<=0){ctx.save();ctx.beginPath();for(let yy=p.gy-2;yy<=p.gy+2;yy++)for(let xx=p.gx-2;xx<=p.gx+2;xx++)if(grid.isEmpty(xx,yy))ctx.rect(xx*T,yy*T+FY,T,T);ctx.clip();
   const d=DIRS[p.dir],x=p.x+d.x*8,y=p.y+FY+d.y*8;for(const [radius,alpha] of [[16,.06],[11,.07],[6,.10]]){ctx.globalAlpha=alpha;polygon(ctx,[[x-radius,y],[x-radius*.7,y-radius*.5],[x+radius*.7,y-radius*.5],[x+radius,y],[x+radius*.7,y+radius*.5],[x-radius*.7,y+radius*.5]],'#f2bc75');}ctx.restore();}
  for(const t of trails){const a=center(t.x,t.y),y=a.y+FY+6;ctx.globalAlpha=Math.min(1,t.t);if(t.kind==='web'){drawBurrowWallSilk(ctx,a.x,a.y+FY,t.wall??0,grid,t.x,t.y);}else{ctx.globalAlpha=1;drawBurrowSlimeTrail(ctx,t,a.x,y,s.time);}ctx.globalAlpha=1;}
  for(const key of ladders)ladder(key);
  if(treasure&&!treasure.claimed)relic(treasure);
  for(const o of ore)if(!o.claimed)gemstone(o);
  for(const item of embeddedLoot||[])if(!item.claimed){const pt=center(item.x,item.y);drawBurrowEmbeddedLoot(ctx,item,pt.x,pt.y+FY,grid.isEmpty(item.x,item.y),s.time);}
  if(s.lootReveal){const o=s.lootReveal,pt=center(o.x,o.y);ctx.save();ctx.globalAlpha=Math.min(1,o.t*4);drawBurrowEmbeddedLoot(ctx,o,pt.x,pt.y+FY-Math.round((.9-o.t)*9),true,s.time);ctx.restore();}
  for(const r of rocks)if(r.mode!=='gone')rock(r);
  if(s.bonus){const {x,y}=s.bonus;polygon(ctx,[[x,y+FY-8],[x+6,y+FY-2],[x,y+FY+8],[x-6,y+FY-2]],'#ffd278');rect(ctx,x-1,y+FY-5,2,4,'#fff5cf');}
  for(const e of foes)if(!e.dead){
   if(e.id==='spider'&&e.rappel>0&&Number.isFinite(e.rappelAnchor)){rect(ctx,e.x,e.rappelAnchor+FY-5,1,Math.max(1,e.y-e.rappelAnchor+4),'#d8e3dc');}const a=e.phase?.65:1,scale=(e.id==='golem'&&e.large?1.65:e.id==='spider'?1.12:.98)+e.pressure*.48,strike=s.down?.attacker===e.uid;drawActor(strike?{...e,dir:toward(e,p)}:e,e.id,scale,a,strike||e.breach||e.mageCast?'attack':null);
   warning(e);if(e.pressure>.02){rect(ctx,e.x-8,e.y+FY-12,16,4,'#201b2b');rect(ctx,e.x-7,e.y+FY-11,14*e.pressure,2,e.pressure>.8?'#ffb485':'#f9d382');if(e.pressure>.8)sparkle(e.x+6,e.y+FY-13,'#fff2c6',.9);}
   if(e.phase){const x=e.x,y=e.y+FY;rect(ctx,x-3,y-1,2,2,'#d3eee6');rect(ctx,x+2,y-1,2,2,'#d3eee6');for(let i=0;i<3;i++)rect(ctx,x+(i-1)*4,y+5+(i+Math.floor(s.time*7))%3,2,1,'#7fa4ac');}
  }
  if(s.shockTime>.05){const rad=57*(1-s.shockTime/.75);ctx.strokeStyle='#e0c26c';ctx.globalAlpha=s.shockTime/.75;ctx.beginPath();ctx.arc(p.x,p.y+FY,rad,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  if(s.inv>0){const x=p.x,y=p.y+FY;rect(ctx,x-8,y-7,2,1,'#87bdb3');rect(ctx,x+7,y+6,2,1,'#cde4cd');}
  if(s.down){
   const fall=burrowFallPose(s.down);
   ctx.save();ctx.translate(s.down.x+fall.dx,s.down.y+FY+fall.dy);ctx.rotate(fall.angle);
   drawActor({...p,x:0,y:-FY,moving:false,entering:0},'hero',1.04,1,'idle');ctx.restore();
   if(s.down.age<.34)pxText(ctx,'OOF!',s.down.x+fall.dx,s.down.y+FY-20+fall.dy,'#ffd5a4',9,'center');
  }else if(s.intro?.phase==='arrive'){
   const t=clamp(s.intro.age/.55,0,1),x=p.x*t+12*(1-t),fake={...p,x,dir:3,moving:true,remaining:7,entering:0};drawActor(fake,'hero',1.04,1);
  }else if(s.intro?.phase==='setup'){drawActor({...p,dir:1,y:p.y+1,moving:false,remaining:0},'hero',1.01,1,'attack');}
  else drawActor(p,'hero',1.04,s.inv>0&&Math.floor(s.time*10)%2===0?.86:1,s.beam||p.mine||hose.length>2&&!p.moving?'attack':null);
  if(s.intro&&s.intro.phase!=='ready'){rect(ctx,107,42,170,13,'#263a4bd0');pxText(ctx,s.intro.phase==='arrive'?'ARRIVING · PRESS TO SKIP':'SETTING CAMP · PRESS TO SKIP',192,44,'#f9e2ab',8,'center');}
  if(p.mine){const d=DIRS[p.mine.dir],f=((1-p.mine.t/p.mine.max)*3)%1,x=p.x+d.x*(5+4*f),y=p.y+FY+d.y*(5+4*f),dx=d.y,dy=-d.x;for(let j=0;j<5;j++)rect(ctx,x-d.x*j,y-d.y*j,1,1,'#aa7651');for(let j=-2;j<=2;j++)rect(ctx,x+dx*j,y+dy*j,2,1,'#d9e7d9');}

  if(hose.length>2&&!s.down){
   ctx.save();ctx.beginPath();const q=tileAt(p.x,p.y);
   for(let yy=q.y-4;yy<=q.y+4;yy++)for(let xx=q.x-4;xx<=q.x+4;xx++)if(grid.isEmpty(xx,yy))ctx.rect(xx*T,yy*T+FY,T,T);
   ctx.clip();drawBurrowHose(ctx,p,hose,DIRS,FY);ctx.restore();
  }
  for(const k of particles){if(k.kind==='slime-fizzle'){drawBurrowFizzle(ctx,k,FY);continue;}ctx.save();ctx.globalAlpha=Math.min(1,k.t*4);rect(ctx,k.x,k.y+FY,k.t>.35?2:1,k.t>.35?2:1,k.c);ctx.restore();}
  if(s.roundDelay>0&&s.mode==='playing'){const palette=DEPTHS[s.wave-1];rect(ctx,105,72,174,65,'#141e2ceb');rect(ctx,105,72,174,2,palette[5]);rect(ctx,105,135,174,2,palette[3]);pxText(ctx,'STRATUM  '+String(s.wave).padStart(2,'0')+' / 05',192,80,palette[5],9,'center');pxText(ctx,STRATA[s.wave-1].name,192,97,'#fff1c4',15,'center');pxText(ctx,['ROOTWAYS & STONE','CLAY SEAMS & FALLING ROCK','CRYSTAL POCKETS','FROZEN TUNNELS','THE EMBER LODE'][s.wave-1],192,119,palette[5],8,'center');}
  if(s.stageClear!=null&&s.stageClear>0){rect(ctx,91,76,202,48,'#19242cea');pxText(ctx,'STRATUM SECURED',192,80,'#ffe2a1',11,'center');pxText(ctx,'TIME '+Math.floor(s.clearTime??s.levelTime)+'s   BONUS +'+(s.timeBonus||0),192,94,'#f8d491',9,'center');pxText(ctx,treasure?.claimed?'RELIC RECOVERED':'SALVAGE REMAINING '+Math.ceil(s.stageClear)+'s',192,110,'#b9e6c5',8,'center');}
  else if(!s.intro&&s.messageTime>0&&s.message&&s.roundDelay<=0){
   if(s.message==='CHOOSE WHERE TO DIG'||s.message==='Hold down to start your mine'){
    const label='Hold down to start your mine',font=9,cx=W/2,y=42;ctx.save();ctx.font='bold '+font+'px monospace';ctx.textAlign='center';
    const metric=ctx.measureText(label),width=2*Math.ceil((Math.max(metric.width,(metric.actualBoundingBoxLeft||0)+(metric.actualBoundingBoxRight||0))+16)/2),inkOffset=((metric.actualBoundingBoxRight||0)-(metric.actualBoundingBoxLeft||0))/2;
    rect(ctx,cx-width/2,y,width,15,'#1c2836ec');rect(ctx,cx-width/2+1,y,width-2,1,'#a99773');rect(ctx,cx-width/2+1,y+14,width-2,1,'#a99773');
    pxText(ctx,label,cx-inkOffset,y+1,'#fff0c4',font,'center');ctx.restore();
   }else{rect(ctx,103,42,178,13,'#1c2836c8');pxText(ctx,s.message,192,44,'#f5d39b',9,'center');}
  }
 }
 function hud(){
  const p=DEPTHS[s.wave-1],foeCount=foes.filter(e=>!e.dead).length;
  // Top score text sits directly on the continuous blue sky; no black panel.
  pxText(ctx,'SCORE',7,3,'#dcecf2',7);pxText(ctx,String(s.score).padStart(6,'0'),7,10,'#fff1be',10);
  rect(ctx,92,4,1,14,'#7393a790');pxText(ctx,'BEST',99,3,'#d5e9ec',7);pxText(ctx,String(best).padStart(6,'0'),99,10,'#e0e6c1',9);
  rect(ctx,177,4,1,14,'#7393a790');pxText(ctx,STRATA[s.wave-1].name,184,4,'#fff0be',8);for(let i=0;i<5;i++){rect(ctx,184+i*10,14,8,3,i<s.wave?p[5]:p[2]);if(i===s.wave-1)rect(ctx,184+i*10,13,8,1,'#fff3c0');}
  pxText(ctx,'FOES',275,3,'#dcecf2',7);pxText(ctx,String(foeCount).padStart(2,'0'),275,10,'#ffe6ba',10);pxText(ctx,'TIME',304,3,'#dcecf2',7);const seconds=Math.floor(s.clearTime??s.levelTime);pxText(ctx,String(Math.floor(seconds/60))+':'+String(seconds%60).padStart(2,'0'),304,10,burrowTimeBonus(s.wave,seconds).points>0?'#b9e6c5':'#d8a993',8);
  for(let i=0;i<3;i++){
   const x=340+i*13,y=5,on=i<s.lives,lit=on?'#e68b83':'#536074',rim='#182b3a'; 
   // Complete stepped silhouette with a one-pixel outline around the tip.
   rect(ctx,x+1,y,4,1,rim);rect(ctx,x+6,y,4,1,rim);rect(ctx,x,y+1,11,4,rim);rect(ctx,x+1,y+5,9,1,rim);rect(ctx,x+3,y+6,5,1,rim);rect(ctx,x+4,y+7,3,1,rim);
   rect(ctx,x+2,y+1,2,1,lit);rect(ctx,x+7,y+1,2,1,lit);rect(ctx,x+1,y+2,9,3,lit);rect(ctx,x+2,y+5,7,1,lit);rect(ctx,x+4,y+6,3,1,lit);rect(ctx,x+5,y+7,1,1,lit);if(on)rect(ctx,x+2,y+2,2,1,'#ffbeb0');
  }
  // Four extra native pixels are reclaimed for the soil edge, as the
  // compact 14px status strip aligns its text and divider near the bottom.
  rect(ctx,0,198,W,4,SOILS[s.wave-1][3][0]);rect(ctx,0,201,W,1,p[3]);rect(ctx,0,202,W,14,p[0]);rect(ctx,0,202,W,1,p[4]);
  pxText(ctx,'A',7,203,'#f4edc1',10);pxText(ctx,'PUMP',18,205,'#a7e1c0',8);pxText(ctx,'X',61,203,'#f4edc1',10);pxText(ctx,'LADDER',72,205,'#f0d591',8);
  rect(ctx,128,204,1,10,p[3]);pxText(ctx,'CHARGE',134,204,p[5],7);for(let i=0;i<3;i++){const x=176+i*8;rect(ctx,x,205,5,6,i<s.charges?'#80c4a9':p[2]);if(i<s.charges)rect(ctx,x+1,205,3,1,'#c4f4cb');}
  rect(ctx,205,204,1,10,p[3]);pxText(ctx,treasure?.claimed?'RELIC YES':'RELIC ?',211,204,treasure?.claimed?'#b9ecbf':p[5],8);
  if(s.latched!=null){rect(ctx,274,204,103,10,p[2]);rect(ctx,276,205,Math.round(99*s.pressure),7,s.pressure>.8?'#c98970':'#7fb7a0');pxText(ctx,'PRESSURE',326,204,'#f8e5b4',8,'center');}
  else if(s.webRelease>0)pxText(ctx,'CLEAR SILK',274,204,'#c9e5da',8);
  else if(s.streakTime>0&&s.streak>1)pxText(ctx,'STREAK x'+s.streak,274,204,'#ffe2a1',9);
  else pxText(ctx,'ORE '+(s.oreCount||0)+(s.pickLevel||s.hoseLevel?'  P'+(s.pickLevel||0)+' H'+(s.hoseLevel||0):''),274,205,p[5],8);
 }
 function card(title,subtitle,foot){rect(ctx,30,48,324,120,'#102630ee');rect(ctx,30,48,324,2,'#bb805f');rect(ctx,30,166,324,2,'#5b4857');pxText(ctx,'FELIX’S ARCADE  /  TABLE 04',192,56,'#b7e0cd',10,'center');pxText(ctx,title,192,76,'#ffeeab',21,'center');pxText(ctx,subtitle,192,106,'#eed1a1',11,'center');pxText(ctx,foot,192,140,Math.floor(attract*2)%2?'#b6dfcf':'#f3e2b4',10,'center');}
 function draw(){if(disposed||!ctx)return;ctx.imageSmoothingEnabled=false;
  if(s.mode==='title'){
   drawBurrowTitleScene(ctx,attract,atlas);
   const h={x:34+Math.sin(attract*2)*2,y:116,dir:3,moving:true};if(!drawArcadeSprite(ctx,atlas,{id:'hero',x:h.x,y:h.y,direction:6,action:'attack',frame:Math.floor(attract*5)%4,scale:1.65}))drawActor(h,'hero',1.65);
   rockDraw(ctx,35,87);rockDraw(ctx,349,87);rect(ctx,43,133,15,2,'#b7dfc3');rect(ctx,56,131,4,6,'#f7d78c');
   for(let i=0;i<5;i++){const x=151+i*17,color=DEPTHS[i][5];polygon(ctx,[[x,160],[x+4,154],[x+8,160],[x+4,166]],DEPTHS[i][3]);polygon(ctx,[[x+1,160],[x+4,155],[x+7,160],[x+4,164]],color);if((Math.floor(attract*3)+i)%5===0)sparkle(x+5,156,color,.9);}
   for(let i=0;i<9;i++){const x=i<4?12+(i*13)%26:350+(i*11)%28,y=36+((i*37+attract*12)%145);rect(ctx,x,y,1,1,'#d7b180');}pxText(ctx,'THE FIVE STRATA',192,176,'#c9ab88',8,'center');
   return;
  }
  scene();hud();
  if(s.mode==='paused')card('PAUSED','Catch your breath, miner.','PRESS START TO RESUME');
  if(s.mode==='won')card('BURROW CLEARED','Score '+String(s.score).padStart(6,'0')+' · Time +'+(s.totalTimeBonus||0),'PRESS START TO PLAY AGAIN');
  if(s.mode==='lost')card('GAME OVER','Score '+String(s.score).padStart(6,'0')+' · Wave '+s.wave,'PRESS START TO TRY AGAIN');
 }
 return {draw(frame){if(disposed||!ctx)return;({state:s,player:p,foes,rocks,ore,ladders,treasure,trails,dens,particles,embeddedLoot,hose,atlas,grid,attract,best}=frame);draw();},dispose(){disposed=true;cache=null;cacheGrid=null;cacheTiles=null;}};
}
