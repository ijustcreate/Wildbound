import {paintForestCanopy} from './forest-canopy-art.mjs';
import {drawEasterBuildingExterior} from './easter-buildings-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {easterPropState} from './easter-wilds-interactions.mjs';
import {easterCreekY} from './easter-wilds-layout.mjs';

const wood=['#453830','#615044','#846547','#ab865c','#c3a575','#e4c293'];
const masonry=['#44473e','#606658','#7c826c','#969981','#bbb79b'];
const blossom=['#4d4b43','#685952','#886f69','#a1847f','#c49da3','#dfb8bc','#edd1c3'];
const pear=['#344a39','#4b5d42','#627449','#788650','#9ba058','#b8ae65','#ccc176'];
const lilac=['#394740','#4a5a4d','#596960','#757a76','#958894','#b29ca9','#cdb8c1'];
const limestone=['#4b514e','#6a7370','#87908b','#a9ae9b','#c9c6aa'];
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,toX,toY,color,w=1)=>pixelLine(c,{x,y},{x:toX,y:toY},color,w);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const pick=(i,n)=>((Math.imul(i+91,562847)^Math.imul(n+13,7919))>>>0)%973/973;
const treeCache=new Map();
const plants=new Map([
 ['blossom-apple',{palette:blossom,form:[[-28,-62,27,18],[23,-65,29,22],[-4,-83,38,26],[16,-45,35,14]],rise:1}],
 ['golden-pear',{palette:pear,form:[[-17,-67,23,20],[23,-63,25,24],[1,-89,24,29],[-5,-43,31,17]],rise:1.08}],
 ['willow-lilac',{palette:lilac,form:[[-35,-66,31,18],[37,-70,32,17],[-12,-90,41,24],[21,-54,29,19]],rise:1.16}],
]);

function contact(c,rx,ry,color='#283b2f54'){
 poly(c,[[-rx,-ry*.2],[-rx*.61,-ry],[rx*.36,-ry*.91],[rx*.88,-ry*.46],[rx,ry*.08],[rx*.76,ry*.7],
  [rx*.13,ry],[-rx*.63,ry*.78]],color);
}

function paintOrchardTree(c,kind,variant){
 const {palette,form,rise}=plants.get(kind),lean=(variant-2)*3,stem=-81*rise;
 contact(c,35,9);
 poly(c,[[-17,-2],[-9,-16],[-7,-46],[lean-5,stem],[lean+3,stem+3],[lean+5,-52],[10,-24],[11,-9],
  [22,3],[8,0],[-1,5],[-7,1],[-19,5]],wood[0]);
 poly(c,[[-12,0],[-5,-22],[-4,-49],[lean-3,stem+3],[lean+1,stem+7],[lean+4,-47],[5,-23],[8,-9],[14,0],
  [5,-4],[-4,2],[-5,-3]],wood[2]);
 poly(c,[[-8,-3],[-3,-19],[-1,-34],[lean-1,-63],[lean+1,-56],[2,-26],[1,-13],[-4,-4]],wood[3]);
 for(const [dx,dy,rx,ry] of form){
  const x=dx+lean,y=dy*rise;
  poly(c,[[-4,-25],[x*.57-4,y+18],[x,y+5],[x+4,y+7],[x*.51+4,y+22],[5,-22]],wood[0]);
  line(c,0,-26,x,y+6,wood[2],2);
  paintForestCanopy(c,x,y,rx*(.94+variant*.018),ry,palette,variant*7+dx,{exposure:.15});
 }
 for(let i=0;i<28;i++){
  const [dx,dy,rx,ry]=form[i%form.length],xx=(pick(i,variant)-.5)*rx*1.66,yy=(pick(i+84,variant)-.5)*ry*1.23;
  if((xx/rx)**2+(yy/ry)**2>.47)continue;
  const x=dx+lean+xx,y=dy*rise+yy;
  if(kind==='golden-pear'&&i%3===0){rect(c,x,y-2,1,2,'#666c49');rect(c,x-1,y,4,5,'#ccbb72');rect(c,x,y,1,2,'#ece3a6');}
  else {
   const petal=kind==='blossom-apple'?'#efcccc':kind==='willow-lilac'?'#c9aec7':'#dce0ae';
   rect(c,x-2,y,5,1,petal);rect(c,x,y-2,1,5,petal);rect(c,x,y,1,1,'#e5be86');
  }
 }
}

function orchardTree(c,kind,variant){
 const key=kind+':'+variant;
 let sprite=treeCache.get(key);
 if(!sprite){
  sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(170,144):document.createElement('canvas');
  sprite.width=170;sprite.height=144;
  const pen=sprite.getContext('2d');pen.translate(85,127);paintOrchardTree(pen,kind,variant);treeCache.set(key,sprite);
 }
 c.imageSmoothingEnabled=false;c.drawImage(sprite,-85,-127);
}

function arch(c,x,y,w,h,color){
 poly(c,[[x-w*.5,y],[x-w*.5,y-h*.61],[x-w*.39,y-h*.82],[x-w*.19,y-h],[x+w*.19,y-h],
  [x+w*.39,y-h*.82],[x+w*.5,y-h*.61],[x+w*.5,y]],color);
}

function bridge(c,site){
 const center=easterCreekY(site.x)-site.y;
 c.translate(0,center);
 poly(c,[[-33,-22],[-26,-26],[32,-22],[39,26],[-27,26]],'#2a414951');
 poly(c,[[-30,-24],[30,-24],[31,23],[-30,23]],wood[0]);
 for(let y=-21;y<23;y+=5){
  rect(c,-27,y,54,4,wood[((y+21)/5)%3+2]);rect(c,-25,y+1,18+(y+21)%24,1,wood[4]);
  rect(c,-22,y+3,1,1,wood[0]);rect(c,20,y+3,1,1,wood[0]);
 }
 for(const x of [-29,29]){
  for(const y of [-25,-3,22]){rect(c,x-2,y-8,4,13,wood[0]);rect(c,x-1,y-7,2,10,wood[3]);}
  line(c,x,-31,x,14,wood[1],3);line(c,x-1,-31,x-1,14,wood[4]);
 }
}

function egg(c,x,y,color){
 poly(c,[[x-4,y-3],[x-2,y-7],[x+1,y-8],[x+4,y-5],[x+5,y-1],[x+3,y+2],[x-3,y+2]],wood[1]);
 poly(c,[[x-3,y-2],[x-1,y-6],[x+1,y-7],[x+3,y-4],[x+4,y-1],[x+2,y+1],[x-2,y+1]],color);
 rect(c,x-2,y-3,5,1,'#f1dba7');
}

const returnLetters=[
 ['11110','10001','10001','11110','10100','10010','10001'],
 ['11111','10000','10000','11110','10000','10000','11111'],
 ['11110','10001','10001','10001','10001','10001','11110'],
 ['10001','10001','10001','10101','10101','11011','10001'],
 ['01110','10001','10001','10001','10001','10001','01110'],
 ['01110','10001','10001','10001','10001','10001','01110'],
 ['11110','10001','10001','10001','10001','10001','11110'],
];

function returnPlaque(c){
 poly(c,[[-33,-76],[-29,-80],[28,-80],[33,-76],[33,-64],[28,-61],[-29,-61],[-33,-64]],wood[0]);
 poly(c,[[-31,-75],[-27,-78],[27,-78],[31,-75],[31,-65],[27,-63],[-27,-63],[-31,-65]],'#8f6b57');
 rect(c,-26,-77,52,1,'#cfab82');rect(c,-26,-65,52,1,'#ad8468');
 for(const x of [-28,27])rect(c,x,-71,2,2,'#e3c38c');
 for(const [letter,rows] of returnLetters.entries()){
  for(const [y,row] of rows.entries()){
   for(let x=0;x<row.length;x++)if(row[x]==='1')rect(c,-20+letter*6+x,-74+y,1,1,'#fff0c4');
  }
 }
}

function redwoodPassage(c,time){
 const haze=.65+.27*Math.sin(time*2.6);
 poly(c,[[-25,1],[-17,-5],[16,-5],[28,6],[19,14],[-10,16],[-28,10]],'#bea5d054');
 poly(c,[[-16,3],[11,2],[20,8],[11,12],[-12,11],[-20,8]],'#e7cce081');
 arch(c,0,5,51,63,'#3f344f');
 arch(c,0,4,47,59,'#ac91c5');
 arch(c,0,3,43,56,'#725e91');
 arch(c,0,2,39,52,'#4d4168');
 arch(c,0,2,35,49,'#373653');
 poly(c,[[-17,-19],[-11,-25],[-7,-24],[2,-29],[7,-27],[16,-20],[17,1],[-17,1]],'#575b65');
 poly(c,[[-17,-7],[-9,-13],[-1,-15],[9,-11],[17,-13],[17,1],[-17,1]],'#827c77');
 for(const [x,top,w] of [[-11,-38,7],[13,-33,6],[-3,-26,5],[7,-22,3]]){
  poly(c,[[x,top],[x+w*.49,top+9],[x+w*.36,top+8],[x+w*.65,top+16],[x+w*.36,top+14],
   [x+w*.7,top+21],[x+1,top+20],[x+1,-6],[x-1,-6],[x-1,top+20],[x-w*.66,top+22],
   [x-w*.43,top+15],[x-w*.64,top+16],[x-w*.35,top+8],[x-w*.46,top+10]],'#495e59');
  rect(c,x-1,Math.min(-9,top+16),1,Math.max(1,-8-top-16),'#8e6e69');
 }
 poly(c,[[-4,-13],[-1,-15],[6,-13],[3,-9],[1,-7],[7,-3],[12,2],[-9,2],[-4,-3],[0,-6],[-3,-9]],'#c0a899');
 const cinder='#ecd3ee';
 c.save();c.globalAlpha=haze;
 line(c,-22,-36,-18,-45,cinder,2);line(c,-16,-47,-7,-52,cinder);
 line(c,7,-52,14,-49,'#cfb9e3');line(c,21,-43,23,-32,'#d0adeb',2);
 line(c,-21,-19,-21,-5,'#dcc4ec');line(c,21,-24,21,-11,'#e3c4eb');
 rect(c,-15,3,30,2,'#fce0e0');
 for(let i=0;i<10;i++){
  const age=(time*(.39+.025*(i%4))+i*.183)%1;
  const x=(i%2?1:-1)*(15+Math.sin(i*4+age*4)*6),y=-4-age*43;
  rect(c,x,y,age>.6?1:2,age>.7?1:2,i%3?'#f5d9ed':'#fff0b8');
 }
 c.restore();
}

function grandArch(c,time){
 contact(c,41,13);
 redwoodPassage(c,time);
 for(const x of [-24,24]){
  rect(c,x-8,-43,16,52,wood[0]);rect(c,x-6,-41,11,48,wood[2]);rect(c,x-5,-39,2,45,wood[4]);
  rect(c,x+2,-34,2,34,wood[1]);line(c,x-2,-34,x-1,-17,wood[3]);
  rect(c,x-9,2,18,7,masonry[1]);rect(c,x-9,2,18,2,masonry[3]);
  rect(c,x-4,-20,8,9,'#62536c');rect(c,x-3,-19,6,6,'#c393bc');rect(c,x-2,-18,3,4,'#f6dce1');
  rect(c,x-5,-21,10,2,'#bd986e');rect(c,x-4,-11,8,2,'#9b7766');
 }
 poly(c,[[-35,-39],[-34,-51],[-19,-63],[-4,-68],[10,-67],[27,-57],[34,-45],[33,-38],[25,-39],
  [18,-48],[4,-53],[-8,-52],[-20,-46],[-25,-38]],wood[0]);
 poly(c,[[-33,-46],[-24,-56],[-9,-64],[8,-64],[25,-55],[31,-44],[26,-43],[19,-51],
  [6,-57],[-7,-56],[-20,-51],[-26,-45]],wood[3]);
 line(c,-31,-47,-22,-56,wood[4],2);line(c,-21,-57,-10,-62,wood[4]);
 egg(c,-12,-54,'#d69bac');egg(c,0,-57,'#d9ca8a');egg(c,12,-54,'#aba3c3');
 returnPlaque(c);
 rect(c,-16,6,32,3,'#d9bed1');rect(c,-18,9,36,2,masonry[2]);
 rect(c,-7,6,14,1,'#f1dbd9');
}

function marker(c,kind){
 const market=kind==='flower-market-stall';
 contact(c,market?34:40,9);
 if(!market){
  for(const x of [-31,-7,17,39]){rect(c,x-3,-20,6,24,wood[0]);rect(c,x-2,-19,3,22,wood[3]);rect(c,x-2,-19,4,2,'#80956a');}
  line(c,-33,-12,41,-9,wood[1],5);line(c,-33,-15,41,-12,wood[4],2);
  line(c,-33,-4,41,-2,wood[2],4);return;
 }
 for(const x of [-27,26]){rect(c,x-2,-45,5,49,wood[0]);rect(c,x-1,-45,2,45,wood[4]);}
 for(const y of [-13,-6]){rect(c,-31,y,62,6,wood[1]);rect(c,-30,y,61,2,wood[4]);}
 poly(c,[[-36,-41],[-25,-57],[27,-57],[36,-40],[33,-37],[-36,-37]],'#594856');
 poly(c,[[-34,-41],[-23,-55],[25,-55],[34,-41]],'#ba889a');
 for(const x of [-29,-16,-3,10,23])poly(c,[[x+2,-53],[x+8,-53],[x+6,-40],[x-1,-40]],'#ead7bd');
 for(let i=0;i<10;i++)egg(c,-25+i*5,-15+2*(i%2),['#d79dae','#c2b3ce','#e4cb87'][i%3]);
}

function springWell(c,time){
 contact(c,28,10);
 poly(c,[[-24,-8],[-18,-17],[15,-19],[25,-10],[26,3],[11,9],[-16,9],[-25,2]],masonry[0]);
 poly(c,[[-22,-7],[-16,-15],[15,-16],[22,-9],[23,2],[9,6],[-13,6],[-22,1]],masonry[2]);
 poly(c,[[-20,-9],[-15,-14],[13,-15],[21,-9],[17,-4],[-15,-3]],'#507f7c');
 rect(c,-4,-33,8,25,limestone[2]);rect(c,-2,-33,3,24,limestone[4]);rect(c,-7,-34,14,5,limestone[3]);
 for(let i=0;i<9;i++){
  const age=(time*.92+i*.13)%1,side=i%2?1:-1;
  rect(c,side*(6+14*age),-30+age*age*20,2,1+(i%4===0),'#a9cbc1');
 }
 rect(c,-10,-4,17,1,'#a7c6b3');
}

function rosette(c,time){
 contact(c,22,10);
 poly(c,[[-19,4],[-16,-38],[-10,-57],[1,-62],[15,-53],[22,-38],[20,4]],wood[0]);
 poly(c,[[-15,2],[-12,-36],[-7,-50],[2,-53],[14,-47],[17,-34],[16,2]],masonry[2]);
 for(let y=-37;y<0;y+=6){rect(c,-12,y,27,1,masonry[1]);rect(c,2+(y+36)%4,y+1,1,5,masonry[0]);}
 arch(c,0,1,11,17,wood[1]);rect(c,-8,-29,16,3,wood[3]);
 const pivot=-53;
 for(let i=0;i<5;i++){
  const theta=time*.7+i*Math.PI*2/5,s=Math.sin(theta),co=Math.cos(theta);
  const point=([x,y])=>[x*co-y*s,pivot+x*s+y*co];
  const petal=[[4,0],[10,-3],[15,-7],[23,-8],[27,-4],[24,2],[16,5],[8,4]];
  poly(c,petal.map(point),wood[0]);
  poly(c,[[7,0],[13,-3],[21,-6],[25,-4],[22,1],[15,3],[8,2]].map(point),i%2?'#d4a3a6':'#d3bc86');
 }
 rect(c,-3,pivot-3,6,6,wood[1]);rect(c,-2,pivot-2,3,2,'#e4bf86');
}

function interactive(c,id,state,time){
 contact(c,id==='easter-butterfly-bell'?19:21,6);
 const wave=state.active?Math.sin(state.elapsed*13)*(1-state.progress*.65):0;
 if(id==='easter-orchard-basket'){
  poly(c,[[-17,-15],[16,-15],[14,0],[8,5],[-11,4]],wood[0]);
  poly(c,[[-15,-14],[14,-14],[12,-1],[7,3],[-9,2]],wood[3]);
  for(const y of [-11,-8,-5,-2]){rect(c,-13,y,26,1,wood[2]);for(const x of [-10,-5,1,6,11])rect(c,x,y,2,2,wood[4]);}
  for(const [x,y] of [[-9,-17],[-2,-20],[5,-18],[11,-18]])egg(c,x+wave*1.3,y-Math.abs(wave*3),'#c1ad68');
  if(state.active)egg(c,wave*7,-20-Math.sin(state.progress*Math.PI)*10,'#dab6c3');
  return;
 }
 if(id==='easter-chocolate-churn'){
  poly(c,[[-15,-26],[14,-26],[17,-10],[13,3],[-12,3],[-17,-10]],wood[0]);
  poly(c,[[-12,-24],[12,-24],[14,-10],[11,1],[-10,1],[-14,-11]],'#997052');
  for(const x of [-10,-4,2,8])line(c,x,-23,x*.88,0,'#694536');
  for(const y of [-18,-5]){rect(c,-14,y,29,4,'#695557');rect(c,-14,y,29,1,'#a78777');}
  rect(c,-18,-28,36,5,wood[1]);rect(c,-16,-28,31,2,wood[4]);
  const a=state.active?state.elapsed*7:0,tx=13+Math.cos(a)*8,ty=-34+Math.sin(a)*5;
  line(c,0,-24,0,-34,'#c49871',4);line(c,0,-34,tx,ty,'#ac795b',3);rect(c,tx-2,ty-1,6,3,'#654942');
  if(state.active)for(let i=0;i<4;i++)rect(c,-4+Math.sin(time*3+i)*7,-31-(time*12+i*6)%17,2,2,'#e4c5a97a');
  return;
 }
 rect(c,-15,-37,5,41,wood[0]);rect(c,-14,-36,2,37,wood[4]);
 rect(c,-15,-38,26,5,wood[1]);rect(c,-12,-39,22,2,wood[4]);
 const sway=wave*5;
 line(c,3,-35,3+sway,-22,'#9b8d70',2);
 poly(c,[[0+sway,-29],[7+sway,-29],[8+sway,-22],[12+sway,-17],[-4+sway,-17],[-1+sway,-23]],'#5c5355');
 poly(c,[[1+sway,-28],[6+sway,-28],[7+sway,-22],[10+sway,-18],[-2+sway,-18],[0+sway,-22]],'#d6ae75');
 rect(c,3+sway,-17,2,3,'#a87761');rect(c,-17,2,15,3,masonry[3]);
 if(state.active)for(const side of [-1,1])line(c,4+sway+side*(10+state.progress*7),-26,5+sway+side*(13+state.progress*7),-23,'#e7c98a91');
}

export const EASTER_ANIMATED_MAIN=Object.freeze(['painted-wood-arch','well-spring','rosette-windmill','easter-orchard-basket','easter-chocolate-churn','easter-butterfly-bell']);

export function drawEasterMajor(c,p,g,time){
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(p.scale,p.scale);
 if(plants.has(p.kind))orchardTree(c,p.kind,p.variant);
 else if(p.kind==='orchard-cottage'||p.kind==='cocoa-workshop'||p.kind==='butterfly-glasshouse')drawEasterBuildingExterior(c,p.kind);
 else if(p.kind==='spring-creek-bridge')bridge(c,p);
 else if(p.kind==='painted-wood-arch')grandArch(c,time);
 else if(p.kind==='well-spring')springWell(c,time);
 else if(p.kind==='rosette-windmill')rosette(c,time);
 else if(p.kind==='moss-fence'||p.kind==='flower-market-stall')marker(c,p.kind);
 else interactive(c,p.kind,easterPropState(g,p.kind),time);
 c.restore();
}
