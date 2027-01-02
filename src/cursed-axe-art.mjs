import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// An asymmetric moon crescent and a ruby eye. The sprite turns outwards
// in each view so its silhouette clears the face, even in profile.
const views=[
  [9,-13,1],[7,-14,.74],[-11,-11,.93],[-12,-9,.9],
  [-9,-13,1],[-7,-14,.74],[11,-11,.93],[12,-9,.9]
];
export function cursedAxeRest(hand,d,side){
  const [dx,dy]=views[side==='R'?d:(8-d)%8];
  return {x:hand.x+(side==='R'?dx:-dx),y:hand.y+dy};
}
function paint(c,hand,tip,width,scale,rear){
  const dx=tip.x-hand.x,dy=tip.y-hand.y,len=Math.hypot(dx,dy)||1;
  const ux=dx/len,uy=dy/len,flip=dx<0?-1:1;
  const point=([x,y])=>({
    x:hand.x+scale*(ux*y-uy*x*width*flip),
    y:hand.y+scale*(uy*y+ux*x*width*flip)
  });
  const shape=(tone,...path)=>pixelPolygon(c,path.map(point),tone);
  const stroke=(tone,a,b,w=1)=>pixelLine(c,point(a),point(b),tone,w*scale);
  const ink='#211c2a',deep='#393449',steel=rear?'#54536b':'#696e87';
  stroke(ink,[0,-6],[0,17],3.5);
  stroke('#824137',[0,-5],[0,14],1.8);
  stroke('#d58654',[-.5,3],[-.5,11],.7);
  for(const y of [-5,-3,3,10,12])stroke('#d49a5b',[-1,y],[1,y+.4],.9);
  shape(ink,[-5,18],[-1,17],[4,18],[9,22],[11,17],[11,13],[9,9],[6,7],[6,11],[2,13],[-2,13],[-5,12],[-3,15]);
  shape(deep,[-3,17],[2,16],[8,20],[10,16],[9,11],[7,9],[7,12],[2,14],[-3,14]);
  shape(steel,[1,16],[8,20],[9,16],[8,13],[5,14],[2,14]);
  shape('#b2bdc9',[8,20],[9,20],[10,17],[10,13],[7,9],[8,13],[9,16]);
  stroke('#f6efdb',[9,18],[9.5,16],.8);
  shape(ink,[-2,15],[1,18],[5,15],[1,12]);
  shape('#bc2949',[-1,15],[1,17],[4,15],[1,13]);
  stroke('#ff9386',[1,16],[1.5,15],1.1);
}
export function paintCursedAxeIcon(c){
  paint(c,{x:8,y:18},{x:15,y:4},1,.79,false);
}
export function drawCursedAxe(c,hand,tip,d){
  paint(c,hand,tip,views[d][2],1,d>=3&&d<=5);
}
