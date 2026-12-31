import {GEOMETRY_BOARD as board,GEOMETRY_FLOOR} from './hogwarts-geometry-layout.mjs';
import {geometryBoardState,geometryTeacherOnDuty} from './hogwarts-geometry-classroom.mjs';
import {GEOMETRY_LESSONS,GEOMETRY_CLASS_HOURS} from './hogwarts-geometry-course.mjs';
const PI=Math.PI,TAU=PI*2,phi=(1+Math.sqrt(5))/2;
const seg=(a,b)=>({a,b});
const loop=(x,y,r,n=24)=>Array.from({length:n},(_,i)=>seg([x+r*Math.cos(TAU*i/n),y+r*Math.sin(TAU*i/n)],[x+r*Math.cos(TAU*(i+1)/n),y+r*Math.sin(TAU*(i+1)/n)]));
const axial=(q,r)=>[q+r/2,r*Math.sqrt(3)/2];
const ring=(level)=>{const out=[];for(let q=-level;q<=level;q++)for(let r=-level;r<=level;r++)if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=level)out.push(axial(q,r));return out.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]));};
export const SEED_CENTERS=Object.freeze(ring(1));
export const FLOWER_CENTERS=Object.freeze(ring(2));
export const METATRON_CENTERS=Object.freeze([[0,0],...Array.from({length:6},(_,i)=>[Math.cos(i*PI/3),Math.sin(i*PI/3)]),...Array.from({length:6},(_,i)=>[2*Math.cos(i*PI/3),2*Math.sin(i*PI/3)])]);
export const METATRON_LINKS=Object.freeze(METATRON_CENTERS.flatMap((a,i)=>METATRON_CENTERS.slice(i+1).map(b=>seg(a,b))));
const tree=[[0,-1.95],[-1.05,-1.3],[1.05,-1.3],[-1.05,-.35],[1.05,-.35],[0,-.2],[-1.05,.65],[1.05,.65],[0,1.0],[0,1.95]];
const treeEdges=[[0,1],[0,2],[0,5],[1,2],[1,3],[1,5],[2,4],[2,5],[3,4],[3,5],[3,6],[4,5],[4,7],[5,6],[5,7],[5,8],[6,7],[6,8],[6,9],[7,8],[7,9],[8,9]];
const cloud=(centers)=>centers.flatMap(([x,y])=>loop(x,y,1));
const signs=[-1,1],cube=signs.flatMap(x=>signs.flatMap(y=>signs.map(z=>[x,y,z])));
const ico=signs.flatMap(a=>signs.flatMap(b=>[[0,a,b*phi],[a,b*phi,0],[b*phi,0,a]]));
const dodeca=[...cube,...signs.flatMap(a=>signs.flatMap(b=>[[0,a/phi,b*phi],[a/phi,b*phi,0],[b*phi,0,a/phi]]))];
const vertices=[
 [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],cube,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dodeca,ico
];
const edgeIndices=v=>{const pairs=v.flatMap((a,i)=>v.slice(i+1).map((b,j)=>({i,j:j+i+1,d:a.reduce((sum,x,k)=>sum+(x-b[k])**2,0)})));const min=Math.min(...pairs.map(e=>e.d));return pairs.filter(e=>Math.abs(e.d-min)<1e-6);};
export const PLATONIC_EDGE_COUNTS=Object.freeze(vertices.map(v=>edgeIndices(v).length));
const models=vertices.map(v=>({v,edges:edgeIndices(v),r:Math.max(...v.map(p=>Math.hypot(...p)))}));
const projection=(p,t)=>{const [x,y,z]=p,a=.75+t,b=.44;const X=x*Math.cos(a)+z*Math.sin(a),Z=-x*Math.sin(a)+z*Math.cos(a);return [X,y*Math.cos(b)-Z*Math.sin(b)];};
function wireframes(t){
 return models.flatMap(({v,edges,r},i)=>{const row=i>=3?1:0,col=row?i-3:i;const x=row?(col-.5)*2.0:(col-1)*1.65,y=row?1.02:-.95;
 const ps=v.map(p=>projection(p,t).map((n,k)=>n/r*.67+(k?y:x)));
 return edges.map(e=>seg(ps[e.i],ps[e.j]));});
}
const seed=cloud(SEED_CENTERS),flower=cloud(FLOWER_CENTERS);
const treeLines=[...treeEdges.map(([a,b])=>seg(tree[a],tree[b])),...tree.flatMap(([x,y])=>loop(x,y,.16,14))];
const cubeLines=[...METATRON_LINKS,...METATRON_CENTERS.flatMap(([x,y])=>loop(x,y,.12,12))];
function paths(id,t){switch(id){case 'seed':return {back:[],front:seed,max:2.2};case 'flower':return {back:[],front:flower,max:3.05};case 'tree':return {back:flower,front:treeLines,max:3.05};case 'cube':return {back:flower,front:cubeLines,max:3.05};case 'solids':return {back:[],front:wireframes(t),max:3.0};case 'synthesis':return {back:flower,front:[...cubeLines,...treeLines],max:3.05};default:return {back:[],front:[],max:3.05};}}
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const text=(c,s,x,y,sz,color='#ecdcb4',align='left')=>{c.font='bold '+sz+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=color;c.fillText(s,Math.round(x),Math.round(y));};
function strokes(c,lines,t,cx,cy,k,color,width){
 const n=Math.max(0,Math.min(lines.length,t*lines.length));let tip;
 c.beginPath(); c.lineWidth=width;c.strokeStyle=color;
 for(let i=0;i<Math.ceil(n);i++){const {a,b}=lines[i],f=Math.min(1,n-i);c.moveTo(cx+a[0]*k,cy+a[1]*k);tip=[cx+(a[0]+(b[0]-a[0])*f)*k,cy+(a[1]+(b[1]-a[1])*f)*k];c.lineTo(...tip);}
 c.stroke();return tip;
}
export function drawGeometryBoard(c,state,onDuty=true,now=0){
 const x=board.x,y=board.y-38,w=board.w,h=67; c.save();
 box(c,x-3,y+6,w+6,h+3,'#201c26');box(c,x,y,w,h,'#4b3028');box(c,x+2,y+2,w-4,h-4,'#986a45');box(c,x+5,y+5,w-10,h-10,'#1b3435');
 box(c,x+6,y+6,w-12,1,'#466360');box(c,x+6,y+h-7,w-12,1,'#233c3b');
 for(const dx of [2,w-6]){box(c,x+dx,y+2,3,3,'#ddba78');box(c,x+dx,y+h-5,3,3,'#ddba78');}
 box(c,x+2,y+h-2,w-4,4,'#72503a');box(c,x+10,y+h-1,8,2,'#e4dbc0');box(c,x+w-20,y+h-2,10,3,'#977960');
 c.save();c.beginPath();c.rect(x+6,y+6,w-12,h-12);c.clip();
 if(!state.lesson){
  text(c,'GEOMETRY &',x+w/2,y+10,10,'#f0d5a2','center');text(c,'METAPHYSICS',x+w/2,y+23,10,'#f0d5a2','center');
  text(c,'08–12 / 14–18',x+w/2,y+39,8,'#dbd9b4','center');
  text(c,onDuty?'CLASS IN SESSION':'NEXT CLASS: SEE HOURS',x+w/2,y+50,6,onDuty?'#b9e2c8':'#c3bda6','center');
 }else{
  const lesson=GEOMETRY_LESSONS.find(l=>l.id===state.lesson),label=lesson?.title.split(' · ')[1]||'Geometry';
  text(c,label.toUpperCase(),x+w/2,y+7,7,'#f3dfb7','center');
  const geometry=paths(state.lesson,Math.max(0,now-state.began-5)*.35),cx=x+w/2,cy=y+37,k=Math.min(20/geometry.max,65/geometry.max);
  if(state.progress<.09){const fade=Math.max(0,1-state.progress/.09);box(c,x+6,y+17,Math.floor((w-12)*fade),h-26,'#a5bcb921');}
  strokes(c,geometry.back,1,cx,cy,k,'#6b8f895d',.45);
  const tip=strokes(c,geometry.front,Math.max(0,(state.progress-.08)/.92),cx,cy,k,'#e9e5cf',.8);
  if(tip&&state.progress<1){box(c,tip[0]-1,tip[1]-1,4,2,'#fff3cf');for(let i=0;i<4;i++){const a=i*1.6+now*3;box(c,tip[0]+Math.cos(a)*(2+i*.6),tip[1]+Math.sin(a)*(2+i*.5),1,1,'#b6efd0');}}
  if(state.lesson==='synthesis')text(c,'852 Hz · cycles / second',x+w/2,y+54,6,'#c5d7ad','center');
  else text(c,GEOMETRY_CLASS_HOURS.replace(':00','').replaceAll(':00',''),x+w/2,y+54,6,'#b3c3a5','center');
 }
 c.restore();c.restore();
}
export function geometryClassroomSubjects(g,view,now=performance.now()/1000){
 if(g.trainTest?.design.activeRoom!==GEOMETRY_FLOOR||view.right<board.x||view.left>board.x+board.w||view.bottom<board.y-38||view.top>board.y+29)return [];
 const state=geometryBoardState(g,now);return [{depth:board.y+29,paint:c=>drawGeometryBoard(c,state,geometryTeacherOnDuty(g),now)}];
}

export function drawGeometryLessonPanel(c,g,p,now=performance.now()/1000){
 c.clearRect(0,0,160,72);c.save();c.translate(4-board.x,39-board.y);drawGeometryBoard(c,geometryBoardState(g,now,p),geometryTeacherOnDuty(g),now);c.restore();
}
