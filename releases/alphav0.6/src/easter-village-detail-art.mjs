import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const wood={ink:'#493e3b',side:'#765344',body:'#a27853',grain:'#b88b61',edge:'#d3a97a',top:'#b48b63'};
const wicker={ink:'#56433b',shade:'#79573e',body:'#9f744c',weft:'#c29862',edge:'#dcb57d'};
const soil={ink:'#394a3e',shade:'#4e5540',body:'#6a664a',stone:'#88836c'};
const leaf={ink:'#314d40',body:'#55794c',mid:'#78945b',edge:'#a3b371'};
const eggs=[
 ['#6f535d','#a7738a','#d395a9','#f5c6cd'],
 ['#58606b','#767ca2','#a29dc5','#ccc6e0'],
 ['#526656','#70927b','#a1be90','#d5dfaf'],
 ['#8b6953','#bf935e','#e2bb77','#f9d896'],
];
const fruit={
 apple:[['#683f48','#a35054','#c86f67','#e99579'],['#786546','#a7904b','#bdab5c','#dac77a']],
 pear:[['#66744b','#8a9b54','#abb966','#d0cc7c'],['#75694a','#a79353','#cab560','#e9cb80']],
};
const clay=[
 ['#634447','#8d5350','#b46b58','#d38c6d'],
 ['#465761','#5f7784','#829aa3','#a5b9bb'],
 ['#5d4c6a','#7b6986','#a18ba1','#c2a9b3'],
];

const shape=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const line=(c,x,y,toX,toY,color,width=1)=>pixelLine(c,{x,y},{x:toX,y:toY},color,width);
const pick=(values,i)=>values[((i%values.length)+values.length)%values.length];

function contact(c,w,depth=5){
 shape(c,[[-w-1,0],[-w+2,-depth],[w-5,-depth],[w+5,-1],[w+3,3],[w-2,depth],[-w+1,depth]],'#35483952');
 shape(c,[[-w+2,-1],[-w+6,-3],[w-4,-3],[w,0],[w-6,3],[-w+4,3]],'#3a3e3570');
}

function egg(c,x,y,colors,pattern=0,large=false){
 const [ink,shade,body,light]=colors,w=large?6:4,h=large?13:10;
 shape(c,[[x-w,y-2],[x-w,y-5],[x-2,y-h+1],[x+1,y-h],[x+3,y-h+2],[x+w,y-5],[x+w,y-2],[x+2,y],[x-2,y]],ink);
 shape(c,[[x-w+1,y-3],[x-w+2,y-7],[x-1,y-h+1],[x+1,y-h+1],[x+w-1,y-5],[x+w-1,y-3],[x+2,y-1],[x-2,y-1]],shade);
 shape(c,[[x-w+1,y-4],[x-w+2,y-7],[x-1,y-h+1],[x+1,y-h+1],[x+2,y-5],[x+1,y-3],[x-2,y-3]],body);
 rect(c,x-1,y-h+2,2,2,light);
 if(pattern%3===1){rect(c,x-w+1,y-4,w*2-1,1,light);rect(c,x-1,y-5,3,1,body);}
 if(pattern%3===2){rect(c,x-2,y-5,1,1,light);rect(c,x+1,y-4,2,1,light);}
}

function wickerTray(c,width,top){
 shape(c,[[-width,top],[-width+4,top-4],[width-4,top-4],[width,top],[width-3,0],[width-8,3],[-width+7,3],[-width+3,0]],wicker.ink);
 shape(c,[[-width+2,top],[-width+5,top-3],[width-5,top-3],[width-2,top],[width-5,top+5],[-width+5,top+5]],wicker.weft);
 shape(c,[[-width+4,top],[-width+6,top-2],[width-6,top-2],[width-4,top+1],[width-8,top+3],[-width+8,top+3]],wicker.shade);
}

function weaveFront(c,width,top){
 shape(c,[[-width+1,top+1],[-width+4,top+3],[width-4,top+3],[width-1,top+1],[width-4,-1],[width-8,2],[-width+8,2],[-width+4,-1]],wicker.body);
 for(let y=top+5;y<1;y+=3){
  const left=-width+3+Math.floor((y-top)*.29),right=-left;
  rect(c,left,y,right-left,1,wicker.shade);
  for(let x=left+1;x<right-2;x+=4)rect(c,x+(y%2),y-1,2,1,wicker.weft);
 }
 rect(c,-width+5,top+2,width*2-10,1,wicker.edge);
 rect(c,-width+9,1,width*2-18,1,wicker.shade);
}

function basket(c,variant,tall){
 const width=tall?17:14,top=tall?-17:-10;
 contact(c,width,5);
 wickerTray(c,width,top);
 if(tall){
  shape(c,[[-14,-18],[-15,-24],[-12,-31],[-7,-36],[2,-38],[10,-34],[14,-29],[15,-19],[11,-19],[11,-25],[9,-30],[2,-34],[-5,-33],[-9,-29],[-11,-23],[-10,-18]],wicker.ink);
  line(c,-13,-24,-7,-34,wicker.weft,2);
  line(c,-7,-34,2,-36,wicker.edge,2);
  line(c,2,-36,10,-31,wicker.weft,2);
 }
 for(const [i,[x,dy]] of [[-8,1],[0,-2],[7,1],[-3,3],[5,3]].entries())egg(c,x,top+dy+3,pick(eggs,variant+i),i,tall&&i===1);
 weaveFront(c,width,top);
 if(tall){
  const colors=pick(eggs,variant);
  shape(c,[[9,-24],[14,-26],[16,-24],[15,-20],[17,-18],[14,-17],[11,-19],[8,-17],[8,-21]],colors[0]);
  shape(c,[[9,-23],[13,-25],[14,-24],[13,-21],[16,-19],[14,-18],[11,-21],[9,-19]],colors[2]);
  rect(c,11,-23,2,2,colors[3]);
 }
}

function paintedEggs(c,variant){
 contact(c,15,4);
 shape(c,[[-15,0],[-9,-5],[4,-7],[14,-3],[18,1],[11,4],[-9,3]],soil.shade);
 line(c,-11,0,5,2,'#a89565');
 line(c,-6,-3,13,0,'#b2a372');
 for(const [i,[x,y]] of [[-8,-1],[0,-4],[8,0],[-2,2]].entries())egg(c,x,y,pick(eggs,i+variant),i,true);
}

function crateBack(c,w,h){
 shape(c,[[-w,-h],[-w+4,-h-6],[w-5,-h-7],[w,-h-1],[w+3,-h+2],[w+1,-1],[w-4,4],[-w+1,4],[-w-2,1],[-w-2,-h+2]],wood.ink);
 shape(c,[[-w,-h],[-w+5,-h-5],[w-6,-h-5],[w-1,-h],[w-5,-h+4],[-w+4,-h+4]],wood.edge);
 shape(c,[[-w+4,-h],[-w+6,-h-3],[w-7,-h-3],[w-5,-h],[w-7,-h+3],[-w+6,-h+3]],wood.side);
}

function crateFront(c,w,h){
 shape(c,[[-w,-h+2],[w-4,-h+2],[w-4,2],[-w,2]],wood.body);
 shape(c,[[w-4,-h+2],[w+1,-h-1],[w,-1],[w-4,2]],wood.side);
 rect(c,-w+1,-h+3,w*2-6,1,wood.edge);
 rect(c,-w+2,-h+Math.round(h*.53),w*2-7,1,wood.side);
 rect(c,-w+5,-3,w*2-11,1,wood.grain);
 rect(c,-w+1,-h+2,3,h-2,wood.top);
 rect(c,w-7,-h+2,3,h-2,wood.side);
 rect(c,-w+2,-h+4,1,1,wood.ink);
 rect(c,w-6,-h+4,1,1,wood.ink);
}

function produce(c,x,y,kind,variant){
 const [ink,shade,body,light]=pick(fruit[kind],variant);
 const tip=kind==='pear'?-8:-5;
 shape(c,[[x-4,y-5],[x-2,y-6],[x-1,y+tip],[x+1,y+tip],[x+2,y-6],[x+4,y-4],[x+4,y-1],[x+2,y+1],[x-2,y+1],[x-4,y-1]],ink);
 shape(c,[[x-3,y-4],[x-2,y-5],[x,y+tip+1],[x+2,y-5],[x+3,y-3],[x+2,y],[x-2,y],[x-3,y-1]],shade);
 rect(c,x-2,y-4,4,2,body);
 rect(c,x-2,y-4,1,1,light);
 rect(c,x,y+tip-2,1,2,wood.ink);
 if(variant%3!==0)rect(c,x+1,y+tip-2,2,1,leaf.mid);
}

function fruitCrate(c,variant,kind){
 const w=kind==='apple'?17:14,h=kind==='apple'?12:15;
 contact(c,w+2);
 crateBack(c,w,h);
 for(const [i,[x,dy]] of [[-9,-1],[-3,-4],[4,-4],[9,-1],[-5,3],[3,3]].entries())produce(c,x,-h+dy,kind,variant+i);
 crateFront(c,w,h);
}

function carrots(c,variant){
 const w=17,h=17;
 contact(c,19);
 crateBack(c,w,h);
 for(const [i,[x,dx,dy]] of [[-10,-5,-4],[-6,1,-6],[-2,5,-5],[4,5,-7],[8,10,-3]].entries()){
  const y=-h+dy;
  shape(c,[[x-2,y],[x+2,y-2],[x+6,y+5],[x+6,y+8],[x+2,y+5]],i%2?'#bb774a':'#d59956');
  line(c,x,y,x+3,y+4,'#edb16a');
  line(c,x,y,x+dx*.35-2,y-4,leaf.ink);
  line(c,x,y,x+dx*.35+1,y-5,leaf.body);
  rect(c,x+dx*.35,y-5,2,1,pick([leaf.mid,leaf.edge],variant+i));
 }
 crateFront(c,w,h);
 rect(c,-5,-h+6,9,4,'#d3b78c');
 rect(c,-3,-h+7,5,1,'#8b7055');
}

function jar(c,x,y,wide,colors,lid){
 const [ink,shade,body,light]=colors;
 shape(c,[[x-wide,y-9],[x-wide+2,y-13],[x+wide-2,y-13],[x+wide,y-10],[x+wide,y-2],[x+wide-2,y],[x-wide+2,y],[x-wide,y-2]],ink);
 rect(c,x-wide+1,y-9,wide*2-1,7,shade);
 rect(c,x-wide+2,y-8,3,6,body);
 rect(c,x-wide+2,y-7,1,3,light);
 rect(c,x-wide+1,y-12,wide*2-1,3,lid);
 rect(c,x-wide+2,y-12,wide*2-3,1,'#edd4b6');
 rect(c,x-2,y-6,4,3,'#e5c5a5');
 rect(c,x-1,y-5,2,1,body);
}

function jamTray(c,variant){
 contact(c,20,6);
 shape(c,[[-20,-4],[-17,-8],[16,-9],[21,-5],[19,1],[-17,2]],wood.ink);
 shape(c,[[-18,-5],[-15,-7],[15,-7],[18,-5],[17,-2],[-15,-2]],wood.grain);
 for(const [i,[x,y]] of [[-12,-4],[-3,-5],[9,-5],[0,0],[13,-1]].entries())jar(c,x,y,i%2?4:5,pick(eggs,i+variant),i%2?'#c59c75':'#b7868d');
 rect(c,-17,-1,34,2,wood.body);
 rect(c,-16,-1,29,1,wood.edge);
}

function jug(c,x,y,w,h,colors,handle){
 const [ink,shade,body,light]=colors;
 shape(c,[[x-3,y-h],[x+3,y-h],[x+4,y-h+4],[x+w,y-h+8],[x+w,y-3],[x+w-3,y],[x-w+3,y],[x-w,y-4],[x-w,y-h+9],[x-4,y-h+4]],ink);
 shape(c,[[x-3,y-h+1],[x+3,y-h+1],[x+3,y-h+5],[x+w-1,y-h+9],[x+w-1,y-4],[x+w-3,y-1],[x-w+3,y-1],[x-w+1,y-4],[x-w+1,y-h+9],[x-3,y-h+4]],shade);
 shape(c,[[x-2,y-h+2],[x+1,y-h+2],[x+1,y-h+6],[x+4,y-h+9],[x+3,y-4],[x-4,y-3],[x-w+2,y-5],[x-w+2,y-h+10],[x-3,y-h+5]],body);
 rect(c,x-4,y-h,8,2,ink);
 rect(c,x-3,y-h-1,5,1,light);
 line(c,x-w+3,y-h+10,x-w+3,y-6,light);
 if(handle){
  line(c,x+w-1,y-h+7,x+w+3,y-h+7,ink,2);
  line(c,x+w+3,y-h+7,x+w+3,y-5,ink,2);
  line(c,x+w+3,y-5,x+w,y-3,ink,2);
  rect(c,x+w+2,y-h+6,1,5,light);
 }
}

function jugs(c,variant){
 contact(c,17,5);
 jug(c,6,-1,8,23,pick(clay,variant+1),true);
 jug(c,-7,1,7,18,pick(clay,variant),false);
}

function paintedPot(c,variant){
 contact(c,12,5);
 const [ink,shade,body,light]=pick(clay,variant);
 shape(c,[[-12,-14],[-11,-19],[10,-19],[12,-15],[10,-5],[6,0],[-7,0],[-10,-5]],ink);
 shape(c,[[-11,-15],[11,-15],[9,-5],[5,-1],[-6,-1],[-9,-5]],shade);
 shape(c,[[-10,-14],[3,-14],[3,-4],[-3,-2],[-8,-5]],body);
 shape(c,[[-12,-17],[-9,-20],[9,-20],[12,-17],[9,-14],[-9,-14]],light);
 shape(c,[[-9,-17],[-7,-19],[7,-19],[10,-17],[7,-15],[-7,-15]],ink);
 for(let x=-8;x<=7;x+=3){rect(c,x,-10+Math.abs(x%2),2,1,'#ead0ac');rect(c,x+1,-8,1,1,light);}
}

function flower(c,x,y,stemHeight,lean,colors,daisy){
 const at=x+lean,tip=y-stemHeight;
 line(c,x,y,at,tip,leaf.ink);
 shape(c,[[x,y-4],[x-5,y-6],[x-8,y-8],[x-4,y-9],[x-1,y-7]],leaf.body);
 shape(c,[[x,y-6],[x+6,y-12],[x+8,y-12],[x+6,y-8],[x+2,y-5]],leaf.mid);
 if(daisy){
  const contours=[[-5,-1],[-3,-2],[-4,-4],[-1,-4],[0,-6],[2,-4],[5,-4],[4,-2],[6,0],[3,2],[2,4],[-1,2],[-4,3],[-4,1]];
  shape(c,contours.map(([dx,dy])=>[at+dx,tip+dy]),colors[1]);
  rect(c,at-2,tip-3,4,5,colors[3]);rect(c,at-1,tip-1,3,3,colors[0]);
  rect(c,at-1,tip-1,2,1,colors[2]);
 }else{
  shape(c,[[at-5,tip-5],[at-2,tip-4],[at,tip-7],[at+2,tip-4],[at+5,tip-6],[at+4,tip-1],[at+2,tip+2],[at-2,tip+2],[at-5,tip-1]],colors[0]);
  shape(c,[[at-4,tip-5],[at-2,tip-3],[at,tip-6],[at+1,tip-3],[at+4,tip-4],[at+3,tip-1],[at+1,tip+1],[at-2,tip+1]],colors[2]);
  rect(c,at-3,tip-3,1,3,colors[3]);
 }
}

function flowerBed(c,variant,time,daisy){
 contact(c,19,5);
 shape(c,[[-19,0],[-16,-5],[-7,-8],[0,-7],[9,-9],[17,-6],[20,-1],[16,4],[-10,5]],soil.ink);
 shape(c,[[-17,0],[-13,-4],[-6,-6],[0,-5],[11,-7],[16,-5],[18,-1],[13,3],[-10,4]],soil.body);
 for(const [i,[x,y]] of [[-16,-1],[-12,3],[-6,-4],[5,2],[12,-4],[16,0]].entries())rect(c,x,y,2+i%3,1,soil.stone);
 for(const [i,[x,y,h]] of [[-12,0,16],[-7,-1,21],[1,0,13],[5,0,23],[11,1,17],[15,1,11]].entries()){
  const lean=Math.round(Math.sin(time*2.2+i*.71+variant)*1.7);
  flower(c,x,y,h,lean,pick(eggs,daisy?3:variant+i),daisy);
 }
}

function planter(c,variant){
 contact(c,17,5);
 crateBack(c,15,12);
 for(const [i,[x,h]] of [[-11,9],[-7,15],[-1,12],[4,20],[10,16]].entries()){
  const bend=(i+variant)%3-1,y=-12-h;
  line(c,x,-10,x+bend,y,leaf.ink);
  shape(c,[[x,y+6],[x-4,y+2],[x-5,y-1],[x-2,y],[x+1,y+3]],leaf.body);
  shape(c,[[x,y+6],[x+2,y+1],[x+6,y],[x+5,y+4],[x+1,y+7]],leaf.mid);
  rect(c,x+3,y+2,2,1,leaf.edge);
 }
 crateFront(c,15,12);
}

function lantern(c,variant,time){
 contact(c,11,5);
 const glow=(Math.sin(time*8+variant)*.37+Math.sin(time*4+variant)*.63)*.5+.5;
 shape(c,[[-12,0],[-10,-6],[0,-8],[11,-5],[15,0],[10,5],[-7,5]],'#d4b1652f');
 shape(c,[[-8,2],[-8,-2],[-4,-5],[4,-5],[7,-2],[8,2]],'#4e4a48');
 rect(c,-6,-3,11,2,'#a19987');
 rect(c,-2,-35,4,35,wood.ink);rect(c,-1,-34,1,33,wood.edge);
 shape(c,[[-2,-34],[-2,-41],[4,-45],[10,-43],[13,-39],[13,-36],[11,-36],[11,-39],[8,-41],[4,-42],[1,-40],[1,-34]],wood.ink);
 rect(c,4,-43,4,1,wood.edge);
 const x=10,y=-26;
 shape(c,[[x-7,y-8],[x-3,y-12],[x+3,y-12],[x+7,y-8],[x+6,y+4],[x+4,y+8],[x-4,y+8],[x-6,y+5]],'#4f4847');
 shape(c,[[x-6,y-7],[x-4,y-10],[x+3,y-10],[x+5,y-7],[x+5,y+3],[x+3,y+6],[x-3,y+6],[x-5,y+3]],'#bb8b55');
 rect(c,x-3,y-6,6,11,glow>.45?'#f3cd7b':'#dcab61');
 rect(c,x-1,y-3,3,7,glow>.45?'#fff0bd':'#f2c777');
 rect(c,x+3,y-7,1,12,'#74604f');
 rect(c,x-5,y+4,10,2,'#6f5645');rect(c,x-4,y+6,8,1,'#b28c62');
}

function waypost(c,variant,time){
 contact(c,13,5);
 shape(c,[[-7,2],[-8,-3],[-4,-7],[1,-8],[6,-4],[8,1],[3,4]],soil.stone);
 shape(c,[[-3,1],[-3,-38],[1,-42],[4,-40],[4,2],[1,4]],wood.ink);
 rect(c,-2,-38,2,36,wood.top);
 shape(c,[[-15,-33],[10,-34],[18,-28],[11,-22],[-14,-22],[-17,-26]],wood.ink);
 shape(c,[[-14,-32],[10,-33],[16,-28],[9,-24],[-13,-24],[-16,-27]],wood.body);
 line(c,-13,-31,10,-31,wood.edge);
 rect(c,-6,-29,11,3,'#d6c197');rect(c,3,-30,2,1,'#e9d6a7');
 const colors=pick(eggs,variant);
 const tow=Math.round(Math.sin(time*2.6+variant)*3);
 shape(c,[[0,-19],[5,-21],[10+tow,-18],[12+tow,-13],[8+tow,-15],[4,-16],[0,-16]],colors[0]);
 shape(c,[[1,-19],[5,-20],[10+tow,-17],[11+tow,-15],[7+tow,-16],[4,-17],[1,-17]],colors[2]);
 rect(c,-1,-20,4,2,colors[3]);
}

function pinwheel(c,variant,time){
 contact(c,8,4);
 line(c,-3,2,0,-29,wood.ink,3);
 line(c,-4,0,-1,-26,wood.grain,1);
 const colors=pick(eggs,variant),others=pick(eggs,variant+1);
 const phase= Math.floor(time*(7+variant%3)+variant*2)%12*Math.PI/6,cy=-29;
 for(let i=0;i<4;i++){
  const a=phase+i*Math.PI*.5,cs=Math.cos(a),sn=Math.sin(a);
  const blade=points=>points.map(([x,y])=>[Math.round(cs*x-sn*y),Math.round(cy+sn*x+cs*y)]);
  const chosen=i%2?colors:others;
  shape(c,blade([[0,0],[5,-3],[13,-3],[13,2],[8,7],[4,5],[2,2]]),chosen[0]);
  shape(c,blade([[1,0],[6,-2],[12,-2],[12,2],[8,6],[5,4],[2,2]]),chosen[2]);
  shape(c,blade([[5,-1],[12,-2],[10,0],[6,2],[4,2]]),chosen[3]);
 }
 rect(c,-1,cy-2,3,3,'#b79260');rect(c,0,cy-2,1,1,'#f1d8a0');
}

const details={
 'egg-basket': [20,21,(c,v)=>basket(c,v,false)],
 'egg-hamper': [24,40,(c,v)=>basket(c,v,true)],
 'painted-eggs': [20,19,paintedEggs],
 'apple-crate': [25,26,(c,v)=>fruitCrate(c,v,'apple')],
 'pear-crate': [22,32,(c,v)=>fruitCrate(c,v,'pear')],
 'carrot-bin': [25,31,carrots],
 'jam-tray': [25,23,jamTray],
 'clay-jugs': [22,29,jugs],
 'painted-pot': [18,21,paintedPot],
 'tulip-bed': [24,34,(c,v,t)=>flowerBed(c,v,t,false),true],
 'daffodil-bed': [24,34,(c,v,t)=>flowerBed(c,v,t,true),true],
 'seedling-planter': [24,33,planter],
 'spring-lantern': [19,47,lantern,true],
 'ribbon-waypost': [22,44,waypost,true],
 pinwheel: [17,45,pinwheel,true],
};

export const EASTER_DETAIL_KINDS=Object.freeze(Object.keys(details));
export const EASTER_ANIMATED_DETAILS=Object.freeze(EASTER_DETAIL_KINDS.filter(kind=>details[kind][3]));
const sizeOf=prop=>Number.isFinite(prop.scale)&&prop.scale>0?prop.scale:1;

export function easterDetailBounds(prop){
 const detail=details[prop.kind];
 if(!detail)return null;
 const [width,height]=detail,scale=sizeOf(prop);
 return {left:prop.x-width*scale,top:prop.y-height*scale,right:prop.x+width*scale,bottom:prop.y+8*scale};
}

const staticRasters=new Map();
function detailRaster(kind,variant,detail){
 const key=kind+':'+variant;
 if(staticRasters.has(key))return staticRasters.get(key);
 const [width,height,paint]=detail,w=width*2+2,h=height+10;
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 ctx.translate(width+1,height+1);paint(ctx,variant,0);
 staticRasters.set(key,canvas);
 return canvas;
}

export function drawEasterDetail(c,prop,time=0){
 const detail=details[prop.kind];
 if(!detail)return false;
 const [width,height,paint,animated]=detail,scale=sizeOf(prop);
 const variant=((Math.round(prop.variant||0)%4)+4)%4;
 c.save();c.translate(Math.round(prop.x),Math.round(prop.y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
 if(animated||typeof OffscreenCanvas==='undefined'&&typeof document==='undefined')paint(c,variant,time);
 else c.drawImage(detailRaster(prop.kind,variant,detail),-width-1,-height-1);
 c.restore();
 return true;
}
