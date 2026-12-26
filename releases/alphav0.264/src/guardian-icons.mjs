import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

export const guardianIcons={album_medivh:mantle,album_medivh_relic:staff};
const ink='#171120',gold='#cd8f43',shine='#ffdc8b';
function pen(c,size){
 const k=size/24;
 const point=(x,y)=>({x:Math.round(x*k),y:Math.round(y*k)});
 const line=(a,b,x,y,color,w=1)=>pixelLine(c,point(a,b),point(x,y),color,w*k);
 const poly=(color,...pts)=>pixelPolygon(c,pts.map(([x,y])=>point(x,y)),color);
 return {line,poly};
}
function mantle(c,size=48){
 const {line,poly}=pen(c,size);
 poly(ink,[8,2],[16,2],[22,6],[19,10],[21,21],[12,19],[3,21],[5,10],[1,6]);
 poly('#532034',[7,7],[17,7],[20,20],[12,18],[4,20]);
 poly('#933347',[8,8],[12,10],[8,18],[5,19]);
 poly('#702235',[14,9],[16,9],[19,19],[15,18]);
 line(11,10,9,18,gold);line(13,10,15,18,gold);
 for(const f of [-1,1]){
  for(let j=0;j<4;j++){
   const x=12+f*(3+j*2);
   line(x,5,x+f,11-j,ink,2);line(x,5,x+f,9-j,'#3d4355');
  }
  line(12+f*4,3,12+f*9,5,gold,2);line(12+f*4,3,12,8,shine);
 }
 poly('#e94c41',[10,8],[12,6],[14,8],[12,11]);
 if(size===48)line(11.5,7.5,12,7.5,'#fff3cf',.5);
}
function staff(c,size=48){
 const {line,poly}=pen(c,size);
 line(4,20,17,5,ink,3);line(4,20,17,5,'#975538');
 line(3,19,5,21,gold);line(10,9,14,13,gold);
 poly(ink,[12,6],[16,2],[21,7],[17,11],[12,10]);
 line(15,2,21,8,shine);line(13,4,19,10,gold);
 poly('#176cc0',[12,7],[15,5],[18,8],[16,10],[13,9]);
 line(13,7,15,6,'#72e2ff');line(14,7,14,7,'#ffffff');
 if(size===48)line(6,17,10,12.5,'#cb8653',.5);
}
