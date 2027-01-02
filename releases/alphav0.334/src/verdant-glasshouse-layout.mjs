// All collision and map footprints share these authored world coordinates.
// Conservatory is a standalone Floo chamber, not a surface patch.
import {hearthBlocks} from './floo-footprint.mjs';
export const VERDANT_ROOM='verdant-glasshouse';
export const VERDANT_NAME='The Verdant Glasshouse';
export const VERDANT_BOUNDS=Object.freeze({x:0,y:0,w:780,h:560,left:0,top:0,right:780,bottom:560});
export const VERDANT_FLOOR=Object.freeze({left:50,top:162,right:730,bottom:544});
export const VERDANT_POND=Object.freeze({x:390,y:322,rx:221,ry:113});
export const VERDANT_ISLAND=Object.freeze({x:390,y:300,rx:108,ry:65});
export const VERDANT_TREE=Object.freeze({x:390,y:287,rootY:287,size:122,seed:72,treeType:'oak',kind:'tree',season:'summer',procedural:true});
export const VERDANT_BRIDGES=Object.freeze([
 Object.freeze({left:358,right:422,top:323,bottom:451,kind:'south'}),
 Object.freeze({left:442,right:628,top:285,bottom:327,kind:'east'}),
]);
// The rear nursery beds and side planters have raised rims; their full soil
// footprint is solid, leaving broad continuous 36px+ explorer routes.
export const VERDANT_BEDS=Object.freeze([
 {x:61,y:177,w:70,h:137,seed:21,style:'ferns'},
 {x:61,y:343,w:70,h:155,seed:23,style:'flowers'},
 {x:649,y:177,w:70,h:137,seed:32,style:'tropical'},
 {x:649,y:343,w:70,h:155,seed:36,style:'flowers'},
 {x:254,y:173,w:59,h:48,seed:43,style:'flowers'},
 {x:520,y:173,w:97,h:22,seed:61,style:'tropical'},
 {x:164,y:474,w:126,h:49,seed:63,style:'flowers'},
 {x:490,y:474,w:126,h:49,seed:64,style:'ferns'},
].map(Object.freeze));
export const VERDANT_CASCADE=Object.freeze({x:184,y:174,w:64,h:83});
export const VERDANT_HEARTH=Object.freeze({id:VERDANT_ROOM,room:VERDANT_ROOM,name:VERDANT_NAME,x:390,y:505,lit:true,
 footprint:{halfWidth:24,back:42,front:4},approach:{x:390,y:521},landing:{x:390,y:526}});
export const VERDANT_SPAWNS=Object.freeze([
 {kind:'squirrel',x:148,y:255},{kind:'squirrel',x:635,y:433},{kind:'snail',x:299,y:449},{kind:'fox_kit',x:633,y:242},
 {kind:'slime',x:150,y:326},{kind:'spider',x:627,y:365},{kind:'slime',x:436,y:335},
].map(Object.freeze));
export const inEllipse=(p,x,y,r=0)=>Math.pow((x-p.x)/(p.rx+r),2)+Math.pow((y-p.y)/(p.ry+r),2)<=1;
export const onBridge=(x,y,r=0)=>VERDANT_BRIDGES.some(b=>x>=b.left+r&&x<=b.right-r&&y>=b.top+r&&y<=b.bottom-r);
const rectTouch=(b,x,y,r)=>Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y-Math.max(b.y,Math.min(y,b.y+b.h)))<=Math.max(.01,r);
export function verdantWaterAt(x,y,r=0){
 return inEllipse(VERDANT_POND,x,y,r)&&!inEllipse(VERDANT_ISLAND,x,y,-r)&&!onBridge(x,y,r);
}
export function verdantBlocked(x,y,r=0,from=null){
 const f=VERDANT_FLOOR;
 if(!Number.isFinite(x+y)||x-r<f.left||x+r>f.right||y-r<f.top||y+r>f.bottom)return true;
 if(hearthBlocks(VERDANT_HEARTH,x,y,r,from)||VERDANT_BEDS.some(b=>rectTouch(b,x,y,r))||rectTouch(VERDANT_CASCADE,x,y,r))return true;
 // Prevent players from stepping through or swimming off the visible ornamental
 // edge. Both boardwalks connect the tree island and meet dry walkways.
 if(verdantWaterAt(x,y,r))return true;
 // Tree trunk and roots: visually marked inner bed but no huge canopy collider.
 return Math.pow((x-VERDANT_TREE.x)/(25+r),2)+Math.pow((y-VERDANT_TREE.y)/(13+r),2)<=1;
}
