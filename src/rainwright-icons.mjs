import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const C={ink:'#1a2c34',dark:'#244751',cloth:'#367880',light:'#68aca3',bronze:'#96663d',gold:'#dbad61',shine:'#f4d99a',jade:'#8fe1c6'};
const p=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const l=(c,color,a,b,w=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,w);
const r=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function mask(c){
 for(const s of [-1,1]){
  p(c,C.ink,[[24+s*3,24],[24+s*7,9],[24+s*18,4],[24+s*15,15],[24+s*7,26]]);
  p(c,C.cloth,[[24+s*4,23],[24+s*8,10],[24+s*17,6],[24+s*12,17]]);
  p(c,C.light,[[24+s*5,21],[24+s*8,11],[24+s*15,8],[24+s*10,16]]);
 }
 p(c,C.ink,[[14,16],[22,12],[32,16],[34,29],[29,34],[27,43],[22,45],[19,36],[13,30]]);
 p(c,C.bronze,[[15,17],[23,14],[31,18],[32,29],[27,33],[26,42],[23,43],[21,35],[15,29]]);
 p(c,C.gold,[[16,18],[23,15],[23,34],[24,41],[22,34],[17,30]]);
 p(c,C.ink,[[16,23],[22,25],[21,29],[17,27]]);p(c,C.ink,[[25,25],[31,23],[30,27],[26,29]]);
 l(c,C.jade,[17,25],[20,26],1);l(c,C.jade,[27,26],[30,25],1);
 l(c,C.shine,[24,20],[24,39],1);
 r(c,C.ink,21,6,6,14);r(c,C.gold,22,7,4,12);r(c,C.shine,22,7,1,10);r(c,C.dark,23,14,2,3);r(c,C.jade,23,14,1,2);
}
function staff(c){
 l(c,C.ink,[11,43],[29,15],5);l(c,C.bronze,[11,42],[29,14],3);l(c,C.gold,[10,41],[28,13],1);
 const ring=[[25,4],[33,3],[39,7],[41,13],[38,20],[31,23],[24,19],[21,12]];
 for(let i=0;i<8;i++)l(c,C.ink,ring[i],ring[(i+1)%8],5);
 for(let i=0;i<8;i++)l(c,i<3?C.shine:C.gold,ring[i],ring[(i+1)%8],3);
 l(c,C.bronze,[24,12],[37,13],2);l(c,C.gold,[30,6],[31,20],2);
 r(c,C.ink,28,10,6,6);r(c,C.jade,29,11,4,4);r(c,C.shine,29,11,1,2);
 l(c,C.bronze,[38,20],[38,29]);r(c,C.gold,36,28,5,4);l(c,C.bronze,[29,22],[29,30]);r(c,C.gold,27,30,4,3);
}
function cloth(c,id){
 const cape=id==='rainwright_cape',wrap=id==='rainwright_wrap',shoulder=id==='rainwright_plumage';
 if(shoulder){
  p(c,C.ink,[[8,15],[17,8],[24,13],[31,8],[40,15],[44,32],[37,29],[35,40],[27,34],[24,40],[21,34],[13,40],[11,29],[4,32]]);
  p(c,C.cloth,[[9,16],[17,10],[24,16],[31,10],[39,16],[41,29],[35,25],[34,36],[28,30],[24,35],[20,30],[14,36],[13,25],[7,29]]);
  p(c,C.light,[[10,16],[17,11],[22,16],[18,24],[14,31],[14,23],[8,27]]);
  l(c,C.gold,[13,18],[24,24],2);l(c,C.gold,[24,24],[35,18],2);r(c,C.bronze,21,22,6,6);r(c,C.shine,22,23,3,3);return;
 }
 const pts=wrap?[[12,9],[35,9],[39,39],[27,42],[24,33],[21,42],[8,39]]:cape?[[17,6],[31,6],[35,12],[42,40],[32,38],[24,43],[15,38],[6,40],[13,12]]:[[15,7],[20,11],[28,11],[33,7],[40,14],[38,25],[32,23],[34,41],[14,41],[16,23],[10,25],[8,14]];
 p(c,C.ink,pts);
 const center=[24,25],inside=pts.map(([x,y])=>[Math.round(x+(center[0]-x)*.14),Math.round(y+(center[1]-y)*.1)]);p(c,C.cloth,inside);
 p(c,C.light,wrap?[[14,12],[21,12],[19,37],[11,36]]:[[16,11],[21,14],[19,36],[11,37]]);
 p(c,C.dark,[[27,14],[32,12],[36,36],[28,38],[25,32]]);
 if(!cape){l(c,C.bronze,[13,wrap?11:27],[34,wrap?11:27],3);l(c,C.gold,[13,wrap?10:26],[34,wrap?10:26],1);}
 if(!wrap&&!cape){l(c,C.gold,[18,13],[24,18],2);l(c,C.gold,[24,18],[30,13],2);r(c,C.shine,23,18,3,3);}
}
function pair(c,sandal){
 for(const x of [7,27]){
  p(c,C.ink,[[x+2,7],[x+10,7],[x+12,17],[x+13,33],[x+10,40],[x,40],[x-2,35],[x,20]]);
  p(c,sandal?'#997253':C.bronze,[[x+3,9],[x+9,9],[x+10,19],[x+11,33],[x+9,38],[x+1,38],[x,34],[x+2,20]]);
  p(c,sandal?'#c2966b':C.gold,[[x+3,10],[x+6,10],[x+5,33],[x+2,36],[x+1,33]]);
  for(const y of sandal?[20,30]:[14,24,33]){l(c,C.ink,[x+1,y],[x+10,y],3);l(c,C.gold,[x+1,y-1],[x+10,y-1],1);}
 }
}
export const rainwrightIcons={rainwright_mask:mask,rainwright_staff:staff,...Object.fromEntries(['rainwright_vestment','rainwright_wrap','rainwright_cape','rainwright_plumage'].map(id=>[id,c=>cloth(c,id)])),rainwright_sandals:c=>pair(c,true),rainwright_bindings:c=>pair(c,false)};
