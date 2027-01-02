import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
const dye={
 fenna:['#48573d','#78814c','#d8bf88'],pell:['#94594a','#bf826b','#f3dfbf'],iri:['#546256','#788575','#95708b'],
 orra:['#303548','#48465a','#d7ac63'],jory:['#864e36','#b9774e','#e1b08a'],dessa:['#896033','#b88a4f','#d9ad6f'],
 nella:['#514657','#70616a','#955d78'],bram:['#503a35','#725448','#b8885b'],ada:['#414f69','#667491','#a3815d'],
 veska:['#7d4436','#b65e45','#e7ad79'],tavin:['#294d4f','#467475','#e6c381'],ena:['#596561','#698384','#dbac5e'],
 tam:['#31384b','#475067','#c49c61'],pip:['#795a40','#a8845c','#a75143'],siv:['#4d5439','#748052','#bba36a']
};
const robes=new Set(['fenna','pell','iri','orra','nella','veska','tavin','ena','siv','tam']);
function scaled(c,draw){
 c.save();c.scale(.25,.25);
 const pt=(x,y)=>({x:Math.round(x*4),y:Math.round(y*4)});
 const l=(x,y,X,Y,color,w=.45)=>pixelLine(c,pt(x,y),pt(X,Y),color,Math.max(1,Math.round(w*4)));
 const f=(points,color)=>pixelPolygon(c,points.map(([x,y])=>pt(x,y)),color);
 const disc=(x,y,rx,ry,col)=>{c.fillStyle=col;for(let row=Math.ceil(-ry*4);row<=ry*4;row++){const n=Math.sqrt(Math.max(0,1-(row/(ry*4+.1))**2))*rx*4;c.fillRect(Math.round(x*4-n),Math.round(y*4)+row,Math.max(1,Math.round(2*n)),1);}};
 draw(l,f,disc);c.restore();
}
export function drawHarborRearHair(c,p,d,key,time,moving){
 if(!['fenna','iri','nella'].includes(key))return;
 const front=d===0,back=d>=3&&d<=5;
 const offset=front?3.4:back?0:Math.sin(d*Math.PI/4)*3.5;
 const x=p.head.x+offset,y=p.head.y-1.2,sway=moving?Math.sin(time*6)*.5:0;
 scaled(c,(_l,_f,dot)=>{
  const dark=key==='fenna'?'#663e2a':'#8b7c7d',mid=key==='fenna'?'#9d5834':'#c4b6af',light=key==='fenna'?'#bc7948':'#e5d7cb';
  for(const side of key==='iri'?[-1,1]:[key==='fenna'&&front?-1:1]){
   for(let j=0;j<5;j++){
    const px=x+side*(key==='iri'?4.4:0)+(j%2?.45:-.35)+sway*j/4,py=y+j*1.65;
    dot(px,py,2.2-j*.18,1.85,dark);dot(px-.3,py-.25,1.65-j*.13,1.35,mid);dot(px-.65,py-.6,.65,.5,light);
   }
  }
 });
}
export function drawBrinebellHeadgear(c,h,d,key){
 if(!['fenna','pell','tam','pip','ada','veska'].includes(key))return;
 scaled(c,(l,f,disc)=>{disc(h.x,h.y-5,6.2,3.2,dye[key][2]);l(h.x-5,h.y-4,h.x+5,h.y-4,dye[key][0],.75);});
}
export function drawBrinebellClothing(c,p,d,key,time,a){
 const [dark,mid,trim]=dye[key],back=d>=3&&d<=5,x=p.pelvis.x,y=p.pelvis.y;
 const low=robes.has(key),coat=key==='tam'||key==='orra',short=key==='pip'||key==='ada'||key==='dessa';
 const bottom=y+(short?3:low?coat?9:12:7);
 const stride=Math.max(-3,Math.min(3,p.kneeL.y-p.kneeR.y)),sway=Math.max(-1.8,Math.min(1.8,(p.kneeL.x+p.kneeR.x)/2-x))+(a.moving?Math.sin(time*7)*.4:0);
 const w=short?4:coat?5.3:5.8,hem=low?1.6:0;
 scaled(c,(l,f,dot)=>{
  const shell=[[x-3.7,y-2],[x+3.7,y-2],[x+w+sway,bottom-stride*.18],[x+w*.4+sway,bottom+hem],[x-w*.3+sway,bottom+hem-stride*.15],[x-w+sway,bottom+stride*.2]];
  f(shell,'#443831');f(shell.map(([u,v])=>[x+(u-x)*.92,v-.5]),mid);
  f([[x-1.4,y],[x+.2,y],[x+2+sway,bottom+.5],[x-.7+sway,bottom+hem-.7]],dark);
  l(x-2.8,y+.8,x-4+sway,bottom-1,dark,.6);l(x+2.4,y+2,x+3.6+sway,bottom-1,trim,.35);
  if(!back&&['fenna','pell','jory','veska','bram'].includes(key)){
   f([[x-2.9,y],[x+2.7,y],[x+3.2+sway,bottom-1],[x-3.7+sway,bottom-1]],key==='bram'?dark:trim);
   for(let j=0;j<3;j++)l(x-2+j*1.7,y+2,x-2.5+j*1.9+sway,bottom-2,mid,.4);
  }
  l(x-3.6,y-1,x+3.7,y-.9,dark,1.2);if(!back)dot(x+.3,y-.9,.8,.7,'#d2b27a');
  const L=p.shoulderL,R=p.shoulderR,m=p.chest;
  if(['iri','nella','ena','tavin','siv','pip'].includes(key)){
   const v=key==='siv'||key==='ena'?5:2.4;
   f([[L.x-1,L.y-.8],[m.x,m.y-.8],[R.x+1,R.y-.9],[R.x+2,R.y+v],[m.x+.6,m.y+v],[L.x-2,L.y+v]],trim);
   l(L.x-1,L.y+v-.7,m.x,m.y+v-.4,dark,.65);l(m.x,m.y+v-.4,R.x+1,R.y+v-.8,dark,.65);
   if(!back)dot(m.x,m.y+v-1,.9,1.1,'#d5b775');
  }
  if(coat&&!back){for(let j=0;j<3;j++)dot(m.x+1.3,m.y+j*2,.7,.7,trim);l(m.x-2,m.y-1,x-1.1,y+5,trim,.55);}
 });
}
export function drawBrinebellTool(c,p,d,key,time,a){
 if(a.animationAction==='sleep')return;
 const H=p.handR,L=p.handL,both=['fenna','pell','iri','ada','nella','siv','tavin'].includes(key);
 const x=both?(H.x+L.x)/2:H.x,y=both?(H.y+L.y)/2:H.y;
 const ink='#493629',wood='#a4794c',gold='#dabb81',silver='#a1aaa2',front=d<3||d>5;
 scaled(c,(l,f,dot)=>{
  const grip=(h)=>{dot(h.x,h.y,1.05,1.25,ink);dot(h.x-.1,h.y-.2,.8,.85,a.appearance?.skin||'#bc896b');};
  if(key==='tam'||key==='pip'||key==='orra'){
   const scull=a.animationAction==='scull_oar',dx=scull?L.x-H.x:key==='pip'?-Math.sign(H.x-p.head.x||-Math.sin(d*Math.PI/4)||1)*1.7:Math.sin(d*Math.PI/4)*1.5+.6,dy=scull?L.y-H.y:12,n=Math.max(1,Math.hypot(dx,dy));
   const u=dx/n,v=dy/n,tool=(along,side=0)=>[x+u*along-v*side,y+v*along+u*side];
   const low=key==='orra'?Math.max(5,p.footR.y-y):key==='pip'?16:20,high=key==='orra'?-2:-15;
   l(...tool(high),...tool(low),ink,1.65);l(...tool(high),...tool(low),wood,.78);
   if(key==='tam'){const tip=scull?low:high;const s=scull?-1:1;
    const blade=[tool(tip-4*s,0),tool(tip-3*s,2),tool(tip+6*s,1.75),tool(tip+8*s,0),tool(tip+6*s,-1.7),tool(tip-2*s,-1.6)];
    f(blade,ink);f(blade.map(([u,v])=>[(u*.88+(x+dx)*.12),v]),wood);l(...tool(tip-2*s),...tool(tip+6*s),gold,.4);
   }else if(key==='pip'){l(...tool(high),...tool(high-2,1.5),wood,1.75);l(...tool(high-2,1.5),...tool(high-.5,3.5),wood,1.5);l(...tool(high-.5,3.5),...tool(high+2,3.5),wood,1.3);}
   else dot(x,y-1,1.7,.9,gold);
   if(scull)grip(L);
  }else if(key==='jory'){
   const neck=L,base={x:p.chest.x-1.1,y:p.chest.y+1.8};
   l(base.x,base.y,neck.x,neck.y,ink,1.5);l(base.x,base.y,neck.x,neck.y,wood,.7);
   dot(base.x,base.y,2.6,3.2,'#673921');dot(base.x+.2,base.y+1.1,2.4,2,'#af6737');
   l(base.x-.8,base.y,neck.x,neck.y,gold,.35);l(H.x-5,H.y+4,H.x+6,H.y-3.8,'#603e2f',.8);l(H.x-4.5,H.y+4.5,H.x+6.4,H.y-3.3,'#e8d9b5',.4);
  }else if(key==='fenna'||key==='siv'){
   dot(x,y+1.5,4.6,2.8,ink);dot(x,y+1,4.2,2.4,wood);
   for(let i=-3;i<=3;i++)l(x+i,y+.3,x+i*.75,y+2.9,gold,.35);
   for(let i=-2;i<=2;i++){if(key==='fenna'){dot(x+i*1.35,y-.7-(i%2===0?.6:0),1.25,1.15,i%2?'#b4543e':'#d07647');}else l(x+i*.7,y,x+i*1.5,y-4.5+(i%2),'#899256',.7);}
  }else if(key==='pell'){dot(x,y+1,5.5,1.6,'#616862');for(const dx of [-2.9,0,2.8]){dot(x+dx,y-.25,1.85,1.25,'#ce944e');l(x+dx-.5,y-.8,x+dx+.25,y-.45,'#f3d49b',.4);}}
  else if(key==='iri'){for(let i=-2;i<=2;i++){l(x,y+2,x+i*1.75,y-5+Math.abs(i),'#627346',.55);for(let j=0;j<3;j++)dot(x+i*1.6,y-4+Math.abs(i)+j*.65,.65,.7,j===0?'#c394bc':'#956e9b');}}
  else if(key==='dessa'){for(let i=0;i<30;i++){const t=i*Math.PI/15,z=(i+1)*Math.PI/15;l(x+Math.sin(t)*3.6,y+5-Math.cos(t)*5,x+Math.sin(z)*3.6,y+5-Math.cos(z)*5,i<15?'#8f9995':'#514b49',.8);}}
  else if(key==='bram'){let X=p.shoulderR.x+(x-p.shoulderR.x)*1.6;const away=Math.sign(Math.sin(d*Math.PI/4)||x-p.head.x||1);if(Math.abs(X-p.head.x)<5.5)X=p.head.x+away*5.5;const Y=Math.max(p.head.y+1,Math.min(y-4,p.shoulderR.y-2));
   l(x-1,y+2,X,Y,wood,1.4);f([[X-3,Y-1.7],[X+2.5,Y-2.3],[X+3.1,Y+.8],[X-2.4,Y+2]],'#55575f');l(X-2.7,Y-1.6,X+2.3,Y-2,silver,.75);}
  else if(key==='nella'){const a=L.x,b=H.x,lag=(p.kneeR.x-p.kneeL.x)*.12;
   for(let i=0;i<6;i++){const s=i/5,ax=a+(b-a)*s,ay=L.y+(H.y-L.y)*s;l(ax,ay,ax+lag+1,ay+7,'#c6ac84',.4);if(i<5)l(ax,ay+4,ax+(b-a)/5+lag+1,ay+6,'#e3cda7',.4);if(i%2===0)dot(ax+lag+1,ay+7,.85,1.15,'#c97c49');}}
  else if(key==='ada'){f([[x-4,y],[x+4,y-.5],[x+3.5,y+2],[x-4,y+2]],wood);l(x-2,y-.5,x-1,y-2.5,silver,.85);}
  else if(key==='veska'){for(const dx of [-1.8,1.5]){l(x,y,x+dx,y+2,'#a58b65');dot(x+dx,y+5,1.2,2.8,'#cc944f');f([[x+dx,y+7],[x+dx-1.4,y+9],[x+dx+1.4,y+9]],'#96633e');}}
  else if(key==='tavin'){f([[x-4,y-2],[x+.25,y-1],[x+4,y-2],[x+4,y+3],[x,y+4],[x-4,y+3]],ink);f([[x-3.4,y-1.4],[x,y-.5],[x+3.5,y-1.4],[x+3.5,y+2],[x,y+3],[x-3.4,y+2]],front?'#d5c49e':'#ac8a5d');}
  else if(key==='ena'){const swing=Math.max(-2,Math.min(2,p.kneeL.x-p.hipL.x))*.38,X=x+swing;l(x,y,X,y+2.8,ink,.6);f([[X-1.8,y+3],[X+1.8,y+3],[X+2,y+7],[X-2,y+7]],'#805d36');dot(X,y+5,1.4,1.7,'#ffd881');l(X-2,y+7,X+2,y+7,gold,.65);}
  if(both||key==='jory')grip(L);grip(H);
 });
}

