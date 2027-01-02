import {mixGearColor} from './gear-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const skullContours=[
  [[-3.4,-6.8],[-1.5,-7.5],[2.5,-7.2],[4.8,-5.4],[5.5,-3],[5.4,.2],[4.5,2.6],[2.7,4.1],[-2.6,4.1],[-4.3,2.9],[-5.4,.6],[-5.5,-3.2],[-4.7,-5.6]],
  [[-3.6,-6.8],[-1.2,-7.5],[2.5,-7.25],[4.6,-5.7],[5.5,-3.1],[5.4,.2],[4.2,2.3],[2,3.9],[-2.8,4.1],[-4.4,2.8],[-5.3,1],[-5.65,-1],[-5.3,-4.35]],
  [[-3.3,-6.7],[-.8,-7.45],[2.7,-7.3],[4.8,-5.6],[5.6,-2.9],[5.4,.3],[3.7,2.6],[1.8,3.9],[-2.8,4],[-4.5,2.6],[-4.8,1.05],[-5.8,.6],[-5.8,-.25],[-4.85,-1.2],[-4.95,-4.55]],
  [[-3.7,-6.55],[-1.6,-7.35],[2.5,-7.25],[4.7,-5.5],[5.5,-2.9],[5.2,.4],[3.65,2.7],[1.45,3.8],[-2.6,3.75],[-4.5,2],[-5.35,-.8],[-5.25,-3.9]],
  [[-3.2,-6.8],[-1.2,-7.5],[2.4,-7.4],[4.6,-5.65],[5.45,-3],[5.3,.1],[4,2.5],[2.25,3.8],[-2.25,3.8],[-4,2.55],[-5.3,.2],[-5.45,-3],[-4.5,-5.55]],
];
const skullTiles=new Map();
const skullLeft=-6,skullTop=-8,skullWidth=24,skullHeight=25;
const skullOutline='#2d332e',socket='#333d34',mouth='#30332c',tooth='#d8c9a3';

function zombieTones(actor){
 const color=actor.appearance?.skin;
 const skin=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#8d9b7e';
 return {skin,light:mixGearColor(skin,'#d3c99e',.38),
  shade:mixGearColor(skin,'#35473c',.47),bruise:mixGearColor(skin,'#4a3c43',.56)};
}

function insideContour(contour,x,y){
 let inside=false;
 for(let i=0,j=contour.length-1;i<contour.length;j=i++){
  const [ax,ay]=contour[i],[bx,by]=contour[j];
  if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside;
 }
 return inside;
}

function paintSkull(c,d,tones,left,top,cell){
 const contour=skullContours[d<=4?d:8-d],mirror=d>4?-1:1,back=d>=3&&d<=5;
 const inside=(x,y)=>insideContour(contour,x*mirror,y);
 for(let row=0;row<skullHeight;row++)for(let col=0;col<skullWidth;col++){
  const x=skullLeft+col/2+.25,y=skullTop+row/2+.25;
  if(!inside(x,y))continue;
  const edge=!inside(x-.5,y)||!inside(x+.5,y)||!inside(x,y-.5)||!inside(x,y+.5);
  const under=y>2.45+x*.12,side=x>2.1+(y+4)*.24;
  const light=x<-1.2+(y+4)*.24&&y<(back?-.5:1.3);
  const wound=back?x>1.8&&x<3.4&&y>-.7&&y<1.7:x*mirror>2.65&&x*mirror<4.6&&y>-.25&&y<1.45;
  c.fillStyle=edge?skullOutline:wound?tones.bruise:under||side?tones.shade:light?tones.light:tones.skin;
  c.fillRect(left+col*cell,top+row*cell,cell,cell);
 }
}

export function drawZombieSkull(c,points,d,actor){
 const {head}=points,tones=zombieTones(actor),left=head.x+skullLeft,top=head.y+skullTop;
 if(!c.drawImage||typeof document==='undefined'){
  paintSkull(c,d,tones,left,top,.5);
  return;
 }
 const key=d+':'+tones.skin;
 let tile=skullTiles.get(key);
 if(!tile){
  tile=document.createElement('canvas');tile.width=skullWidth;tile.height=skullHeight;
  paintSkull(tile.getContext('2d'),d,tones,0,0,1);
  if(skullTiles.size>=32)skullTiles.delete(skullTiles.keys().next().value);
  skullTiles.set(key,tile);
 }
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(tile,left,top,skullWidth/2,skullHeight/2);
 c.restore();
}

// Small pixel clusters attached to the projected joints. Compile horizontal
// runs once so crowds don't walk transparent pixels every frame.
const metal={k:'#24242e',s:'#503736',b:'#8c5938',g:'#c38743',h:'#ffda7c',t:'#478980',a:'#94ffdd',d:'#2f424b'};
function motif(rows,palette){
 const runs=[];
 rows.forEach((row,y)=>{
  for(let i=0,j;i<row.length;i=j){
   for(j=i+1;row[j]===row[i];j++);
   if(palette[row[i]])runs.push([i,y,j-i,palette[row[i]]]);
  }
 });
 return (c,x,y)=>{for(const [u,v,w,color] of runs)pixel(c,x+u,y+v,w,1,color);};
}
const bell=motif([
 '.....kkkk.....',
 '.....khgk.....',
 '...kkgkbkkk...',
 '..khhgkggbbk..',
 '..khgggkgbbk..',
 '..kgggkgbbsk..',
 '.kghggkbbttsk.',
 '.kgggbbkbtssk.',
 'khhhgggkgggbbk',
 'kbbssssskssssk',
],metal);
const pauldron=motif(['..kkkk..','.kghgbk.','khgtggbk','kgtdtdsk','ksbdtbsk','.kgggbk.','..kkkk..'],metal);
const scarf=motif(['..kkkkkkkk..','kkrroooorrkk','kroorrbbrrbk','.kbbrroobbk.','...kkbbkk...'],
 {k:'#422734',r:'#c3382b',b:'#822335',o:'#ff7942'});
export function drawZombieFace(c,p,d,actor,time,visible=()=>true){
 const boss=actor.zombieVariant==='gravebell',runner=actor.zombieVariant==='runner';
 if(boss)bell(c,p.head.x-7,p.head.y-12);
 if(runner){
  pixel(c,p.head.x-3,p.head.y-7,5,1,'#4e4138');
  pixel(c,p.head.x-2,p.head.y-6,2,2,'#73423c');
  pixel(c,p.head.x-1,p.head.y-5,2,1,'#e1c89b');
 }
 if(d>=3&&d<=5)return;
 const {head}=p,profile=d===2||d===6,turn=d===0?0:d<4?-1:1,dead=actor.hp<=0;
 const {light,shade,bruise}=zombieTones(actor);
 const farEye=d===1?'eyeL':d===7?'eyeR':null;
 for(const name of ['eyeL','eyeR']){
  if(!visible(name)||profile&&name!==(d===2?'eyeL':'eyeR'))continue;
  const eye=p[name],far=name===farEye;
  const width=far?2:3;
  const y=head.y-1.8;
  const x=eye.x-(far?1:1.5);
  pixel(c,x,y,width,2,socket);
  pixel(c,x,y+2,width-1,1,far?shade:bruise);
  pixel(c,x+(turn>=0?1:0),y+1,boss?2:1,1,dead?'#68775e':boss?'#8effec':runner?'#ff9728':'#f1ec8b');
 }
 if(visible('nose')){
  const x=p.nose.x,y=head.y+.1;
  pixel(c,x,y,1,1,light);
  pixel(c,x+(turn||1),y+1,1,1,shade);
 }
 if(!visible('mouth'))return;
 const y=head.y+1.85,x=p.mouth.x-(profile?1:2);
 if(actor.zombieVariant==='broken_jaw'){
  const wag=dead||actor.frozen>0?0:Math.round(Math.sin(time*2)*.7);
  const width=profile?3:5,jawX=x+(turn||1);
  pixel(c,x,y-.6,width,2,mouth);
  pixel(c,jawX,y+1.1+wag,width-1,1,shade);
  pixel(c,x+1,y-.6,1,1,tooth);
  if(!profile)pixel(c,x+3,y+.4,1,1,tooth);
 }else{
  const width=profile?2:4;
  pixel(c,x,y,width,1,mouth);
  if(!profile)pixel(c,x+1,y+1,2,1,shade);
  pixel(c,x+1,y,1,1,tooth);
 }
}
export function drawZombieClaws(c,hand,d,actor,elbow){
 const turn=d===2?-1:d===6?1:0,{skin,light,shade}=zombieTones(actor);
 if(actor?.zombieVariant==='gravebell'){
  pixel(c,hand.x-3,hand.y-3,6,4,metal.k);pixel(c,hand.x-3,hand.y-2,6,2,metal.g);
  pixel(c,hand.x-2,hand.y-2,2,1,metal.h);
 }
 const dx=hand.x-(elbow?.x??hand.x),dy=hand.y-(elbow?.y??hand.y-4),len=Math.hypot(dx,dy)||1,fx=dx/len,fy=dy/len,sx=-fy,sy=fx;
 const at=(x,y)=>({x:hand.x+sx*x+fx*y,y:hand.y+sy*x+fy*y});
 // One attached palm and fingers that extend from its edge, never floating circles.
 pixelPolygon(c,[at(-2.0,-2.5),at(2,-2.5),at(2.5,1.1),at(1.7,2),at(-2,2),at(-2.5,0)],skullOutline);
 pixelPolygon(c,[at(-1.5,-2.2),at(1.5,-2.2),at(1.8,1.1),at(-1.6,1.3)],skin);
 pixelLine(c,at(-1.4,-1.6),at(1.2,-1.6),light,1);
 for(let i=-1;i<=1;i++){const base=at(i*1.55,1.1),tip=at(i*1.75+turn*.35,3.9-Math.abs(i)*.5);pixelLine(c,base,tip,shade,1.5);pixelLine(c,base,{x:tip.x-fx*.5,y:tip.y-fy*.5},light,.9);}
}
export function drawZombieRags(c,p,d,actor){
 const x=p.chest.x,y=p.chest.y,back=d>=3&&d<=5;
 const side=d===2||d===6,turn=d>4?1:-1;
 const hem=p.pelvis;
 pixel(c,hem.x-3,hem.y,3,5,'#383341');pixel(c,hem.x-3,hem.y,2,4,'#605568');
 pixel(c,hem.x+1,hem.y+1,2,2,'#494656');
 if(actor?.zombieVariant==='gravebell'){
  for(const pt of [p.shoulderL,p.shoulderR])pauldron(c,pt.x-4,pt.y-3);
  for(let i=0;i<4;i++){
   pixel(c,x-4+i,y+i,2,2,metal.b);pixel(c,x+3-i,y+i,2,2,metal.g);
  }
  pixel(c,x-2,y+3,5,4,metal.k);pixel(c,x-1,y+3,3,3,metal.g);pixel(c,x,y+4,1,2,metal.a);
  return;
 }
 if(back){
  // Rear shirt has a torn vertical seam and worn shoulder fabric, never the
  // exposed ribs drawn on the front.
  pixel(c,x-4,y-2,8,2,'#514d59');pixel(c,x-3,y,6,5,'#77707a');pixel(c,x-2,y,1,5,'#443f4c');pixel(c,x+1,y+1,2,3,'#8d8585');pixel(c,x+2,y+4,1,2,'#6a6e5a');
  if(actor?.zombieVariant!=='runner')return;
 }
 const u=x+(side?turn:-2);
 if(!back)pixel(c,u-1,y,3,3,'#352f38'); if(!back){pixel(c,u,y+1,3,4,'#472f37');pixel(c,u-1,y+1,3,1,'#d2bf94');pixel(c,u,y+3,2,1,'#b89c80');pixel(c,u+2,y+1,1,1,'#8c5950');pixel(c,u+2,y+4,2,2,'#453f51');pixel(c,u-2,y+3,1,3,'#78717b');}
 if(actor?.zombieVariant==='runner'){
  const tail=-turn,run=actor.animationAction==='run';
  for(let i=0;i<5;i++){
   const tx=x+tail*(3+i*(run?2:1)),ty=y-3+i*(run?.5:1);
   pixel(c,tx-1,ty,3,3,'#702335');pixel(c,tx-1,ty,3,1,'#e44830');
  }
  scarf(c,x-6,y-4);
 }else{
  pixel(c,x-3,y-2,5,1,'#3a3547');
  pixel(c,x+2,y-2,2,3,'#867789');
  if(actor?.zombieVariant==='one_arm')pixel(c,x-3,y-1,2,4,'#8d4645');
 }
}
