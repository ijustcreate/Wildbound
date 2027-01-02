const fixtures=(...list)=>Object.freeze(list.map(([kind,x,y,w,d])=>Object.freeze({kind,x,y,w,d})));
const definitions=[
 {id:'lantern-workshop',kind:'lantern-workshop',x:7700,y:5036,w:108,h:54,doorHalf:13,material:'wood',
  floor:['#544049','#745856','#957063','#a87b6a','#d3a481','#785253'],
  wall:['#4f3b44','#765450','#a0796b','#b18c79','#cda992','#805759'],
  furniture:fixtures(['forge',-33,-6,25,14],['lamp-rack',31,-9,28,11],['repair-bench',33,15,24,10])},
 {id:'mooncake-bakery',kind:'mooncake-bakery',x:8080,y:5038,w:104,h:54,doorHalf:13,material:'checker',
  floor:['#684950','#966567','#bf937b','#ae7b6f','#dcb997','#815358'],
  wall:['#6d4652','#a1716e','#b58a79','#cda292','#e0bd9e','#9c6863'],
  furniture:fixtures(['moon-oven',-32,-6,27,14],['bakery-shelves',29,-9,25,11],['tea-counter',30,14,28,10])},
 {id:'bell-chapel',kind:'bell-chapel',x:7900,y:4862,w:112,h:54,doorHalf:14,material:'masonry',
  floor:['#494253','#65596a','#817287','#8d7d8e','#b497aa','#66596f'],
  wall:['#494355','#675972','#88778a','#a190a2','#bda8b5','#675674'],
  furniture:fixtures(['altar',0,-8,28,14],['choir-pew',-32,2,23,7],['choir-pew',32,2,23,7],
   ['choir-pew',-32,16,23,7],['choir-pew',32,16,23,7])},
];
export const HALLOWEEN_HOUSES=Object.freeze(definitions.map(b=>Object.freeze({
 ...b,halfWidth:b.w/2,back:-b.h/2,front:b.h/2,depth:b.y+b.h/2+1,
})));
const overlaps=(x,y,r,l,t,bx,by)=>x+r>l&&x-r<bx&&y+r>t&&y-r<by;

export function halloweenBuildingAt(x,y){
 return HALLOWEEN_HOUSES.find(b=>{
  const dx=x-b.x,dy=y-b.y;
  return Math.abs(dx)<b.halfWidth&&dy>b.back&&(dy<b.front||dy<=b.front+2&&Math.abs(dx)<b.doorHalf);
 })||null;
}

export function halloweenBuildingBlocked(x,y,r=0){
 for(const b of HALLOWEEN_HOUSES){
  const dx=x-b.x,dy=y-b.y,{halfWidth:w,back,front,doorHalf}=b;
  if(!overlaps(dx,dy,r,-w,back,w,front+2))continue;
  if(overlaps(dx,dy,r,-w,back,w,back+4)||overlaps(dx,dy,r,-w,back,-w+4,front)||
     overlaps(dx,dy,r,w-4,back,w,front)||overlaps(dx,dy,r,-w,front-4,-doorHalf,front+2)||
     overlaps(dx,dy,r,doorHalf,front-4,w,front+2))return true;
  if(b.furniture.some(f=>overlaps(dx,dy,r,f.x-f.w/2,f.y-f.d,f.x+f.w/2,f.y)))return true;
 }
 return false;
}

export const HALLOWEEN_ZONES=Object.freeze([
 {id:'pumpkin-gate',name:'Pumpkin Gate',x:7900,y:5220,zoom:1.24},
 {id:'lantern-square',name:'Lantern Square',x:7761,y:5078,zoom:1.1},
 {id:'mooncake-row',name:'Mooncake Row',x:8084,y:5091,zoom:1.12},
 {id:'bell-chapel',name:'Bell Chapel',x:7900,y:4925,zoom:1.04},
 {id:'batwood',name:'Batwood',x:7772,y:4770,zoom:1.08},
]);
export const HALLOWEEN_QA_STOPS=HALLOWEEN_ZONES;

export const HALLOWEEN_PATHS=Object.freeze([
 {w:25,points:[[7900,5318],[7900,5220],[7897,5172],[7902,5121],[7900,5053],[7893,5000],[7900,4925],[7900,4886]]},
 {w:25,points:[[7670,5087],[7721,5082],[7761,5078],[7822,5090],[7879,5103],[7933,5105],[7993,5088],[8040,5092],[8084,5091],[8132,5081]]},
 {w:19,points:[[7744,5086],[7777,5032],[7762,4981],[7730,4925],[7698,4891],[7681,4824],[7706,4797],[7772,4770],[7822,4762]]},
 {w:19,points:[[8132,5081],[8170,5030],[8176,4963],[8157,4913],[8132,4860],[8148,4835],[8115,4791],[8066,4760],[8000,4768]]},
 {w:15,points:[[7733,4930],[7799,4908],[7838,4915],[7900,4925],[7971,4905],[8021,4915],[8157,4913]]},
 {w:13,points:[[7761,5078],[7734,5153],[7738,5208],[7778,5255],[7826,5271],[7900,5260],[7974,5271],[8033,5250],[8081,5209],[8125,5158],[8132,5081]]},
]);

const woods=[
 [7547,4844,96,'shadow'],[7580,4788,112,'bare'],[7640,4758,114,'copper'],[7709,4720,127,'copper'],
 [7769,4739,103,'shadow'],[7852,4706,111,'bare'],[7922,4741,110,'copper'],[7991,4725,123,'shadow'],
 [8076,4712,124,'copper'],[8150,4755,109,'bare'],[8231,4784,123,'copper'],[8260,4878,94,'shadow'],
 [7577,4943,88,'copper'],[7634,4917,96,'shadow'],[7749,4870,89,'bare'],[7851,4814,105,'copper'],
 [7981,4830,98,'shadow'],[8069,4859,101,'copper'],[8215,4956,90,'shadow'],[8254,5058,98,'copper'],
 [7549,5058,84,'shadow'],[7592,5144,93,'copper'],[7657,5204,81,'copper'],[7715,5258,78,'bare'],
 [7792,5293,85,'copper'],[7835,5223,66,'copper'],[8005,5243,76,'shadow'],[8078,5290,85,'copper'],
 [8157,5232,96,'copper'],[8223,5181,84,'bare'],[8273,5160,83,'shadow'],[8174,5119,69,'copper'],
 [7826,4940,66,'copper'],[8006,4968,77,'copper'],[8021,5192,61,'shadow'],[7779,5184,64,'copper'],
];

export const HALLOWEEN_TREES=Object.freeze(woods.map(([x,y,size,hue],index)=>({
 x,y,rootY:y,size,seed:581+index*71.89,kind:hue==='bare'?'leafless_tree':'tree',
 treeType:hue==='bare'?'oak':'maple',season:'autumn',leafHabit:'deciduous',
 realmPalette:hue==='copper'?null:'shadow',
})));

export const HALLOWEEN_ROCKS=Object.freeze([
 {x:7640,y:4798,r:18},{x:7805,y:4804,r:16},{x:8025,y:4826,r:19},{x:8193,y:4820,r:20},
 {x:7644,y:4974,r:18},{x:8124,y:4974,r:16},{x:7666,y:5177,r:17},{x:8170,y:5171,r:17},
 {x:7817,y:5247,r:14},{x:7984,y:5248,r:15},{x:7564,y:5189,r:14},{x:8261,y:5240,r:16},
]);

export const HALLOWEEN_BEACON={x:7900,y:5102,r:16};
export const BATWOOD_EDGE=4884;
const blockers=[...HALLOWEEN_ROCKS,HALLOWEEN_BEACON];

export function halloweenTownBlocked(x,y,r){
 if(halloweenBuildingBlocked(x,y,r))return true;
 if(HALLOWEEN_TREES.some(a=>(x-a.x)**2+(y-a.y)**2<(a.size*.10+r)**2))return true;
 return blockers.some(a=>((x-a.x)/(a.r+r))**2+((y-a.y)/(a.r*.67+r))**2<1);
}
