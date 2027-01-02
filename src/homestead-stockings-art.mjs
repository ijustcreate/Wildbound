import {HOMESTEAD_STOCKINGS} from './homestead-stockings.mjs';

export function drawHomesteadStockings(c){
 for(const {letter,offset,red} of HOMESTEAD_STOCKINGS){
  const y=-38;
  const rect=(color,x,py,w,h)=>{c.fillStyle=color;c.fillRect(offset+x,y+py,w,h);};
  rect('#372c2b',-1,-3,2,4);
  rect('#312b2a',-5,0,10,13);
  rect('#312b2a',-5,10,15,6);
  rect(red?'#ac493a':'#3d7960',-4,3,8,10);
  rect(red?'#87382f':'#305b4c',-4,12,13,3);
  rect('#e7d8ac',-5,0,10,4);
  rect('#ad9978',-5,3,10,1);
  const glyph=letter==='E'?['111','100','110','100','111']:['010','101','111','101','101'];
  glyph.forEach((row,j)=>[...row].forEach((bit,i)=>{if(bit==='1')rect('#ffe7b4',i-2,5+j,1,1);}));
 }
}
