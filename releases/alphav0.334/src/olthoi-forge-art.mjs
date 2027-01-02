import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
// Original native chitin gear: dark tapered segmented blade and angular royal
// purple shell. Integer scanlines preserve the explorer rig's pixel grid.
const I='#171721',D='#292832',B='#464450',L='#696871',H='#939099';
const P='#251631',S='#51256f',M='#7c38a1',V='#a95bc8',G='#d28bea';
function poly(c,color,points){
 c.fillStyle=color;
 let min=Infinity,max=-Infinity;for(const p of points){min=Math.min(min,p[1]);max=Math.max(max,p[1]);}
 for(let y=Math.floor(min);y<Math.ceil(max);y++){const cuts=[];for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];if((a[1]>y+.5)!==(b[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);if(end>x)c.fillRect(x,y,end-x,1);}
 }
}
function blade(c,hand,tip,scale=1){
 const dx=tip.x-hand.x,dy=tip.y-hand.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 // Only the blade beyond the guard extends; grip and animation anchor stay fixed.
 const at=(v)=>{const t=v[0]+Math.max(0,v[0]-.19)*.20;return [hand.x+dx*t-uy*v[1]*scale,hand.y+dy*t+ux*v[1]*scale]},p=(k,v)=>poly(c,k,v.map(at));
 // Back ridge broadens into the hooked chitin shoulder; keen edge tapers
 // continuously into the point. The guard is deliberately iron, not gold.
 p(I,[[-.27,-1.7],[-.27,1.7],[.13,1.6],[.16,3.5],[.50,3.1],[.83,1.7],[1.04,0],[.83,-1.3],[.40,-2.8],[.16,-3.1],[.13,-1.6]]);
 p(D,[[.16,-2.3],[.39,-2.05],[.80,-.9],[1,0],[.81,1.2],[.5,2.4],[.18,2.65]]);
 p(B,[[.18,-2.25],[.42,-1.9],[.79,-.7],[.98,0],[.74,.25],[.4,.8],[.18,.7]]);
 p(L,[[.18,-2.2],[.42,-1.8],[.82,-.55],[.97,0],[.72,-.15],[.4,-.85],[.18,-1.3]]);
 // Broad overlapping chitin ridges; one-pixel diagonal crests follow taper.
 for(const [t,w]of [[.26,2.28],[.41,2.05],[.56,1.65],[.70,1.15],[.82,.72]]){
  p(I,[[t-.045,-w],[t+.025,w],[t+.095,w],[t+.02,-w]]);
  p(B,[[t-.065,-w],[t-.005,w],[t+.02,w],[t-.035,-w]]);
  p(H,[[t-.065,-w],[t-.04,-w+.75],[t-.015,-w+.55],[t-.035,-w]]);
 }
 p(I,[[.05,-4.7],[.12,-5.1],[.19,-4.0],[.16,4.2],[.09,5.1],[.04,4.5]]);
 p(B,[[.08,-4.4],[.13,-4.65],[.15,-3.7],[.12,3.8],[.09,4.5],[.07,3.7]]);
 p(L,[[.08,-4.4],[.12,-4.55],[.12,1],[.08,1]]);
 p(D,[[-.23,-1.1],[.045,-1.15],[.045,1.25],[-.23,1.2]]);
 for(const t of [-.20,-.12,-.04])p(L,[[t,-1.1],[t+.025,-1.1],[t+.055,1.15],[t+.03,1.15]]);
 p(I,[[-.32,-1.6],[-.22,-1.6],[-.22,1.6],[-.32,1.6],[-.36,0]]);
 p(B,[[-.31,-.9],[-.24,-.9],[-.24,.9],[-.31,.9],[-.33,0]]);
}
export function drawOlthoiSword(c,id,hand,tip){if(id!=='olthoi_sword')return false;// The claw makes a longer blade than an ordinary short sword; the
 // authored hand/attack vector sets direction and preserves foreshortening.
 const extended={x:hand.x+(tip.x-hand.x)*1.25,y:hand.y+(tip.y-hand.y)*1.25};
 blade(c,hand,extended,.86);return true;}
// Exact measured production Explorer cranial trace, re-authored on its
// half-unit lattice. Rows begin at (-8,-7). Reflections are the opposite turns.
// No outline hole exists in the solid rear/side carapace; intentional face
// aperture is confined to occupied source skull pixels.
const helmRows=[["..........iiiiiiiiiiii..........","........iillllmddmmmmmii........","......iilhhhhhhddmmmmmmmii......",".......ilhhhhhhddmmmmmmmi.......","......illlllllmddmmmmmmmsi......",".....illllllllmddmmmmmmmssi.....","....illlllllllmddmmllllmsssi....","....immmmmllllmddmmllllmsssi....","....immmmdddllmddmmldddmsssi....","....ismmd...ddmmlldd...dllmi....","....ismd......dmld......dlmi....","....ismd.......dd.......dlmi....",".....imd................dli.....",".....ims................sli.....",".....ims................sli.....",".....ims................sli.....",".....ims................sli.....",".....ims................sli.....","......imss............ssli......",".......iss............smi.......","........iss..........smi........",".........iis........sii.........","...........is......si...........","............iiiiiiii............"],["...........iiiiiiiiiiii.........","........iiilllmmmssmmmmii.......","......iilhhhhhhmmssmmmmmmii.....",".......ilhhhhhhmmssmmmmmmi......","......illhhhhhhmmssmmmmmmsi.....",".....illllllllmmmssmmmmmmssi....",".....illllllllmmmssmmmmmmsssi...",".....ildddllllmmmssmmmmmmsssi...",".....id...dddlmmmssmmmmmmsssi...",".....id......ddddmmllllllsssi...",".....id..........dmllllllsssi...",".....id..........dmllllllsssi...",".................dmllllllssi....",".................smllllllssi....",".................smllllllssi....",".................smllllllssi....",".................smllllllssi....",".....is..........smllllllsi.....",".....ims.........smlllllli......",".....imms.......smmmmmmmi.......","......imms......smmmmmii........",".......iims....smmmmii..........",".........iii...smmii............","............iiiiii.............."],["............iiiiiiiiiii.........",".........iiillmmmssmmmmii.......",".......iihhhhhhmmssmmmmmmii.....",".......ilhhhhhhmmssmmmmmmsi.....","......idddhhhhhmmssmmmmmmssi....",".....i....ddllmmmssmmmmmmsssi...","............dddmmssmmmmmmssssi..","...............dmssmmmmmmssssi..","...............dmssmmmmmmssssi..",".....i.........dmmmllllllssssi..","...............dmmmllllllssssi..","...............dmmmllllllsssi...","...............dmmmllllllsssi...","...............smmmllllllsssi...","...............smmmllllllssi....","...............smmmllllllssi....","...............smmmllllllssi....","..............smmmmllllllssi....","..............smmmmllllllsi.....",".....i........smmmmmmmmmmi......","......i......smmmmmmmmmii.......",".......i.....smmmmmmmii.........","........i....smmmmmii...........","..........iiiiiiiii............."],["...........iiiiiiiiiiii.........","........iiillllmdddlllliii......","......iimllllllmdddllllllmii....",".......imllllllmdddllllllmi.....","......immllllllmdddllllllmmi....",".....ismmmmmmmmmdddllllllmmmi...","....issmmmmmmmmmdddllllllmmmi...","....issmmmmmmmmmdddllllllmmmmi..","....issmmmmmmmmmdddllllllmmmmi..","....issmmmmmmmmmdddllllllmmmmi..","....issmmmmmmmmmdddllllllmmmmi..","....issmmmmmmmmmdddllllllmmmi...",".....ismmmmmmmmmdddmmmmmmmmmi...",".....ismmmmmmmmmdddmmmmmmmmmi...",".....ismmmmmmmmmdddmmmmmmmmi....",".....ismmmmmmmmmdddmmmmmmmmi....",".....ismmmmmmmmmdddmmmmmmmmi....",".....ismmmmmmmmmdddmmmmmmmi.....",".....ismmmmmmmmmdddmmmmmmi......","......immmmmmmmmdddmmmmii.......","......immmmmmmmmdddsiii.........",".......iimmmmmmmdddi............",".........iiimmmmdddi............","............iiiiiiii............"],["..........iiiiiiiiiiii..........","........iillllldddllllii........","......iimlllllldddllllllii......",".......imlllllldddlllllli.......","......immlllllldddllllllli......",".....ismmmmmmmmdddlllllllmi.....","....issmmmmmmmmdddlllllllmmi....","....issmmmmmmmmdddlllllllmmi....","....issmmmmmmmmdddlllllllmmi....","....issmmmmmmmmdddlllllllmmi....","....issmmmmmmmmdddlllllllmmi....","....issmmmmmmmmdddlllllllmmi....",".....ismmmmmmmmdddmmmmmmmmi.....",".....ismmmmmmmmdddmmmmmmmmi.....",".....ismmmmmmmmdddmmmmmmmmi.....",".....ismmmmmmmmdddmmmmmmmmi.....",".....ismmmmmmmmdddmmmmmmmmi.....",".....ismmmmmmmmdddmmmmmmmmi.....","......immmmmmmmdddmmmmmmmi......",".......immmmmmmdddmmmmmmi.......","........iimmmmmdddssssii........","..........iimmmdddssii..........","............immdddsi............","............iiiiiiii............"]];
const helmColors={i:'#291234',d:'#43134f',s:'#5b1c6c',m:'#7b258d',l:'#a23cb6',h:'#ca67d6'};
const helmTiles=new Map(),helmLiningTiles=new Map();
function paintFittedHelmCells(c,h,d){
 const v=Math.min(d,8-d),flip=d>4,rows=helmRows[v];
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){
  const k=rows[y][x];if(k==='.')continue;
  c.fillStyle=helmColors[k];
  const left=-8+x*.5;
  c.fillRect(h.x+(flip?-left-.5:left),h.y-7+y*.5,.5,.5);
 }
 return true;
}
// A continuous dark inner chitin surface sits behind the actual skull.
 // In the few profile/bald poses where the facial raster falls back from
 // the brow, the aperture reveals the physical lining instead of the world.
function paintOlthoiLining(c,h,d){
 const rows=helmRows[Math.min(d,8-d)],flip=d>4;c.fillStyle='#291234';
 for(let y=0;y<rows.length;y++){
  const a=rows[y].search(/[^.]/),b=rows[y].search(/[^.](?=\.*$)/);if(a<0)continue;
  const lo=-8+a*.5,hi=-8+(b+1)*.5;
  c.fillRect(h.x+(flip?-hi:lo),h.y-7+y*.5,hi-lo,.5);
 }
 return true;
}
export function drawOlthoiHelmLining(c,h,d){
 if(!c.drawImage||typeof document==='undefined')return paintOlthoiLining(c,h,d);
 let tile=helmLiningTiles.get(d);
 if(!railwayRasterReady(tile)){
  tile=railwayRaster(64,48,'olthoi-fitted-lining').canvas;
  const pen=tile.getContext('2d');pen.scale(4,4);paintOlthoiLining(pen,{x:8,y:7},d);
  tile.__olthoiInnerLining=true;helmLiningTiles.set(d,tile);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x-8,h.y-7,16,12);c.restore();return true;
}
export function drawOlthoiHelm(c,h,d){
 if(!c.drawImage||typeof document==='undefined')return paintFittedHelmCells(c,h,d);
 let tile=helmTiles.get(d);
 if(!railwayRasterReady(tile)){
  tile=railwayRaster(64,48,'olthoi-fitted-helm').canvas;
  const pen=tile.getContext('2d');pen.scale(4,4);paintFittedHelmCells(pen,{x:8,y:7},d);
  helmTiles.set(d,tile);
 }
 c.save();c.imageSmoothingEnabled=false;
 // Use the exact fractional skull pivot; rounding creates a gap when tilted.
 c.drawImage(tile,h.x-8,h.y-7,16,12);
 c.restore();return true;
}
const swordIcon=c=>blade(c,{x:12,y:36},{x:35,y:8},1.65);
const helmIcon=c=>{c.save();c.translate(24,26);c.scale(3.2,3.2);drawOlthoiHelm(c,{x:0,y:0},0);c.restore();};
function clawIcon(c){
 poly(c,I,[[7,39],[5,29],[9,17],[20,10],[32,3],[42,3],[39,9],[31,13],[24,19],[20,27],[22,34],[15,43],[9,45]]);
 poly(c,D,[[8,38],[7,29],[12,18],[22,11],[33,5],[40,4],[36,10],[29,14],[22,20],[18,28],[20,34],[14,41],[10,43]]);
 poly(c,B,[[10,27],[14,18],[23,12],[34,6],[38,5],[32,10],[25,15],[18,23],[16,30],[18,34],[13,39],[10,37]]);
 poly(c,L,[[12,26],[16,19],[24,13],[32,9],[25,15],[19,22],[16,28],[13,34]]);
 for(const [x,y]of [[13,20],[18,16],[24,12],[30,8]])poly(c,I,[[x,y],[x+4,y+2],[x+3,y+5],[x-1,y+1]]);
}
function carapaceIcon(c){
 poly(c,P,[[7,13],[16,5],[26,3],[37,7],[42,17],[39,30],[31,42],[20,45],[10,38],[6,28]]);
 poly(c,S,[[9,14],[17,7],[26,5],[36,9],[40,17],[37,29],[30,40],[21,43],[12,36],[8,28]]);
 poly(c,M,[[10,15],[18,8],[25,6],[24,26],[19,41],[12,34],[9,27]]);
 poly(c,V,[[26,6],[36,10],[39,18],[35,28],[29,38],[23,41],[25,25]]);
 poly(c,G,[[12,15],[18,10],[23,8],[23,12],[17,15],[12,23]]);
 for(const [x,y]of [[13,19],[11,28],[16,35],[27,13],[26,22],[24,31]])poly(c,S,[[x,y],[x+4,y+2],[x+10,y-1],[x+6,y+3],[x+3,y+4]]);
}
export const olthoiForgeIcons={olthoi_sword:swordIcon,olthoi_helm:helmIcon,olthoi_severed_claw:clawIcon,olthoi_queen_carapace:carapaceIcon};
