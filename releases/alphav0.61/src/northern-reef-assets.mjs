import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const stone={ink:'#193540',deep:'#264555',base:'#3a5b68',mid:'#527580',light:'#719390',edge:'#96aa96',moss:'#668a70',shade:'#172f3d70'};
const kelp={ink:'#1c4250',shade:'#265960',base:'#3d766d',light:'#5c8a72',edge:'#81a481'};
const amberKelp={ink:'#284a44',shade:'#4b6550',base:'#728354',light:'#9b9d66',edge:'#b6b478'};
const fan={ink:'#473b55',shade:'#694b62',base:'#80566b',light:'#b07985',edge:'#d19894'};
const coral={ink:'#533e51',shade:'#79515d',base:'#ab696d',light:'#ca8982',edge:'#e3ac88',gold:'#efbf8c'};
const ember={ink:'#5f494a',shade:'#875a52',base:'#a76f53',light:'#ce905d',edge:'#dfa66a',gold:'#eeb77c'};

const assetDimensions=Object.freeze({
 shelf:{left:-86,top:-63,right:83,bottom:24,variants:3,frames:1},
 boulder:{left:-43,top:-48,right:49,bottom:16,variants:3,frames:1},
 kelp:{left:-69,top:-126,right:71,bottom:14,variants:3,frames:12},
 seagrass:{left:-32,top:-48,right:37,bottom:12,variants:3,frames:10},
 fan:{left:-29,top:-36,right:36,bottom:10,variants:3,frames:10},
 anemone:{left:-31,top:-29,right:36,bottom:11,variants:3,frames:10},
});

export const NORTHERN_REEF_ASSETS=Object.freeze(Object.fromEntries(Object.entries(assetDimensions).map(([id,bounds])=>[id,Object.freeze(bounds)])));
const positiveScale=asset=>Number.isFinite(asset.scale)&&asset.scale>0?asset.scale:1;
const shade=(c,shape,color)=>pixelPolygon(c,shape.map(([x,y])=>({x,y})),color);
const streak=(c,[ax,ay],[bx,by],color,width=1)=>pixelLine(c,{x:ax,y:ay},{x:bx,y:by},color,width);
function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}

export function northernReefBounds(asset){
 const frame=assetDimensions[asset?.kind];
 if(!frame||!Number.isFinite(asset.x)||!Number.isFinite(asset.y))return null;
 const x=Math.round(asset.x),y=Math.round(asset.y),scale=positiveScale(asset);
 return {left:Math.floor(x+frame.left*scale),top:Math.floor(y+frame.top*scale),right:Math.ceil(x+frame.right*scale),bottom:Math.ceil(y+frame.bottom*scale)};
}

const boulders=[
 {
  outer:[[-32,2],[-37,-7],[-32,-21],[-20,-25],[-16,-34],[-1,-42],[15,-39],[22,-30],[33,-26],[39,-12],[35,0],[23,8],[4,11],[-15,8]],
  top:[[-31,-18],[-20,-23],[-14,-33],[-1,-39],[13,-37],[20,-31],[25,-23],[13,-26],[-1,-20],[-10,-18],[-24,-15]],
  front:[[-34,-7],[-31,-18],[-24,-15],[-10,-18],[-1,-20],[13,-26],[19,-20],[16,-9],[19,-4],[12,6],[-9,7],[-24,4]],
  side:[[13,-26],[24,-24],[32,-24],[36,-12],[32,-1],[21,6],[12,6],[17,-4],[16,-9],[19,-20]],
  lip:[[-31,-18],[-20,-23],[-14,-33],[-2,-39],[9,-37],[3,-34],[-9,-29],[-15,-21],[-22,-20],[-27,-16]],
  seams:[[[-23,-13],[-15,-12],[-10,-8],[-1,-8]],[[-3,-20],[2,-25],[10,-27]],[[24,-8],[30,-11],[35,-11]]],
  flecks:[[-25,-21,7],[-14,-27,5],[-7,-35,6],[8,-33,5],[-27,-4,5],[-11,-3,6],[9,2,5],[24,-18,4]],
 },
 {
  outer:[[-39,0],[-39,-13],[-29,-21],[-17,-26],[-14,-35],[-2,-41],[13,-38],[27,-29],[30,-19],[39,-11],[38,2],[22,10],[-9,11],[-26,7]],
  top:[[-35,-13],[-26,-20],[-15,-23],[-11,-34],[-1,-38],[12,-36],[24,-28],[26,-21],[13,-23],[3,-18],[-14,-18],[-20,-12]],
  front:[[-36,-12],[-19,-11],[-13,-17],[3,-18],[9,-10],[4,-2],[7,6],[-10,8],[-27,5],[-36,0]],
  side:[[3,-18],[13,-23],[26,-21],[28,-15],[37,-10],[35,1],[21,8],[7,6],[4,-2],[9,-10]],
  lip:[[-34,-13],[-26,-20],[-15,-23],[-11,-33],[-2,-37],[5,-35],[-2,-31],[-5,-25],[-13,-19],[-21,-17],[-24,-14]],
  seams:[[[-16,-21],[-10,-17],[2,-18],[10,-22]],[[13,-7],[18,-6],[26,-8]],[[24,-22],[26,-16],[30,-13]]],
  flecks:[[-29,-16,8],[-20,-16,4],[-7,-29,6],[6,-34,6],[16,-30,5],[-26,-2,4],[17,2,7],[27,-14,4]],
 },
 {
  outer:[[-31,5],[-36,-2],[-34,-17],[-27,-25],[-21,-27],[-15,-36],[0,-45],[16,-43],[24,-35],[25,-26],[35,-19],[38,-10],[36,3],[19,9],[-10,11]],
  top:[[-32,-16],[-25,-23],[-19,-25],[-12,-34],[0,-42],[14,-40],[21,-34],[22,-26],[8,-25],[-3,-19],[-18,-18],[-24,-12]],
  front:[[-32,-16],[-24,-13],[-18,-18],[-3,-19],[5,-13],[3,-7],[7,4],[-5,8],[-26,5],[-33,-2]],
  side:[[-3,-19],[8,-25],[21,-26],[24,-24],[32,-18],[35,-9],[33,1],[19,6],[7,4],[3,-7],[5,-13]],
  lip:[[-29,-18],[-20,-25],[-13,-34],[0,-41],[13,-40],[7,-35],[1,-34],[-9,-28],[-12,-22],[-22,-21]],
  seams:[[[-13,-25],[-7,-24],[1,-27],[9,-27]],[[-29,-9],[-19,-9],[-14,-7]],[[9,-12],[18,-13],[24,-11],[30,-11]]],
  flecks:[[-29,-19,4],[-16,-21,6],[-12,-31,6],[-5,-36,7],[5,-36,5],[-22,-3,7],[16,-7,5],[24,0,4]],
 },
];

function seabedShadow(c,left,right,top,bottom){
 shade(c,[[left+8,top+1],[left+24,top-3],[right-13,top-1],[right,top+4],[right-4,bottom-4],[right-27,bottom],[left+7,bottom-2],[left,bottom-6]],stone.shade);
}

function drawBoulder(c,variant){
 const boulder=boulders[variant];
 seabedShadow(c,-39,45,-5,15);
 shade(c,boulder.outer,stone.ink);
 shade(c,boulder.front,stone.base);
 shade(c,boulder.side,stone.deep);
 shade(c,boulder.top,stone.mid);
 shade(c,boulder.lip,stone.light);
 for(const seam of boulder.seams)for(let i=1;i<seam.length;i++)streak(c,seam[i-1],seam[i],stone.deep);
 for(const [i,[x,y,w]] of boulder.flecks.entries()){
  pixel(c,x,y,w,1,i<3?stone.edge:i%2?stone.moss:stone.light);
  if(i%3===1)pixel(c,x+1,y+1,Math.max(2,w-3),1,stone.mid);
 }
}

const shelves=[
 {rim:[[-68,-15],[-75,-22],[-67,-36],[-49,-42],[-34,-51],[-12,-55],[5,-49],[19,-49],[37,-40],[42,-32],[57,-28],[65,-17],[61,-9],[42,-6],[25,0],[11,-4],[-13,2],[-26,-4],[-41,0],[-53,-5]],
  top:[[-70,-25],[-64,-34],[-48,-39],[-33,-48],[-12,-52],[3,-46],[18,-47],[35,-38],[39,-31],[53,-27],[61,-18],[49,-15],[31,-14],[17,-10],[5,-16],[-13,-12],[-27,-17],[-47,-14],[-57,-19]],
  side:[[-68,-25],[-57,-19],[-47,-14],[-27,-17],[-13,-12],[5,-16],[17,-10],[31,-14],[49,-15],[61,-18],[57,-10],[41,-8],[23,-2],[11,-6],[-11,0],[-27,-7],[-43,-2],[-55,-8],[-67,-13]],
  face:[[-67,-15],[-55,-8],[-43,-2],[-27,-7],[-11,0],[11,-6],[23,-2],[41,-8],[57,-10],[51,1],[31,7],[13,10],[3,7],[-18,12],[-29,6],[-45,8],[-57,2],[-64,1]],
  ledges:[[[-60,-20],[-49,-18],[-37,-20],[-28,-23]],[[8,-42],[21,-41],[28,-36],[36,-36]],[[-12,-40],[-6,-37],[-16,-31],[-24,-31]],[[17,2],[32,0],[44,-3]]],
  chips:[[-54,-35,9],[-45,-39,6],[-32,-44,12],[-15,-49,8],[3,-44,6],[26,-37,7],[-55,-9,6],[-27,-10,8],[14,-7,6],[30,-9,7]],
 },
 {rim:[[-77,-4],[-73,-18],[-62,-29],[-38,-31],[-30,-38],[-12,-43],[12,-40],[26,-42],[44,-34],[50,-27],[64,-25],[72,-15],[74,-6],[57,1],[42,-1],[29,4],[7,1],[-11,4],[-32,0],[-40,6],[-57,4]],
  top:[[-71,-16],[-60,-27],[-39,-28],[-28,-36],[-12,-40],[10,-38],[24,-40],[41,-32],[48,-25],[64,-23],[69,-16],[54,-11],[42,-12],[29,-9],[12,-15],[-7,-11],[-22,-16],[-38,-10],[-56,-9]],
  side:[[-69,-16],[-56,-10],[-38,-11],[-22,-17],[-7,-12],[12,-16],[29,-10],[42,-13],[54,-12],[69,-17],[71,-7],[56,-1],[42,-3],[29,2],[7,-1],[-11,2],[-32,-2],[-41,2],[-57,1],[-70,-5]],
  face:[[-73,-6],[-57,1],[-41,2],[-32,-2],[-11,2],[7,-1],[29,2],[42,-3],[56,-1],[72,-7],[68,3],[52,11],[42,9],[32,13],[8,10],[-12,14],[-31,9],[-40,12],[-61,7]],
  ledges:[[[-65,-15],[-57,-14],[-43,-16],[-37,-20]],[[24,-36],[33,-35],[40,-30],[47,-29]],[[-8,-31],[4,-28],[10,-23],[20,-22]],[[28,8],[38,6],[47,6]]],
  chips:[[-59,-24,7],[-44,-26,10],[-33,-29,4],[-23,-35,9],[-8,-37,6],[13,-35,9],[29,-34,7],[50,-23,8],[-43,-8,9],[18,-6,7]],
 },
 {rim:[[-65,-5],[-71,-17],[-60,-25],[-41,-30],[-33,-41],[-21,-47],[-10,-43],[3,-50],[20,-47],[30,-37],[44,-34],[50,-25],[64,-21],[71,-10],[66,-2],[53,3],[37,0],[19,6],[6,1],[-14,5],[-38,4],[-48,0]],
  top:[[-65,-17],[-58,-23],[-40,-27],[-31,-39],[-21,-44],[-9,-41],[3,-47],[18,-45],[27,-35],[42,-32],[48,-25],[61,-20],[66,-11],[52,-9],[36,-11],[21,-6],[6,-14],[-11,-10],[-24,-16],[-39,-12],[-53,-14]],
  side:[[-65,-17],[-53,-14],[-39,-12],[-24,-16],[-11,-10],[6,-14],[21,-6],[36,-11],[52,-9],[66,-11],[63,-3],[52,1],[37,-1],[19,4],[6,-1],[-15,3],[-37,2],[-50,-3],[-62,-4]],
  face:[[-63,-6],[-50,-3],[-37,2],[-15,3],[6,-1],[19,4],[37,-1],[52,1],[63,-3],[61,6],[48,10],[35,7],[18,12],[5,8],[-11,12],[-34,8],[-47,5],[-56,2]],
  ledges:[[[-46,-19],[-34,-21],[-27,-28],[-19,-31]],[[8,-31],[15,-32],[22,-29],[30,-28]],[[35,-19],[41,-16],[50,-16]],[[21,7],[32,5],[43,5]]],
  chips:[[-62,-17,6],[-51,-23,7],[-36,-30,5],[-29,-37,9],[-16,-40,7],[2,-43,7],[17,-39,5],[35,-31,6],[-26,-6,7],[28,-6,6]],
 },
];

function drawShelf(c,variant){
 const shelf=shelves[variant];
 seabedShadow(c,-80,79,-7,21);
 shade(c,shelf.rim,stone.ink);
 shade(c,shelf.face,stone.deep);
 shade(c,shelf.side,stone.base);
 shade(c,shelf.top,stone.mid);
 for(const [index,[x,y,width]] of shelf.chips.entries()){
  pixel(c,x,y,width,1,index<6?stone.edge:index%2?stone.moss:stone.light);
  pixel(c,x+1,y+1,Math.max(2,width-2),1,index%2?stone.light:stone.mid);
  if(index<4)pixel(c,x+1,y-1,Math.max(2,width-4),1,stone.light);
 }
 for(const [index,ledge] of shelf.ledges.entries())for(let i=1;i<ledge.length;i++){
  streak(c,ledge[i-1],ledge[i],stone.deep,index?1:2);
 }
 const fracture=shelf.side[7];
 streak(c,[fracture[0]-2,fracture[1]-1],[fracture[0]+5,fracture[1]+4],stone.ink,2);
 streak(c,[fracture[0]+5,fracture[1]+4],[fracture[0]+4,fracture[1]+8],stone.ink,2);
}

const kelpProfiles=[
 [[-18,2,74,-8],[9,3,95,7],[-4,0,103,1],[21,6,61,9]],
 [[-20,6,60,-7],[-7,0,98,-6],[6,2,91,5],[18,7,76,8]],
 [[-17,3,89,-5],[-5,0,100,4],[5,3,75,4],[16,7,60,7]],
];

function bow(seed,phase,amount){return Math.sin(phase+seed)*amount+.38*Math.sin(phase*2+seed*.6)*amount;}

function drawFrond(c,x,y,length,width,lean,phase,material){
 const out=lean+bow(.7,phase,3),flow=bow(1.05,phase,2);
 const blade=[[x,y],[x+out*.37-width*.6,y-length*.29],[x+out*.8-width*.42+flow,y-length*.69],[x+out,y-length],
  [x+out+width*.2,y-length*.71],[x+out*.65+width*.72,y-length*.34],[x+out*.23+width*.28,y-length*.08]];
 shade(c,blade,material.base);
 shade(c,[[x,y-1],[x+out*.37-width*.6,y-length*.29],[x+out*.8-width*.42+flow,y-length*.69],[x+out,y-length],
  [x+out*.76-width*.05,y-length*.61],[x+out*.35-width*.09,y-length*.25]],material.light);
 if(width>5)streak(c,[x+out*.44-width*.2,y-length*.32],[x+out*.73-width*.11,y-length*.62],material.edge);
}

function drawKelpRibbon(c,x,y,length,width,side,phase,material){
 const wave=bow(.43,phase,3),reach=length+wave*.7,arch=11+width*.48+wave*.65;
 const points=(vertices)=>vertices.map(([dx,dy])=>[x+side*dx,y+dy]);
 shade(c,points([[0,1],[reach*.18,-7],[reach*.36,-arch*.87],[reach*.57,-arch],[reach*.74,-arch*.84],
  [reach*.9,-arch*.55],[reach,-arch*.36],[reach*.78,-arch*.49+width*.44],[reach*.59,-arch*.76+width*.44],
  [reach*.4,-arch*.73+width*.49],[reach*.23,-arch*.29+width*.35]]),material.base);
 shade(c,points([[0,1],[reach*.18,-7],[reach*.36,-arch*.87],[reach*.57,-arch],[reach*.74,-arch*.84],
  [reach*.61,-arch+2],[reach*.44,-arch*.78+1],[reach*.27,-arch*.56+2]]),material.light);
 const [a,b,cusp]=points([[reach*.2,-arch*.42],[reach*.43,-arch*.76],[reach*.7,-arch*.69]]);
 streak(c,a,b,material.edge);streak(c,b,cusp,material.light);
}

function drawKelp(c,variant,phase){
 const stems=kelpProfiles[variant];
 seabedShadow(c,-29,39,-3,13);
 for(const [i,[rootX,rootY,height,lean]] of stems.entries()){
  const sway=bow(i*.83,phase,7),stem=progress=>[rootX+lean*progress+sway*progress*progress,rootY-height*progress];
  const joints=[0,.22,.45,.67,.86,1].map(stem);
  for(let j=1;j<joints.length;j++)streak(c,joints[j-1],joints[j],kelp.ink,j>3?2:4);
  for(let j=1;j<joints.length;j++)streak(c,[joints[j-1][0]-1,joints[j-1][1]],[joints[j][0]-1,joints[j][1]],j===5?kelp.edge:kelp.light,j>3?1:2);
  const material=(i+variant)%3===0?{...amberKelp,base:amberKelp.shade,light:amberKelp.base}:{...amberKelp};
  for(const [j,t] of [.21,.35,.48,.62,.75,.87].entries()){
   const [x,y]=stem(t),side=(i+j)%3===0?-1:1;
   const length=height*(.35-t*.11)+4+(i+j)%3;
   drawKelpRibbon(c,x,y,length,7+(i+j)%5,side,phase+i+j*.66,material);
  }
  const [topX,topY]=stem(.93);
  drawKelpRibbon(c,topX,topY,17,8,i%2?1:-1,phase+i*.71,material);
 }
 for(const [x,y] of [[-23,6],[-15,7],[-8,5],[4,9],[12,7],[17,10]])pixel(c,x,y,3,2,stone.deep);
}

const grassProfiles=[
 [[-23,3,22,-4],[-13,1,39,-8],[-7,1,33,2],[2,1,35,2],[16,5,44,7],[21,6,25,8]],
 [[-22,4,28,-1],[-14,0,25,-7],[-6,1,42,-6],[4,3,29,3],[13,2,43,3],[22,5,28,8]],
 [[-20,3,29,-6],[-10,2,42,-6],[-3,1,37,1],[5,1,28,4],[14,5,41,7],[23,7,24,8]],
];

function drawSeagrass(c,variant,phase){
 seabedShadow(c,-29,33,-1,11);
 for(const [i,[x,y,h,lean]] of grassProfiles[variant].entries()){
  drawFrond(c,x,y,h,5+i%3,lean,phase+i*.66,i%2?kelp:{...kelp,base:kelp.shade,light:kelp.base});
  if(i%2===0)drawFrond(c,x+4,y+3,h*.69,5,lean+3,phase+i*.83,{...kelp,base:'#497965',light:'#789c74'});
 }
}

function drawSeaFan(c,variant,phase){
 const size=variant===0?1:variant===1?.85:1.1,lean=variant===2?-3:3;
 const waver=bow(.3,phase,1.5),moving=x=>x+lean+waver;
 const branch=[[-18,-20],[-13,-28],[-5,-32],[2,-30],[8,-33],[16,-28],[22,-25],[24,-16],[19,-12],[11,-9],[4,-6],[0,0],[-4,-7],[-15,-11],[-20,-15]];
 seabedShadow(c,-26,34,-2,9);
 shade(c,branch.map(([x,y])=>[moving(x)*size,y*size]),fan.ink);
 shade(c,[[-18,-17],[-14,-24],[-9,-28],[-4,-30],[2,-28],[8,-31],[12,-28],[19,-25],[21,-17],[17,-12],[9,-11],[3,-7],[-1,-1],[-4,-8],[-14,-13]].map(([x,y])=>[moving(x)*size,y*size]),fan.base);
 for(const [i,[x,y]] of branch.slice(0,8).entries()){
  const tip=[moving(x*.96)*size,(y+1)*size],joint=[moving(x*.61)*size,(y*.57)*size];
  streak(c,[0,0],joint,fan.shade,2);streak(c,joint,tip,fan.light,1);
  if(i%2===0)pixel(c,tip[0],tip[1],2,1,fan.edge);
 }
 for(const [i,[x,y]] of [[-12,-20],[-7,-23],[-2,-21],[4,-17],[12,-23],[15,-16],[2,-10]].entries()){
  const xx=moving(x)*size,yy=y*size;
  pixel(c,xx,yy,1+(i%3===0),1,i%2?fan.shade:fan.edge);
 }
 streak(c,[0,0],[moving(.7),-7],fan.ink,2);
}

const anemoneClusters=[
 [[-20,2,6,12],[-6,-1,8,21],[6,-1,6,17],[18,3,9,15]],
 [[-22,3,6,11],[-13,1,7,15],[-1,-1,8,19],[14,0,7,22],[22,7,5,11]],
 [[-19,4,7,16],[-3,0,9,21],[9,3,7,14],[22,6,6,11]],
];

function drawAnemone(c,variant,phase){
 seabedShadow(c,-27,34,-3,10);
 for(const [i,[x,y,w,h]] of anemoneClusters[variant].entries()){
  const head=y-h*.63;
  const material=(i+variant)%3===1?ember:coral;
  shade(c,[[x-w,y+3],[x-w+1,y-4],[x-w*.55,head],[x+w*.52,head-1],[x+w-1,y-4],[x+w,y+3],[x+w*.5,y+5],[x-w*.51,y+4]],material.ink);
  shade(c,[[x-w+2,y],[x-w+3,y-4],[x-w*.42,head],[x+w*.4,head],[x+w-2,y-2],[x+w*.5,y+2],[x-w*.4,y+2]],i%2?material.base:material.shade);
  for(let j=-2;j<=2;j++){
   const sway=bow(j*.41+i,phase,1.25),tip=[x+j*(w*.38)+sway,head-h*.27-Math.sin(j*1.1+i)*2];
   const knee=[x+j*w*.26,head-h*.14],root=[x+j*w*.21,head+2];
   streak(c,root,knee,material.shade,2);streak(c,knee,tip,material.light,2);
   if(j%2===0)pixel(c,tip[0],tip[1],2,2,i%3?material.edge:material.gold);
  }
  pixel(c,x-w*.34,y-4,2,2,material.edge);
 }
}

const painters={shelf:drawShelf,boulder:drawBoulder,kelp:drawKelp,seagrass:drawSeagrass,fan:drawSeaFan,anemone:drawAnemone};
const spriteCache=new Map();
const modulo=(n,size)=>((n%size)+size)%size;

export function northernReefShelfTop(placement){
 const variant=modulo(Number.isFinite(placement.variant)?Math.floor(placement.variant):0,shelves.length);
 const scale=positiveScale(placement),x=Math.round(placement.x),y=Math.round(placement.y);
 return shelves[variant].top.map(([u,v])=>[x+u*scale,y+v*scale]);
}

function spriteFor(kind,asset,variant,frame){
 const key=`${kind}:${variant}:${frame}`;
 if(spriteCache.has(key))return spriteCache.get(key);
 const w=asset.right-asset.left+1,h=asset.bottom-asset.top+1;
 const canvas=typeof OffscreenCanvas==='undefined'?globalThis.document?.createElement('canvas'):new OffscreenCanvas(w,h);
 if(!canvas)return null;
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');
 if(!c)return null;
 c.translate(-asset.left,-asset.top);
 painters[kind](c,variant,frame*Math.PI*2/asset.frames);
 spriteCache.set(key,canvas);
 return canvas;
}

export function drawNorthernReefAsset(c,placement,time=0){
 const asset=assetDimensions[placement?.kind];
 if(!asset||!Number.isFinite(placement.x)||!Number.isFinite(placement.y))return false;
 const variant=modulo(Number.isFinite(placement.variant)?Math.floor(placement.variant):0,asset.variants);
 const seed=Number.isFinite(placement.seed)?placement.seed:0;
 const frame=asset.frames===1?0:modulo(Math.floor((Number.isFinite(time)?time:0)*3+seed*.61),asset.frames);
 c.save();c.translate(Math.round(placement.x),Math.round(placement.y));
 const scale=positiveScale(placement);c.scale(scale,scale);c.imageSmoothingEnabled=false;
 const sprite=typeof c.drawImage==='function'&&spriteFor(placement.kind,asset,variant,frame);
 if(sprite)c.drawImage(sprite,asset.left,asset.top);
 else painters[placement.kind](c,variant,frame*Math.PI*2/asset.frames);
 c.restore();
 return true;
}
