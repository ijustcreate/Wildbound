// Original compact, native 18px modular underground materials. Warm minerals
// read as embedded ore, distinct from the keeper's stored gold and furniture.
const stone=['#4d4654','#554b58','#494551','#514a55'];
const earth=['#6e5042','#785540','#63483b','#725341'];
export function drawUnderholdGeology(fill,x,y,t,cx,cy,links={},depth=1){
 const f=(dx,dy,w,h,color)=>fill(x+dx,y+dy,w,h,color),v=t.variant||0;
 if(!t.seen){f(0,0,18,18,'#121520');if((cx*3+cy*5)%7===0){f(5,5,7,1,'#1b1c29');f(10,6,3,1,'#191b26');}return true;}
 if(!['rock','earth','ore'].includes(t.kind))return false;
 const rock=t.kind==='rock',palettes=[stone,['#4b515a','#4d5661','#46505b','#505660'],['#5a4746','#5b4b43','#55423f','#614943'],['#515657','#4c5357','#515c60','#4a5156'],['#524761','#574c6a','#4b4259','#51475e']],base=rock?palettes[depth-1][v]:earth[v],mid=rock?['#6a5d6d','#687984','#80615a','#768080','#746080'][depth-1]:'#9c7351',dark=rock?'#2a2734':'#4e3834',shadow=rock?'#20202b':'#382831',glint=rock?'#847681':'#ba8962';
 f(0,0,18,18,shadow);if(rock){f(links.w?0:1,links.n?0:1,18-(links.w?0:1)-(links.e?0:1),links.s?18-(links.n?0:1):13,base);if(!links.n)f(2,0,13,1,mid);if(!links.w)f(1,2,1,10,mid);if(!links.e)f(16,2,1,10,dark);}else{f(1,1,16,13,base);f(2,0,13,1,mid);f(1,2,1,10,mid);f(16,2,1,10,dark);}
 // Clustered irregular cleavage, not a tile-wide rectangular border.
 const a=(v+cx+cy)%4;f(3+a,3,7-a,2,mid);f(2,5,4,3,mid);f(3,8,3,2,base);f(8,5+a,6,2,dark);
 f(10,8+a,4,3,dark);f(7,10,3,1,glint);f(12,3,2,1,glint);f(3+a,11,2,1,glint);
 if(!rock||!links.s){f(1,13,16,3,dark);f(2,13,13,1,mid);f(2,16,12,1,shadow);f(15,14,2,2,shadow);}else{f(3,14,4,2,dark);f(5,13,2,1,mid);}
 if(t.kind==='ore'){
  // Embedded amber facets, separate highlights, dark cleft rims.
  for(const [a,b,s] of [[3+v,3,5],[10,8+v%2,4]]){f(a,b+2,s+2,4,'#6b482c');f(a+1,b+1,s,4,'#be873f');f(a+2,b,s-1,3,'#e8b65a');f(a+2,b+1,s-2,1,'#ffe6a2');f(a+1,b+4,s,1,'#986330');}
  f(12,2,2,2,'#daae60');
 }
 if(t.mark){
   for(const [a,b] of [[1,1],[13,1],[1,14],[13,14]])f(a,b,4,1,'#f1cc83');
   f(1,1,1,4,'#f1cc83');f(16,1,1,4,'#f1cc83');f(1,12,1,4,'#f1cc83');f(16,12,1,4,'#f1cc83');
   if(t.progress>0){f(2,14,14,2,'#4b3031');f(2,14,Math.max(1,Math.round(14*t.progress)),2,'#ffe3a0');}
 }
 return true;
}
export function drawUnderholdFloor(fill,x,y,v,wallNorth,wallWest,depth=1){
 const f=(a,b,w,h,c)=>fill(x+a,y+b,w,h,c),base=[['#49434e','#4b4550','#48424d','#504953'],['#45505b','#47525b','#45505a','#4a565e'],['#51423f','#52443f','#4e403e','#554640'],['#454d51','#495254','#495256','#4d5556'],['#494153','#4b4255','#4e4358','#51445b']][depth-1][v];
 f(0,0,18,18,'#34313d');f(1,1,16,16,base);
 // Fine staggered slab seams. Muted lamp flecks stay connected to actual wall lips.
 const seam=v%2?11:7;f(1,seam,16,1,'#39343f');f(v%2?5:12,1,1,seam-1,'#3a3641');f(v%2?12:5,seam+1,1,Math.max(1,16-seam),'#3a3641');
 f(2,2,4,1,'#59515b');f(9,seam+1,5,1,'#5d545c');if(v===2)f(13,14,2,1,'#655a63');
 if(wallNorth){f(0,0,18,3,'#27232f');f(0,3,18,1,'#39323e');}
 if(wallWest)f(0,3,2,15,'#302a36');
}
export function drawUnderholdFurniture(fill,x,y,t,v,time){
 const f=(a,b,w,h,c)=>fill(x+a,y+b,w,h,c),kind=t.kind;
 if(kind==='lair'){
  f(2,6,14,9,'#332536');f(2,5,3,10,'#754f6f');f(2,4,13,2,'#9e7499');f(5,6,10,7,'#8d6a92');f(5,6,4,4,'#dbc6bc');f(10,6,4,1,'#bd91b7');f(6,11,9,2,'#684f75');f(3,14,1,2,'#b18b96');f(14,14,1,2,'#b18b96');
 }else if(kind==='food'){
  f(2,5,14,10,'#3a3f31');f(3,6,12,8,'#58613f');f(3,7,12,1,'#757550');f(3,13,12,1,'#2c3629');
  for(const [a,b,s]of [[3,7,4],[9,4,5],[10,10,3]]){f(a+1,b+1,2,5,'#e6c897');f(a,b,s,2,'#b4415b');f(a+1,b-1,s-2,1,'#e88d7d');f(a+1,b+1,1,1,'#f4c2a2');}
 }else if(kind==='gold'){
  f(2,7,14,8,'#3c2f33');f(3,6,12,7,'#a16f3c');f(3,5,12,2,'#cea156');f(4,8,10,1,'#e0b66a');f(5,10,8,3,'#83523b');f(8,10,2,2,'#f7d16d');
  f(4,3,4,2,'#dcaa50');f(5,2,3,1,'#ffe4a2');f(11,4,3,2,'#e6b85d');
 }else if(kind==='train'){
  if(v%3===0){f(5,13,8,2,'#372b2a');f(8,4,2,10,'#9b7359');f(5,5,8,5,'#c39462');f(7,6,5,3,'#ae7c4b');f(4,6,2,3,'#d2b076');f(13,6,2,3,'#d2b076');}
  else if(v%3===1){f(3,5,12,9,'#483529');f(4,5,10,1,'#aa7a53');for(let a=5;a<=12;a+=3){f(a,6,1,5,'#d0c9b1');f(a-1,11,3,1,'#d3a465');}f(3,13,12,1,'#352523');}
  else{f(4,5,10,10,'#724e3c');f(5,6,8,8,'#b08250');f(7,8,4,4,'#704a39');f(8,9,2,2,'#e7b56d');}
 }else if(kind==='trap'){
  f(2,3,14,12,'#332b34');f(3,4,12,10,'#65454a');f(3,4,12,1,'#a16f60');f(3,12,12,1,'#342631');for(let a=4;a<=12;a+=4){if(t.charges>0){f(a,8,2,5,'#a4a7ac');f(a,7,1,3,'#ead9be');f(a+1,11,1,2,'#777986');}else f(a,11,2,2,'#65565a');}
  for(let i=0;i<3;i++)f(5+i*3,15,2,1,i<t.charges?'#e2b277':'#594147');
 }
 if(t.level>1)for(let l=1;l<t.level;l++)f(14-l*3,2,2,1,'#f8dea0');
}
// A single multi-goal BFS picks the closest reachable adjacent marked job;
// no independent full-map flood for each marked wall.
export function chooseUnderholdDigJob(tiles,start,neighbors,path,taken,cargo,full,isOpen){
 const targets=new Map();
 for(let i=0;i<tiles.length;i++){const t=tiles[i];if(!t.mark||!['ore','earth'].includes(t.kind)||taken.has(i)||t.kind==='ore'&&cargo>=180&&full)continue;
  for(const n of neighbors(i))if(isOpen(tiles[n])&&!targets.has(n))targets.set(n,i);
 }
 if(!targets.size)return null;
 const route=path(tiles,start,[...targets.keys()]);
 if(!route.length)return null;
 return {target:targets.get(route.at(-1)),path:route};
}
export function underholdObjective({lair,food,train,gold,workers,marks,guards,raid,heart,bank,capacity}){
 if(heart<62)return 'MEND THE HEART';
 if(!lair)return 'BUILD A LAIR';
 if(!food)return 'PLANT FOOD';
 if(bank>=capacity-2&&!gold)return 'BUILD TREASURY';
 if(!train&&bank>=46)return 'BUILD TRAINING';
 if(marks===0&&bank<65)return 'MARK ORE / DIG';
 if(raid)return 'DEFEND THE HEART';
 if(guards<2)return 'FEED / RECRUIT';
 return marks?'IMPS WORKING':'PREPARE DEFENSE';
}

export function drawUnderholdSconce(fill,x,y,time,phase){
 const f=(dx,dy,w,h,c)=>fill(x+dx,y+dy,w,h,c);
 f(4,1,10,4,'#584a42');f(6,3,6,5,'#63513e');f(6,0,6,3,'#382b2a');f(7,2,4,2,'#99734e');f(8,3,2,2,'#73543e');const flick=Math.floor(time*5+phase)%2;f(8,0,2,3,'#e6a357');f(9,0,1,2,'#ffe09a');if(flick)f(8,0,1,1,'#fbc478');
}