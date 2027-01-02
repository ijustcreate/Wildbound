import {facingIndex,projectPoint} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// Original half-unit pixel artwork. Local coordinates below are in the doubled
// grid so the cuffs, fringe and sole highlights survive the in-game camera.
const ink='#2b2633',deep='#393743',shade='#50545e',steel='#65747a',
 sage='#8b9c99',light='#aec0b7',glint='#d4ded0',
 bark='#514043',wool='#90745b',oat='#b79a77',stitch='#dbc196',band='#6c5246',
 skin='#f4c4b3',rose='#ce8e82',flush='#eaa093';

function brush(c){
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const poly=(color,...points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
 const line=(a,b,color,w)=>pixelLine(c,a,b,color,w);
 return {rect,poly,line};
}

// Project the nose and ear separately. The long lock sweeps across the right
// eye in the front view and clears the cheek as the head turns.
function portrait(c,d){
 const {rect:r,poly:f}=brush(c),view=Math.min(d,8-d);
 if(d>4)c.scale(-1,1);
 f(ink,[-15,-2],[-13,-10],[-8,-16],[0,-18],[9,-16],[14,-10],[16,-2],[14,2],[17,5],[12,5],[13,10],[8,8],[6,13],[-7,13],[-12,9],[-12,4],[-17,5]);
 f(shade,[-14,-2],[-11,-10],[-3,-15],[10,-12],[14,-4],[12,2],[15,4],[10,4],[11,8],[7,6],[5,11],[-5,11],[-11,7]);
 if(view<3){
  const x=[0,-3,-5][view];
  c.save();c.translate(x,0);
  f(ink,[-10,-5],[8,-5],[9,8],[4,14],[-4,14],[-9,10],[-10,6]);
  f(rose,[-9,-3],[8,-3],[7,8],[3,13],[-4,13],[-8,9]);
  f(skin,[-8,0],[5,0],[6,8],[2,12],[-4,12],[-8,8]);
  if(view===2){f(ink,[-8,3],[-11,8],[-7,9]);r(-9,6,2,2,skin);}
  for(const eye of view===0?[-6,3]:[-6]){
   r(eye,3,3,3,ink);r(eye+1,3,1,1,'#fff4d7');r(eye-1,7,4,1,flush);
  }
  r(view===2?-7:view===1?-5:-2,10,3,1,'#925c60');
  if(view){r(5,4,5,5,ink);r(5,4,4,4,rose);r(5,4,3,2,skin);}
  c.restore();
 }
 f(steel,[-14,-2],[-12,-10],[-7,-15],[0,-17],[8,-15],[13,-10],[15,-2],[12,3],[9,5],[3,-1],[-5,-4],[-12,2],[-15,3]);
 f(sage,[-13,-3],[-11,-10],[-7,-14],[0,-16],[8,-14],[12,-9],[13,-3],[6,-7],[8,0],[1,-6],[-5,-6],[-11,0]);
 f(light,[-12,-5],[-10,-11],[-5,-14],[1,-15],[6,-13],[-3,-12],[-7,-8],[-8,-10]);
 r(-8,-12,4,1,glint);r(-10,-10,2,2,glint);r(3,-12,4,1,light);
 if(view<3){
  c.translate(-view*2,0);
  f(deep,[-10,-4],[-12,5],[-8,1],[-6,-2],[-3,3],[-2,0],[4,7],[5,4],[10,9],[9,3],[14,5],[7,-5]);
  f(steel,[-10,-7],[-11,3],[-6,-4],[-3,1],[-3,-3],[3,5],[3,1],[9,7],[7,0],[12,4],[7,-7]);
  f(sage,[-9,-9],[-10,0],[-6,-6],[-4,-2],[-4,-7],[2,2],[1,-3],[7,4],[4,-5],[10,1],[5,-9]);
  f(light,[-7,-8],[-6,-11],[1,-3],[-3,-6],[-1,-3]);
  f(light,[1,-9],[4,-7],[6,-2]);
 }else{
  f(deep,[-13,1],[-9,10],[-7,7],[-5,12],[0,9],[4,12],[7,7],[11,9],[10,2]);
  f(steel,[-13,-3],[-10,7],[-7,4],[-5,10],[0,6],[3,10],[7,5],[10,7],[11,-4]);
  f(sage,[-11,-6],[-10,3],[-7,0],[-4,7],[0,1],[3,6],[6,1],[9,4],[10,-6]);
  if(view===3){r(-12,4,4,4,rose);r(-12,4,3,2,skin);r(-8,3,2,6,deep);}
 }
}

// Knit rows run between the moving shoulders and the waistband. The wide
// stripe follows the curve of the chest and tucks into the shaded side seams.
function pullover(c,chest,hip,d){
 const {rect:r}=brush(c),profile=d===2||d===6,back=d>=3&&d<=5;
 const top=chest.y-5,hem=hip.y+3,height=hem-top;
 const turn=Math.round(-Math.sin(d*Math.PI/4)*3);
 const rows=[5,7,9,10,11,11,11,11,11,11,11,11,10,10,10,10,11,11,12,12,12,11,10,10,10,9];
 for(let j=0;j<=height;j++){
  const t=j/height,v=Math.round(t*25),x=Math.round(chest.x*(1-t)+hip.x*t);
  const w=rows[v]-(profile?3:turn?1:0);
  let start=-w,run;
  for(let i=-w;i<=w;i++){
   const edge=w-Math.abs(i),fold=i-turn;
   const drop=Math.abs(fold)<5?2:Math.abs(fold)<9?1:0;
   const y=v-drop,shadow=i>w-4||i<2-w;
   let color=shadow?wool:back?'#a18669':'#b59a77';
   if(i<-w+2||i>w-3)color=band;
   if(y>=6&&y<=11)color=shadow?bark:y===11?'#685044':'#806354';
   if(y===5||y===12)color=shadow?band:wool;
   if(y>12&&v<21){
    if((i<-3&&y>23+i)||(i>3&&y>21-i))color=wool;
    if((i<-6&&y===15)||(i>5&&y===17))color=band;
    if(y===18&&fold>-6&&fold<1)color=oat;
   }
   if((v===20&&Math.abs(fold)>4)||v===21)color=band;
   if(v>=22)color=edge<2?bark:i%3===0?band:wool;
   if(v===24)color=bark;
   if(!edge||v===25||v===0)color=ink;
   if(color!==run){
    if(i>start)r(x+start,top+j,i-start,1,run);
    start=i;run=color;
   }
  }
  r(x+start,top+j,w-start+1,1,run);
 }
 const x=chest.x+turn;
 r(x-5,top+1,11,3,bark);r(x-3,top+3,7,2,band);
 r(x-3,top,7,3,back?wool:rose);
 if(!back){r(x-2,top+1,4,2,skin);r(x-5,top+5,3,1,stitch);}
}

export function drawNativeChartmaker(c,actor,model,pose){
 const d=facingIndex(actor.faceX,actor.faceY),front=d<3||d>5;
 const projected=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)]));
 const p=Object.fromEntries(Object.entries(projected).map(([k,v])=>[k,{x:Math.round(2*v.x),y:Math.round(2*v.y),depth:v.depth}]));
 const queue=[],{rect:r,line,poly:f}=brush(c);
 function layer(id,bones,depth,paint){
  queue.push({id,bones,bone:bones[0],depth,fn:()=>{
   c.save();c.scale(.5,.5);paint();c.restore();
  }});
 }
 const chest=p.chest,hip=p.pelvis,profile=d===2||d===6;
 for(const side of ['L','R']){
  const h=p['hip'+side],k=p['knee'+side],foot={...p['foot'+side]};
  const out=Math.round(Math.cos(d*Math.PI/4))*(side==='L'?-1:1);
  foot.x+=out;
  const shoulder={...p['shoulder'+side]},elbow={...p['elbow'+side]},hand={...p['hand'+side]};
  shoulder.y+=2;shoulder.x+=out;elbow.x+=out*3;hand.x+=out*4;hand.y+=2;
  const near=shoulder.depth>=chest.depth-.1;
  layer('Charcoal trousers '+side,['hip'+side,'knee'+side,'foot'+side],-30+foot.depth,()=>{
   for(const [col,w] of [[ink,9],[near?'#453a41':'#39313c',6]]){
    line(h,k,col,w);line(k,foot,col,w);
   }
   r(k.x-3,k.y-3,2,4,'#655454');r(k.x,k.y+1,3,1,ink);
  });
  layer('Folded leather boot '+side,['foot'+side],-29+foot.depth,()=>{
   const x=foot.x,y=foot.y,tip=Math.round(-Math.sin(d*Math.PI/4)*3);
   r(x-5,y-5,10,5,ink);r(x-4,y-4,8,4,wool);
   r(x-4,y-4,8,2,stitch);r(x-2,y-4,2,2,oat);
   const toe=x+tip;
   f(ink,[x-4,y-2],[x+4,y-2],[toe+5,y+1],[toe+4,y+4],[toe+2,y+5],[toe-3,y+5],[toe-5,y+3],[toe-5,y+1]);
   r(toe-4,y,8,2,front?wool:band);r(toe-3,y+2,6,1,oat);
   r(toe-3,y,4,1,front?stitch:wool);
  });
  layer('Knit sleeve '+side,['shoulder'+side,'elbow'+side,'hand'+side],near&&(profile||d%2)?6:-15,()=>{
   const cuff={x:Math.round(hand.x*.82+elbow.x*.18),y:Math.round(hand.y*.82+elbow.y*.18)};
   // Widen the fabric at the bent elbow, then pinch it in at the wrist.
   for(const [a,b,width,end] of [[shoulder,elbow,4,5],[elbow,cuff,5,4]]){
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));
    for(let i=0;i<=steps;i++){
     const t=i/steps,x=Math.round(a.x+(b.x-a.x)*t),y=Math.round(a.y+(b.y-a.y)*t);
     const w=Math.round(width+(end-width)*t);
     r(x-w,y-2,2*w+1,5,ink);r(x-w+1,y-3,2*w-1,7,ink);
    }
   }
   for(const [a,b] of [[shoulder,elbow],[elbow,cuff]]){
    line(a,b,near?wool:band,6);
    line({x:a.x-1,y:a.y},{x:b.x-1,y:b.y},near?oat:wool,3);
   }
   r(elbow.x-3,elbow.y,7,2,near?wool:band);
   r(elbow.x,elbow.y+1,4,1,band);r(elbow.x-3,elbow.y-2,2,1,stitch);
   r(cuff.x-4,cuff.y-1,9,4,ink);r(cuff.x-3,cuff.y-1,7,3,bark);
   r(cuff.x-3,cuff.y,5,1,wool);
  });
  layer('Hand '+side,['hand'+side],near?7:-14,()=>{
   r(hand.x-3,hand.y,6,5,ink);r(hand.x-2,hand.y+5,4,1,ink);r(hand.x-2,hand.y,4,4,rose);r(hand.x-2,hand.y,3,3,skin);
  });
 }
 // The short skirt sits beneath the ribbing. Carry the hem a pixel
 // toward the leading knee as the stride opens.
 layer('Pleated skirt',['pelvis','kneeL','kneeR'],-10,()=>{
  const x=hip.x,y=hip.y+2,w=profile?7:d%2?9:10;
  const sway=Math.sign(p.kneeL.x+p.kneeR.x-2*x);
  for(let j=0;j<7;j++){
   const span=w+Math.floor(j/3),cx=x+(j>=4?sway:0);
   r(cx-span,y+j,2*span+1,1,ink);
   if(j===6)break;
   r(cx-span+1,y+j,2*span-1,1,j===5?'#635464':'#433947');
   for(let i=-5;i<=5;i+=5){
    const fold=cx+i+(j>=3?Math.sign(i):0);
    r(fold-1,y+j,2,1,deep);
    r(fold+1,y+j,2,1,j===5?'#8e7680':'#5c5060');
   }
  }
 });
 layer('Heathered pullover',['chest','pelvis'],0,()=>pullover(c,chest,hip,d));
 layer('Silver sage hair and face',['head'],20,()=>{
  c.translate(p.head.x,p.head.y-1);portrait(c,d);
 });
 paintLayers(queue,model,d,c,projected);
 return projected;
}
