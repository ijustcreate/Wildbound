import {drawWhaleRig} from './whale-rig.mjs';
import {whaleShadowPose} from './whale.mjs';
import {r,poly,line,oval,contour} from './whale-scene-art.mjs';
const shape=(c,color,points)=>poly(c,color,contour(points));
const curve=(c,color,points,w=1)=>{const v=contour(points,false);for(let i=1;i<v.length;i++)line(c,color,...v[i-1],...v[i],w);};
const surfaces=new WeakMap();
function tail(c,time,submerged){
 const sway=Math.round(Math.sin(time*1.35)*5),color=submerged?'#123340':'#253f4e';
 shape(c,color,[[-17,66],[16,67],[12+sway,100],[49+sway,117],[61+sway,111],[57+sway,132],[35+sway,140],[sway,125],[-32+sway,140],[-57+sway,134],[-62+sway,113],[-48+sway,118],[-12+sway,101]]);
 if(!submerged){curve(c,'#506b71',[[-50+sway,126],[-30+sway,126],[sway,116],[31+sway,127],[50+sway,125]],2);curve(c,'#1c3344',[[-36+sway,135],[sway,119],[35+sway,135]],2);}
}
export function whaleBreachPose(age){
 const rise=Math.max(0,Math.min(1,age/.38));
 const open=Math.max(0,Math.min(1,(age-.08)/.48));
 const bite=Math.max(0,Math.min(1,(age-.78)/.34));
 return {rise,jaw:open*open*(3-2*open)*(1-bite*.94)};
}
function body(c,time,rise,jaw){
 tail(c,time,rise<.1);
 const fin=Math.sin(time*1.3)*4;
 for(const side of [-1,1]){
  const points=[[side*46,-13],[side*69,3],[side*(104+fin),35],[side*113,59],[side*97,54],[side*62,30],[side*41,22]];
  shape(c,rise?side<0?'#4b6972':'#294652':'#102f3b',points);
  if(rise)curve(c,side<0?'#789193':'#446470',[[side*53,1],[side*77,19],[side*101,46]],2);
 }
 shape(c,rise?'#283f50':'#102d3b',[[-47,37],[-64,-5],[-66,-51],[-54,-84],[-29,-99],[20,-103],[50,-87],[64,-56],[64,-14],[46,43],[22,75],[0,95],[-24,73]]);
 if(!rise)return;
 shape(c,'#3e5a68',[[-48,26],[-58,-16],[-60,-54],[-47,-80],[-23,-93],[18,-95],[43,-78],[55,-48],[50,-4],[33,34],[13,65],[-8,70],[-26,49]]);
 shape(c,'#526e78',[[-49,-24],[-50,-57],[-37,-80],[-13,-90],[19,-88],[39,-68],[40,-42],[19,-22],[-13,-12],[-33,11]]);
 shape(c,'#66848a',[[-43,-54],[-31,-76],[-9,-83],[17,-80],[33,-64],[21,-61],[-3,-70],[-26,-57]]);
 curve(c,'#829b9a',[[-38,-65],[-25,-79],[-7,-83],[12,-79]],2);
 // A small blowhole, barnacle group and healed scratches identify this whale.
 oval(c,-8,-68,7,3,'#2c4653');curve(c,'#8caaa4',[[-15,-71],[-8,-73],[-2,-71]],1);
 for(const [x,y,rad] of [[-48,-38,3],[-46,-29,2],[-51,-22,2],[36,-73,2]]){
  oval(c,x,y,rad+1,rad,'#334c56');oval(c,x-1,y-1,rad,rad,'#8b9b8b');r(c,x,y,1,1,'#d2d0ad');
 }
 for(let i=0;i<3;i++)curve(c,'#9baaa0',[[-34+i*6,-52],[-29+i*6,-41],[-27+i*6,-34]],1);
 // Breach jaw: thick upper lip, recess, tongue, lower jaw and gums are separate masses.
 const gape=jaw,top=-41-gape*5,bottom=top+10+gape*82;
 const mouth=[[-49,top+5],[-38,top-5],[-13,top-9],[18,top-9],[42,top-2],[51,top+11],[43,bottom-7],[24,bottom+7],[-10,bottom+10],[-35,bottom]];
 shape(c,'#1b2d3b',mouth.map(([x,y])=>[x*1.08,y+5]));
 shape(c,'#9e9d8c',mouth.map(([x,y])=>[x*1.02,y+8]));
 shape(c,'#636e70',mouth.map(([x,y])=>[x*1.05,y+3]));
 shape(c,'#513b4a',mouth);
 shape(c,'#211f31',mouth.map(([x,y])=>[x*.86,top+6+(y-top-6)*.86]));
 if(gape>.15){
  shape(c,'#30243a',[[-25,top+19],[-12,top+12],[10,top+13],[27,top+25],[24,bottom-15],[8,bottom-7],[-16,bottom-10],[-29,bottom-19]]);
  shape(c,'#735361',[[-28,bottom-14],[-13,bottom-24],[5,bottom-27],[24,bottom-17],[28,bottom-6],[11,bottom+1],[-13,bottom-1]]);
  curve(c,'#a17479',[[-23,bottom-12],[-7,bottom-20],[12,bottom-19],[23,bottom-12]],2);
  curve(c,'#513a50',[[0,bottom-20],[2,bottom-10],[0,bottom-4]],2);
 }
 curve(c,'#b4b4a0',[[-47,top+3],[-28,top-8],[0,top-11],[30,top-7],[47,top+4]],3);
 // Teeth follow the jaw's arc and taper into the mouth; they are not uniform bars.
 for(let i=0;i<9;i++){
  const x=-38+i*9.4,y=top-3+Math.abs(x)*.13,h=7+gape*(9-Math.abs(x)*.09);
  shape(c,'#aaa991',[[x-3,y],[x+3,y-1],[x+2,y+h-3],[x,y+h],[x-2,y+h-3]]);
  line(c,'#e0d7b6',x-1,y,x,y+h-3,1);
 }
 if(gape>.4)for(const x of [-29,-18,-6,7,19,30]){
  const y=bottom+3-Math.abs(x)*.15;
  poly(c,'#b1b198',[[x-3,y],[x,y-7],[x+3,y]]);line(c,'#e0d8b8',x,y-6,x+1,y-1,1);
 }
 // Eyes sit in fleshy brows outside the mouth. One is a pale old scar.
 for(const side of [-1,1]){
  shape(c,'#263f4d',[[side*46,top-6],[side*54,top-10],[side*60,top-4],[side*56,top+4],[side*49,top+3]]);
  curve(c,'#91a5a0',[[side*48,top-7],[side*54,top-10],[side*59,top-5]],2);
  oval(c,side*55,top-2,3,2,side<0?'#d0bb7d':'#a1b7b0');r(c,side*55,top-3,1,3,'#192b36');r(c,side*54,top-3,1,1,'#f3dfb0');
 }
 curve(c,'#3e5964',[[-39,bottom+10],[-16,bottom+20],[12,bottom+20],[37,bottom+9]],3);
}
// Reuse two small native surfaces per renderer. Blur belongs to the water depth,
// never to the surfaced sprite or the room assets.
function surface(c){let v=surfaces.get(c);if(!v){v=document.createElement('canvas');v.width=320;v.height=320;surfaces.set(c,v);}return v;}
function bubbles(c,age,amount,depth,surfaced=false){
 for(let i=0;i<amount;i++){
  const t=(age*.38+i*.173)%1,x=surfaced?(i%2?1:-1)*(70+Math.sin(i*5.17)*15):Math.sin(i*5.17)*56+Math.sin(t*5+i)*8,y=surfaced?60-t*85:58-t*140;
  const radius=1+Math.floor((1-t)*3);
  c.globalAlpha=depth*Math.sin(t*Math.PI)*.7;
  oval(c,x,y,radius+1,radius+1,'#315e67');oval(c,x,y,radius,radius,'#87b6b4');
  oval(c,x,y+1,Math.max(1,radius-1),Math.max(1,radius-1),'#315866');r(c,x-1,y-radius,1,1,'#d2e0cd');
 }c.globalAlpha=1;
}
// A travelling wake follows the actual whale centre and heading, rather
// than a circular timer/orbit around the swimmer.
function pursuitWake(c,angle,age,opacity,speed){
 c.save();c.rotate(angle);c.globalAlpha=opacity*.63;
 const flow=Math.max(.35,Math.min(1,(speed||0)/49));
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const phase=(age*.62+i/3)%1,trail=35+phase*76,spread=22+phase*37;
  c.globalAlpha=opacity*(1-phase)*.46*flow;
  curve(c,i===0?'#a0d4d2':'#629d9f',[[-trail,side*spread],[-trail-13,side*(spread+2)],[-trail-32,side*(spread+11)]],2);
 }
 c.globalAlpha=opacity*.5*flow;
 for(const side of [-1,1])curve(c,'#91c3c1',[[52,0],[43,side*18],[28,side*27],[8,side*33]],1.8);
 c.restore();
}
export function drawOceanWhale(c,g,{layer='all'}={}){
 for(const p of g.players||[]){
  const hunt=p.whaleHunt;if(!hunt||p.room||p.hp===0||!Number.isFinite(hunt.x)||!Number.isFinite(hunt.y))continue;
  const {age,depth,opacity,scale,breachAge}=whaleShadowPose(hunt);if(opacity<.018)continue;
  const surfaced=hunt.phase==='breach';
  if(layer==='shadow'&&surfaced||layer==='surface'&&!surfaced)continue;
  const {rise,jaw}=whaleBreachPose(breachAge);
  const x=hunt.x,y=hunt.y,angle=hunt.angle??Math.atan2(p.y-y,p.x-x),near=Math.max(0,Math.min(1,age/4));
  const canvas=surface(c),pen=canvas.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,320,320);pen.translate(160,150);
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  if(!surfaced){
   drawWhaleRig(pen,{faceX:Math.cos(angle),faceY:Math.sin(angle),moving:true,submerged:true,reveal:near*.26,speed:hunt.speed??49},age);
   c.save();c.filter='blur('+(2.1-near*1.1+depth*2.8).toFixed(2)+'px)';
   c.globalAlpha=(.48+near*.25)*opacity;c.drawImage(canvas,-160,-150);c.restore();
   pursuitWake(c,angle,age,opacity,hunt.speed);
   if(age>.55)bubbles(c,age,9,Math.min(1,age/2)*opacity*.8);
  }else{
   // Body artwork's nose points up; rotate that axis into the actual
   // pursuit heading so its open mouth approaches the swimmer.
   c.rotate(angle+Math.PI/2);
   body(pen,age,Math.max(.035,rise),jaw);
   c.globalAlpha=Math.min(1,.57+rise*1.6)*opacity;c.drawImage(canvas,-160,-150);c.globalAlpha=opacity;
   for(const side of [-1,1])for(let j=0;j<3;j++){
    const t=(breachAge*1.8+j*.33)%1,spread=18+t*34;
    curve(c,j===0?'#e0eedfbb':'#9fd2ce99',[[side*(51+spread*.2),-24+t*29],[side*(63+spread*.6),-9+t*37]],2);
    if(j===1)curve(c,'#b8ded6aa',[[side*(55+spread),18+t*24],[side*(45+spread),31+t*19]],2);
   }
   for(let i=0;i<30;i++){
    const t=(breachAge*1.6+i*.137)%1,side=i%2?1:-1,speed=30+(i%7)*6;
    const xx=side*(45+speed*t),yy=10-(42+i%5*9)*t+90*t*t;
    r(c,xx,yy,1+(i%3===0?1:0),2+(t<.3?3:0),i%3?'#9bcac5':'#e0e6cd');
   }
   for(let j=0;j<3;j++){const t=(breachAge*1.45+j/3)%1;c.globalAlpha=(1-t)*.75*opacity;
    for(const side of [-1,1])curve(c,'#b7e1d5',[[side*(75+t*20),35+t*27],[side*(47+t*15),57+t*25],[side*16,65+t*23]],2);
   }c.globalAlpha=1;bubbles(c,age+breachAge,20,.85*opacity,true);
  }
  c.restore();
 }
}
