const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
export function paintGeometerCompass(c,type){
 if(type!=='geometers_compass')return false;
 const r=(x,y,w,h,col)=>box(c,x,y,w,h,col);
 // Native 24 logical pixels: dark silhouette, brass pivot and two separately weighted legs.
 r(9,2,6,5,'#3c3030');r(10,3,4,3,'#d8a65b');r(11,3,2,2,'#fff0b1');r(11,7,2,3,'#866044');
 for(let i=0;i<8;i++){r(11-Math.floor(i*.72)-1,7+i*2,3,2,'#443533');r(12+Math.floor(i*.72),7+i*2,3,2,'#443533');r(11-Math.floor(i*.72),7+i*2,1,2,'#d6a65d');r(13+Math.floor(i*.72),7+i*2,1,2,'#c08a4e');}
 r(5,21,2,2,'#e5e5d2');r(18,21,2,2,'#eaefcd');r(8,13,9,2,'#e0b269');r(11,12,3,3,'#735640');r(12,12,1,2,'#f6db98');
 return true;
}
