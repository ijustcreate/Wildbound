// Original clipped garden hedges: native 10px ground cells, continuous
// foliage islands with soft leaf clusters, path edge shadows and a fenced pen.
// Static board is cached by the production engine; no per-frame vegetation work.
export function drawGhostGardenTerrain(c,maze,{W,H,T,OX,OY,tunnelY}){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
 const at=(x,y)=>x>=0&&y>=0&&x<W&&y<H?maze.cells[y*W+x]:'.',wall=(x,y)=>at(x,y)==='#';
 r(0,0,384,216,'#12252c');r(OX-3,OY-3,W*T+6,H*T+6,'#709079');r(OX-2,OY-2,W*T+4,H*T+4,'#243e3a');
 // One clean earth lane color family, with occasional broad pebbles and a
 // narrow foot-of-hedge shadow. Gold dots contrast clearly on the quiet soil.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const xx=OX+x*T,yy=OY+y*T,cell=at(x,y),hash=(x*19+y*13+maze.id)%9;
  if(cell==='#')continue;
  if(cell==='P'){r(xx,yy,T,T,'#485557');if((x+y)%2===0)r(xx+1,yy+1,T-2,T-2,'#566266');continue;}
  if(cell==='G'){r(xx,yy,T,T,'#555e54');r(xx,yy+4,T,2,'#8e8069');r(xx+2,yy+2,1,6,'#d9bc86');r(xx+6,yy+2,1,6,'#d9bc86');continue;}
  r(xx,yy,T,T,hash<2?'#625945':'#574e40');
  if(wall(x,y-1))r(xx,yy,T,1,'#3f4235');
  if(wall(x-1,y))r(xx,yy,1,T,'#454537');
  if(hash===1){r(xx+1,yy+7,2,1,'#73654a');r(xx+7,yy+2,1,1,'#6d6248');}
  if(hash===5)r(xx+6,yy+7,2,1,'#776749');
 }
 // The body silhouette spans shared edges, avoiding a checkered tile grid.
 // Leaf planes run along the exposed top edge; deeper south faces read as depth.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!wall(x,y))continue;const xx=OX+x*T,yy=OY+y*T,hash=(x*31+y*47+maze.id)%11;
  const n=!wall(x,y-1),s=!wall(x,y+1),w=!wall(x-1,y),e=!wall(x+1,y);
  r(xx,yy,T,T,'#30553a');r(xx+1,yy+1,T-2,T-2,'#426f46');
  if(!w)r(xx,yy+1,2,T-2,'#426f46');if(!e)r(xx+T-2,yy+1,2,T-2,'#426f46');
  if(!n)r(xx+1,yy,T-2,2,'#426f46');if(!s)r(xx+1,yy+T-2,T-2,2,'#426f46');
  if(n){r(xx,yy,T,1,'#47673d');r(xx+1,yy+1,T-2,2,'#749553');r(xx+2,yy+3,T-4,1,'#527f48');}
  if(w){r(xx,yy+1,1,T-2,'#263f31');r(xx+1,yy+2,1,T-4,'#64854c');}
  if(e){r(xx+T-1,yy+1,1,T-2,'#274332');r(xx+T-2,yy+3,1,T-4,'#35573b');}
  if(s){r(xx,yy+T-3,T,2,'#315238');r(xx,yy+T-1,T,1,'#203b31');r(xx+2,yy+T-3,T-4,1,'#507349');}
  // Asymmetric clusters rather than every tile being a separate bush.
  if(hash===2||hash===5){r(xx+3,yy+4,3,2,'#527f4b');r(xx+4,yy+3,2,1,'#628a51');}
  if(hash===7){r(xx+5,yy+5,3,1,'#345f3b');r(xx+6,yy+6,2,1,'#345f3b');}
  // Clip exposed corners one pixel, leaving a clean hedge silhouette.
  if(n&&w)r(xx,yy,1,1,'#34483a');if(n&&e)r(xx+T-1,yy,1,1,'#34483a');
 }
 // Paired stone garden portals, actual wrap adjacency retained. Dynamic glow
 // and transport effects remain the engine's independent portal animation.
 for(const x of [0,W-1]){
  const xx=OX+x*T,yy=OY+tunnelY*T,mouth=x===0?xx:xx+T-2;
  r(x===0?OX-3:OX+W*T,yy,3,T,'#435c4d');r(mouth,yy,2,T,'#507e74');
  r(mouth,yy,2,2,'#a7d9c8');r(mouth,yy+T-2,2,2,'#a7d9c8');
 }
}
