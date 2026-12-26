import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#263527',stem='#52774a',stalkLight='#90a652';
const jawInk='#472532',warm='#a94d58',bright='#e28072',crevice='#3b2230',enamel='#f2d496';

export function drawVineRoot(c,point){
 const x=Math.round(point.x),y=Math.round(point.y);
 pixelPolygon(c,[{x:x-13,y:y+1},{x:x-8,y:y-3},{x:x+8,y:y-3},{x:x+14,y:y+1},
  {x:x+9,y:y+4},{x:x-8,y:y+5}], '#1a352561');
 // A small basal rosette uses the stem's existing leaf palette. Four
 // staggered tapered leaves sit over the root shadow, below the head.
 // The attachment stays at the planted pelvis (no rig/collision change).
 drawVineLeaf(c,{x:x-1,y:y-2},{x:x-11,y:y-5});
 drawVineLeaf(c,{x:x+1,y:y-2},{x:x+13,y:y-4});
 drawVineLeaf(c,{x:x-1,y:y+1},{x:x-16,y:y+2});
 drawVineLeaf(c,{x:x+1,y:y+1},{x:x+14,y:y+4});
 c.fillStyle='#47633c';c.fillRect(x-3,y-1,6,3);
 c.fillStyle='#769250';c.fillRect(x-2,y-2,4,2);
}

export function drawVineStem(c,from,to,width){
 pixelLine(c,from,to,ink,width+2);
 pixelLine(c,from,to,stem,width);
 pixelLine(c,{x:from.x-1,y:from.y},{x:to.x-1,y:to.y},stalkLight,1);
}

export function drawVineLeaf(c,root,tip){
 const dx=tip.x-root.x,dy=tip.y-root.y;
 const points=coordinates=>coordinates.map(([forward,vertical])=>({
  x:Math.round(root.x+dx*forward),y:Math.round(root.y+dy*forward+vertical),
 }));
 pixelPolygon(c,points([[0,0],[.28,-4],[.70,-6],[1.06,-1],[.8,3],[.4,5]]),ink);
 pixelPolygon(c,points([[.12,0],[.42,-4],[.72,-4],[.97,-1],[.69,2],[.42,3]]),stem);
 pixelPolygon(c,points([[.26,0],[.59,-3],[.90,-2],[.66,0]]),stalkLight);
}

export function drawVineJaws(c,p,d,shape,face){
 const sideways=Math.sin(d*Math.PI/4),back=d>=3&&d<=5;
 const side=sideways>.1?-1:1;
 const width=shape.headRadius*(.99+Math.abs(sideways)*.11);
 const x=Math.round(p.head.x),top=Math.round(p.jawTop.y),bottom=Math.max(top+4,Math.round(p.jawBottom.y));
 const upperX=Math.round(p.jawTop.x-x),lowerX=Math.round(p.jawBottom.x-x)-side;
 function part(color,points,ox=0,oy=0){
  pixelPolygon(c,points.map(([px,py])=>({x:x+ox+Math.round(side*px*width/10),y:oy+py})),color);
 }
 part(jawInk,[[-10,-2],[11,-1],[12,3],[10,bottom-top+2],[-9,bottom-top+3],[-11,bottom-top-2]],0,top);
 part(crevice,[[-9,0],[9,0],[10,bottom-top],[-10,bottom-top]],0,top+1);
 part(jawInk,[[-11,4],[-11,-3],[-7,-6],[0,-7],[7,-5],[11,-2],[13,2],[11,5],[5,6],[-8,6]],upperX,top);
 part(warm,[[-10,3],[-9,-3],[-5,-5],[1,-6],[6,-4],[10,-2],[11,2],[9,4],[-7,5]],upperX,top);
 part(face,[[-9,0],[-7,-3],[-3,-4],[3,-4],[8,-2],[7,0],[-2,0],[-6,3]],upperX,top);
 part(bright,[[-8,-2],[-5,-4],[1,-5],[4,-4],[-2,-3],[-6,-1]],upperX,top);
 if(!back){
  for(let i=0;i<5;i++){
   const tx=-9+i*4,depth=i===0||i===4?1:0;
   part(enamel,[[tx,3+depth],[tx+3,3+depth],[tx+3,6-depth],[tx+1,7-depth],[tx,6-depth]],upperX,top);
  }
 }
 part(jawInk,[[-12,-2],[-8,-4],[6,-4],[11,-2],[11,2],[8,6],[1,8],[-7,6],[-11,3]],lowerX,bottom);
 part(warm,[[-10,-1],[-6,-2],[8,-2],[9,2],[6,5],[0,6],[-6,4],[-9,2]],lowerX,bottom);
 part(face,[[-9,-1],[-6,-2],[7,-2],[8,0],[4,3],[-3,3],[-7,2]],lowerX,bottom);
 if(!back){
  for(let i=0;i<5;i++){
   const tx=-8+i*4,depth=i===0||i===4?1:0;
   part('#ffe3a6',[[tx,-4+depth],[tx+2,-5+depth],[tx+3,-3],[tx+3,0],[tx,0]],lowerX,bottom);
  }
 }

}
