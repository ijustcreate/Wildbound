import {pixelLine} from './pixel-shapes.mjs';
const pt=(p,x,y)=>({x:p.x+x,y:p.y+y}),mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const dot=(c,p,x,y,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(p.x+x),Math.round(p.y+y),w,h);};
export function drawModernNpcBodice(c,p,d,role,material){
 const h=p.chest,waist=p.pelvis,back=d>=3&&d<=5,side=d===2||d===6,sign=d===2||d===1||d===3?-1:1,center=mix(h,waist,.5),line=(a,b,col,w=1)=>pixelLine(c,a,b,col,w);
 if(role==='ada'||role==='theo'){
  const apron=role==='ada'?'#d7be9a':'#e7d6b5',shade=role==='ada'?'#98785e':'#a99374';
  if(!back){const x=side?sign*1.8:0;line(pt(h,x-2,1),pt(waist,x-2,1),apron,2);line(pt(h,x+2,1),pt(waist,x+2,1),apron,2);dot(c,center,x-2,3,shade,5,4);dot(c,center,x-1,3,apron,3,3);dot(c,center,x-1,5,'#b69678',3);}
  line(pt(waist,-3,-1),pt(waist,3,-1),shade,1);if(back){dot(c,waist,-1,-2,apron,3,2);}
 }else if(role==='arthur'||role==='milo'){
  line(pt(h,-2,-1),pt(waist,-1,-1),'#312d26',1);line(pt(h,2,-1),pt(waist,1,-1),material.light,1);
  if(!back){for(let i=0;i<3;i++){const q=mix(h,waist,.24+i*.25);dot(c,q,side?sign:0,0,'#c5aa72');}dot(c,center,side?sign:2,1,'#d2c091',2,1);dot(c,center,side?sign:2,2,'#8d744c');}
 }else if(role==='bram'&&!back&&!side){
  const x=-1,y=2;dot(c,h,x,y,'#d5d1b7',3);dot(c,h,x,y+1,'#d5d1b7');dot(c,h,x+2,y+1,'#d5d1b7');dot(c,h,x,y+2,'#d5d1b7',3);dot(c,h,x,y+3,'#d5d1b7');dot(c,h,x+2,y+3,'#d5d1b7');
 }else if(role==='april'||role==='poppy'||role==='wren'||role==='fern'){
  const trim=role==='april'?'#c7b477':role==='poppy'?'#d98b9a':role==='wren'?'#f0d4a0':'#9aae78';
  line(pt(h,side?0:-2,-2),pt(waist,side?0:-3,-1),material.dark,1);if(!back){line(pt(h,side?sign:2,-2),pt(waist,side?sign:2,-1),trim,1);dot(c,center,side?sign:-2,1,trim,2,1);if(role==='april'){line(pt(h,2,-1),pt(waist,-3,0),'#71583d',2);dot(c,center,-1,0,'#d7bd87',2,1);}}
  else line(pt(h,-3,0),pt(h,3,0),trim,1);
 }
}
