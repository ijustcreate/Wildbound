import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {runeboundCatCoat} from './runebound-cat-art.mjs';
import {paintForestAsset} from './forest-props.mjs';

export const FOSSIL_HOLLOW=Object.freeze({id:'fossil-hollow',name:'Fossil Hollow',x:14520,y:-6730});
export const CAMP={x:FOSSIL_HOLLOW.x-225,y:FOSSIL_HOLLOW.y+170,seed:37};
export const NOSE={x:FOSSIL_HOLLOW.x+252,y:FOSSIL_HOLLOW.y+111};
export const insideRibs=({x,y})=>{
 const u=(x-FOSSIL_HOLLOW.x)/3, v=(y-FOSSIL_HOLLOW.y)/3;
 return u>=-41&&u<=19&&Math.abs(v-(u*.37-6))<20;
};
export const hollowClearing=(x,y)=>((x-FOSSIL_HOLLOW.x)/415)**2+((y-FOSSIL_HOLLOW.y)/285)**2<1;
export const FOSSIL_ART_SCALE=3;
const artScale=FOSSIL_ART_SCALE;
const ribs=Array.from({length:9},(_,i)=>({
 x:-43+i*7.5,y:-24+i*3.05,h:16+10*Math.sin((i+1)*Math.PI/11),front:i!==4,
}));
// Shared painted bone centre-lines. The native squirrel paths use these same
// polylines, including the deliberately missing front rib at the ritual gap.
export const FOSSIL_SPINE=Object.freeze([[-105,-46],[-98,-53],[-85,-52],[-74,-42],[-67,-29],[-54,-25],[-42,-25],[-26,-20],[-8,-13],[9,-6],[22,2],[33,10],[45,17]].map(Object.freeze));
export const FOSSIL_RIB_PATHS=Object.freeze(ribs.map(({x,y,h,front},index)=>Object.freeze({
 index,back:Object.freeze([[x,y],[x+1,y-7],[x+7,y-h*.67],[x+13,y-h],[x+17,y-h+1],[x+19,y-h+5]].map(Object.freeze)),
 front:front?Object.freeze([[x-1,y+1],[x-5,y+4],[x-9,y+7],[x-13,y+h*.7],[x-11,y+h],[x-7,y+h+3],[x-4,y+h+3]].map(Object.freeze)):null,
})));
export const FOSSIL_DAISIES=Object.freeze([[-95,-10],[-62,2],[-35,22],[1,35],[34,45],[88,45]].map(Object.freeze));
// Capsule ends and radius use native sprite pixels. Clearance heights use world units.
const livingContacts=[
 [-76,-31,-61,-22,4,24],[-58,-14,-36,-5,12,76],[-36,-5,7,11,12,84],
 [-44,5,-20,9,3,24],[6,12,27,16,10,78],[14,23,33,38,5,32],[32,39,42,41,3,20],
 [30,23,51,34,4,30],[45,21,62,30,6,62],[62,32,82,37,4,38],
];
const boneContacts=[
 [-103,-47,-96,-52,1.5,10],[-96,-52,-83,-50,1.5,10],[-83,-50,-67,-29,1.5,12],
 [-67,-29,-51,-26,3,18],[-68,-20,-60,-18,2,20],[-61,-18,-71,-6,2,16],
 [-71,-6,-83,-8,2,13],[-83,-8,-89,-2,2,13],[32,13,24,28,2,20],
 [24,28,37,34,2,14],[37,34,48,33,2,12],
 [42,23,57,30,3,44],[57,31,74,38,3,36],[74,38,86,39,2,23],
];
for(const {x,y,h,front} of ribs){
 boneContacts.push([x+15,y-h+1,x+18,y-h+4,1.5,20]);
 if(front)boneContacts.push([x-9,y+h+2,x-4,y+h+3,1.5,20]);
}
function contactClearance(x,y,height,contacts){
 let closest=Infinity;
 for(const [ax,ay,bx,by,r,top] of contacts){
  if(height>=top)continue;
  const dx=bx-ax,dy=by-ay;
  const along=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  closest=Math.min(closest,Math.hypot(x-ax-along*dx,y-ay-along*dy)-r);
 }
 return closest;
}
export function fossilHollowBlocked(x,y,radius,height,twilight,from){
 if(Math.abs(x-FOSSIL_HOLLOW.x)>350+radius||Math.abs(y-FOSSIL_HOLLOW.y)>175+radius)return false;
 const contacts=twilight?livingContacts:boneContacts;
 const clearance=(wx,wy)=>contactClearance((wx-FOSSIL_HOLLOW.x)/artScale,(wy-FOSSIL_HOLLOW.y)/artScale,height,contacts);
 const next=clearance(x,y);
 if(next>=radius/artScale)return false;
 // Allow an actor placed inside by a realm change or older checkpoint to walk back out.
 return !from||next<clearance(from.x,from.y)-1e-6;
}
const P=(c,col,pts)=>pixelPolygon(c,pts.map(([x,y])=>({x,y})),col);
function L(c,col,width,pts){for(let i=1;i<pts.length;i++)pixelLine(c,{x:pts[i-1][0],y:pts[i-1][1]},{x:pts[i][0],y:pts[i][1]},col,width);}
const ink='#464554',cool='#9ba8ac',ivory=runeboundCatCoat.fur.body,light='#fff8de';
function bone(c,pts,w=4,lit=false){
 L(c,lit?'#367e86':'#736956',w+2,pts);L(c,lit?'#8ee8dc':'#beaf95',w,pts);
 L(c,lit?'#edfff1':'#f0d9ac',Math.max(1,w-2),pts.map(([x,y])=>[x,y-1]));
}
function antlers(c,lit){
 for(const path of [
 [[46,14],[41,5],[34,-2],[31,-11],[33,-23],[31,-28]],[[34,-2],[26,-8],[22,-16]],[[31,-11],[24,-18],[24,-24]],
 [[64,12],[66,3],[73,-7],[77,-18],[76,-28]],[[69,-1],[65,-10],[66,-17]],[[75,-12],[83,-17],[86,-25]],[[77,-20],[81,-27],[82,-34]]
 ])bone(c,path,3,lit);
}
// Fused anatomical networks: the outline is drawn once across all joined
// branches, then the bone mass and light planes. That removes dark seams at
// antler forks and at the attachment of ribs/vertebrae without filling gaps.
function fossilNetwork(c,paths,lit,far=false){
 const colors=lit?(far?['#315c61','#5eaaaa','#9ed5c8']:['#387c81','#9ee4d5','#edfff1']):far?['#686653','#b3aa91','#d8cdb1']:['#6e6755','#c9bca0','#f0e0bf'];
 for(let pass=0;pass<3;pass++)for(const path of paths){
  const pts=path.pts??path,w=path.w??3,tip=path.tip??w;
  for(let i=1;i<pts.length;i++){
   const u=i/(pts.length-1),width=Math.max(1,Math.round(w+(tip-w)*u));
   const a=pts[i-1],b=pts[i],lift=pass===2?-1:0;
   // One-pixel bevel on upper plane; narrower at weathered tips.
   pixelLine(c,{x:a[0],y:a[1]+lift},{x:b[0],y:b[1]+lift},colors[pass],pass===0?width+2:pass===1?width:Math.max(1,width-2));
  }
 }
}
const fossilAntlers=[
 // The rear crown and its tines share actual junctions, not crossed outlines.
 [{pts:[[46,14],[43,3],[41,-5],[43,-16],[42,-28],[37,-37]],w:4,tip:2},{pts:[[42,-11],[35,-16],[29,-25]],w:3,tip:1},{pts:[[42,-24],[49,-31],[48,-38]],w:3,tip:1}],
 [{pts:[[64,12],[66,3],[73,-7],[77,-18],[76,-28]],w:4,tip:2},{pts:[[69,-1],[65,-10],[66,-17]],w:3,tip:1},{pts:[[75,-12],[83,-17],[86,-25]],w:3,tip:1},{pts:[[77,-20],[81,-27],[82,-34]],w:3,tip:1}],
];
function fossil(c,lit,front){
 const spine=FOSSIL_SPINE;
 const ivory=lit?'#b9fae9':'#e5d6b7',shadow=lit?'#64a9aa':'#ae9f83',detail=lit?'#3e797f':'#8b8067';
 if(!front){
  // Far ribs first, behind the backbone and proximal limb joints.
  for(const rib of FOSSIL_RIB_PATHS)fossilNetwork(c,[{pts:rib.back,w:3,tip:2}],lit,true);
  fossilNetwork(c,[{pts:spine.slice(0,5),w:3,tip:3},{pts:spine.slice(4),w:5,tip:4}],lit);
  // Vertebral processes sit *on* the spine and partially hide rib roots.
  for(const [i,[x,y]] of spine.slice(4).entries()){
   P(c,detail,[[x-4,y-1],[x-2,y-5],[x,y-6],[x+3,y-1],[x+5,y+2],[x+1,y+4],[x-3,y+2]]);
   P(c,shadow,[[x-3,y-1],[x-1,y-4],[x+1,y-4],[x+3,y-1],[x+3,y+2],[x,y+3],[x-2,y+1]]);
   P(c,ivory,[[x-2,y-2],[x-1,y-5],[x+1,y-3],[x+2,y],[x,y+1]]);
   if(i%2===1){c.fillStyle=detail;c.fillRect(Math.round(x+2),Math.round(y+1),1,1);}
  }
  // Whole pelvis and folded limb are one anatomical piece, not stacked tubes.
  fossilNetwork(c,[{pts:[[-50,-27],[-60,-18],[-70,-20],[-63,-31],[-52,-32],[-47,-25]],w:5},{pts:[[-61,-18],[-71,-6],[-83,-8],[-89,-2]],w:4,tip:3}],lit);
  fossilNetwork(c,[{pts:[[22,2],[30,-5],[38,2],[39,10],[30,12]],w:4},{pts:[[32,13],[24,28],[37,34],[48,33]],w:4,tip:3}],lit);
 }
 if(front){
  for(const rib of FOSSIL_RIB_PATHS){
   if(!rib.front)continue;
   const {x,y,h}=ribs[rib.index];
   // Near rib joins the underside of the vertebra, curves outward and ends
   // at the same grounded contact. The intentionally open ritual gap remains.
   fossilNetwork(c,[{pts:rib.front,w:3,tip:2}],lit);
   if(!lit&&Math.round(x)%3===0){c.fillStyle='#8f956b';c.fillRect(Math.round(x-9),Math.round(y+h+1),2,1);}
  }
  return;
 }
 // Rear crown is quieter; the brighter near crown reads in front. Both roots
 // are occluded by the skull's top plate, so they never appear pasted on.
 fossilNetwork(c,fossilAntlers[0],lit,true);fossilNetwork(c,fossilAntlers[1],lit,false);
 const skull=[[38,14],[43,6],[53,4],[64,8],[72,14],[72,20],[83,25],[90,32],[88,38],[78,40],[66,35],[54,30],[46,29],[39,23]];
 P(c,lit?'#426f71':'#756c59',skull);
 P(c,lit?'#a5e9d9':'#cabb9e',[[40,14],[44,7],[53,5],[63,9],[70,15],[70,20],[82,26],[88,32],[86,36],[78,38],[66,33],[54,28],[46,27],[41,22]]);
 P(c,ivory,[[43,13],[47,8],[53,6],[62,9],[67,14],[58,12],[54,15],[50,16],[47,20]]);
 P(c,shadow,[[57,23],[65,24],[70,22],[75,27],[85,31],[86,35],[78,36],[67,31],[58,29]]);
 // Orbital rim and nasal socket: small inner blue-grey shadow planes instead
 // of two flat stickers. Cranium seams do not cross the antler roots.
 P(c,detail,[[47,17],[52,14],[58,15],[61,19],[59,24],[53,25],[48,22]]);
 P(c,ink,[[49,17],[53,15],[58,17],[59,21],[55,23],[50,21]]);
 P(c,ink,[[65,17],[68,17],[70,20],[69,23],[65,22]]);
 P(c,ink,[[80,27],[85,28],[88,32],[84,34],[81,32]]);
 L(c,detail,1,[[55,6],[58,8],[59,11]]);L(c,ivory,1,[[49,15],[53,14],[57,15]]);
 // A jointed lower jaw with retained tooth sockets and a dark interstice.
 P(c,ink,[[49,25],[56,29],[68,34],[79,38],[87,38],[87,41],[77,42],[63,38],[55,33],[49,30]]);
 fossilNetwork(c,[{pts:[[49,27],[58,34],[74,40],[86,40]],w:3,tip:2}],lit);
 for(let i=0;i<5;i++){const x=59+i*5,y=28+i*1.7;P(c,ivory,[[x,y],[x+2,y+1],[x+2,y+(i===2?5:3)],[x+1,y+3]]);}
 // Tiny patina below a damp, ground-contacting jaw and hinge.
 if(!lit){c.fillStyle='#929775';c.fillRect(77,40,3,1);c.fillRect(49,33,2,1);}
}
function cat(c){
 const shade='#a7b3bc',cream='#f8f4e5',mid='#d8dfda';
 const fur=(pts,fill=ivory)=>{P(c,ink,pts);P(c,fill,pts.map(([x,y])=>[x,y-1.5]));};
 // The plume curls around the haunch and ends in a swept, tapered tuft.
 fur([[-51,-13],[-67,-14],[-76,-22],[-81,-34],[-87,-42],[-97,-45],[-107,-42],[-114,-36],[-112,-44],[-104,-52],[-94,-55],[-82,-54],[-74,-48],[-66,-38],[-62,-32],[-50,-30]],mid);
 L(c,light,2,[[-106,-48],[-96,-51],[-84,-49],[-76,-42]]);
 fur([[-69,-16],[-68,-28],[-63,-37],[-52,-43],[-37,-44],[-22,-41],[-9,-36],[5,-31],[21,-25],[31,-15],[38,-2],[37,12],[28,22],[14,26],[-2,22],[-13,17],[-28,12],[-45,8],[-59,1]],mid);
 P(c,cream,[[-65,-27],[-61,-35],[-52,-40],[-37,-41],[-22,-37],[8,-24],[21,-16],[16,-11],[4,-14],[-8,-14],[-15,-18],[-26,-17],[-38,-23],[-48,-21],[-55,-24]]);
 fur([[-62,-17],[-56,-25],[-42,-26],[-30,-20],[-27,-11],[-31,-4],[-23,0],[-15,3],[-14,8],[-20,12],[-34,10],[-46,7],[-57,2],[-63,-6]],'#ced6d6');
 L(c,light,2,[[-58,-17],[-54,-22],[-46,-24],[-39,-23]]);
 fur([[18,8],[31,11],[39,20],[43,26],[54,30],[56,35],[50,38],[37,35],[29,30],[14,24],[10,17]],shade);
 fur([[3,7],[16,11],[24,22],[32,31],[43,35],[47,41],[42,44],[28,42],[17,35],[10,28],[-2,20]],cream);
 for(const [x,y] of [[40,40],[34,39],[49,34]])L(c,cool,1,[[x-2,y-1],[x,y+1]]);
 fur([[11,-22],[23,-21],[34,-17],[43,-9],[52,3],[52,15],[40,22],[33,29],[29,24],[23,29],[19,23],[11,23],[13,17],[5,16],[10,10],[4,7],[8,1],[4,-4]],cream);
 for(const [x,y] of [[-26,-33],[-17,-29],[-10,-25],[7,-19],[14,-15],[21,-8],[24,9],[-48,-15]])L(c,'#b5c1c2',1,[[x-3,y-1],[x,y+1],[x+3,y]]);
 antlers(c,false);
 fur([[35,6],[32,-10],[34,-19],[40,-16],[49,-3],[57,-1],[68,3],[76,-3],[83,-6],[81,5],[76,15],[80,23],[83,30],[87,34],[88,38],[83,41],[73,40],[68,37],[55,36],[46,30],[40,23],[33,22],[36,17],[30,16]],mid);
 P(c,'#bda8b2',[[35,-13],[39,-10],[44,-3],[37,1]]);
 P(c,'#bda8b2',[[74,5],[80,-2],[78,7],[73,12]]);
 P(c,cream,[[41,5],[49,1],[59,2],[67,6],[72,12],[74,21],[80,28],[78,32],[65,26],[54,22],[47,15]]);
 P(c,light,[[53,25],[60,25],[68,28],[74,27],[84,31],[85,38],[79,39],[73,36],[66,36],[59,33]]);
 P(c,'#6a5362',[[78,31],[83,30],[86,33],[85,36],[82,37],[79,35]]);
 L(c,'#ad8594',2,[[79,32],[83,32]]);
 for(const path of [[[61,31],[52,29],[46,29]],[[61,33],[49,33]],[[82,38],[87,41],[92,41]]])L(c,cool,1,path);
}
const layers=new Map();
const tileWidth=256,tileHeight=160,originX=128,originY=80,stripWidth=8;
// Ground detail must stay out of the silhouette masks used for player fading.
function fossilGround(){
 if(layers.has('ground'))return layers.get('ground');
 const base=document.createElement('canvas');
 base.width=tileWidth;base.height=tileHeight;
 const pen=base.getContext('2d');pen.translate(originX,originY);
 // Apply opacity once per pass so overlapping pixel strokes don't darken joints.
 const mask=base.cloneNode(false),shadow=mask.getContext('2d');
 shadow.translate(originX,originY);
 for(const [dx,dy,pad,alpha] of [[1,2,4,.24],[1,1,2,.42]]){
  shadow.clearRect(-originX,-originY,tileWidth,tileHeight);
  for(const [ax,ay,bx,by,r] of boneContacts)
   L(shadow,'#18251e',2*r+pad,[[ax+dx,ay+dy],[bx+dx,by+dy]]);
  pen.globalAlpha=alpha;
  pen.drawImage(mask,-originX,-originY);
 }
 pen.globalAlpha=1;
 for(const [x,y,h] of [[-78,-3,4],[-68,-13,3],[-49,-3,5],[-40,-12,3],[-34,3,4],[-29,13,3],[-11,-2,4],[0,13,3],[10,8,4],[17,30,5],[30,36,3],[50,36,4],[71,45,3]]){
  const lean=x%3;
  L(pen,'#405931',2,[[x-2,y-h+1],[x,y],[x+2,y-h]]);
  L(pen,'#b0b765',1,[[x-1,y-1],[x-1+lean,y-h]]);
  L(pen,'#8ea457',1,[[x+1,y],[x+3,y-2]]);
  pen.fillStyle='#c4ba79';
  if(h>=4)pen.fillRect(x-2+lean,y-h-2,1,2);
 }
 // Existing woodland plant sprites, downsampled once to the landmark's
 // native pixel grid and rooted among the feet, not in the ritual passage.
 // Small clusters, not a ring of evenly spaced decorations.
 const plantSprites=new Map();
 const plants=[
  [-103,-38,'forest_meadow_tuft',18],[-95,-10,'forest_woodland_daisy',17],[-90,2,'forest_moss_rock_scatter',19],[-82,4,'forest_meadow_tuft',19],
  [-75,-9,'forest_round_shrub_dwarf',22],[-70,-22,'forest_meadow_tuft',18],[-62,2,'forest_woodland_daisy',16],[-56,13,'forest_meadow_tuft',18],
  [-47,17,'forest_moss_rock_scatter',19],[-41,25,'forest_round_shrub_dwarf',23],[-35,22,'forest_woodland_daisy',15],[-35,-8,'forest_meadow_tuft',18],
  [-14,29,'forest_meadow_tuft',19],[1,35,'forest_woodland_daisy',18],[9,33,'forest_moss_rock_scatter',19],[15,41,'forest_meadow_tuft',18],
  [23,40,'forest_round_shrub_dwarf',23],[34,45,'forest_woodland_daisy',17],[49,43,'forest_meadow_tuft',20],[55,47,'forest_moss_rock_scatter',18],
  [62,47,'forest_porcini_pair',19],[72,46,'forest_meadow_tuft',17],[88,45,'forest_woodland_daisy',18],[94,24,'forest_round_shrub_dwarf',22],
  [104,39,'forest_meadow_tuft',18],[-110,-4,'forest_meadow_tuft',18],[-101,16,'forest_porcini_pair',18],[83,51,'forest_meadow_tuft',17]
 ];
 for(const [i,[x,y,id,size]] of plants.entries()){
  const key=id+':'+i%4;let sprite=plantSprites.get(key);if(!sprite){sprite=document.createElement('canvas');sprite.width=sprite.height=64;paintForestAsset(sprite.getContext('2d'),id,i%4,{mushroomGrass:false});plantSprites.set(key,sprite);}
  pen.fillStyle='#2b382640';pen.fillRect(x-3,y,7,2);pen.imageSmoothingEnabled=false;
  pen.drawImage(sprite,Math.round(x-size*.5),Math.round(y-size*55/64),size,size);
 }
 layers.set('ground',base);
 return base;
}
function hollowLayer(living,lit,front){
 const key=living?'cat':'bones'+front+lit;
 if(layers.has(key))return layers.get(key);
 const base=document.createElement('canvas');
 base.width=tileWidth;base.height=tileHeight;
 const pen=base.getContext('2d');pen.translate(originX,originY);
 if(living)cat(pen);else fossil(pen,lit,front);
 const rgba=pen.getImageData(0,0,tileWidth,tileHeight).data;
 const mask=new Uint8Array(tileWidth*tileHeight),depths=new Map();
 for(let y=0;y<tileHeight;y++)for(let x=0;x<tileWidth;x++){
  const i=y*tileWidth+x;
  if(!rgba[4*i+3])continue;
  mask[i]=1;
  // Each slice sorts at its own lower edge, from the curled tail down to the jaw.
  depths.set(x-x%stripWidth,FOSSIL_HOLLOW.y+(y+1-originY)*artScale);
 }
 const strips=[...depths].map(([x,depth])=>({x,depth}));
 const layer={base,mask,depths,strips};
 layers.set(key,layer);
 return layer;
}
// Use the actual art strip's foot depth, not a single landmark-wide sort
// value. Supported animals remain visible on top of their painted rib while
// ordinary ground actors still sort and fade as before.
export function fossilSupportDepth(x,depth){
 if(typeof document==='undefined')return depth;
 const sx=Math.floor(((x-FOSSIL_HOLLOW.x)/artScale+originX)/stripWidth)*stripWidth;
 if(sx<0||sx>=tileWidth)return depth;
 return Math.max(depth,...[false,true].map(front=>(hollowLayer(false,false,front).depths.get(sx)??-Infinity)+.4));
}
function coversViewer(layer,viewer,bob){
 const foot=(viewer.foot-FOSSIL_HOLLOW.y)/artScale+originY-bob;
 const center=(viewer.x-FOSSIL_HOLLOW.x)/artScale+originX;
 // Sample the player's silhouette so open gaps between antlers or ribs stay clear.
 let hits=0;
 for(const dy of [-9,-6,-3,-1])for(const dx of [-2,0,2]){
  const x=Math.floor(center+dx),y=Math.floor(foot+dy);
  if(x<0||x>=tileWidth||y<0||y>=tileHeight)continue;
  if(viewer.depth<layer.depths.get(x-x%stripWidth)&&layer.mask[y*tileWidth+x]&&++hits>=2)return true;
 }
 return false;
}
function paintEyes(c,q,time,target){
 const opened=q.awakened&&time-(q.wakeAt??-10)>.12&&(time-(q.wakeAt??0))%4.8<4.56;
 for(const [x,y,w] of [[53,21,9],[71,21,5]]){
  L(c,ink,2,[[x,y-1],[x+3,y],[x+w,y-2]]);
  if(!opened)continue;
  P(c,'#95f7dd',[[x,y-1],[x+3,y-3],[x+w,y-2],[x+w-1,y+1],[x+3,y+2]]);
  const dx=Math.sign((target?.x??NOSE.x)-NOSE.x),dy=Math.sign((target?.y??NOSE.y)-NOSE.y);
  c.fillStyle='#344354';c.fillRect(x+Math.floor(w/2)+dx,y-2+dy,2,3);
  c.fillStyle='#ffffff';c.fillRect(x+2,y-2,1,1);
 }
}
export function hollowArtSubjects(living,q,time,target,view,viewers,dt){
 const subjects=[],bob=living?Math.sin(time*1.4)*.4:0;
 const fades=view.fossilHollowFade??=new Map();
 if(!living)subjects.push({fossilHollow:true,depth:FOSSIL_HOLLOW.y-180,part:'ground',alpha:1});
 for(const front of living?[false]:[false,true]){
  const layer=hollowLayer(living,!!q.fossilLit,front);
  const covered=viewers.some(p=>coversViewer(layer,p,bob));
  const goal=covered?.28:1,previous=fades.get(layer)??1;
  const step=1-Math.exp(-Math.max(0,dt)/(covered?.06:.15));
  const alpha=Math.abs(goal-previous)<.008?goal:previous+(goal-previous)*step;
  if(alpha===1)fades.delete(layer);else fades.set(layer,alpha);
  let image=layer.base;
  if(living){
   // Composite the gaze with the coat so both fade once at the same opacity.
   image=layer.frame??=layer.base.cloneNode(false);
   const pen=image.getContext('2d');pen.clearRect(0,0,tileWidth,tileHeight);pen.drawImage(layer.base,0,0);
   pen.save();pen.translate(originX,originY);paintEyes(pen,q,time,target);pen.restore();
  }
  for(const strip of layer.strips)subjects.push({fossilHollow:true,depth:strip.depth,image,sourceX:strip.x,alpha,bob});
  if(front&&q.fossilLit)subjects.push({fossilHollow:true,depth:FOSSIL_HOLLOW.y+90,part:'motes',alpha});
 }
 return subjects;
}
export function drawHollowArt(c,subject,time){
 c.save();c.globalAlpha*=subject.alpha;
 c.translate(FOSSIL_HOLLOW.x,FOSSIL_HOLLOW.y);c.scale(artScale,artScale);c.imageSmoothingEnabled=false;
 if(subject.part==='ground'){
  c.drawImage(fossilGround(),-originX,-originY);
 }else if(subject.part==='motes'){
  const alpha=c.globalAlpha;c.fillStyle='#c9fff3';
  for(let i=0;i<15;i++){const phase=(time*.35+i*.618)%1;c.globalAlpha=alpha*Math.sin(phase*Math.PI);c.fillRect(-44+(i*37)%83,-6+(i*17)%21-phase*12,1,2);}
 }else{
  const x=subject.sourceX;
  c.drawImage(subject.image,x,0,stripWidth,tileHeight,x-originX,-originY+subject.bob,stripWidth,tileHeight);
 }
 c.restore();
}
