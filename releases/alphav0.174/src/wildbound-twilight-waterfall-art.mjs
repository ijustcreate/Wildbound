import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintTwilightPoolShader} from './wildbound-twilight-pool-shader.mjs';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const blend=(a,b,t)=>a+(b-a)*t;
const gleam=['#a7cfd0','#699da9','#82b6bb','#94c1c2','#6a9ba9'];
const foam=['#d3e1db','#add2d0','#a3cbd2','#83aabf','#c6ddd5'];

export function twilightWaterfallDrop(inwardY){
  const facing=clamp((-inwardY-.12)/.76,0,1);
  return 82*facing*facing*(3-2*facing);
}

function hash(value){
  let next=Math.imul(value^0x2531,0x45d9f3b);
  next=Math.imul(next^(next>>>16),0x45d9f3b);
  return ((next^(next>>>16))>>>0)/4294967296;
}

function point(segment,t){
  const x=segment.x+segment.dx*t,y=segment.y+segment.dy*t;
  const fall=blend(segment.startDrop,segment.endDrop,t);
  // Wavy seams follow the same world columns in the sheet, froth and pool.
  const eddy=(Math.sin(x*.031+y*.027)+Math.sin(x*.073-y*.049)*.44)*Math.min(fall*.04,3);
  return {x,y,fall,bottom:y+fall+eddy};
}

function block(c,x,y,w,h,color){
  if(w<=0||h<=0)return;
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}

function shape(c,points,color){pixelPolygon(c,points.map(([x,y])=>({x,y})),color);}

function nearColumns(segments,bounds,draw){
  for(const segment of segments){
    if(segment.dx>=-2||Math.max(segment.startDrop,segment.endDrop)<2)continue;
    if(segment.x<bounds.left-26||segment.endX>bounds.right+26||
       Math.max(segment.y,segment.endY)+184<bounds.top||Math.min(segment.y,segment.endY)-38>bounds.bottom)continue;
    const first=Math.max(segment.endX,bounds.left-16),last=Math.min(segment.x,bounds.right+16);
    const left=Math.floor(first/3)*3;
    for(let x=left;x<=last;x+=3){
      const center=clamp(x+1.5,segment.endX,segment.x);
      const at=point(segment,(center-segment.x)/segment.dx);
      if(at.fall<1)continue;
      const from=Math.max(x,segment.endX),to=Math.min(x+3,segment.x);
      if(to>from)draw(at,from,to-from,segment);
    }
  }
}

function lowerPool(c,bounds,time,segments){
  const shader=paintTwilightPoolShader(c,bounds,time,segments);
  nearColumns(segments,bounds,(place,x,w)=>{
    const {fall,bottom}=place,distance=Math.min(1,fall/50);
    if(!shader){
      block(c,x,bottom-1,w,31*distance,'#27394ccf');
      block(c,x,bottom+30*distance,w,60*distance,'#1a203bdf');
      block(c,x,bottom+90*distance,w,78*distance,'#14132fef');
      block(c,x,bottom+168*distance,w,116*distance,'#090a20f0');
    }
    if(Math.round(x/3)%3!==0)return;
    const seed=Math.round(x)*113;
    const width=2+hash(seed+8)*13,depth=(9+hash(seed+3)*76)*distance;
    const shift=Math.sin(time*1.48+x*.065+depth)*5;
    const y=bottom+depth;
    block(c,x+shift,y,width,1,depth<24?'#a6c7d15f':'#9f99c04b');
    if(hash(seed+17)>.78&&depth>30){
      block(c,x+shift+3,y-1,2,3,'#b0a8d296');
      block(c,x+shift+1,y,6,1,'#a4a8cc70');
    }
  });
}

function curtain(c,bounds,time,segments){
  const covered=new Set();
  nearColumns(segments,bounds,(place,x,w,segment)=>{
    const {y,fall,bottom}=place,ix=Math.round(x/3),seed=ix*2107+849;
    if(!covered.has(segment)){
      covered.add(segment);
      const a=point(segment,clamp((bounds.right+20-segment.x)/segment.dx,0,1));
      const b=point(segment,clamp((bounds.left-20-segment.x)/segment.dx,0,1));
      shape(c,[[a.x,a.y-.45],[b.x,b.y-.45],[b.x,b.bottom+.6],[a.x,a.bottom+.6]],'#487989');
    }
    const tide=Math.sin(x*.023+Math.sin(x*.014)*1.2)*.53+Math.sin(x*.046-time*.62)*.34+hash(seed+3)*.06;
    const reach=bottom-y;
    const hue=`rgb(${Math.round(72+tide*7)},${Math.round(119+tide*10)},${Math.round(135+tide*12)})`;
    block(c,x,y+.65,w+1,Math.max(1,reach-.65),hue);
    block(c,x,y+reach*(.73+.06*tide),w+1,.19*reach,'#647c9a37');
    block(c,x,y+1,w+1,3+hash(seed+5)*3,'#85b9ba63');
    const streakCount=hash(seed+25)>.68?2:1;
    for(let layer=0;layer<streakCount;layer++){
      const travel=Math.max(8,fall-6);
      const head=(time*(33+hash(seed+7)*26)+hash(seed+13)*travel+layer*travel*.51)%travel;
      const tail=Math.min(3+hash(seed+layer+24)*15,travel-head);
      if(tail<2)continue;
      const bend=Math.sin(time*1.66+head*.064+x*.025)*1.9;
      const px=x+bend+hash(seed+layer+9)*Math.min(2,w*.6);
      const color=gleam[(ix+layer+gleam.length*20000)%gleam.length];
      if(tail>9){
        block(c,px,y+5+head,2,tail*.53,color);
        block(c,px+(bend>.2?1:-1),y+5+head+tail*.52,1,tail*.48,color);
      }else block(c,px,y+5+head,1,tail,color);
      if(layer===0&&tail>10)block(c,px,y+5+head+tail,1,2,'#b7d3d08a');
    }
  });
}

function nearLineSamples(segments,bounds,step,draw){
  for(const segment of segments){
    if(Math.max(segment.x,segment.endX)<bounds.left-75||Math.min(segment.x,segment.endX)>bounds.right+75||
      Math.max(segment.y,segment.endY)<bounds.top-125||Math.min(segment.y,segment.endY)>bounds.bottom+75)continue;
    const begin=Math.max(0,Math.min(
      (bounds.left-75-segment.x)/(segment.dx||.001),
      (bounds.right+75-segment.x)/(segment.dx||.001),
    )*segment.length);
    for(let index=Math.floor(begin/step)*step;index<segment.length;index+=step){
      const p=point(segment,index/segment.length);
      if(p.x<bounds.left-75||p.x>bounds.right+75||p.y<bounds.top-125||p.y>bounds.bottom+75)continue;
      draw(p,segment,index);
    }
  }
}

function upperLip(c,bounds,time,segments){
  nearLineSamples(segments,bounds,8,(p,segment,index)=>{
    // Longest lip stroke extends <22 units from its anchor, including
    // drift. Leave another ten for brush width and camera rounding.
    if(p.x<bounds.left-32||p.x>bounds.right+32||p.y<bounds.top-32||p.y>bounds.bottom+32)return;
    const {inwardX:nx,inwardY:ny,dx,dy,length}=segment;
    const direction={x:dx/length,y:dy/length};
    const seed=Math.round(p.x*61+p.y*13),kind=hash(seed);
    const run=5+kind*8,heave=Math.sin(time*2.4+index*.077);
    const pos=(forward,inward)=>({x:p.x+direction.x*forward+nx*inward,y:p.y+direction.y*forward+ny*inward});
    const a=pos(-1,1.3),b=pos(run,2+heave*.7);
    const drift=5+(time*(3+kind*3)+kind*11)%13;
    const l=pos(-3,drift),r=pos(run*.66,drift+1.8);
    pixelLine(c,a,b,kind>.36?'#729eae':'#457484',p.fall>4?3:2);
    if(kind>.18)pixelLine(c,pos(0,2),pos(run*.74,3),foam[Math.round(kind*(foam.length-1))],1);
    if(kind>.37)pixelLine(c,l,r,p.fall>4?'#91c5c58c':'#9dc5cb68',1);
  });
}

export function drawTwilightWaterfall(c,bounds,time,segments){
  lowerPool(c,bounds,time,segments);
  curtain(c,bounds,time,segments);
  upperLip(c,bounds,time,segments);
}

export function drawTwilightWaterfallMist(c,bounds,time,segments){
  nearColumns(segments,bounds,({y,bottom,fall},x,w)=>{
    const reach=bottom-y,seed=Math.round(x)*311;
    const tide=(Math.sin(x*.07+time*1.1)+1)/2;
    const start=y+reach*(.36+tide*.12);
    // The front of the lower curtain is a thin wash over the swimming pass.
    // Pixel streaks flow over it without filling the explorer's silhouette.
    block(c,x,start,w,bottom-start,'#8bbdd02b');
    block(c,x,y+reach*.7,w,reach*.3,'#accdd238');
    if(hash(seed+12)<.42)return;
    const stream=Math.max(3,fall*.46);
    const head=(time*(38+hash(seed+4)*27)+hash(seed+8)*stream)%stream;
    block(c,x,y+fall*.52+head,1,Math.min(7+hash(seed+14)*7,stream-head),'#c4e4e658');
  });
  nearLineSamples(segments,bounds,9,(p,segment,index)=>{
    if(p.fall<8)return;
    // Spray floats up by at most 37, and its rightmost tip reaches 55
    // units from the column. Test the falling edge, not the upper lip.
    if(p.x<bounds.left-62||p.x>bounds.right+16||
       p.bottom<bounds.top-20||p.bottom>bounds.bottom+54)return;
    const seed=Math.round(p.x*91+p.y*103),kind=hash(seed);
    const phase=(time*(.58+kind*.45)+kind*73+index*.013)%1;
    const width=6+kind*13+phase*6;
    const {x,bottom}=p,y=bottom+(kind-.5)*7;
    shape(c,[[x-7,y],[x-3,y-4],[x+3,y-5],[x+width*.5,y-2],[x+width,y],
      [x+width*.62,y+4],[x-2,y+5]],'#a4c6cc93');
    shape(c,[[x-4,y],[x+1,y-3],[x+width*.46,y-2],[x+width*.76,y+1],
      [x+width*.30,y+3],[x-1,y+2]],foam[Math.round(kind*(foam.length-1))]);
    if(kind>.28)block(c,x+2,y+4+phase*5,width*.63,1,'#98abc297');
    const floatY=y-phase*(12+kind*25),floatX=x+phase*17+Math.sin(phase*3.8+kind*19)*9;
    c.save();c.globalAlpha*=1-phase;
    shape(c,[[floatX-5,floatY],[floatX,floatY-3],[floatX+width*.72,floatY-2],
      [floatX+width+4,floatY+1],[floatX+width*.56,floatY+4],[floatX,floatY+2]],
      kind>.58?'#d4e9df86':'#b1c5d962');
    if(kind>.63)block(c,floatX+width*.58,floatY-5,2,1,'#d7e9e892');
    c.restore();
  });
}
