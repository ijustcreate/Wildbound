// Small workshops front the lane on a side wall. Keep the wide work aisle
// continuous with the paving even for a player standing across the threshold.
const shops=new Map([[7734,'stationery'],[8261,'pottery'],[7744,'clockmaker'],[8892,'undertaker']]);
export const isWorkshop=s=>shops.get(s.x)===s.theme&&[4410,4450,4820,5033].includes(s.y);
const side=s=>s.x===8261?-1:1;
export function shopEntrance(s){
 return {x:s.x-(side(s)<0?145:95),y:s.y-67,w:240,h:134};
}
const fixtures=[[-72,-55,144,22],[-72,19,52,24],[13,23,56,19]];
export function workshopBlocked(s,x,y,r){
 if(!isWorkshop(s))return true;
 const u=(x-s.x)*side(s),v=y-s.y;
 if(Math.abs(v)+r>s.halfDepth-9||u-r<9-s.halfWidth)return true;
 if(u+r>s.halfWidth-9&&Math.abs(v)+r>23)return true;
 return fixtures.some(([a,b,w,h])=>x>s.x+a-r&&x<s.x+a+w+r&&v>b-r&&v<b+h+r);
}
export function drawWorkshop(c,s,party,queue){
 if(!isWorkshop(s))return false;
 const sign=side(s),edge=s.x+sign*(s.halfWidth-4);
 const inside=party.some(p=>Math.abs(p.y-s.y)<s.halfDepth&&Math.abs(p.x-s.x)<s.halfWidth+18);
 const box=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);};
 if(!inside){
  queue.push({depth:s.y+s.halfDepth+1,paint:()=>{
   box(edge-6,s.y-24,13,48,'#34292a');box(edge-4,s.y-21,9,42,'#94664a');
   for(let i=-18;i<21;i+=6)box(edge-3,s.y+i,7,2,'#cd9a62');
   box(edge-5,s.y-32,10,10,'#4a3529');box(edge-3,s.y-30,6,6,'#ffda7b');
  }});
  return false;
 }
 c.save();c.translate(s.x,s.y);
 const W=s.halfWidth,H=s.halfDepth;
 box(-W,-H-14,W*2,H*2+14,'#31272a');
 for(let j=-H+5;j<H-9;j+=9){
  box(-W+6,j,W*2-12,8,j%2?'#735040':'#624339');
  for(let i=-W+15+(j%4)*5;i<W-15;i+=32){box(i,j,1,8,'#4a322a');box(i+3,j,12,1,'#8e6651');}
 }
 box(-W+5,-H-10,2*W-10,15,'#614631');
 box(-W,-H-14,2*W,3,'#bb9162');
 box(sign>0?W-10:-W,-23,10,46,'#896045');
 for(const x of [-W,W-5]){
   for(let i=-H;i<H-9;i+=11){
    if(x*sign>0&&i>-33&&i<23)continue;
    box(x,i,5,10,'#73533a');box(x,i,1,8,'#ca985b');
   }
 }
 box(-69,-16,131,31,s.theme==='undertaker'?'#474052':'#713a34');
 box(-66,-14,125,1,'#c3915b');box(-66,12,125,1,'#c3915b');
 for(const x of [-61,53])for(let y=-10;y<=10;y+=5)box(x,y,4,2,'#bc925e');
 if(s.theme==='undertaker'){
  for(const x of [-47,46]){box(x,-H-8,11,18,'#392d2b');box(x+4,-H-7,3,14,'#c6a875');box(x+1,-H+1,9,2,'#c6a875');}
 }
 c.restore();
 fixtures.forEach(([a,b,w,h],index)=>queue.push({depth:s.y+b+h,paint:()=>{
  c.save();c.translate(s.x+a,s.y+b);
  box(0,-6,w,h+6,'#382629');box(2,-5,w-4,h-2,'#9a6545');box(2,-5,w-4,2,'#dca568');
  for(let i=4;i<w-10;i+=16){
   box(i,h-6,11,4,'#714837');box(i+4,h-5,3,2,'#c59856');
   if(index===0){
    if(s.theme==='pottery'){
     if(i%32===20)continue;
     box(i,0,10,7,'#b45f43');box(i+2,-5,6,13,'#d08258');box(i+1,-7,8,3,'#f3b576');
     box(i+3,-4,2,7,'#ffc788');
    }else{
     for(let k=0;k<3;k++){const x=i+k*4,y=-6+(i+k)%5;box(x,y,3,13,['#5e5943','#8a3f35','#33414a'][k]);box(x,y+2,3,1,'#d9ac68');}
    }
   }
  }
  if(index===1&&s.theme==='pottery'){
   box(4,-19,42,35,'#5c3731');
   for(let j=0;j<5;j++)for(let i=0;i<4;i++)box(4+i*10,-18+j*6,9,5,j%2?'#995339':'#b16944');
   box(13,-11,22,18,'#392827');box(15,1,18,5,'#e76732');box(20,-3,6,7,'#ffd280');
  }else if(index===1&&s.theme==='clockmaker'){
   for(const [x,r] of [[11,8],[30,6],[40,4]]){
    for(let i=0;i<24;i++){const t=i*Math.PI/12;box(x+r*Math.cos(t),3+r*Math.sin(t),2,2,'#efc575');}
    box(x-1,1,3,3,'#543529');
    box(x,3-r,1,r+1,'#392c29');box(x,3,4,1,'#392c29');
   }
  }else if(index>0){
   for(const x of [7,18]){box(x,0,10,10,'#e6cb95');for(let j=1;j<8;j+=3)box(x+2,j,6,1,'#826746');}
   box(32,4,6,5,'#272534');for(let i=0;i<11;i++)box(34+i/2,5-i,2,1,'#ece0ba');
   if(s.theme==='undertaker'){box(2,-7,6,9,'#ead8a7');box(4,-11,2,4,'#ffb852');}
  }
  c.restore();
 }}));
 return true;
}
