import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

// Separate native 48-pixel inventory drawings for the fitted field outfit.
const C={ink:'#30282b',dark:'#654532',cloth:'#b67b43',light:'#d6a66d',edge:'#eed0a0',leather:'#543b30',leatherLight:'#8b6344',metal:'#bc9b66',cape:'#303438',fold:'#454c4e',red:'#893f39'};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const line=(c,color,a,b,w=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,w);
function hat(c){
 poly(c,C.ink,[[5,30],[10,26],[12,15],[17,9],[23,6],[31,9],[36,16],[38,26],[43,31],[40,36],[29,39],[15,38],[5,34]]);
 poly(c,C.dark,[[7,30],[14,25],[34,25],[41,31],[37,34],[27,37],[15,35]]);
 poly(c,C.cloth,[[12,27],[14,16],[18,11],[24,8],[30,11],[34,17],[36,28],[29,31],[19,30]]);
 poly(c,C.light,[[14,25],[16,16],[20,11],[24,9],[23,17],[20,27]]);
 poly(c,C.dark,[[27,11],[33,16],[35,27],[29,28],[28,19]]);
 line(c,C.edge,[23,10],[23,25]);
 poly(c,C.leather,[[12,25],[23,28],[36,26],[36,29],[25,32],[12,28]]);
 poly(c,C.light,[[7,30],[15,30],[25,33],[38,31],[36,33],[25,35],[14,33]]);
 rect(c,C.metal,25,28,4,3);rect(c,C.leather,26,29,2,1);
 rect(c,C.dark,30,19,2,2);rect(c,C.edge,30,18,2,1);
}
function vest(c){
 poly(c,C.ink,[[14,6],[21,10],[27,10],[34,6],[40,14],[35,23],[36,40],[30,43],[24,41],[18,43],[12,40],[13,23],[8,14]]);
 poly(c,C.cloth,[[15,9],[21,12],[27,12],[33,9],[37,15],[32,22],[34,39],[28,41],[24,39],[19,41],[14,39],[16,21],[11,15]]);
 poly(c,C.light,[[15,11],[20,14],[20,33],[16,37],[17,21],[13,15]]);
 poly(c,C.dark,[[28,13],[33,11],[35,15],[30,22],[32,38],[27,38]]);
 poly(c,C.edge,[[18,9],[23,13],[21,18],[17,14]]);poly(c,C.dark,[[29,9],[25,13],[26,18],[31,14]]);
 line(c,C.dark,[24,17],[24,37]);
 for(const x of [16,27]){rect(c,C.dark,x,22,6,7);rect(c,C.cloth,x+1,24,4,4);rect(c,C.light,x,21,6,2);rect(c,C.metal,x+2,23,1,1);}
 rect(c,C.leather,14,34,20,3);rect(c,C.metal,22,34,5,3);rect(c,C.leather,23,35,3,1);
}
function cape(c){
 poly(c,C.ink,[[17,6],[23,9],[30,6],[33,17],[41,39],[36,42],[27,40],[21,44],[13,41],[6,40],[12,18]]);
 poly(c,C.cape,[[18,9],[24,12],[29,9],[31,19],[38,38],[34,40],[27,38],[21,41],[14,39],[9,38],[15,18]]);
 poly(c,C.fold,[[18,12],[21,14],[18,32],[14,39],[11,37]]);
 poly(c,C.red,[[29,13],[31,22],[37,38],[31,35],[26,38]]);
 line(c,C.leatherLight,[11,38],[21,41]);line(c,C.leatherLight,[21,41],[27,38]);
 rect(c,C.metal,22,11,4,3);rect(c,C.edge,22,11,2,1);
}
function trousers(c){
 poly(c,C.ink,[[12,6],[35,6],[36,20],[32,42],[23,42],[23,24],[20,42],[10,42],[10,27]]);
 poly(c,C.leatherLight,[[14,9],[33,9],[33,20],[30,40],[25,40],[26,22],[22,20],[18,40],[12,40],[13,25]]);
 poly(c,C.dark,[[25,11],[33,11],[32,21],[29,39],[26,39],[27,22],[23,19]]);
 poly(c,C.light,[[14,12],[17,12],[16,27],[14,37],[13,37]]);
 rect(c,C.leather,13,8,21,3);rect(c,C.metal,22,8,4,3);
 for(const x of [12,28]){rect(c,C.dark,x,19,5,7);rect(c,C.cloth,x,18,5,2);rect(c,C.metal,x+2,19,1,1);}
}
function pair(c,kind){
 for(const x of [6,27]){
  if(kind==='shoulders'){
   poly(c,C.ink,[[x,22],[x+3,14],[x+9,11],[x+15,15],[x+16,23],[x+12,29],[x+3,29]]);
   poly(c,C.cloth,[[x+2,22],[x+4,16],[x+9,13],[x+13,16],[x+14,22],[x+11,26],[x+4,26]]);
   poly(c,C.light,[[x+3,21],[x+5,16],[x+9,14],[x+12,17],[x+8,18]]);
   line(c,C.leather,[x+4,26],[x+11,26],2);rect(c,C.metal,x+8,17,2,2);
  }else if(kind==='boots'){
   poly(c,C.ink,[[x+3,6],[x+13,6],[x+12,27],[x+17,34],[x+16,41],[x+1,41],[x,36],[x+3,29]]);
   poly(c,C.leather,[[x+4,9],[x+11,9],[x+10,28],[x+14,34],[x+14,38],[x+2,38],[x+3,33],[x+5,28]]);
   poly(c,C.leatherLight,[[x+5,11],[x+7,11],[x+6,28],[x+4,35],[x+3,35]]);
   rect(c,C.dark,x+3,8,10,3);rect(c,C.metal,x+9,13,2,2);line(c,C.leatherLight,[x+5,34],[x+12,35]);
  }else{
   poly(c,C.ink,[[x+3,8],[x+13,8],[x+13,20],[x+17,23],[x+16,29],[x+13,28],[x+12,38],[x+3,38],[x+1,32],[x+2,23]]);
   poly(c,C.leather,[[x+4,10],[x+11,10],[x+11,22],[x+15,24],[x+14,27],[x+11,25],[x+10,36],[x+4,36],[x+3,31],[x+4,22]]);
   poly(c,C.leatherLight,[[x+5,12],[x+8,12],[x+7,22],[x+6,32],[x+4,31]]);
   rect(c,C.dark,x+3,17,10,3);rect(c,C.metal,x+8,17,3,2);line(c,C.dark,[x+7,27],[x+7,35]);
  }
 }
}
export const safariIcons={safari_hat:hat,safari_vest:vest,safari_cape:cape,safari_pants:trousers,safari_shoulders:c=>pair(c,'shoulders'),safari_boots:c=>pair(c,'boots'),safari_gloves:c=>pair(c,'gloves')};
