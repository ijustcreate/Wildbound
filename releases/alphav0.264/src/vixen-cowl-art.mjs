const ink='#493329',shade='#8e482b',fur='#c66e35',light='#df934d',cream='#ecdfc2',ivory='#fbefd3';
function poly(c,color,points){c.fillStyle=color;for(let y=Math.floor(Math.min(...points.map(p=>p[1])));y<Math.ceil(Math.max(...points.map(p=>p[1])));y++){const cuts=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]>y+.5)!==(b[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);if(end>x)c.fillRect(x,y,end-x,1);}}}
export function drawVixenCowl(c,h,d){
 const view=Math.min(d,8-d),flip=d>4?-1:1,back=view>=3,side=view===2,shift=view===1?-2:side?-4:0;
 let lining=true;
 const pen={set fillStyle(color){c.fillStyle=color},fillRect(x,y,w,height){for(let xx=x;xx<x+w;xx++){const localX=(xx-Math.round(h.x))*flip,localY=y-Math.round(h.y);const opening=!back&&localY>=-2&&localY<=3&&(side?localX<=0:Math.abs(localX-(view===1?-1.5:0))<3.3);if(!lining||!opening)c.fillRect(xx,y,1,height);}}};
 const shape=(color,points)=>poly(pen,color,points.map(([x,y])=>[Math.round(h.x)+x*flip,Math.round(h.y)+y]));
 shape(shade,[[-6,-4],[-7,-9],[-5,-9],[4,-9],[7,-9],[6,4],[3,6],[-4,5]]);
 shape(fur,[[-6,-4],[-6,-9],[-4,-9],[3,-9],[6,-9],[5,3],[2,5],[-4,3]]);
 lining=false;
 // Ears belong to the hood crown, with one farther ear in profile.
 for(const [x,top] of side?[[-1,-12],[4,-11]]:[[-5,-12],[4,-12]]){
  shape(shade,[[x-2,-8],[x-1,top],[x+3,-8]]);
  shape(light,[[x-1,-8],[x-1,top+1],[x+2,-8]]);
  if(!back)shape(cream,[[x,-8],[x,top+2],[x+1,-8]]);
 }
 if(back){shape(light,[[-4,-8],[0,-9],[3,-8],[3,-4],[-3,-1]]);shape(cream,[[-5,2],[-2,4],[1,3],[5,1],[3,5],[-3,5]]);return true;}
 // Leave the explorer's face visible beneath the fox's muzzle.
 shape(cream,[[-6,-4],[-4,-3],[-3,3],[-1,5],[-5,4],[-6,1]]);
 if(!side)shape(cream,[[4,-4],[6,-3],[6,2],[3,5],[2,3],[4,0]]);
 shape(fur,[[shift-5,-8],[shift+3,-8],[shift+4,-6],[shift,-4],[shift-6,-6]]);
 shape(light,[[shift-4,-8],[shift+1,-9],[shift+2,-7],[shift-2,-6]]);
 shape(cream,[[shift-5,-7],[shift-1,-5],[shift+2,-7],[shift,-3],[shift-3,-3],[shift-6,-5]]);
 shape(ink,[[shift-2,-4],[shift,-4],[shift,-2],[shift-2,-2]]);
 shape(ink,[[shift-4,-8],[shift-2,-7],[shift-4,-6]]);
 if(!side)shape(ink,[[shift+1,-8],[shift+3,-8],[shift+2,-6]]);
 return true;
}
function hideIcon(c){
 poly(c,ink,[[10,4],[19,8],[28,7],[37,3],[36,14],[41,19],[36,25],[38,34],[31,31],[28,37],[25,45],[20,42],[19,35],[14,31],[7,35],[10,26],[6,20],[11,14]]);
 poly(c,fur,[[12,6],[20,10],[28,9],[35,5],[34,15],[38,20],[33,25],[35,31],[29,29],[26,36],[23,43],[21,36],[16,29],[10,32],[13,24],[9,20],[14,14]]);
 poly(c,light,[[14,9],[21,13],[29,10],[31,18],[28,25],[21,29],[16,24],[13,18]]);
 poly(c,cream,[[20,15],[24,19],[28,15],[28,25],[24,31],[20,26]]);
 poly(c,ivory,[[21,36],[26,36],[23,43],[21,40]]);
}
function cowlIcon(c){
 poly(c,ink,[[14,20],[34,20],[40,29],[43,41],[35,44],[24,42],[13,44],[5,41],[8,29]]);
 poly(c,fur,[[15,21],[32,21],[38,30],[41,40],[33,42],[24,39],[14,42],[7,40],[10,29]]);
 poly(c,light,[[15,22],[23,24],[22,38],[14,40],[10,38],[12,28]]);
 poly(c,cream,[[8,38],[14,40],[23,38],[33,40],[40,38],[41,41],[33,43],[23,40],[14,43],[7,41]]);
 poly(c,shade,[[12,10],[14,3],[21,9],[28,9],[35,3],[37,13],[36,27],[31,34],[24,36],[17,34],[11,27]]);
 poly(c,fur,[[14,11],[15,5],[21,11],[28,11],[34,5],[35,14],[34,26],[30,32],[24,34],[18,32],[13,26]]);
 poly(c,light,[[17,11],[23,10],[29,12],[27,20],[23,23],[17,19]]);
 poly(c,cream,[[14,20],[20,23],[24,27],[29,23],[34,20],[33,28],[29,31],[24,29],[18,31],[14,27]]);
 poly(c,ink,[[18,29],[24,31],[30,29],[29,34],[24,36],[19,34]]);
 poly(c,ink,[[17,18],[21,19],[20,21],[17,20]]);poly(c,ink,[[28,19],[32,18],[31,20],[28,21]]);
 poly(c,ink,[[22,24],[27,24],[25,27],[23,27]]);
 poly(c,cream,[[15,7],[19,12],[15,12]]);poly(c,cream,[[33,7],[33,12],[29,12]]);
}
export const vixenIcons={vixen_hide:hideIcon,vixen_cowl:cowlIcon};
