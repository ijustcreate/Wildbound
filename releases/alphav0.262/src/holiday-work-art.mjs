import {glow,glint,box,oval,cream} from './holiday-pixel-art.mjs';

// Work is drawn in world space so the light, snow and steam stay at the station.
export function drawHolidayWork(c,a){
 const job=a.holidayActivity,t=a.reactionAge;
 if(a.holidayBusy||a.moving||t==null||job==='visit')return;
 const x=Math.round(a.x),y=Math.round(a.y)-22,f=t/4;
 const gold='#ffc963',snow='#d2edff';
 if(job==='light'||job==='decorate'){
  glow(c,x,y-10,36,job==='light'?'#ff9c397a':'#ffcd6999');
  for(let i=0;i<3;i++)glint(c,x+Math.sin(i*9+f)*13,y-22+i*7,i===Math.floor(f*3)?3:1,cream);
 }else if(job==='sweep'||job==='water'){
  for(let i=0;i<5;i++){
   const u=(f+i*.17)%1;
   box(c,x+10+u*28,y+18-Math.sin(u*Math.PI)*12,3,2,job==='water'?'#87ddea':a.id==='marv'?snow:'#dc8138');
  }
 }else if(['ring','conduct','whistle'].includes(job)){
  const dx=x+15+Math.sin(t*3)*4,dy=y-28-f*30;
  box(c,dx,dy,2,8,gold);box(c,dx-3,dy+6,4,3,cream);box(c,dx+1,dy,4,2,gold);
 }else if(['churn','serve','bake','taste'].includes(job)){
  for(let i=0;i<4;i++){
   const u=(f+i*.25)%1;
   oval(c,x+16+Math.sin(u*9)*3,y-4-u*25,2,1,'#fff3dfaa');
  }
 }else if(job==='survey'||job==='sniff'){
  for(let i=0;i<4;i++)if(i/5<f)oval(c,x+11+i*6,y+15+(i%2)*5,2,1,'#38273499');
 }else if(job==='hide'||job==='sort'){
  oval(c,x+14,y+15,4,6,'#ffadc1');box(c,x+10,y+13,9,2,cream);
  if(t<1)glint(c,x+17,y+8,3,cream);
 }else if(t<1.5){
  glint(c,x+12,y-12-Math.sin(t*2)*8,2,job==='repair'?snow:gold);
 }
}
