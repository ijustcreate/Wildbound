import {WILD_HOMESTEAD as home} from './overlook-maze-layout.mjs';

const CELL=112;
const discoveryPaths=new WeakMap();
const yard={left:home.x-512,top:home.y-688,right:home.x+512,bottom:home.y+720};
export const firstHunt={id:'final-first-hunt',name:'Three Knocks at the Treeline',site:'well',mode:'defeat',actors:['wolf','wolf','wolf'],
 steps:['Survive the pack at Fern Glade','Find your way back to the house'],verse:'One howl for the hand that cast the bone. Two for the ones you left at home.'};
export function revealFinalGround(state,x,y){
 const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
  if(Math.abs(i)+Math.abs(j)>2)continue;
  if(!state.opened&&((cx+i+1)*CELL<yard.left||(cx+i)*CELL>yard.right||(cy+j+1)*CELL<yard.top||(cy+j)*CELL>yard.bottom))continue;
  const key=(cx+i)+','+(cy+j);
  if(!state.cells[key]){
   state.cells[key]=true;
   discoveryPaths.get(state.cells)?.rect((cx+i)*CELL,(cy+j)*CELL,CELL,CELL);
  }
 }
}
export function wardBlocks(t,x,y,r=0){
 return t.finalGame&&!t.finalGame.opened&&(x-r<yard.left||x+r>yard.right||y-r<yard.top||y+r>yard.bottom);
}
export function finalGroundExplored(t,x,y){
 return !wardBlocks(t,x,y)&&!!t.finalGame.cells[Math.floor(x/CELL)+','+Math.floor(y/CELL)];
}
export function updateFinalExploration(g){
 const t=g.trainTest,s=t.finalGame;if(!s||t.design.activeRoom)return;
 for(const p of g.players){
  if(p.spectator||p.disconnected||p.hp<=0||p.room)continue;
  if(wardBlocks(t,p.x,p.y,8)){
   const last=s.last[p.id]||home;
   Object.assign(p,{x:last.x,y:last.y,trainRide:null,vehicleId:null,moving:false});
  }
  s.last[p.id]={x:p.x,y:p.y};
  const cell=Math.floor(p.x/CELL)+','+Math.floor(p.y/CELL);
  if(!s.cells[cell]||s.lastCell?.[p.id]!==cell){
   revealFinalGround(s,p.x,p.y);(s.lastCell??={})[p.id]=cell;
  }
 }
}
export function clipExplored(c,s,mapX,mapY){
 let mask=discoveryPaths.get(s.cells);
 if(!mask){
  mask=new Path2D();
  for(const key of Object.keys(s.cells)){
   const [x,y]=key.split(',').map(Number);
   mask.rect(x*CELL,y*CELL,CELL,CELL);
  }
  discoveryPaths.set(s.cells,mask);
 }
 const original=c.getTransform(),x=mapX(0),y=mapY(0);
 c.translate(x,y);c.scale((mapX(CELL)-x)/CELL,(mapY(CELL)-y)/CELL);
 if(!s.opened){
  c.beginPath();c.rect(yard.left,yard.top,yard.right-yard.left,yard.bottom-yard.top);c.clip();
 }
 c.clip(mask);c.setTransform(original);
}
// Build the clear opening in world-aligned pixel steps. Nested silhouettes
// give the ward a moving penumbra while keeping the distant landscape opaque.
function wardOpening(path,inset,time){
 const {left,right,top,bottom}=yard,step=8;
 const wave=(along,phase)=>step*Math.round((9*Math.sin(along*.022+time+phase)
  +5*Math.sin(along*.059-time*.7+phase))/step);
 let previousY;
 function stepTo(x,y){
  if(previousY===undefined)path.moveTo(x,y);
  else{path.lineTo(x,previousY);path.lineTo(x,y);}
  previousY=y;
 }
 for(let x=left+40;x<=right-40;x+=step)stepTo(x,top+inset+wave(x,1));
 for(let y=top+40;y<=bottom-40;y+=step)stepTo(right-inset+wave(y,2),y);
 for(let x=right-40;x>=left+40;x-=step)stepTo(x,bottom-inset+wave(x,4));
 for(let y=bottom-40;y>=top+40;y-=step)stepTo(left+inset+wave(y,0),y);
 path.closePath();
}
// Treat the far lip as a standing curtain. Put it in the same depth queue as
// the fence and actors. The other three sides still obscure the foreground.
export function northernMistDepth(t,bounds){
 if(!t.finalGame||t.finalGame.opened||t.design.activeRoom)return null;
 return bounds.top<yard.top+52&&bounds.bottom>yard.top-128&&bounds.left<yard.right&&bounds.right>yard.left?yard.top:null;
}
export function drawHouseMist(c,t,bounds,pass='all'){
 if(!t.finalGame||t.finalGame.opened||t.design.activeRoom)return;
 const {left,top,right,bottom}=bounds;
 if(left>yard.left+48&&right<yard.right-48&&top>yard.top+48&&bottom<yard.bottom-48)return;
 c.save();
 if(pass!=='all'){
  c.beginPath();
  if(pass==='foreground')c.rect(left,top,right-left,bottom-top);
  const x=Math.max(left,yard.left+32),y=Math.max(top,yard.top-128);
  const w=Math.min(right,yard.right-32)-x,h=Math.min(bottom,yard.top+52)-y;
  if(w>0&&h>0)c.rect(x,y,w,h);
  c.clip('evenodd');
 }
 if(right<yard.left-64||left>yard.right+64||bottom<yard.top-64||top>yard.bottom+64){
  c.fillStyle='#121522';c.fillRect(left,top,right-left,bottom-top);c.restore();return;
 }
 for(const [inset,color] of [[24,'#34304548'],[12,'#27263d85'],[0,'#202032cc'],[-12,'#121522']]){
  c.beginPath();
  // Enclose both contours even when the camera only sees one side.
  const x=Math.min(left, yard.left-64),y=Math.min(top,yard.top-64);
  c.rect(x,y,Math.max(right,yard.right+64)-x,Math.max(bottom,yard.bottom+64)-y);
  wardOpening(c,inset,t.time*.9);
  c.fillStyle=color;c.fill('evenodd');
 }
 c.restore();
}
