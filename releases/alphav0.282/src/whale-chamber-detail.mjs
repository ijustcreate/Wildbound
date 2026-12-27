import {r,line,oval,poly,contour} from './whale-scene-art.mjs';

const shape=(c,color,points)=>poly(c,color,contour(points));
function seam(c,color,points,width=1){
 const p=contour(points,false);for(let i=1;i<p.length;i++)line(c,color,...p[i-1],...p[i],width);
}
let layer;
// Wet folds and small reflected highlights, painted on the chamber's native grid.
function paintLining(c){
 for(const [x,y,w,h] of [[91,113,38,79],[164,62,61,51],[272,37,76,48],[395,24,73,42],[526,24,68,43],[647,39,72,46],[768,71,58,59],[860,132,34,72]]){
  shape(c,'#302333',[[x-w,y-8],[x-w*.5,y+4],[x-w*.22,y+h*.64],[x+w*.1,y+h],[x+w*.46,y+h*.75],[x+w*.72,y+4],[x+w,y-9],[x+w*.46,y+h*.4],[x+w*.2,y+h*.66],[x-w*.12,y+h*.48]]);
  shape(c,'#68404a',[[x-w*.8,y-6],[x-w*.45,y+9],[x-w*.16,y+h*.58],[x+w*.12,y+h*.81],[x+w*.36,y+h*.65],[x+w*.62,y+8],[x+w*.26,y+h*.43],[x,y+h*.39]]);
  shape(c,'#89535a',[[x-w*.62,y],[x-w*.3,y+9],[x-w*.03,y+h*.46],[x+w*.19,y+h*.65],[x+w*.02,y+h*.57],[x-w*.24,y+18]]);
  seam(c,'#b67970',[[x-w*.55,y+2],[x-w*.34,y+12],[x-w*.19,y+h*.38]],2);
  seam(c,'#d29b83',[[x-w*.48,y+5],[x-w*.37,y+10],[x-w*.29,y+23]],1);
  seam(c,'#412a3a',[[x+w*.43,y+11],[x+w*.28,y+h*.43],[x+w*.13,y+h*.59]],2);
 }
 // Fine branching vessels follow the lower lip's curved surface.
 for(const [i,[x,y,w]] of [[25,380,47],[112,439,58],[230,479,81],[389,521,90],[563,520,74],[720,497,69],[840,451,51]].entries()){
  shape(c,'#292331',[[x-w*.5,y+11],[x-w*.2,y+14],[x+w*.2,y+34],[x+w*.65,y+82],[x+w*.25,y+73],[x-w*.12,y+44]]);
  shape(c,'#49303d',[[x-w*.47,y+9],[x-w*.1,y+15],[x+w*.23,y+33],[x+w*.55,y+68],[x+w*.12,y+49],[x-w*.21,y+26]]);
  shape(c,'#65414a',[[x-w*.41,y+8],[x-w*.07,y+14],[x+w*.2,y+31],[x+w*.37,y+48],[x+w*.08,y+33],[x-w*.21,y+21]]);
  shape(c,'#95635e',[[x-18,y-3],[x-7,y-3],[x+9+i%3*4,y+2],[x+3,y+4],[x-11,y+1]]);
  seam(c,'#bd8272',[[x-15,y-4],[x-3,y+1],[x+8,y+3]],2);
  r(c,x-10,y-3,4,1,'#d39b81');
 }
 // Recessed rear folds frame the outflow.
 for(let i=0;i<7;i++){
  const y=211+i*29;
  seam(c,'#233b40',[[934,y-11],[909,y],[894,y+18],[887,y+30]],5);
  seam(c,'#52736c',[[929,y-9],[908,y+2],[896,y+16]],2);
  seam(c,'#8b9f83',[[920,y-5],[912,y],[905,y+7]],1);
 }
}
export function drawWhaleLining(c){
 if(!layer){layer=document.createElement('canvas');layer.width=960;layer.height=600;paintLining(layer.getContext('2d'));}
 c.drawImage(layer,0,0);
}
export function drawLiningGlints(c,time){
 c.save();
 for(const [i,[x,y]] of [[45,390],[97,432],[164,467],[254,488],[353,517],[465,526],[574,517],[683,502],[778,476],[850,447]].entries()){
  const light=.3+.22*Math.sin(time*.9+i*1.8);c.globalAlpha=light;
  line(c,'#e4b394',x-7,y-1,x+3,y+1,1);r(c,x-3,y-2,3,1,'#ebc4a4');
 }
 c.restore();
}
