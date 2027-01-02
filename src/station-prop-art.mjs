import {drawOwlCage,drawCagedSnowyOwl} from './snowy-owl-art.mjs';
import {drawSpriteStackProp} from './sprite-stack-props.mjs';
import {stationLanternGlass,stationLanternPalette} from './station-lantern-style.mjs';
const defaultLantern={heading:Math.PI/4,color:'amber'};
// Station study: stepped silhouettes, broad material planes, dark openings.
// Native pixels remain readable at gameplay size; no bitmap or save replacement.
export function drawStationCargo(c,kind,x,y,time=0,lantern){
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);},p=(points,col)=>{c.fillStyle=col;const low=Math.floor(Math.min(...points.map(p=>p[1]))),high=Math.ceil(Math.max(...points.map(p=>p[1])));for(let row=low;row<high;row++){const hits=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],yy=row+.5;if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))hits.push(a[0]+(yy-a[1])*(b[0]-a[0])/(b[1]-a[1]));}hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2)c.fillRect(Math.round(x+hits[i]),Math.round(y+row),Math.round(hits[i+1])-Math.round(hits[i]),1);}};
 const box=(dx,dy,w,h,front,top,side)=>{p([[dx,dy],[dx+7,dy-5],[dx+w+7,dy-5],[dx+w,dy]],top);p([[dx+w,dy],[dx+w+7,dy-5],[dx+w+7,dy+h-5],[dx+w,dy+h]],side);r(x+dx,y+dy,w,h,front);};
 const contact=width=>{
  for(const [dy,inset,alpha] of [[-6,2,'55'],[-3,0,'80'],[0,3,'50']])
   r(x-width+inset,y+dy,(width-inset)*2,3,'#17241f'+alpha);
 };
 const caseBox=(dx,dy,w,h,front,top,side,strap)=>{
  box(dx-1,dy-1,w+2,h+2,'#352e29','#493d31','#302a27');
  box(dx,dy,w,h,front,top,side);
  r(x+dx,y+dy,w,1,'#ffe1a677');r(x+dx,y+dy+h-2,w,2,'#3d221f55');
  for(const u of [4,w-6]){
   r(x+dx+u,y+dy,2,h,strap);
   p([[dx+u,dy],[dx+u+7,dy-5],[dx+u+9,dy-5],[dx+u+2,dy]],strap);
   r(x+dx+u,y+dy+3,2,2,'#ffda88');
  }
 };
 if(kind==='trunks'){
  contact(26);
  // Chestnut leather, rolled seams and brass corner guards.
  box(-25,-23,43,23,'#2f2227','#40282a','#271f24');
  box(-24,-22,41,21,'#904a32','#cd8450','#55302b');
  const mark=(u,v,w,h,color)=>r(x+u,y+v,w,h,color);
  mark(-24,-22,41,5,'#ac5c38');mark(-24,-22,41,1,'#edab67');
  mark(-24,-17,41,2,'#47252a');mark(-24,-15,41,1,'#c67743');
  mark(-24,-4,41,3,'#71352b');mark(-21,-5,34,1,'#b36039');
  p([[17,-17],[24,-22],[24,-20],[17,-15]],'#311f25');
  for(const u of [-19,8]){
   mark(u,-22,5,21,'#49282a');mark(u+1,-22,3,21,'#69362b');
   mark(u+1,-22,1,21,'#bc7142');
   p([[u,-22],[u+7,-27],[u+12,-27],[u+5,-22]],'#835035');
   mark(u-1,-14,7,6,'#46262a');mark(u,-14,5,5,'#d89b4e');
   mark(u,-14,4,1,'#ffe89c');mark(u+1,-13,3,3,'#69362b');mark(u+2,-12,1,3,'#ffc76b');
  }
  for(const u of [-24,13])for(const v of [-22,-5]){
   mark(u,v,4,4,'#ad7039');mark(u,v,4,1,'#ffda83');mark(u+1,v+1,1,2,'#f4b360');
  }
  mark(-9,-17,11,6,'#42272a');mark(-8,-18,9,5,'#cd8947');mark(-8,-18,8,1,'#ffe495');
  mark(-5,-17,3,2,'#42272a');mark(-4,-15,1,2,'#42272a');
  // A smaller valise rests on the lid, with a luggage tag and loop handle.
  caseBox(-15,-39,28,13,'#763948','#b86557','#482b39','#cc9250');
  mark(-15,-35,28,1,'#4e2834');mark(-6,-47,11,2,'#322329');
  for(const u of [-7,4]){mark(u,-46,2,4,'#422735');mark(u,-43,2,2,'#ffca75');}
  mark(-4,-36,6,3,'#cc8747');mark(-3,-36,4,1,'#ffe593');
  mark(7,-33,5,6,'#f3d5a0');mark(8,-32,2,1,'#906339');mark(8,-30,3,1,'#b58a62');
 }else if(kind==='parcels'){
  contact(23);
  caseBox(-21,-18,35,17,'#ac7347','#dbab6a','#73472f','#593a2b');
  caseBox(-16,-33,27,13,'#ce975e','#efcc8b','#955d3c','#76452f');
  caseBox(-9,-45,17,10,'#bba482','#f0ddad','#856945','#8c4737');
  for(const [dx,dy] of [[-10,-15],[-6,-30]]){
   r(x+dx,y+dy,9,6,'#f1dfb7');r(x+dx+1,y+dy+1,5,1,'#846a48');r(x+dx+1,y+dy+3,3,1,'#ac9772');
   r(x+dx+7,y+dy+3,3,3,'#9b4132');
  }
  r(x-2,y-50,7,4,'#883a2a');r(x,y-51,2,5,'#ca6241');
 }else if(kind==='owl_crate'){
  drawOwlCage(c,{x,y},false,'back');drawCagedSnowyOwl(c,{x,y},time);drawOwlCage(c,{x,y});
 }else if(kind==='flower_tub'){
  contact(18);
  p([[-20,-21],[-15,-2],[-11,0],[12,0],[17,-4],[20,-21]],'#342e29');
  p([[-18,-19],[-13,-3],[12,-2],[16,-6],[18,-19]],'#875238');
  for(let i=-3;i<=3;i++){
   const u=i*5;
   p([[u-2,-18],[u+2,-18],[u*.8+1,-3],[u*.8-2,-3]],i<1?'#b27b47':'#71432f');
  }
  for(const [dy,w] of [[-19,19],[-7,16]]){
   r(x-w,y+dy,w*2,4,'#343f3b');r(x-w+1,y+dy,w*2-2,2,'#7e8c77');
   for(const dx of [-10,5])r(x+dx,y+dy,2,2,'#e6c988');
  }
  r(x-18,y-23,36,5,'#433729');
  for(const [i,[dx,dy]]of [[-9,-38],[6,-41],[13,-31],[-15,-28],[-1,-32],[6,-26],[-7,-25]].entries()){
   r(x+dx,y+dy,2,-20-dy,'#44653b');
   for(const sign of [-1,1]){
    const u=dx+sign*7;
    p([[dx,dy+10],[u,dy+7],[u,dy+3],[dx,dy+6]],sign<0?'#78a44c':'#41683b');
   }
   for(const [u,v] of [[-4,0],[0,3],[4,-1],[0,-4]]){
    r(x+dx+u-2,y+dy+v-1,5,4,i%2?'#b54655':'#da8a31');
    r(x+dx+u-1,y+dy+v-2,3,3,i%2?'#f88d83':'#ffce58');
   }
   r(x+dx-1,y+dy-1,3,3,'#80482d');r(x+dx-1,y+dy-1,2,2,'#ffe491');
  }
 }else if(kind==='luggage_cart'){
  contact(24);
  for(const dx of [-17,16]){
   r(x+dx-5,y-10,11,9,'#252a2d');r(x+dx-3,y-12,7,12,'#252a2d');
   r(x+dx-3,y-9,7,6,'#677572');r(x+dx-1,y-7,3,3,'#dac58c');
  }
  r(x-25,y-15,50,6,'#273536');r(x-24,y-15,48,2,'#c3965a');r(x-23,y-12,45,1,'#587573');
  r(x+21,y-43,4,28,'#423128');r(x+22,y-42,2,26,'#d9a455');
  r(x+14,y-45,11,4,'#392e24');r(x+15,y-45,8,1,'#e2b06d');
  caseBox(-22,-32,33,16,'#8e4938','#b7734b','#5b342d','#d49d5e');
  caseBox(-15,-45,22,11,'#43706a','#82a58b','#2c4545','#b59462');
  r(x-8,y-51,11,2,'#312e27');r(x-5,y-41,4,4,'#f3ca7b');
  r(x-10,y-29,10,3,'#422b27');r(x-8,y-28,6,1,'#d4b583');
 }else if(kind==='lantern'){
  const style=lantern||defaultLantern;
  if(drawSpriteStackProp(c,kind,x,y,time,style))return true;
  const glass=stationLanternGlass(style), palette=stationLanternPalette(style.color),gx=x+glass.x,gy=y+glass.y;
  const metal=`rgb(${palette.metal.join(',')})`,polish=`rgb(${palette.polished.join(',')})`;
  const postTop=y-57;
  p([[-7,0],[-7,-4],[-4,-7],[-3,-11],[3,-11],[4,-7],[7,-4],[7,0]],metal);
  r(x-3,postTop,6,51,metal);r(x-2,postTop+2,1,45,polish);
  r(x-4,y-12,8,2,polish);r(x-4,y-16,8,2,metal);
  r(Math.min(x,gx)-1,postTop,Math.abs(gx-x)+3,4,metal);r(gx-2,postTop+2,4,Math.max(3,gy-8-postTop),metal);
  r(gx-7,gy-8,14,17,'#403e31');r(gx-8,gy-10,16,4,'#aa8b59');r(gx-8,gy+6,16,4,'#aa8b59');
  r(gx-5,gy-5,10,11,`rgb(${palette.glass.join(',')})`);
  r(gx-3,gy-4,5,8,`rgb(${palette.pale.join(',')})`);r(gx+3,gy-5,1,11,'#856b42');
 }else if(kind==='brazier'){
  contact(18);
  const bar=(u,v,w,h,color)=>r(x+u,y+v,w,h,color);
  for(const u of [-13,9]){
   bar(u,-10,4,11,'#20242a');bar(u+1,-7,1,7,'#79766a');
   bar(u-2,-1,8,2,'#22252b');bar(u-1,-2,6,1,'#a57d51');
  }
  p([[-18,-18],[18,-18],[15,-9],[10,-5],[-10,-5],[-15,-9]],'#22232a');
  p([[-16,-16],[14,-16],[10,-8],[-9,-8]],'#485053');
  bar(-11,-8,22,2,'#895037');bar(-9,-8,9,1,'#e8934b');
  for(let u=-12;u<=12;u+=6){
   bar(u-1,-14,3,5,'#2a252a');bar(u,-14,1,4,'#ed6130');bar(u,-14,1,2,'#ffc351');
  }
  bar(-16,-20,32,4,'#762e28');bar(-13,-21,26,5,'#f25b22');
  const frame=Math.floor(time*8)%16,phase=frame*Math.PI/8;
  // Nested tongues bend together at their tips, anchored in the coal bed.
  for(const [u,height,width,offset] of [[-10,13,5,1],[10,12,5,4],[4,17,6,2],[-3,23,7,0]]){
   const h=height+Math.round(3*Math.sin(phase*2+offset)+2*Math.sin(phase*3-offset));
   for(let j=0;j<h;j++){
    const f=j/h,mid=u+Math.round(f*(3*Math.sin(f*6-phase+offset)+2*Math.sin(phase*2+offset)));
    const span=Math.max(1,Math.round(width*(1-f*f)*(1-.45*f)));
    bar(mid-span,-18-j,span*2,1,'#e34b21');
    if(span>1)bar(mid-span+1,-18-j,span*2-2,1,f>.58?'#ff8b28':'#ffb52e');
    if(f<.55)bar(mid-2,-18-j,4,1,'#fff092');
   }
  }
  bar(-18,-18,36,4,'#27252b');bar(-17,-18,34,1,'#ffb051');bar(-15,-17,30,1,'#ad5832');
  for(const u of [-15,-7,6,14])bar(u,-16,2,1,'#ffcc71');
  for(let i=0;i<8;i++){
   const f=((frame+i*7)%16)/16;
   const u=Math.round((i*11%21)-10+f*(4+5*Math.sin(phase+i)));
   const v=-23-Math.round(f*(23+i%4*4));
   bar(u,v,1,f<.65?2:1,f<.4?'#fff5a4':f<.75?'#ffbb46':'#ef692bb0');
  }
 }else if(kind==='steam_vent'){
  box(-14,-9,26,8,'#54675e','#91a08b','#354b46');r(x-3,y-21,9,14,'#3b514b');r(x-2,y-21,3,12,'#9ca68e');r(x-7,y-23,17,4,'#b2a47a');r(x+9,y-16,9,3,'#7c6345');r(x+15,y-21,3,12,'#b08253');
  for(let i=0;i<4;i++){const f=(time*.5+i*.24)%1,dx=Math.round(Math.sin(i+time)*6),dy=-27-Math.floor(f*32),w=4+Math.floor(f*5);c.save();c.globalAlpha*=(1-f)*.4;p([[dx-w,dy-2],[dx-w+2,dy-5],[dx+w-2,dy-5],[dx+w,dy-2],[dx+w,dy+2],[dx+w-2,dy+4],[dx-w+2,dy+4],[dx-w,dy+2]],'#d4ded0');c.restore();}
 }else if(kind==='pennants'){
  // Both ends visibly tie to timber poles; neither cable can float in midair.
  for(const u of [-38,38]){r(x+u-2,y-61,5,61,'#554b37');r(x+u-1,y-59,2,54,'#b49b65');r(x+u-4,y-63,9,4,'#7b6747');r(x+u-3,y-58,7,3,'#d1b57b');}
  r(x-38,y-56,77,2,'#695c42');for(let i=0;i<5;i++){const dx=-32+i*14,tip=dx+6+Math.round(Math.sin(time*2+i)*2);p([[dx,-54],[dx+11,-54],[tip,-36]],i%2?'#a75e61':'#c8ab6b');r(x+dx,y-54,11,2,i%2?'#d18b80':'#e4ca88');}
 }else if(kind==='weathercock'){
  r(x-2,y-54,4,54,'#47584a');r(x-1,y-52,1,50,'#9ca27a');const shift=Math.round(Math.sin(time*.5)*3);c.save();c.translate(shift,0);p([[-18,-58],[-21,-66],[-18,-69],[-14,-64],[-12,-68],[-8,-65],[-10,-59],[-4,-55],[7,-55],[11,-60],[11,-68],[15,-72],[20,-70],[20,-65],[24,-63],[19,-61],[18,-56],[13,-52],[4,-51],[-6,-52]],'#b59757');r(x+13,y-71,6,2,'#ddc37b');r(x+16,y-68,1,1,'#3b4939');r(x-3,y-52,3,7,'#8c7548');r(x+7,y-52,3,7,'#8c7548');r(x-24,y-46,48,2,'#b4a16d');c.restore();
 }else if(kind==='newspaper'){
  const dy=Math.round(Math.sin(time*2+x));p([[-20,-9],[-4,-12],[1,-10],[20,-12],[18,1],[0,3],[-5,1],[-21,3]],'#d3c79e');r(x-17,y-8+dy,12,2,'#687564');r(x+3,y-8+dy,13,2,'#7b806b');for(let i=0;i<3;i++){r(x-17,y-4+i*2+dy,11-i,1,'#9b9a7e');r(x+3,y-4+i*2+dy,12,1,'#9b9a7e');}r(x-2,y-9,2,11,'#aea786');
 }else if(kind==='fireflies'){
  for(let i=0;i<7;i++){const dx=Math.round(Math.sin(time*.7+i*2)*25),dy=Math.round(-12+Math.cos(time*.9+i)*18);c.save();c.globalAlpha*=.4+Math.sin(time*2+i)*.3;r(x+dx-1,y+dy-1,3,3,'#9fb77b');r(x+dx,y+dy,1,1,'#eff0a0');c.restore();}
 }else return false;
 return true;
}
