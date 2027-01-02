/** Original micro-scale gold axe: one crisp native pixel contour, no art
 * from the reference game. Weapon presentation follows existing attack poses. */
const GOLD={ink:'#4c342b',shade:'#bc8543',gold:'#e2af52',light:'#ffe5a0',wood:'#91643e',grip:'#e1bc76'};
const pix=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
export function drawMazeGoldAxe(c,x,y){
 const shape=['..gggg.','.gLLLGg','..gGGGg','...ggG.','..wG...','.wG....','wG.....'];
 for(let j=0;j<shape.length;j++)for(let i=0;i<shape[j].length;i++){const k=shape[j][i],col=k==='g'?GOLD.ink:k==='G'?GOLD.gold:k==='L'?GOLD.light:k==='w'?GOLD.grip:null;if(col)pix(c,x+i-3,y+j-3,1,1,col);}
 pix(c,x-3,y+3,1,1,GOLD.wood);
}
const anchors=[
 [[-1,-7],[-2,-9],[1,-8],[1,-7]], // N
 [[-2,-7],[-3,-9],[-3,-7],[-2,-7]], // W
 [[1,-7],[2,-8],[1,-6],[1,-7]], // S
 [[2,-7],[3,-9],[3,-7],[2,-7]] // E
];
const axes=[
 [[-1,-2],[-2,-2],[1,-3],[1,-2]],
 [[-2,-2],[-2,-3],[-3,0],[-2,-2]],
 [[2,-2],[1,-3],[2,0],[2,-2]],
 [[2,-2],[2,-3],[3,0],[2,-2]]
];
function line(c,x,y,xx,yy,col){
 const n=Math.max(1,Math.abs(xx-x),Math.abs(yy-y));for(let i=0;i<=n;i++)pix(c,x+(xx-x)*i/n,y+(yy-y)*i/n,1,1,col);
}
export function mazeAxePose(direction,phase){
 const d=direction<0?1:direction,frame=Math.floor(phase*4)%4;
 return {frame,attack:frame===1||frame===2,anchor:anchors[d][frame],axis:axes[d][frame]};
}
export function drawMazeSwingAxe(c,x,feetY,direction,phase){
 const pose=mazeAxePose(direction,phase),[hx,hy]=pose.anchor,[dx,dy]=pose.axis;
 const sx=x+hx,sy=feetY+hy,tx=sx+dx,ty=sy+dy;
 line(c,sx,sy,tx,ty,GOLD.grip);pix(c,sx,sy,1,1,GOLD.light);
 // Small asymmetric crescent blade perpendicular to the haft.
 const len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 for(let k=-2;k<=2;k++)for(let j=0;j<=1;j++){
  if(Math.abs(k)===2&&j===0)continue;
  const px=tx+nx*k+dx/len*j,py=ty+ny*k+dy/len*j;
  pix(c,px,py,1,1,Math.abs(k)===2||j===0?GOLD.ink:GOLD.gold);
 }
 pix(c,tx-nx+dx/len,ty-ny+dy/len,1,1,GOLD.light);
 if(pose.attack&&pose.frame===2){c.save();c.globalAlpha*=.35;pix(c,tx+nx*2,ty+ny*2,1,1,GOLD.light);c.restore();}
}
