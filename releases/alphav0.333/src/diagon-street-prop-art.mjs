// Pixel-authored fixtures. Orientation is projected in the same 2:1 overhead
// plane as the street, not rotated/scaled flat sprites. Eight variants share
// material ramps but expose the physically correct front/side/top planes.
import {block as b,shape as p,line as l} from './diagon-shop-brush.mjs';
const angle=[0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI,5*Math.PI/4,3*Math.PI/2,7*Math.PI/4];
const timber=['#382f31','#665047','#927556','#bd9567','#dbc19a'],iron=['#303b3b','#465557','#637474','#91aa9b','#b7c2a8'],brass=['#4f4230','#786448','#ae8552','#d3ae72','#f0d39b'],woodPaint=['#3b4440','#586554','#778269','#a2ae8a','#c3ceab'],linen=['#674c4e','#975e60','#b57d77','#d8a59a','#ecd2af'];
const proj=(dir,x,y,z)=>{const t=angle[dir&7],a=Math.cos(t),q=Math.sin(t);return [x*a-y*q,(x*q+y*a)*.50-z];};
function artist(c,cx,cy,dir){
 const pt=(x,y,z)=>{const [a,q]=proj(dir,x,y,z);return [cx+a,cy+q];};
 const shape=(color,pts)=>p(c,color,pts.map(q=>pt(...q)));
 const line=(color,a,b,w=1)=>{a=pt(...a);b=pt(...b);l(c,color,...a,...b,w);};
 const dot=(color,x,y,z,w=1,h=w)=>{const q=pt(x,y,z);b(c,q[0],q[1],w,h,color);};
 const cuboid=(x,y,z,w,d,h,pal=timber)=>{
  const v=[[x-w/2,y-d/2,z],[x+w/2,y-d/2,z],[x+w/2,y+d/2,z],[x-w/2,y+d/2,z]],top=v.map(([a,b,c])=>[a,b,c+h]);
  const edges=[0,1,2,3].sort((a,b)=>(pt(...v[a])[1]+pt(...v[(a+1)%4])[1])-(pt(...v[b])[1]+pt(...v[(b+1)%4])[1]));
  for(const j of edges.slice(2)){const k=(j+1)%4;shape(j%2?pal[1]:pal[2],[v[j],v[k],top[k],top[j]]);line(pal[0],v[j],v[k]);line(pal[0],v[j],top[j]);line(pal[3],top[j],top[k]);}
  shape(pal[3],top);line(pal[4],top[0],top[1]);line(pal[0],top[1],top[2]);line(pal[0],top[2],top[3]);line(pal[4],top[3],top[0]);
 };
 return {pt,shape,line,dot,cuboid};
}
const supported=new Set(['bench','cart','books','cloth','brooms','planter','barrel','basin','letterbox','fingerpost','clock','perch','brazier']);
export const hasDirectionalStreetProp=id=>supported.has(id);
export function drawDirectionalStreetProp(c,id,cx,cy,dir=0,time=0){
 const {pt,shape,line,dot,cuboid}=artist(c,cx,cy,dir);
 if(id==='bench'){
  for(const x of [-12,12]){cuboid(x,-4,0,2,2,11,iron);cuboid(x,4,0,2,2,9,iron);line(iron[3],[x,-4,10],[x,4,10],2);line(iron[1],[x,-4,0],[x,4,0]);}
  for(let y=-4;y<=4;y+=3)cuboid(0,y,9,30,2,2,timber);
  for(let z=14;z<=20;z+=3)cuboid(0,-5,z,30,2,2,timber);
  for(const x of [-12,12])line(iron[2],[x,-5,10],[x,-5,23],2);
 }else if(id==='books'||id==='cloth'||id==='brooms'){
  for(const x of [-8,8])for(const y of [-4,4])cuboid(x,y,0,2,2,10,timber);
  cuboid(0,0,9,22,12,3,timber);
  if(id==='books'){
   const ramps=[linen,woodPaint,brass,iron];
   for(let i=0;i<4;i++){const x=-7+(i%2)*12,y=-3+Math.floor(i/2)*5,ram=ramps[i];cuboid(x,y,12,9,6,3,ram);line('#d5c5a4',[x-4,y+3,13],[x+4,y+3,13]);line(ram[0],[x-3,y+2,15],[x-3,y-2,15],1);}
   cuboid(-4,1,15,9,6,3,woodPaint);line(brass[3],[-8,-1,19],[0,3,19]);dot(brass[4],-4,1,19,2);
  }else if(id==='cloth'){
   for(let i=0;i<4;i++)cuboid(i%2?5:-5,-2+Math.floor(i/2)*5,12,9,5,2,i%2?linen:woodPaint);
   for(let i=0;i<3;i++)cuboid(-4,1,14+i*2,9,6,2,i%2?brass:linen);
   line(linen[4],[-8,4,21],[0,4,21]);line(linen[2],[-8,4,20],[-8,4,7],3);
  }else{
   for(let i=0;i<5;i++){const x=-8+i*4,y=i%2?3:-2,z=30+(i%3)*2;
    line(timber[1],[x,y,12],[x+2,y-1,z],2);line(timber[4],[x+1,y,16],[x+2,y-1,z-2]);
    shape(brass[1],[[x-2,y,12],[x+3,y,12],[x+1,y,19],[x-1,y,19]]);line(brass[3],[x-1,y,13],[x,y,17]);}
   cuboid(0,0,19,22,10,2,timber);
  }
 }else if(id==='cart'){
  // Underframe, offset wheels, copper kettle and handle.
  cuboid(0,0,5,27,13,5,timber);for(const x of [-9,9])for(const y of [-8,8]){const q=pt(x,y,4);b(c,q[0]-3,q[1]-3,7,7,iron[0]);b(c,q[0]-2,q[1]-3,5,6,iron[2]);b(c,q[0]-1,q[1]-1,2,2,brass[2]);}
  line(timber[2],[13,-4,8],[21,-4,14],2);line(timber[2],[13,4,8],[21,4,14],2);line(timber[3],[21,-4,14],[21,4,14],2);
  const ring=(z,r)=>Array.from({length:8},(_,i)=>[-3+Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r,z]),rings=[ring(10,4.5),ring(13,7),ring(19,7.6),ring(23,5)];
  const order=[0,1,2,3,4,5,6,7].sort((i,j)=>(pt(...rings[1][i])[1]+pt(...rings[1][(i+1)%8])[1])-(pt(...rings[1][j])[1]+pt(...rings[1][(j+1)%8])[1]));
  for(let j=0;j<rings.length-1;j++)for(const i of order.slice(4)){const k=(i+1)%8;shape(brass[1+(i%3)],[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]);}
  shape(brass[3],rings[3]);shape(brass[2],ring(24,4));shape(brass[4],ring(25,1.8));
  for(let i=0;i<5;i++)line(iron[1],[-10,0,17+i*2],[-12+(i===3?1:0),0,19+i*2],2);
  line(iron[1],[-10,0,17],[-6,0,17],2);line(iron[1],[-11,0,27],[-6,0,23],2);
  line(brass[2],[4,0,17],[8,0,19],4);line(brass[3],[8,0,19],[12,0,24],3);line(brass[4],[9,0,20],[12,0,24],1);

 }else if(id==='planter'){
  cuboid(0,0,0,23,12,10,woodPaint);cuboid(0,0,10,19,8,1,timber);
  for(let i=0;i<7;i++){const x=-8+i*2.6,y=(i*3%6)-3,z=18+i%3*2;
   line('#455f47',[x,y,10],[x,y,z]);shape(i%2?'#789d60':'#537d4f',[[x,y,z],[x-3,y+1,z-4],[x+1,y-1,z-5]]);
   if(i%3===0)dot(i%2?'#d3a2b7':'#e4c58a',x,y,z,2,2);}
 }else if(id==='barrel'||id==='basin'||id==='brazier'){
  const pal=id==='barrel'?timber:id==='basin'?iron:iron,rad=id==='barrel'?8:9,h=id==='barrel'?17:id==='basin'?7:10;
  const ring=(z,r)=>Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r,z]);
  const bot=ring(id==='barrel'?0:4,rad*.82),top=ring(h,rad);
  if(id!=='barrel')for(let i=0;i<4;i++){const a=i*Math.PI/2;cuboid(Math.cos(a)*5,Math.sin(a)*5,0,2,2,6,pal);}
  const order=[0,1,2,3,4,5,6,7].sort((i,j)=>(pt(...bot[i])[1]+pt(...bot[(i+1)%8])[1])-(pt(...bot[j])[1]+pt(...bot[(j+1)%8])[1]));
  for(const i of order.slice(4)){const j=(i+1)%8;shape(i%2?pal[1]:pal[2],[bot[i],bot[j],top[j],top[i]]);line(pal[0],bot[i],top[i]);}
  shape(pal[3],top);shape(id==='basin'?'#4d8790':id==='brazier'?'#613f31':timber[1],ring(h+.1,rad*.72));
  if(id==='barrel'){
   for(const z of [4,13]){const band=ring(z,rad*.97);for(const i of order.slice(4))line(brass[2],band[i],band[(i+1)%8],2);}
   line(timber[3],[-5,0,h+1],[5,0,h+1]);dot(brass[3],1,2,h+1,2);
  }else if(id==='basin'){line('#bfd5b9',[-5,0,h+1],[4,-2,h+1]);}
  else{const t=Math.floor(time*8)%3;for(let i=0;i<4;i++)dot(i%2?'#e29b55':'#ffe1a1',-4+i*2.5,0,h+2+(i+t)%4,2,3+(i+t)%4);}
 }else if(id==='letterbox'||id==='clock'||id==='fingerpost'||id==='perch'){
  cuboid(0,0,0,9,7,3,iron);cuboid(0,0,3,3,3,id==='perch'?14:20,id==='fingerpost'?timber:iron);
  if(id==='letterbox'){cuboid(0,0,21,11,8,11,woodPaint);line(iron[0],[-4,4,29],[4,4,29],2);line(brass[3],[-3,4,25],[3,4,25]);}
  else if(id==='clock'){cuboid(0,0,21,12,5,15,brass);shape('#e2d1a6',[[-4,3,24],[4,3,24],[4,3,33],[-4,3,33]]);line(iron[0],[0,3,28],[0,3,32]);line(iron[0],[0,3,28],[3,3,27]);}
  else if(id==='fingerpost'){for(const [z,sg] of [[25,1],[31,-1]]){shape(brass[3],[[sg*-1,0,z],[sg*12,0,z],[sg*15,0,z+2],[sg*12,0,z+5],[sg*-1,0,z+5]]);line(timber[1],[sg*1,0,z+2],[sg*9,0,z+2]);}}
  else{cuboid(0,0,17,12,10,2,brass);for(const x of [-5,0,5])for(const y of [-4,4])line(iron[2],[x,y,19],[x,y,31]);cuboid(0,0,31,12,10,2,brass);dot('#e4d5b7',0,0,23,4,5);dot('#b89874',1,2,24,2,2);}
 }
}
