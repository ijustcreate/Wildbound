export const slideLimit=54;
export const cellarCrates=(slide=0)=>({x:252-slide,y:486,w:40,h:25,kind:'crates'});
export const cellarStair={...cellarCrates(),direction:-1,destination:4,link:'vigil',spawn:{x:272,y:460}};
export const cryptStair={link:'vigil',x:455,y:530,w:50,h:30,direction:1,destination:1,spawn:{x:480,y:505}};
const fixtures=[
 [480,308,36,18,'warden'],[420,326,22,16,'watch'],[540,326,22,16,'watch'],
 ...[306,445].flatMap(y=>[348,612].map(x=>[x,y,24,19,'fire'])),
 ...[370,505].flatMap(y=>[327,633].map(x=>[x,y,34,28,'pillar'])),
];
export const cryptPlan={
 story:4,floors:[{x:310,y:250,w:340,h:277},{x:446,y:520,w:68,h:48}],
 stairs:[cryptStair],walls:[],voids:[],doorways:[],zones:[],rugs:[],towerCenters:[],seats:[],
 furniture:fixtures.map(([x,y,w,h,kind])=>({x:x-w/2,y:y-h,w,h,kind})),
};
const ink='#101225',edge='#192036',slate='#33465a',light='#637777',jade='#93bead',bone='#cee3bd';
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 box(c,x-r,y-r,r*2,r*2,g);
}
export function drawHatch(c,slide){
 if(!slide)return;
 c.save();c.beginPath();c.rect(292-slide,485,slide,26);c.clip();
 box(c,253,485,38,26,ink);
 for(let i=0;i<5;i++){
  box(c,256,507-i*4,32,2,['#94775b','#796652','#514b45','#3b3b39','#222834'][i]);
  box(c,257,507-i*4,5,1,jade);
 }
 box(c,253,485,2,26,'#a28560');box(c,289,485,2,26,'#a28560');
 c.restore();
}
function masonry(c,x,y,w,h,seed,wall){
 const tint=wall?['#263349','#243147','#2e4051','#29394e']:['#304357','#374b5b','#364957','#324656'];
 box(c,x,y,w,h,edge);
 box(c,x+1,y+1,w-2,h-1,tint[seed%4]);
 box(c,x+2,y+1,w-5,1,'#a5cabc30');
 box(c,x+1,y+h-2,w-3,2,'#12183255');
 box(c,x+2,y+2,1,h-5,'#b6e4ca1f');
 if(seed%3===0){
  box(c,x+3,y+h-3,5,1,'#16223988');box(c,x+6,y+h-4,3,1,'#16223988');
  box(c,x+9,y+h-5,2,1,'#c9eacd36');
 }
 if(seed%5===0){
  for(let j=0;j<5;j++)box(c,x+w-8-j*2,y+1+j*2,3,2,'#1a2438aa');
 }
}
function pillar(c,x,y,h){
 box(c,x-17,y-11,34,11,ink);
 for(let i=0;i<h;i+=14){
  const w=i===0||i+14>=h?32:25;
  masonry(c,x-Math.floor(w/2),y-i-14,w,13,i,true);
  box(c,x-9,y-i-13,3,11,'#8cb6af48');box(c,x+6,y-i-12,6,10,'#11132a70');
 }
 box(c,x-16,y-h-3,32,6,slate);box(c,x-14,y-h-4,28,2,light);
}
function facade(c){
 for(let j=0;j<12;j++)for(let i=0;i<10;i++){
  masonry(c,310+i*34,58+j*16,34,16,i*7+j*19,true);
 }
 for(const x of [328,393,567,632])pillar(c,x,250,196);
 for(const s of [-1,1]){
  c.save();c.translate(480,0);c.scale(s,1);
  for(let j=0;j<8;j++){
   box(c,0,51+j*9,Math.max(0,167-j*15),10,'#10142bad');
   box(c,114-j*7,85+j*6,8,73,'#18243a');
  }
  // Arched lancets with a stepped outer reveal and diamond tracery.
  for(const [cx,bottom,height,r] of [[14,150,62,13],[77,184,66,12]]){
   for(let j=0;j<height;j+=2){
    const half=Math.min(r,2+Math.floor(j*.67)),y=bottom-height+j;
    box(c,cx-half-5,y,half*2+10,2,edge);
    box(c,cx-half,y,half*2,2,cx===14?'#ceffbd':'#426574');
    if(j>14){
     const dx=Math.abs((j%24)-12);
     for(const side of [-1,1])box(c,cx+side*dx-1,y,2,2,'#34555a');
    }
   }
   box(c,cx-r-4,bottom,2*r+8,4,light);
  }
  c.restore();
 }
 glow(c,480,118,122,'#85ffdb65');
 // Recessed arch with individual radial stones.
 box(c,438,194,84,56,ink);
 for(let i=0;i<16;i++)box(c,439+i,195-i*2,82-i*2,3,ink);
 for(let i=0;i<13;i++){
  c.save();c.translate(480,205);c.rotate((i-6)*Math.PI/12);
  masonry(c,-7,-57,15,23,i,true);box(c,-6,-56,12,2,light);
  c.restore();
 }
 for(const x of [433,527])pillar(c,x,251,56);
 for(const s of [-1,1]){
  c.save();c.translate(480,0);c.scale(s,1);
  for(let j=0;j<9;j++){
   box(c,0,187+j*5,23-Math.abs(j-3)*2,5,j<4?slate:'#263146');
   box(c,18+j,196-j*3,6,10,'#485968');
  }
  for(let j=0;j<5;j++){
   box(c,4+j*3,205-j,4,4,'#b53141');box(c,5+j*3,205-j,3,2,'#ffbb6a');
   box(c,3+j*4,199-j*2,5,3,light);
   box(c,3+j*3,222-j*2,3,6,edge);
  }
  box(c,10,217,3,13,light);box(c,10,228,2,5,jade);
  c.restore();
 }
 box(c,478,194,4,18,light);box(c,476,211,8,4,ink);
 glow(c,480,205,31,'#ff363858');
}
function paintGround(c){
 box(c,275,25,410,560,'#101226');
 for(let j=0;j<17;j++)for(let i=0;i<10+(j%2);i++){
  const half=j%2&&(i===0||i===10);
  masonry(c,310+i*34-(i&&j%2?17:0),250+j*16,half?17:34,16,i*37+j*53+i*j,false);
 }
 for(const x of [288,650])for(let j=0;j<18;j++)masonry(c,x,242+j*16,22,16,j,true);
 for(const x of [310,624])box(c,x,250,26,272,'#16132e80');
 for(const x of [306,514])for(let i=0;i<4;i++)masonry(c,x+i*35,522,35,16,i,true);
 for(let i=0;i<7;i++)masonry(c,447,520+i*6,66,7,i,false);
 for(const x of [445,509])box(c,x,523,6,42,light);
 // Tarnished brass inlay framing the processional aisle.
 for(const s of [-1,1]){
  const x=480+s*49;
  box(c,x,303,2,217,'#827969');box(c,x+4*s,303,1,217,'#92866b');
  for(let j=0;j<7;j++)box(c,x-2,309+j*32,6,6,'#b39a68');
 }
 for(const r of [30,34,43])for(let i=0;i<180;i++){
  const a=i*Math.PI/90;
  box(c,480+Math.cos(a)*r,411+Math.sin(a)*r*.72,2,2,r===34?'#ad9971':'#847c67');
 }
 for(let i=-19;i<=19;i++){
  const w=Math.round((20-Math.abs(i))*.53);
  box(c,480-w,411+i,2*w,1,i<0?'#96b9a1':'#58838a');
  box(c,480,411+i,w,1,'#365965');
 }
 facade(c);
 glow(c,480,284,173,'#80ded943');
 for(const x of [300,660])glow(c,x,493,160,'#110d2b87');
}
let ground;
export function cryptGround(c){
 if(typeof document==='undefined')return paintGround(c);
 if(!ground){
  ground=document.createElement('canvas');ground.width=960;ground.height=768;
  paintGround(ground.getContext('2d'));
 }
 c.drawImage(ground,0,0);
}
function brazier(c,t){
 box(c,-11,-7,22,7,slate);box(c,-7,-17,14,13,ink);
 box(c,-5,-17,3,12,'#98715b');
 for(let i=0;i<5;i++)box(c,-8-i,-12-i*2,16+i*2,2,i===4?'#da7850':edge);
 glow(c,0,-23,72,'#ff542a94');glow(c,0,-27,33,'#ff702edc');
 for(let i=-5;i<=5;i++){
  const h=Math.round(14-Math.abs(i)*1.6+4*Math.sin(i*1.6+t*10)+3*Math.sin(i*3-t*7));
  box(c,i*2,-21-h,2,h+2,'#ff812a');box(c,i*2,-19-h*.7,2,Math.ceil(h*.7),'#ffe449');
  if(Math.abs(i)<4)box(c,i*2,-19-h*.38,2,Math.ceil(h*.38),'#fff9b3');
 }
 for(let i=0;i<5;i++)box(c,Math.sin(t*4+i*7)*9,-27-(t*22+i*7)%26,1,2,'#ffe984');
}
function sentinel(c,chief){
 if(chief)c.scale(1.2,1.2);
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  box(c,1,-12,5,12,ink);box(c,3,-3,5,3,ink);
  box(c,0,-22,9,16,chief?'#501f39':slate);box(c,7,-18,3,12,chief?'#a63e43':light);
  box(c,0,-23,6,18,edge);
  box(c,4,-20,1,13,chief?'#ac7549':'#536778');
  box(c,1,-10,4,1,chief?'#82593c':slate);
  box(c,6,-13,2,6,chief?'#c85844':'#7e9693');box(c,6,-23,5,5,light);box(c,6,-23,4,1,jade);
  box(c,8,-16,3,5,bone);box(c,0,-34,6,9,jade);box(c,0,-33,7,6,bone);
  box(c,0,-25,4,3,bone);box(c,0,-34,5,2,'#ecf7d2');box(c,5,-31,2,5,jade);box(c,1,-30,4,4,ink);box(c,2,-29,1,1,'#91ffca');
  box(c,2,-23,1,2,slate);
  if(chief){box(c,5,-37,2,6,'#deb764');box(c,0,-34,6,2,'#ab7241');}
  c.restore();
 }
 box(c,-1,-26,2,2,slate);box(c,-1,-19,2,9,chief?'#ffba54':jade);
 box(c,-3,-16,6,2,chief?'#ffba54':jade);
}
export function cryptSubjects(time){
 return fixtures.map(([x,y,w,h,kind])=>({depth:y,paint(c){
  c.translate(x,y);
  box(c,-w/2,-h,w,h,'#0c102484');
  if(kind==='pillar')pillar(c,0,0,56);
  else if(kind==='fire')brazier(c,time+x);
  else sentinel(c,kind==='warden');
 }}));
}
