// Review encounter effects, native ripples and spray tied to breach timing.
import {drawWhaleStudy} from './whale-study-rig.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {contour,oval} from './whale-scene-art.mjs';
const curve=(c,points,color,width=1)=>{const p=contour(points,false).map(([x,y])=>({x,y}));for(let i=1;i<p.length;i++)pixelLine(c,p[i-1],p[i],color,width);};
export function drawWhaleStudyWater(c,actor,time=0){
 const frame=actor.playerFrame??time*12,breach=actor.animationAction==='breach',rise=breach?Math.max(0,Math.min(1,(frame-4)/10)):0;
 if(!breach){
  const near=Math.max(0,Math.min(1,time/3));c.save();c.globalAlpha=.18+near*.22;c.filter='blur('+(5-near*3)+'px)';drawWhaleStudy(c,{...actor,submerged:true},time);c.restore();
 }else{
  // A submerged tail is still visible through water, while the lifted body is crisp.
  c.save();c.globalAlpha=.23;drawWhaleStudy(c,actor,time);c.restore();
  c.save();c.beginPath();c.rect(-160,-160,320,190);c.clip();drawWhaleStudy(c,actor,time);c.restore();
 }
 c.save();
 for(let i=0;i<12;i++){
  const t=(time*.55+i*.173)%1,side=i%2?1:-1,x=side*(43+(i%4)*7),y=48-t*37;
  c.globalAlpha=(1-t)*.55;oval(c,x,y,1+(i%3===0),1+(i%3===0),'#90babd');c.fillStyle='#d7e2cd';c.fillRect(Math.round(x),Math.round(y)-1,1,1);
 }
 c.globalAlpha=1;
 if(breach){
  const force=rise*Math.max(.2,1-Math.max(0,frame-24)/15);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const t=(time*.7+j*.31)%1,rx=45+t*48;
    c.globalAlpha=force*(1-t)*.75;
    curve(c,[[side*rx,25],[side*(rx*.95),34+t*9],[side*(rx*.61),42+t*12],[side*14,46+t*12]],j%2?'#79b0af':'#bdd9c6',1);
   }
   for(let i=0;i<14;i++){
    const t=(time*1.4+i*.137)%1,x=side*(37+t*(23+i%5*4)),y=32-(30+i%4*6)*t+41*t*t;
    c.globalAlpha=force*(1-t)*.9;c.fillStyle=i%3?'#8cc5c2':'#dfebce';c.fillRect(Math.round(x),Math.round(y),1+(i%5===0),2);
   }
  }
 }
 c.restore();
}
